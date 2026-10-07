import assert from 'node:assert/strict'
import test from 'node:test'
import { listMediaImages, listMediaImagePage, uploadMediaImage, validateImageFile } from '../src/editor/media-images'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ImagePicker } from '../src/components/editor/ImagePicker'

test('library pagination exposes remaining images and requests the next page with the same search', async () => {
  const request: typeof fetch = async (url) => {
    const query = new URL(String(url), 'http://localhost').searchParams
    assert.equal(query.get('where[or][0][alt][contains]'), '같은 사진 설명')
    const page = Number(query.get('page'))
    return Response.json(page === 1
      ? { docs: Array.from({ length: 24 }, (_, i) => ({ id: i + 1, url: `/media/${i + 1}.webp`, alt: '같은 사진 설명' })), hasNextPage: true, nextPage: 2 }
      : { docs: [{ id: 25, url: '/media/25.webp', alt: '같은 사진 설명' }], hasNextPage: false, nextPage: null })
  }
  const first = await listMediaImagePage('같은 사진 설명', 1, undefined, request)
  assert.equal(first.items.length, 24)
  assert.equal(first.nextPage, 2)
  const second = await listMediaImagePage('같은 사진 설명', first.nextPage!, undefined, request)
  assert.equal(second.items[0].id, 25)
  assert.equal(second.nextPage, undefined)
})

test('cover picker keeps saved image metadata readonly while new uploads allow descriptions', () => {
  const props = { metadataReadOnly: true, onSelect: () => {}, onClose: () => {} }
  const saved = renderToStaticMarkup(createElement(ImagePicker, { ...props, initialImage: { src: '/media/one.webp', alt: '원본 사진', caption: '원본 설명', mediaId: 1 } }))
  assert.equal((saved.match(/readOnly=""/g) ?? []).length, 2)
  assert.match(saved, /저장된 사진의 설명을 그대로 사용합니다/)
  const upload = renderToStaticMarkup(createElement(ImagePicker, props))
  assert.doesNotMatch(upload, /readOnly=""/)
})

test('upload preflight allows JPEG/PNG/WebP up to 10 MB', () => {
  assert.equal(validateImageFile({ type: 'image/webp', size: 10 * 1024 * 1024 }), undefined)
  assert.match(validateImageFile({ type: 'image/svg+xml', size: 100 }) ?? '', /JPEG/)
  assert.match(validateImageFile({ type: 'image/png', size: 10 * 1024 * 1024 + 1 }) ?? '', /10 MB/)
})

test('library search encodes user input and drops unusable image records', async () => {
  let requested = ''
  const result = await listMediaImages('사진 & 법률', undefined, async (url, init) => {
    requested = String(url)
    assert.equal(init?.credentials, 'include')
    return Response.json({ docs: [
      { id: 1, url: '/media/one.webp', alt: '사진', sizes: { thumbnail: { url: '/media/thumb.webp' } } },
      { id: 2, url: 'javascript:alert(1)', alt: 'bad' },
    ] })
  })
  const query = new URL(requested, 'http://localhost').searchParams
  assert.equal(query.get('where[or][0][alt][contains]'), '사진 & 법률')
  assert.deepEqual(result, [{ id: 1, url: '/media/one.webp', alt: '사진', caption: '', filename: '', thumbnailURL: '/media/thumb.webp' }])
})

test('upload sends file and alt/caption in Payload multipart format with session cookies', async () => {
  const file = new File(['image bytes'], 'office.png', { type: 'image/png' })
  const result = await uploadMediaImage(file, ' 상담 공간 ', ' 사무실 ', async (url, init) => {
    assert.equal(url, '/api/media')
    assert.equal(init?.method, 'POST')
    assert.equal(init?.credentials, 'include')
    const body = init?.body as FormData
    assert.equal((body.get('file') as File).name, 'office.png')
    assert.deepEqual(JSON.parse(String(body.get('_payload'))), { alt: '상담 공간', caption: '사무실' })
    return Response.json({ doc: { id: 3, url: '/media/office.webp', alt: '상담 공간', caption: '사무실' } })
  })
  assert.equal(result.id, 3)
  assert.equal(result.url, '/media/office.webp')
})

test('upload errors keep a useful retry message and do not accept unsafe API URLs', async () => {
  const file = new File(['image'], 'office.png', { type: 'image/png' })
  await assert.rejects(uploadMediaImage(file, '사진', '', async () => new Response('', { status: 403 })), /권한/)
  await assert.rejects(uploadMediaImage(file, '사진', '', async () => Response.json({ doc: { id: 3, url: 'javascript:alert(1)' } })), /주소/)
})
