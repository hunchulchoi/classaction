import assert from 'node:assert/strict'
import test from 'node:test'
import { DEMO_ADMIN, ensureDemoAdmin } from '../src/config/demo-admin'
import { SiteHeaderView } from '../src/components/public/SiteHeaderView'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

test('DEMO_ADMIN configuration has valid email, secure password and admin role', () => {
  assert.equal(DEMO_ADMIN.email, 'demo@jihyanglaw.com')
  assert.ok(DEMO_ADMIN.password.length >= 8)
  assert.equal(DEMO_ADMIN.role, 'admin')
})

test('SiteHeaderView renders demo admin login button and link', () => {
  const html = renderToStaticMarkup(React.createElement(SiteHeaderView, { active: 'lawsuits' }))
  assert.match(html, /\/api\/demo-login/, 'Header should link to demo login API')
  assert.match(html, /데모/i, 'Header should contain demo label')
})

test('ensureDemoAdmin creates demo admin when user does not exist', async () => {
  let createdData: unknown = null
  const fakePayload = {
    find: async () => ({ docs: [] }),
    create: async ({ data }: { data: unknown }) => {
      createdData = data
      return { id: 99 }
    },
    update: async () => {
      throw new Error('Should not update')
    },
  } as unknown as import('payload').Payload

  const result = await ensureDemoAdmin(fakePayload)
  assert.equal(result.created, true)
  assert.equal(result.id, 99)
  assert.deepEqual(createdData, {
    email: DEMO_ADMIN.email,
    password: DEMO_ADMIN.password,
    role: DEMO_ADMIN.role,
  })
})

test('ensureDemoAdmin updates existing demo admin when user already exists', async () => {
  let updatedData: unknown = null
  let updatedId: unknown = null
  const fakePayload = {
    find: async () => ({ docs: [{ id: 42, email: DEMO_ADMIN.email, role: 'editor' }] }),
    create: async () => {
      throw new Error('Should not create')
    },
    update: async ({ id, data }: { id: unknown; data: unknown }) => {
      updatedId = id
      updatedData = data
      return { id: 42 }
    },
  } as unknown as import('payload').Payload

  const result = await ensureDemoAdmin(fakePayload)
  assert.equal(result.created, false)
  assert.equal(result.id, 42)
  assert.equal(updatedId, 42)
  assert.deepEqual(updatedData, {
    role: DEMO_ADMIN.role,
    password: DEMO_ADMIN.password,
  })
})

test('DemoLoginButton renders one-click login button and credentials guide', async () => {
  const { DemoLoginButton } = await import('../src/components/admin/DemoLoginButton')
  const html = renderToStaticMarkup(React.createElement(DemoLoginButton))
  assert.match(html, /\/api\/demo-login/)
  assert.match(html, /demo@jihyanglaw\.com/)
  assert.match(html, /JihyangDemo2026!/)
})

test('createDemoLoginResponse sets relative Location: /admin without absolute host/URL', async () => {
  const { createDemoLoginResponse } = await import('../src/config/demo-admin')
  const res = createDemoLoginResponse('mock-token-xyz', false)

  assert.equal(res.status, 303)
  assert.equal(res.headers.get('location'), '/admin')
  assert.doesNotMatch(res.headers.get('location') ?? '', /localhost/)
  assert.doesNotMatch(res.headers.get('location') ?? '', /^https?:\/\//)
  assert.match(res.headers.get('set-cookie') ?? '', /payload-token=mock-token-xyz/)
})



