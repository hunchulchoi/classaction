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
