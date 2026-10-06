import assert from 'node:assert/strict'
import test from 'node:test'
import {
  comparePublicLawsuits,
  effectiveRecruitmentStatus,
  expiredRecruitmentWhere,
  isCtaCandidate,
  kstDateToExclusiveDeadline,
} from '../src/recruitment/status'
import { applyEffectiveRecruitmentStatus } from '../src/hooks/apply-effective-recruitment'
import { closeExpiredRecruitmentTask } from '../src/jobs/close-expired-recruitment'
import { Lawsuits } from '../src/collections/Lawsuits'

const T = (iso: string) => new Date(iso)
const boundary = T('2026-10-06T15:00:00.000Z') // 2026-10-07 00:00 Asia/Seoul

test('kstDateToExclusiveDeadline maps a KST date to next-day 00:00 KST', () => {
  assert.equal(kstDateToExclusiveDeadline('2026-10-06')?.toISOString(), '2026-10-06T15:00:00.000Z')
  assert.equal(kstDateToExclusiveDeadline('2026-12-31')?.toISOString(), '2026-12-31T15:00:00.000Z', 'month boundary rolls to Jan 1')
  assert.equal(kstDateToExclusiveDeadline('2027-02-28')?.toISOString(), '2027-02-28T15:00:00.000Z')
  assert.equal(kstDateToExclusiveDeadline('bogus'), undefined)
  assert.equal(kstDateToExclusiveDeadline('2026-13-01'), undefined)
})

test('recruitment closes exactly at the deadline instant', () => {
  const law = { recruitmentStatus: 'recruiting', recruitmentDeadline: boundary.toISOString() }
  assert.equal(effectiveRecruitmentStatus(law, T('2026-10-06T14:59:59.999Z')), 'recruiting')
  assert.equal(effectiveRecruitmentStatus(law, boundary), 'recruitmentClosed')
  assert.equal(effectiveRecruitmentStatus(law, T('2026-10-07T00:00:00.000Z')), 'recruitmentClosed')
})

test('date-only and offsetless deadlines are interpreted in Asia/Seoul', () => {
  const dateOnly = { recruitmentStatus: 'recruiting', recruitmentDeadline: '2026-10-06' }
  assert.equal(effectiveRecruitmentStatus(dateOnly, T('2026-10-06T00:00:00.000Z')), 'recruiting', 'UTC midnight is still open')
  assert.equal(effectiveRecruitmentStatus(dateOnly, T('2026-10-06T14:59:59.999Z')), 'recruiting')
  assert.equal(effectiveRecruitmentStatus(dateOnly, T('2026-10-06T15:00:00.000Z')), 'recruitmentClosed', 'next-day 00:00 KST boundary')

  const naive = { recruitmentStatus: 'recruiting', recruitmentDeadline: '2026-10-06 18:30' }
  assert.equal(effectiveRecruitmentStatus(naive, T('2026-10-06T09:29:59.000Z')), 'recruiting')
  assert.equal(effectiveRecruitmentStatus(naive, T('2026-10-06T09:30:00.000Z')), 'recruitmentClosed', 'naive datetime reads as KST')

  const spaced = { recruitmentStatus: 'recruiting', recruitmentDeadline: '2026-10-06T18:30:00+09:00' }
  assert.equal(effectiveRecruitmentStatus(spaced, T('2026-10-06T09:30:00.000Z')), 'recruitmentClosed', 'explicit offset honoured')
})

test('unparseable deadlines never close and never drive CTA', () => {
  const law = { recruitmentStatus: 'recruiting', recruitmentDeadline: 'not a date' }
  assert.equal(effectiveRecruitmentStatus(law, boundary), 'recruiting')
  assert.equal(
    isCtaCandidate({ ...law, publicationStatus: 'published', showCTA: true, applicationUrl: 'https://a.b/c' }, boundary),
    false,
  )
})

test('unknown stored statuses rank last instead of NaN', () => {
  const odd = { slug: 'o', recruitmentStatus: 'surprise', publishedAt: '2026-01-01T00:00:00Z' }
  const recruiting = { slug: 'r', recruitmentStatus: 'recruiting', publishedAt: '2026-01-01T00:00:00Z' }
  assert.ok(comparePublicLawsuits(odd, recruiting, boundary) > 0)
  assert.ok(Number.isFinite(comparePublicLawsuits(odd, { slug: 'z', recruitmentStatus: 'weird2' }, boundary)))
  assert.equal(isCtaCandidate({ ...odd, publicationStatus: 'published', showCTA: true, applicationUrl: 'https://a.b' }, boundary), false)
})

test('status without deadline or already past recruiting stays untouched', () => {
  assert.equal(effectiveRecruitmentStatus({ recruitmentStatus: 'recruiting', recruitmentDeadline: null }, boundary), 'recruiting')
  assert.equal(effectiveRecruitmentStatus({ recruitmentStatus: 'recruiting' }, boundary), 'recruiting')
  for (const status of ['recruitmentClosed', 'inProgress', 'concluded'] as const) {
    assert.equal(
      effectiveRecruitmentStatus({ recruitmentStatus: status, recruitmentDeadline: boundary.toISOString() }, boundary),
      status,
      `${status} must never be rewritten`,
    )
  }
})

test('public list ordering follows status group, latest publish, then slug', () => {
  const now = boundary
  const recruiting = { slug: 'b', recruitmentStatus: 'recruiting', recruitmentDeadline: null, publishedAt: '2026-01-01T00:00:00Z' }
  const expiredRecruiting = { slug: 'a', recruitmentStatus: 'recruiting', recruitmentDeadline: '2026-10-01T15:00:00.000Z', publishedAt: '2026-06-01T00:00:00Z' }
  const inProgress = { slug: 'c', recruitmentStatus: 'inProgress', publishedAt: '2026-02-01T00:00:00Z' }
  const closed = { slug: 'd', recruitmentStatus: 'recruitmentClosed', publishedAt: '2026-03-01T00:00:00Z' }
  const concluded = { slug: 'e', recruitmentStatus: 'concluded', publishedAt: '2026-04-01T00:00:00Z' }
  const sorted = [concluded, closed, expiredRecruiting, inProgress, recruiting].sort((x, y) => comparePublicLawsuits(x, y, now))
  assert.deepEqual(
    sorted.map((l) => l.slug),
    ['b', 'c', 'a', 'd', 'e'],
    'expired recruiting sorts inside closed group, groups order recruiting > inProgress > closed > concluded',
  )
  const [first] = sorted
  const sameGroup = [
    { slug: 'z', recruitmentStatus: 'recruiting', publishedAt: '2026-05-01T00:00:00Z' },
    { slug: 'y', recruitmentStatus: 'recruiting', publishedAt: '2026-05-01T00:00:00Z' },
    { slug: 'x', recruitmentStatus: 'recruiting', publishedAt: '2026-06-01T00:00:00Z' },
  ].sort((a, b) => comparePublicLawsuits(a, b, now))
  assert.deepEqual(
    sameGroup.map((l) => l.slug),
    ['x', 'y', 'z'],
    'newest publish first, slug breaks ties',
  )
  assert.ok(first)
})

test('CTA eligibility requires published, recruiting, enabled and a URL', () => {
  const base = {
    publicationStatus: 'published',
    deletedAt: null,
    recruitmentStatus: 'recruiting',
    recruitmentDeadline: null,
    showCTA: true,
    applicationUrl: 'https://apply.example.com/case',
  }
  const now = boundary
  assert.equal(isCtaCandidate(base, now), true)
  assert.equal(isCtaCandidate({ ...base, recruitmentDeadline: '2026-10-01T15:00:00.000Z' }, now), false, 'expired recruiting cannot drive CTA')
  assert.equal(isCtaCandidate({ ...base, publicationStatus: 'draft' }, now), false)
  assert.equal(isCtaCandidate({ ...base, deletedAt: '2026-09-01T00:00:00.000Z' }, now), false)
  assert.equal(isCtaCandidate({ ...base, showCTA: false }, now), false)
  assert.equal(isCtaCandidate({ ...base, applicationUrl: 'javascript:alert(1)' }, now), false)
  assert.equal(isCtaCandidate({ ...base, applicationUrl: null }, now), false)
})

test('expiredRecruitmentWhere only targets overdue recruiting documents', () => {
  const where = expiredRecruitmentWhere(boundary)
  const json = JSON.stringify(where)
  assert.match(json, /recruiting/)
  assert.match(json, /2026-10-06T15:00:00\.000Z/)
  assert.deepEqual(Object.keys(where), ['and'])
})

test('lawsuit reads expose the effective recruitment status without touching other fields', () => {
  assert.ok(Lawsuits.hooks?.afterRead?.includes(applyEffectiveRecruitmentStatus), 'collection must apply the read-time correction')
  const past = applyEffectiveRecruitmentStatus({
    doc: { title: 'x', recruitmentStatus: 'recruiting', recruitmentDeadline: '2020-01-01T00:00:00.000Z' },
  } as never) as { recruitmentStatus: string }
  assert.equal(past.recruitmentStatus, 'recruitmentClosed')
  const future = applyEffectiveRecruitmentStatus({
    doc: { title: 'x', recruitmentStatus: 'recruiting', recruitmentDeadline: '2999-01-01T00:00:00.000Z' },
  } as never) as { recruitmentStatus: string }
  assert.equal(future.recruitmentStatus, 'recruiting')
  const other = applyEffectiveRecruitmentStatus({
    doc: { title: 'x', recruitmentStatus: 'inProgress', recruitmentDeadline: '2020-01-01T00:00:00.000Z' },
  } as never) as { recruitmentStatus: string }
  assert.equal(other.recruitmentStatus, 'inProgress')
})

test('read correction is skipped for staff and partial selects', () => {
  const doc = { title: 'x', recruitmentStatus: 'recruiting', recruitmentDeadline: '2020-01-01T00:00:00.000Z' }
  const staff = applyEffectiveRecruitmentStatus({ doc, req: { user: { id: 1 } } } as never) as typeof doc
  assert.equal(staff.recruitmentStatus, 'recruiting', 'staff must see the stored value, not a baked correction')
  const partial = applyEffectiveRecruitmentStatus({ doc: { title: 'x', recruitmentStatus: 'recruiting' } } as never) as typeof doc
  assert.equal(partial.recruitmentStatus, 'recruiting', 'missing deadline means nothing to evaluate')
  const statusless = applyEffectiveRecruitmentStatus({ doc: { title: 'x' } } as never) as Record<string, unknown>
  assert.equal('recruitmentStatus' in statusless, false, 'must not invent a status field')
})

test('close-expired task performs an atomic conditional update and audits each change', async () => {
  const updateCalls: { where: unknown; data: unknown; returning?: boolean }[] = []
  const creates: Record<string, unknown>[] = []
  const req = {
    payload: {
      db: {
        updateMany: async (args: { where: unknown; data: unknown; returning?: boolean }) => {
          updateCalls.push(args)
          return [{ id: 7 }, { id: 8 }]
        },
      },
      create: async (args: Record<string, unknown>) => {
        creates.push(args)
        return {}
      },
    },
  }
  const handler = closeExpiredRecruitmentTask.handler as unknown as (args: { req: unknown }) => Promise<{ output: { closed: number } }>
  const result = await handler({ req })
  assert.equal(updateCalls.length, 1)
  const where = updateCalls[0].where as { and: { recruitmentDeadline?: { less_than_equal: string } }[] }
  assert.ok(where.and.find((c) => c.recruitmentDeadline?.less_than_equal), 'condition stays on the write itself')
  assert.deepEqual(updateCalls[0].data, { recruitmentStatus: 'recruitmentClosed' })
  assert.equal(creates.length, 2, 'one audit record per closed case')
  assert.equal((creates[0].data as Record<string, unknown>).action, 'update')
  assert.equal(result.output.closed, 2)
  assert.equal(closeExpiredRecruitmentTask.retries, 2, 'failed runs must retry')
  assert.ok(closeExpiredRecruitmentTask.schedule?.length, 'task must be cron-scheduled')
})
