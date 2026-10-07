import { randomUUID } from 'node:crypto'
import { ValidationError, type CollectionBeforeChangeHook, type CollectionBeforeValidateHook } from 'payload'

function generatedSlug(title: string): string {
  const prefix = title.normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '') || 'case'
  return `${prefix}-${randomUUID()}`
}

/**
 * 공개 주소 미입력 시 제목으로 생성하고, 수동 주소는 정규화와 중복 사전 검사.
 * 제목 수정이나 빈 주소 입력은 기존 공개 링크를 유지한다.
 * DB 유니크 제약 위반이 500으로 떨어지기 전에 관리자 친화적 한국어 오류를 돌린다.
 */
export const ensureUniqueSlug: CollectionBeforeValidateHook = async ({ data, originalDoc, req, collection }) => {
  if (!data || (data.slug != null && typeof data.slug !== 'string')) return data
  const input = typeof data.slug === 'string' ? data.slug.trim() : ''
  const title = typeof data.title === 'string' ? data.title.trim() : ''
  if (!input) {
    if (typeof originalDoc?.slug === 'string' && originalDoc.slug.trim()) {
      if ('slug' in data) data.slug = originalDoc.slug
      return data
    }
    if (!title) return data
  }

  const generated = !input
  const collectionSlug = collection?.slug === 'notices' ? 'notices' : 'lawsuits'
  if (!generated) data.slug = input.toLowerCase()
  for (let attempt = 0; attempt < (generated ? 3 : 1); attempt++) {
    if (generated) data.slug = generatedSlug(title)
    const current = await req.payload.find({
      collection: collectionSlug,
      where: {
        and: [{ slug: { equals: data.slug } }, ...(originalDoc?.id != null ? [{ id: { not_equals: originalDoc.id } }] : [])],
      },
      limit: 1,
      overrideAccess: true,
    })
    if (!current.docs.length) return data
  }
  throw new ValidationError({ errors: [{ message: '이미 사용 중인 공개 주소입니다.', path: 'slug' }], req }, req?.t)
}

/** 첫 발행 시각을 스탬프해 공개 정렬 기준으로 사용한다. */
export const stampPublishedAt: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data?.publicationStatus === 'published' && !originalDoc?.publishedAt && !data.publishedAt) {
    data.publishedAt = new Date().toISOString()
  }
  return data
}
