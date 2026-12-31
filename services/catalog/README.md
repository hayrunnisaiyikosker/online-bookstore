# BookNest Catalog Service

Requires Python 3.13 and PostgreSQL. Run all commands from `services/catalog/`.

## Setup

    python -m venv .venv
    source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
    pip install -r requirements-dev.txt
    cp .env.example .env               # then edit .env

The service reads environment variables and does not load `.env` by itself.

Bash:

    set -a; . ./.env; set +a

PowerShell:

    Get-Content .env | Where-Object { $_ -match '^\w+=' } | ForEach-Object { $k, $v = $_ -split '=', 2; Set-Item "env:$k" $v }

In bash, quote a password that contains spaces or shell characters.

## Run

    uvicorn app.main:app --reload

- Health: http://127.0.0.1:8000/health (200 when the database is reachable, 503 when not)
- Swagger: http://127.0.0.1:8000/docs

In a container, start with `--host 0.0.0.0`.

## Test

    pytest

Schema tests are skipped unless a test database is configured. **They empty that database**, so its name must end with `_test`.

    docker exec catalog-db createdb -U catalog_app catalog_test

Load `.env` as shown above, then set the test database name (PowerShell):

    $env:CATALOG_TEST_DB_NAME = "catalog_test"
    pytest

## Migrations

    alembic upgrade head                      # apply
    alembic check                             # models and migrations match
    alembic revision --autogenerate -m "..."  # after changing models

## API

- Public: `GET /books`, `GET /books/{id}`, `GET /books/genres|authors|publishers`
- Admin (`X-User-Id` and `X-User-Role: ADMIN`): `POST /books`, `PATCH|DELETE /books/{id}`,
  `GET /books/admin[/{id}]`, and writes under `/books/genres|authors|publishers`
- Internal, blocked by the gateway: `POST /books/stock/reduce`, `POST /books/stock/restore`

The service must not be reachable directly by clients.

Sample data for local development:

    python -m scripts.seed

## Docker

With `.env` filled in, run from `services/catalog/`:

    docker compose up --build -d
    docker compose exec catalog python -m scripts.seed
    docker compose down          # add -v to delete the data

Migrations run when the container starts. Locally the service is on port 8000;
the shared team file includes only `compose.yaml`, which publishes no port.
