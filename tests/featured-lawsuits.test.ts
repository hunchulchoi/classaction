import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FeaturedLawsuits } from '../src/components/public/FeaturedLawsuits'
import { SiteHeaderView } from '../src/components/public/SiteHeaderView'
import type { PublicLawsuitDoc } from '../src/lawsuits/public'
import { lawsuitImage } from '../src/lawsuits/images'

const renderFeatured = (lawsuits: PublicLawsuitDoc[]) => renderToStaticMarkup(createElement(FeaturedLawsuits, { lawsuits }))

test('featured banner hides when no recruiting cases and shows real detail and notice links', () => {
  assert.equal(renderFeatured([]), '')
  const html = renderFeatured([{ id: 1, title: '개인정보 사건', slug: 'privacy', category: 'privacy' }])
  assert.match(html, /featured-hero/)
  assert.match(html, /href="\/case\/privacy"/)
  assert.match(html, /href="\/case\/privacy#notices"/)
  assert.doesNotMatch(html, /featured-pager-dot/)
  const multiple = renderFeatured([{ id: 1, slug: 'a', title: '첫 사건' }, { id: 2, slug: 'b', title: '두 번째 사건' }])
  assert.match(multiple, /aria-label="두 번째 사건 보기"/)
  assert.match(multiple, /aria-pressed="true"/)
})

test('three-row header uses configured contact details and working navigation', () => {
  const html = renderToStaticMarkup(createElement(SiteHeaderView, {
    active: 'notices', address: '설정된 주소', contactPhone: '02-123-4567', legalName: '법무법인 지향',
  }))
  assert.ok(html.indexOf('top-bar') < html.indexOf('brand-row'))
  assert.ok(html.indexOf('brand-row') < html.indexOf('menu-row'))
  assert.match(html, /설정된 주소 · T. 02-123-4567/)
  assert.match(html, /aria-current="page" href="\/notices"/)
  assert.match(html, /href="\/admin\/login"/)
  assert.match(html, /src="\/images\/brand\/jihyanglaw-logo.png"/)
  assert.match(html, /alt="법무법인 지향"/)
  assert.doesNotMatch(html, /brand-mark/)
})

test('generated category images cover every category and registered media takes priority', () => {
  assert.match(lawsuitImage({ category: 'privacy' }).url, /privacy\.webp$/)
  assert.match(lawsuitImage({ category: 'derivative' }).url, /shareholders\.webp$/)
  for (const category of ['securities', 'consumer', 'etc', undefined]) {
    assert.match(lawsuitImage({ category }).url, /investment\.webp$/)
  }
  assert.deepEqual(lawsuitImage({ category: 'privacy', featuredImage: { url: '/media/upload.webp', alt: '등록 이미지' } }), {
    url: '/media/upload.webp', alt: '등록 이미지',
  })
  assert.match(lawsuitImage({ featuredImage: 123 }).url, /investment\.webp$/)
})
