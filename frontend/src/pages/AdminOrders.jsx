import { useState } from 'react'
import { send, useApi } from '../api.js'
import { price } from '../format.js'
import { STATUSES, statusLabel } from '../orderStatus.js'

export default function AdminOrders() {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const { data, error, loading } = useApi(`/orders/admin?v=${version}`)

  async function update(order, status) {
    try {
      await send('PATCH', `/orders/${order.id}/status`, { status })
      setMessage('')
    } catch (e) {
      setMessage(e.message)
    }
    setVersion((v) => v + 1)
  }

  return (
    <div className="panel">
      <h1>Orders</h1>
      {loading && <p>Loading…</p>}
      {(error || message) && <p role="alert">{error || message}</p>}
      {data && !data.items.length && <p>No orders yet.</p>}
      {data?.items.length > 0 && (
        <div className="scroll">
          <table>
            <thead><tr><th>Date</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {data.items.map((order) => (
                <tr key={order.id}>
                  <td>{new Date(order.created_at).toLocaleString('en-GB')}</td>
                  <td>{order.customer_email}</td>
                  <td>{price(order.total)}</td>
                  <td>
                    <select value={order.status} aria-label="Order status"
                      onChange={(e) => update(order, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
