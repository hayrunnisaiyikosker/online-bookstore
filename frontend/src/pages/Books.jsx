import { t } from '../i18n.js'
import { Link, useSearchParams } from 'react-router'
import { useApi } from '../api.js'
import BookCard from '../BookCard.jsx'
import Pagination from '../Pagination.jsx'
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
      <p className="crumbs"><Link to="/">{t('Home')}</Link> / {t('Books')}</p>
      <h1>{params.get('q') ? t('Results for “{x}”', params.get('q')) : t('Books')}</h1>
      <div className="shop">
        <Filters params={params} update={update} clear={() => setParams(params.get('q') ? { q: params.get('q') } : {})} />
        <div>
      <p>{data && t('{x} books', data.total)}</p>
      <div className="filters">
        <select aria-label={t('Sort')} value={params.get('sort') ?? 'newest'}
          onChange={(e) => update('sort', e.target.value)}>
          <option value="newest">{t('Newest')}</option>
          <option value="title_asc">{t('Title A–Z')}</option>
          <option value="price_asc">{t('Price: low to high')}</option>
          <option value="price_desc">{t('Price: high to low')}</option>
        </select>
      </div>

      {loading && <p>{t('Loading…')}</p>}
      {error && <p role="alert">{error}</p>}
      {data?.items.length === 0 && <p>{t('No books found.')}</p>}

      <ul className="grid">
        {data?.items.map((book) => <BookCard key={book.id} book={book} />)}
      </ul>

      {data && (
        <Pagination page={page} total={Math.ceil(data.total / data.page_size)}
          onChange={(n) => update('page', String(n))} />
      )}
        </div>
      </div>
    </>
  )
}
