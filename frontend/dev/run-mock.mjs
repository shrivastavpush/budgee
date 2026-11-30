// `npm run dev:mock`: in-memory API + Vite, auto-logged-in as a demo user. No MongoDB needed.
import { spawn } from 'node:child_process'
import { startMockServer } from './mock-server.mjs'

const PORT = 8787
await startMockServer(PORT)
console.log(
  `Mock API on http://localhost:${PORT} (in-memory, resets on restart)`
)

const vite = spawn('npx', ['vite', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_BACKEND_URL: '',
    VITE_DEV_API_TARGET: `http://localhost:${PORT}`,
    VITE_DEV_AUTO_LOGIN: 'true',
  },
})
vite.on('exit', (code) => process.exit(code ?? 0))
