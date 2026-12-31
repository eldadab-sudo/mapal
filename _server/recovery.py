"""Opt-in adult account recovery without email or student details."""
import hashlib
import secrets

from django import forms
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import SetPasswordForm
from django.db import transaction
from django.shortcuts import redirect, render
from django.views.decorators.cache import never_cache
from django.views.decorators.debug import sensitive_post_parameters, sensitive_variables
from django.views.decorators.http import require_http_methods

from billing.models import RecoveryCode


def digest(code):
    return hashlib.sha256(code.encode()).hexdigest()


class Verify(forms.Form):
    password = forms.CharField(label="הסיסמה הנוכחית", strip=False,
                               widget=forms.PasswordInput)


@sensitive_post_parameters()
@never_cache
@login_required
@require_http_methods(["GET", "POST"])
@sensitive_variables()
def issue(request):
    form = Verify(request.POST if request.method == "POST" else None)
    if form.is_valid():
        if request.user.check_password(form.cleaned_data["password"]):
            code = secrets.token_urlsafe(32)
            RecoveryCode.objects.update_or_create(user=request.user,
                                                   defaults={"digest": digest(code)})
            return render(request, "account.html", {"code": code})
        form.add_error("password", "הסיסמה שגויה")
    return render(request, "account.html", {"issue": True, "form": form})


class Reset(SetPasswordForm):
    code = forms.CharField(label="קוד שחזור", max_length=64,
                           widget=forms.PasswordInput(attrs={"autocomplete": "off"}))
    field_order = ["code", "new_password1", "new_password2"]


@sensitive_post_parameters()
@never_cache
@require_http_methods(["GET", "POST"])
@sensitive_variables()
def recover(request):
    if request.user.is_authenticated:
        return redirect("/")
    data = request.POST if request.method == "POST" else None
    record = None
    if data is not None:
        record = RecoveryCode.objects.select_related("user").filter(
            digest=digest(data.get("code", "").strip()), user__is_active=True).first()
    form = Reset(record.user if record else None, data)
    if form.is_valid() and record:
        with transaction.atomic():
            # A concurrent reset or replacement must invalidate this request too.
            deleted, _ = RecoveryCode.objects.filter(pk=record.pk, digest=record.digest).delete()
            if deleted:
                form.user.set_password(form.cleaned_data["new_password1"])
                form.user.save(update_fields=["password"])
                return redirect("/login/?reset=1")
    if data is not None and (not record or not form.errors):
        form.add_error("code", "הקוד שגוי או שכבר השתמשתם בו.")
    return render(request, "account.html", {"recover": True, "form": form})
