# BookNest – Online Bookstore

SFWE415 microservices project. This branch holds the **Book Catalog Service**
(FastAPI, PostgreSQL) and the **React frontend**. The User Service, API Gateway and
Order Service are built by other team members.

## Features
- Browse, search, filter, sort and paginate books; book details and reviews
- Favorites and recently viewed books (stored in the browser), search suggestions, English or Turkish interface
- Login, registration and profile screens
- Cart, checkout, test payment and order history (the Order Service provides the data)
- Admin: books, cover upload, stock, authors, genres, publishers, orders
- Stock reduce/restore endpoints for the Order Service; Docker setup for the Catalog Service

See [docs/catalog-service.md](docs/catalog-service.md) for the architecture, API and database.

## Run locally
Needs Python 3.13, Node.js 24 and PostgreSQL. Database setup, tests and API routes are in
[services/catalog/README.md](services/catalog/README.md).

    cd services/catalog        # activate .venv and load .env first
    alembic upgrade head
    python -m scripts.seed          # invented sample books
    python -m scripts.real_books    # or: real classics with Open Library covers
    uvicorn app.main:app --reload

    cd frontend                # second terminal
    npm install
    npm run dev:demo           # http://localhost:5173

Run the frontend in one of these modes:

| Command | Use |
|---|---|
| `npm run dev:demo` | No other services: login and orders are imitated (admin `admin@demo.local` / `Admin1234`) |
| `npm run dev:gateway` | All `/api` requests go to the API Gateway on port 8080 |

`npm test` runs the frontend tests; `python -m pytest` in `services/catalog` runs the service tests.

## Limits
- Demo orders are temporary; their data formats are not yet confirmed with the Order Service.
- Error messages sent by the services, and book data, are not translated.
- The review author name is sent by the browser.
