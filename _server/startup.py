"""Bootstrap one Railway replica on its persistent volume."""
import os
import secrets
import sys
from pathlib import Path
from subprocess import run

def configure():
    directory = Path(os.environ.get("RAILWAY_VOLUME_MOUNT_PATH", "/data"))
    if not directory.is_dir():
        raise RuntimeError("A mounted data directory is required")
    if os.getenv("RAILWAY_ENVIRONMENT_ID"):
        if not os.getenv("RAILWAY_VOLUME_MOUNT_PATH") or os.getenv("MAPAL_LOCAL") == "1":
            raise RuntimeError("Railway needs a volume and HTTPS")
        # SQLite journals and the database must survive container replacement.
        if not directory.is_absolute() or directory.resolve() == Path("/"):
            raise RuntimeError("Invalid Railway volume path")
        volume = directory.resolve()
        database = Path(os.environ.get("MAPAL_DB", str(volume / "mapal.sqlite3")))
        if not database.is_absolute():
            raise RuntimeError("Railway requires an absolute database path")
        database = database.resolve()
        if (not database.is_relative_to(volume) or not database.parent.is_dir()
                or database == volume / ".django-key"
                or (database.exists() and not database.is_file())):
            raise RuntimeError("Database must be a file on the Railway volume")
        os.environ["MAPAL_DB"] = str(database)
    os.umask(0o077)
    os.environ.setdefault("MAPAL_DB", str(directory / "mapal.sqlite3"))
    if not os.getenv("MAPAL_SECRET"):
        key = directory / ".django-key"
        try:
            with key.open("x", encoding="ascii") as stream:
                stream.write(secrets.token_urlsafe(64))
        except FileExistsError:
            pass
        value = key.read_text(encoding="ascii").strip()
        if len(value) < 64:
            raise RuntimeError("Invalid stored key")
        os.environ["MAPAL_SECRET"] = value
    if not os.getenv("MAPAL_HOST") and os.getenv("RAILWAY_PUBLIC_DOMAIN"):
        os.environ["MAPAL_HOST"] = os.environ["RAILWAY_PUBLIC_DOMAIN"]

if __name__ == "__main__":
    configure()
    run([sys.executable, "-m", "django", "migrate", "--noinput"], check=True)
    os.execlp("gunicorn", "gunicorn", "--bind", "0.0.0.0:"+os.getenv("PORT","8000"),
              "--threads", "3", "wsgi:application")
