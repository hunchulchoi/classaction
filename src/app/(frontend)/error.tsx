'use client'

export default function FrontendError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="home-shell">
      <section className="empty-state" role="alert">
        <h2>사건 목록을 불러오지 못했습니다</h2>
        <p>일시적인 문제일 수 있습니다. 잠시 후 다시 시도해 주세요.</p>
        <button type="button" onClick={reset}>
          다시 시도
        </button>
      </section>
    </main>
  )
}
