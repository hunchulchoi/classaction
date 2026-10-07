import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenAllFields, type CollectionConfig } from 'payload'
import { AuditLogs } from '../src/collections/AuditLogs'
import { Banners } from '../src/collections/Banners'
import { FAQs } from '../src/collections/FAQs'
import { Lawsuits } from '../src/collections/Lawsuits'
import { MEDIA_REQUEST_LIMITS, MAX_MEDIA_FILE_BYTES, Media, prepareMediaUpload } from '../src/collections/Media'
import { Notices } from '../src/collections/Notices'
import { Popups } from '../src/collections/Popups'
import { Users } from '../src/collections/Users'

function field(collection: CollectionConfig, name: string): Record<string, unknown> | undefined {
  const candidate = flattenAllFields({ fields: collection.fields }).find((entry) => entry.name === name)
  return candidate as unknown as Record<string, unknown> | undefined
}

test('lawsuit schema keeps its public status, recruitment status and stage independent', () => {
  assert.equal(field(Lawsuits, 'slug')?.unique, true)
  assert.equal(field(Lawsuits, 'stage')?.type, 'number')
  assert.equal(field(Lawsuits, 'recruitmentStatus')?.type, 'select')
  assert.equal(field(Lawsuits, 'publicationStatus')?.type, 'select')
  assert.equal(field(Lawsuits, 'deletedAt')?.type, 'date')
  assert.equal(field(Lawsuits, 'contentBlocks')?.type, 'json')
  assert.equal(field(Lawsuits, 'featuredImage')?.type, 'relationship')
  assert.equal(field(Lawsuits, 'featuredImage')?.relationTo, 'media')
  assert.equal(field(Lawsuits, 'bodyMedia')?.relationTo, 'media')
  assert.equal(field(Lawsuits, 'bodyMedia')?.hasMany, true)
})

test('rich content fields use the TipTap editor and sanitize JSON before storing', () => {
  for (const [collection, name] of [
    [Lawsuits, 'contentBlocks'],
    [Notices, 'contentBlocks'],
    [FAQs, 'answer'],
  ] as const) {
    const target = field(collection, name)
    assert.ok(target, `${collection.slug}.${name} must exist`)
    const components = (target.admin as { components?: { Field?: string } } | undefined)?.components
    assert.match(String(components?.Field), /ContentDocField/, `${collection.slug}.${name} must use the TipTap editor field`)
    const beforeChange = (target.hooks as { beforeChange?: ((args: { value: unknown }) => unknown)[] } | undefined)?.beforeChange
    assert.ok(beforeChange?.length, `${collection.slug}.${name} must sanitize stored documents`)
    const sanitized = beforeChange[0]({
      value: { type: 'doc', content: [{ type: 'script', content: [{ type: 'text', text: 'alert(1)' }] }] },
    })
    assert.deepEqual(sanitized, { type: 'doc', content: [{ type: 'paragraph' }] })
    const legacy = [{ type: 'legacy-block', text: 'preserve me' }]
    assert.equal(beforeChange[0]({ value: legacy }), legacy, 'non-document JSON must pass through untouched')
    assert.equal(beforeChange[0]({ value: 'plain string' }), 'plain string')
  }
})

test('notices and FAQs can relate to lawsuits and FAQs have stable ordering', () => {
  assert.equal(field(Notices, 'lawsuit')?.type, 'relationship')
  assert.equal(field(Notices, 'featuredImage')?.relationTo, 'media')
  assert.equal(field(Notices, 'bodyMedia')?.hasMany, true)
  assert.equal(field(FAQs, 'bodyMedia')?.hasMany, true)
  assert.equal(field(Popups, 'image')?.relationTo, 'media')
  assert.equal(field(Banners, 'image')?.relationTo, 'media')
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

test('media uploads allow editors to add images while existing assets stay administrator-managed', async () => {
  const read = Media.access?.read
  const create = Media.access?.create
  const update = Media.access?.update
  const remove = Media.access?.delete
  assert.equal(typeof read, 'function')
  assert.equal(typeof create, 'function')
  assert.equal(typeof update, 'function')
  assert.equal(typeof remove, 'function')
  const admin = { id: 1, role: 'admin', _sid: 'active', sessions: [{ id: 'active', expiresAt: new Date(Date.now() + 60_000).toISOString() }] }
  const editor = { ...admin, id: 2, role: 'editor' }
  assert.equal(await create?.({ req: { user: null } } as never), false)
  assert.equal(await create?.({ req: { user: editor } } as never), true, 'content editors can upload photos while writing')
  assert.equal(await create?.({ req: { user: { ...editor, sessions: [] } } } as never), false)
  assert.equal(await create?.({ req: { user: { ...editor, role: 'unknown' } } } as never), false)
  assert.equal(await create?.({ req: { user: admin } } as never), true)
  assert.equal(await update?.({ req: { user: editor } } as never), false)
  assert.equal(await remove?.({ req: { user: admin } } as never), false, 'referenced media must not be hard-deleted')
  const upload = Media.upload as { mimeTypes?: string[]; crop?: boolean; focalPoint?: boolean; imageSizes?: { name: string; width: number; height?: number; formatOptions?: { format: string } }[] }
  assert.equal(upload.crop, false, 'admin cropping must stay disabled so stored bytes always match the WebP conversion')
  assert.equal(upload.focalPoint, false, 'focal point edits would re-save non-WebP buffers under a .webp name')
  assert.equal(MAX_MEDIA_FILE_BYTES, 10 * 1024 * 1024)
  assert.deepEqual(MEDIA_REQUEST_LIMITS, {
    abortOnLimit: true,
    requestSizeLimit: 12 * 1024 * 1024,
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  })
  assert.deepEqual(upload.mimeTypes, ['image/jpeg', 'image/png', 'image/webp'])
  assert.deepEqual(upload.imageSizes?.map(({ name, width, height }) => ({ name, width, height })), [
    { name: 'thumbnail', width: 400, height: 300 },
    { name: 'card', width: 1200, height: 630 },
    { name: 'body', width: 1600, height: undefined },
  ])
  assert.ok(upload.imageSizes?.every(({ formatOptions }) => formatOptions?.format === 'webp'))
})

test('media upload verifies image bytes and replaces client filenames with random keys', () => {
  const file = {
    name: '../../user supplied name.png',
    mimetype: 'image/png',
    data: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  }
  prepareMediaUpload({ operation: 'create', req: { file } } as never)
  assert.match(file.name, /^[0-9a-f-]{36}\.png$/)

  assert.throws(
    () => prepareMediaUpload({
      operation: 'create',
      req: { file: { ...file, name: 'fake.png', mimetype: 'image/png', data: Buffer.from('not an image') } },
    } as never),
    /valid JPEG, PNG, or WebP/,
  )
  assert.throws(
    () => prepareMediaUpload({
      operation: 'create',
      req: { file: { name: 'fake.svg', mimetype: 'image/svg+xml', data: Buffer.from('<svg/>') } },
    } as never),
    /valid JPEG, PNG, or WebP/,
  )
  const oversizedPng = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(MAX_MEDIA_FILE_BYTES)])
  assert.throws(
    () => prepareMediaUpload({
      operation: 'create',
      req: { file: { name: 'big.png', mimetype: 'image/png', data: oversizedPng } },
    } as never),
    /10 MB/,
    'buffers larger than the upload cap must be rejected even when the signature is valid',
  )
})

test('media upload rejects URL fetches that bypass file validation', () => {
  for (const operation of ['create', 'update'] as const) {
    assert.throws(
      () => prepareMediaUpload({
        operation,
        args: { data: { alt: 'remote', url: 'https://attacker.example/huge.png', filename: 'huge.png' } },
        req: {},
      } as never),
      /direct file upload/,
      `${operation} must not accept remote URL fetches`,
    )
  }
  assert.doesNotThrow(
    () => prepareMediaUpload({ operation: 'create', args: { data: { alt: 'only' } }, req: {} } as never),
    'file-less updates of non-file fields stay allowed',
  )
})

test('S3 metadata persistence after a validated upload does not require a second file', () => {
  const metadata = { filename: 'stored.webp', url: 'https://storage.example/stored.webp' }
  assert.doesNotThrow(() => prepareMediaUpload({
    operation: 'update', args: { data: metadata }, req: { context: { skipCloudStorage: true } },
  } as never))
  assert.throws(() => prepareMediaUpload({
    operation: 'create', args: { data: metadata }, req: { context: { skipCloudStorage: true } },
  } as never), /direct file upload/, 'the internal metadata flag never authorizes a file-less create')
  assert.throws(() => prepareMediaUpload({
    operation: 'update', args: { data: { ...metadata, context: { skipCloudStorage: true } } },
    req: { context: {}, query: { context: { skipCloudStorage: true } } },
  } as never), /direct file upload/, 'client data and query context cannot bypass file validation')
})

test('site settings carries the legal footer fields with admin-only updates', async () => {
  const { SiteSettings } = await import('../src/globals/SiteSettings')
  const names = SiteSettings.fields.map((f) => ('name' in f ? f.name : undefined))
  for (const field of ['legalName', 'representative', 'address', 'businessNumber', 'legalNote']) {
    assert.ok(names.includes(field), `missing legal field ${field}`)
  }
  const update = SiteSettings.access?.update as (args: never) => boolean | Promise<boolean>
  const session = (id: number, role: string) => ({
    id,
    role,
    email: `${role}@x`,
    _sid: 's1',
    sessions: [{ id: 's1', expiresAt: new Date(Date.now() + 60_000).toISOString() }],
  })
  const editor = await update({ req: { user: session(1, 'editor') } } as never)
  assert.equal(editor, false, 'editors must not change the locked footer')
  const admin = await update({ req: { user: session(2, 'admin') } } as never)
  assert.equal(admin, true)
})

test('assignee is selectable but never replaces the audit actor', async () => {
  const { Lawsuits } = await import('../src/collections/Lawsuits')
  const { Notices } = await import('../src/collections/Notices')
  const { FAQs } = await import('../src/collections/FAQs')
  for (const collection of [Lawsuits, Notices, FAQs]) {
    const assignee = field(collection, 'assignee') as { relationTo?: string; required?: boolean } | undefined
    assert.ok(assignee, `${collection.slug} must offer an assignee`)
    assert.equal(assignee.relationTo, 'users')
    assert.notEqual(assignee.required, true, '담당자 미선택 상태도 저장 가능해야 안내가 동작')
  }
})

test('all collections and globals have Korean labels and admin groups (no English names)', async () => {
  const { Users } = await import('../src/collections/Users')
  const { Lawsuits } = await import('../src/collections/Lawsuits')
  const { Notices } = await import('../src/collections/Notices')
  const { FAQs } = await import('../src/collections/FAQs')
  const { Popups } = await import('../src/collections/Popups')
  const { Banners } = await import('../src/collections/Banners')
  const { AuditLogs } = await import('../src/collections/AuditLogs')
  const { Media } = await import('../src/collections/Media')
  const { SiteSettings } = await import('../src/globals/SiteSettings')

  // Check Korean singular and plural labels
  assert.deepEqual(Users.labels, { singular: '사용자', plural: '사용자' })
  assert.deepEqual(Lawsuits.labels, { singular: '사건', plural: '사건' })
  assert.deepEqual(Notices.labels, { singular: '공지사항', plural: '공지사항' })
  assert.deepEqual(FAQs.labels, { singular: '자주 묻는 질문', plural: '자주 묻는 질문' })
  assert.deepEqual(Popups.labels, { singular: '팝업', plural: '팝업' })
  assert.deepEqual(Banners.labels, { singular: '배너', plural: '배너' })
  assert.deepEqual(AuditLogs.labels, { singular: '감사 로그', plural: '감사 로그' })
  assert.deepEqual(Media.labels, { singular: '이미지', plural: '이미지 보관함' })

  // Global label
  assert.equal(SiteSettings.label, '사이트 설정')

  // Grouping: ensure all have Korean groups to prevent default "글로벌" or ungrouped English menus
  assert.equal(Lawsuits.admin?.group, '콘텐츠')
  assert.equal(Notices.admin?.group, '콘텐츠')
  assert.equal(FAQs.admin?.group, '콘텐츠')
  assert.equal(Media.admin?.group, '콘텐츠')

  assert.equal(Popups.admin?.group, '노출 관리')
  assert.equal(Banners.admin?.group, '노출 관리')

  assert.equal(SiteSettings.admin?.group, '설정')
  assert.equal(Users.admin?.group, '설정')
  assert.equal(AuditLogs.admin?.group, '설정')
})

