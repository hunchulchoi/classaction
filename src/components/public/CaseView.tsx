import { isCtaCandidate } from '../../recruitment/status'
import { CATEGORY_LABELS, STATUS_LABELS, formatPeriod, type PublicLawsuitDoc } from '../../lawsuits/public'
import type { PresetBlockContext } from '../blocks/PresetBlockRenderer'
import { lawsuitImage } from '../../lawsuits/images'
import { CardImage } from './CardImage'
import { Stepper } from './Stepper'
import { RichContent } from '../RichContent'
import type { NoticeContextItem } from '../blocks/PresetBlockRenderer'

export interface CaseViewDoc extends PublicLawsuitDoc {
  applicationUrl?: string
  showCTA?: boolean
  contentBlocks?: unknown
}

/**
 * 공개 상세·미리보기가 공유하는 사건 템플릿 (CMS-103).
 * preview 플래그는 미리보기 전용 배지만 바꾸고 본문 구조는 동일하게 유지한다.
 */
export function CaseView({
  doc,
  faqItems,
  noticeItems,
  now,
  preview = false,
}: {
  doc: CaseViewDoc
  faqItems?: { question: string; answer: unknown }[]
  noticeItems?: NoticeContextItem[]
  now: Date
  preview?: boolean
}) {
  const period = formatPeriod(doc)
  const status = doc.recruitmentStatus ?? 'recruiting'
  const image = lawsuitImage(doc)
  const showApply = !preview && isCtaCandidate(doc, now) && doc.showCTA !== false && typeof doc.applicationUrl === 'string' && doc.applicationUrl !== ''
  const context: PresetBlockContext = { faqItems, noticeItems }
  const statusClass = status === 'inProgress' ? 'progress' : status === 'recruitmentClosed' ? 'closed' : status

  return (
    <div className="case-detail">
      {preview ? <p className="preview-banner">미리보기 — 저장된 내용을 표시합니다. 자동저장 후 새로고침하면 변경 내용을 확인할 수 있습니다.</p> : null}
      <section className="case-hero" aria-labelledby="case-title">
        <div className="case-hero-body">
          <div className="card-badges">
            <span className="category-badge">{CATEGORY_LABELS[doc.category ?? ''] ?? '기타'}</span>
            <span className={`status-badge status-badge--${statusClass}`}>{STATUS_LABELS[status] ?? status}</span>
          </div>
          <CardImage url={image?.url} alt={image?.alt} />
          <h1 id="case-title">{doc.title}</h1>
          {period ? <p className="card-period">접수기간 {period}</p> : null}
          <Stepper stage={doc.stage} />
          {showApply ? (
            <div className="cta-block">
              <a className="cta-apply" href={doc.applicationUrl} target="_blank" rel="noopener noreferrer">
                소송 참여 신청
              </a>
              <p className="cta-note">
                신청은 외부 서비스(전자서명·폼)에서 진행되며, 신청자 정보는 이 사이트에 저장되지 않습니다.{' '}
                <a href={doc.applicationUrl}>새 창이 열리지 않으면 여기를 눌러 주세요.</a>
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <nav className="case-tabs" aria-label="사건 정보 섹션">
        <a href="#info">소송 안내</a>
        <a href="#notices">공지사항</a>
        <a href="#faq">자주하는 질문</a>
      </nav>

      <div className="case-panel">
        <section id="info" className="case-section">
          {doc.summary ? <p className="case-summary">{doc.summary}</p> : null}
          <RichContent doc={doc.contentBlocks} context={context} />
        </section>

        <section id="notices" className="case-section" aria-labelledby="notices-title">
          <h2 id="notices-title" className="sr-only">사건 공지</h2>
          {noticeItems && noticeItems.length > 0 ? (
            <ul className="pb-notice-list">
              {noticeItems.map((item) => (
                <li key={item.slug}>
                  <a href={preview ? '#' : `/notices/${item.slug}`}>
                    {item.isNew ? <span className="pb-badge pb-badge--new">N</span> : null}
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="pb-empty">등록된 공지가 없습니다.</p>
          )}
        </section>

        <section id="faq" className="case-section" aria-labelledby="faq-title">
          <h2 id="faq-title" className="sr-only">자주 묻는 질문</h2>
          {faqItems && faqItems.length > 0 ? (
            faqItems.map((item, i) => (
              <details key={i} className="pb-faq-item">
                <summary>{item.question}</summary>
                <div className="pb-faq-answer">
                  <RichContent doc={item.answer} />
                </div>
              </details>
            ))
          ) : (
            <p className="pb-empty">등록된 질문이 없습니다.</p>
          )}
        </section>
      </div>
    </div>
  )
}
