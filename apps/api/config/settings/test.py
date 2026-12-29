"""Test Django settings."""

import os

from .base import *  # noqa: F403

DEBUG = False

# Use SQLite in-memory by default for fast isolated unit/smoke tests unless
# USE_POSTGRES_FOR_TESTS=1 is explicitly set in CI or integration environments.
if os.environ.get("USE_POSTGRES_FOR_TESTS") != "1":
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": ":memory:",
        }
    }

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
