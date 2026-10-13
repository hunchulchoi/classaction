import Link from 'next/link'
import { HeaderSearch } from './HeaderSearch'
import { DemoNotice } from './DemoNotice'

import { maskAddress, maskPhone } from '@/utils/masking'

export interface SiteHeaderProps {
  active?: 'lawsuits' | 'notices' | 'search'
  address?: string | null
  contactPhone?: string | null
  legalName?: string | null
  maskDemoData?: boolean
}

export function SiteHeaderView({
  active = 'lawsuits',
  address,
  contactPhone,
  legalName,
  maskDemoData = false,
}: SiteHeaderProps) {
  const displayAddress = maskDemoData ? maskAddress(address) : address
  const displayPhone = maskDemoData ? maskPhone(contactPhone) : contactPhone
  const contact = [displayAddress, displayPhone ? `T. ${displayPhone}` : undefined].filter(Boolean).join(' · ')
  return (
    <header className="site-header">
      <DemoNotice placement="header" />
      <div className="top-bar">
        <div className="header-inner">{contact || `${legalName || '법무법인 지향'} · 집단소송포털`}</div>
      </div>
      <div className="brand-row header-inner">
        <Link className="brand-link" href="/" aria-label="집단소송포털 홈">
          <img className="brand-logo" src="/images/brand/jihyanglaw-logo.png" alt="법무법인 지향" width={200} height={51} />
          <span className="brand-text">집단소송포털</span>
        </Link>
        <HeaderSearch />
      </div>
      <div className="menu-row">
        <div className="header-inner menu-inner">
          <nav className="menu-list" aria-label="주 메뉴">
            <Link className={`menu-link${active === 'lawsuits' ? ' active' : ''}`} href="/" aria-current={active === 'lawsuits' ? 'page' : undefined}>집단소송</Link>
            <Link className={`menu-link${active === 'notices' ? ' active' : ''}`} href="/notices" aria-current={active === 'notices' ? 'page' : undefined}>공지사항</Link>
            <a className="menu-link" href="https://www.jihyanglaw.com/" target="_blank" rel="noopener noreferrer">법무법인 지향 ↗</a>
          </nav>
          <div className="admin-actions">
            <a className="menu-demo-login-btn" href="/api/demo-login" title="원클릭 데모 관리자 로그인">
              ⚡ 데모 관리자 로그인
            </a>
            <Link className="menu-admin-link" href="/admin/login">관리자</Link>
          </div>
        </div>
      </div>
    </header>
  )
}
