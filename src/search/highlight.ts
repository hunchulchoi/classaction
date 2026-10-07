export interface HighlightSegment { text: string; match: boolean }

const terms = (query: string) => [...new Set(query.trim().slice(0, 100).split(/\s+/).filter(Boolean))].sort((a, b) => b.length - a.length)
const pattern = (query: string) => terms(query).map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')

/** Return plain text segments; callers render them as React text, never HTML. */
export function splitHighlights(text: string, query: string): HighlightSegment[] {
  const source = pattern(query)
  if (!source) return [{ text, match: false }]
  const matches = text.matchAll(new RegExp(source, 'giu'))
  const segments: HighlightSegment[] = []
  let cursor = 0
  for (const match of matches) {
    const index = match.index
    if (index > cursor) segments.push({ text: text.slice(cursor, index), match: false })
    segments.push({ text: match[0], match: true })
    cursor = index + match[0].length
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false })
  return segments
}

export function searchSnippet(body: string, query: string, length = 120): string {
  const text = body.replace(/\s+/g, ' ').trim()
  const source = pattern(query)
  const match = source ? new RegExp(source, 'iu').exec(text) : null
  const start = Math.max(0, (match?.index ?? 0) - 35)
  const excerpt = text.slice(start, start + length)
  return `${start > 0 ? '…' : ''}${excerpt}${start + length < text.length ? '…' : ''}`
}
