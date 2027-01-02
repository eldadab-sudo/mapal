import os
import tempfile
import unittest
from unittest.mock import patch
from pathlib import Path
from startup import configure

class Boot(unittest.TestCase):
    def test_railway(self):
        mask=os.umask(0o077)
        self.addCleanup(os.umask,mask)
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {
            "RAILWAY_ENVIRONMENT_ID":"test", "RAILWAY_PUBLIC_DOMAIN":"example.org",
            "RAILWAY_VOLUME_MOUNT_PATH":d},clear=True):
            configure()
            key=os.environ.pop("MAPAL_SECRET")
            configure()
            self.assertEqual(key,os.environ["MAPAL_SECRET"])
            self.assertEqual(os.environ["MAPAL_HOST"],"example.org")
            self.assertEqual((Path(d)/".django-key").stat().st_mode & 0o777,0o600)
            os.environ["MAPAL_LOCAL"]="1"
            with self.assertRaises(RuntimeError):
                configure()
            del os.environ["MAPAL_LOCAL"],os.environ["RAILWAY_VOLUME_MOUNT_PATH"]
            with self.assertRaises(RuntimeError):
                configure()

    def test_reject_transient_storage(self):
        with tempfile.TemporaryDirectory() as d, patch.dict(os.environ, {
            "RAILWAY_ENVIRONMENT_ID":"test", "RAILWAY_VOLUME_MOUNT_PATH":d}, clear=True):
            volume = Path(d)
            (volume / "outside").symlink_to(volume.parent, target_is_directory=True)
            for path in ("", ":memory:", "local.sqlite3", d, volume / ".django-key",
                         volume / ".." / "copy.sqlite3", volume / "outside" / "db.sqlite3"):
                with self.subTest(path=path), self.assertRaises(RuntimeError):
                    os.environ["MAPAL_DB"] = str(path)
                    configure()
            self.assertFalse((volume / ".django-key").exists())

    def test_restart_preserves_account_and_membership(self):
        import subprocess
        import sys
        setup = """
from startup import configure
configure()
import django
django.setup()
from django.core.management import call_command
call_command('migrate',interactive=False,verbosity=0)
from django.contrib.auth import get_user_model
from django.utils import timezone
from billing.models import TrialOrder
from billing.access import membership
"""
        create = """
user = get_user_model().objects.create_user('restartdemo')
TrialOrder.objects.create(user=user, order='TEST', plan='month', price=99,
                          paid_at=timezone.now(), capture='SIMULATED')
"""
        check = """
user = get_user_model().objects.get(username='restartdemo')
if not membership(user,live=False)['active'] or membership(user,live=True)['active']:
    raise RuntimeError('Membership isolation failed after restart')
"""
        with tempfile.TemporaryDirectory() as d:
            env = {k:os.environ[k] for k in ('PATH','PYTHONPATH') if k in os.environ}
            env.update(RAILWAY_ENVIRONMENT_ID='test', RAILWAY_VOLUME_MOUNT_PATH=d,
                       RAILWAY_PUBLIC_DOMAIN='example.org', DJANGO_SETTINGS_MODULE='settings')
            for phase in (create, check):
                subprocess.run([sys.executable,'-c',setup+phase], check=True,
                               cwd=Path(__file__).resolve().parent, env=env, timeout=30)
            self.assertEqual((Path(d)/'mapal.sqlite3').stat().st_mode & 0o777, 0o600)
