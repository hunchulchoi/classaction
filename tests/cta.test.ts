import assert from 'node:assert/strict'
import test from 'node:test'
import { pickCtaCandidate } from '../src/lawsuits/cta'

const now = new Date('2026-10-06T12:00:00Z')
const law = (over: object) => ({
  id: Math.random(),
  publicationStatus: 'published',
  recruitmentStatus: 'recruiting',
  recruitmentDeadline: '2026-12-31T00:00:00Z',
  showCTA: true,
  applicationUrl: 'https://apply.example.com/x',
  ctaPriority: 0,
  publishedAt: '2026-10-01T00:00:00Z',
  ...over,
})

test('pickCtaCandidate prefers higher priority then latest publish', () => {
  const docs = [
    law({ id: 1, ctaPriority: 5, publishedAt: '2026-10-01T00:00:00Z' }),
    law({ id: 2, ctaPriority: 5, publishedAt: '2026-10-03T00:00:00Z' }),
    law({ id: 3, ctaPriority: 9, publishedAt: '2026-09-01T00:00:00Z' }),
    law({ id: 4, ctaPriority: 0, publishedAt: '2026-10-05T00:00:00Z' }),
  ]
  assert.equal(pickCtaCandidate(docs, now)?.id, 3, 'priority wins over recency')
  assert.equal(pickCtaCandidate(docs.filter((d) => d.id !== 3), now)?.id, 2, 'tie falls back to latest publish')
})

test('pickCtaCandidate skips ineligible and disabled docs deterministically', () => {
  const docs = [
    law({ id: 1, recruitmentStatus: 'concluded' }),
    law({ id: 2, showCTA: false }),
    law({ id: 3, applicationUrl: '' }),
    law({ id: 4, applicationUrl: 'javascript:alert(1)' }),
    law({ id: 5, recruitmentDeadline: '2020-01-01' }),
    law({ id: 6, publicationStatus: 'draft' }),
  ]
  assert.equal(pickCtaCandidate(docs, now), undefined, 'no eligible candidate yields undefined')
  assert.equal(pickCtaCandidate([], now), undefined)
  const mixed = [...docs, law({ id: 7 })]
  assert.equal(pickCtaCandidate(mixed, now)?.id, 7)
})
