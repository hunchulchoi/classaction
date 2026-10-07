import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { ko } from '@payloadcms/translations/languages/ko'
import { s3Storage } from '@payloadcms/storage-s3'
import sharp from 'sharp'
import { Users } from './collections/Users'
import { Lawsuits } from './collections/Lawsuits'
import { Notices } from './collections/Notices'
import { FAQs } from './collections/FAQs'
import { Popups } from './collections/Popups'
import { Banners } from './collections/Banners'
import { AuditLogs } from './collections/AuditLogs'
import { Media, MEDIA_REQUEST_LIMITS } from './collections/Media'
import { SiteSettings } from './globals/SiteSettings'
import { closeExpiredRecruitmentTask } from './jobs/close-expired-recruitment'
import { buildMinioPublicFileURL, readMinioConfig, readRuntimeConfig } from './config/runtime-env.mjs'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const runtime = readRuntimeConfig()
const minio = readMinioConfig()

export default buildConfig({
  i18n: { supportedLanguages: { ko }, fallbackLanguage: 'ko' },
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      afterLogin: ['@/components/admin/DemoLoginButton#DemoLoginButton'],
    },
  },
  collections: [Users, Lawsuits, Notices, FAQs, Popups, Banners, AuditLogs, Media],
  editor: lexicalEditor(),
  globals: [SiteSettings],
  plugins: [
    s3Storage({
      enabled: true,
      collections: {
        media: {
          prefix: 'media',
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) => buildMinioPublicFileURL(minio, { filename, prefix }),
        },
      },
      bucket: minio.bucket,
      config: {
        credentials: {
          accessKeyId: minio.accessKey,
          secretAccessKey: minio.secretKey,
        },
        region: 'us-east-1',
        endpoint: minio.endpoint,
        forcePathStyle: minio.forcePathStyle,
      },
    }),
  ],
  upload: MEDIA_REQUEST_LIMITS,
  jobs: {
    tasks: [closeExpiredRecruitmentTask],
    autoRun: [{ cron: '* * * * *', allQueues: true }],
  },
  sharp,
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
