import { ReactNodeViewRenderer } from '@tiptap/react'
import { PresetBlock } from './presetBlock'
import { PresetBlockView } from '../../components/editor/PresetBlockView'

export const PresetBlockWithView = PresetBlock.extend({
  addNodeView() {
    return ReactNodeViewRenderer(PresetBlockView)
  },
})
