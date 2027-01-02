"""Make an offline recovery copy without modifying the running database."""
import os
from contextlib import closing
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

from django.core.management.base import BaseCommand, CommandError
from django.db import connection


class Command(BaseCommand):
    help = "Write a new private SQLite snapshot without sessions or recovery codes."

    def add_arguments(self, parser):
        parser.add_argument("destination", type=Path)

    def handle(self, *args, **options):
        destination = Path(options["destination"])
        if connection.vendor != "sqlite" or connection.in_atomic_block:
            raise CommandError("Requires SQLite outside a transaction")
        if not destination.is_absolute() or not destination.parent.is_dir():
            raise CommandError("Specify an absolute path in an existing private directory")
        directory = destination.parent
        if directory.stat().st_mode & 0o077 or directory.stat().st_uid != os.getuid():
            raise CommandError("Use a directory owned by this user with permissions 0700")
        connection.ensure_connection()
        try:
            with TemporaryDirectory(dir=directory) as temp:
                copy = Path(temp) / "snapshot.sqlite3"
                copy.touch(mode=0o600, exist_ok=False)
                with closing(sqlite3.connect(copy)) as db:
                    connection.connection.backup(db)
                    db.execute("PRAGMA journal_mode=DELETE")
                    db.execute("PRAGMA secure_delete=ON")
                    with db:
                        db.execute("DELETE FROM django_session")
                        db.execute("DELETE FROM billing_recoverycode")
                    db.execute("VACUUM")
                    if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                        raise CommandError("Snapshot integrity check failed")
                    if db.execute("PRAGMA foreign_key_check").fetchone():
                        raise CommandError("Snapshot has broken references")
                # Publish only a complete database, never replace a file or symlink.
                os.link(copy, destination)
        except FileExistsError as error:
            raise CommandError("Destination already exists") from error
        except (sqlite3.Error, OSError) as error:
            raise CommandError("Snapshot failed") from error
        return "Snapshot verified"
