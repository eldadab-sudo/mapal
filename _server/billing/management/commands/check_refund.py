"""Read one order from PayPal. This never requests a refund or a capture."""
from urllib.parse import quote

import requests
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from billing.models import TrialOrder
from billing.views import access_token, api


class Command(BaseCommand):
    help = "Verify full refund status by PayPal order ID in the configured environment"

    def add_arguments(self, parser):
        parser.add_argument("order_id")

    def handle(self, order_id, **options):
        order = TrialOrder.objects.filter(
            order=order_id, live=settings.LIVE, paid_at__isnull=False,
            capture__isnull=False).exclude(capture="").first()
        if not order:
            raise CommandError("No matching captured order")
        if order.refund_verified_at:
            return "Already verified"
        if not all((settings.PAYPAL_ID, settings.PAYPAL_SECRET, settings.PAYPAL_SELLER)):
            raise CommandError("Missing merchant configuration")
        try:
            response = requests.get(
                api() + "/v2/checkout/orders/" + quote(order.order, safe=""),
                headers={"Authorization": "Bearer " + access_token()},
                timeout=12, allow_redirects=False)
            if response.status_code != 200:
                raise CommandError("Order lookup failed")
            data = response.json()
            unit, = data["purchase_units"]
            capture, = unit["payments"]["captures"]
            if (data["id"] != order.order or capture["id"] != order.capture
                    or unit["payee"]["merchant_id"] != settings.PAYPAL_SELLER
                    or capture["amount"] != {"currency_code":"ILS","value":str(order.price)}):
                raise CommandError("Order details do not match")
            if capture["status"] != "REFUNDED":
                return "No verified full refund. Access unchanged"
        except (requests.RequestException, ValueError, TypeError, KeyError):
            raise CommandError("Cannot verify refund") from None
        TrialOrder.objects.filter(pk=order.pk, capture=order.capture,
                                  refund_verified_at=None).update(refund_verified_at=timezone.now())
        return "Full refund verified"
