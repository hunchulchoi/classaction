'use client'

import { useState } from 'react'

/** 대표 이미지. 로드 실패·미등록 시 안내 플레이스홀더로 대체한다. */
export function CardImage({ url, alt }: { url?: string; alt?: string }) {
  const [failedUrl, setFailedUrl] = useState<string>()
  const failed = !!url && failedUrl === url
  if (!url || failed) {
    return (
      <div className="card-image card-image--empty" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="8.5" cy="10" r="1.4" fill="currentColor" />
          <path d="M21 15.5l-5-5-4 4-3-3-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{failed ? '이미지를 불러올 수 없습니다' : '관련 이미지'}</span>
      </div>
    )
  }
  return <img className="card-image" src={url} alt={alt ?? ''} loading="lazy" onError={() => setFailedUrl(url)} />
}
