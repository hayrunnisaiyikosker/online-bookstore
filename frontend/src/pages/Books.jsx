import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api.js'
import { price } from '../format.js'
import Cover from '../Cover.jsx'

export default function Books() {
  const [params, setParams] = useSearchParams()
  const { data, error, loading } = useApi(`/books?${params}`)
  const genres = useApi('/books/genres?page_size=100')
  const page = Number(params.get('page') ?? 1)

  function update(name, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next)
  }

  return (
    <>
      <h1>{params.get('q') ? `Results for “${params.get('q')}”` : 'Books'}</h1>
      <div className="filters">
        <select aria-label="Genre" value={params.get('genre_id') ?? ''}
          onChange={(e) => update('genre_id', e.target.value)}>
          <option value="">All genres</option>
          {genres.data?.items.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select aria-label="Sort" value={params.get('sort') ?? 'newest'}
          onChange={(e) => update('sort', e.target.value)}>
          <option value="newest">Newest</option>
          <option value="title_asc">Title A–Z</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      {loading && <p>Loading…</p>}
      {error && <p role="alert">{error}</p>}
      {data?.items.length === 0 && <p>No books found.</p>}

      <ul className="grid">
        {data?.items.map((book) => (
          <li key={book.id}>
            <Link to={`/books/${book.id}`}>
              <Cover book={book} />
              <h2>{book.title}</h2>
            </Link>
            <p>{book.authors.map((a) => a.name).join(', ')}</p>
            <p>{price(book.price)}{!book.in_stock && ' · Out of stock'}</p>
          </li>
        ))}
      </ul>

      {data && data.total > data.page_size && (
        <p className="pager">
          <button disabled={page <= 1} onClick={() => update('page', String(page - 1))}>Previous</button>
          <button disabled={page * data.page_size >= data.total} onClick={() => update('page', String(page + 1))}>Next</button>
        </p>
      )}
    </>
  )
}
