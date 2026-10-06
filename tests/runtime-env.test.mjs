import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMinioPublicFileURL, readMinioConfig, readRuntimeConfig } from '../src/config/runtime-env.mjs'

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

test('reads MinIO S3 endpoint, public URL and credentials without exposing the secret', () => {
  const storage = readMinioConfig({
    MINIO_ENDPOINT: 'http://127.0.0.1:9000',
    MINIO_PUBLIC_URL: 'https://media.example.test/classaction-media',
    MINIO_BUCKET: 'classaction-media',
    MINIO_ACCESS_KEY: 'local-user',
    MINIO_SECRET_KEY: 'local-secret-key',
  })
  assert.deepEqual(storage, {
    endpoint: 'http://127.0.0.1:9000',
    publicURL: 'https://media.example.test/classaction-media',
    bucket: 'classaction-media',
    accessKey: 'local-user',
    secretKey: 'local-secret-key',
    forcePathStyle: true,
  })
})

test('rejects partial MinIO configuration without printing credential values', () => {
  assert.throws(
    () => readMinioConfig({ MINIO_ENDPOINT: 'http://minio:9000', MINIO_ACCESS_KEY: 'private-access-key' }),
    (error) => {
      assert.match(error.message, /MINIO_PUBLIC_URL/)
      assert.doesNotMatch(error.message, /private-access-key/)
      return true
    },
  )
})

test('rejects MinIO URLs that carry embedded credentials', () => {
  const base = {
    MINIO_ENDPOINT: 'http://127.0.0.1:9000',
    MINIO_PUBLIC_URL: 'https://media.example.test',
    MINIO_BUCKET: 'classaction-media',
    MINIO_ACCESS_KEY: 'local-user',
    MINIO_SECRET_KEY: 'local-secret-key',
  }
  for (const key of ['MINIO_ENDPOINT', 'MINIO_PUBLIC_URL']) {
    assert.throws(
      () => readMinioConfig({ ...base, [key]: 'https://media-user:media-secret@media.example.test' }),
      (error) => {
        assert.match(error.message, new RegExp(key))
        assert.doesNotMatch(error.message, /media-secret/)
        return true
      },
      `${key} must not accept userinfo credentials`,
    )
  }
})

test('builds stable public MinIO URLs with encoded filenames', () => {
  const storage = readMinioConfig({
    MINIO_ENDPOINT: 'http://127.0.0.1:9000',
    MINIO_PUBLIC_URL: 'https://media.example.test',
    MINIO_BUCKET: 'classaction-media',
    MINIO_ACCESS_KEY: 'local-user',
    MINIO_SECRET_KEY: 'local-secret-key',
  })
  assert.equal(
    buildMinioPublicFileURL(storage, { prefix: 'media', filename: 'bad name.png' }),
    'https://media.example.test/classaction-media/media/bad%20name.png',
  )
})
