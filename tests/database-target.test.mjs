import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('development environment example points to the shared PostgreSQL host', async () => {
  const example = await readFile(new URL('../.env.example', import.meta.url), 'utf8')
  const databaseUrl = example.match(/^DATABASE_URL=(.+)$/m)?.[1]

  assert.ok(databaseUrl, 'DATABASE_URL must be documented')
  assert.equal(new URL(databaseUrl).hostname, 'dev.devfor.link')
})
