/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Locally /api goes through the Vite proxy to the application's component: same origin for the
// browser, so no CORS. 8081 is the port `make up` gives to that component.
const backend = process.env.BACKEND_URL ?? 'http://localhost:8081'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: backend,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  build: {
    // No inline scripts or styles: the Content-Security-Policy in public/_headers forbids them.
    assetsInlineLimit: 0,
  },
  test: {
    environment: 'jsdom',
    // Tests do not depend on your .env.local
    env: { VITE_API_URL: 'http://localhost/api', VITE_CLERK_PUBLISHABLE_KEY: '', VITE_TENANT_ID: '' },
  },
})
