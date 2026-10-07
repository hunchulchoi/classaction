import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import sharp from 'sharp'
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
  const editorEmail = `${prefix}-editor@example.invalid`
  const testPassword = `${crypto.randomUUID()}-${crypto.randomUUID()}`
  const editorPassword = `${crypto.randomUUID()}-${crypto.randomUUID()}`
  let createdLawsuitId: number | undefined
  let createdMediaId: number | undefined
  let editorMediaId: number | undefined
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
  const storedMediaObjects = new Map<string, Buffer>()
  const objectStore = createServer((request, response) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer) => chunks.push(chunk))
    request.on('end', () => {
      const objectKey = new URL(request.url ?? '/', 'http://s3.local').pathname
      if (request.method === 'PUT') {
        storedMediaObjects.set(objectKey, Buffer.concat(chunks))
        response.writeHead(200, { ETag: '"integration-object"' }).end()
        return
      }
      const object = storedMediaObjects.get(objectKey)
      if (!object) {
        response.writeHead(404).end()
        return
      }
      response.writeHead(200, { 'content-type': 'image/webp', 'content-length': object.length })
      response.end(request.method === 'HEAD' ? undefined : object)
    })
  })
  let objectStoreURL: string
  try {
    await new Promise<void>((resolve) => objectStore.listen(0, '127.0.0.1', resolve))
    const objectStoreAddress = objectStore.address()
    assert.ok(objectStoreAddress && typeof objectStoreAddress !== 'string')
    objectStoreURL = `http://127.0.0.1:${objectStoreAddress.port}`
    server = spawn(
      process.execPath,
      ['node_modules/next/dist/bin/next', 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', '3197'],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          MINIO_ENDPOINT: objectStoreURL,
          MINIO_PUBLIC_URL: objectStoreURL,
          MINIO_BUCKET: 'classaction-media',
          MINIO_ACCESS_KEY: 'integration-access',
          MINIO_SECRET_KEY: 'integration-secret',
        },
        stdio: 'ignore',
      },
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

    for (const endpoint of ['/api/users', '/api/audit-logs', '/api/globals/site-settings']) {
      const response = await fetch(`${baseURL}${endpoint}`)
      assert.equal(response.status, 403, `${endpoint} must reject anonymous reads`)
      if (endpoint === '/api/globals/site-settings') {
        const deniedSettings = await response.json() as Record<string, unknown>
        assert.equal(Object.hasOwn(deniedSettings, 'contactEmail'), false, 'denied responses must not serialize settings')
      }
    }

    const anonymousMediaUpload = await fetch(`${baseURL}/api/media`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ alt: 'Unauthenticated upload attempt' }),
    })
    assert.equal(anonymousMediaUpload.status, 403, 'anonymous requests must not upload media')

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

    const adminSettingsRead = await fetch(`${baseURL}/api/globals/site-settings`, { headers: authorization })
    assert.equal(adminSettingsRead.status, 200, 'authenticated administrators retain settings access')

    const uploadForm = new FormData()
    uploadForm.append('_payload', JSON.stringify({ alt: 'Integration sample image' }))
    uploadForm.append(
      'file',
      new Blob([await sharp({ create: { width: 1600, height: 900, channels: 3, background: '#224466' } }).png().toBuffer()], { type: 'image/png' }),
      'integration sample.png',
    )
    const mediaUpload = await fetch(`${baseURL}/api/media`, {
      method: 'POST',
      headers: authorization,
      body: uploadForm,
    })
    const mediaUploadBody = await mediaUpload.clone().text()
    assert.equal(mediaUpload.status, 201, `administrators can upload an allowed image: ${mediaUploadBody}`)
    const mediaResult = await mediaUpload.json() as { doc: { id: number; url: string; sizes?: Record<string, { url?: string }> } }
    createdMediaId = mediaResult.doc.id
    assert.match(mediaResult.doc.url, new RegExp(`^${objectStoreURL}/classaction-media/media/`))
    assert.ok(storedMediaObjects.size >= 4, `original and optimized image variants must be written to S3-compatible storage; wrote ${storedMediaObjects.size}: ${[...storedMediaObjects.keys()].join(', ')}`)
    const publicMediaList = await fetch(`${baseURL}/api/media?where[alt][equals]=Integration%20sample%20image`)
    assert.equal(publicMediaList.status, 200, 'public content can resolve image metadata from the media collection')
    const persistedImage = await fetch(mediaResult.doc.url)
    assert.equal(persistedImage.status, 200, 'the returned MinIO-style URL must retrieve the stored object')
    assert.equal(Number(persistedImage.headers.get('content-length')), storedMediaObjects.get(new URL(mediaResult.doc.url).pathname)?.length)

    const editorCreate = await fetch(`${baseURL}/api/users`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ email: editorEmail, password: editorPassword, role: 'editor' }),
    })
    assert.equal(editorCreate.status, 201, 'administrators must be able to create editors')
    const editorLogin = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: editorEmail, password: editorPassword }),
    })
    assert.equal(editorLogin.status, 200)
    const editorSession = await editorLogin.json() as { token: string }
    const editorAuthorization = { authorization: `JWT ${editorSession.token}` }
    const editorUploadForm = new FormData()
    editorUploadForm.append('_payload', JSON.stringify({ alt: 'Editor article photo' }))
    editorUploadForm.append('file', new Blob([await sharp({ create: { width: 400, height: 300, channels: 3, background: '#445566' } }).png().toBuffer()], { type: 'image/png' }), 'editor-photo.png')
    const editorMediaCreate = await fetch(`${baseURL}/api/media`, {
      method: 'POST', headers: editorAuthorization, body: editorUploadForm,
    })
    assert.equal(editorMediaCreate.status, 201, 'editors can upload photos while composing articles')
    const editorMedia = (await editorMediaCreate.json() as { doc: { id: number; url: string } }).doc
    editorMediaId = editorMedia.id
    const editorMediaUpdate = await fetch(`${baseURL}/api/media/${createdMediaId}`, {
      method: 'PATCH', headers: { ...editorAuthorization, 'content-type': 'application/json' },
      body: JSON.stringify({ alt: 'Overwrite existing image' }),
    })
    assert.equal(editorMediaUpdate.status, 403, 'editors cannot overwrite shared image assets')

    const editorUsers = await fetch(`${baseURL}/api/users?limit=100`, { headers: editorAuthorization })
    assert.equal(editorUsers.status, 200)
    const visibleUsers = await editorUsers.json() as { docs: { email: string; role: string }[] }
    assert.deepEqual(visibleUsers.docs.map(({ email }) => email), [editorEmail])
    assert.equal(visibleUsers.docs[0]?.role, 'editor')

    const editorAudit = await fetch(`${baseURL}/api/audit-logs`, { headers: editorAuthorization })
    assert.equal(editorAudit.status, 403, 'editors must not read audit records')
    const editorSettingsRead = await fetch(`${baseURL}/api/globals/site-settings`, { headers: editorAuthorization })
    assert.equal(editorSettingsRead.status, 403, 'editors must not read administrator-only settings')
    const editorSettings = await fetch(`${baseURL}/api/globals/site-settings`, {
      method: 'POST',
      headers: { ...editorAuthorization, 'content-type': 'application/json' },
      body: JSON.stringify({ bannerDisplayLimit: 9 }),
    })
    assert.equal(editorSettings.status, 403, 'editors must not change global settings')
    const editorUserCreate = await fetch(`${baseURL}/api/users`, {
      method: 'POST',
      headers: { ...editorAuthorization, 'content-type': 'application/json' },
      body: JSON.stringify({ email: `${prefix}-escalated@example.invalid`, password: editorPassword, role: 'admin' }),
    })
    assert.equal(editorUserCreate.status, 403, 'editors must not create or promote accounts')

    const editorDraftResponse = await fetch(`${baseURL}/api/lawsuits`, {
      method: 'POST',
      headers: { ...editorAuthorization, 'content-type': 'application/json' },
      body: JSON.stringify({
        title: `${prefix} editor draft`,
        category: 'privacy',
        featuredImage: createdMediaId,
        contentBlocks: { type: 'doc', content: [
          { type: 'paragraph', content: [{ type: 'text', text: 'Photo article introduction' }] },
          { type: 'image', attrs: { src: editorMedia.url, mediaId: editorMedia.id, alt: 'Editor article photo', caption: 'Saved photo caption' } },
          { type: 'paragraph', content: [{ type: 'text', text: 'Continue writing after a photo' }] },
        ] },
        publicationStatus: 'published',
        auditReason: 'editor cannot set an internal reason',
      }),
    })
    assert.equal(editorDraftResponse.status, 201, await editorDraftResponse.clone().text())
    const editorDraft = await editorDraftResponse.json() as { doc: { id: number; slug: string; publicationStatus: string; auditReason?: string } }
    assert.equal(editorDraft.doc.publicationStatus, 'draft', 'editors can only create drafts')
    assert.equal(Object.hasOwn(editorDraft.doc, 'auditReason'), false)
    assert.ok(editorDraft.doc.slug.startsWith(prefix), 'the address is generated without manual entry')
    const editDraft = await fetch(`${baseURL}/api/lawsuits/${editorDraft.doc.id}`, {
      method: 'PATCH',
      headers: { ...editorAuthorization, 'content-type': 'application/json' },
      body: JSON.stringify({ title: `${prefix} revised editor draft`, summary: 'Editor updated draft', publicationStatus: 'published' }),
    })
    assert.equal(editDraft.status, 200)
    const editorDraftAfterEdit = await editDraft.json() as { doc: { publicationStatus: string; summary: string } }
    assert.equal(editorDraftAfterEdit.doc.publicationStatus, 'draft')
    assert.equal(editorDraftAfterEdit.doc.summary, 'Editor updated draft')
    const reloadedArticle = await (await fetch(`${baseURL}/api/lawsuits/${editorDraft.doc.id}?depth=0`, { headers: editorAuthorization })).json() as { slug: string; featuredImage: number; contentBlocks: { content: { type: string; attrs?: { mediaId?: number; caption?: string } }[] } }
    assert.equal(reloadedArticle.slug, editorDraft.doc.slug, 'title edits preserve the generated public URL')
    assert.equal(reloadedArticle.featuredImage, createdMediaId)
    const savedPhoto = reloadedArticle.contentBlocks.content.find(node => node.type === 'image')
    assert.equal(savedPhoto?.attrs?.mediaId, editorMediaId)
    assert.equal(savedPhoto?.attrs?.caption, 'Saved photo caption')

    const invalidStage = await fetch(`${baseURL}/api/lawsuits`, {
      method: 'POST',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Invalid stage', category: 'privacy', slug: `${prefix}-invalid-stage`, stage: 5 }),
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
        title: `${prefix} audited integration matter`,
        category: 'privacy',
        stage: 2,
        applicationUrl: 'https://example.com/apply',
        publicationStatus: 'published',
      }),
    })
    assert.equal(createLawsuit.status, 201)
    const createdLawsuit = await createLawsuit.json() as { doc: { id: number } }
    createdLawsuitId = createdLawsuit.doc.id
    const editorPublishedEdit = await fetch(`${baseURL}/api/lawsuits/${editorDraft.doc.id}`, {
      method: 'PATCH',
      headers: { ...authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ publicationStatus: 'published' }),
    })
    assert.equal(editorPublishedEdit.status, 200)
    const publishedEditorDraft = await editorPublishedEdit.json() as { doc: { publicationStatus: string } }
    assert.equal(publishedEditorDraft.doc.publicationStatus, 'published', 'only administrators can publish editor drafts')
    const editorPublishedUpdate = await fetch(`${baseURL}/api/lawsuits/${editorDraft.doc.id}`, {
      method: 'PATCH',
      headers: { ...editorAuthorization, 'content-type': 'application/json' },
      body: JSON.stringify({ summary: 'Editor must not edit published content' }),
    })
    assert.equal(editorPublishedUpdate.status, 403, 'editors must not change published records')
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
    const editorArchive = await fetch(`${baseURL}/api/lawsuits?where%5Bslug%5D%5Bequals%5D=${encodeURIComponent(`${prefix}-audited`)}`, {
      headers: editorAuthorization,
    })
    assert.equal(editorArchive.status, 200)
    const editorArchiveRows = await editorArchive.json() as { docs: { id: number }[] }
    assert.equal(editorArchiveRows.docs.some(({ id }) => id === createdLawsuit.doc.id), false, 'editors must not access archived records')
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

    const resetRevokedLogin = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: winningEmail, password: testPassword }),
    })
    assert.equal(resetRevokedLogin.status, 200)
    const resetRevokedToken = (await resetRevokedLogin.json() as { token: string }).token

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

    const resetPassword = `${crypto.randomUUID()}-${crypto.randomUUID()}`
    const pendingResetToken = randomBytes(32).toString('hex')
    await client.query(
      'UPDATE users SET reset_password_token = $1, reset_password_expiration = now() + interval \'1 hour\' WHERE id = $2',
      [pendingResetToken, registration.user.id],
    )
    const passwordReset = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'scripts/reset-user-password.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, RESET_USER_EMAIL: winningEmail, RESET_USER_PASSWORD: resetPassword },
      stdio: 'ignore',
    })
    const resetExit = await new Promise<number>((resolve) => passwordReset.once('exit', (code) => resolve(code ?? 1)))
    assert.equal(resetExit, 0, 'operator password reset must complete for an existing account')
    const resetTokenState = await client.query(
      'SELECT reset_password_token, reset_password_expiration FROM users WHERE id = $1',
      [registration.user.id],
    )
    assert.equal(resetTokenState.rows[0].reset_password_token, null, 'operator password reset must invalidate pending reset tokens')
    assert.equal(resetTokenState.rows[0].reset_password_expiration, null, 'operator password reset must clear pending token expiry')
    const remainingSessions = await client.query('SELECT count(*) FROM users_sessions WHERE _parent_id = $1', [registration.user.id])
    assert.equal(Number(remainingSessions.rows[0].count), 0, 'operator password reset must remove stored server sessions')
    const staleSession = await fetch(`${baseURL}/api/users/me`, {
      headers: { authorization: `JWT ${resetRevokedToken}` },
    })
    assert.equal((await staleSession.json() as { user?: unknown }).user, null, 'operator password reset must revoke every active session')
    const staleProtectedRead = await fetch(`${baseURL}/api/audit-logs`, {
      headers: { authorization: `JWT ${resetRevokedToken}` },
    })
    assert.equal(staleProtectedRead.status, 403)
    const oldPasswordLogin = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: winningEmail, password: testPassword }),
    })
    assert.equal(oldPasswordLogin.status, 401, 'previous password must stop working after reset')
    const resetLogin = await fetch(`${baseURL}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: winningEmail, password: resetPassword }),
    })
    assert.equal(resetLogin.status, 200, 'replacement password must work after reset')
  } finally {
    if (server && server.exitCode === null) {
      server.kill('SIGTERM')
      await Promise.race([
        new Promise<void>((resolve) => server?.once('exit', () => resolve())),
        delay(5_000),
      ])
      if (server.exitCode === null) server.kill('SIGKILL')
    }
    await new Promise<void>((resolve) => objectStore.close(() => resolve()))
    await client.query('DELETE FROM notices WHERE slug LIKE $1', [`${prefix}%`])
    await client.query("DELETE FROM audit_logs WHERE resource = 'lawsuits' AND resource_id IN (SELECT id::text FROM lawsuits WHERE slug LIKE $1)", [`${prefix}%`])
    await client.query('DELETE FROM lawsuits WHERE slug LIKE $1', [`${prefix}%`])
    await client.query('DELETE FROM popups WHERE title LIKE $1', [`${prefix}%`])
    await client.query('DELETE FROM banners WHERE title LIKE $1', [`${prefix}%`])
    if (createdLawsuitId) {
      await client.query('DELETE FROM audit_logs WHERE resource_id = $1', [String(createdLawsuitId)])
    }
    if (createdMediaId) {
      await client.query('DELETE FROM lawsuits_rels WHERE media_id = $1', [createdMediaId])
      await client.query('DELETE FROM notices_rels WHERE media_id = $1', [createdMediaId])
      await client.query('DELETE FROM faqs_rels WHERE media_id = $1', [createdMediaId])
      await client.query('DELETE FROM media WHERE id = $1', [createdMediaId])
    }
    if (editorMediaId) await client.query('DELETE FROM media WHERE id = $1', [editorMediaId])
    await client.query('DELETE FROM users_sessions WHERE _parent_id IN (SELECT id FROM users WHERE email LIKE $1)', [`${prefix}%`])
    await client.query('DELETE FROM users WHERE email LIKE $1', [`${prefix}%`])
    await client.end()
  }
})
