import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { portfolio } from './src/data/portfolio.ts'

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'meta',
      transformIndexHtml: (html) =>
        html
          .replaceAll('__NAME__', portfolio.name.full)
          .replaceAll('__ROLES__', portfolio.roles.join(', '))
          .replaceAll('__EDU__', `${portfolio.education.degree}, ${portfolio.education.school}`)
          .replaceAll('__SITE__', host ? `https://${host}` : ''),
    },
  ],
})
