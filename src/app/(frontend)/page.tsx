import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="home-shell">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="집단소송센터 홈">
          법무법인 지향 <span>집단소송센터</span>
        </Link>
        <Link className="admin-link" href="/admin/login">관리자</Link>
      </header>
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">CLASS ACTION CENTER</p>
        <h1 id="page-title">사건 소식과 진행 상황을 확인하세요</h1>
        <p>현재 등록된 사건 안내를 준비하고 있습니다.</p>
      </section>
      <section className="empty-state" aria-live="polite">
        <h2>등록된 사건이 없습니다</h2>
        <p>새 소식은 준비되는 대로 이곳에서 안내해 드리겠습니다.</p>
      </section>
      <footer className="site-footer">법무법인 지향 · 집단소송센터</footer>
    </main>
  )
}
