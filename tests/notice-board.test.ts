import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { NoticeBoard } from '../src/components/public/NoticeBoard'
import { loadNoticeBoard, parseNoticeBoardFilters, publicNoticeBoardWhere, toNoticeBoardItem } from '../src/notices/board'

const now = new Date('2026-10-07T12:00:00Z')
const parent = { slug: 'public-case', title: '공개 사건', category: 'privacy', publicationStatus: 'published' }
const notice = { title: '접수 안내', slug: 'application', caseNumber: '2026가합1234', publishedAt: '2026-10-06T00:00:00Z', publicationStatus: 'published', lawsuit: parent }

test('board filters accept a single case number and a finite positive page only', () => {
  assert.deepEqual(parseNoticeBoardFilters({ caseNumber: '2026가합1234', page: '3' }), { caseNumber: '2026가합1234', page: 3 })
  for (const page of ['NaN', 'Infinity', '-1', '0', '2.2', '9007199254740992']) {
    assert.equal(parseNoticeBoardFilters({ page }).page, 1)
  }
  assert.deepEqual(parseNoticeBoardFilters({ caseNumber: ['draft', 'public'], page: ['2'] }), { caseNumber: undefined, page: 1 })
  assert.equal(parseNoticeBoardFilters({ caseNumber: 'x'.repeat(129) }).caseNumber, undefined)
})

test('board query gates both notice and parent publication/deletion before filtering', () => {
  const where = publicNoticeBoardWhere('2026가합1234')
  const json = JSON.stringify(where)
  assert.match(json, /"publicationStatus":\{"equals":"published"\}/)
  assert.match(json, /"deletedAt":\{"exists":false\}/)
  assert.match(json, /"lawsuit.publicationStatus":\{"equals":"published"\}/)
  assert.match(json, /"lawsuit.deletedAt":\{"exists":false\}/)
  assert.match(json, /"caseNumber":\{"equals":"2026가합1234"\}/)
  const untagged = JSON.stringify(publicNoticeBoardWhere('__none__'))
  assert.match(untagged, /"caseNumber":\{"exists":false\}/)
  assert.match(untagged, /"caseNumber":\{"equals":""\}/)
})

test('row conversion never exposes unpublished, deleted or unresolved parents', () => {
  assert.equal(toNoticeBoardItem(notice, now)?.lawsuitTitle, '공개 사건')
  for (const lawsuit of [undefined, 42, { ...parent, publicationStatus: 'private' }, { ...parent, deletedAt: '2026-10-01' }]) {
    assert.equal(toNoticeBoardItem({ ...notice, lawsuit }, now), undefined)
  }
  assert.equal(toNoticeBoardItem({ ...notice, publicationStatus: 'draft' }, now), undefined)
  assert.equal(toNoticeBoardItem({ ...notice, deletedAt: '2026-10-01' }, now), undefined)
})

test('case number options come from all public notices independently of current page/filter', async () => {
  const finds: Record<string, unknown>[] = []
  const distinct: Record<string, unknown>[] = []
  const payload = {
    find: async (args: Record<string, unknown>) => {
      finds.push(args)
      return { docs: [notice], totalPages: 2, totalDocs: 11 }
    },
    findDistinct: async (args: Record<string, unknown>) => {
      distinct.push(args)
      return { values: [{ caseNumber: '2026가합9999' }, { caseNumber: '' }, { caseNumber: '2026가합1234' }] }
    },
  }
  const result = await loadNoticeBoard(payload as never, { page: 2, caseNumber: '2026가합1234' }, now)
  assert.deepEqual(result.caseNumbers, ['2026가합1234', '2026가합9999'])
  assert.equal(result.hasUntagged, true)
  assert.equal(result.page, 2)
  assert.equal(result.items.length, 1)
  assert.equal(finds[0].page, 2)
  assert.equal(finds[0].sort, '-publishedAt')
  assert.deepEqual(distinct[0].where, publicNoticeBoardWhere())
  assert.equal(distinct[0].field, 'caseNumber')
  assert.equal(distinct[0].limit, undefined, '사건번호 선택지를 첫 페이지만으로 제한하지 않는다')
})

test('out-of-range board pages reload the final available page', async () => {
  const pages: number[] = []
  const payload = {
    find: async ({ page }: { page: number }) => {
      pages.push(page)
      return { docs: page === 2 ? [notice] : [], totalPages: 2, totalDocs: 11 }
    },
    findDistinct: async () => ({ values: [] }),
  }
  const result = await loadNoticeBoard(payload as never, { page: 99 }, now)
  assert.deepEqual(pages, [99, 2])
  assert.equal(result.page, 2)
  assert.equal(result.items.length, 1)
})

test('board renders reference rows, GET case filter and encoded pagination', () => {
  const item = toNoticeBoardItem(notice, now)!
  const html = renderToStaticMarkup(createElement(NoticeBoard, {
    items: [item], caseNumbers: [notice.caseNumber], hasUntagged: true,
    filters: { caseNumber: notice.caseNumber, page: 2 }, page: 2, pages: 3,
  }))
  assert.match(html, /<form[^>]*method="get"/)
  assert.match(html, /<form[^>]*action="\/notices"/)
  assert.match(html, /name="caseNumber"/)
  assert.match(html, /value="__none__">말머리 없음/)
  assert.match(html, /class="notice-board-row" href="\/notices\/application"/)
  assert.match(html, /2026가합1234/)
  assert.match(html, /접수 안내/)
  assert.match(html, /공개 사건/)
  assert.match(html, /2026\.10\.06/)
  assert.match(html, /class="notice-board-new"/)
  assert.match(html, /caseNumber=2026%EA%B0%80%ED%95%A91234&amp;page=3/)
})

test('empty board retains its filter and displays the reference empty state', () => {
  const html = renderToStaticMarkup(createElement(NoticeBoard, {
    items: [], caseNumbers: [], hasUntagged: false, filters: { page: 1 }, page: 1, pages: 1,
  }))
  assert.match(html, /해당 말머리의 공지사항이 없습니다/)
  assert.doesNotMatch(html, /aria-label="공지사항 목록 페이지"/)
})
