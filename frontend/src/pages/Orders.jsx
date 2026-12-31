import { Link } from 'react-router'
import { useApi } from '../api.js'
import { price } from '../format.js'
import { statusLabel } from '../orderStatus.js'

export default function Orders() {
  const { data, error, loading } = useApi('/orders')

  return (
    <div className="panel">
      <h1>My Orders</h1>
      {loading && <p>Loading…</p>}
      {error && <p role="alert">{error}</p>}
      {data && !data.items.length && <p>You have no orders yet.</p>}
      {data?.items.map((order) => (
        <p key={order.id}>
          <Link to={`/orders/${order.id}`}>{new Date(order.created_at).toLocaleString('en-GB')}</Link>
          {' · '}{price(order.total)} · {statusLabel(order.status)}
        </p>
      ))}
    </div>
  )
}
