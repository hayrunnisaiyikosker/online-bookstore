import { t } from '../i18n.js'
import { useState } from 'react'
import { Link } from 'react-router'
import { send, useApi } from '../api.js'
import { price } from '../format.js'

export default function AdminBooks() {
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const { data, error, loading } = useApi(`/books/admin?page=${page}&v=${version}`)

  async function toggle(book) {
    if (book.is_active && !window.confirm(t('Remove “{x}” from the shop?', book.title))) return
    try {
      if (book.is_active) await send('DELETE', `/books/${book.id}`)
      else await send('PATCH', `/books/${book.id}`, { is_active: true })
      setMessage('')
      setVersion(version + 1)
    } catch (e) {
      setMessage(e.message)
    }
  }

  async function saveStock(event, book) {
    event.preventDefault()
    const stock = Number(new FormData(event.currentTarget).get('stock'))
    try {
      await send('PATCH', `/books/${book.id}`,
        { stock_quantity: stock, expected_stock_quantity: book.stock_quantity })
      setMessage('')
    } catch (e) {
      setMessage(e.message)
    }
    setVersion((v) => v + 1)
  }

  return (
    <>
      <h1>{t('Catalog')}</h1>
      <p className="tags"><Link to="/admin/books/new">{t('Add book')}</Link><Link to="/admin/lists">{t('Authors, genres, publishers')}</Link><Link to="/admin/orders">{t('Orders')}</Link></p>
      {loading && <p>{t('Loading…')}</p>}
      {(error || message) && <p role="alert">{error || message}</p>}
      {data && (
        <div className="scroll">
          <table>
            <thead><tr><th>{t('Title')}</th><th>{t('Price')}</th><th>{t('Stock')}</th><th>{t('Status')}</th><th>{t('Actions')}</th></tr></thead>
            <tbody>
              {data.items.map((book) => (
                <tr key={book.id}>
                  <td>{book.title}</td>
                  <td>{price(book.price)}</td>
                  <td>
                    <form key={book.stock_quantity} className="tags" onSubmit={(e) => saveStock(e, book)}>
                      <input name="stock" type="number" min="0" max="1000000" required
                        defaultValue={book.stock_quantity} aria-label={t('Stock of {x}', book.title)} />
                      <button>{t('Update')}</button>
                    </form>
                  </td>
                  <td>{book.is_active ? t('Active') : t('Removed')}</td>
                  <td className="tags">
                    <Link to={`/admin/books/${book.id}`}>{t('Edit')}</Link>
                    <button onClick={() => toggle(book)}>{book.is_active ? t('Remove') : t('Restore')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.total > data.page_size && (
        <p className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button>
          <button disabled={page * data.page_size >= data.total} onClick={() => setPage(page + 1)}>{t('Next')}</button>
        </p>
      )}
    </>
  )
}
