import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { calendarApi } from './server/api.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'COMMIT_VALLEY_')
  return {
    plugins: [react(), calendarApi(env.COMMIT_VALLEY_GITHUB_TOKEN)],
    optimizeDeps: { include: ['gifenc', 'fast-png'] },
    server: { host: '127.0.0.1', port: 5173 },
    preview: { host: '127.0.0.1' },
  }
})
