import { t } from '../i18n.js'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { send, useApi } from '../api.js'
import { price } from '../format.js'

export default function Cart() {
  const navigate = useNavigate()
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const { data, error, loading } = useApi(`/cart?v=${version}`)

  async function change(method, path, body) {
    setBusy(true)
    try {
      await send(method, path, body)
      setMessage('')
    } catch (e) {
      setMessage(e.message)
    }
    setVersion((v) => v + 1)
    setBusy(false)
  }

  async function checkout() {
    setBusy(true)
    try {
      const order = await send('POST', '/orders')
      navigate(`/orders/${order.id}`)
    } catch (e) {
      setMessage(e.message)
      setBusy(false)
    }
  }

  return (
    <div className="panel">
      <h1>{t('My Cart')}</h1>
      {loading && <p>{t('Loading…')}</p>}
      {(error || message) && <p role="alert">{error || message}</p>}
      {data && !data.items.length && <p>{t('Your cart is empty.')} <Link to="/books">{t('Browse books')}</Link></p>}
      {data?.items.length > 0 && (
        <>
          <div className="scroll">
            <table>
              <thead><tr><th>{t('Book')}</th><th>{t('Price')}</th><th>{t('Quantity')}</th><th>{t('Total')}</th><th>{t('Actions')}</th></tr></thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.book_id}>
                    <td><Link to={`/books/${item.book_id}`}>{item.title}</Link></td>
                    <td>{price(item.unit_price)}</td>
                    <td className="tags">
                      <button aria-label={t('One fewer of {x}', item.title)} disabled={busy || item.quantity <= 1}
                        onClick={() => change('PUT', `/cart/items/${item.book_id}`, { quantity: item.quantity - 1 })}>−</button>
                      {item.quantity}
                      <button aria-label={t('One more of {x}', item.title)} disabled={busy}
                        onClick={() => change('PUT', `/cart/items/${item.book_id}`, { quantity: item.quantity + 1 })}>+</button>
                    </td>
                    <td>{price(item.line_total)}</td>
                    <td><button disabled={busy} onClick={() => change('DELETE', `/cart/items/${item.book_id}`)}>{t('Remove')}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p><strong>{t('Total')}: {price(data.total)}</strong></p>
          <button disabled={busy} onClick={checkout}>{t('Place order')}</button>
        </>
      )}
    </div>
  )
}
