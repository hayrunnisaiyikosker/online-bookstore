// DEMO ONLY ("npm run dev:demo"): stands in for the User Service and the gateway's
// identity headers on your own computer. Accounts live in memory until restart.
import { randomUUID } from 'node:crypto'

const users = new Map([['admin@demo.local',
  { id: 'demo-admin', fullName: 'Demo Admin', email: 'admin@demo.local', password: 'Admin1234', role: 'ADMIN' }]])
const sessions = new Map()
const publicUser = ({ password, ...user }) => user
export const userFor = (req) => sessions.get(req.headers.authorization?.slice(7))

export function demoHeaders(proxy) {
  proxy.on('proxyReq', (proxyReq, req) => {
    const user = userFor(req)
    proxyReq.removeHeader('x-user-id')
    proxyReq.removeHeader('x-user-role')
    if (user) {
      proxyReq.setHeader('X-User-Id', user.id)
      proxyReq.setHeader('X-User-Role', user.role)
    }
  })
}

export default function demoAuth() {
  return {
    name: 'demo-auth',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const route = `${req.method} ${req.url.split('?')[0]}`
        if (!/ \/api\/(auth|users)\//.test(route)) return next()
        const reply = (status, data) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(data))
        }
        const fail = (status, message) => reply(status, { error: { message } })
        let raw = ''
        for await (const chunk of req) raw += chunk
        let body = {}
        try { body = JSON.parse(raw || '{}') } catch { return fail(400, 'Invalid request.') }
        const email = String(body.email ?? '').toLowerCase()

        if (route === 'POST /api/auth/register') {
          if (users.has(email)) return fail(409, 'This email is already registered.')
          if (!email || String(body.password).length < 8) return fail(422, 'Check the form.')
          users.set(email, { id: randomUUID(), fullName: body.fullName, email, password: body.password, role: 'CUSTOMER' })
          return reply(201, {})
        }
        if (route === 'POST /api/auth/login') {
          const user = users.get(email)
          if (!user || user.password !== body.password) return fail(401, 'Wrong email or password.')
          const token = randomUUID()
          sessions.set(token, user)
          return reply(200, { token, user: publicUser(user) })
        }
        const user = userFor(req)
        if (!user) return fail(401, 'Please log in.')
        if (req.method === 'PUT') user.fullName = String(body.fullName)
        return reply(200, { user: publicUser(user) })
      })
    },
  }
}
