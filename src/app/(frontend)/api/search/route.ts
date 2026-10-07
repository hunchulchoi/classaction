import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { parseSearchParams, parseSuggestionParams } from '@/search/query'
import { runSearch } from '@/search/run'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const raw: Record<string, string> = {}
  url.searchParams.forEach((value, key) => {
    raw[key] = value
  })
  const suggest = raw.mode === 'suggest'
  const params = suggest ? parseSuggestionParams(raw) : parseSearchParams(raw)
  if (suggest && params.q.length < 2) return NextResponse.json({ items: [], page: 1, hasNext: false })
  try {
    const payload = await getPayload({ config })
    const result = await runSearch(payload, params, suggest ? 'suggest' : 'search')
    if (!result) {
      return NextResponse.json({ error: '검색 서비스를 일시적으로 사용할 수 없습니다.' }, { status: 503 })
    }
    return NextResponse.json({ items: result.items, page: params.page, hasNext: result.hasNext }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: '검색 서비스를 일시적으로 사용할 수 없습니다.' }, { status: 503 })
  }
}
