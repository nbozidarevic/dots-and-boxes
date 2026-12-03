import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/dots-and-boxes/',
  plugins: [react()],
  resolve: {
    // Use the core workspace sources directly; published consumers get dist.
    conditions: ['development'],
  },
})
