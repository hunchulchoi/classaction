'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import type { Editor } from '@tiptap/core'
import { editorExtensions, sanitizeContentDoc, sanitizeHref } from '../../editor/content-schema'
import { PresetBlockWithView } from '../../editor/extensions/presetBlockView'
import { getBlockDefinition, BLOCK_DEFINITIONS } from '../../editor/blocks/registry'
import { NodeSelection, type SelectionBookmark } from '@tiptap/pm/state'
import { ImagePicker } from './ImagePicker'
import type { EditorImageAttrs } from '../../editor/media-images'
import { RichContent } from '../RichContent'

type ToolbarButtonProps = {
  label: string
  title: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}

function ToolbarButton({ label, title, active, disabled, onClick }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`rte-btn${active ? ' rte-btn--active' : ''}`}
    >
      {label}
    </button>
  )
}

function Toolbar({ editor, onImage, compact = false }: { editor: Editor; onImage?: () => void; compact?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const state = useEditorState({
    editor,
    selector: (ctx) => ({
      bold: ctx.editor.isActive('bold'),
      italic: ctx.editor.isActive('italic'),
      underline: ctx.editor.isActive('underline'),
      strike: ctx.editor.isActive('strike'),
      code: ctx.editor.isActive('code'),
      heading2: ctx.editor.isActive('heading', { level: 2 }),
      heading3: ctx.editor.isActive('heading', { level: 3 }),
      bulletList: ctx.editor.isActive('bulletList'),
      orderedList: ctx.editor.isActive('orderedList'),
      blockquote: ctx.editor.isActive('blockquote'),
      link: ctx.editor.isActive('link'),
      highlight: ctx.editor.isActive('highlight'),
      color: /^#[0-9a-fA-F]{6}$/.test(ctx.editor.getAttributes('textStyle').color as string)
        ? (ctx.editor.getAttributes('textStyle').color as string)
        : '#111111',
      highlightColor: /^#[0-9a-fA-F]{6}$/.test(ctx.editor.getAttributes('highlight').color as string)
        ? (ctx.editor.getAttributes('highlight').color as string)
        : '#ffe58f',
      align: (['left', 'center', 'right', 'justify'] as const).find((v) => ctx.editor.isActive({ textAlign: v })) ?? 'left',
      canUndo: ctx.editor.can().undo(),
      canRedo: ctx.editor.can().redo(),
    }),
  })
  const run = (fn: () => unknown) => () => fn()

  const setLink = useCallback(() => {
    const previous = (editor.getAttributes('link').href as string | undefined) ?? ''
    const input = window.prompt('링크 주소 (http/https/mailto/tel)', previous)
    if (input === null) return
    if (!input.trim()) {
      editor.chain().focus().unsetLink().run()
      return
    }
    const href = sanitizeHref(input)
    if (!href) {
      window.alert('http, https, mailto, tel 형식의 주소만 사용할 수 있습니다.')
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
  }, [editor])

  if (!state) return null

  return (
    <div className="rte-toolbar" role="toolbar" aria-label="본문 서식">
      <div className="rte-toolbar__main">
      {!compact && onImage ? <ToolbarButton label="＋ 사진" title="사진 추가 또는 수정" onClick={onImage} /> : null}
      <ToolbarButton label="굵게" title="굵게 (Ctrl+B)" active={state.bold} onClick={run(() => editor.chain().focus().toggleBold().run())} />
      <ToolbarButton label="밑줄" title="밑줄 (Ctrl+U)" active={state.underline} onClick={run(() => editor.chain().focus().toggleUnderline().run())} />
      <ToolbarButton label="중제목" title="중제목" active={state.heading2} onClick={run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())} />
      <ToolbarButton label="•목록" title="글머리 목록" active={state.bulletList} onClick={run(() => editor.chain().focus().toggleBulletList().run())} />
      <ToolbarButton label="링크" title={state.link ? '링크 수정/해제' : '링크'} active={state.link} onClick={setLink} />
      {!compact ? <select
        className="rte-block-select"
        aria-label="프리셋 블록 삽입"
        value=""
        onChange={(e) => {
          const type = e.target.value
          if (!type) return
          const def = getBlockDefinition(type)
          editor
            .chain()
            .focus()
            .insertContent({
              type: 'presetBlock',
              attrs: { blockType: def.type, blockId: crypto.randomUUID(), version: def.version, data: def.defaultData() },
            })
            .run()
          e.target.value = ''
        }}
      >
        <option value="" disabled>
          ＋ 안내 블록
        </option>
        {BLOCK_DEFINITIONS.map((def) => (
          <option key={def.type} value={def.type}>
            {def.label}
          </option>
        ))}
      </select> : null}
      {!compact ? <button type="button" className="rte-btn" aria-expanded={expanded} onMouseDown={(event) => event.preventDefault()} onClick={() => setExpanded(!expanded)}>서식 더보기 {expanded ? '▴' : '▾'}</button> : null}
      </div>
      {!compact && expanded ? <div className="rte-toolbar__advanced">
        <ToolbarButton label="기울임" title="기울임 (Ctrl+I)" active={state.italic} onClick={run(() => editor.chain().focus().toggleItalic().run())} />
        <ToolbarButton label="취소선" title="취소선" active={state.strike} onClick={run(() => editor.chain().focus().toggleStrike().run())} />
        <ToolbarButton label="소제목" title="소제목" active={state.heading3} onClick={run(() => editor.chain().focus().toggleHeading({ level: 3 }).run())} />
        <ToolbarButton label="1목록" title="번호 목록" active={state.orderedList} onClick={run(() => editor.chain().focus().toggleOrderedList().run())} />
        <ToolbarButton label="인용" title="인용" active={state.blockquote} onClick={run(() => editor.chain().focus().toggleBlockquote().run())} />
        <ToolbarButton label="왼쪽" title="왼쪽 정렬" active={state.align === 'left'} onClick={run(() => editor.chain().focus().setTextAlign('left').run())} />
        <ToolbarButton label="가운데" title="가운데 정렬" active={state.align === 'center'} onClick={run(() => editor.chain().focus().setTextAlign('center').run())} />
        <ToolbarButton label="오른쪽" title="오른쪽 정렬" active={state.align === 'right'} onClick={run(() => editor.chain().focus().setTextAlign('right').run())} />
        <label className="rte-color" title="글자색"><span>글자색</span><input type="color" aria-label="글자색" value={state.color} onChange={(e) => editor.chain().focus().setColor(e.target.value).run()} /></label>
        <label className="rte-color" title="배경 강조"><span>강조색</span><input type="color" aria-label="배경 강조색" value={state.highlightColor} onChange={(e) => editor.chain().focus().setHighlight({ color: e.target.value }).run()} /></label>
        <ToolbarButton label="지움" title="색상·강조 해제" onClick={run(() => editor.chain().focus().unsetHighlight().unsetColor().run())} />
        <ToolbarButton label="취소" title="실행 취소" disabled={!state.canUndo} onClick={run(() => editor.chain().focus().undo().run())} />
        <ToolbarButton label="다시" title="다시 실행" disabled={!state.canRedo} onClick={run(() => editor.chain().focus().redo().run())} />
      </div> : null}
    </div>
  )
}

export function RichTextEditor({ value, onChange, readOnly = false }: { value: unknown; onChange: (doc: unknown) => void; readOnly?: boolean }) {
  const [imagePickerOpen, setImagePickerOpen] = useState(false)
  const [initialImage, setInitialImage] = useState<EditorImageAttrs>()
  const imageBookmark = useRef<SelectionBookmark | undefined>(undefined)
  const readOnlyRef = useRef(readOnly)
  readOnlyRef.current = readOnly
  const editor = useEditor({
    extensions: editorExtensions({ presetBlock: PresetBlockWithView }),
    content: sanitizeContentDoc(value),
    immediatelyRender: false,
    editable: !readOnly,
    editorProps: {
      attributes: { class: 'rte-surface', 'aria-label': '본문 편집' },
    },
    onUpdate: ({ editor }) => { if (!readOnlyRef.current) onChange(editor.getJSON()) },
  })

  useEffect(() => {
    editor?.setEditable(!readOnly, false)
    if (readOnly) {
      setImagePickerOpen(false)
      imageBookmark.current = undefined
    }
  }, [editor, readOnly])

  useEffect(() => {
    if (!editor) return
    const next = sanitizeContentDoc(value)
    if (JSON.stringify(sanitizeContentDoc(editor.getJSON())) !== JSON.stringify(next)) {
      editor.commands.setContent(next, { emitUpdate: false })
    }
  }, [editor, value])

  useEffect(() => {
    if (!editor || !imagePickerOpen) return
    const mapBookmark = ({ transaction }: { transaction: import('@tiptap/pm/state').Transaction }) => {
      imageBookmark.current = imageBookmark.current?.map(transaction.mapping)
    }
    editor.on('transaction', mapBookmark)
    return () => { editor.off('transaction', mapBookmark) }
  }, [editor, imagePickerOpen])

  if (!editor) return <div className="rte-root rte-root--loading" />

  return (
    <div className="rte-root">
      {!readOnly ? <Toolbar editor={editor} onImage={() => {
        const selection = editor.state.selection
        imageBookmark.current = selection.getBookmark()
        setInitialImage(selection instanceof NodeSelection && selection.node.type.name === 'image' ? selection.node.attrs as EditorImageAttrs : undefined)
        setImagePickerOpen(true)
      }} /> : null}
      {!readOnly ? <BubbleMenu editor={editor} options={{ placement: 'top', offset: 8 }}>
        <div className="rte-bubble">
          <Toolbar editor={editor} compact />
        </div>
      </BubbleMenu> : null}
      {readOnly ? <div className="rte-surface rte-surface--readonly" role="textbox" aria-label="본문 읽기" aria-readonly="true" aria-multiline="true" tabIndex={0}><RichContent doc={value} /></div> : <EditorContent editor={editor} />}
      {!readOnly && imagePickerOpen ? <ImagePicker
        initialImage={initialImage}
        onClose={() => { setImagePickerOpen(false); editor.commands.focus() }}
        onSelect={(image) => {
          if (readOnlyRef.current) return
          const bookmark = imageBookmark.current
          imageBookmark.current = undefined
          const chain = editor.chain().focus()
          if (bookmark) chain.command(({ tr }) => { tr.setSelection(bookmark.resolve(tr.doc)); return true })
          if (initialImage) chain.updateAttributes('image', image)
          else chain.insertContent([{ type: 'image', attrs: image }, { type: 'paragraph' }])
          chain.run()
          setImagePickerOpen(false)
        }}
      /> : null}
    </div>
  )
}
