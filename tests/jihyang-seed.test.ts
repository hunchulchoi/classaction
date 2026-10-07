import assert from 'node:assert/strict'
import test from 'node:test'
import {
  jihyangSiteSettingsData,
  jihyangLawsuitsData,
  jihyangNoticesData,
  jihyangFaqsData,
  jihyangBannersData,
  jihyangPopupsData,
  seedJihyangData,
} from '../src/seed/jihyang-data'
import { sanitizeContentDoc } from '../src/editor/content-schema'

test('jihyangSiteSettingsData has correct official information for Jihyang Law', () => {
  const settings = jihyangSiteSettingsData
  assert.equal(settings.legalName, '법무법인 지향')
  assert.equal(settings.representative, '남상철')
  assert.equal(settings.contactPhone, '02-3476-6002')
  assert.equal(settings.contactEmail, 'sosong@jihyanglaw.com')
  assert.match(settings.address, /남부순환로 2583/)
  assert.equal(settings.siteTitle, '법무법인 지향 집단소송센터')
  assert.equal(settings.mainCtaEnabled, true)
  assert.ok(settings.mainCtaUrl && settings.mainCtaUrl.startsWith('https://'))
})

test('jihyangLawsuitsData contains valid actual lawsuits from jihyanglaw.com & jihyangsosong.com', () => {
  const lawsuits = jihyangLawsuitsData
  assert.ok(lawsuits.length >= 6, 'Should include at least 6 actual lawsuits')

  const allowedCategories = new Set(['securities', 'derivative', 'consumer', 'privacy', 'etc'])
  const allowedStatuses = new Set(['recruiting', 'recruitmentClosed', 'inProgress', 'concluded'])

  for (const lawsuit of lawsuits) {
    assert.match(lawsuit.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `Slug ${lawsuit.slug} must be kebab-case`)
    assert.ok(allowedCategories.has(lawsuit.category), `Category ${lawsuit.category} must be allowed`)
    assert.ok(allowedStatuses.has(lawsuit.recruitmentStatus), `Status ${lawsuit.recruitmentStatus} must be allowed`)
    assert.ok(lawsuit.stage >= 1 && lawsuit.stage <= 4, `Stage ${lawsuit.stage} must be between 1 and 4`)
    assert.equal(lawsuit.publicationStatus, 'published')
    
    // ContentDoc must be valid TipTap format
    const cleanDoc = sanitizeContentDoc(lawsuit.contentBlocks)
    assert.equal(cleanDoc.type, 'doc')
    assert.ok(cleanDoc.content.length > 0)
  }

  // Coupang lawsuit check
  const coupang = lawsuits.find(l => l.slug === 'coupang-privacy')
  assert.ok(coupang, 'Coupang lawsuit must exist')
  assert.equal(coupang.recruitmentStatus, 'recruiting')
  assert.equal(coupang.showCTA, true)
  assert.ok(coupang.applicationUrl?.startsWith('https://'))

  // Samsung merger lawsuit check
  const samsung3rd = lawsuits.find(l => l.slug === 'samsung-merger-3rd')
  assert.ok(samsung3rd, 'Samsung 3rd merger lawsuit must exist')
  assert.equal(samsung3rd.recruitmentStatus, 'inProgress')
})

test('jihyangNoticesData connects notices to lawsuits with valid content', () => {
  const notices = jihyangNoticesData
  assert.ok(notices.length >= 4, 'Should include at least 4 actual notices')

  const lawsuitSlugs = new Set(jihyangLawsuitsData.map(l => l.slug))
  for (const notice of notices) {
    assert.match(notice.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.ok(lawsuitSlugs.has(notice.lawsuitSlug), `Notice lawsuitSlug ${notice.lawsuitSlug} must point to a known lawsuit`)
    assert.equal(notice.publicationStatus, 'published')
    const cleanDoc = sanitizeContentDoc(notice.contentBlocks)
    assert.equal(cleanDoc.type, 'doc')
    assert.ok(cleanDoc.content.length > 0)
  }
})

test('jihyangFaqsData contains questions and answers mapped to lawsuits', () => {
  const faqs = jihyangFaqsData
  assert.ok(faqs.length >= 4, 'Should include at least 4 actual FAQs')

  const lawsuitSlugs = new Set(jihyangLawsuitsData.map(l => l.slug))
  for (const faq of faqs) {
    assert.ok(faq.question.length > 0)
    assert.ok(lawsuitSlugs.has(faq.lawsuitSlug), `FAQ lawsuitSlug ${faq.lawsuitSlug} must point to a known lawsuit`)
    assert.equal(faq.publicationStatus, 'published')
    const cleanDoc = sanitizeContentDoc(faq.answer)
    assert.equal(cleanDoc.type, 'doc')
    assert.ok(cleanDoc.content.length > 0)
  }
})

test('jihyangBannersData and jihyangPopupsData are configured properly', () => {
  const banners = jihyangBannersData
  assert.ok(banners.length >= 2, 'Should include at least 2 banners')
  for (const banner of banners) {
    assert.ok(['top', 'hero', 'bottom'].includes(banner.position))
    assert.equal(banner.isActive, true)
    assert.equal(banner.publicationStatus, 'published')
  }

  const popups = jihyangPopupsData
  assert.ok(popups.length >= 1, 'Should include at least 1 popup')
  for (const popup of popups) {
    assert.ok(new Date(popup.endAt) > new Date(popup.startAt))
    assert.equal(popup.isActive, true)
    assert.equal(popup.publicationStatus, 'published')
  }
})
