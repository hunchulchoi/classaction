import assert from 'node:assert/strict'
import test from 'node:test'
import { Lawsuits } from '../src/collections/Lawsuits'
import { ensureUniqueSlug, stampPublishedAt } from '../src/hooks/lawsuit-admin'

const field = (name: string) => Lawsuits.fields.find((f) => 'name' in f && f.name === name) as Record<string, unknown>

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
