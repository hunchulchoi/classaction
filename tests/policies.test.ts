import assert from 'node:assert/strict'
import test from 'node:test'

test('anonymous readers cannot request draft versions over REST', async () => {
  const { canReadPublicOrAuthenticated } = await import('../src/policies/content-policies.mjs')
  const draftReq = { user: null, query: { draft: 'true' } }
  const result = canReadPublicOrAuthenticated({ req: draftReq } as never)
  assert.equal(result, false, 'draft=true must be denied for anonymous requests')
  const anon = canReadPublicOrAuthenticated({ req: { user: null, query: {} } } as never)
  assert.notEqual(anon, false, 'normal anonymous reads still allowed')
})
