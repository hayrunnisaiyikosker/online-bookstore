"""Schema tests against a real PostgreSQL database.

They are skipped unless CATALOG_TEST_DB_NAME is set. The named database is
emptied by these tests, so its name must end with "_test".
"""

import os
from decimal import Decimal
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import load_settings
from app.db.session import create_db_engine
from app.models import Author, Book, BookAuthor, Genre, Publisher

TEST_DB = os.environ.get("CATALOG_TEST_DB_NAME", "")
pytestmark = pytest.mark.skipif(not TEST_DB, reason="CATALOG_TEST_DB_NAME is not set")


@pytest.fixture(scope="module")
def engine():
    if not TEST_DB.endswith("_test"):
        pytest.fail('CATALOG_TEST_DB_NAME must end with "_test".')
    with pytest.MonkeyPatch.context() as patch:
        patch.setenv("CATALOG_DB_NAME", TEST_DB)
        config = Config(str(Path(__file__).parents[1] / "alembic.ini"))
        command.downgrade(config, "base")
        command.upgrade(config, "head")
        command.check(config)  # fails if models and migration differ
        engine = create_db_engine(load_settings())
        yield engine
        engine.dispose()
        command.downgrade(config, "base")


@pytest.fixture
def session(engine):
    # Everything a test writes is rolled back afterwards.
    with engine.connect() as connection:
        transaction = connection.begin()
        with Session(bind=connection, join_transaction_mode="create_savepoint") as session:
            yield session
        transaction.rollback()


def make_book(**values):
    return Book(**{"title": "Sample Title", "price": Decimal("10.00")} | values)


def test_book_with_links_and_defaults(session):
    first, second = Author(name="First"), Author(name="Second")
    book = make_book(
        publisher=Publisher(name="Sample Publisher"),
        genres=[Genre(name="Poetry")],
        author_links=[
            BookAuthor(author=second, position=2),
            BookAuthor(author=first, position=1),
        ],
    )
    session.add(book)
    session.commit()
    session.expire_all()

    assert book.id is not None and book.created_at is not None
    assert (book.stock_quantity, book.is_active) == (0, True)
    assert [link.author.name for link in book.author_links] == ["First", "Second"]
    assert [genre.name for genre in book.genres] == ["Poetry"]


@pytest.mark.parametrize(
    "values", [{"price": Decimal("-1")}, {"stock_quantity": -1}, {"title": "   "}]
)
def test_invalid_book_is_rejected(session, values):
    session.add(make_book(**values))
    with pytest.raises(IntegrityError):
        session.commit()


def test_isbn_is_unique(session):
    session.add_all([make_book(isbn="9780000000000"), make_book(isbn="9780000000000")])
    with pytest.raises(IntegrityError):
        session.commit()


@pytest.mark.parametrize("model", [Genre, Publisher])
def test_name_is_unique_ignoring_case(session, model):
    session.add_all([model(name="Sample"), model(name="SAMPLE")])
    with pytest.raises(IntegrityError):
        session.commit()


@pytest.mark.parametrize("kind", ["author", "genre", "publisher"])
def test_referenced_record_cannot_be_deleted(session, kind):
    records = {
        "author": Author(name="Writer"),
        "genre": Genre(name="Drama"),
        "publisher": Publisher(name="House"),
    }
    session.add(
        make_book(
            author_links=[BookAuthor(author=records["author"])],
            genres=[records["genre"]],
            publisher=records["publisher"],
        )
    )
    session.commit()

    record = records[kind]
    with pytest.raises(IntegrityError):
        session.execute(type(record).__table__.delete().where(type(record).id == record.id))


def test_deleting_a_book_removes_its_links_only(session):
    book = make_book(author_links=[BookAuthor(author=Author(name="Writer"))])
    session.add(book)
    session.commit()
    session.delete(book)
    session.commit()

    assert session.scalar(select(func.count()).select_from(BookAuthor)) == 0
    assert session.scalar(select(func.count()).select_from(Author)) == 1
