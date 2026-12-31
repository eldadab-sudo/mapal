from billing.access import sandbox_status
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
    return render(request,"account.html",{"alias":request.user.username,"checkout":billing.enabled(),"trial":sandbox_status(request.user)})

urlpatterns = [
    path("checkout/",billing.create),path("confirm/",billing.confirm),
    path("",account),
    path("signup/",signup),
    path("login/",LoginView.as_view(template_name="account.html")),
    path("logout/",LogoutView.as_view()),
]
