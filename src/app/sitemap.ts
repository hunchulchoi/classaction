import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { siteUrl } from '@/lawsuits/site'

export const dynamic = 'force-dynamic'

/** 공개·미삭제 콘텐츠만 sitemap에 싣는다 (SYS-301). 공지는 부모 사건도 공개여야 한다. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl(process.env, await headers())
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
  const publicLawsuitIds = new Set(lawsuits.docs.map((doc) => doc.id))
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/search`, changeFrequency: 'weekly', priority: 0.4 },
    ...lawsuits.docs.map((doc) => ({
      url: `${base}/case/${doc.slug}`,
      lastModified: (doc.updatedAt as string) ?? undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...notices.docs
      .filter((doc) => publicLawsuitIds.has((doc as { lawsuit?: number }).lawsuit as number))
      .map((doc) => ({
        url: `${base}/notices/${doc.slug}`,
        lastModified: (doc.updatedAt as string) ?? undefined,
        changeFrequency: 'weekly' as const,
        priority: 0.5,
      })),
  ]
}
