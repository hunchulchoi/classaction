import assert from 'node:assert/strict'
import test from 'node:test'
import { GET } from '../src/app/(frontend)/api/health/route'

test('GET /api/health returns 200 ok for container liveness checks', async () => {
  const response = await GET()
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'application/json')
  assert.deepEqual(await response.json(), { status: 'ok' })
})
