'use client'

import { useState } from 'react'

export interface BannerDoc {
  id: number | string
  title: string
  body?: string | null
  imageUrl?: string | null
  destinationUrl?: string | null
}

/** 플로팅 배너 (UI-203): 순서·개수는 서버가 정하고, 접기/펼치기만 클라이언트가 담당. */
export function FloatingBanners({ banners }: { banners: BannerDoc[] }) {
  const [collapsed, setCollapsed] = useState(false)
  if (!banners.length) return null

  if (collapsed) {
    return (
      <button type="button" className="banner-collapsed" aria-expanded="false" onClick={() => setCollapsed(false)}>
        배너 {banners.length}개 펼치기
      </button>
    )
  }

  return (
    <aside className="banner-stack" aria-label="안내 배너">
      <button type="button" className="banner-collapse" aria-expanded="true" onClick={() => setCollapsed(true)}>
        접기
      </button>
      <ul className="banner-list">
        {banners.map((banner) => (
          <li key={banner.id} className="banner-item">
            {banner.imageUrl ? <img src={banner.imageUrl} alt="" className="banner-image" /> : null}
            <div className="banner-text">
              <p className="banner-title">{banner.title}</p>
              {banner.body ? <p className="banner-body">{banner.body}</p> : null}
            </div>
            {banner.destinationUrl ? (
              <a className="banner-link" href={banner.destinationUrl} target="_blank" rel="noopener noreferrer">
                이동
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </aside>
  )
}
