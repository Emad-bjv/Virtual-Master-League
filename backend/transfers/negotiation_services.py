from .services import roster_error, valid_price
from .models import TransferListing
from decimal import Decimal
from django.db import transaction
from django.db.models import Q
from teams.models import Team, Player
from transfers.models import TransferOffer, TransferLog, TransferHistory
from economy.services import process_atomic_wallet_update
from realtime.events import notify_admin
from notifications.services import create_notification

def create_transfer_offer(sender_team_id, receiver_team_id, target_player_id, data):
    try:
        sender = Team.objects.filter(id=sender_team_id).first()
        receiver = Team.objects.filter(id=receiver_team_id).first()
        if not sender:
            return {'success': False, 'error': 'تیم مبدأ (پیشنهاد دهنده) مشخص نیست یا یافت نشد.'}
        if not receiver:
            return {'success': False, 'error': 'تیم مقصد یافت نشد.'}

        if getattr(sender, 'is_transfer_banned', False):
            ban_date = sender.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if sender.transfer_ban_until else "مدت نامعلوم"
            return {'success': False, 'error': f'باشگاه شما به دلیل رای کمیته انضباطی تا {ban_date} از هرگونه فعالیت در نقل‌وانتقالات محروم است.'}

        if getattr(receiver, 'is_transfer_banned', False):
            ban_date = receiver.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if receiver.transfer_ban_until else "مدت نامعلوم"
            return {'success': False, 'error': f'باشگاه مقصد ({receiver.name}) تا {ban_date} به دلیل رای انضباطی در محرومیت نقل‌وانتقالاتی است.'}
            
        if sender.id == receiver.id:
            return {'success': False, 'error': 'امکان ارسال پیشنهاد برای بازیکنان تیم خودتان وجود ندارد.'}

        target_player = Player.objects.filter(id=target_player_id).first()
        if not target_player:
            return {'success': False, 'error': 'بازیکن مورد نظر یافت نشد.'}
            
        seller = target_player.team
        if not seller or seller.id not in [sender.id, receiver.id]:
            return {'success': False, 'error': f'بازیکن در هیچ‌یک از دو تیم {sender.name} یا {receiver.name} حضور ندارد.'}
            
        if target_player.loan_owner_team_id is not None:
            return {'success': False, 'error': 'این بازیکن در حال حاضر به صورت قرضی در تیم فعلی حضور دارد و قابلیت فروش یا انتقال مجدد را ندارد.'}
        
        buyer = receiver if sender.id == seller.id else sender
        is_sender_seller = (sender.id == seller.id)

        offer_type = data.get('offer_type', 'DIRECT_TRANSFER')
        raw_cash = data.get('cash_amount', 0.00)
        try:
            cash_amount = Decimal(str(raw_cash or 0))
        except (ArithmeticError, ValueError):
            return {'success': False, 'error': 'مبلغ نامعتبر است.'}
        if not cash_amount.is_finite() or (cash_amount != 0 and not valid_price(cash_amount)):
            return {'success': False, 'error': 'مبلغ نامعتبر است.'}

        # If sender is buyer, validate buyer's current budget
        if not is_sender_seller and cash_amount > buyer.budget:
            return {
                'success': False, 
                'error': f'بودجه باشگاه شما ({float(buyer.budget):,.0f} $) برای این پیشنهاد ({float(cash_amount):,.0f} $) کافی نیست.'
            }

        loan_duration = int(data.get('loan_duration_matches', 0) or 0)
        swap_player_ids = data.get('swap_players') or data.get('swap_player_ids') or []
        
        if swap_player_ids:
            if Player.objects.filter(id__in=swap_player_ids, loan_owner_team__isnull=False).exists():
                return {'success': False, 'error': 'یکی از بازیکنان انتخاب شده برای معاوضه، بازیکن قرضی است و نمی‌تواند مجدداً معامله شود.'}
            
            # STRICT RULE: In all trades/counter-offers, swap players MUST belong to the Buyer!
            invalid_swaps = Player.objects.filter(id__in=swap_player_ids).exclude(team=buyer)
            if invalid_swaps.exists():
                return {
                    'success': False,
                    'error': f'تمام بازیکنان معاوضه‌ای باید متعلق به تیم خریدار ({buyer.name}) باشند.'
                }

        # Validate buyer squad capacity (25 base, up to 32 with training camp)
        net_incoming = 1 - (len(swap_player_ids) if swap_player_ids else 0)
        if net_incoming > 0 and (buyer.players.count() + net_incoming) > buyer.max_squad_size:
            return {
                'success': False,
                'error': f'ظرفیت لیست بازیکنان تیم خریدار ({buyer.name}) تکمیل است ({buyer.players.count()} از حداکثر {buyer.max_squad_size} بازیکن). ابتدا باید بازیکن مازاد را آزاد یا معاوضه کنید.'
            }
                
        parent_offer_id = data.get('parent_offer', None)
        message = str(data.get('message', '') or '').strip()[:250]
        
        with transaction.atomic():
            # Automatically supersede any previous pending offers between these two teams for this player
            TransferOffer.objects.filter(
                status='PENDING',
                target_player=target_player
            ).filter(
                (Q(sender_team=sender, receiver_team=receiver) | Q(sender_team=receiver, receiver_team=sender))
            ).update(status='SUPERSEDED')

            offer = TransferOffer.objects.create(
                sender_team=sender,
                receiver_team=receiver,
                target_player=target_player,
                offer_type=offer_type,
                cash_amount=cash_amount,
                loan_duration_matches=loan_duration,
                status='PENDING',
                message=message
            )
            if swap_player_ids:
                players = Player.objects.filter(id__in=swap_player_ids, team=buyer)
                offer.swap_players.set(players)
                
            msg_suffix = f"\n💬 یادداشت مربی: {message}" if message else ""
            msg_log = f" | پیام: {message}" if message else ""

            if parent_offer_id:
                parent = TransferOffer.objects.filter(id=parent_offer_id).first()
                if parent:
                    parent.status = 'COUNTERED'
                    parent.save(update_fields=['status'])
                    offer.parent_offer = parent
                    offer.save()
                
                swap_names = ""
                if swap_player_ids and offer.swap_players.exists():
                    swap_names = " + معاوضه: " + "، ".join([p.name for p in offer.swap_players.all()])
                desc = f"تیم {sender.name} یک پیشنهاد متقابل (مبلغ: {float(cash_amount):,.0f} ${swap_names}) برای {target_player.name} به تیم {receiver.name} ارسال کرد.{msg_suffix}"
                TransferLog.objects.create(
                    event_type='COUNTER_OFFER',
                    description=desc,
                    related_offer=offer
                )
                notify_admin(f"🔄 پیشنهاد متقابل: تیم {sender.name} پیشنهاد جدیدی به ارزش ${float(cash_amount):,.0f}{swap_names} برای {target_player.name} به {receiver.name} فرستاد.{msg_log}")
                create_notification(
                    team=receiver,
                    category='TRANSFER',
                    title='🔄 پیشنهاد متقابل در مذاکرات',
                    message=f"باشگاه {sender.name} شرایط و پیشنهاد جدیدی به مبلغ ${float(cash_amount):,.0f}{swap_names} برای بازیکن {target_player.name} به شما ارسال کرد.{msg_suffix}"
                )
            else:
                swap_names = ""
                if swap_player_ids and offer.swap_players.exists():
                    swap_names = " + معاوضه: " + "، ".join([p.name for p in offer.swap_players.all()])
                desc = f"تیم {sender.name} پیشنهادی به مبلغ {float(cash_amount):,.0f} ${swap_names} برای جذب {target_player.name} به تیم {receiver.name} ارسال کرد.{msg_suffix}"
                TransferLog.objects.create(
                    event_type='OFFER_MADE',
                    description=desc,
                    related_offer=offer
                )
                notify_admin(f"📢 پیشنهاد جدید: تیم {sender.name} پیشنهاد رسمی به مبلغ ${float(cash_amount):,.0f}{swap_names} برای {target_player.name} به {receiver.name} ارسال کرد.{msg_log}")
                create_notification(
                    team=receiver,
                    category='TRANSFER',
                    title='📩 پیشنهاد رسمی خرید بازیکن',
                    message=f"باشگاه {sender.name} پیشنهادی رسمی به مبلغ ${float(cash_amount):,.0f}{swap_names} برای جذب {target_player.name} به باشگاه شما فرستاده است.{msg_suffix}"
                )
                
        return {'success': True, 'offer_id': offer.id}
    except Exception as e:
        return {'success': False, 'error': f'خطا در پردازش پیشنهاد: {str(e)}'}

def accept_transfer_offer(offer_id, user_team_id):
    try:
        with transaction.atomic():
            offer = TransferOffer.objects.select_for_update().filter(id=offer_id).first()
            if not offer:
                return {'success': False, 'error': 'پیشنهاد یافت نشد.'}
            if offer.receiver_team_id != user_team_id:
                return {'success': False, 'error': 'این پیشنهاد متعلق به تیم شما برای تصمیم‌گیری نیست.'}
            if offer.status != 'PENDING':
                return {'success': False, 'error': f'این پیشنهاد دیگر در وضعیت بررسی نیست (وضعیت: {offer.get_status_display()}).'}
                
            teams = {t.pk: t for t in Team.objects.select_for_update().filter(
                pk__in=[offer.sender_team_id, offer.receiver_team_id]).order_by('pk')}
            offer.sender_team = teams[offer.sender_team_id]
            offer.receiver_team = teams[offer.receiver_team_id]
            target_p = Player.objects.select_for_update().get(pk=offer.target_player_id)
            offer.target_player = target_p
            seller = target_p.team
            if not seller or seller.id not in [offer.sender_team_id, offer.receiver_team_id]:
                return {'success': False, 'error': 'تیم مالک بازیکن هدف مشخص نیست.'}
            buyer = offer.sender_team if offer.receiver_team_id == seller.id else offer.receiver_team

            if getattr(buyer, 'is_transfer_banned', False):
                ban_date = buyer.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if buyer.transfer_ban_until else "مدت نامعلوم"
                return {'success': False, 'error': f'تیم خریدار ({buyer.name}) به دلیل رای کمیته انضباطی تا {ban_date} از ثبت قرارداد محروم است.'}

            if getattr(seller, 'is_transfer_banned', False):
                ban_date = seller.transfer_ban_until.strftime("%Y/%m/%d %H:%M") if seller.transfer_ban_until else "مدت نامعلوم"
                return {'success': False, 'error': f'تیم فروشنده ({seller.name}) به دلیل رای کمیته انضباطی تا {ban_date} در محرومیت نقل‌وانتقالاتی است.'}

            if offer.cash_amount != 0 and not valid_price(offer.cash_amount):
                return {'success': False, 'error': 'مبلغ نامعتبر است.'}
            swaps = list(offer.swap_players.select_for_update().order_by('pk'))
            if any(p.team_id != buyer.id or p.loan_owner_team_id for p in swaps):
                return {'success': False, 'error': 'مالک بازیکن معاوضه تغییر کرده است.'}
            error = roster_error(buyer, [target_p], swaps)
            if not error and swaps:
                error = roster_error(seller, swaps, [target_p])
            if error:
                return {'success': False, 'error': error}

            if offer.offer_type in ['DIRECT_TRANSFER', 'SWAP']:
                # Budget check for buyer
                if buyer.budget < offer.cash_amount:
                    return {'success': False, 'error': f'تیم {buyer.name} بودجه کافی برای پرداخت مبلغ معامله ({float(offer.cash_amount):,.0f} $) ندارد.'}
                    
                # Perform atomic wallet transfer (with 5% transfer tax)
                if offer.cash_amount > 0:
                    res_b = process_atomic_wallet_update(buyer.id, -offer.cash_amount, 'BUDGET', 'TRANSFER_BUY', f"خرید {target_p.name}")
                    if not res_b.get('success'):
                        transaction.set_rollback(True)
                        return {'success': False, 'error': res_b.get('error', 'خطا در کسر بودجه خریدار')}
                    tax_rate = Decimal('0.05')
                    net_seller_amount = offer.cash_amount * (Decimal('1.00') - tax_rate)
                    res_s = process_atomic_wallet_update(seller.id, net_seller_amount, 'BUDGET', 'TRANSFER_SELL', f"فروش {target_p.name} (با کسر ۵٪ مالیات)")
                    if not res_s.get('success'):
                        transaction.set_rollback(True)
                        return {'success': False, 'error': res_s.get('error', 'خطا در افزایش بودجه فروشنده')}
                    
                # Move target player to buyer
                target_p.team = buyer
                target_p.loan_owner_team = None
                target_p.loan_matches_left = 0
                target_p.is_starting = False
                target_p.x_coord = 0.0
                target_p.y_coord = 0.0
                target_p.pes_transfer_applied = False
                target_p.save()
                
                # Move swap players: all swap players belong to buyer and move to seller
                if offer.offer_type == 'SWAP':
                    for sp in offer.swap_players.all():
                        sp.team = seller
                        sp.loan_owner_team = None
                        sp.loan_matches_left = 0
                        sp.is_starting = False
                        sp.x_coord = 0.0
                        sp.y_coord = 0.0
                        sp.pes_transfer_applied = False
                        sp.save()
                        
            elif offer.offer_type == 'LOAN':
                if buyer.budget < offer.cash_amount:
                    return {'success': False, 'error': f'تیم {buyer.name} بودجه کافی برای مبلغ قرضی ندارد.'}
                    
                if offer.cash_amount > 0:
                    res_b = process_atomic_wallet_update(buyer.id, -offer.cash_amount, 'BUDGET', 'LOAN_FEE', f"قرض {target_p.name}")
                    if not res_b.get('success'):
                        transaction.set_rollback(True)
                        return {'success': False, 'error': res_b.get('error', 'خطا در کسر بودجه قرضی')}
                    tax_rate = Decimal('0.05')
                    net_seller_amount = offer.cash_amount * (Decimal('1.00') - tax_rate)
                    res_s = process_atomic_wallet_update(seller.id, net_seller_amount, 'BUDGET', 'LOAN_FEE_RECEIVED', f"انتقال قرضی {target_p.name} (با کسر ۵٪ مالیات)")
                    if not res_s.get('success'):
                        transaction.set_rollback(True)
                        return {'success': False, 'error': res_s.get('error', 'خطا در افزایش بودجه قرض‌دهنده')}
                    
                # Move target player for loan
                target_p.team = buyer
                target_p.loan_owner_team = seller
                target_p.loan_matches_left = offer.loan_duration_matches
                target_p.is_starting = False
                target_p.x_coord = 0.0
                target_p.y_coord = 0.0
                target_p.pes_transfer_applied = False
                target_p.save()
                
                # Move swap players for mutual loan (Loan Swap)
                for sp in offer.swap_players.all():
                    if sp.team_id == buyer.id:
                        sp.team = seller
                        sp.loan_owner_team = buyer
                    elif sp.team_id == seller.id:
                        sp.team = buyer
                        sp.loan_owner_team = seller
                    sp.loan_matches_left = offer.loan_duration_matches
                    sp.is_starting = False
                    sp.x_coord = 0.0
                    sp.y_coord = 0.0
                    sp.pes_transfer_applied = False
                    sp.save()
                
            offer.status = 'ACCEPTED'
            offer.save(update_fields=['status'])
            
            # Cancel all other pending offers on this player across the league
            TransferOffer.objects.filter(
                target_player=offer.target_player,
                status='PENDING'
            ).exclude(id=offer.id).update(status='CANCELLED')
            
            # Ensure both clubs maintain 11 starters on the pitch
            ensure_team_starting_eleven(seller)
            ensure_team_starting_eleven(buyer)
            
            TransferListing.objects.filter(
                player_id__in=[target_p.pk, *(p.pk for p in swaps)], status='ACTIVE'
            ).update(status='CANCELLED')
            # Log Transfer History for target player
            TransferHistory.objects.create(
                player=offer.target_player,
                seller_team=seller,
                buyer_team=buyer,
                price_usd=offer.cash_amount,
                transfer_type=offer.offer_type
            )
            
            # Log Transfer History for each swap player to guarantee visibility in PES Transfers & Recent feeds
            if offer.offer_type == 'SWAP':
                for sp in offer.swap_players.all():
                    TransferHistory.objects.create(
                        player=sp,
                        seller_team=buyer,
                        buyer_team=seller,
                        price_usd=Decimal('0.00'),
                        transfer_type='SWAP'
                    )
            elif offer.offer_type == 'LOAN':
                for sp in offer.swap_players.all():
                    sp_seller = buyer if sp.loan_owner_team_id == buyer.id else seller
                    sp_buyer = seller if sp_seller == buyer else buyer
                    TransferHistory.objects.create(
                        player=sp,
                        seller_team=sp_seller,
                        buyer_team=sp_buyer,
                        price_usd=Decimal('0.00'),
                        transfer_type='LOAN'
                    )
            deal_desc = f"انتقال رسمی: {offer.target_player.name} با مبلغ {float(offer.cash_amount):,.0f} $ از {seller.name} به تیم {buyer.name} پیوست."
            TransferLog.objects.create(
                event_type='TRANSFER_FINALIZED',
                description=deal_desc,
                related_offer=offer
            )
            notify_admin(f"🚨 توافق و انتقال رسمی: {offer.target_player.name} با مبلغ ${float(offer.cash_amount):,.0f} به {buyer.name} پیوست!")
            
            # In-app notifications for both Buyer and Seller
            create_notification(
                team=buyer,
                category='TRANSFER',
                title='🎉 توافق نهایی و انتقال بازیکن',
                message=f"انتقال رسمی با موفقیت نهایی شد: {offer.target_player.name} با مبلغ ${float(offer.cash_amount):,.0f} به باشگاه شما پیوست."
            )
            create_notification(
                team=seller,
                category='TRANSFER',
                title='💼 انتقال رسمی بازیکن به تیم خریدار',
                message=f"انتقال رسمی: بازیکن {offer.target_player.name} با مبلغ ${float(offer.cash_amount):,.0f} به تیم {buyer.name} واگذار گردید."
            )
            return {'success': True}
    except Exception as e:
        return {'success': False, 'error': f'خطا در نهایی‌سازی انتقال: {str(e)}'}

def ensure_team_starting_eleven(team):
    """
    Ensures a team maintains 11 starting players if available in the squad.
    If starters < 11, promotes top bench players to is_starting=True.
    """
    if not team:
        return
    current_starters = team.players.filter(is_starting=True).count()
    if current_starters < 11:
        needed = 11 - current_starters
        bench_players = list(team.players.filter(is_starting=False).order_by('-overall')[:needed])
        for bp in bench_players:
            bp.is_starting = True
            bp.save(update_fields=['is_starting'])
    team.update_star_rating(save=True)

def reject_transfer_offer(offer_id, user_team_id, rejection_reason=None):
    try:
        with transaction.atomic():
            offer = TransferOffer.objects.filter(id=offer_id).first()
            if not offer:
                return {'success': False, 'error': 'پیشنهاد یافت نشد.'}
            if offer.status != 'PENDING':
                return {'success': False, 'error': 'این پیشنهاد دیگر معتبر نیست.'}
                
            is_receiver = (offer.receiver_team_id == user_team_id)
            is_sender = (offer.sender_team_id == user_team_id)
            
            if not is_receiver and not is_sender:
                return {'success': False, 'error': 'شما دسترسی به این پیشنهاد را ندارید.'}
                
            if is_receiver:
                clean_reason = str(rejection_reason or '').strip()[:250]
                offer.status = 'REJECTED'
                offer.rejection_reason = clean_reason
                reason_text = f"\n💬 علت رد پیشنهاد: {clean_reason}" if clean_reason else ""
                reason_log = f" | دلیل رد: {clean_reason}" if clean_reason else ""
                log_desc = f"پیشنهاد تیم {offer.sender_team.name} برای {offer.target_player.name} توسط تیم {offer.receiver_team.name} رد شد.{reason_text}"
                event_type = 'OFFER_REJECTED'
                notify_admin(f"❌ رد پیشنهاد: پیشنهاد انتقال {offer.target_player.name} توسط {offer.receiver_team.name} رد شد.{reason_log}")
                create_notification(
                    team=offer.sender_team,
                    category='TRANSFER',
                    title='❌ رد پیشنهاد انتقال',
                    message=f"باشگاه {offer.receiver_team.name} پیشنهاد شما برای جذب بازیکن {offer.target_player.name} را رد کرد.{reason_text}"
                )
                offer.save(update_fields=['status', 'rejection_reason'])
            else:
                offer.status = 'CANCELLED'
                log_desc = f"پیشنهاد ثبت شده برای {offer.target_player.name} توسط تیم {offer.sender_team.name} لغو شد."
                event_type = 'OFFER_CANCELLED'
                notify_admin(f"🚫 لغو پیشنهاد: پیشنهاد ثبت‌شده برای {offer.target_player.name} توسط {offer.sender_team.name} لغو گردید.")
                offer.save(update_fields=['status'])
            
            TransferLog.objects.create(
                event_type=event_type,
                description=log_desc,
                related_offer=offer
            )
            return {'success': True, 'status': offer.status}
    except Exception as e:
        return {'success': False, 'error': f'خطا در لغو یا رد پیشنهاد: {str(e)}'}

def release_player(player_id, user_team_id):
    try:
        with transaction.atomic():
            player = Player.objects.select_for_update().filter(id=player_id, team_id=user_team_id).first()
            if not player:
                return {'success': False, 'error': 'بازیکن یافت نشد یا متعلق به این تیم نیست.'}
            if player.loan_owner_team is not None:
                return {'success': False, 'error': 'این بازیکن به صورت قرضی در تیم شما حضور دارد و قابلیت آزادسازی یا فسخ یکطرفه ندارد.'}
            team = player.team
            
            # 20% of market value (or wage * 50 fallback)
            market_val = Decimal(str(player.market_value)) if (player.market_value and player.market_value > 0) else (player.wage * Decimal('50.0'))
            refund = market_val * Decimal('0.20')
            
            TransferListing.objects.filter(player=player, status='ACTIVE').update(status='CANCELLED')
            player.team = None
            player.is_starting = False
            player.is_free_agent = True
            player.pes_transfer_applied = False
            player.save()
            
            # Ensure team retains 11 starting players if available
            ensure_team_starting_eleven(team)
            
            if refund > 0:
                process_atomic_wallet_update(team.id, refund, 'BUDGET', 'PLAYER_RELEASE', f"آزادسازی {player.name}")
                
            TransferHistory.objects.create(
                player=player,
                seller_team=team,
                buyer_team=None,
                price_usd=refund,
                transfer_type='RELEASE'
            )
            release_desc = f"تیم {team.name} قرارداد {player.name} را فسخ کرد و {float(refund):,.0f} دلار دریافت نمود."
            TransferLog.objects.create(
                event_type='PLAYER_RELEASED',
                description=release_desc
            )
            notify_admin(f"📄 فسخ قرارداد: تیم {team.name} قرارداد {player.name} را فسخ کرد و بازیکن آزاد شد.")
            create_notification(
                team=team,
                category='TRANSFER',
                title='📄 فسخ قرارداد بازیکن',
                message=f"قرارداد بازیکن {player.name} فسخ گردید و مبلغ ${float(refund):,.0f} به عنوان غرامت/بازگشت مالی به بودجه باشگاه واریز شد."
            )
            return {'success': True, 'refund': float(refund)}
    except Exception as e:
        return {'success': False, 'error': f'خطا در فسخ قرارداد: {str(e)}'}
