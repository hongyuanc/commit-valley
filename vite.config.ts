import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { calendarApi } from './server/api.ts'
import { publicOrigin } from './server/origin.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'COMMIT_VALLEY_')
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL
  const origin = env.COMMIT_VALLEY_PUBLIC_URL || (domain && `https://${domain}`)
  return {
    define: { __VALLEY_ORIGIN__: JSON.stringify(publicOrigin(origin)) },
    plugins: [react(), calendarApi(env.COMMIT_VALLEY_GITHUB_TOKEN)],
    optimizeDeps: { include: ['gifenc'] },
    server: { host: '127.0.0.1', port: 5173 },
    preview: { host: '127.0.0.1' },
  }
})
