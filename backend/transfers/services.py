from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from django.db.models import Sum
from teams.models import Team, Player
from economy.services import process_atomic_wallet_update
from .models import TransferListing, TransferBid, TransferHistory, TransferLog
from realtime.events import notify_admin


def check_wage_cap_compliance(team: Team, incoming_player: Player) -> dict:
    """
    Checks if adding an incoming player would exceed the team's wage cap.

    Returns:
        {'compliant': True} if the addition is allowed.
        {'compliant': False, 'error': '...'} if it would exceed the cap.
    """
    error = roster_error(team, [incoming_player], check_size=False)
    return {'compliant': False, 'error': error} if error else {'compliant': True}


def valid_price(value):
    try:
        amount = Decimal(str(value))
        return (amount.is_finite() and 0 < amount < Decimal('10000000000')
                and amount == amount.quantize(Decimal('0.01')))
    except (ArithmeticError, ValueError, TypeError):
        return False


def roster_error(team, incoming, outgoing=(), *, check_size=True):
    remaining = team.players.exclude(pk__in=[player.pk for player in outgoing])
    if check_size and remaining.count() + len(incoming) > team.max_squad_size:
        return 'ظرفیت تیم تکمیل است.'
    wages = remaining.aggregate(total=Sum('wage'))['total'] or Decimal('0')
    cap = team.wage_cap if team.wage_cap is not None else Decimal('10000')
    if wages + sum(player.wage or 0 for player in incoming) > cap:
        return 'سقف دستمزد تیم رعایت نشده است.'
    return None


def listing_error(listing, settling=False):
    if not valid_price(listing.price_usd):
        return 'قیمت نامعتبر است.'
    player = Player.objects.select_for_update().get(pk=listing.player_id)
    if player.team_id != listing.seller_team_id or player.loan_owner_team_id:
        return 'مالک بازیکن تغییر کرده است.'
    listing.player = player
    if not settling and listing.expires_at and listing.expires_at <= timezone.now():
        return 'مهلت آگهی تمام شده است.'
    return None


@transaction.atomic
def list_player_for_sale(team_id: int, player_id: int, price_usd: Decimal, listing_type: str = 'FIXED_PRICE') -> dict:
    """
    Lists a player on the transfer market.
    """
    try:
        if listing_type not in dict(TransferListing.LISTING_TYPES):
            return {'success': False, 'error': 'نوع آگهی نامعتبر است.'}
        if not valid_price(price_usd):
            return {'success': False, 'error': 'قیمت نامعتبر است.'}
        price_usd = Decimal(str(price_usd))
        team = Team.objects.get(id=team_id)
        player = Player.objects.select_for_update().get(id=player_id, team=team)
    except Team.DoesNotExist:
        return {'success': False, 'error': 'تیم یافت نشد.'}
    except Player.DoesNotExist:
        return {'success': False, 'error': 'بازیکن یافت نشد یا متعلق به این تیم نیست.'}

    if player.loan_owner_team_id:
        return {'success': False, 'error': 'بازیکن قرضی قابل فروش نیست.'}
    if not getattr(team, 'is_active', True):
        return {'success': False, 'error': 'تیم شما در حال حاضر توسط مدیریت غیرفعال شده است و امکان فعالیت در نقل‌وانتقالات را ندارد.'}

    if getattr(team, 'is_transfer_banned', False):
        ban_date = team.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if team.transfer_ban_until else "مدت نامعلوم"
        return {'success': False, 'error': f'باشگاه شما به دلیل رای کمیته انضباطی تا {ban_date} از هرگونه فعالیت در نقل‌وانتقالات محروم است.'}

    TransferListing.objects.filter(player=player, status='ACTIVE', expires_at__lte=timezone.now()).update(status='EXPIRED')
    if TransferListing.objects.filter(player=player, status='ACTIVE').exists():
        return {'success': False, 'error': 'این بازیکن در حال حاضر آگهی فعال در نقل‌وانتقالات دارد.'}

    listing = TransferListing.objects.create(
        player=player,
        seller_team=team,
        listing_type=listing_type,
        price_usd=price_usd,
        highest_bid=price_usd if listing_type == 'AUCTION' else Decimal('0.00'),
        status='ACTIVE'
    )

    return {
        'success': True,
        'listing_id': listing.id,
        'message': f"بازیکن {player.name} با موفقیت در بازار ثبت شد."
    }


def buy_player_direct(buyer_team_id: int, listing_id: int) -> dict:
    """
    Direct purchase of a fixed-price listing with atomic settlement and roster checks.
    """
    with transaction.atomic():
        try:
            listing = TransferListing.objects.select_for_update().get(id=listing_id, status='ACTIVE')
            buyer = Team.objects.select_for_update().get(id=buyer_team_id)
            seller = Team.objects.select_for_update().get(id=listing.seller_team.id)
        except TransferListing.DoesNotExist:
            return {'success': False, 'error': 'آگهی یافت نشد یا منقضی/فروخته شده است.'}
        except Team.DoesNotExist:
            return {'success': False, 'error': 'تیم خریدار یا فروشنده یافت نشد.'}

        error = listing_error(listing)
        if error:
            return {'success': False, 'error': error}

        if listing.listing_type != 'FIXED_PRICE':
            return {'success': False, 'error': 'این آگهی از نوع قیمت مقطوع نیست و باید در مزایده شرکت کنید.'}

        if buyer.id == seller.id:
            return {'success': False, 'error': 'نمی‌توانید بازیکن خودتان را بخرید.'}

        if not getattr(buyer, 'is_active', True):
            return {'success': False, 'error': 'تیم شما در حال حاضر توسط مدیریت غیرفعال شده است و امکان فعالیت در نقل‌وانتقالات را ندارد.'}

        if getattr(buyer, 'is_transfer_banned', False):
            ban_date = buyer.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if buyer.transfer_ban_until else "مدت نامعلوم"
            return {'success': False, 'error': f'باشگاه شما به دلیل رای کمیته انضباطی تا {ban_date} از خرید بازیکن محروم است.'}

        if getattr(seller, 'is_transfer_banned', False):
            ban_date = seller.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if seller.transfer_ban_until else "مدت نامعلوم"
            return {'success': False, 'error': f'باشگاه فروشنده ({seller.name}) تا {ban_date} در محرومیت نقل‌وانتقالاتی است.'}

        if buyer.manager is None:
            return {'success': False, 'error': 'تیم بدون مربی (سرپرستی) مجاز به خرید یا خرج بودجه نیست.'}

        # Check buyer roster limit (dynamic 25-32 players based on training camp)
        error = roster_error(buyer, [listing.player])
        if error:
            return {'success': False, 'error': error}

        price = listing.price_usd

        # Deduct budget from buyer
        deduct_res = process_atomic_wallet_update(
            team_id=buyer.id,
            amount=-price,
            currency='BUDGET',
            transaction_type='WITHDRAW',
            description=f"خرید مستقیم بازیکن {listing.player.name}"
        )
        if not deduct_res['success']:
            transaction.set_rollback(True)
            return {'success': False, 'error': f"خرید ناموفق: {deduct_res.get('error')}"}

        # Add budget to seller (with 5% transfer tax)
        tax_rate = Decimal('0.05')
        net_seller_amount = price * (Decimal('1.00') - tax_rate)

        credit = process_atomic_wallet_update(
            team_id=seller.id,
            amount=net_seller_amount,
            currency='BUDGET',
            transaction_type='DEPOSIT',
            description=f"فروش بازیکن {listing.player.name} (با کسر ۵٪ مالیات)"
        )
        if not credit.get('success'):
            transaction.set_rollback(True)
            return {'success': False, 'error': credit.get('error', 'Settlement failed')}

        # Transfer player ownership
        player = listing.player
        player.team = buyer
        player.pes_transfer_applied = False
        player.save(update_fields=['team', 'pes_transfer_applied'])

        # Update listing status
        listing.status = 'SOLD'
        listing.highest_bidder = buyer
        listing.highest_bid = price
        listing.save(update_fields=['status', 'highest_bidder', 'highest_bid'])

        # Log history
        history = TransferHistory.objects.create(
            player=player,
            seller_team=seller,
            buyer_team=buyer,
            price_usd=price,
            transfer_type='FIXED_PRICE'
        )

        TransferLog.objects.create(
            event_type='TRANSFER_FINALIZED',
            description=f"خرید مستقیم از مارکت: {player.name} با مبلغ {float(price):,.0f} $ از {seller.name} به تیم {buyer.name} پیوست.",
        )
        notify_admin(f"🚨 خرید مستقیم نقل‌وانتقالات: {player.name} با پرداخت ${float(price):,.0f} توسط تیم {buyer.name} از مارکت جذب شد.")

        return {
            'success': True,
            'player_name': player.name,
            'price_paid': price,
            'buyer_new_budget': buyer.budget,
            'history_id': history.id
        }


def place_bid(bidder_team_id: int, listing_id: int, bid_amount: Decimal) -> dict:
    """
    Places a bid on an auction listing.
    """
    with transaction.atomic():
        try:
            listing = TransferListing.objects.select_for_update().get(id=listing_id, status='ACTIVE')
            bidder = Team.objects.select_for_update().get(id=bidder_team_id)
        except TransferListing.DoesNotExist:
            return {'success': False, 'error': 'آگهی یافت نشد یا فعال نیست.'}
        except Team.DoesNotExist:
            return {'success': False, 'error': 'تیم یافت نشد.'}

        error = listing_error(listing)
        if error:
            return {'success': False, 'error': error}

        if listing.listing_type != 'AUCTION':
            return {'success': False, 'error': 'این آگهی مزایده نیست.'}

        if listing.seller_team.id == bidder.id:
            return {'success': False, 'error': 'نمی‌توانید روی بازیکن خودتان پیشنهاد دهید.'}

        if not getattr(bidder, 'is_active', True):
            return {'success': False, 'error': 'تیم شما در حال حاضر توسط مدیریت غیرفعال شده است و امکان شرکت در مزایده را ندارد.'}

        if getattr(bidder, 'is_transfer_banned', False):
            ban_date = bidder.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if bidder.transfer_ban_until else "مدت نامعلوم"
            return {'success': False, 'error': f'باشگاه شما به دلیل رای کمیته انضباطی تا {ban_date} از شرکت در مزایده نقل‌وانتقالات محروم است.'}

        if bidder.manager is None:
            return {'success': False, 'error': 'تیم بدون مربی (سرپرستی) مجاز به پیشنهاد قیمت نیست.'}

        if not valid_price(bid_amount):
            return {'success': False, 'error': 'مبلغ نامعتبر است.'}
        bid_amount = Decimal(str(bid_amount))
        if bidder.budget < bid_amount:
            return {'success': False, 'error': 'موجودی شما کمتر از مبلغ پیشنهاد است.'}

        min_required = listing.highest_bid if listing.highest_bid > 0 else listing.price_usd
        if bid_amount <= min_required:
            return {'success': False, 'error': f'مبلغ پیشنهاد باید بیشتر از {min_required} دلار باشد.'}

        # Create Bid record
        bid = TransferBid.objects.create(
            listing=listing,
            bidder_team=bidder,
            amount_usd=bid_amount
        )

        # Update listing
        listing.highest_bid = bid_amount
        listing.highest_bidder = bidder
        listing.save(update_fields=['highest_bid', 'highest_bidder'])

        return {
            'success': True,
            'bid_id': bid.id,
            'highest_bid': bid_amount,
            'highest_bidder': bidder.name
        }


def finalize_auction(listing_id: int) -> dict:
    """
    Finalizes an auction, transferring the player to the highest bidder.
    """
    with transaction.atomic():
        try:
            listing = TransferListing.objects.select_for_update().get(id=listing_id, status='ACTIVE')
        except TransferListing.DoesNotExist:
            return {'success': False, 'error': 'آگهی فعال مزایده یافت نشد.'}

        error = listing_error(listing, settling=True)
        if error:
            return {'success': False, 'error': error}

        if listing.listing_type != 'AUCTION':
            return {'success': False, 'error': 'این آگهی مزایده نیست.'}

        buyer = Team.objects.select_for_update().filter(pk=listing.highest_bidder_id).first()
        seller = Team.objects.select_for_update().get(pk=listing.seller_team_id)

        if not buyer:
            listing.status = 'EXPIRED'
            listing.save(update_fields=['status'])
            return {'success': True, 'message': 'مزایده بدون پیشنهاد دهنده منقضی شد.'}

        error = roster_error(buyer, [listing.player])
        if error:
            listing.status = 'EXPIRED'
            listing.save(update_fields=['status'])
            return {'success': False, 'error': error}

        price = listing.highest_bid
        if not valid_price(price) or price <= listing.price_usd:
            return {'success': False, 'error': 'مبلغ مزایده نامعتبر است.'}

        # Deduct from buyer
        deduct_res = process_atomic_wallet_update(
            team_id=buyer.id,
            amount=-price,
            currency='BUDGET',
            transaction_type='WITHDRAW',
            description=f"برنده مزایده بازیکن {listing.player.name}"
        )
        if not deduct_res['success']:
            transaction.set_rollback(True)
            listing.status = 'EXPIRED'
            listing.save(update_fields=['status'])
            return {'success': False, 'error': f"موجودی برنده مزایده ناکافی بود: {deduct_res.get('error')}"}

        # Add to seller (5% tax)
        tax_rate = Decimal('0.05')
        net_seller_amount = price * (Decimal('1.00') - tax_rate)

        credit = process_atomic_wallet_update(
            team_id=seller.id,
            amount=net_seller_amount,
            currency='BUDGET',
            transaction_type='DEPOSIT',
            description=f"فروش مزایده‌ای بازیکن {listing.player.name} (با کسر ۵٪ مالیات)"
        )
        if not credit.get('success'):
            transaction.set_rollback(True)
            return {'success': False, 'error': credit.get('error', 'Settlement failed')}

        player = listing.player
        player.team = buyer
        player.pes_transfer_applied = False
        player.save(update_fields=['team', 'pes_transfer_applied'])

        listing.status = 'SOLD'
        listing.save(update_fields=['status'])

        TransferHistory.objects.create(
            player=player,
            seller_team=seller,
            buyer_team=buyer,
            price_usd=price,
            transfer_type='AUCTION'
        )

        TransferLog.objects.create(
            event_type='TRANSFER_FINALIZED',
            description=f"برنده مزایده مارکت: {player.name} با بالاترین پیشنهاد {float(price):,.0f} $ توسط {buyer.name} از {seller.name} خریداری شد.",
        )
        notify_admin(f"🔨 پایان مزایده: بازیکن {player.name} با مبلغ نهایی ${float(price):,.0f} به {buyer.name} واگذار گردید.")

        return {
            'success': True,
            'winner': buyer.name,
            'final_price': price
        }


@transaction.atomic
def auto_release_overflow_players(team_id: int) -> dict:
    """
    Automatically releases players to free agency if team size exceeds camp capacity.
    Releases lowest overall players first.
    """
    try:
        team = Team.objects.select_for_update().get(id=team_id)
    except Team.DoesNotExist:
        return {'success': False, 'error': 'تیم یافت نشد.'}

    players = list(team.players.select_for_update().order_by('pk'))
    total_count = len(players)

    if total_count <= team.max_squad_size:
        return {'success': True, 'released_count': 0, 'message': 'تیم در حد مجاز است.'}

    sorted_players = sorted(
        players,
        key=lambda p: p.overall + (p.potential_ovr / 2.0) - (p.age * 2.0)
    )

    overflow_count = total_count - team.max_squad_size
    released_players = sorted_players[:overflow_count]

    released_names = []
    with transaction.atomic():
        for player in released_players:
            TransferListing.objects.filter(player=player, status='ACTIVE').update(status='CANCELLED')
            released_names.append(player.name)
            player.team = None
            player.save(update_fields=['team'])

            TransferHistory.objects.create(
                player=player,
                seller_team=team,
                buyer_team=None,
                price_usd=Decimal('0.00'),
                transfer_type='AUTO_RELEASE'
            )

    return {
        'success': True,
        'released_count': overflow_count,
        'released_players': released_names,
        'message': f"{overflow_count} بازیکن مازاد به لیست آزاد انتقال یافتند."
    }
