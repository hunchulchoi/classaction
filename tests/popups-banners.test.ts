import assert from 'node:assert/strict'
import test from 'node:test'
import { activePopupWhere, kstHideUntil } from '../src/popups/queries'
import { activeBannerWhere } from '../src/banners/queries'
import { Popups } from '../src/collections/Popups'

test('popups carry the CTA button, activation and priority fields', () => {
  const names = Popups.fields.map((f) => ('name' in f ? f.name : undefined))
  for (const field of ['buttonLabel', 'buttonUrl', 'isActive', 'sortOrder']) {
    assert.ok(names.includes(field), `missing popup field ${field}`)
  }
})

test('activePopupWhere scopes to published, activated, in-window, undeleted', () => {
  const now = new Date('2026-10-06T12:00:00Z')
  const json = JSON.stringify(activePopupWhere(now))
  assert.match(json, /publicationStatus/)
  assert.match(json, /deletedAt/)
  assert.match(json, /isActive/)
  assert.match(json, /startAt/)
  assert.match(json, /endAt/)
  assert.match(json, /2026-10-06T12:00:00\.000Z/)
})

test('kstHideUntil returns the next KST midnight for "hide today"', () => {
  // 2026-10-06 20:30 KST = 11:30 UTC → hide until 2026-10-07 00:00 KST = 15:00 UTC
  const until = kstHideUntil(new Date('2026-10-06T11:30:00Z'))
  assert.equal(until, '2026-10-06T15:00:00.000Z')
  // KST 자정 직후(전날 15:00 UTC)는 그날 KST 자정까지
  const after = kstHideUntil(new Date('2026-10-06T15:30:00Z'))
  assert.equal(after, '2026-10-07T15:00:00.000Z')
})

test('activeBannerWhere scopes to active, published, undeleted', () => {
  const json = JSON.stringify(activeBannerWhere())
  assert.match(json, /isActive/)
  assert.match(json, /publicationStatus/)
  assert.match(json, /deletedAt/)
})

test('FloatingBanners renders reference layout matching demo prototype', async () => {
  const React = (await import('react')).default
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { FloatingBanners } = await import('../src/components/public/FloatingBanners')

  const sampleBanners = [
    {
      id: 1,
      title: '쿠팡 개인정보 유출 피해 집단소송 참여자 모집',
      imageUrl: '/images/cases/privacy.webp',
      destinationUrl: 'https://example.com/coupang',
    },
    {
      id: 2,
      title: '삼성물산-제일모직 부당합병 주주 손해배상 청구소송',
      imageUrl: null,
      destinationUrl: null,
    },
  ]
  const html = renderToStaticMarkup(React.createElement(FloatingBanners, { banners: sampleBanners, initiallyCollapsed: false }))

  // Must match reference demo classes & elements
  assert.match(html, /class="[^"]*floating-banner[^"]*"/)
  assert.match(html, /class="[^"]*floating-banner-toggle[^"]*"/)
  assert.match(html, /class="[^"]*floating-banner-panel[^"]*"/)
  assert.match(html, /class="[^"]*floating-banner-item[^"]*"/)
  assert.match(html, /class="[^"]*floating-banner-item-img[^"]*"/)
  assert.match(html, /src="\/images\/cases\/privacy\.webp"/)
  assert.match(html, /class="[^"]*floating-banner-item-img-ph[^"]*"/)
  assert.match(html, /class="[^"]*floating-banner-item-text[^"]*"/)
  assert.match(html, /쿠팡 개인정보 유출 피해 집단소송 참여자 모집/)
  assert.match(html, /삼성물산-제일모직 부당합병 주주 손해배상 청구소송/)
  assert.match(html, /href="https:\/\/example\.com\/coupang"/)
  assert.match(html, /target="_blank"/)
  assert.match(html, /rel="noopener noreferrer"/)
  assert.match(html, />›</) // Default uncollapsed shows '›'
})

test('FloatingBanners returns null when banners array is empty', async () => {
  const React = (await import('react')).default
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { FloatingBanners } = await import('../src/components/public/FloatingBanners')

  const html = renderToStaticMarkup(React.createElement(FloatingBanners, { banners: [] }))
  assert.equal(html, '')
})

test('FloatingBanners starts collapsed on SSR so compact layouts do not cover content before hydration', async () => {
  const React = (await import('react')).default
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { FloatingBanners } = await import('../src/components/public/FloatingBanners')
  const html = renderToStaticMarkup(React.createElement(FloatingBanners, { banners: [{ id: 1, title: '사건' }] }))
  assert.match(html, /class="floating-banner is-collapsed"/)
  assert.match(html, /aria-label="배너 열기" aria-expanded="false"/)
  assert.doesNotMatch(html, /floating-banner-panel/)
})

test('resolveBannerImageUrl falls back to matched banner images if no uploaded media', async () => {
  const { resolveBannerImageUrl } = await import('../src/banners/images')
  assert.equal(
    resolveBannerImageUrl({ title: '쿠팡 개인정보 유출 피해' }),
    '/images/banners/banner-coupang.webp'
  )
  assert.equal(
    resolveBannerImageUrl({ title: '삼성물산 주주 소송' }),
    '/images/banners/banner-samsung.webp'
  )
  assert.equal(
    resolveBannerImageUrl({ title: '공식 네이버 카페' }),
    '/images/banners/banner-cafe.webp'
  )
  assert.equal(
    resolveBannerImageUrl({ image: { url: '/custom-media.webp' }, title: '쿠팡' }),
    '/custom-media.webp'
  )
  assert.equal(
    resolveBannerImageUrl({ title: '기타 미등록 배너' }),
    undefined
  )
})
