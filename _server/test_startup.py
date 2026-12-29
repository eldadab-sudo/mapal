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
