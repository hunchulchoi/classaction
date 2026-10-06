import Link from 'next/link'
import { getPayload } from 'payload'
import { SiteFooter } from '@/components/public/SiteFooter'
import { CtaBar } from '@/components/public/CtaBar'
import config from '@/payload.config'
import { comparePublicLawsuits } from '@/recruitment/status'
import { PAGE_SIZE, filterLawsuits, parseLawsuitFilters, type PublicLawsuitDoc } from '@/lawsuits/public'
import { LawsuitCard } from '@/components/public/LawsuitCard'
import { LawsuitFilterBar } from '@/components/public/LawsuitFilterBar'
import { Pagination } from '@/components/public/Pagination'

export const dynamic = 'force-dynamic'

export default async function HomePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseLawsuitFilters(await searchParams)

  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'lawsuits',
    where: { and: [{ publicationStatus: { equals: 'published' } }, { deletedAt: { exists: false } }] },
    depth: 1,
    limit: 200,
    overrideAccess: true,
  })

  const now = new Date()
  const filtered = filterLawsuits(result.docs as unknown as PublicLawsuitDoc[], filters)
  const sorted = [...filtered].sort((a, b) => comparePublicLawsuits(a, b, now))
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(filters.page, pages)
  const items = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const filteredOut = result.docs.length > 0 && items.length === 0

  return (
    <main className="home-shell" id="main-content">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="집단소송센터 홈">
          법무법인 지향 <span>집단소송센터</span>
        </Link>
        <Link className="admin-link" href="/admin/login">관리자</Link>
      </header>
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">CLASS ACTION CENTER</p>
        <h1 id="page-title">사건 소식과 진행 상황을 확인하세요</h1>
        <p>모집 중이거나 진행 중인 집단소송을 확인하고 참여 방법을 안내받으세요.</p>
      </section>
      <LawsuitFilterBar category={filters.category} status={filters.status} />
      {items.length > 0 ? (
        <ul className="case-grid">
          {items.map((lawsuit) => (
            <li key={lawsuit.id}>
              <LawsuitCard lawsuit={lawsuit} />
            </li>
          ))}
        </ul>
      ) : (
        <section className="empty-state" aria-live="polite">
          <h2>{filteredOut ? '조건에 맞는 사건이 없습니다' : '등록된 사건이 없습니다'}</h2>
          <p>{filteredOut ? '필터를 바꾸거나 전체 목록을 확인해 보세요.' : '새 소식은 준비되는 대로 이곳에서 안내해 드리겠습니다.'}</p>
        </section>
      )}
      <Pagination page={page} pages={pages} filters={filters} />
      <CtaBar />
      <SiteFooter />
    </main>
  )
}
