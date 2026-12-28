"""Add invented sample data for local development.

Run from services/catalog:  python -m scripts.seed
"""

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import load_settings
from app.db.session import create_db_engine
from app.models import Author, Book, BookAuthor, Genre, Publisher

# title, author, genre, price, stock
SAMPLES = [
    ("The Quiet Harbour", "Mira Holloway", "Fiction", "240.00", 8),
    ("Notes from the Orchard", "Mira Holloway", "Essays", "180.00", 3),
    ("A Short History of Lamps", "Teo Barran", "History", "310.00", 5),
    ("Winter Alphabet", "Lena Osk", "Poetry", "150.00", 0),
    ("The Cartographer's Daughter", "Teo Barran", "Fiction", "265.00", 12),
    ("Small Machines", "Idris Vale", "Science", "290.00", 7),
]


def main() -> None:
    engine = create_db_engine(load_settings())
    with Session(engine) as session, session.begin():
        if session.scalar(select(func.count()).select_from(Book)):
            print("Books already exist; nothing was added.")
            return
        publisher = Publisher(name="Sample Press")
        authors, genres = {}, {}
        for title, author, genre, price, stock in SAMPLES:
            session.add(
                Book(
                    title=title,
                    price=Decimal(price),
                    stock_quantity=stock,
                    publisher=publisher,
                    author_links=[
                        BookAuthor(author=authors.setdefault(author, Author(name=author)))
                    ],
                    genres=[genres.setdefault(genre, Genre(name=genre))],
                )
            )
        print(f"Added {len(SAMPLES)} sample books.")


if __name__ == "__main__":
    main()
