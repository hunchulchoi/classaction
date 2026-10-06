import nextEnv from '@next/env'
import { getPayload } from 'payload'

nextEnv.loadEnvConfig(process.cwd())

const email = process.env.RESET_USER_EMAIL?.trim()
const password = process.env.RESET_USER_PASSWORD

if (!email || !password || password.length < 16) {
  throw new Error('Set RESET_USER_EMAIL and a RESET_USER_PASSWORD of at least 16 characters in the private runtime environment.')
}

const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
let exitCode = 0

try {
  const result = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  const user = result.docs[0]
  if (!user) throw new Error('No matching account was found.')

  await payload.update({
    collection: 'users',
    id: user.id,
    data: {
      password,
    },
    overrideAccess: true,
  })
  await payload.db.pool.query('DELETE FROM users_sessions WHERE _parent_id = $1', [user.id])
  await payload.db.pool.query(
    `UPDATE users
     SET login_attempts = 0,
         lock_until = NULL,
         reset_password_token = NULL,
         reset_password_expiration = NULL,
         reset_password_requested_at = NULL
     WHERE id = $1`,
    [user.id],
  )
  await payload.create({
    collection: 'audit-logs',
    data: {
      resource: 'users',
      resourceId: String(user.id),
      action: 'update',
      occurredAt: new Date().toISOString(),
      reason: 'Operator password reset',
      beforeData: { role: user.role },
      afterData: { role: user.role },
    },
    overrideAccess: true,
  })
  console.info('Password reset complete; existing sessions revoked.')
} catch (error) {
  exitCode = 1
  console.error(error instanceof Error ? error.message : 'Password reset failed.')
} finally {
  await payload.destroy()
  process.exit(exitCode)
}
