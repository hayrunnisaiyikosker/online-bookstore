import { useParams } from 'react-router'
import { useApi } from '../api.js'
import Cover from '../Cover.jsx'

export default function BookDetails() {
  const { id } = useParams()
  const { data: book, error, loading } = useApi(`/books/${encodeURIComponent(id)}`)

  if (loading) return <p>Loading…</p>
  if (error) return <p role="alert">{error}</p>

  return (
    <article className="details">
      <Cover book={book} />
      <div>
        <h1>{book.title}</h1>
        <p>{book.authors.map((a) => a.name).join(', ')}</p>
        <p><strong>{book.price}</strong> · {book.in_stock ? 'In stock' : 'Out of stock'}</p>
        <p>{book.description}</p>
        <p>{[book.publisher?.name, book.publication_year, book.isbn].filter(Boolean).join(' · ')}</p>
        <p>{book.genres.map((g) => g.name).join(', ')}</p>
      </div>
    </article>
  )
}
