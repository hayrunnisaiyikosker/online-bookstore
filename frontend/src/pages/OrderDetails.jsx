import { t } from '../i18n.js'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { send, useApi } from '../api.js'
import { price } from '../format.js'
import { statusLabel } from '../orderStatus.js'

export default function OrderDetails() {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const { data: order, error, loading } = useApi(`/orders/${encodeURIComponent(id)}?v=${version}`)

  async function pay(result) {
    setBusy(true)
    try {
      await send('POST', `/orders/${order.id}/pay`, { result })
      setMessage('')
    } catch (e) {
      setMessage(e.message)
    }
    setVersion((v) => v + 1)
    setBusy(false)
  }

  if (loading) return <p>{t('Loading…')}</p>
  if (error) return <p role="alert">{error}</p>

  return (
    <div className="panel">
      <Link to="/orders">{t('← My Orders')}</Link>
      <h1>{t('Order')}</h1>
      <p>{t('Status')}: <strong>{statusLabel(order.status)}</strong></p>
      <ul>
        {order.items.map((item) => (
          <li key={item.book_id}>{item.quantity} × {item.title}: {price(item.line_total)}</li>
        ))}
      </ul>
      <p><strong>{t('Total')}: {price(order.total)}</strong></p>
      {message && <p role="alert">{message}</p>}
      {order.status === 'PENDING_PAYMENT' && (
        <fieldset>
          <legend>{t('Test payment (no real money or card data)')}</legend>
          <button disabled={busy} onClick={() => pay('success')}>{t('Simulate successful payment')}</button>{' '}
          <button disabled={busy} onClick={() => pay('fail')}>{t('Simulate failed payment')}</button>
        </fieldset>
      )}
    </div>
  )
}
