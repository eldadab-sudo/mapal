"""Unauthenticated Railway probe. Never reads account rows or calls PayPal."""
from django.conf import settings
from django.db import DatabaseError, connection
from django.http import HttpResponse
from django.template import TemplateDoesNotExist, TemplateSyntaxError
from django.template.loader import get_template

from billing.views import enabled


def ready():
    try:
        with connection.cursor() as cursor:
            # Validate the deployed schema even when the tables are empty.
            for query in (
                "SELECT id, username FROM auth_user WHERE 1=0",
                "SELECT session_key FROM django_session WHERE 1=0",
                "SELECT digest FROM billing_recoverycode WHERE 1=0",
                "SELECT capture_requested_at, void_verified_at, refund_verified_at "
                "FROM billing_trialorder WHERE 1=0",
            ):
                cursor.execute(query)
        for template in ("account.html", "confirm.html", "locked.html"):
            get_template(template)
        for name in settings.ASSETS:
            with (settings.LESSONS / name).open("rb") as asset:
                if not asset.read(1):
                    return False
        return not settings.LIVE or enabled()
    except (DatabaseError, OSError, TemplateDoesNotExist, TemplateSyntaxError):
        return False


def probe(get_response):
    # Internal HTTP probes use a separate hostname. Keep normal host and HTTPS
    # enforcement untouched for all application pages.
    def middleware(request):
        if request.path_info != "/readyz":
            return get_response(request)
        if request.method not in ("GET", "HEAD"):
            return HttpResponse(status=405, headers={"Allow": "GET, HEAD"})
        ok = ready()
        return HttpResponse("ok" if ok else "unavailable", status=200 if ok else 503,
                            content_type="text/plain", headers={"Cache-Control": "no-store"})
    return middleware
