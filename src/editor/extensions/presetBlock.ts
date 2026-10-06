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
      blockType: { default: '' },
      blockId: { default: '' },
      version: { default: 0 },
      data: { default: {} },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-preset-block]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-preset-block': HTMLAttributes.blockType })]
  },
})
