import { useSearchParams } from 'react-router'
import { useApi } from '../api.js'
import BookCard from '../BookCard.jsx'
import Filters from '../Filters.jsx'

export default function Books() {
  const [params, setParams] = useSearchParams()
  const { data, error, loading } = useApi(`/books?${params}`)
  const page = Number(params.get('page') ?? 1)

  // Accepts one name and value, or an object with several.
  function update(name, value) {
    const next = new URLSearchParams(params)
    const changes = typeof name === 'string' ? { [name]: value } : name
    for (const [key, v] of Object.entries(changes)) {
      if (v) next.set(key, v)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  return (
    <>
      <h1>{params.get('q') ? `Results for “${params.get('q')}”` : 'Books'}</h1>
      <div className="shop">
        <Filters params={params} update={update} clear={() => setParams(params.get('q') ? { q: params.get('q') } : {})} />
        <div>
      <p>{data && `${data.total} books`}</p>
      <div className="filters">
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
        {data?.items.map((book) => <BookCard key={book.id} book={book} />)}
      </ul>

      {data && data.total > data.page_size && (
        <p className="pager">
          <button disabled={page <= 1} onClick={() => update('page', String(page - 1))}>Previous</button>
          <button disabled={page * data.page_size >= data.total} onClick={() => update('page', String(page + 1))}>Next</button>
        </p>
      )}
        </div>
      </div>
    </>
  )
}
