import os
from pathlib import Path
from datetime import timedelta

BASE = Path(__file__).resolve().parent
SECRET_KEY = os.environ["MAPAL_SECRET"]
LOCAL = os.environ.get("MAPAL_LOCAL") == "1"
ALLOWED_HOSTS = ["127.0.0.1", "localhost"] if LOCAL else [os.environ["MAPAL_HOST"]]
ROOT_URLCONF = "portal"
INSTALLED_APPS = ["django.contrib." + app for app in ("auth","contenttypes","sessions")] + ["axes"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "axes.middleware.AxesMiddleware",
]
DATABASES = {"default":{"ENGINE":"django.db.backends.sqlite3",
                        "NAME":os.environ["MAPAL_DB"]}}
TEMPLATES = [{"BACKEND":"django.template.backends.django.DjangoTemplates",
              "DIRS":[BASE/"templates"],"APP_DIRS":True}]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME":"django.contrib.auth.password_validation."+name+"Validator"}
    for name in ("UserAttributeSimilarity","CommonPassword","NumericPassword")
] + [{"NAME":"django.contrib.auth.password_validation.MinimumLengthValidator",
      "OPTIONS":{"min_length":12}}]
AUTHENTICATION_BACKENDS = ["axes.backends.AxesStandaloneBackend","django.contrib.auth.backends.ModelBackend"]
AXES_FAILURE_LIMIT = 6
AXES_COOLOFF_TIME = timedelta(minutes=15)
AXES_LOCKOUT_PARAMETERS = [["username","ip_address"]]
AXES_LOCKOUT_TEMPLATE = "locked.html"
AXES_DISABLE_ACCESS_LOG = True
AXES_SENSITIVE_PARAMETERS = ["password","password1","password2","csrfmiddlewaretoken"]
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = SECURE_SSL_REDIRECT = not LOCAL
SESSION_COOKIE_HTTPONLY = CSRF_COOKIE_HTTPONLY = True
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
SESSION_COOKIE_AGE = 1800
LOGIN_URL = "/login/"
LOGIN_REDIRECT_URL = "/"
LOGOUT_REDIRECT_URL = "/login/"
LANGUAGE_CODE = "he"

INSTALLED_APPS.append("billing")
DEFAULT_AUTO_FIELD="django.db.models.BigAutoField"
if not LOCAL and os.environ.get("RAILWAY_PUBLIC_DOMAIN")==ALLOWED_HOSTS[0]:
    SECURE_PROXY_SSL_HEADER=("HTTP_X_FORWARDED_PROTO","https")
PAYPAL_ID=os.getenv("PAYPAL_SANDBOX_ID")
PAYPAL_SECRET=os.getenv("PAYPAL_SANDBOX_SECRET")
PAYPAL_SELLER=os.getenv("PAYPAL_SANDBOX_SELLER")
TIME_ZONE = "Asia/Jerusalem"
