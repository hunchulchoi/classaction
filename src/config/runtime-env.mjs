const MIN_PAYLOAD_SECRET_LENGTH = 32
const LOCAL_MINIO_DEFAULTS = {
  MINIO_ENDPOINT: 'http://127.0.0.1:9000',
  MINIO_PUBLIC_URL: 'http://127.0.0.1:9000',
  MINIO_BUCKET: 'classaction-media',
  MINIO_ACCESS_KEY: 'classaction-local',
  MINIO_SECRET_KEY: 'classaction-local-secret',
}

/** @param {NodeJS.ProcessEnv} [env] @returns {{ endpoint: string, publicURL: string, bucket: string, accessKey: string, secretKey: string, forcePathStyle: true }} */
export function readMinioConfig(env = process.env) {
  const configured = ['MINIO_ENDPOINT', 'MINIO_PUBLIC_URL', 'MINIO_BUCKET', 'MINIO_ACCESS_KEY', 'MINIO_SECRET_KEY']
  const hasAnySetting = configured.some((name) => env[name]?.trim())
  const values = hasAnySetting || env.NODE_ENV === 'production'
    ? Object.fromEntries(configured.map((name) => [name, env[name]?.trim()]))
    : LOCAL_MINIO_DEFAULTS
  const missing = configured.filter((name) => !values[name])

  if (missing.length > 0) {
    throw new Error(`Missing required MinIO environment variable(s): ${missing.join(', ')}`)
  }

  let endpoint
  let publicURL
  try {
    endpoint = new URL(values.MINIO_ENDPOINT)
    publicURL = new URL(values.MINIO_PUBLIC_URL)
  } catch {
    throw new Error('MINIO_ENDPOINT and MINIO_PUBLIC_URL must be valid absolute URLs')
  }

  if (!['http:', 'https:'].includes(endpoint.protocol) || !['http:', 'https:'].includes(publicURL.protocol)) {
    throw new Error('MINIO_ENDPOINT and MINIO_PUBLIC_URL must use HTTP or HTTPS')
  }

  if (endpoint.username || endpoint.password) {
    throw new Error('MINIO_ENDPOINT must not embed a username or password')
  }
  if (publicURL.username || publicURL.password) {
    throw new Error('MINIO_PUBLIC_URL must not embed a username or password')
  }

  return {
    endpoint: endpoint.toString().replace(/\/$/, ''),
    publicURL: publicURL.toString().replace(/\/$/, ''),
    bucket: values.MINIO_BUCKET,
    accessKey: values.MINIO_ACCESS_KEY,
    secretKey: values.MINIO_SECRET_KEY,
    forcePathStyle: true,
  }
}

/** @param {{ publicURL: string, bucket: string }} storage @param {{ filename: string, prefix?: string }} file */
export function buildMinioPublicFileURL(storage, file) {
  const key = [...(file.prefix ? [file.prefix] : []), file.filename].map(encodeURIComponent).join('/')
  return `${storage.publicURL}/${encodeURIComponent(storage.bucket)}/${key}`
}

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
