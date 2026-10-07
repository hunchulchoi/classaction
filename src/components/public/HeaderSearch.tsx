'use client'

import { useEffect, useId, useState } from 'react'
import type { SearchResultItem } from '../../search/run'
import { HighlightText } from './HighlightText'

const TYPE_LABELS: Record<string, string> = { lawsuit: '사건', notice: '공지', faq: 'FAQ' }
type Suggestions = { query: string; items: SearchResultItem[]; status: 'ready' | 'error' }

export function HeaderSearch() {
  const listId = useId()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [composing, setComposing] = useState(false)
  const [result, setResult] = useState<Suggestions>()
  const search = query.trim().slice(0, 100)
  const visible = open && search.length >= 2 && !composing
  const current = result?.query === search ? result : undefined
  const items = current?.items ?? []

  useEffect(() => {
    if (search.length < 2 || composing) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?mode=suggest&q=${encodeURIComponent(search)}`, { signal: controller.signal })
        if (!response.ok) throw new Error('suggestions unavailable')
        const data = await response.json() as { items?: SearchResultItem[] }
        if (!controller.signal.aborted) setResult({ query: search, items: (data.items ?? []).filter(item => item.url.startsWith('/') && !item.url.startsWith('//')).slice(0, 5), status: 'ready' })
      } catch {
        if (!controller.signal.aborted) setResult({ query: search, items: [], status: 'error' })
      }
    }, 250)
    return () => { clearTimeout(timer); controller.abort() }
  }, [search, composing])

  return (
    <form className="header-search" role="search" aria-label="사이트 검색" action="/search" method="get"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
      onSubmit={event => { if (composing) event.preventDefault() }}>
      <input type="search" name="q" aria-label="검색어" placeholder="사건·공지·FAQ 검색" required maxLength={100}
        role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? listId : undefined}
        aria-activedescendant={visible && active >= 0 && items[active] ? `${listId}-${active}` : undefined}
        autoComplete="off" value={query}
        onChange={event => { setQuery(event.target.value); setActive(-1); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || composing) return
          if (event.key === 'Escape') { event.preventDefault(); setOpen(false); setActive(-1); return }
          if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && items.length) {
            event.preventDefault(); setOpen(true)
            setActive(index => event.key === 'ArrowDown' ? (index + 1) % items.length : (index <= 0 ? items.length - 1 : index - 1))
          }
          if (event.key === 'Enter' && visible && active >= 0 && items[active]) {
            event.preventDefault(); window.location.assign(items[active].url)
          }
        }} />
      <button type="submit" aria-label="검색">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" />
        </svg>
      </button>
      {visible ? <div className="search-suggestions">
        <ul id={listId} role="listbox" aria-label="검색 추천">
          {items.map((item, index) => <li role="presentation" key={item.id}>
            <a href={item.url} role="option" id={`${listId}-${index}`} aria-selected={active === index}
              onMouseEnter={() => setActive(index)}>
              <span className="suggestion-type">{TYPE_LABELS[item.type] ?? item.type}</span>
              <span><HighlightText text={item.title} query={search} /></span>
            </a>
          </li>)}
        </ul>
        <p className="suggestion-status" role="status">{!current ? '검색 중…' : current.status === 'error'
          ? '추천 검색을 일시적으로 사용할 수 없습니다.' : !items.length ? '추천 결과가 없습니다. Enter로 전체 검색하세요.' : '↑↓ 선택 · Enter 이동 · Esc 닫기'}</p>
      </div> : null}
    </form>
  )
}
