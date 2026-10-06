import nextEnv from '@next/env'
import { getPayload } from 'payload'

nextEnv.loadEnvConfig(process.cwd())

const email = process.env.INITIAL_ADMIN_EMAIL?.trim()
const password = process.env.INITIAL_ADMIN_PASSWORD

if (!email || !password || password.length < 16) {
  throw new Error('Set INITIAL_ADMIN_EMAIL and an INITIAL_ADMIN_PASSWORD of at least 16 characters in the private runtime environment.')
}

const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const lockConnection = await payload.db.pool.connect()
let exitCode = 0

try {
  await lockConnection.query('SELECT pg_advisory_lock($1)', [714020260])
  const existing = await payload.count({ collection: 'users', overrideAccess: true })
  if (existing.totalDocs > 0) throw new Error('An administrator already exists; bootstrap is only allowed on an empty user collection.')

  await payload.create({
    collection: 'users',
    data: { email, password, role: 'admin' },
    overrideAccess: true,
  })
  console.info('Initial administrator created.')
} catch (error) {
  exitCode = 1
  console.error(error instanceof Error ? error.message : 'Initial administrator creation failed.')
} finally {
  await lockConnection.query('SELECT pg_advisory_unlock($1)', [714020260])
  lockConnection.release()
  await payload.destroy()
  process.exit(exitCode)
}
