import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { parsePopupContent, popupDismissIndex, visiblePopups } from '../src/popups/content'
import { PopupLayer } from '../src/components/public/PopupLayer'

test('parsePopupContent preserves reference popup section headings and paragraph breaks', () => {
  assert.deepEqual(parsePopupContent('## 보상 내용\n보상 설명입니다.\n\n## 신청 유의사항\n담당 법무법인과 상의하세요.'), [
    { heading: '보상 내용', text: '보상 설명입니다.' },
    { heading: '신청 유의사항', text: '담당 법무법인과 상의하세요.' },
  ])
  assert.deepEqual(parsePopupContent('첫 문단\n둘째 문단'), [{ heading: '', text: '첫 문단\n둘째 문단' }])
})

test('hiding popups for today suppresses the full queue while per-popup preferences remain supported', () => {
  const popups = [{ id: 1 }, { id: 2 }]
  assert.deepEqual(visiblePopups(popups, new Set(), true), [])
  assert.deepEqual(visiblePopups(popups, new Set(['1']), false), [{ id: 2 }])
  assert.equal(popupDismissIndex(0, popups.length, true), popups.length, 'hide today closes the mounted queue too')
  assert.equal(popupDismissIndex(0, popups.length, false), 1, 'ordinary close advances to the next popup')
})

test('PopupLayer never presents a labeled action as a CTA when its URL is missing', () => {
  const html = renderToStaticMarkup(createElement(PopupLayer, { popups: [{
    id: 'demo', title: '안내', body: '## 진행 안내\n본문', buttonLabel: '안내 확인하기', buttonUrl: null,
  }] }))
  assert.match(html, /class="popup-section-head"/)
  assert.doesNotMatch(html, /class="popup-cta"/)
  assert.match(html, /class="popup-close">닫기<\/button>/)
  assert.doesNotMatch(html, /href="null"/)
})

test('PopupLayer first render is independent of persisted browser dismissal preferences', async () => {
  const { PopupLayer } = await import('../src/components/public/PopupLayer')
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const markup = (hide: boolean) => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => hide ? new Date(Date.now() + 60_000).toISOString() : null } })
    return renderToStaticMarkup(createElement(PopupLayer, { popups: [{ id: 99, title: 'SSR 체크' }] }))
  }
  try {
    assert.equal(markup(false), markup(true), 'server and first browser render must not diverge based on localStorage')
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
