import { getPayload } from 'payload'
import { SiteHeader } from '@/components/public/SiteHeader'
import { FeaturedLawsuits } from '@/components/public/FeaturedLawsuits'
import { SiteFooter } from '@/components/public/SiteFooter'
import { CtaBar } from '@/components/public/CtaBar'
import config from '@/payload.config'
import { comparePublicLawsuits } from '@/recruitment/status'
import { PAGE_SIZE, filterLawsuits, parseLawsuitFilters, type PublicLawsuitDoc } from '@/lawsuits/public'
import { toFeaturedLawsuit } from '@/lawsuits/featured'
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
  const publicDocs = result.docs as unknown as PublicLawsuitDoc[]
  const featured = [...publicDocs].filter((doc) => doc.recruitmentStatus === 'recruiting').sort((a, b) => comparePublicLawsuits(a, b, now))
  const filtered = filterLawsuits(publicDocs, filters)
  const sorted = [...filtered].sort((a, b) => comparePublicLawsuits(a, b, now))
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(filters.page, pages)
  const items = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const filteredOut = result.docs.length > 0 && items.length === 0

  return (
    <main className="home-shell" id="main-content">
      <SiteHeader />
      <div className="portal-content">
        <FeaturedLawsuits lawsuits={featured.map(toFeaturedLawsuit)} />
        <section className="dashboard-intro" aria-labelledby="page-title">
          <h1 className="page-title" id="page-title">진행중인 집단소송</h1>
          <p className="page-sub">카드를 선택하면 소송 안내·공지사항·FAQ를 볼 수 있습니다.</p>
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
      </div>
      <CtaBar />
      <SiteFooter />
    </main>
  )
}
