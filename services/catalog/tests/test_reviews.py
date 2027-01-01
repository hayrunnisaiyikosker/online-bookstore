from tests.test_api import add, add_book, api  # noqa: F401  (api is a fixture)


def test_reviews_need_login_and_one_per_user(api):
    book = add_book(api, add(api, "authors", "Writer"))
    url = f"/books/{book['id']}/reviews"
    body = {"author_name": "Reader", "rating": 5, "comment": "Lovely."}
    user = {"X-User-Id": "7"}

    assert api.post(url, json=body).status_code == 401
    assert api.post(url, json=body | {"rating": 6}, headers=user).status_code == 422
    assert api.post(url, json=body, headers=user).status_code == 201
    assert api.post(url, json=body, headers=user).status_code == 409
    assert [r["comment"] for r in api.get(url).json()] == ["Lovely."]
