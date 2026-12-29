"""Add invented sample data for local development.

Run from services/catalog:  python -m scripts.seed
"""

from decimal import Decimal

from sqlalchemy import select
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


# More invented titles: (author, genre, titles)
MORE = [
    ("Mira Holloway", "Fiction", ["Salt and Lantern", "The Ferry at Dusk", "A House of Small Rooms"]),
    ("Teo Barran", "History", ["Roads Before Maps", "The Clockmakers' Town", "Ink and Empire"]),
    ("Lena Osk", "Poetry", ["Paper Birds", "Slow Rivers", "The Blue Hour"]),
    ("Idris Vale", "Science", ["The Patient Universe", "Signals in Water", "How Seeds Count"]),
    ("Nora Quill", "Essays", ["On Keeping Quiet", "Borrowed Mornings", "The Long Table"]),
    ("Arda Solmaz", "Fiction", ["The Last Teahouse", "Northern Letters", "Glass Garden"]),
    ("Selin Aker", "Children", ["Pip and the Moon", "The Sleepy Lighthouse", "Where Kites Go"]),
    ("Owen Marsh", "Mystery", ["The Seventh Key", "Fog on Alder Street", "A Quiet Alibi"]),
]
for n, (author, genre, titles) in enumerate(MORE):
    for k, title in enumerate(titles):
        SAMPLES.append((title, author, genre, f"{120 + (n * 35 + k * 55) % 280}.00", (n + k * 4) % 11))


def main() -> None:
    engine = create_db_engine(load_settings())
    with Session(engine) as session, session.begin():
        def get(model, name):
            found = session.scalars(select(model).where(model.name == name)).first()
            if found is None:
                found = model(name=name)
                session.add(found)
                session.flush()
            return found

        existing = set(session.scalars(select(Book.title)))
        added = 0
        for i, (title, author, genre, price, stock) in enumerate(SAMPLES):
            if title in existing:
                continue
            session.add(
                Book(
                    title=title,
                    price=Decimal(price),
                    stock_quantity=stock,
                    publisher=get(Publisher, ("Sample Press", "Harbour Books", "North Page")[i % 3]),
                    author_links=[BookAuthor(author=get(Author, author))],
                    genres=[get(Genre, genre)],
                )
            )
            added += 1
        print(f"Added {added} sample books.")


if __name__ == "__main__":
    main()
