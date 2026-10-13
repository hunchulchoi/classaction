import { DemoNotice } from './DemoNotice'
import {
  maskAddress,
  maskBusinessNumber,
  maskName,
  maskPhone,
  maskText,
} from '@/utils/masking'

export interface SiteFooterProps {
  settings?: {
    legalName?: string | null
    representative?: string | null
    address?: string | null
    contactPhone?: string | null
    businessNumber?: string | null
    legalNote?: string | null
  } | null
  maskDemoData?: boolean
}

export function SiteFooterView({ settings, maskDemoData = true }: SiteFooterProps) {
  const representative = maskDemoData ? maskName(settings?.representative) : settings?.representative
  const address = maskDemoData ? maskAddress(settings?.address) : settings?.address
  const phone = maskDemoData ? maskPhone(settings?.contactPhone) : settings?.contactPhone
  const businessNumber = maskDemoData ? maskBusinessNumber(settings?.businessNumber) : settings?.businessNumber
  const legalNote = maskDemoData ? maskText(settings?.legalNote) : settings?.legalNote

  const items = [
    settings?.legalName,
    representative ? `대표변호사 ${representative}` : undefined,
    address,
    phone ? `대표전화 ${phone}` : undefined,
    businessNumber ? `사업자등록번호 ${businessNumber}` : undefined,
  ].filter(Boolean)

  return (
    <footer className="site-footer">
      <DemoNotice placement="footer" />
      {items.length > 0 ? <p className="legal-line">{items.join(' · ')}</p> : null}
      {legalNote ? <p className="legal-note">{legalNote}</p> : null}
      <p>{settings?.legalName ?? '법무법인 지향'} · 집단소송센터</p>
    </footer>
  )
}
