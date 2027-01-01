from tests.test_api import ADMIN, add, api  # noqa: F401  (api is a fixture)

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 20


def test_admin_uploads_a_cover_and_uses_it(api):
    assert api.post("/books/covers", content=PNG).status_code == 401
    assert api.post("/books/covers", content=b"<svg/>", headers=ADMIN).status_code == 415
    too_big = PNG + b"0" * (2 * 1024 * 1024)
    assert api.post("/books/covers", content=too_big, headers=ADMIN).status_code == 413

    url = api.post("/books/covers", content=PNG, headers=ADMIN).json()["cover_url"]
    image = api.get(url.removeprefix("/api"))
    assert image.content == PNG
    assert image.headers["content-type"] == "image/png"

    author = add(api, "authors", "Writer")
    body = {"title": "Pictured", "price": "10.00", "author_ids": [author], "cover_url": url}
    assert api.post("/books", json=body, headers=ADMIN).json()["cover_url"] == url
