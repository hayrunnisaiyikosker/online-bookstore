import { Link } from 'react-router'
import { useApi } from '../api.js'
import { price } from '../format.js'
import Cover from '../Cover.jsx'

const names = (book) => book.authors.map((a) => a.name).join(', ')

export default function Home() {
  const books = useApi('/books?page_size=6')
  const genres = useApi('/books/genres?page_size=100')

  if (books.loading) return <p>Loading…</p>
  if (books.error) return <p role="alert">{books.error}</p>
  const [featured, ...others] = books.data.items
  if (!featured) return <p>No books yet.</p>

  return (
    <>
      <section className="feature">
        <Link to={`/books/${featured.id}`} aria-label={featured.title}>
          <Cover book={featured} />
        </Link>
        <div>
          <p className="kicker">New on the shelves</p>
          <h1>{featured.title}</h1>
          <p>{names(featured)} · {price(featured.price)}</p>
          <Link to={`/books/${featured.id}`}>View book</Link>
        </div>
        <nav aria-label="Genres">
          <h2>Genres</h2>
          {genres.error && <p role="alert">{genres.error}</p>}
          <ul>
            {genres.data?.items.map((g) => (
              <li key={g.id}><Link to={`/books?genre_id=${g.id}`}>{g.name}</Link></li>
            ))}
          </ul>
        </nav>
      </section>

      <ul className="grid">
        {others.map((book) => (
          <li key={book.id}>
            <Link to={`/books/${book.id}`}>
              <Cover book={book} />
              <h2>{book.title}</h2>
            </Link>
            <p>{names(book)}</p>
            <p>{price(book.price)}{!book.in_stock && ' · Out of stock'}</p>
          </li>
        ))}
      </ul>
      <p><Link to="/books">All books →</Link></p>
    </>
  )
}
