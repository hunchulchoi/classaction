import StarterKit from '@tiptap/starter-kit'
import { TextAlign } from '@tiptap/extension-text-align'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { Highlight } from '@tiptap/extension-highlight'

/**
 * TipTap 문서 스키마와 저장 데이터 정제 규칙.
 * 에디터(클라이언트)와 공개 렌더러(서버)가 같은 허용 목록을 공유한다.
 */

export const editorExtensions = () => [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    link: {
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      isAllowedUri: (url) => Boolean(sanitizeHref(url)),
      shouldAutoLink: (url) => Boolean(sanitizeHref(url)),
      HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
    },
  }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
]

const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])
const TEXT_ALIGN_VALUES = new Set(['left', 'center', 'right', 'justify'])
const HEADING_LEVELS = new Set([2, 3, 4])
const COLOR_PATTERN = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3,4})?$|^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/

export function sanitizeHref(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 2048 || /\p{Cc}/u.test(trimmed)) return undefined
  try {
    const url = new URL(trimmed)
    return SAFE_LINK_PROTOCOLS.has(url.protocol) ? url.toString() : undefined
  } catch {
    return undefined
  }
}

type AttrSanitizer = (value: unknown) => unknown

const textAlignAttr: AttrSanitizer = (value) => (typeof value === 'string' && TEXT_ALIGN_VALUES.has(value) ? value : undefined)
const colorAttr: AttrSanitizer = (value) => (typeof value === 'string' && COLOR_PATTERN.test(value) ? value : undefined)

const NODE_ATTR_SANITIZERS: Record<string, Record<string, AttrSanitizer>> = {
  paragraph: { textAlign: textAlignAttr },
  heading: {
    level: (value) => (typeof value === 'number' && HEADING_LEVELS.has(value) ? value : undefined),
    textAlign: textAlignAttr,
  },
  orderedList: { start: (value) => (Number.isInteger(value) && (value as number) >= 1 ? value : undefined) },
  codeBlock: { language: (value) => (typeof value === 'string' && /^[\w+-]{0,32}$/.test(value) ? value : undefined) },
}

const MARK_ATTR_SANITIZERS: Record<string, Record<string, AttrSanitizer>> = {
  bold: {},
  italic: {},
  underline: {},
  strike: {},
  code: {},
  link: { href: sanitizeHref },
  textStyle: { color: colorAttr },
  highlight: { color: colorAttr },
}

/** 블록 위치에 올 수 있는 노드. listItem은 목록 자식으로만 허용한다. */
const BLOCK_NODES = new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote', 'horizontalRule', 'codeBlock'])
const INLINE_PARENTS = new Set(['paragraph', 'heading'])

type Json = Record<string, unknown>

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null

function sanitizeAttrs(spec: Record<string, AttrSanitizer> | undefined, attrs: unknown): Json | undefined {
  if (!isObject(attrs)) return undefined
  const clean: Json = {}
  for (const [name, sanitize] of Object.entries(spec ?? {})) {
    const value = sanitize(attrs[name])
    if (value !== undefined) clean[name] = value
  }
  return Object.keys(clean).length ? clean : undefined
}

function sanitizeMarks(marks: unknown): Json[] | undefined {
  if (!Array.isArray(marks)) return undefined
  const clean: Json[] = []
  const seen = new Set<string>()
  for (const mark of marks) {
    if (!isObject(mark) || typeof mark.type !== 'string' || !Object.hasOwn(MARK_ATTR_SANITIZERS, mark.type)) continue
    const attrs = sanitizeAttrs(MARK_ATTR_SANITIZERS[mark.type], mark.attrs)
    if (mark.type === 'link' && !attrs?.href) continue
    const key = `${mark.type}:${JSON.stringify(attrs ?? {})}`
    if (seen.has(key)) continue
    seen.add(key)
    const next: Json = { type: mark.type }
    if (attrs) next.attrs = attrs
    clean.push(next)
  }
  return clean.length ? clean : undefined
}

function sanitizeInline(node: unknown): Json | undefined {
  if (!isObject(node) || typeof node.type !== 'string') return undefined
  if (node.type === 'hardBreak') return { type: 'hardBreak' }
  if (node.type !== 'text' || typeof node.text !== 'string' || node.text.length === 0) return undefined
  const clean: Json = { type: 'text', text: node.text }
  const marks = sanitizeMarks(node.marks)
  if (marks) clean.marks = marks
  return clean
}

function sanitizeChildren(children: unknown, inline: boolean): Json[] {
  if (!Array.isArray(children)) return []
  return children
    .map((child) => (inline ? sanitizeInline(child) : sanitizeBlock(child)))
    .filter((child): child is Json => Boolean(child))
}

function sanitizeListItem(node: unknown): Json | undefined {
  if (!isObject(node) || node.type !== 'listItem') return undefined
  const children = sanitizeChildren(node.content, false)
  if (!children.length || children[0].type !== 'paragraph') return undefined
  const clean: Json = { type: 'listItem', content: children }
  return clean
}

function sanitizeBlock(node: unknown): Json | undefined {
  if (!isObject(node) || typeof node.type !== 'string') return undefined

  if (!BLOCK_NODES.has(node.type)) return undefined

  if (node.type === 'horizontalRule') return { type: 'horizontalRule' }

  if (node.type === 'bulletList' || node.type === 'orderedList') {
    const items = (Array.isArray(node.content) ? node.content : [])
      .map(sanitizeListItem)
      .filter((child): child is Json => Boolean(child))
    if (!items.length) return undefined
    const clean: Json = { type: node.type, content: items }
    const attrs = sanitizeAttrs(NODE_ATTR_SANITIZERS[node.type], node.attrs)
    if (attrs) clean.attrs = attrs
    return clean
  }

  if (node.type === 'codeBlock') {
    const texts = sanitizeChildren(node.content, true)
      .filter((child) => child.type === 'text')
      .map(({ text }) => ({ type: 'text', text }))
    if (!texts.length) return undefined
    const clean: Json = { type: 'codeBlock', content: texts }
    const attrs = sanitizeAttrs(NODE_ATTR_SANITIZERS.codeBlock, node.attrs)
    if (attrs) clean.attrs = attrs
    return clean
  }

  const type = node.type === 'heading' && !HEADING_LEVELS.has((node.attrs as Json | undefined)?.level as number) ? 'paragraph' : node.type
  const clean: Json = { type }
  const attrs = sanitizeAttrs(NODE_ATTR_SANITIZERS[type], node.attrs)
  if (attrs) clean.attrs = attrs

  if (type === 'blockquote') {
    const children = sanitizeChildren(node.content, false)
    if (!children.length) return undefined
    clean.content = children
    return clean
  }

  if (INLINE_PARENTS.has(type)) {
    const children = sanitizeChildren(node.content, true)
    if (children.length) clean.content = children
    return clean
  }

  return clean
}

export interface ContentDoc {
  type: 'doc'
  content: Json[]
}

const EMPTY_DOC: ContentDoc = { type: 'doc', content: [{ type: 'paragraph' }] }

export const emptyContentDoc = (): ContentDoc => structuredClone(EMPTY_DOC)

export function sanitizeContentDoc(input: unknown): ContentDoc {
  if (!isObject(input) || input.type !== 'doc' || !Array.isArray(input.content)) {
    return structuredClone(EMPTY_DOC)
  }
  const content = input.content
    .map(sanitizeBlock)
    .filter((node): node is Json => Boolean(node))
  if (!content.length) return structuredClone(EMPTY_DOC)
  return { type: 'doc', content }
}
