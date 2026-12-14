"""API tests for /api/items and /api/inventory/summary against a real test Postgres.

OpenSearch and OpenAI are faked by the autouse `search_index` fixture in conftest.py.
"""

import uuid

import pytest

# Every test in this module gets empty tables first (the `db` fixture).
pytestmark = pytest.mark.usefixtures("db")


def list_item_names(client, user) -> list[str]:
    response = client.get("/api/items", headers=user.headers)
    assert response.status_code == 200
    return sorted(item["name"] for item in response.json()["items"])


# --- Create -----------------------------------------------------------------
def test_create_item_saves_and_indexes_it(client, user_a, search_index):
    payload = {
        "name": "Oak Desk",
        "description": "Solid oak, 120cm",
        "sku": "DSK-001",
        "quantity": 3,
        "min_quantity": 1,
        "price": 249.99,
        "tags": ["furniture", "office"],
    }

    response = client.post("/api/items", json=payload, headers=user_a.headers)

    assert response.status_code == 200
    item = response.json()["item"]
    assert item["name"] == "Oak Desk"
    assert item["price"] == 249.99
    assert item["tags"] == ["furniture", "office"]
    assert item["user_id"] == user_a.id  # owner comes from the token, not the body
    assert item["folder_id"] is None
    assert uuid.UUID(item["id"])  # the database generated a real UUID
    assert search_index.ingested == [
        {"id": item["id"], "name": "Oak Desk", "description": "Solid oak, 120cm", "user_id": user_a.id}
    ]


def test_create_item_with_missing_fields_is_rejected(client, user_a, search_index):
    response = client.post("/api/items", json={"name": "No SKU"}, headers=user_a.headers)

    assert response.status_code == 422  # FastAPI/Pydantic validation error
    assert search_index.ingested == []
    assert list_item_names(client, user_a) == []


def test_create_item_reports_search_index_failure(client, user_a, search_index):
    search_index.fail = True

    response = client.post(
        "/api/items",
        json={"name": "Lamp", "sku": "LMP-1", "quantity": 1, "price": 10},
        headers=user_a.headers,
    )

    assert response.status_code == 500
    assert response.json()["detail"] == "Failed to index item in OpenSearch"


def test_items_require_authentication(client):
    assert client.get("/api/items").status_code == 401


# --- List and isolation between users ---------------------------------------
def test_list_items_only_returns_own_items(client, user_a, user_b, create_item):
    create_item(user_a, name="A1")
    create_item(user_a, name="A2")
    create_item(user_b, name="B1")

    assert list_item_names(client, user_a) == ["A1", "A2"]
    assert list_item_names(client, user_b) == ["B1"]


# --- Update -----------------------------------------------------------------
def test_update_quantity_does_not_reindex(client, user_a, create_item, search_index):
    item = create_item(user_a, quantity=1)
    search_index.ingested.clear()

    response = client.patch(
        f"/api/items/{item['id']}", json={"quantity": 7}, headers=user_a.headers
    )

    assert response.status_code == 200
    assert response.json()["item"]["quantity"] == 7
    assert search_index.ingested == []  # only name/description changes are re-indexed


def test_update_name_reindexes(client, user_a, create_item, search_index):
    item = create_item(user_a, name="Old name")
    search_index.ingested.clear()

    response = client.patch(
        f"/api/items/{item['id']}", json={"name": "New name"}, headers=user_a.headers
    )

    assert response.status_code == 200
    assert response.json()["item"]["name"] == "New name"
    assert [call["name"] for call in search_index.ingested] == ["New name"]


def test_update_with_empty_body_returns_item_unchanged(client, user_a, create_item):
    item = create_item(user_a, name="Same")

    response = client.patch(f"/api/items/{item['id']}", json={}, headers=user_a.headers)

    assert response.status_code == 200
    assert response.json()["item"]["name"] == "Same"


def test_update_unknown_item_returns_404(client, user_a):
    response = client.patch(
        f"/api/items/{uuid.uuid4()}", json={"quantity": 1}, headers=user_a.headers
    )

    assert response.status_code == 404


def test_cannot_update_another_users_item(client, user_a, user_b, create_item):
    item = create_item(user_a, name="Mine")

    response = client.patch(
        f"/api/items/{item['id']}", json={"name": "Stolen"}, headers=user_b.headers
    )

    assert response.status_code == 404
    assert list_item_names(client, user_a) == ["Mine"]


# --- Delete -----------------------------------------------------------------
def test_delete_item_removes_it_and_its_index_entry(client, user_a, create_item, search_index):
    item = create_item(user_a)

    response = client.delete(f"/api/items/{item['id']}", headers=user_a.headers)

    assert response.status_code == 200
    assert response.json() == {"ok": True}
    assert list_item_names(client, user_a) == []
    assert search_index.deleted == [item["id"]]


def test_cannot_delete_another_users_item(client, user_a, user_b, create_item, search_index):
    item = create_item(user_a, name="Mine")

    response = client.delete(f"/api/items/{item['id']}", headers=user_b.headers)

    assert response.status_code == 200
    assert response.json() == {"ok": False}
    assert list_item_names(client, user_a) == ["Mine"]
    assert search_index.deleted == []


# --- Re-index ("embedding") endpoint ----------------------------------------
def test_refresh_index_for_own_item(client, user_a, create_item, search_index):
    item = create_item(user_a, name="Chair")
    search_index.ingested.clear()

    response = client.post(f"/api/items/{item['id']}/embedding", headers=user_a.headers)

    assert response.status_code == 200
    assert [call["id"] for call in search_index.ingested] == [item["id"]]


def test_cannot_refresh_index_for_another_users_item(client, user_a, user_b, create_item):
    item = create_item(user_a)

    response = client.post(f"/api/items/{item['id']}/embedding", headers=user_b.headers)

    assert response.status_code == 404


# --- Inventory summary ------------------------------------------------------
def test_inventory_summary(client, user_a, user_b, create_item, create_folder):
    create_folder(user_a)
    create_item(user_a, quantity=2, min_quantity=5, price=10.00)  # low stock: 2 <= 5
    create_item(user_a, quantity=10, min_quantity=0, price=1.50)
    create_item(user_b, quantity=999, price=999)  # someone else's: must not count

    response = client.get("/api/inventory/summary", headers=user_a.headers)

    assert response.status_code == 200
    assert response.json() == {
        "totalItems": 12,  # 2 + 10 units
        "totalValue": 35.0,  # 2 * 10.00 + 10 * 1.50
        "lowStockCount": 1,
        "uniqueProductCount": 2,
        "folderCount": 1,
    }


def test_inventory_summary_for_empty_inventory(client, user_a):
    response = client.get("/api/inventory/summary", headers=user_a.headers)

    assert response.json() == {
        "totalItems": 0,
        "totalValue": 0,
        "lowStockCount": 0,
        "uniqueProductCount": 0,
        "folderCount": 0,
    }
