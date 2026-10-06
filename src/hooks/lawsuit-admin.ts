import { ValidationError, type CollectionBeforeChangeHook, type CollectionBeforeValidateHook } from 'payload'

/**
 * slug 정규화와 중복 사전 검사.
 * DB 유니크 제약 위반이 500으로 떨어지기 전에 관리자 친화적 한국어 오류를 돌린다.
 */
export const ensureUniqueSlug: CollectionBeforeValidateHook = async ({ data, originalDoc, req }) => {
  if (!data || typeof data.slug !== 'string' || !data.slug.trim()) return data
  data.slug = data.slug.trim().toLowerCase()
  const current = req.payload.find({
    collection: 'lawsuits',
    where: {
      and: [{ slug: { equals: data.slug } }, ...(originalDoc?.id != null ? [{ id: { not_equals: originalDoc.id } }] : [])],
    },
    limit: 1,
    overrideAccess: true,
  })
  if ((await current).docs.length) {
    throw new ValidationError({ errors: [{ message: '이미 사용 중인 공개 주소입니다.', path: 'slug' }], req }, req?.t)
  }
  return data
}

/** 첫 발행 시각을 스탬프해 공개 정렬 기준으로 사용한다. */
export const stampPublishedAt: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data?.publicationStatus === 'published' && !originalDoc?.publishedAt && !data.publishedAt) {
    data.publishedAt = new Date().toISOString()
  }
  return data
}
