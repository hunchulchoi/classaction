import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './styles.css'

export const metadata: Metadata = {
  title: '집단소송센터 | 법무법인 지향',
  description: '법무법인 지향 집단소송 안내',
}

export default function FrontendLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
