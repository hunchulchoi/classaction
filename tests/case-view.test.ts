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

test('saved draft and published previews explain saved content without a permanent unsaved warning', () => {
  for (const publicationStatus of ['draft', 'published']) {
    const doc = { ...base, publicationStatus }
    const html = renderToStaticMarkup(createElement(CaseView, {
      doc, now, preview: true,
    }))
    assert.match(html, /미리보기 — 저장된 내용을 표시합니다/)
    assert.match(html, /자동저장 후 새로고침하면 변경 내용을 확인할 수 있습니다/)
    assert.doesNotMatch(html, /저장되지 않은 변경|저장 안 된 변경/)
  }
  assert.doesNotMatch(render(base), /preview-banner/)
})

test('detail follows the reference hero order and keeps the three hash sections in one panel', () => {
  const html = render({ ...base, featuredImage: { url: '/media/case.jpg', alt: '사건 이미지' } })
  const badge = html.indexOf('card-badges')
  const image = html.indexOf('class="card-image"')
  const title = html.indexOf('id="case-title"')
  const period = html.indexOf('접수기간')
  const stepper = html.indexOf('card-stepper')
  assert.ok(badge >= 0 && badge < image && image < title && title < period && period < stepper,
    '참조처럼 배지, 이미지, 제목, 접수기간, 진행단계 순서로 표시해야 함')
  assert.match(html, /class="case-detail"/)
  assert.match(html, /href="#info">소송 안내<\/a>/)
  assert.match(html, /href="#notices">공지사항<\/a>/)
  assert.match(html, /href="#faq">자주하는 질문<\/a>/)
  assert.match(html, /class="case-panel">\s*<section id="info"/)
  assert.match(html, /id="info"[\s\S]*id="notices"[\s\S]*id="faq"[\s\S]*<\/section><\/div><\/div>$/)
})

test('preview notice links stay disabled inside the shared detail panel', () => {
  const html = renderToStaticMarkup(createElement(CaseView, {
    doc: base,
    now,
    preview: true,
    noticeItems: [{ slug: 'notice-demo', title: '공지 예시', isNew: true, publishedAt: '2026-10-06T00:00:00Z' }],
  }))
  assert.match(html, /href="#"><span class="pb-badge pb-badge--new">N<\/span>공지 예시<\/a>/)
  assert.doesNotMatch(html, /href="\/notices\/notice-demo"/)
})
