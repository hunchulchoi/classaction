import type { Metadata } from 'next'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { SiteHeader } from '@/components/public/SiteHeader'
import { SiteFooter } from '@/components/public/SiteFooter'
import { NoticeBoard } from '@/components/public/NoticeBoard'
import { loadNoticeBoard, parseNoticeBoardFilters } from '@/notices/board'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: '공지사항 | 집단소송센터' }

export default async function NoticeBoardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseNoticeBoardFilters(await searchParams)
  const payload = await getPayload({ config })
  const board = await loadNoticeBoard(payload, filters, new Date())
  return (
    <main className="case-shell" id="main-content">
      <SiteHeader active="notices" />
      <NoticeBoard {...board} filters={filters} />
      <SiteFooter />
    </main>
  )
}
