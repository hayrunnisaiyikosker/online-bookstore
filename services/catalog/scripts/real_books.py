"""Demo data: real classics with cover links from Open Library (needs internet).

Run from services/catalog:  python -m scripts.real_books
The invented sample books are hidden, not deleted.
"""

import json
from decimal import Decimal
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import load_settings
from app.db.session import create_db_engine
from app.models import Author, Book, BookAuthor, Genre, Publisher
from scripts.seed import SAMPLES

BOOKS = {
    "Fiction": [("Pride and Prejudice", "Jane Austen"), ("Jane Eyre", "Charlotte Brontë"),
                ("Crime and Punishment", "Fyodor Dostoevsky"), ("Moby Dick", "Herman Melville"),
                ("The Great Gatsby", "F. Scott Fitzgerald"), ("Anna Karenina", "Leo Tolstoy")],
    "Mystery": [("The Hound of the Baskervilles", "Arthur Conan Doyle"),
                ("The Moonstone", "Wilkie Collins")],
    "Children": [("Alice's Adventures in Wonderland", "Lewis Carroll"),
                 ("Treasure Island", "Robert Louis Stevenson"), ("Peter Pan", "J. M. Barrie")],
    "Science": [("On the Origin of Species", "Charles Darwin"),
                ("Relativity", "Albert Einstein")],
    "Poetry": [("Leaves of Grass", "Walt Whitman")],
    "Essays": [("Walden", "Henry David Thoreau"), ("Meditations", "Marcus Aurelius")],
}


def cover(title, author):
    query = urlencode({"title": title, "author": author, "fields": "cover_i", "limit": 5})
    request = Request(f"https://openlibrary.org/search.json?{query}",
                      headers={"User-Agent": "BookNest student demo"})
    try:
        with urlopen(request, timeout=20) as response:
            found = [d["cover_i"] for d in json.load(response)["docs"] if d.get("cover_i")]
    except (OSError, ValueError, KeyError):
        return None
    return f"https://covers.openlibrary.org/b/id/{found[0]}-L.jpg" if found else None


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

        samples = [sample[0] for sample in SAMPLES]
        session.execute(update(Book).where(Book.title.in_(samples)).values(is_active=False))
        items = [(genre, *book) for genre, books in BOOKS.items() for book in books]
        for n, (genre, title, author) in enumerate(items):
            book = session.scalars(select(Book).where(Book.title == title)).first()
            if book is None:
                book = Book(title=title, price=Decimal(120 + n * 37 % 260),
                            stock_quantity=3 + n % 7,
                            publisher=get(Publisher, "BookNest Classics"),
                            author_links=[BookAuthor(author=get(Author, author))],
                            genres=[get(Genre, genre)])
                session.add(book)
            book.cover_url = book.cover_url or cover(title, author)
            print(("cover   " if book.cover_url else "NO cover") + f"  {title}")


if __name__ == "__main__":
    main()
