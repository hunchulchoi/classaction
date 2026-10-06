import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { Users } from './collections/Users'
import { Lawsuits } from './collections/Lawsuits'
import { Notices } from './collections/Notices'
import { FAQs } from './collections/FAQs'
import { Popups } from './collections/Popups'
import { Banners } from './collections/Banners'
import { AuditLogs } from './collections/AuditLogs'
import { SiteSettings } from './globals/SiteSettings'
import { readRuntimeConfig } from './config/runtime-env.mjs'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const runtime = readRuntimeConfig()

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [Users, Lawsuits, Notices, FAQs, Popups, Banners, AuditLogs],
  editor: lexicalEditor(),
  globals: [SiteSettings],
  secret: runtime.payloadSecret,
  serverURL: runtime.publicServerUrl,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: { connectionString: runtime.databaseUrl },
    migrationDir: path.resolve(dirname, 'migrations'),
    push: false,
  }),
})
