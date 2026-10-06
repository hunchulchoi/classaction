import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { siteUrl } from '@/lawsuits/site'

/** 공개·미삭제 콘텐츠만 sitemap에 싣는다 (SYS-301). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const payload = await getPayload({ config })
  const [lawsuits, notices] = await Promise.all([
    payload.find({
      collection: 'lawsuits',
      where: { and: [{ publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }] },
      depth: 0,
      limit: 500,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'notices',
      where: { and: [{ publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }] },
      depth: 0,
      limit: 500,
      overrideAccess: true,
    }),
  ])
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/search`, changeFrequency: 'weekly', priority: 0.4 },
    ...lawsuits.docs.map((doc) => ({
      url: `${base}/case/${doc.slug}`,
      lastModified: (doc.updatedAt as string) ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...notices.docs.map((doc) => ({
      url: `${base}/notices/${doc.slug}`,
      lastModified: (doc.updatedAt as string) ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
  ]
}
