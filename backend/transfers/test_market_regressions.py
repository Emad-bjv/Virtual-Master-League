from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

from django.db import IntegrityError, transaction
from django.test import TestCase
from django.utils import timezone

from teams.models import Team, Player
from transfers import tests as market_tests
from transfers.models import TransferListing
from transfers.negotiation_services import accept_transfer_offer, create_transfer_offer, release_player
from transfers.services import (
    auto_release_overflow_players, buy_player_direct, list_player_for_sale, place_bid,
)


class MarketRegressionTests(TestCase):
    setUp = market_tests.TransferMarketTestCase.setUp

    def listing(self, price=100, mode='FIXED_PRICE'):
        return list_player_for_sale(self.seller.pk, self.player.pk, Decimal(price), mode)['listing_id']

    def test_released_listing_cannot_sell(self):
        pk = self.listing()
        self.assertTrue(release_player(self.player.pk, self.seller.pk)['success'])
        self.assertFalse(buy_player_direct(self.buyer.id, pk)['success'])

    def test_expired_auction_rejects_bids(self):
        pk = self.listing(100,'AUCTION')
        TransferListing.objects.filter(pk=pk).update(expires_at=timezone.now()-timedelta(days=1))
        self.assertFalse(place_bid(self.buyer.pk, pk, Decimal(110))['success'])

    def test_negative_price_rejected(self):
        self.assertFalse(list_player_for_sale(self.seller.pk, self.player.pk, Decimal('-100'))['success'])
        self.buyer.refresh_from_db()
        self.assertEqual(self.buyer.budget, 1000)

    def test_invalid_prices_fail_before_recording_a_sale(self):
        for price in ('0', 'NaN', 'Infinity', '1.001', 'abc'):
            result = list_player_for_sale(self.seller.pk, self.player.pk, price)
            self.assertFalse(result['success'])
        with self.assertRaises(IntegrityError), transaction.atomic():
            TransferListing.objects.create(player=self.player, seller_team=self.seller, price_usd=0)

    def test_direct_credit_failure_restores_ownership_and_funds(self):
        from economy.services import process_atomic_wallet_update

        def settle(**kwargs):
            if kwargs['amount'] > 0:
                return {'success': False, 'error': 'failed deposit'}
            return process_atomic_wallet_update(**kwargs)

        listing = self.listing()
        with patch('transfers.services.process_atomic_wallet_update', side_effect=settle):
            self.assertFalse(buy_player_direct(self.buyer.pk, listing)['success'])
        self.buyer.refresh_from_db()
        self.player.refresh_from_db()
        self.assertEqual(self.buyer.budget, 1000)
        self.assertEqual(self.player.team_id, self.seller.id)
        self.assertEqual(TransferListing.objects.get(pk=listing).status, 'ACTIVE')

    def test_swap_checks_both_teams_after_outgoing_wages(self):
        partner = Player.objects.create(
            team=self.buyer, name='Swap', age=22, position='CB',
            overall=75, base_stamina=75, wage=Decimal('12'),
        )
        offer = create_transfer_offer(
            self.buyer.id, self.seller.id, self.player.pk,
            {'offer_type': 'SWAP', 'swap_player_ids': [partner.pk], 'cash_amount': 50},
        )
        self.assertTrue(offer['success'])
        self.seller.wage_cap = 11
        self.seller.save()
        self.assertFalse(accept_transfer_offer(offer['offer_id'], self.seller.id)['success'])
        self.seller.wage_cap = 12
        self.seller.save()
        self.buyer.wage_cap = 10
        self.buyer.save()
        self.assertTrue(accept_transfer_offer(offer['offer_id'], self.seller.id)['success'])

    def test_free_agent_wage_cap(self):
        release_player(self.player.pk, self.seller.pk)
        self.buyer.wage_cap = 1
        self.buyer.save()
        self.client.force_authenticate(user=self.buyer_manager)
        r = self.client.post(f'/api/transfers/free-agents/{self.player.id}/sign/')
        self.assertEqual(r.status_code, 400)

    def test_failed_fee_preserves_free_agent(self):
        release_player(self.player.pk, self.seller.pk)
        self.client.force_authenticate(user=self.buyer_manager)
        with patch('economy.services.process_atomic_wallet_update', return_value={'success': False, 'error': 'fee rejected'}):
            r = self.client.post(f'/api/transfers/free-agents/{self.player.id}/sign/')
        self.player.refresh_from_db()
        self.assertEqual(r.status_code, 400)
        self.assertIsNone(self.player.team_id)

    def test_seller_credit_failure_rolls_back_debit(self):
        res = create_transfer_offer(self.buyer.pk, self.seller.pk, self.player.pk, dict(offer_type='DIRECT_TRANSFER', cash_amount=100))
        from economy.services import process_atomic_wallet_update

        def wallet(*args):
            if args[1] < 0:
                return process_atomic_wallet_update(*args)
            return {'success': False, 'error': 'seller credit failed'}
        with patch('transfers.negotiation_services.process_atomic_wallet_update', side_effect=wallet):
            self.assertFalse(accept_transfer_offer(res['offer_id'], self.seller.id)['success'])
        self.buyer.refresh_from_db()
        self.assertEqual(self.buyer.budget, 1000)

    def test_camp_capacity_prevents_release(self):
        for i in range(25):
            Player.objects.create(team=self.seller, name=str(i), age=20, position='CF', overall=70, base_stamina=70)
        with patch.object(Team, 'max_squad_size', 28):
            self.assertEqual(auto_release_overflow_players(self.seller.id)['released_count'], 0)
