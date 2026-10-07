const fallbackBannerImages: string[] = [
  '/images/banners/banner-coupang.webp',
  '/images/banners/banner-samsung.webp',
  '/images/banners/banner-cafe.webp',
]

export function extractMediaUrl(value: unknown): string | undefined {
  if (typeof value === 'object' && value !== null && typeof (value as { url?: unknown }).url === 'string') {
    return (value as { url: string }).url
  }
  return undefined
}

/** 배너 이미지 URL 결정: CMS 첨부 미디어 우선, 없으면 콘텐츠 주제별 지정 배너 이미지 매핑, 미매칭 시 undefined */
export function resolveBannerImageUrl(
  banner: { image?: unknown; title?: string },
  _index = 0,
): string | undefined {
  const custom = extractMediaUrl(banner.image)
  if (custom) return custom

  const title = banner.title || ''
  if (title.includes('쿠팡') || title.includes('개인정보')) {
    return '/images/banners/banner-coupang.webp'
  }
  if (title.includes('삼성') || title.includes('주주') || title.includes('합병')) {
    return '/images/banners/banner-samsung.webp'
  }
  if (title.includes('카페') || title.includes('상담') || title.includes('소송')) {
    return '/images/banners/banner-cafe.webp'
  }
  return undefined
}

