FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=secret,id=build_ca if [ -f /run/secrets/build_ca ]; then export PIP_CERT=/run/secrets/build_ca; fi; pip install --no-cache-dir -r requirements.txt
COPY *.py ./
COPY templates templates
COPY billing billing
ENV DJANGO_SETTINGS_MODULE=settings MAPAL_DB=/data/mapal.sqlite3 PYTHONDONTWRITEBYTECODE=1
CMD ["sh","-ec","test -d /data && python -m django migrate --noinput && exec gunicorn --bind 0.0.0.0:${PORT:-8000} --threads 3 wsgi:application"]
