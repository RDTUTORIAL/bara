import { stageDomain } from './apps/api/src/access/stage-domain.ts'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const staging = mode === 'staging'
  // Set on Vercel for production only. Preview builds stay a demo without the API.
  const site = process.env.BARA_SITE_DOMAIN
  const domain = site ? stageDomain(site) : staging ? stageDomain(process.env.VITE_STAGE_DOMAIN) : ''
  return {
    define: {
      'import.meta.env.VITE_STAGE_DOMAIN': JSON.stringify(domain),
      'import.meta.env.VITE_SAME_ORIGIN': JSON.stringify(site ? '1' : ''),
    },
    server: { host: '127.0.0.1', port: 5183, strictPort: true },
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
  }
})
