"""Shared pytest fixtures for the backend.

pytest loads this file automatically before collecting any test in this folder,
so the code at module level below runs before any test module imports `main`.

Database tests need the throwaway test Postgres:
    docker compose -f docker-compose.test.yml up -d     (from the repo root)
Without it, those tests are skipped locally. In CI (REQUIRE_DB=1) they fail instead.
"""

import os
from pathlib import Path

import pytest
from sqlalchemy.engine import make_url

# --- Choose and validate the test database ----------------------------------
# TEST_DATABASE_URL lets CI point at its own Postgres service. It defaults to
# the container from docker-compose.test.yml. Before using it, we check that it
# is local and that its database name contains "test". The fixtures below drop
# and recreate the schema, so a pasted production URL must never get through.
TEST_DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+psycopg2://test:test@127.0.0.1:54330/inventory_test",
)
_url = make_url(TEST_DATABASE_URL)
if _url.host not in {"localhost", "127.0.0.1", "::1"} or "test" not in (_url.database or ""):
    raise pytest.UsageError(
        "Refusing to run: TEST_DATABASE_URL must point at localhost and a database "
        f"whose name contains 'test' (got host={_url.host!r}, database={_url.database!r})."
    )

# --- Force safe configuration BEFORE importing the app ----------------------
# main.py reads DATABASE_URL at import time (it builds the SQLAlchemy engine on
# import), so these values must be in place before `from main import app`.
#
# We assign with os.environ[...] = ... (not setdefault) on purpose: setdefault
# would keep any real value already in your shell or a loaded .env, and a test
# run could then talk to production. Overwriting guarantees tests only ever see
# these values. The engine is lazy: tests that never query the DB (health, auth)
# pass even when the test Postgres is not running.
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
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
from types import SimpleNamespace  # noqa: E402
from typing import Any, Callable, Optional  # noqa: E402

import jwt  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, text  # noqa: E402
from sqlalchemy.exc import OperationalError  # noqa: E402

import main  # noqa: E402
from main import app  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[2]
# The same files docker-compose.dev.yml uses: a stand-in for Supabase's auth
# schema, then the real production migration.
SCHEMA_FILES = [
    REPO_ROOT / "scripts/dev-mock/sql/00-auth-shim.sql",
    REPO_ROOT / "backend/migrations/supabase-migration.sql",
]

USER_A_ID = "aaaaaaaa-0000-0000-0000-000000000001"
USER_B_ID = "bbbbbbbb-0000-0000-0000-000000000002"


# --- HTTP client --------------------------------------------------------------
@pytest.fixture
def client() -> TestClient:
    """An in-process HTTP client for the FastAPI app.

    We deliberately do NOT use `with TestClient(app) as c:`. The context-manager
    form runs the app's lifespan, which calls initialize_opensearch() and would
    retry for about 60 seconds before failing, because there is no OpenSearch in tests.
    The plain form skips the lifespan, so the app's code is left unchanged.
    """
    return TestClient(app)


# --- Tokens and users -------------------------------------------------------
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


def _user(user_id: str, make_token: Callable[..., str]) -> SimpleNamespace:
    return SimpleNamespace(
        id=user_id,
        headers={"Authorization": f"Bearer {make_token(sub=user_id)}"},
    )


@pytest.fixture
def user_a(make_token) -> SimpleNamespace:
    """A signed-in user: .id and .headers (ready to pass to client.get/post)."""
    return _user(USER_A_ID, make_token)


@pytest.fixture
def user_b(make_token) -> SimpleNamespace:
    """A second user, for checking that users cannot see each other's data."""
    return _user(USER_B_ID, make_token)


# --- Database ---------------------------------------------------------------
@pytest.fixture(scope="session")
def db_schema():
    """Build a fresh schema once per test run (scope="session").

    The migration's CREATE TRIGGER / CREATE POLICY statements are not
    idempotent, so we drop both schemas first instead of applying on top.
    """
    setup_engine = create_engine(TEST_DATABASE_URL, connect_args={"connect_timeout": 3})
    try:
        setup_engine.connect().close()
    except OperationalError:
        setup_engine.dispose()
        message = (
            f"Test Postgres is not reachable at {_url.render_as_string(hide_password=True)}. "
            "Start it with: docker compose -f docker-compose.test.yml up -d"
        )
        if os.environ.get("REQUIRE_DB") == "1":
            pytest.fail(message, pytrace=False)  # CI: a missing DB is an error
        pytest.skip(message)  # local: skip DB tests, run everything else

    raw = setup_engine.raw_connection()  # plain psycopg2: runs multi-statement SQL as-is
    try:
        with raw.cursor() as cur:
            cur.execute("DROP SCHEMA IF EXISTS auth CASCADE")
            cur.execute("DROP SCHEMA public CASCADE")
            cur.execute("CREATE SCHEMA public")
            for path in SCHEMA_FILES:
                cur.execute(path.read_text())
            # items/folders.user_id reference auth.users, so the users must exist.
            cur.execute(
                "INSERT INTO auth.users (id) VALUES (%s), (%s)", (USER_A_ID, USER_B_ID)
            )
        raw.commit()
    finally:
        raw.close()

    yield setup_engine
    setup_engine.dispose()
    main.engine.dispose()  # close the app's pooled connections at the end of the run


@pytest.fixture
def db(db_schema):
    """Give each test empty tables (runs before every test that requests it).

    We empty the tables instead of rolling back a transaction, because the app
    commits its own transactions (engine.begin()), so a rollback cannot undo them.
    """
    with db_schema.begin() as conn:
        conn.execute(text("TRUNCATE items, folders"))
    return db_schema


@pytest.fixture
def create_item(client, db) -> Callable[..., dict[str, Any]]:
    """Factory: create an item through the API and return its JSON.

    Only the fields a test cares about need passing, e.g.
    create_item(user_a, name="Desk", price=99.5).
    """

    def _create(user: SimpleNamespace, **fields: Any) -> dict[str, Any]:
        payload = {"name": "Widget", "sku": "WID-001", "quantity": 1, "price": 1.0}
        payload.update(fields)
        response = client.post("/api/items", json=payload, headers=user.headers)
        assert response.status_code == 200, response.text
        return response.json()["item"]

    return _create


@pytest.fixture
def create_folder(client, db) -> Callable[..., dict[str, Any]]:
    """Factory: create a folder through the API and return its JSON."""

    def _create(user: SimpleNamespace, **fields: Any) -> dict[str, Any]:
        payload = {"name": "Folder"}
        payload.update(fields)
        response = client.post("/api/folders", json=payload, headers=user.headers)
        assert response.status_code == 200, response.text
        return response.json()["folder"]

    return _create


# --- Fakes for external services --------------------------------------------
class FakeSearchIndex:
    """Stands in for OpenSearch and OpenAI embeddings: records calls, never connects."""

    def __init__(self) -> None:
        self.ingested: list[dict[str, Any]] = []
        self.deleted: list[str] = []
        self.fail = False  # set True in a test to simulate an OpenSearch outage

    def ingest_item(self, *, item_id, name, description, user_id, openai_client) -> None:
        if self.fail:
            raise RuntimeError("simulated OpenSearch failure")
        self.ingested.append(
            {"id": item_id, "name": name, "description": description, "user_id": user_id}
        )

    def delete_item_from_index(self, item_id: str) -> None:
        if self.fail:
            raise RuntimeError("simulated OpenSearch failure")
        self.deleted.append(item_id)

    def hybrid_search_descriptions(self, **_kwargs) -> list[dict[str, Any]]:
        raise AssertionError("hybrid search is not faked yet; add a fake for this test")


def _openai_not_allowed(*_args, **_kwargs):
    raise AssertionError("A test tried to call OpenAI. Fake it instead.")


@pytest.fixture(autouse=True)
def search_index(monkeypatch) -> FakeSearchIndex:
    """Applied to EVERY test (autouse=True): no test can reach OpenSearch or OpenAI.

    main.py does `from opensearch_hybrid import ingest_item`, which copies the
    name into main's namespace, so we must patch main.ingest_item (where it is
    used), not opensearch_hybrid.ingest_item (where it is defined).
    Tests that want to inspect calls just ask for `search_index`.
    """
    fake = FakeSearchIndex()
    monkeypatch.setattr(main, "ingest_item", fake.ingest_item)
    monkeypatch.setattr(main, "delete_item_from_index", fake.delete_item_from_index)
    monkeypatch.setattr(main, "hybrid_search_descriptions", fake.hybrid_search_descriptions)
    monkeypatch.setattr(main, "extract_search_params", _openai_not_allowed)
    return fake
