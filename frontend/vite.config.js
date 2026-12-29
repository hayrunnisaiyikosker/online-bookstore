import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Local development: /api goes to the Catalog Service.
// Later, point the target at the API Gateway.
// Local only: "npm run dev:admin" adds the headers the gateway will send.
// It affects the dev server, never the production build.
const devAdmin = process.env.npm_lifecycle_event === 'dev:admin'

export default defineConfig({
  plugins: [react()],
  server: { proxy: {
      '/api': { target: 'http://127.0.0.1:8000', headers: devAdmin ? { 'X-User-Id': 'dev', 'X-User-Role': 'admin' } : {},
        rewrite: (path) => path.replace(/^\/api/, '') },
    } },
})
