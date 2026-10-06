import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isAllowedStage,
  isAllowedWebURL,
  isValidTimeWindow,
  canReadAuthenticated,
  canReadPublicOrAuthenticated,
  canWriteAuthenticated,
  canReadAdmin,
  canReadUser,
  canManageUsers,
  canManageSensitiveContent,
  canUpdateContent,
  publicBannerWhere,
  publicContentWhere,
  publicPopupWhere,
} from '../src/policies/content-policies.mjs'

test('public content filter excludes drafts, private records, and soft-deleted records', () => {
  assert.deepEqual(publicContentWhere(), {
    and: [
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
    ],
  })
})

test('anonymous content requests are restricted while authenticated staff can read operational records', () => {
  assert.deepEqual(canReadPublicOrAuthenticated({ req: { user: null } }), publicContentWhere())
  const user = { id: 1, role: 'admin', _sid: 'current', sessions: [{ id: 'current', expiresAt: new Date(Date.now() + 60_000).toISOString() }] }
  assert.equal(canReadPublicOrAuthenticated({ req: { user } }), true)
  assert.equal(canReadAuthenticated({ req: { user: null } }), false)
  assert.equal(canReadAuthenticated({ req: { user } }), true)
  assert.equal(canWriteAuthenticated({ req: { user } }), true)
})

test('expired or revoked server sessions cannot authenticate protected reads or writes', () => {
  const expired = { id: 1, _sid: 'old', sessions: [{ id: 'old', expiresAt: new Date(Date.now() - 60_000).toISOString() }] }
  const revoked = { id: 1, _sid: 'revoked', sessions: [] }
  for (const user of [expired, revoked]) {
    assert.deepEqual(canReadPublicOrAuthenticated({ req: { user } }), publicContentWhere())
    assert.equal(canReadAuthenticated({ req: { user } }), false)
    assert.equal(canWriteAuthenticated({ req: { user } }), false)
  }
})

test('admin and editor roles receive separate content and operations access', () => {
  const session = { id: 9, _sid: 'current', sessions: [{ id: 'current', expiresAt: new Date(Date.now() + 60_000).toISOString() }] }
  const admin = { ...session, role: 'admin' }
  const editor = { ...session, role: 'editor' }
  assert.equal(canWriteAuthenticated({ req: { user: admin } }), true)
  assert.equal(canWriteAuthenticated({ req: { user: editor } }), true)
  assert.equal(canReadAdmin({ req: { user: admin } }), true)
  assert.equal(canReadAdmin({ req: { user: editor } }), false)
  assert.equal(canManageUsers({ req: { user: admin } }), true)
  assert.equal(canManageUsers({ req: { user: editor } }), false)
  assert.equal(canManageSensitiveContent({ req: { user: admin } }), true)
  assert.equal(canManageSensitiveContent({ req: { user: editor } }), false)
  assert.equal(canReadAdmin({ req: { user: { ...admin, role: 'unknown' } } }), false)
  assert.equal(canReadUser({ req: { user: admin } }), true)
  assert.deepEqual(canReadUser({ req: { user: editor } }), { id: { equals: editor.id } })
  assert.equal(canReadUser({ req: { user: { ...editor, role: 'unknown' } } }), false)
  assert.deepEqual(canUpdateContent({ req: { user: editor } }), {
    and: [
      { publicationStatus: { equals: 'draft' } },
      { deletedAt: { exists: false } },
    ],
  })
  assert.equal(canUpdateContent({ req: { user: admin } }), true)
  assert.deepEqual(canReadPublicOrAuthenticated({ req: { user: editor } }), { deletedAt: { exists: false } })
})

test('public popups require the active half-open time window', () => {
  assert.deepEqual(publicPopupWhere(new Date('2026-10-06T12:00:00.000Z')), {
    and: [
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
      { startAt: { less_than_equal: '2026-10-06T12:00:00.000Z' } },
      { endAt: { greater_than: '2026-10-06T12:00:00.000Z' } },
    ],
  })
})

test('public banners require active status as well as publication', () => {
  assert.deepEqual(publicBannerWhere(), {
    and: [
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
      { isActive: { equals: true } },
    ],
  })
})

test('stage is an integer from 1 through 4', () => {
  for (const stage of [1, 2, 3, 4]) assert.equal(isAllowedStage(stage), true)
  for (const stage of [0, 5, 1.5, '2', null]) assert.equal(isAllowedStage(stage), false)
})

test('application URLs allow only absolute HTTP or HTTPS URLs', () => {
  for (const url of ['https://example.com/apply', 'http://example.com/apply']) {
    assert.equal(isAllowedWebURL(url), true)
  }
  for (const url of ['javascript:alert(1)', '/apply', 'mailto:info@example.com', 'not a URL']) {
    assert.equal(isAllowedWebURL(url), false)
  }
  assert.equal(isAllowedWebURL(''), true)
})

test('popup window requires valid instants and a strictly later end', () => {
  assert.equal(isValidTimeWindow('2026-10-06T00:00:00Z', '2026-10-06T00:00:01Z'), true)
  assert.equal(isValidTimeWindow('2026-10-06T00:00:00Z', '2026-10-06T00:00:00Z'), false)
  assert.equal(isValidTimeWindow('2026-10-06T00:00:02Z', '2026-10-06T00:00:01Z'), false)
  assert.equal(isValidTimeWindow('invalid', '2026-10-06T00:00:01Z'), false)
})
