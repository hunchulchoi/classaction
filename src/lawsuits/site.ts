/** 공개 사이트 기준 URL. 운영에서는 localhost를 canonical URL로 출력하지 않는다. */
export function siteUrl(
  env: NodeJS.ProcessEnv = process.env,
  requestHeaders?: Headers,
): string {
  const configured = env.NEXT_PUBLIC_SERVER_URL?.trim()
  if (configured) return configured.replace(/\/$/, '')

  const host = requestHeaders?.get('x-forwarded-host') ?? requestHeaders?.get('host') ?? env.VERCEL_PROJECT_PRODUCTION_URL ?? env.VERCEL_URL
  if (host) {
    const protocol = requestHeaders?.get('x-forwarded-proto') ?? (env.NODE_ENV === 'production' || env.VERCEL_URL ? 'https' : 'http')
    return `${protocol}://${host}`.replace(/\/$/, '')
  }
  if (env.NODE_ENV === 'production') throw new Error('NEXT_PUBLIC_SERVER_URL is required to build canonical URLs in production')
  return 'http://localhost:3000'
}
