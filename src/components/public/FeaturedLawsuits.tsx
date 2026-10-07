'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { PublicLawsuitDoc } from '../../lawsuits/public'
import { lawsuitImage } from '../../lawsuits/images'
import { CardImage } from './CardImage'

/** Server passes only public cases whose effective status is recruiting. */
export function FeaturedLawsuits({ lawsuits }: { lawsuits: (PublicLawsuitDoc & { categoryLabel?: string })[] }) {
  const [selected, setSelected] = useState(0)
  const lawsuit = lawsuits[selected] ?? lawsuits[0]
  if (!lawsuit) return null
  const image = lawsuitImage(lawsuit)
  return (
    <section className="featured-hero" aria-label="현재 원고 모집 중인 사건">
      <Link className="featured-hero-media" href={`/case/${lawsuit.slug}`} aria-label={`${lawsuit.title} 상세 보기`}>
        <CardImage url={image.url} alt={image.alt} />
      </Link>
      <div className="featured-hero-body">
        <p className="featured-eyebrow">{lawsuit.categoryLabel ?? '기타'} · 원고 모집 중</p>
        <h2 className="featured-title">{lawsuit.title}</h2>
        {lawsuit.summary ? <p className="featured-desc">{lawsuit.summary}</p> : null}
        <div className="featured-cta-row">
          <Link className="btn-primary" href={`/case/${lawsuit.slug}`}>사건 안내 · 참여하기 →</Link>
          <Link className="btn-secondary" href={`/case/${lawsuit.slug}#notices`}>공지사항 보기</Link>
        </div>
        {lawsuits.length > 1 ? (
          <div className="featured-pager" aria-label="모집 사건 선택">
            {lawsuits.map((item, index) => (
              <button key={item.id} type="button" className={`featured-pager-dot${index === selected ? ' active' : ''}`} aria-label={`${item.title} 보기`} aria-pressed={index === selected} onClick={() => setSelected(index)} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
