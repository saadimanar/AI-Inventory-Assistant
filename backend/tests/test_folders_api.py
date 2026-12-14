"""API tests for /api/folders against a real test Postgres."""

import uuid

import pytest

pytestmark = pytest.mark.usefixtures("db")


def get_folders(client, user) -> list[dict]:
    response = client.get("/api/folders", headers=user.headers)
    assert response.status_code == 200
    return response.json()["folders"]


def get_item(client, user, item_id: str) -> dict:
    items = client.get("/api/items", headers=user.headers).json()["items"]
    return next(i for i in items if i["id"] == item_id)


def test_create_folder_uses_schema_defaults(client, user_a):
    response = client.post("/api/folders", json={"name": "Office"}, headers=user_a.headers)

    assert response.status_code == 200
    folder = response.json()["folder"]
    assert folder["name"] == "Office"
    assert folder["color"] == "#6366F1"
    assert folder["parent_id"] is None
    assert folder["item_count"] == 0
    assert folder["user_id"] == user_a.id


def test_create_nested_folder(client, user_a, create_folder):
    parent = create_folder(user_a, name="Parent")

    child = create_folder(user_a, name="Child", parent_id=parent["id"])

    assert child["parent_id"] == parent["id"]


def test_list_folders_only_returns_own_folders(client, user_a, user_b, create_folder):
    create_folder(user_a, name="A-folder")
    create_folder(user_b, name="B-folder")

    assert [f["name"] for f in get_folders(client, user_a)] == ["A-folder"]
    assert [f["name"] for f in get_folders(client, user_b)] == ["B-folder"]


def test_rename_folder(client, user_a, create_folder):
    folder = create_folder(user_a, name="Old")

    response = client.patch(
        f"/api/folders/{folder['id']}", json={"name": "New"}, headers=user_a.headers
    )

    assert response.status_code == 200
    assert response.json()["folder"]["name"] == "New"


def test_update_unknown_folder_returns_404(client, user_a):
    response = client.patch(
        f"/api/folders/{uuid.uuid4()}", json={"name": "x"}, headers=user_a.headers
    )

    assert response.status_code == 404


def test_cannot_update_another_users_folder(client, user_a, user_b, create_folder):
    folder = create_folder(user_a, name="Mine")

    response = client.patch(
        f"/api/folders/{folder['id']}", json={"name": "Stolen"}, headers=user_b.headers
    )

    assert response.status_code == 404
    assert [f["name"] for f in get_folders(client, user_a)] == ["Mine"]


def test_item_count_follows_items_in_and_out(client, user_a, create_folder, create_item):
    # item_count is maintained by a database trigger, which only a real Postgres can test.
    folder = create_folder(user_a)
    item = create_item(user_a, folder_id=folder["id"])
    assert get_folders(client, user_a)[0]["item_count"] == 1

    client.patch(f"/api/items/{item['id']}", json={"folder_id": None}, headers=user_a.headers)

    assert get_folders(client, user_a)[0]["item_count"] == 0


def test_delete_folder_keeps_its_items_unassigned(client, user_a, create_folder, create_item):
    folder = create_folder(user_a)
    item = create_item(user_a, folder_id=folder["id"])

    response = client.delete(f"/api/folders/{folder['id']}", headers=user_a.headers)

    assert response.json() == {"ok": True}
    assert get_folders(client, user_a) == []
    assert get_item(client, user_a, item["id"])["folder_id"] is None


def test_cannot_delete_another_users_folder(client, user_a, user_b, create_folder, create_item):
    folder = create_folder(user_a)
    item = create_item(user_a, folder_id=folder["id"])

    response = client.delete(f"/api/folders/{folder['id']}", headers=user_b.headers)

    assert response.json() == {"ok": False}
    assert len(get_folders(client, user_a)) == 1
    assert get_item(client, user_a, item["id"])["folder_id"] == folder["id"]
