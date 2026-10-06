import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Suspense } from 'react'
import { Overlays } from '@/components/public/Overlays'
import { siteUrl } from '@/lawsuits/site'
import './styles.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: '집단소송센터 | 법무법인 지향',
  description: '법무법인 지향 집단소송 안내',
}

export default function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <a className="skip-link" href="#main-content">본문 바로가기</a>
        {children}
        <Suspense fallback={null}>
          <Overlays />
        </Suspense>
      </body>
    </html>
  )
}
