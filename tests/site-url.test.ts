import assert from 'node:assert/strict'
import test from 'node:test'
import { siteUrl } from '../src/lawsuits/site'

test('site URL prefers configured canonical host and never falls back to localhost in production', () => {
  assert.equal(siteUrl({ NODE_ENV: 'production', NEXT_PUBLIC_SERVER_URL: 'https://classaction.devfor.link/' }), 'https://classaction.devfor.link')
  assert.equal(siteUrl({ NODE_ENV: 'production' }, new Headers({ host: 'classaction.devfor.link', 'x-forwarded-proto': 'https' })), 'https://classaction.devfor.link')
  assert.throws(() => siteUrl({ NODE_ENV: 'production' }), /NEXT_PUBLIC_SERVER_URL/)
  assert.equal(siteUrl({ NODE_ENV: 'development' }), 'http://localhost:3000')
})
