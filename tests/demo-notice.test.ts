import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DemoNotice } from '../src/components/public/DemoNotice'

test('demo notice clearly identifies demo status in the header and footer', () => {
  for (const placement of ['header', 'footer'] as const) {
    const html = renderToStaticMarkup(createElement(DemoNotice, { placement }))
    assert.match(html, /role="note"/)
    assert.match(html, /데모용 페이지입니다/)
    assert.match(html, /실제 법률 상담·사건 접수/)
    assert.match(html, /href="https:\/\/www\.jihyanglaw\.com\//)
    assert.match(html, /법무법인 지향 공식 홈페이지/)
    assert.match(html, new RegExp(`demo-notice--${placement}`))
  }
})
