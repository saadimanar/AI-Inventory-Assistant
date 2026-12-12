"""Shared pytest fixtures for the backend.

pytest loads this file automatically before collecting any test in this folder,
so the code at module level below runs before any test module imports `main`.
"""

import os

# --- Force safe, fake configuration BEFORE importing the app -----------------
# main.py reads DATABASE_URL at import time (it builds the SQLAlchemy engine on
# import), so these values must be in place before `from main import app`.
#
# We assign with os.environ[...] = ... (not setdefault) on purpose: setdefault
# would keep any real value already in your shell or a loaded .env, and a test
# run could then talk to production. Overwriting guarantees tests only ever see
# these dummy values.
#
# The database URL points at a port where nothing is listening. SQLAlchemy's
# engine is lazy, so nothing connects unless a test actually runs a query.
os.environ["DATABASE_URL"] = "postgresql+psycopg2://test:test@127.0.0.1:1/test_db"
os.environ["OPENAI_API_KEY"] = "sk-test-dummy-key"
os.environ["OPENSEARCH_URL"] = "http://127.0.0.1:1"
os.environ["SUPABASE_URL"] = "http://127.0.0.1:1"
os.environ["SUPABASE_JWT_SECRET"] = TEST_JWT_SECRET = (
    "test-jwt-secret-not-real-0123456789abcdef"  # >= 32 bytes, as HS256 expects
)
os.environ["ALLOW_MOCK_AUTH"] = "false"
os.environ["CORS_ORIGINS"] = "http://localhost:3000"
# auth.py also reads these; remove them so nothing leaks in from your shell.
for _name in ("NEXT_PUBLIC_SUPABASE_URL", "MOCK_USER_ID", "MOCK_USER_DISPLAY_NAME"):
    os.environ.pop(_name, None)

import time  # noqa: E402
import uuid  # noqa: E402
from typing import Any, Callable, Optional  # noqa: E402

import jwt  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from main import app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    """An in-process HTTP client for the FastAPI app.

    We deliberately do NOT use `with TestClient(app) as c:`. The context-manager
    form runs the app's lifespan, which calls initialize_opensearch() and would
    retry for about 60 seconds before failing, because there is no OpenSearch in tests.
    The plain form skips the lifespan, so the app's code is left unchanged.
    """
    return TestClient(app)


def default_claims(**overrides: Any) -> dict[str, Any]:
    """Claims shaped like a real Supabase access token. Pass key=None to drop one."""
    now = int(time.time())
    claims: dict[str, Any] = {
        "sub": str(uuid.uuid4()),
        "aud": "authenticated",
        "iat": now,
        "exp": now + 3600,
        "email": "tester@example.com",
        "user_metadata": {"full_name": "Test User"},
    }
    claims.update(overrides)
    return {k: v for k, v in claims.items() if v is not None}


@pytest.fixture
def make_token() -> Callable[..., str]:
    """Factory fixture: returns a function that builds a signed token.

    A factory (instead of a fixed token) lets each test ask for exactly the
    token it needs: make_token(), make_token(exp=...), make_token(key="wrong").
    By default it signs HS256 with the dummy secret; pass key=<private key>
    and algorithm="ES256" for an asymmetric token.
    """

    def _make(
        key: Optional[Any] = None,
        algorithm: str = "HS256",
        **claim_overrides: Any,
    ) -> str:
        return jwt.encode(
            default_claims(**claim_overrides),
            key if key is not None else TEST_JWT_SECRET,
            algorithm=algorithm,
        )

    return _make
