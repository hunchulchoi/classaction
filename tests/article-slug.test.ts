import assert from 'node:assert/strict'
import test from 'node:test'
import { validateArticleSlug } from '../src/collections/fields/articleSlug'

test('writers can publish a titled article without entering its generated address', () => {
  assert.equal(validateArticleSlug('', { data: { title: '집단 소송 안내' } }), true)
  assert.equal(validateArticleSlug(null, { data: { title: '새 공지' } }), true)
  assert.notEqual(validateArticleSlug('', { data: { title: '  ' } }), true)
})

test('manual public addresses still require URL-safe characters', () => {
  assert.equal(validateArticleSlug('privacy-2026', { data: {} }), true)
  for (const value of ['한글 주소', 'https://example.com', '../case', 'space slug']) {
    assert.notEqual(validateArticleSlug(value, { data: { title: '제목' } }), true)
  }
})
