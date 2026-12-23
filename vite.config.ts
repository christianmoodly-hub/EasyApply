import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('firebase') || id.includes('@firebase')) return 'firebase'
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) return 'react'
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['journey/**/*.test.ts', 'tests/**/*.test.ts', 'functions/**/*.test.ts'],
  },
})
