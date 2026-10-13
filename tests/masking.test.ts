import assert from 'node:assert/strict'
import test from 'node:test'
import {
  maskAddress,
  maskBusinessNumber,
  maskName,
  maskPhone,
  maskText,
} from '../src/utils/masking'

test('maskName masks person names correctly', () => {
  assert.equal(maskName('남상철'), '남*철')
  assert.equal(maskName('이상'), '이*')
  assert.equal(maskName('김'), '김')
  assert.equal(maskName('홍길동순'), '홍**순')
  assert.equal(maskName(undefined), '')
  assert.equal(maskName(''), '')
})

test('maskPhone masks phone numbers preserving outer structure', () => {
  assert.equal(maskPhone('02-3476-6002'), '02-****-6002')
  assert.equal(maskPhone('010-1234-5678'), '010-****-5678')
  assert.equal(maskPhone('031-123-4567'), '031-***-4567')
  assert.equal(maskPhone('1588-1234'), '1588-****')
  assert.equal(maskPhone(''), '')
})

test('maskAddress masks specific building numbers and detail address', () => {
  // 서울특별시 서초구 남부순환로 2583, 7층(안내), 8층(서초동, 서희타워) -> 도로명/구 까지만 남기고 번지/상세 마스킹
  const masked = maskAddress('서울특별시 서초구 남부순환로 2583, 7층(안내), 8층(서초동, 서희타워)')
  assert.ok(masked.startsWith('서울특별시 서초구 남부순환로'))
  assert.ok(!masked.includes('2583'))
  assert.ok(!masked.includes('7층'))
  assert.match(masked, /\*{2,}/)

  const simple = maskAddress('서울시 서초구 서초대로 123')
  assert.ok(simple.startsWith('서울시 서초구 서초대로'))
  assert.ok(!simple.includes('123'))
  assert.match(simple, /\*{2,}/)
})

test('maskBusinessNumber masks business registration number', () => {
  assert.equal(maskBusinessNumber('214-88-75769'), '214-88-*****')
  assert.equal(maskBusinessNumber('1234567890'), '123-45-*****')
})

test('maskText masks arbitrary strings containing phones or numbers if present', () => {
  const note = '강원 분사무소: 강원특별자치도 강릉시 운정길 36, 2층(난곡동) Tel: 033-646-6002 Fax: 033-642-6003 | Copyrights © 2019 All Rights Reserved by 법무법인지향.'
  const maskedNote = maskText(note)
  assert.ok(!maskedNote.includes('033-646-6002'))
  assert.ok(!maskedNote.includes('033-642-6003'))
  assert.ok(!maskedNote.includes('36, 2층'))
})

test('SiteHeaderView masks address and contact phone when maskDemoData is enabled', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { SiteHeaderView } = await import('../src/components/public/SiteHeaderView')

  const html = renderToStaticMarkup(createElement(SiteHeaderView, {
    address: '서울특별시 서초구 남부순환로 2583, 7층',
    contactPhone: '02-3476-6002',
    maskDemoData: true,
  }))

  assert.ok(!html.includes('2583'))
  assert.ok(!html.includes('02-3476-6002'))
  assert.match(html, /02-\*\*\*\*-6002/)
  assert.match(html, /남부순환로 \*\*\*\*/)
})

test('SiteFooterView masks representative name, address, phone, and business number in demo mode', async () => {
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const { SiteFooterView } = await import('../src/components/public/SiteFooterView')

  const html = renderToStaticMarkup(createElement(SiteFooterView, {
    settings: {
      legalName: '법무법인 지향',
      representative: '남상철',
      address: '서울특별시 서초구 남부순환로 2583, 7층(안내), 8층(서초동, 서희타워)',
      contactPhone: '02-3476-6002',
      businessNumber: '214-88-75769',
      legalNote: '강원 분사무소 Tel: 033-646-6002 Fax: 033-642-6003',
    },
    maskDemoData: true,
  }))

  assert.ok(!html.includes('남상철'))
  assert.match(html, /대표변호사 남\*철/)
  assert.ok(!html.includes('2583'))
  assert.ok(!html.includes('02-3476-6002'))
  assert.match(html, /대표전화 02-\*\*\*\*-6002/)
  assert.ok(!html.includes('214-88-75769'))
  assert.match(html, /사업자등록번호 214-88-\*\*\*\*\*/)
  assert.ok(!html.includes('033-646-6002'))
})

