"""Compute periods from verified captures in one payment environment."""
from calendar import monthrange
from datetime import timedelta, timezone as tz
from django.utils import timezone
from .models import TrialOrder

def extend(start, plan):
    start = start.astimezone(tz.utc)
    if plan == 'day':
        return start + timedelta(hours=24)
    months = {'month': 1, 'year': 12}[plan]
    carry, index = divmod(start.month - 1 + months, 12)
    year, month = start.year + carry, index + 1
    return start.replace(year=year, month=month,
                         day=min(start.day, monthrange(year, month)[1]))

def membership(user, now=None, *, live):
    now = now or timezone.now()
    paid = TrialOrder.objects.filter(
        live=live, user=user, refund_verified_at__isnull=True, paid_at__lte=now, capture__isnull=False,
        plan__in=['day','month','year']
    ).exclude(capture='').order_by('paid_at','pk')
    end = None
    for paid_at, plan in paid.values_list('paid_at','plan').iterator():
        start = max(end, paid_at) if end else paid_at
        end = extend(start, plan)
    return {'expires': end, 'active': bool(end and end > now)}

def sandbox_status(user, now=None):
    return membership(user, now, live=False)
