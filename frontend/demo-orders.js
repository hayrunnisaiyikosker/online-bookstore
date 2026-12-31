// Temporary stand-in for the Order Service, used only by "npm run dev:demo".
// The response shapes are provisional until the real API is shared.
// Data is kept in memory, and book stock is not changed.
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
    orders.unshift(order)
    cart.clear()
    return [201, order]
  }
  const order = orders.find((o) => o.id === id && (admin || o.user_id === user.id))
  if (!order) return [404, 'Order not found.']
  if (method === 'POST' && action === 'pay') {
    if (order.status !== 'PENDING_PAYMENT') return [409, 'This order cannot be paid.']
    order.status = body.result === 'success' ? 'PAID' : 'PAYMENT_FAILED'
  }
  if (method === 'PATCH' && action === 'status') {
    if (!admin) return [403, 'Administrator role is required.']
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
