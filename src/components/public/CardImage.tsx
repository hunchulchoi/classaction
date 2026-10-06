'use client'

import { useState } from 'react'

/** 대표 이미지. 로드 실패·미등록 시 안내 플레이스홀더로 대체한다. */
export function CardImage({ url, alt }: { url?: string; alt?: string }) {
  const [failed, setFailed] = useState(false)
  if (!url || failed) {
    return <div className="card-image card-image--empty" aria-hidden="true" />
  }
  return <img className="card-image" src={url} alt={alt ?? ''} loading="lazy" onError={() => setFailed(true)} />
}
