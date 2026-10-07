'use client'

import { useEffect, useState } from 'react'

export interface BannerDoc {
  id: number | string
  title: string
  body?: string | null
  imageUrl?: string | null
  destinationUrl?: string | null
}

function BannerThumb({ src, alt }: { src?: string | null; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const isFailed = Boolean(src && failedSrc === src)

  if (src && !isFailed) {
    return (
      <img
        key={src}
        ref={(el) => {
          if (el && el.complete && el.naturalWidth === 0) {
            setFailedSrc(src)
          }
        }}
        className="floating-banner-item-img"
        src={src}
        alt={alt}
        onError={() => setFailedSrc(src)}
      />
    )
  }
  return (
    <div className="floating-banner-item-img-ph" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="8.5" cy="10" r="1.4" fill="currentColor" />
        <path d="M21 15.5l-5-5-4 4-3-3-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

/** 플로팅 배너 (UI-203): 프로토타입 레퍼런스 규격 맞춤 — 접기/펼치기 및 이미지 지원 */
export function FloatingBanners({ banners, initiallyCollapsed = true }: { banners: BannerDoc[]; initiallyCollapsed?: boolean }) {
  const [collapsed, setCollapsed] = useState(initiallyCollapsed)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 801px)')
    const sync = () => setCollapsed(!media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  if (!banners.length) return null

  return (
    <div className={`floating-banner${collapsed ? ' is-collapsed' : ''}`} aria-label="안내 배너">
      <button
        type="button"
        className="floating-banner-toggle"
        onClick={() => setCollapsed((prev) => !prev)}
        title={collapsed ? '열기' : '접기'}
        aria-label={collapsed ? '배너 열기' : '배너 접기'}
        aria-expanded={!collapsed}
      >
        {collapsed ? '‹' : '›'}
      </button>
      {!collapsed && (
        <div className="floating-banner-panel">
          {banners.map((banner) => {
            const inner = (
              <>
                <BannerThumb src={banner.imageUrl} alt={banner.title} />
                <div className="floating-banner-item-text">{banner.title}</div>
              </>
            )

            if (banner.destinationUrl) {
              return (
                <a
                  key={banner.id}
                  className="floating-banner-item"
                  href={banner.destinationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {inner}
                </a>
              )
            }

            return (
              <div key={banner.id} className="floating-banner-item">
                {inner}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

