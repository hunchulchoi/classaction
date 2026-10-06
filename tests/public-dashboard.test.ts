import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  STEP_LABELS,
  PAGE_SIZE,
  parseLawsuitFilters,
  filterLawsuits,
  formatPeriod,
  stageIndex,
  publicLawsuitBySlugWhere,
} from '../src/lawsuits/public'
import { comparePublicLawsuits } from '../src/recruitment/status'

test('dashboard constants cover the agreed category/status/step labels', () => {
  assert.equal(CATEGORY_LABELS.securities, '증권관련집단소송')
  assert.equal(CATEGORY_LABELS.privacy, '개인정보')
  assert.equal(STATUS_LABELS.recruiting, '모집중')
  assert.equal(STATUS_LABELS.concluded, '종결')
  assert.deepEqual(STEP_LABELS, ['원고 모집', '모집 마감', '소송 진행', '판결'])
  assert.ok(PAGE_SIZE >= 6)
})

test('parseLawsuitFilters accepts known params and clamps page', () => {
  assert.deepEqual(parseLawsuitFilters({}), { category: undefined, status: undefined, page: 1 })
  assert.deepEqual(parseLawsuitFilters({ category: 'privacy', status: 'recruiting', page: '2' }), {
    category: 'privacy',
    status: 'recruiting',
    page: 2,
  })
  assert.deepEqual(parseLawsuitFilters({ category: 'bogus', status: 'x', page: '0' }), { category: undefined, status: undefined, page: 1 })
  assert.equal(parseLawsuitFilters({ page: 'abc' }).page, 1)
})

test('filterLawsuits applies category and effective status together', () => {
  const docs = [
    { id: 1, category: 'privacy', recruitmentStatus: 'recruiting', title: 'a' },
    { id: 2, category: 'securities', recruitmentStatus: 'recruiting', title: 'b' },
    { id: 3, category: 'privacy', recruitmentStatus: 'concluded', title: 'c' },
  ]
  assert.deepEqual(filterLawsuits(docs, { category: 'privacy' }).map((d) => d.id), [1, 3])
  assert.deepEqual(filterLawsuits(docs, { status: 'concluded' }).map((d) => d.id), [3])
  assert.deepEqual(filterLawsuits(docs, { category: 'privacy', status: 'recruiting' }).map((d) => d.id), [1])
  assert.deepEqual(filterLawsuits(docs, {}).map((d) => d.id), [1, 2, 3])
})

test('formatPeriod renders the recruitment window and single-sided cases', () => {
  assert.equal(formatPeriod({ recruitmentStart: '2026-10-01', recruitmentDeadline: '2026-10-20' }), '2026.10.1 – 2026.10.20')
  assert.equal(formatPeriod({ recruitmentDeadline: '2026-10-20' }), '2026.10.20 까지')
  assert.equal(formatPeriod({}), '')
})

test('stageIndex clamps to the four public steps', () => {
  assert.equal(stageIndex(1), 1)
  assert.equal(stageIndex(4), 4)
  assert.equal(stageIndex(9), 4)
  assert.equal(stageIndex(undefined), 1)
})

test('publicLawsuitBySlugWhere scopes detail lookup to published, undeleted docs', () => {
  const where = publicLawsuitBySlugWhere('demo-coupang') as { and: Record<string, unknown>[] }
  const json = JSON.stringify(where)
  assert.match(json, /"slug":{"equals":"demo-coupang"}/)
  assert.match(json, /publicationStatus/)
  assert.match(json, /deletedAt/)
})

test('dashboard ordering reuses the shared comparator', () => {
  const now = new Date('2026-10-06T12:00:00Z')
  const sorted = [
    { id: 1, recruitmentStatus: 'concluded', publishedAt: '2026-10-01T00:00:00Z' },
    { id: 2, recruitmentStatus: 'recruiting', publishedAt: '2026-10-02T00:00:00Z' },
    { id: 3, recruitmentStatus: 'inProgress', publishedAt: '2026-10-05T00:00:00Z' },
  ].sort((a, b) => comparePublicLawsuits(a, b, now))
  assert.deepEqual(sorted.map((d) => d.id), [2, 3, 1], '모집중 → 진행중 → 종결 그룹 순서')
})
