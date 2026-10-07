import { CATEGORY_LABELS, type PublicLawsuitDoc } from './public'
import { lawsuitImage } from './images'

/** Explicit public DTO: never serialize the full privileged CMS response to a client. */
export function toFeaturedLawsuit(doc: PublicLawsuitDoc) {
  return {
    id: doc.id,
    title: doc.title,
    slug: doc.slug,
    summary: doc.summary,
    categoryLabel: CATEGORY_LABELS[doc.category ?? ''] ?? '기타',
    featuredImage: lawsuitImage(doc),
  }
}
