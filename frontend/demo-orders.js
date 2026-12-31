// Temporary stand-in for the Order Service, used only by "npm run dev:demo".
// The response shapes are provisional until the real API is shared.
// Orders are kept in memory. Stock is reduced and restored in the Catalog Service.
import { randomUUID } from 'node:crypto'
import { userFor } from './demo-auth.js'

const carts = new Map()
const orders = []
const CATALOG = 'http://127.0.0.1:8000'

const money = (kurus) => (kurus / 100).toFixed(2)

async function findBook(id) {
  const response = await fetch(`${CATALOG}/books/${encodeURIComponent(id)}`)
  return response.ok ? response.json() : null
}

async function changeStock(kind, body) {
  const response = await fetch(`${CATALOG}/books/stock/${kind}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return response.status
}

const CLOSED = ['PAYMENT_FAILED', 'CANCELLED']

async function cartView(cart) {
  const items = []
  let total = 0
  for (const [bookId, quantity] of cart) {
    const book = await findBook(bookId)
    if (!book) {
      cart.delete(bookId)
      continue
    }
    const unit = Math.round(Number(book.price) * 100)
    total += unit * quantity
    items.push({ book_id: bookId, title: book.title, unit_price: money(unit), quantity, line_total: money(unit * quantity) })
  }
  return { items, total: money(total) }
}

async function handle(method, path, body, user) {
  const cart = carts.get(user.id) ?? new Map()
  carts.set(user.id, cart)
  const [, area, id, action] = path.split('/').filter(Boolean)

  if (area === 'cart') {
    if (method === 'GET') return [200, await cartView(cart)]
    const bookId = method === 'POST' ? body.book_id : action
    if (method === 'DELETE') {
      cart.delete(bookId)
    } else {
      const quantity = Number(body.quantity) + (method === 'POST' ? cart.get(bookId) ?? 0 : 0)
      if (!Number.isInteger(quantity) || quantity < 1) return [422, 'Quantity must be at least 1.']
      if (!(await findBook(bookId))) return [404, 'Book not found.']
      cart.set(bookId, quantity)
    }
    return [200, await cartView(cart)]
  }

  const admin = user.role === 'ADMIN'
  if (method === 'GET' && !id) return [200, { items: orders.filter((o) => o.user_id === user.id) }]
  if (id === 'admin') return admin ? [200, { items: orders }] : [403, 'Administrator role is required.']
  if (method === 'POST' && !id) {
    const view = await cartView(cart)
    if (!view.items.length) return [409, 'Your cart is empty.']
    const order = {
      id: randomUUID(), user_id: user.id, customer_email: user.email,
      status: 'PENDING_PAYMENT', created_at: new Date().toISOString(), ...view,
    }
    const items = view.items.map(({ book_id, quantity }) => ({ book_id, quantity }))
    const stock = await changeStock('reduce', { order_ref: order.id, items })
    if (stock === 409) return [409, 'Not enough stock. Lower the quantity and try again.']
    if (stock >= 400) return [502, 'Stock could not be updated.']
    orders.unshift(order)
    cart.clear()
    return [201, order]
  }
  const order = orders.find((o) => o.id === id && (admin || o.user_id === user.id))
  if (!order) return [404, 'Order not found.']
  if (method === 'POST' && action === 'pay') {
    if (order.status !== 'PENDING_PAYMENT') return [409, 'This order cannot be paid.']
    const status = body.result === 'success' ? 'PAID' : 'PAYMENT_FAILED'
    if (status === 'PAYMENT_FAILED' && (await changeStock('restore', { order_ref: order.id })) >= 400) {
      return [502, 'Stock could not be restored.']
    }
    order.status = status
  }
  if (method === 'PATCH' && action === 'status') {
    if (!admin) return [403, 'Administrator role is required.']
    // Stock has already been given back, so these orders stay closed.
    if (CLOSED.includes(order.status)) return [409, 'This order is closed.']
    if (CLOSED.includes(body.status) && (await changeStock('restore', { order_ref: order.id })) >= 400) {
      return [502, 'Stock could not be restored.']
    }
    order.status = body.status
  }
  return [200, order]
}

export default function demoOrders() {
  return {
    name: 'demo-orders',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split('?')[0]
        if (!/^\/api\/(cart|orders)(\/|$)/.test(path)) return next()
        let status, data
        try {
          let raw = ''
          for await (const chunk of req) raw += chunk
          const user = userFor(req)
          ;[status, data] = user
            ? await handle(req.method, path, JSON.parse(raw || '{}'), user)
            : [401, 'Please log in.']
        } catch {
          ;[status, data] = [502, 'The demo order service failed.']
        }
        res.statusCode = status
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(status < 400 ? data : { error: { message: data } }))
      })
    },
  }
}
