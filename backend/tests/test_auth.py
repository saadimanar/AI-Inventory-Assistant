"""Auth tests.

Most tests call GET /api/session, which runs only authenticate_request and
never touches the database, so they exercise auth end to end over HTTP.
conftest.py configures auth like production: SUPABASE_URL and
SUPABASE_JWT_SECRET are set (to dummy values) and ALLOW_MOCK_AUTH=false.
"""

import time
from types import SimpleNamespace

import pytest
from cryptography.hazmat.primitives.asymmetric import ec

import auth
from auth import DEFAULT_MOCK_USER_ID, _parse_bearer_token

SESSION_URL = "/api/session"


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# --- Unit tests: header parsing --------------------------------------------
# parametrize runs the same test once per tuple, and each run shows up as its own test.
@pytest.mark.parametrize(
    ("header", "expected"),
    [
        ("Bearer abc.def.ghi", "abc.def.ghi"),
        ("bearer abc", "abc"),  # scheme is case-insensitive
        ("  Bearer   abc  ", "abc"),  # surrounding whitespace is ignored
        (None, None),
        ("", None),
        ("Bearer", None),  # no token part
        ("Bearer   ", None),  # empty token
        ("Basic dXNlcjpwYXNz", None),  # wrong scheme
        ("abc.def.ghi", None),  # token without a scheme
    ],
)
def test_parse_bearer_token(header, expected):
    assert _parse_bearer_token(header) == expected


# --- Production configuration: HS256 ---------------------------------------
def test_missing_token_is_rejected(client):
    response = client.get(SESSION_URL)

    assert response.status_code == 401
    assert response.json()["detail"] == "Authorization required"


def test_non_bearer_header_is_treated_as_missing(client):
    response = client.get(SESSION_URL, headers={"Authorization": "Token abc"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Authorization required"


def test_valid_token_returns_session(client, make_token):
    user_id = "11111111-2222-3333-4444-555555555555"
    token = make_token(sub=user_id, user_metadata={"full_name": "Ada Lovelace"})

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 200
    assert response.json() == {"userId": user_id, "displayName": "Ada Lovelace"}


def test_display_name_falls_back_to_email_prefix(client, make_token):
    token = make_token(user_metadata={}, email="grace@example.com")

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 200
    assert response.json()["displayName"] == "grace"


def test_expired_token_is_rejected(client, make_token):
    token = make_token(exp=int(time.time()) - 60)

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["detail"] == "Token expired"


@pytest.mark.parametrize(
    "token_kwargs",
    [
        pytest.param({"key": "a-different-secret-that-is-32-bytes-long!"}, id="wrong-secret"),
        pytest.param({"aud": "anon"}, id="wrong-audience"),
        pytest.param({"aud": None}, id="missing-audience"),
    ],
)
def test_invalid_token_is_rejected(client, make_token, token_kwargs):
    token = make_token(**token_kwargs)

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid token"


def test_garbage_token_is_rejected(client):
    response = client.get(SESSION_URL, headers=bearer("not-a-jwt"))

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid token"


def test_token_without_subject_is_rejected(client, make_token):
    token = make_token(sub=None)

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid token subject"


def test_unsupported_algorithm_is_rejected(client, make_token):
    token = make_token(key="k" * 64, algorithm="HS512")  # 64 bytes: HS512's minimum

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["detail"] == "Unsupported token algorithm"


def test_mock_auth_does_not_bypass_a_bad_token(client, monkeypatch):
    # Even with mock auth on, a token that IS sent must still be verified.
    monkeypatch.setenv("ALLOW_MOCK_AUTH", "true")

    response = client.get(SESSION_URL, headers=bearer("not-a-jwt"))

    assert response.status_code == 401


# --- Production configuration: ES256 (Supabase's asymmetric keys) ----------
@pytest.fixture
def es256_key(monkeypatch):
    """Generate a throwaway EC key pair and fake the Supabase JWKS lookup.

    In production, auth._jwks_client() downloads Supabase's public keys over
    the network. We replace it with a stand-in that returns our own public
    key, so no network call happens. monkeypatch undoes this after the test.
    """
    private_key = ec.generate_private_key(ec.SECP256R1())
    fake_jwks = SimpleNamespace(
        get_signing_key_from_jwt=lambda _token: SimpleNamespace(
            key=private_key.public_key()
        )
    )
    monkeypatch.setattr(auth, "_jwks_client", lambda: fake_jwks)
    return private_key


def test_valid_es256_token_returns_session(client, make_token, es256_key):
    issuer = f"{auth._supabase_url()}/auth/v1"
    token = make_token(key=es256_key, algorithm="ES256", iss=issuer, sub="es-user")

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 200
    assert response.json()["userId"] == "es-user"


def test_es256_token_with_wrong_issuer_is_rejected(client, make_token, es256_key):
    token = make_token(
        key=es256_key, algorithm="ES256", iss="https://evil.example.com/auth/v1"
    )

    response = client.get(SESSION_URL, headers=bearer(token))

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid token"


# --- Mock auth (local development) -----------------------------------------
def test_mock_auth_without_token_returns_mock_user(client, monkeypatch):
    monkeypatch.setenv("ALLOW_MOCK_AUTH", "true")

    response = client.get(SESSION_URL)

    assert response.status_code == 200
    assert response.json()["userId"] == DEFAULT_MOCK_USER_ID


@pytest.fixture
def auth_not_configured(monkeypatch):
    for name in ("SUPABASE_URL", "SUPABASE_JWT_SECRET", "NEXT_PUBLIC_SUPABASE_URL"):
        monkeypatch.delenv(name, raising=False)


def test_token_without_auth_config_and_mock_off_is_server_error(
    client, make_token, auth_not_configured
):
    response = client.get(SESSION_URL, headers=bearer(make_token()))

    assert response.status_code == 500


def test_token_without_auth_config_and_mock_on_returns_mock_user(
    client, make_token, monkeypatch, auth_not_configured
):
    monkeypatch.setenv("ALLOW_MOCK_AUTH", "true")
    monkeypatch.setenv("MOCK_USER_ID", "local-dev-user")

    response = client.get(SESSION_URL, headers=bearer(make_token()))

    assert response.status_code == 200
    assert response.json()["userId"] == "local-dev-user"
