import assert from 'node:assert/strict'
import test from 'node:test'
import type { CollectionConfig } from 'payload'
import { AuditLogs } from '../src/collections/AuditLogs'
import { Banners } from '../src/collections/Banners'
import { FAQs } from '../src/collections/FAQs'
import { Lawsuits } from '../src/collections/Lawsuits'
import { Notices } from '../src/collections/Notices'
import { Popups } from '../src/collections/Popups'
import { Users } from '../src/collections/Users'

function field(collection: CollectionConfig, name: string): Record<string, unknown> | undefined {
  const candidate = collection.fields?.find((entry) => 'name' in entry && entry.name === name)
  return candidate as unknown as Record<string, unknown> | undefined
}

test('lawsuit schema keeps its public status, recruitment status and stage independent', () => {
  assert.equal(field(Lawsuits, 'slug')?.unique, true)
  assert.equal(field(Lawsuits, 'stage')?.type, 'number')
  assert.equal(field(Lawsuits, 'recruitmentStatus')?.type, 'select')
  assert.equal(field(Lawsuits, 'publicationStatus')?.type, 'select')
  assert.equal(field(Lawsuits, 'deletedAt')?.type, 'date')
  assert.equal(field(Lawsuits, 'contentBlocks')?.type, 'json')
})

test('notices and FAQs can relate to lawsuits and FAQs have stable ordering', () => {
  assert.equal(field(Notices, 'lawsuit')?.type, 'relationship')
  assert.equal(field(FAQs, 'lawsuit')?.type, 'relationship')
  assert.equal(field(FAQs, 'sortOrder')?.index, true)
  assert.equal(FAQs.defaultSort, 'sortOrder')
  assert.equal(Banners.defaultSort, 'sortOrder')
})

test('popup window validation accepts only a strictly later end', async () => {
  const validate = field(Popups, 'endAt')?.validate as
    | ((value: string, args: { siblingData: Record<string, unknown> }) => boolean | string | Promise<boolean | string>)
    | undefined
  assert.equal(typeof validate, 'function')
  assert.equal(await validate?.('2026-10-06T12:00:01.000Z', { siblingData: { startAt: '2026-10-06T12:00:00.000Z' } }), true)
  assert.notEqual(await validate?.('2026-10-06T12:00:00.000Z', { siblingData: { startAt: '2026-10-06T12:00:00.000Z' } }), true)
})

test('anonymous users cannot query user or audit records or hard delete content', async () => {
  const usersRead = Users.access?.read
  const auditRead = AuditLogs.access?.read
  const lawsuitDelete = Lawsuits.access?.delete
  assert.equal(typeof usersRead, 'function')
  assert.equal(typeof auditRead, 'function')
  assert.equal(await usersRead?.({ req: { user: null } } as never), false)
  assert.equal(await auditRead?.({ req: { user: null } } as never), false)
  assert.equal(typeof lawsuitDelete, 'function')
  assert.equal(await lawsuitDelete?.({ req: { user: null } } as never), false)
  assert.equal(field(Banners, 'sortOrder')?.index, true)
})

test('public content hides audit reasons and first admin registration is disabled', async () => {
  for (const collection of [Lawsuits, Notices, FAQs, Popups, Banners]) {
    const read = (field(collection, 'auditReason')?.access as { read?: (args: { req: { user: unknown } }) => boolean })?.read
    assert.equal(typeof read, 'function', `${collection.slug} auditReason must have read access control`)
    assert.equal(read?.({ req: { user: null } }), false)
    assert.equal(read?.({ req: { user: { id: 1, role: 'admin', _sid: 'active', sessions: [{ id: 'active', expiresAt: new Date(Date.now() + 60_000).toISOString() }] } } }), true)
  }
  const endpoints = Users.endpoints === false ? [] : Users.endpoints ?? []
  const firstRegister = endpoints.find(({ path, method }) => path === '/first-register' && method === 'post')
  assert.ok(firstRegister, 'the public initial registration endpoint must be overridden')
  assert.equal((await firstRegister.handler({} as never)).status, 403)
  const forgotPassword = endpoints.find(({ path, method }) => path === '/forgot-password' && method === 'post')
  assert.ok(forgotPassword, 'password recovery must not use Payload console email fallback')
  assert.equal((await forgotPassword.handler({} as never)).status, 503)
})

test('user authentication has bounded sessions, secure cookies and failed-login lockout', () => {
  assert.equal(typeof Users.auth, 'object')
  if (typeof Users.auth !== 'object' || Users.auth === null) throw new Error('user auth options are required')
  assert.equal(Users.auth.maxLoginAttempts, 5)
  assert.equal(Users.auth.lockTime, 10 * 60 * 1000)
  assert.equal(Users.auth.tokenExpiration, 2 * 60 * 60)
  assert.equal(Users.auth.useSessions, true)
  assert.equal(Users.auth.cookies?.sameSite, 'Lax')
  assert.equal(Users.auth.cookies?.secure, process.env.NODE_ENV === 'production')
})

test('user role defaults to editor and is an admin-managed field', () => {
  const role = field(Users, 'role')
  assert.equal(role?.type, 'select')
  assert.equal(role?.defaultValue, 'editor')
  assert.deepEqual(role?.options, [
    { label: '관리자', value: 'admin' },
    { label: '편집자', value: 'editor' },
  ])
  const access = role?.access as { create?: unknown; update?: unknown }
  assert.equal(access.create, access.update)
  assert.equal(Users.admin?.hidden instanceof Function, true)
  assert.equal(AuditLogs.admin?.hidden instanceof Function, true)
})
