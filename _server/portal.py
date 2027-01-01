from django.utils.crypto import salted_hmac
import recovery
from billing.access import membership
from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse
from billing import views as billing
from django import forms
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.views import LoginView, LogoutView
from django.db import IntegrityError, transaction
from django.shortcuts import redirect, render
from django.urls import path
from django.views.decorators.debug import sensitive_post_parameters
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

class AdultSignup(UserCreationForm):
    adult = forms.BooleanField(label="אני בגיל 18 ומעלה")
    def clean_username(self):
        name = super().clean_username()
        if name and "@" in name:
            raise forms.ValidationError("יש לבחור כינוי ללא כתובת דוא״ל.")
        # Count digits across separators, including international phone prefixes.
        if name and sum(c.isdecimal() for c in name) >= 9:
            raise forms.ValidationError("בחרו כינוי עם עד 8 ספרות, בלי מספר טלפון או תעודת זהות.")
        return name

@sensitive_post_parameters()
@never_cache
@require_http_methods(["GET","POST"])
def signup(request):
    if request.user.is_authenticated:
        return redirect("/")
    form = AdultSignup(request.POST if request.method == "POST" else None)
    if request.method == "POST" and form.is_valid():
        try:
            with transaction.atomic():
                user = form.save()
        except IntegrityError:
            form.add_error("username","בחרו כינוי אחר.")
        else:
            login(request,user,backend="django.contrib.auth.backends.ModelBackend")
            return redirect("/")
    return render(request,"account.html",{"form":form,"signup":True})

@never_cache
@login_required
def account(request):
    status = membership(request.user, live=settings.LIVE)
    pending = billing.TrialOrder.objects.filter(
        user=request.user, live=settings.LIVE, capture_requested_at__isnull=False,
        capture__isnull=True, refund_verified_at__isnull=True, void_verified_at__isnull=True
    ).order_by("-capture_requested_at")
    return render(request,"account.html",{
        "pending":pending,
        "alias":request.user.username, "checkout":billing.enabled(),
        "trial":status, "live":settings.LIVE, "terms":settings.TERMS_URL,
    })

def learning_scope(user):
    return salted_hmac("mapal.learning", f"{user.pk}:{user.date_joined}",
                       algorithm="sha256").hexdigest() + ":"


@never_cache
def lesson_session(request):
    if not request.user.is_authenticated or not membership(request.user, live=settings.LIVE)["active"]:
        return HttpResponse(status=403)
    return HttpResponse(learning_scope(request.user), content_type="text/plain")


@never_cache
@login_required
def learn(request, asset="index.html"):
    if asset not in settings.ASSETS:
        raise Http404
    if not membership(request.user, live=settings.LIVE)["active"]:
        return redirect("/")
    source = settings.LESSONS / asset
    if asset == "index.html":
        html = source.read_text(encoding="utf-8")
        # Keep browser progress separate without embedding a name or account ID.
        scope = learning_scope(request.user)
        html = html.replace("<html ", f'<html data-store-scope="{scope}" ', 1)
        marker = '<strong>מידע ועזרה</strong>'
        return HttpResponse(html.replace(marker,
            '<a href="/" style="display:block;padding:12px">המנוי שלי ויציאה</a>' + marker, 1))
    return FileResponse(source.open("rb"))


urlpatterns = [
    path("lesson-session/", lesson_session),
    path("recovery-code/", recovery.issue), path("recover/", recovery.recover),
    path("learn/",learn), path("learn/<str:asset>",learn),
    path("orders/check/",billing.confirm,{"lookup_only":True}),
    path("checkout/",billing.create),path("confirm/",billing.confirm),
    path("",account),
    path("signup/",signup),
    path("login/",LoginView.as_view(template_name="account.html")),
    path("logout/",LogoutView.as_view()),
]
