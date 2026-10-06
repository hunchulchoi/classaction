import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CaseView } from '../src/components/public/CaseView'

const now = new Date('2026-10-06T12:00:00Z')
const base = {
  id: 1,
  title: '데모 사건',
  slug: 'demo',
  category: 'privacy',
  recruitmentStatus: 'recruiting',
  recruitmentDeadline: '2026-12-31T00:00:00Z',
  stage: 1,
  showCTA: true,
  publicationStatus: 'published',
  applicationUrl: 'https://apply.example.com/form-123',
  contentBlocks: { type: 'doc', content: [{ type: 'paragraph' }] },
}

const render = (doc: object) => renderToStaticMarkup(createElement(CaseView, { doc: doc as never, now }))

test('eligible case shows the external application CTA with guidance and a direct link', () => {
  const html = render(base)
  assert.match(html, /cta-apply/)
  assert.match(html, /https:\/\/apply\.example\.com\/form-123/)
  assert.match(html, /외부|모두싸인|서비스/, '외부 서비스 이동 안내 문구가 있어야 함')
  const links = html.match(/href="https:\/\/apply\.example\.com\/form-123"/g) ?? []
  assert.ok(links.length >= 2, '새창 차단 대비 직접 링크를 별도로 제공해야 함')
})

test('closed or missing-URL cases hide the application CTA', () => {
  assert.doesNotMatch(render({ ...base, recruitmentStatus: 'concluded' }), /cta-apply/)
  assert.doesNotMatch(render({ ...base, applicationUrl: undefined }), /cta-apply/)
  assert.doesNotMatch(render({ ...base, showCTA: false }), /cta-apply/)
})

test('preview mode hides the apply button but keeps the template', () => {
  const html = renderToStaticMarkup(createElement(CaseView, { doc: base, now, preview: true }))
  assert.doesNotMatch(html, /cta-apply/)
  assert.match(html, /미리보기/)
  assert.match(html, /데모 사건/)
})
