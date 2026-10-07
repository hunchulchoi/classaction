import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Suspense } from 'react'
import { Overlays } from '@/components/public/Overlays'
import { siteUrl } from '@/lawsuits/site'
import './styles.css'
import '@/components/public/case-detail.css'
import '@/components/public/notice-board.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: '집단소송센터 | 법무법인 지향',
  description: '법무법인 지향 집단소송 안내',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icon.png', type: 'image/png', sizes: '64x64' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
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
