import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenAllFields } from 'payload'
import { NOTICE_NEW_BADGE_DAYS, isNewNotice, publicNoticesWhere, toNoticeItem } from '../src/notices/queries'
import { Notices } from '../src/collections/Notices'
import { stampPublishedAt } from '../src/hooks/lawsuit-admin'

const DAY = 24 * 60 * 60 * 1000
const now = new Date('2026-10-08T00:00:00.000Z')

test('N badge window is measured from the server publish instant', () => {
  assert.equal(NOTICE_NEW_BADGE_DAYS, 7)
  assert.equal(isNewNotice({ publishedAt: new Date(now.getTime() - DAY + 1).toISOString() }, now), true)
  assert.equal(isNewNotice({ publishedAt: new Date(now.getTime() - 7 * DAY + 1000).toISOString() }, now), true)
  assert.equal(isNewNotice({ publishedAt: new Date(now.getTime() - 7 * DAY).toISOString() }, now), false, 'exactly 7 days is outside the window')
  assert.equal(isNewNotice({ publishedAt: null }, now), false, 'unpublished notices carry no badge')
  assert.equal(isNewNotice({ publishedAt: 'bogus' }, now), false)
})

test('publicNoticesWhere scopes to the parent case, published, not deleted', () => {
  const where = publicNoticesWhere(42) as { and: Record<string, unknown>[] }
  const json = JSON.stringify(where)
  assert.match(json, /"lawsuit":{"equals":42}/, 'FK 필터 — 같은 사건번호라도 다른 사건 공지가 섞이지 않음')
  assert.match(json, /publicationStatus/)
  assert.match(json, /deletedAt/)
})

test('toNoticeItem keeps display fields and the badge flag', () => {
  const item = toNoticeItem(
    { title: '변론기일 안내', slug: 'hearing-1', publishedAt: new Date(now.getTime() - DAY).toISOString() },
    now,
  )
  assert.deepEqual(item, { title: '변론기일 안내', slug: 'hearing-1', publishedAt: item.publishedAt, isNew: true })
  const old = toNoticeItem({ title: 'old', slug: 'old', publishedAt: '2026-01-01T00:00:00Z' }, now)
  assert.equal(old.isNew, false)
})

test('notices exposes caseNumber and stamps the first publish', () => {
  const caseNumber = flattenAllFields({ fields: Notices.fields }).find((f) => f.name === 'caseNumber')
  assert.ok(caseNumber, '사건번호 말머리 field required')
  const beforeChange = Notices.hooks?.beforeChange ?? []
  assert.ok(beforeChange.includes(stampPublishedAt), 'publishedAt must auto-stamp for the N badge window')
})
