import { useEffect } from 'react'
import BookCard from '../BookCard.jsx'
import { remember } from '../recent.js'
import { t } from '../i18n.js'
import { Link, useParams } from 'react-router'
import { useApi } from '../api.js'
import { price } from '../format.js'
import FavoriteButton from '../FavoriteButton.jsx'
import Reviews from '../Reviews.jsx'
import AddToCart from '../AddToCart.jsx'
import Cover from '../Cover.jsx'

function Similar({ book }) {
  const { data } = useApi(`/books?genre_id=${book.genres[0].id}&page_size=7`)
  const others = data?.items.filter((b) => b.id !== book.id).slice(0, 6)
  if (!others?.length) return null
  return (
    <section>
      <h2>{t('More in {x}', book.genres[0].name)}</h2>
      <ul className="grid shelf">{others.map((b) => <BookCard key={b.id} book={b} />)}</ul>
    </section>
  )
}

export default function BookDetails() {
  const { id } = useParams()
  const { data: book, error, loading } = useApi(`/books/${encodeURIComponent(id)}`)

  useEffect(() => { if (book) remember(book) }, [book])

  if (loading) return <p>{t('Loading…')}</p>
  if (error) return <p role="alert">{error}</p>

  return (
    <>
    <article className="details">
      <Cover book={book} />
      <div>
        <Link to="/books">{t('← All books')}</Link>
        <h1>{book.title}</h1>
        <p>{book.authors.map((a) => a.name).join(', ')}</p>
        <p><strong>{price(book.price)}</strong> · {book.in_stock ? t('In stock') : t('Out of stock')}</p>
        <AddToCart key={book.id} book={book} />
        <FavoriteButton id={book.id} />
        <p>{book.description}</p>
        <p>{[book.publisher?.name, book.publication_year, book.isbn].filter(Boolean).join(' · ')}</p>
        <p className="tags">
          {book.genres.map((g) => <Link key={g.id} to={`/books?genre_id=${g.id}`}>{g.name}</Link>)}
        </p>
      </div>
    </article>
    <Reviews key={id} bookId={book.id} />
    {book.genres.length > 0 && <Similar key={`similar-${id}`} book={book} />}
    </>
  )
}
