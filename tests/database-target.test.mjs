import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('development environment example points to the shared PostgreSQL host', async () => {
  const example = await readFile(new URL('../.env.example', import.meta.url), 'utf8')
  const databaseUrl = example.match(/^DATABASE_URL=(.+)$/m)?.[1]

  assert.ok(databaseUrl, 'DATABASE_URL must be documented')
  const parsed = new URL(databaseUrl)
  assert.equal(parsed.hostname, 'dev.devfor.link')
  assert.equal(parsed.pathname, '/classaction')
})
