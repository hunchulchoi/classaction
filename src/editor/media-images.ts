export interface EditorImageAttrs {
  src: string
  alt: string
  caption?: string
  mediaId?: string | number
}

export interface MediaLibraryItem {
  id: string | number
  url: string
  alt: string
  caption?: string
  filename?: string
  thumbnailURL?: string
}

export interface MediaLibraryPage {
  items: MediaLibraryItem[]
  nextPage?: number
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_IMAGE_BYTES = 10 * 1024 * 1024

export function sanitizeImageSource(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const source = value.trim()
  if (!source || source.length > 2048 || /[\\\p{Cc}]/u.test(source)) return undefined
  if (source.startsWith('/')) return source.startsWith('//') ? undefined : source
  try {
    const url = new URL(source)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return undefined
    return url.toString()
  } catch {
    return undefined
  }
}

export function sanitizeMediaId(value: unknown): string | number | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value
  if (typeof value === 'string' && /^[\w-]{1,128}$/.test(value)) return value
  return undefined
}

export function validateImageFile(file: Pick<File, 'type' | 'size'>): string | undefined {
  if (!IMAGE_TYPES.has(file.type)) return 'JPEG, PNG, WebP 사진만 사용할 수 있습니다.'
  if (file.size > MAX_IMAGE_BYTES) return '사진은 10 MB 이하로 올려 주세요.'
  if (file.size === 0) return '빈 파일은 올릴 수 없습니다.'
  return undefined
}

function mediaItem(value: unknown): MediaLibraryItem | undefined {
  if (!value || typeof value !== 'object') return undefined
  const data = value as Record<string, unknown>
  const id = sanitizeMediaId(data.id)
  const url = sanitizeImageSource(data.url)
  if (!id || !url) return undefined
  const sizes = data.sizes as { thumbnail?: { url?: unknown } } | undefined
  return {
    id, url,
    alt: typeof data.alt === 'string' ? data.alt : '',
    caption: typeof data.caption === 'string' ? data.caption : '',
    filename: typeof data.filename === 'string' ? data.filename : '',
    thumbnailURL: sanitizeImageSource(sizes?.thumbnail?.url) ?? url,
  }
}

export function mediaItemToImage(value: unknown): EditorImageAttrs | undefined {
  const item = mediaItem(value)
  return item ? { src: item.url, alt: item.alt, caption: item.caption, mediaId: item.id } : undefined
}

export async function listMediaImagePage(search: string, page = 1, signal?: AbortSignal, request: typeof fetch = fetch): Promise<MediaLibraryPage> {
  const currentPage = Number.isSafeInteger(page) && page > 0 ? page : 1
  const query = new URLSearchParams({ limit: '24', page: String(currentPage), sort: '-createdAt', depth: '0' })
  if (search.trim()) {
    query.set('where[or][0][alt][contains]', search.trim())
    query.set('where[or][1][filename][contains]', search.trim())
  }
  const response = await request(`/api/media?${query}`, { credentials: 'include', signal })
  if (!response.ok) throw new Error('사진 목록을 불러오지 못했습니다. 다시 시도해 주세요.')
  const body = await response.json() as { docs?: unknown[]; hasNextPage?: boolean; nextPage?: number }
  const items = (Array.isArray(body.docs) ? body.docs : []).map(mediaItem).filter((item): item is MediaLibraryItem => Boolean(item))
  const nextPage = body.hasNextPage
    ? Number.isSafeInteger(body.nextPage) && body.nextPage! > currentPage ? body.nextPage : currentPage + 1
    : undefined
  return { items, nextPage }
}

export async function listMediaImages(search: string, signal?: AbortSignal, request: typeof fetch = fetch): Promise<MediaLibraryItem[]> {
  return (await listMediaImagePage(search, 1, signal, request)).items
}

export async function uploadMediaImage(file: File, alt: string, caption: string, request: typeof fetch = fetch): Promise<MediaLibraryItem> {
  const error = validateImageFile(file)
  if (error) throw new Error(error)
  if (!alt.trim()) throw new Error('사진 설명을 입력해 주세요.')
  const body = new FormData()
  body.append('file', file)
  body.append('_payload', JSON.stringify({ alt: alt.trim(), caption: caption.trim() }))
  const response = await request('/api/media', { method: 'POST', credentials: 'include', body })
  if (!response.ok) {
    throw new Error(response.status === 401 || response.status === 403
      ? '사진 업로드 권한을 확인해 주세요. 로그인 후 다시 시도해 주세요.'
      : '사진을 올리지 못했습니다. 파일을 확인하고 다시 시도해 주세요.')
  }
  const result = await response.json() as { doc?: unknown }
  const item = mediaItem(result.doc)
  if (!item) throw new Error('사진 주소를 확인할 수 없습니다. 다시 시도해 주세요.')
  return item
}
