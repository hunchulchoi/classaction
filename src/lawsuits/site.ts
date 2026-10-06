/** 공개 사이트 기준 URL — 도메인 확정 전까지 NEXT_PUBLIC_SERVER_URL 사용. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3000').replace(/\/$/, '')
}
