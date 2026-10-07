import { getPayload } from 'payload'
import config from '@/payload.config'
import { activePopupWhere } from '@/popups/queries'
import { activeBannerWhere } from '@/banners/queries'
import { resolveBannerImageUrl } from '@/banners/images'
import { PopupLayer, type PopupDoc } from './PopupLayer'
import { FloatingBanners, type BannerDoc } from './FloatingBanners'

const mediaUrl = (value: unknown): string | undefined =>
  typeof value === 'object' && value !== null && typeof (value as { url?: unknown }).url === 'string'
    ? (value as { url: string }).url
    : undefined

/** 팝업·플로팅 배너 공통 조회 계층 — 모든 공개 페이지 레이아웃에 얹는다. */
export async function Overlays() {
  const payload = await getPayload({ config })
  const now = new Date()

  const [popupDocs, settings] = await Promise.all([
    payload.find({
      collection: 'popups',
      where: activePopupWhere(now),
      sort: 'sortOrder',
      depth: 1,
      limit: 10,
      overrideAccess: true,
    }),
    payload.findGlobal({ slug: 'site-settings', overrideAccess: true }).catch(() => undefined),
  ])
  const limit = typeof (settings as { bannerDisplayLimit?: number } | undefined)?.bannerDisplayLimit === 'number'
    ? (settings as { bannerDisplayLimit: number }).bannerDisplayLimit
    : 3

  const bannerDocs =
    limit > 0
      ? await payload.find({
          collection: 'banners',
          where: activeBannerWhere(),
          sort: 'sortOrder',
          depth: 1,
          limit,
          overrideAccess: true,
        })
      : { docs: [] }

  const popups: PopupDoc[] = popupDocs.docs.map((p) => ({
    id: p.id,
    title: p.title as string,
    body: (p as { body?: string }).body,
    imageUrl: mediaUrl((p as { image?: unknown }).image),
    buttonLabel: (p as { buttonLabel?: string }).buttonLabel,
    buttonUrl: (p as { buttonUrl?: string }).buttonUrl,
  }))
  const banners: BannerDoc[] = bannerDocs.docs.map((b, idx) => ({
    id: b.id,
    title: b.title as string,
    body: (b as { body?: string }).body,
    imageUrl: resolveBannerImageUrl(b, idx),
    destinationUrl: (b as { destinationUrl?: string }).destinationUrl,
  }))

  return (
    <>
      <PopupLayer popups={popups} />
      <FloatingBanners banners={banners} />
    </>
  )
}
