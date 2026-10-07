'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { parsePopupContent, popupDismissIndex, visiblePopups } from '@/popups/content'

export interface PopupDoc {
  id: number | string
  title: string
  body?: string | null
  imageUrl?: string | null
  buttonLabel?: string | null
  buttonUrl?: string | null
}

const hideKey = (id: number | string) => `popup-hide-${id}`
const hideAllKey = 'popup-hide-all-today'

function isHidden(id: number | string): boolean {
  try {
    const until = localStorage.getItem(hideKey(id))
    return !!until && Date.parse(until) > Date.now()
  } catch {
    return false
  }
}

function visibleQueue(popups: PopupDoc[]): PopupDoc[] {
  try {
    const hideAll = Date.parse(localStorage.getItem(hideAllKey) ?? '') > Date.now()
    return visiblePopups(popups, new Set(popups.filter((popup) => isHidden(popup.id)).map((popup) => String(popup.id))), hideAll)
  } catch {
    return popups
  }
}

function kstMidnight(): string {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000)
  kst.setUTCHours(24, 0, 0, 0)
  return new Date(kst.getTime() - 9 * 60 * 60 * 1000).toISOString()
}

/** 예약 팝업 (UI-202): 배경 스크롤 잠금·포커스·Esc·오늘 안 보기·스크롤 안내 소멸. */
export function PopupLayer({ popups }: { popups: PopupDoc[] }) {
  const [queue] = useState(() => visibleQueue(popups))
  const [index, setIndex] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [needsScroll, setNeedsScroll] = useState(false)
  const [reachedEnd, setReachedEnd] = useState(false)
  const previousFocus = useRef<Element | null>(null)

  const current = queue[index]

  const close = useCallback((hideToday: boolean) => {
    if (hideToday && current) {
      try {
        localStorage.setItem(hideAllKey, kstMidnight())
      } catch {
        // 저장 실패 시에도 팝업은 닫는다
      }
    }
    setIndex((i) => popupDismissIndex(i, queue.length, hideToday))
  }, [current])

  useEffect(() => {
    if (!current) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [current, close])

  useEffect(() => {
    if (!current) return
    previousFocus.current = document.activeElement
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = ''
      ;(previousFocus.current as HTMLElement | null)?.focus?.()
    }
  }, [current])

  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    const update = () => {
      const scrollable = el.scrollHeight - el.clientHeight > 12
      setNeedsScroll(scrollable)
      setReachedEnd(!scrollable || el.scrollTop > 12)
    }
    update()
    el.addEventListener('scroll', update)
    return () => el.removeEventListener('scroll', update)
  }, [current])

  if (!current) return null
  const sections = parsePopupContent(current.body ?? '')

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab' && dialogRef.current) {
      const focusables = dialogRef.current.querySelectorAll<HTMLElement>('a[href], button, [tabindex]:not([tabindex="-1"])')
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
  }

  return (
    <div className="popup-overlay" role="presentation">
      <div
        className="popup-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="popup-title"
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={onKeyDown}
      >
        {current.imageUrl ? <img className="popup-image" src={current.imageUrl} alt="" /> : null}
        <h2 id="popup-title" className="popup-title">{current.title}</h2>
        {current.body ? (
          <div className="popup-body" ref={bodyRef}>
            {sections.map((section, sectionIndex) => (
              <section className="popup-section" key={`${sectionIndex}-${section.heading}`}>
                {section.heading ? <h3 className="popup-section-head">
                  <span className="popup-section-num">{String(sectionIndex + 1).padStart(2, '0')}</span>
                  <span>{section.heading}</span>
                </h3> : null}
                <div className="popup-section-text">{section.text}</div>
              </section>
            ))}
          </div>
        ) : null}
        {needsScroll && !reachedEnd ? <p className="popup-scroll-hint" aria-hidden="true">아래로 스크롤하면 전체 내용을 볼 수 있습니다</p> : null}
        <div className="popup-actions">
          {current.buttonUrl ? (
            <a className="popup-cta" href={current.buttonUrl} target="_blank" rel="noopener noreferrer">
              {current.buttonLabel || '자세히 보기'}
            </a>
          ) : current.buttonLabel ? (
            <button type="button" className="popup-cta" onClick={() => close(false)}>
              {current.buttonLabel}
            </button>
          ) : null}
          <button type="button" className="popup-close" onClick={() => close(false)}>
            닫기
          </button>
        </div>
        <button type="button" className="popup-hide-today" onClick={() => close(true)}>
          오늘 하루 보지 않기
        </button>
      </div>
    </div>
  )
}
