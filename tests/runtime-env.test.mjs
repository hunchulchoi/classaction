import test from 'node:test'
import assert from 'node:assert/strict'
import { readRuntimeConfig } from '../src/config/runtime-env.mjs'

const validEnv = {
  DATABASE_URL: 'postgres://classaction:local-only@localhost:5432/classaction',
  PAYLOAD_SECRET: 'unit-test-secret-that-is-long-enough-32-bytes',
  NEXT_PUBLIC_SERVER_URL: 'http://localhost:3000',
}

test('reads required database and Payload settings', () => {
  assert.deepEqual(readRuntimeConfig(validEnv), {
    databaseUrl: validEnv.DATABASE_URL,
    payloadSecret: validEnv.PAYLOAD_SECRET,
    publicServerUrl: validEnv.NEXT_PUBLIC_SERVER_URL,
  })
})

test('rejects missing required settings without printing secret values', () => {
  assert.throws(
    () => readRuntimeConfig({ PAYLOAD_SECRET: validEnv.PAYLOAD_SECRET }),
    (error) => {
      assert.match(error.message, /DATABASE_URL/)
      assert.doesNotMatch(error.message, new RegExp(validEnv.PAYLOAD_SECRET))
      return true
    },
  )
})

test('rejects non-PostgreSQL URLs and short Payload secrets', () => {
  assert.throws(
    () => readRuntimeConfig({ ...validEnv, DATABASE_URL: 'mysql://localhost/classaction' }),
    /postgres/i,
  )
  assert.throws(
    () => readRuntimeConfig({ ...validEnv, PAYLOAD_SECRET: 'short' }),
    /32/,
  )
})
