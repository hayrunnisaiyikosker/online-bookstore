# BookNest – Online Bookstore

SFWE415 microservices project. This branch holds the **Book Catalog Service**
(FastAPI, PostgreSQL) and the **React frontend**. The User Service, API Gateway and
Order Service are built by other team members.

## Features
- Browse, search, filter, sort and paginate books; book details
- Reviews (login required), favorites (stored in the browser)
- Login, registration and profile screens
- Admin catalog: books, authors, genres, publishers
- Stock reduce/restore endpoints for the Order Service

Not yet included: cart, checkout, orders, Turkish interface, Docker files.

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

`dev:demo` imitates login and the gateway on your computer only
(admin: `admin@demo.local` / `Admin1234`). Use `npm run dev` with the real gateway
(`BOOKNEST_GATEWAY_URL`, default `http://127.0.0.1:8080`).

## Limits
- Form checks in the browser are for convenience; the User Service must validate again.
- The review author name is sent by the browser.
- Cover images are linked from Open Library for demonstration.
