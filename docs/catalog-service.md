# Book Catalog Service and Frontend

## Architecture
    React (5173) -> API Gateway (8080) -> Catalog Service (8000) -> PostgreSQL
                                           ^
                         Order Service ----+  (stock reduce / restore)

The service is layered: API routers, services, repositories, models. The gateway checks
the token and role, removes `/api`, and sends `x-user-id` and `x-user-role`.
The service trusts these headers, so it must not be reachable from outside.

## API
| Access | Endpoints |
|---|---|
| Public | `GET /books`, `/books/{id}`, `/books/genres`, `/books/authors`, `/books/publishers`, `/books/{id}/reviews`, `/books/covers/{id}`, `/health` |
| Logged in | `POST /books/{id}/reviews` |
| Admin | `GET /books/admin[/{id}]`, `POST /books`, `PATCH/DELETE /books/{id}`, `POST /books/covers`, changes to genres, authors and publishers |
| Internal | `POST /books/stock/reduce`, `POST /books/stock/restore` |

List filters: `q`, `genre_id`, `author_id`, `publisher_id`, `min_price`, `max_price`,
`in_stock`, `sort`, `page`, `page_size`. Errors: `{"error": {"code", "message", "details"}}`.
Interactive API reference: `http://localhost:8000/docs` when the service runs.

## Database
`books`, `authors`, `genres`, `publishers`, `book_authors`, `book_genres`,
`stock_operations`, `stock_operation_items`, `reviews`, `book_covers`.
Schema changes are Alembic migrations in `services/catalog/alembic/versions`.

## Security
- Admin endpoints require the `ADMIN` role; prices are decimals in TL.
- Cover uploads are limited to 2 MB and checked by file content (JPEG, PNG, WebP).
- Removing a book only deactivates it.
- Secrets stay in `.env`, which is not committed.
