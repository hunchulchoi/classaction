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
      protocols: ['http', 'https', 'mailto', 'tel'],
      validate: (url) => Boolean(sanitizeHref(url)),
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
const COLOR_PATTERN = /^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/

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
const plainStringAttr =
  (maxLength: number): AttrSanitizer =>
  (value) =>
    typeof value === 'string' && value.length <= maxLength && !/\p{Cc}/u.test(value) ? value : undefined

const BLOCK_NODES = new Set(['paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote', 'horizontalRule', 'codeBlock'])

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
  link: {
    href: sanitizeHref,
    target: (value) => (value === '_blank' ? '_blank' : undefined),
    rel: plainStringAttr(100),
  },
  textStyle: { color: colorAttr },
  highlight: { color: colorAttr, multicolor: (value) => (value === true ? true : undefined) },
}

/** 자식이 있어야 유효한 노드. 정제 후 비면 노드 전체를 버린다. */
const REQUIRES_CHILDREN = new Set(['bulletList', 'orderedList', 'blockquote', 'codeBlock'])
const CONTAINER_CHILDREN: Record<string, Set<string>> = {
  bulletList: new Set(['listItem']),
  orderedList: new Set(['listItem']),
}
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
  for (const mark of marks) {
    if (!isObject(mark) || typeof mark.type !== 'string' || !(mark.type in MARK_ATTR_SANITIZERS)) continue
    const attrs = sanitizeAttrs(MARK_ATTR_SANITIZERS[mark.type], mark.attrs)
    const next: Json = { type: mark.type }
    if (attrs) next.attrs = attrs
    if (mark.type === 'link' && !attrs?.href) continue
    clean.push(next)
  }
  return clean.length ? clean : undefined
}

function sanitizeNode(node: unknown, inlineContext: boolean): Json | undefined {
  if (!isObject(node) || typeof node.type !== 'string') return undefined

  if (inlineContext) {
    if (node.type === 'text') {
      if (typeof node.text !== 'string') return undefined
      const clean: Json = { type: 'text', text: node.text }
      const marks = sanitizeMarks(node.marks)
      if (marks) clean.marks = marks
      return clean
    }
    if (node.type === 'hardBreak') return { type: 'hardBreak' }
    return undefined
  }

  if (!BLOCK_NODES.has(node.type) && node.type !== 'listItem') return undefined

  const clean: Json = { type: node.type }
  const attrs = sanitizeAttrs(NODE_ATTR_SANITIZERS[node.type], node.attrs)
  if (node.type === 'heading' && typeof attrs?.level !== 'number') {
    clean.type = 'paragraph'
    delete attrs?.level
  }
  if (attrs && Object.keys(attrs).length) clean.attrs = attrs

  const inline = node.type === 'paragraph' || node.type === 'heading' || node.type === 'codeBlock'
  const rawChildren = Array.isArray(node.content) ? node.content : []
  const children = rawChildren
    .map((child) => sanitizeNode(child, inline))
    .filter((child): child is Json => {
      if (!child) return false
      const allowed = CONTAINER_CHILDREN[node.type as string]
      return allowed ? allowed.has(child.type as string) : true
    })

  if (node.type === 'codeBlock') {
    const codeChildren = children.filter((child) => child.type === 'text')
    if (!codeChildren.length) return undefined
    clean.content = codeChildren
    return clean
  }

  if (REQUIRES_CHILDREN.has(node.type) && !children.length) return undefined
  if (children.length) clean.content = children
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
    .map((node) => sanitizeNode(node, false))
    .filter((node): node is Json => Boolean(node))
  if (!content.length) return structuredClone(EMPTY_DOC)
  return { type: 'doc', content }
}
