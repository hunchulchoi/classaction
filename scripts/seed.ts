import nextEnv from '@next/env'
import { getPayload } from 'payload'

nextEnv.loadEnvConfig(process.cwd())
const { default: config } = await import('../src/payload.config')

const payload = await getPayload({ config })

try {
  const settings = await payload.findGlobal({ slug: 'site-settings', overrideAccess: true })
  if (!settings.id) {
    await payload.updateGlobal({
      slug: 'site-settings',
      overrideAccess: true,
      data: {
        siteTitle: '집단소송센터',
        mainCtaEnabled: true,
        mainCtaLabel: '참여 신청하기',
        bannerDisplayLimit: 3,
      },
    })
  }
} finally {
  await payload.destroy()
}

process.exit(0)
