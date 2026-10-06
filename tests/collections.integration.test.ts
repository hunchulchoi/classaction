import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import pg from 'pg'
import nextEnv from '@next/env'

test('unauthenticated REST API filters content and hides user and audit data', {
  skip: process.env.RUN_DB_INTEGRATION !== '1',
}, async () => {
  nextEnv.loadEnvConfig(process.cwd())
  const connectionString = process.env.DATABASE_URL
  assert.ok(connectionString, 'DATABASE_URL is required for integration tests')

  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5_000 })
  const prefix = `rest-check-${crypto.randomUUID()}`
  const adminEmail = `${prefix}@example.invalid`
  const concurrentAdminEmail = `${prefix}-concurrent@example.invalid`
  const testPassword = `${crypto.randomUUID()}-${crypto.randomUUID()}`
  let createdLawsuitId: number | undefined
  const now = Date.now()
  await client.connect()
  const existingUsers = await client.query('SELECT count(*) FROM users')
  assert.equal(Number(existingUsers.rows[0].count), 0, 'integration database must be isolated and have no users')
  await client.query(
    `INSERT INTO lawsuits (title, slug, publication_status, audit_reason) VALUES
      ($1, $2, 'published', 'internal only'), ($3, $4, 'draft', NULL), ($5, $6, 'private', NULL), ($7, $8, 'published', NULL)`,
    [
      `${prefix} public`, `${prefix}-public`,
      `${prefix} draft`, `${prefix}-draft`,
      `${prefix} private`, `${prefix}-private`,
      `${prefix} deleted`, `${prefix}-deleted`,
    ],
  )
  await client.query('UPDATE lawsuits SET deleted_at = now() WHERE slug = $1', [`${prefix}-deleted`])
  const lawsuit = await client.query('SELECT id FROM lawsuits WHERE slug = $1', [`${prefix}-public`])
  await client.query(
    "INSERT INTO notices (title, slug, lawsuit_id, publication_status) VALUES ($1, $2, $3, 'published')",
    [`${prefix} notice`, `${prefix}-notice`, lawsuit.rows[0].id],
  )
  await client.query(
    `INSERT INTO popups (title, start_at, end_at, publication_status) VALUES
      ($1, $2, $3, 'published'), ($4, $5, $6, 'published'), ($7, $8, $9, 'published')`,
    [
      `${prefix} current popup`, new Date(now - 600_000), new Date(now + 600_000),
      `${prefix} future popup`, new Date(now + 600_000), new Date(now + 1_200_000),
      `${prefix} expired popup`, new Date(now - 1_200_000), new Date(now - 600_000),
    ],
  )
  await client.query(
    `INSERT INTO banners (title, position, sort_order, is_active, publication_status) VALUES
      ($1, 'top', 1, true, 'published'), ($2, 'top', 2, false, 'published')`,
    [`${prefix} active banner`, `${prefix} inactive banner`],
  )

  let server: ReturnType<typeof spawn> | undefined
  try {
    server = spawn(
      process.execPath,
      ['node_modules/next/dist/bin/next', 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', '3197'],
      { cwd: process.cwd(), env: process.env, stdio: 'ignore' },
    )
    const baseURL = 'http://127.0.0.1:3197'
    const deadline = Date.now() + 45_000
    let ready = false
    while (Date.now() < deadline && !ready) {
      if (server.exitCode !== null) throw new Error(`Next.js exited with code ${server.exitCode}`)
      try {
        const response = await fetch(`${baseURL}/admin/login`)
        ready = response.status < 500
      } catch {
        await delay(300)
      }
    }
    assert.equal(ready, true, 'Next.js should start and serve the Payload admin route')

    const lawsuitResponse = await fetch(`${baseURL}/api/lawsuits?limit=100&depth=0`)
    assert.equal(lawsuitResponse.status, 200)
    const lawsuits = await lawsuitResponse.json() as { docs: { slug: string; auditReason?: string }[] }
    assert.deepEqual(lawsuits.docs.filter(({ slug }) => slug.startsWith(prefix)).map(({ slug }) => slug), [`${prefix}-public`])
    assert.equal(Object.hasOwn(lawsuits.docs.find(({ slug }) => slug === `${prefix}-public`) ?? {}, 'auditReason'), false)

    const noticeResponse = await fetch(`${baseURL}/api/notices?limit=100&depth=0`)
    const notices = await noticeResponse.json() as { docs: { slug: string; lawsuit: number }[] }
    assert.equal(noticeResponse.status, 200)
    assert.equal(notices.docs.find(({ slug }) => slug === `${prefix}-notice`)?.lawsuit, lawsuit.rows[0].id)

    const popupResponse = await fetch(`${baseURL}/api/popups?limit=100&depth=0`)
    const popups = await popupResponse.json() as { docs: { title: string }[] }
    assert.deepEqual(popups.docs.filter(({ title }) => title.startsWith(prefix)).map(({ title }) => title), [`${prefix} current popup`])

    const bannerResponse = await fetch(`${baseURL}/api/banners?limit=100&depth=0`)
    const banners = await bannerResponse.json() as { docs: { title: string }[] }
    assert.deepEqual(banners.docs.filter(({ title }) => title.startsWith(prefix)).map(({ title }) => title), [`${prefix} active banner`])

    for (const endpoint of ['/api/users', '/api/audit-logs']) {
      const response = await fetch(`${baseURL}${endpoint}`)
      assert.equal(response.status, 403, `${endpoint} must reject anonymous reads`)
    }

    const passwordRecovery = await fetch(`${baseURL}/api/users/forgot-password`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: adminEmail }),
    })
    assert.equal(passwordRecovery.status, 503, 'unconfigured reset emails must not be logged by the default adapter')

    const publicUserCreate = await fetch(`${baseURL}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    })
    assert.equal(publicUserCreate.status, 403, 'public user creation must be denied')

    const firstRegistration = await fetch(`${baseURL}/api/users/first-register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: testPassword }),
    })
    assert.equal(firstRegistration.status, 403, 'public first-user registration must be disabled')
    assert.equal(Number((await client.query('SELECT count(*) FROM users')).rows[0].count), 0)
    const bootstrap = (email: string) => new Promise<number>((resolve) => {
      const child = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'scripts/create-first-admin.ts'], {
        cwd: process.cwd(),
        env: { ...process.env, INITIAL_ADMIN_EMAIL: email, INITIAL_ADMIN_PASSWORD: testPassword },
        stdio: 'ignore',
      })
      child.once('exit', (code) => resolve(code ?? 1))
    })
    const bootstrapResults = await Promise.all([bootstrap(adminEmail), bootstrap(concurrentAdminEmail)])
    assert.equal(bootstrapResults.filter((code) => code === 0).length, 1, 'concurrent bootstrap runs must create exactly one administrator')
    assert.equal(bootstrapResults.filter((code) => code !== 0).length, 1)
    const winningEmail = bootstrapResults[0] === 0 ? adminEmail : concurrentAdminEmail
    const loginResponse = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: winningEmail, password: testPassword }),
    })
    assert.equal(loginResponse.status, 200)
    const loginCookie = loginResponse.headers.get('set-cookie') ?? ''
    assert.match(loginCookie, /HttpOnly/i, 'auth cookie must not be readable by browser scripts')
    assert.match(loginCookie, /SameSite=Lax/i)
    assert.doesNotMatch(loginCookie, /; Secure(?:;|$)/i, 'local HTTP development must remain usable')
    const registration = await loginResponse.json() as { token?: string; user?: { id: number } }
    assert.ok(registration.token)
    assert.ok(registration.user?.id)
    const authorization = { authorization: `JWT ${registration.token}` }

    const invalidStage = await fetch(`${baseURL}/api/lawsuits`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Invalid stage', slug: `${prefix}-invalid-stage`, stage: 5 }),
    })
    assert.equal(invalidStage.status, 400, 'out-of-range stage must be rejected by the server')

    const invalidPopup = await fetch(`${baseURL}/api/popups`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Invalid popup',
        startAt: new Date(now).toISOString(),
        endAt: new Date(now).toISOString(),
        publicationStatus: 'draft',
      }),
    })
    assert.equal(invalidPopup.status, 400, 'invalid popup period must be rejected by the server')

    const createLawsuit = await fetch(`${baseURL}/api/lawsuits`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Audited integration matter',
        slug: `${prefix}-audited`,
        stage: 2,
        applicationUrl: 'https://example.com/apply',
        publicationStatus: 'published',
      }),
    })
    assert.equal(createLawsuit.status, 201)
    const createdLawsuit = await createLawsuit.json() as { doc: { id: number } }
    createdLawsuitId = createdLawsuit.doc.id
    const createdAudit = await client.query(
      "SELECT count(*) FROM audit_logs WHERE resource_id = $1 AND actor_id = $2 AND action = 'create'",
      [String(createdLawsuit.doc.id), registration.user.id],
    )
    assert.equal(Number(createdAudit.rows[0].count), 1, 'content creation should record its actor in the audit log')

    const authenticatedAuditRead = await fetch(`${baseURL}/api/audit-logs?limit=1`, { headers: authorization })
    assert.equal(authenticatedAuditRead.status, 200)

    const hardDelete = await fetch(`${baseURL}/api/lawsuits/${createdLawsuit.doc.id}`, {
      method: 'DELETE',
      headers: authorization,
    })
    assert.equal(hardDelete.status, 403, 'content must be soft deleted, not hard deleted')

    const softDelete = await fetch(`${baseURL}/api/lawsuits/${createdLawsuit.doc.id}`, {
      method: 'PATCH',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ deletedAt: new Date().toISOString(), auditReason: 'integration cleanup check' }),
    })
    assert.equal(softDelete.status, 200)
    const restore = await fetch(`${baseURL}/api/lawsuits/${createdLawsuit.doc.id}`, {
      method: 'PATCH',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ deletedAt: null, auditReason: 'integration restore check' }),
    })
    assert.equal(restore.status, 200)

    const secondRegistration = await fetch(`${baseURL}/api/users/first-register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: `${prefix}-second@example.invalid`, password: testPassword }),
    })
    assert.equal(secondRegistration.status, 403, 'first-user registration must close after one account exists')

    const logoutResponse = await fetch(`${baseURL}/api/users/logout`, {
      method: 'POST',
      headers: authorization,
    })
    assert.equal(logoutResponse.status, 200)
    assert.match(logoutResponse.headers.get('set-cookie') ?? '', /Expires=/i, 'logout must expire the auth cookie')
    const loggedOutMe = await fetch(`${baseURL}/api/users/me`, { headers: authorization })
    assert.equal((await loggedOutMe.json() as { user?: unknown }).user, null, 'revoked session must no longer authenticate')

    const secondLogin = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: winningEmail, password: testPassword }),
    })
    assert.equal(secondLogin.status, 200)
    const expiredSessionToken = (await secondLogin.json() as { token: string }).token
    await client.query(
      'UPDATE users_sessions SET expires_at = now() - interval \'1 minute\' WHERE _parent_id = $1',
      [registration.user.id],
    )
    const expiredMe = await fetch(`${baseURL}/api/users/me`, {
      headers: { authorization: `JWT ${expiredSessionToken}` },
    })
    assert.equal(expiredMe.status, 403, 'expired server-side session must not read the authenticated account')

    for (let attempt = 0; attempt < 6; attempt += 1) {
      const failedLogin = await fetch(`${baseURL}/api/users/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: winningEmail, password: `${testPassword}-wrong` }),
      })
      assert.equal(failedLogin.status, 401)
    }
    const lockedLogin = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: winningEmail, password: testPassword }),
    })
    assert.equal(lockedLogin.status, 401, 'repeated failures must temporarily block valid credentials')
  } finally {
    if (server && server.exitCode === null) {
      server.kill('SIGTERM')
      await Promise.race([
        new Promise<void>((resolve) => server?.once('exit', () => resolve())),
        delay(5_000),
      ])
      if (server.exitCode === null) server.kill('SIGKILL')
    }
    await client.query('DELETE FROM notices WHERE slug LIKE $1', [`${prefix}%`])
    await client.query('DELETE FROM lawsuits WHERE slug LIKE $1', [`${prefix}%`])
    await client.query('DELETE FROM popups WHERE title LIKE $1', [`${prefix}%`])
    await client.query('DELETE FROM banners WHERE title LIKE $1', [`${prefix}%`])
    if (createdLawsuitId) {
      await client.query('DELETE FROM audit_logs WHERE resource_id = $1', [String(createdLawsuitId)])
    }
    await client.query('DELETE FROM users_sessions WHERE _parent_id IN (SELECT id FROM users WHERE email LIKE $1)', [`${prefix}%`])
    await client.query('DELETE FROM users WHERE email LIKE $1', [`${prefix}%`])
    await client.end()
  }
})
