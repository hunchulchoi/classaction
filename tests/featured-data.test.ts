import assert from 'node:assert/strict'
import test from 'node:test'
import { toFeaturedLawsuit } from '../src/lawsuits/featured'

test('featured client payload contains only public display fields, including sanitized media', () => {
  const doc = {
    id: 1, title: '공개 사건', slug: 'public', category: 'privacy', summary: '공개 요약',
    auditReason: 'PRIVATE_SENTINEL', assignee: { email: 'PRIVATE_EMAIL', role: 'admin' },
    contentBlocks: { private: 'PRIVATE_BODY' },
    featuredImage: { url: '/media/public.webp', alt: '공개 이미지', updatedBy: 'PRIVATE_AUTHOR' },
  }
  assert.deepEqual(toFeaturedLawsuit(doc), {
    id: 1, title: '공개 사건', slug: 'public', summary: '공개 요약', categoryLabel: '개인정보',
    featuredImage: { url: '/media/public.webp', alt: '공개 이미지' },
  })
  assert.doesNotMatch(JSON.stringify(toFeaturedLawsuit(doc)), /PRIVATE_/)
})
