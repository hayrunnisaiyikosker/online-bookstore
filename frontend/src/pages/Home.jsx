import { recentBooks } from '../recent.js'
import { t } from '../i18n.js'
import { Link } from 'react-router'
import { useApi } from '../api.js'
import { price } from '../format.js'
import BookCard from '../BookCard.jsx'
import Cover from '../Cover.jsx'

function Shelf({ genre }) {
  const { data } = useApi(`/books?genre_id=${genre.id}&page_size=8`)
  if (!data?.items.length) return null
  return (
    <section>
      <h2><Link to={`/books?genre_id=${genre.id}`}>{genre.name} →</Link></h2>
      <ul className="grid shelf">
        {data.items.map((book) => <BookCard key={book.id} book={book} />)}
      </ul>
    </section>
  )
}

const names = (book) => book.authors.map((a) => a.name).join(', ')

export default function Home() {
  const books = useApi('/books?page_size=6')
  const genres = useApi('/books/genres?page_size=100')

  if (books.loading) return <p>{t('Loading…')}</p>
  if (books.error) return <p role="alert">{books.error}</p>
  const [featured, ...others] = books.data.items
  if (!featured) return <p>{t('No books yet.')}</p>

  return (
    <>
      <section className="feature">
        <Link to={`/books/${featured.id}`} aria-label={featured.title}>
          <Cover book={featured} />
        </Link>
        <div>
          <p className="kicker">{t('New on the shelves')}</p>
          <h1>{featured.title}</h1>
          <p>{names(featured)} · {price(featured.price)}</p>
          <Link to={`/books/${featured.id}`}>{t('View book')}</Link>
        </div>
        <nav aria-label={t('Genres')}>
          <h2>{t('Genres')}</h2>
          {genres.error && <p role="alert">{genres.error}</p>}
          <ul>
            {genres.data?.items.map((g) => (
              <li key={g.id}><Link to={`/books?genre_id=${g.id}`}>{g.name}</Link></li>
            ))}
          </ul>
        </nav>
      </section>

      <section>
        <h2>{t('Latest arrivals')}</h2>
        <ul className="grid shelf">
          {others.map((book) => <BookCard key={book.id} book={book} />)}
        </ul>
      </section>
      {recentBooks().length > 0 && (
        <section>
          <h2>{t('Recently viewed')}</h2>
          <ul className="grid shelf">
            {recentBooks().map((book) => (
              <li key={book.id} className="card">
                <Link to={`/books/${book.id}`}><Cover book={book} /><h2>{book.title}</h2></Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {genres.data?.items.map((genre) => <Shelf key={genre.id} genre={genre} />)}
      <p><Link to="/books">{t('All books →')}</Link></p>
    </>
  )
}
