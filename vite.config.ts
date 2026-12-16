import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  server: { host: '127.0.0.1', port: 5173 },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'scroll', test: /node_modules\/gsap/ },
            { name: 'three-core', test: /three\/build\/three.core/ },
            { name: 'motion', test: /node_modules\/(framer-motion|motion-dom|motion-utils)\// },
          ],
        },
      },
    },
  },
  plugins: [react(), tailwind()],
})
