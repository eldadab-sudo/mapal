from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.db import OperationalError
from django.test import TestCase, override_settings


@override_settings(SECURE_SSL_REDIRECT=True, LIVE=False)
class Readiness(TestCase):
    def test_internal_probe_without_redirect_or_session(self):
        host = "healthcheck.railway.app"
        response = self.client.get("/readyz", HTTP_HOST=host)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content, b"ok")
        self.assertEqual(response["Cache-Control"], "no-store")
        self.assertFalse(response.cookies)
        self.assertEqual(self.client.head("/readyz").status_code, 200)
        self.assertEqual(self.client.post("/readyz").status_code, 405)
        self.assertEqual(self.client.get("/login/").status_code, 301)
        self.assertEqual(self.client.get("/readyz/").status_code, 301)
        self.assertEqual(self.client.get("/login/", HTTP_HOST=host).status_code, 400)

    def test_closed_on_incomplete_deployment(self):
        with patch("readiness.connection.cursor", side_effect=OperationalError("private")):
            response = self.client.get("/readyz")
            self.assertEqual(response.status_code, 503)
            self.assertEqual(response.content, b"unavailable")
        with TemporaryDirectory() as folder, override_settings(LESSONS=Path(folder)):
            self.assertEqual(self.client.get("/readyz").status_code, 503)
        with override_settings(LIVE=True, PAYPAL_SECRET=None):
            self.assertEqual(self.client.get("/readyz").status_code, 503)
