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
os.environ["SUPABASE_JWT_SECRET"] = "test-jwt-secret-not-real"
os.environ["ALLOW_MOCK_AUTH"] = "false"
os.environ["CORS_ORIGINS"] = "http://localhost:3000"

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
