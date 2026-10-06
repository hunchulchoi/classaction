import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="home-shell" id="main-content">
      <section className="empty-state">
        <h2>찾으시는 페이지가 없습니다</h2>
        <p>주소가 바뀌었거나 삭제된 페이지일 수 있습니다.</p>
        <p>
          <Link href="/" className="cta-text-link">사건 목록으로 이동</Link>
        </p>
      </section>
    </main>
  )
}
