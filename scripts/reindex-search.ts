import type { Payload } from 'payload'
import { reindexSearch } from '../src/search/reindex'
import { createReindexWriter } from '../src/search/reindex-writer'
import { prepareReindexConfig, prepareReindexDatabase } from '../src/search/reindex-runtime'

// Environment must be injected by the operator. Never load .env or log raw errors.
let payload: Payload | undefined
let stage = 'configuration'
try {
  const index = process.env.OPENSEARCH_INDEX ?? 'classaction-content'
  const writer = createReindexWriter(process.env.OPENSEARCH_URL ?? '', index)
  if (process.env.PAYLOAD_DROP_DATABASE === 'true') throw new Error('Unsafe database option')
  stage = 'initialization'
  const [{ getPayload }, { default: configPromise }, { ensureSearchIndex }] = await Promise.all([
    import('payload'), import('../src/payload.config'), import('../src/search/index'),
  ])
  const config = await configPromise
  prepareReindexConfig(config)
  payload = await getPayload({ config, disableDBConnect: true, disableOnInit: true, cron: false })
  // Payload postgres connect can create databases/extensions or run migrations: disable all.
  prepareReindexDatabase(payload.db)
  await payload.db.connect!()
  stage = 'index setup'
  await ensureSearchIndex()
  stage = 'rebuild and refresh'
  const source = payload
  const result = await reindexSearch({ async find(args) {
    const result = await source.find(args)
    return { docs: result.docs.map((doc) => ({ ...doc })), hasNextPage: result.hasNextPage }
  } }, writer)
  console.log(`Search reindex complete: indexed=${result.indexed}, skipped=${result.skipped}, refreshed=true`)
} catch {
  console.error(`Search reindex failed (${stage}); completion is not confirmed.`)
  process.exitCode = 1
} finally {
  try {
    await payload?.destroy()
  } catch {
    console.error('Search reindex failed (cleanup).')
    process.exitCode = 1
  }
}
process.exit(process.exitCode ?? 0)
