const LABELS: Record<string, string> = { draft: '초안', published: '발행', private: '비공개' }

export function publicationStatusLabel(value: unknown): string {
  return typeof value === 'string' ? LABELS[value] ?? '초안' : '초안'
}
