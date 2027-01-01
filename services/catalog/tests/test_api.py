"""API tests against a real PostgreSQL database, plus access control."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.main import create_app

ADMIN = {"X-User-Id": "1", "X-User-Role": "ADMIN"}
API = ""


def test_admin_requires_identity(client):
    assert client.post(f"{API}/books", json={}).status_code == 401


def test_admin_requires_admin_role(client):
    headers = {"X-User-Id": "1", "X-User-Role": "customer"}
    assert client.delete(f"{API}/books/genres/{uuid.uuid4()}", headers=headers).status_code == 403


@pytest.fixture
def api(db_engine):
    with TestClient(create_app(db_engine.settings)) as client:
        yield client
    with db_engine.begin() as connection:
        connection.execute(text("TRUNCATE books, authors, genres, publishers, stock_operations CASCADE"))


def add(api, resource, name):
    response = api.post(f"{API}/books/{resource}", json={"name": name}, headers=ADMIN)
    assert response.status_code == 201, response.text
    return response.json()["id"]


def add_book(api, author_id, **values):
    body = {"title": "Sample", "author_ids": [author_id], "price": "10.00"} | values
    response = api.post(f"{API}/books", json=body, headers=ADMIN)
    assert response.status_code == 201, response.text
    return response.json()


def titles(api, **params):
    response = api.get(f"{API}/books", params=params)
    assert response.status_code == 200, response.text
    return [book["title"] for book in response.json()["items"]]


def test_create_and_read_book(api):
    first, second = add(api, "authors", "First Writer"), add(api, "authors", "Second Writer")
    genre, publisher = add(api, "genres", "Poetry"), add(api, "publishers", "House")
    book = add_book(
        api, second, author_ids=[second, first], genre_ids=[genre],
        publisher_id=publisher, isbn="978-0-00-000000-0",
    )
    assert book["stock_quantity"] == 0 and book["is_active"] is True

    detail = api.get(f"{API}/books/{book['id']}").json()
    assert [a["name"] for a in detail["authors"]] == ["Second Writer", "First Writer"]
    assert detail["isbn"] == "9780000000000"
    assert detail["price"] == "10.00"
    assert detail["publisher"]["name"] == "House"
    assert "stock_quantity" not in detail


def test_search_filter_sort_and_pages(api):
    writer, other = add(api, "authors", "Ada Writer"), add(api, "authors", "Other")
    poetry = add(api, "genres", "Poetry")
    add_book(api, writer, title="Blue", price="30.00", stock_quantity=2, genre_ids=[poetry])
    add_book(api, other, title="Amber", price="20.00")
    add_book(api, other, title="100% Green", price="10.00", stock_quantity=1)

    assert titles(api) == ["100% Green", "Amber", "Blue"]
    assert titles(api, q="ada") == ["Blue"]
    assert titles(api, q="%") == ["100% Green"]
    assert titles(api, genre_id=poetry) == ["Blue"]
    assert titles(api, author_id=writer) == ["Blue"]
    assert titles(api, in_stock=False) == ["Amber"]
    assert titles(api, min_price=15, max_price=25) == ["Amber"]
    assert titles(api, sort="price_desc") == ["Blue", "Amber", "100% Green"]
    assert titles(api, sort="title_asc", page=2, page_size=2) == ["Blue"]
    assert api.get(f"{API}/books", params={"page_size": 2}).json()["total"] == 3
    assert api.get(f"{API}/books", params={"min_price": 5, "max_price": 1}).status_code == 422


def test_update_book(api):
    first, second = add(api, "authors", "First"), add(api, "authors", "Second")
    book = add_book(api, first, stock_quantity=5)
    url = f"{API}/books/{book['id']}"

    updated = api.patch(url, json={"author_ids": [second, first]}, headers=ADMIN).json()
    assert [a["name"] for a in updated["authors"]] == ["Second", "First"]
    assert updated["stock_quantity"] == 5

    stale = {"stock_quantity": 9, "expected_stock_quantity": 4}
    assert api.patch(url, json=stale, headers=ADMIN).status_code == 409
    fresh = {"stock_quantity": 9, "expected_stock_quantity": 5}
    assert api.patch(url, json=fresh, headers=ADMIN).json()["stock_quantity"] == 9

    for bad in (
        {"title": None}, {"author_ids": []}, {"stock_quantity": 1}, {"price": "-1"},
        {"cover_url": "javascript:alert(1)"}, {"unknown": 1},
        {"genre_ids": [str(uuid.uuid4())]},
    ):
        assert api.patch(url, json=bad, headers=ADMIN).status_code == 422, bad


def test_conflicts_and_removal(api):
    author = add(api, "authors", "Writer")
    book = add_book(api, author, isbn="9780000000000")
    duplicate = {"title": "B", "author_ids": [author], "price": "1", "isbn": "9780000000000"}
    assert api.post(f"{API}/books", json=duplicate, headers=ADMIN).status_code == 409

    add(api, "genres", "Drama")
    again = api.post(f"{API}/books/genres", json={"name": "DRAMA"}, headers=ADMIN)
    assert again.status_code == 409
    assert api.delete(f"{API}/books/authors/{author}", headers=ADMIN).status_code == 409

    url = f"{API}/books/{book['id']}"
    assert api.delete(url, headers=ADMIN).status_code == 204
    assert api.get(f"{API}/books/{book['id']}").status_code == 404
    assert titles(api) == []
    assert api.get(f"/books/admin/{book['id']}", headers=ADMIN).json()["is_active"] is False
