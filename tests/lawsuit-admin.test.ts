import assert from 'node:assert/strict'
import test from 'node:test'
import { flattenAllFields } from 'payload'
import { Lawsuits } from '../src/collections/Lawsuits'
import { ensureUniqueSlug, stampPublishedAt } from '../src/hooks/lawsuit-admin'

const field = (name: string) => flattenAllFields({ fields: Lawsuits.fields }).find((f) => f.name === name) as Record<string, unknown>

test('lawsuit exposes a required category with the agreed options', () => {
  const category = field('category')
  assert.ok(category, 'category field must exist')
  assert.equal(category.type, 'select')
  assert.equal(category.required, true)
  const values = (category.options as { value: string }[]).map((o) => o.value)
  for (const v of ['securities', 'derivative', 'consumer', 'privacy', 'etc']) {
    assert.ok(values.includes(v), `missing category ${v}`)
  }
})

test('recruitment period rejects a start after the deadline in Korean', () => {
  const start = field('recruitmentStart')
  const deadline = field('recruitmentDeadline')
  assert.ok(start, '모집 시작일 field must exist')
  const validate = deadline.validate as (value: unknown, args: { data: Record<string, unknown> }) => string | true
  assert.equal(
    validate('2026-10-01T00:00:00.000Z', { data: { recruitmentStart: '2026-10-06T00:00:00.000Z' } }),
    '모집 시작일이 마감일보다 늦을 수 없습니다.',
  )
  assert.equal(validate('2026-10-06T15:00:00.000Z', { data: { recruitmentStart: '2026-10-01T00:00:00.000Z' } }), true)
  assert.equal(validate(undefined, { data: {} }), true, 'empty deadline stays optional')
})

test('slug accepts URL-safe values and rejects the rest in Korean', () => {
  const slug = field('slug')
  const validate = slug.validate as (value: unknown) => string | true
  assert.equal(validate('coupang-privacy-2026'), true)
  assert.equal(validate('case-123'), true)
  for (const bad of ['UPPER', '한글 슬러그', 'a..b', 'case_x']) {
    assert.match(validate(bad) as string, /주소|하이픈/, `${bad} must be rejected`)
  }
})

test('ensureUniqueSlug normalizes input and reports duplicates in Korean', async () => {
  const find = async (_args: { where: unknown }) => ({ docs: [{ id: 9 }] })
  await assert.rejects(
    ensureUniqueSlug({ data: { slug: 'Taken-Slug ' }, originalDoc: { id: 1 }, req: { payload: { find } } } as never),
    (err: Error & { data?: { errors?: { message: string }[] }; status?: number }) => {
      assert.equal(err.status, 400)
      assert.match(err.data?.errors?.[0]?.message ?? '', /이미 사용 중/)
      return true
    },
  )
  const data = { slug: ' New-Slug ' } as Record<string, unknown>
  const result = await ensureUniqueSlug({ data, originalDoc: { id: 1 }, req: { payload: { find: async () => ({ docs: [] }) } } } as never)
  assert.equal(result.slug, 'new-slug', 'slug is trimmed and lowercased')
})

test('a title-only draft receives a URL-safe address for Korean and English titles', async () => {
  const seen = new Set<string>()
  for (const title of ['쿠팡 개인정보 유출 집단소송', 'Coupang Privacy Class Action', 'Coupang Privacy Class Action', 'An Extremely Long Case Title '.repeat(20)]) {
    let queriedSlug = ''
    const find = async (args: { where: { and: { slug: { equals: string } }[] } }) => {
      queriedSlug = args.where.and[0].slug.equals
      return { docs: [] }
    }
    const result = await ensureUniqueSlug({ data: { title }, req: { payload: { find } } } as never)
    assert.match(result.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.match(result.slug, /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    assert.equal(queriedSlug, result.slug, 'generated addresses also use the existing uniqueness check')
    assert.ok(result.slug.length <= 85, 'long titles must not become long public addresses')
    assert.ok(!seen.has(result.slug), 'repeated titles must receive independent addresses')
    seen.add(result.slug)
    if (title === 'Coupang Privacy Class Action') assert.ok(result.slug.startsWith('coupang-privacy-class-action-'))
  }
})

test('title edits and blank address inputs preserve the existing public address', async () => {
  const find = async () => { throw new Error('preserving a stored address must not generate or query a new address') }
  const originalDoc = { id: 1, slug: 'existing-public-address' }
  const titleOnly = await ensureUniqueSlug({ data: { title: '변경된 사건 제목' }, originalDoc, req: { payload: { find } } } as never)
  assert.equal('slug' in titleOnly, false, 'a partial title update does not write the address')
  for (const slug of ['', '   ', null]) {
    const result = await ensureUniqueSlug({ data: { title: '변경된 사건 제목', slug }, originalDoc, req: { payload: { find } } } as never)
    assert.equal(result.slug, originalDoc.slug, 'clearing the address cannot break an existing public link')
  }
})

test('empty autosaved drafts do not create meaningless addresses', async () => {
  const find = async () => { throw new Error('an untitled draft must not query addresses') }
  for (const data of [{}, { title: '' }, { title: '   ', slug: '' }]) {
    const result = await ensureUniqueSlug({ data, req: { payload: { find } } } as never)
    assert.deepEqual(result, data)
    assert.ok(!result.slug)
  }
})

test('a generated address retries an unexpected collision while manual duplicates still report an error', async () => {
  const candidates: string[] = []
  const find = async (args: { where: { and: { slug: { equals: string } }[] } }) => {
    candidates.push(args.where.and[0].slug.equals)
    return { docs: candidates.length === 1 ? [{ id: 9 }] : [] }
  }
  const result = await ensureUniqueSlug({ data: { title: '새 사건' }, req: { payload: { find } } } as never)
  assert.equal(candidates.length, 2)
  assert.notEqual(candidates[0], candidates[1])
  assert.equal(result.slug, candidates[1])
})

test('public address generation and uniqueness checks use the attached lawsuit or notice collection', async () => {
  for (const slug of ['lawsuits', 'notices']) {
    const queriedCollections: string[] = []
    const find = async (args: { collection: string }) => {
      queriedCollections.push(args.collection)
      return { docs: [] }
    }
    const req = { payload: { find } }
    const generated = await ensureUniqueSlug({ data: { title: '개인정보 유출 안내' }, collection: { slug }, req } as never)
    assert.match(generated.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    const manual = await ensureUniqueSlug({ data: { slug: ' Manual-Address ' }, collection: { slug }, req } as never)
    assert.equal(manual.slug, 'manual-address')
    assert.deepEqual(queriedCollections, [slug, slug], 'a notice must never check lawsuit addresses for duplicates')
  }
})

test('stampPublishedAt sets the publish instant once', () => {
  const data: Record<string, unknown> = { publicationStatus: 'published' }
  const out = stampPublishedAt({ data, originalDoc: { publishedAt: null } } as never) as Record<string, unknown>
  assert.ok(out.publishedAt, 'first publish stamps the time')
  const existing = stampPublishedAt({ data: { publicationStatus: 'published' }, originalDoc: { publishedAt: '2026-01-01T00:00:00Z' } } as never)
  assert.equal('publishedAt' in existing, false, 're-publish keeps the original stamp')
  const draft = stampPublishedAt({ data: { publicationStatus: 'draft' }, originalDoc: {} } as never)
  assert.equal('publishedAt' in draft, false)
})

test('admin list supports search and the agreed columns', () => {
  const admin = Lawsuits.admin as { listSearchableFields?: string[]; defaultColumns?: string[] }
  for (const col of ['title', 'category', 'recruitmentStatus', 'publicationStatus']) {
    assert.ok(admin.defaultColumns?.includes(col), `missing column ${col}`)
  }
  assert.ok(admin.listSearchableFields?.includes('title') && admin.listSearchableFields.includes('slug'))
})
