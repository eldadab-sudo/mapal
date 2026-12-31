FROM python:3.12-slim
WORKDIR /app
COPY _server/requirements.txt .
RUN --mount=type=secret,id=build_ca if [ -f /run/secrets/build_ca ]; then export PIP_CERT=/run/secrets/build_ca; fi; pip install --no-cache-dir -r requirements.txt
COPY _server/*.py ./
COPY _server/templates templates
COPY _server/billing billing
COPY index.html studio.css trail.svg answers.js applications.js diagnostic.js practice.js progress.js studio.js teaching.js /lessons/
ENV DJANGO_SETTINGS_MODULE=settings PYTHONDONTWRITEBYTECODE=1
CMD ["python","startup.py"]
