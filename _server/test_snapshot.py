from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

from django.contrib.auth import get_user_model
from django.core.management import call_command, CommandError
from django.test import TransactionTestCase
from django.test import override_settings
from unittest.mock import patch
import pyrage
from django.utils import timezone

from billing.models import RecoveryCode, TrialOrder


class SnapshotTests(TransactionTestCase):
    @override_settings(LOCAL=True)
    @patch.dict("os.environ", MAPAL_BACKUP_RECIPIENT="")
    def test_recovery_copy(self):
        user = get_user_model().objects.create_user("demo")
        self.client.force_login(user)
        RecoveryCode.objects.create(user=user, digest="dummy")
        TrialOrder.objects.create(user=user, plan="month", price=99, order="demo",
                                  paid_at=timezone.now(), capture="simulated")
        with TemporaryDirectory() as folder:
            path = Path(folder) / "new.sqlite3"
            call_command("snapshot", str(path))
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            with self.assertRaises(CommandError):
                call_command("snapshot", str(path))
            self.assertTrue(RecoveryCode.objects.exists())
            self.assertEqual(self.client.get("/").status_code, 200)
            from contextlib import closing
            with closing(sqlite3.connect(path.as_uri()+"?mode=ro", uri=True)) as db:
                for table in ("django_session", "billing_recoverycode"):
                    self.assertFalse(db.execute(f"SELECT 1 FROM {table}").fetchone())
                self.assertEqual(db.execute(
                    "SELECT username,capture FROM auth_user JOIN billing_trialorder "
                    "ON auth_user.id=user_id").fetchall(), [("demo","simulated")])
            Path(folder).chmod(0o755)
            with self.assertRaises(CommandError):
                call_command("snapshot", str(Path(folder) / "unsafe.sqlite3"))

    @override_settings(LOCAL=False)
    def test_encrypted_recovery(self):
        from contextlib import closing
        user = get_user_model().objects.create_user("demo")
        self.client.force_login(user)
        RecoveryCode.objects.create(user=user, digest="dummy")
        TrialOrder.objects.create(user=user, plan="month", price=99, order="demo",
                                  paid_at=timezone.now(), capture="simulated")
        identity = pyrage.x25519.Identity.generate()
        with TemporaryDirectory() as folder:
            path = Path(folder) / "backup.age"
            for key in ("", "invalid"):
                with patch.dict("os.environ", MAPAL_BACKUP_RECIPIENT=key):
                    with self.assertRaises(CommandError):
                        call_command("snapshot", str(path))
                self.assertFalse(path.exists())
            with patch.dict("os.environ", MAPAL_BACKUP_RECIPIENT=str(identity.to_public())):
                call_command("snapshot", str(path))
                with self.assertRaises(CommandError):
                    call_command("snapshot", str(path))
            self.assertEqual(list(Path(folder).iterdir()), [path])
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            encrypted = path.read_bytes()
            self.assertTrue(encrypted.startswith(b"age-encryption.org/v1"))
            with closing(sqlite3.connect(":memory:")) as restored:
                restored.deserialize(pyrage.decrypt(encrypted, [identity]))
                self.assertEqual(restored.execute("PRAGMA integrity_check").fetchall(), [("ok",)])
                self.assertEqual(restored.execute(
                    "SELECT username,capture FROM auth_user JOIN billing_trialorder "
                    "ON auth_user.id=user_id").fetchall(), [("demo","simulated")])
                for table in ("django_session", "billing_recoverycode"):
                    self.assertFalse(restored.execute(f"SELECT 1 FROM {table}").fetchone())
