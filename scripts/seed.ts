import nextEnv from '@next/env'
import { getPayload } from 'payload'
import { seedJihyangData } from '../src/seed/jihyang-data'

nextEnv.loadEnvConfig(process.cwd())
const { default: config } = await import('../src/payload.config')

const payload = await getPayload({ config })

try {
  console.log('Seeding Jihyang data into Payload CMS...')
  const result = await seedJihyangData(payload)
  console.log('Seed completed successfully:', result)
} catch (error) {
  console.error('Failed to seed Jihyang data:', error)
  process.exitCode = 1
} finally {
  await payload.destroy()
}

process.exit(process.exitCode ?? 0)
