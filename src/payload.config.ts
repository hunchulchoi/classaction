import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { Users } from './collections/Users'
import { readRuntimeConfig } from './config/runtime-env.mjs'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const runtime = readRuntimeConfig()

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [Users],
  editor: lexicalEditor(),
  secret: runtime.payloadSecret,
  serverURL: runtime.publicServerUrl,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: { connectionString: runtime.databaseUrl },
  }),
})
