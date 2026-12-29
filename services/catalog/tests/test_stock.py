from concurrent.futures import ThreadPoolExecutor

from tests.test_api import add, add_book, api  # noqa: F401  (api is a fixture)


def stock(api, book):
    return api.get(f"/books/{book['id']}").json()["in_stock"]


def reduce(api, ref, *pairs):
    items = [{"book_id": book["id"], "quantity": n} for book, n in pairs]
    return api.post("/books/stock/reduce", json={"order_ref": ref, "items": items})


def test_reduce_and_restore_are_safe_to_repeat(api):
    author = add(api, "authors", "Writer")
    a, b = add_book(api, author, stock_quantity=2), add_book(api, author, stock_quantity=1)

    # All or nothing
    assert reduce(api, "o1", (a, 1), (b, 5)).status_code == 409
    first = reduce(api, "o1", (a, 2), (b, 1))
    assert first.status_code == 201 and first.json()["items"][0]["unit_price"] == "10.00"
    assert reduce(api, "o1", (a, 2), (b, 1)).status_code == 200
    assert reduce(api, "o1", (a, 1)).status_code == 409
    assert not stock(api, a) and not stock(api, b)

    restore = {"order_ref": "o1"}
    assert api.post("/books/stock/restore", json=restore).status_code == 201
    assert api.post("/books/stock/restore", json=restore).status_code == 200
    assert reduce(api, "o1", (a, 2), (b, 1)).status_code == 409
    assert reduce(api, "o2", (a, 2)).status_code == 201  # restored exactly once
    assert reduce(api, "o3", (a, 1)).status_code == 409
    assert api.post("/books/stock/restore", json={"order_ref": "no"}).status_code == 404


def test_concurrent_orders_cannot_oversell(api):
    book = add_book(api, add(api, "authors", "Writer"), stock_quantity=3)
    with ThreadPoolExecutor(8) as pool:
        codes = list(pool.map(lambda i: reduce(api, f"c{i}", (book, 1)).status_code, range(8)))
    assert sorted(codes) == [201] * 3 + [409] * 5
