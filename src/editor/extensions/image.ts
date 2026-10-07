import { Node } from '@tiptap/core'
import { sanitizeImageSource, sanitizeMediaId } from '../media-images'

/** Uploaded photos stay atomic so typing continues in the next paragraph. */
export const ContentImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      src: { default: '' },
      alt: { default: '' },
      caption: { default: '' },
      mediaId: { default: null },
    }
  },
  parseHTML() {
    const attrs = (element: HTMLElement) => {
      const image = element.matches('img') ? element : element.querySelector('img')
      const src = sanitizeImageSource(image?.getAttribute('src'))
      if (!src) return false
      return {
        src,
        alt: image?.getAttribute('alt') ?? '',
        caption: element.querySelector('figcaption')?.textContent ?? '',
        mediaId: sanitizeMediaId(element.getAttribute('data-media-id')) ?? null,
      }
    }
    return [
      { tag: 'figure[data-content-image]', getAttrs: attrs },
      { tag: 'img[src]', getAttrs: attrs },
    ]
  },
  renderHTML({ node }) {
    const { src, alt, caption, mediaId } = node.attrs
    const image = ['img', { src: sanitizeImageSource(src) ?? '', alt: String(alt ?? '') }]
    const attrs = { 'data-content-image': '', 'data-media-id': sanitizeMediaId(mediaId) ?? '', class: 'rte-image' }
    return caption ? ['figure', attrs, image, ['figcaption', {}, String(caption)]] : ['figure', attrs, image]
  },
})
