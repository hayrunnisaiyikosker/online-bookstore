import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Local development: /api goes to the Catalog Service.
// Later, point the target at the API Gateway.
export default defineConfig({
  plugins: [react()],
  server: { proxy: {
      '/api': { target: 'http://127.0.0.1:8000', rewrite: (path) => path.replace(/^\/api/, '') },
    } },
})
