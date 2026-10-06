import { Node, mergeAttributes } from '@tiptap/core'

/**
 * 소송 프리셋 블록 노드.
 * 실제 필드 구조는 attrs.data에 두고 src/editor/blocks/registry의 정의가 검증한다.
 */
export const PresetBlock = Node.create({
  name: 'presetBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      blockType: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-block-type') ?? '',
        renderHTML: (attrs) => ({ 'data-block-type': String(attrs.blockType ?? '') }),
      },
      blockId: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-block-id') ?? '',
        renderHTML: (attrs) => ({ 'data-block-id': String(attrs.blockId ?? '') }),
      },
      version: {
        default: 0,
        parseHTML: (el) => Number(el.getAttribute('data-block-version')) || 0,
        renderHTML: (attrs) => ({ 'data-block-version': String(attrs.version ?? 0) }),
      },
      data: {
        default: {},
        parseHTML: (el) => {
          try {
            return JSON.parse(el.getAttribute('data-block-data') ?? '{}') as Record<string, unknown>
          } catch {
            return {}
          }
        },
        renderHTML: (attrs) => ({ 'data-block-data': JSON.stringify(attrs.data ?? {}) }),
      },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-preset-block]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-preset-block': '' })]
  },
})
