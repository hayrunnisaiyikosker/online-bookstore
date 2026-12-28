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

No database is needed.

## Migrations

There are no migrations yet. After the schema is approved:

    alembic revision --autogenerate -m "message"
    alembic upgrade head
