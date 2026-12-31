import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import demoAuth, { demoHeaders } from './demo-auth.js'
import demoOrders from './demo-orders.js'

// Local development: /api goes to the Catalog Service.
// Later, point the target at the API Gateway.
// Local only: "npm run dev:admin" adds the headers the gateway will send.
// It affects the dev server, never the production build.
const devAdmin = process.env.npm_lifecycle_event === 'dev:admin'

// Login and profile are served by the API Gateway.
const gateway = process.env.BOOKNEST_GATEWAY_URL ?? 'http://127.0.0.1:8080'

// "npm run dev:gateway" sends every /api request to the gateway, path unchanged.
const viaGateway = process.env.npm_lifecycle_event === 'dev:gateway'

const demo = process.env.npm_lifecycle_event === 'dev:demo'

export default defineConfig({
  plugins: [react(), demo && demoAuth(), demo && demoOrders()],
  server: { proxy: viaGateway ? { '/api': gateway } : {
      '/api/auth': gateway,
      '/api/users': gateway,
      '/api': { target: 'http://127.0.0.1:8000', headers: devAdmin ? { 'X-User-Id': 'dev', 'X-User-Role': 'ADMIN' } : {},
        configure: demo ? demoHeaders : undefined,
        rewrite: (path) => path.replace(/^\/api/, '') },
    } },
})
