import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SiteHeaderView } from '../src/components/public/SiteHeaderView'

test('contact, brand and navigation rows each use the shared content container', () => {
  const html = renderToStaticMarkup(createElement(SiteHeaderView, { address: '주소', contactPhone: '02-123-4567' }))
  assert.equal((html.match(/class="[^"]*header-inner[^"]*"/g) ?? []).length, 3)
  assert.match(html, /class="top-bar"><div class="header-inner">주소 · T\. 02-123-4567/)
  assert.match(html, /class="brand-row header-inner"/)
  assert.match(html, /class="menu-row"><div class="header-inner menu-inner">/)
  assert.match(html, /href="\/api\/demo-login"/)
})

test('header search submits the query to the existing public search page', () => {
  const html = renderToStaticMarkup(createElement(SiteHeaderView, {}))
  assert.match(html, /<form[^>]*class="header-search"[^>]*role="search"[^>]*aria-label="사이트 검색"[^>]*action="\/search"[^>]*method="get"/)
  assert.match(html, /<input(?=[^>]*type="search")(?=[^>]*name="q")(?=[^>]*aria-label="검색어")[^>]*>/)
  assert.match(html, /<button[^>]*type="submit"[^>]*aria-label="검색"/)
  assert.match(html, /사건·공지·FAQ 검색/)
  assert.ok(html.indexOf('brand-logo') < html.indexOf('header-search'))
  assert.ok(html.indexOf('header-search') < html.indexOf('menu-row'))
})
