import type { PublicLawsuitDoc } from './public'

/** Uploaded editorial media wins; generated illustrations fill unregistered images. */
export function lawsuitImage(doc: Pick<PublicLawsuitDoc, 'category' | 'featuredImage'>): { url: string; alt: string } {
  const media = typeof doc.featuredImage === 'object' && doc.featuredImage !== null ? doc.featuredImage : undefined
  if (media?.url) return { url: media.url, alt: media.alt ?? '' }
  if (doc.category === 'privacy') return { url: '/images/cases/privacy.webp', alt: '개인정보 보호를 상징하는 자물쇠와 스마트폰 일러스트' }
  if (doc.category === 'derivative') return { url: '/images/cases/shareholders.webp', alt: '기업 책임과 투명성을 상징하는 유리 외벽 건물 일러스트' }
  return { url: '/images/cases/investment.webp', alt: '투자 자료 검토를 상징하는 보고서와 펜 일러스트' }
}
