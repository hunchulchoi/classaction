import { getPayload } from 'payload'
import config from '@/payload.config'
import { SiteHeaderView, type SiteHeaderProps } from './SiteHeaderView'

export async function SiteHeader({ active }: Pick<SiteHeaderProps, 'active'>) {
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'site-settings', overrideAccess: true }).catch(() => undefined)
  return (
    <SiteHeaderView
      active={active}
      address={settings?.address}
      contactPhone={settings?.contactPhone}
      legalName={settings?.legalName}
      maskDemoData={true}
    />
  )
}
