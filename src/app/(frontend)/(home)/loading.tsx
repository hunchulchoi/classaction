export default function Loading() {
  return (
    <main className="home-shell">
      <section className="empty-state" aria-busy="true" aria-label="사건 목록을 불러오는 중">
        <h2>사건 목록을 불러오고 있습니다</h2>
        <p>잠시만 기다려 주세요.</p>
      </section>
    </main>
  )
}
