import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { parsePopupContent } from '../src/popups/content'
import { PopupLayer } from '../src/components/public/PopupLayer'

test('parsePopupContent preserves reference popup section headings and paragraph breaks', () => {
  assert.deepEqual(parsePopupContent('## 보상 내용\n보상 설명입니다.\n\n## 신청 유의사항\n담당 법무법인과 상의하세요.'), [
    { heading: '보상 내용', text: '보상 설명입니다.' },
    { heading: '신청 유의사항', text: '담당 법무법인과 상의하세요.' },
  ])
  assert.deepEqual(parsePopupContent('첫 문단\n둘째 문단'), [{ heading: '', text: '첫 문단\n둘째 문단' }])
})

test('PopupLayer renders demo CTA labels without a URL as a close button', () => {
  const html = renderToStaticMarkup(createElement(PopupLayer, { popups: [{
    id: 'demo', title: '안내', body: '## 진행 안내\n본문', buttonLabel: '안내 확인하기', buttonUrl: null,
  }] }))
  assert.match(html, /class="popup-section-head"/)
  assert.match(html, /<button type="button" class="popup-cta">안내 확인하기<\/button>/)
  assert.doesNotMatch(html, /href="null"/)
})
