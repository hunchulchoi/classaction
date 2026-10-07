import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LawsuitCard } from '../src/components/public/LawsuitCard'
import { LawsuitFilterBar } from '../src/components/public/LawsuitFilterBar'
import { Stepper } from '../src/components/public/Stepper'

test('reference card puts badges above inset media and period above connected stages', () => {
  const html = renderToStaticMarkup(createElement(LawsuitCard, { lawsuit: {
    id: 1, slug: 'demo', title: '사건 제목', category: 'privacy', summary: '사건 요약',
    recruitmentStatus: 'recruiting', recruitmentDeadline: '2026-12-31', stage: 2,
  } }))
  assert.ok(html.indexOf('card-badges') < html.indexOf('card-image'))
  assert.ok(html.indexOf('card-period') < html.indexOf('card-stepper'))
  assert.match(html, /소송안내/)
  assert.match(html, /공지사항/)
  assert.match(html, /자주하는 질문/)
})

test('status pills preserve category while resetting pagination and indicate the selected state', () => {
  const html = renderToStaticMarkup(createElement(LawsuitFilterBar, { category: 'privacy', status: 'concluded' }))
  assert.match(html, /class="pill-btn active" aria-current="page" href="\/\?category=privacy&amp;status=concluded"/)
  assert.match(html, /href="\/\?category=privacy"/)
  assert.doesNotMatch(html, /name="status"/)
  assert.doesNotMatch(html, /page=/)
})

test('stepper distinguishes the outlined current step from completed steps', () => {
  const html = renderToStaticMarkup(createElement(Stepper, { stage: 2 }))
  assert.match(html, /class="is-current" aria-current="step"/)
  assert.equal((html.match(/class="is-done"/g) ?? []).length, 1)
})
