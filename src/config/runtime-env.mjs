const MIN_PAYLOAD_SECRET_LENGTH = 32

/**
 * @param {NodeJS.ProcessEnv} env
 * @returns {{ databaseUrl: string, payloadSecret: string, publicServerUrl: string }}
 */
export function readRuntimeConfig(env = process.env) {
  const databaseUrlValue = env.DATABASE_URL?.trim()
  const payloadSecretValue = env.PAYLOAD_SECRET?.trim()
  const missing = [
    !databaseUrlValue && 'DATABASE_URL',
    !payloadSecretValue && 'PAYLOAD_SECRET',
  ].filter(Boolean)

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`)
  }

  let databaseUrl
  try {
    databaseUrl = new URL(databaseUrlValue)
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL')
  }

  if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol)) {
    throw new Error('DATABASE_URL must use the postgres:// or postgresql:// protocol')
  }

  if (payloadSecretValue.length < MIN_PAYLOAD_SECRET_LENGTH) {
    throw new Error(`PAYLOAD_SECRET must contain at least ${MIN_PAYLOAD_SECRET_LENGTH} characters`)
  }

  const publicServerUrlValue = env.NEXT_PUBLIC_SERVER_URL?.trim() || 'http://localhost:3000'
  try {
    new URL(publicServerUrlValue)
  } catch {
    throw new Error('NEXT_PUBLIC_SERVER_URL must be a valid absolute URL')
  }

  return {
    databaseUrl: databaseUrlValue,
    payloadSecret: payloadSecretValue,
    publicServerUrl: publicServerUrlValue,
  }
}
