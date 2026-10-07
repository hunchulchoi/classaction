import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { sanitizeContentDoc } from '../editor/content-schema'
import { PresetBlockRenderer, type PresetBlockContext } from './blocks/PresetBlockRenderer'

/**
 * TipTap 문서 JSON을 공개 화면용 React 트리로 렌더링한다.
 * HTML 문자열을 거치지 않고 요소를 직접 만들어 주입을 원천 차단한다.
 */

type Json = Record<string, unknown>

const textAlignStyle = (attrs: Json | undefined): CSSProperties | undefined =>
  typeof attrs?.textAlign === 'string' ? { textAlign: attrs.textAlign as CSSProperties['textAlign'] } : undefined

function renderMarks(text: string, marks: Json[] | undefined): ReactNode {
  return (marks ?? []).reduce<ReactNode>((node, mark) => {
    switch (mark.type) {
      case 'bold':
        return <strong>{node}</strong>
      case 'italic':
        return <em>{node}</em>
      case 'underline':
        return <u>{node}</u>
      case 'strike':
        return <s>{node}</s>
      case 'code':
        return <code>{node}</code>
      case 'link': {
        const attrs = mark.attrs as Json | undefined
        return (
          <a href={attrs?.href as string} target="_blank" rel="noopener noreferrer">
            {node}
          </a>
        )
      }
      case 'textStyle': {
        const color = (mark.attrs as Json | undefined)?.color
        return <span style={typeof color === 'string' ? { color } : undefined}>{node}</span>
      }
      case 'highlight': {
        const color = (mark.attrs as Json | undefined)?.color
        return <mark style={typeof color === 'string' ? { backgroundColor: color } : undefined}>{node}</mark>
      }
      default:
        return node
    }
  }, text)
}

function renderInline(node: Json, key: number): ReactNode {
  if (node.type === 'text') {
    return <Fragment key={key}>{renderMarks(node.text as string, node.marks as Json[] | undefined)}</Fragment>
  }
  if (node.type === 'hardBreak') return <br key={key} />
  return null
}

function renderChildren(node: Json, inline: boolean, ctx?: PresetBlockContext): ReactNode {
  const children = Array.isArray(node.content) ? (node.content as Json[]) : []
  return children.map((child, index) => (inline ? renderInline(child, index) : renderBlock(child, index, ctx)))
}

function renderBlock(node: Json, key: number, ctx?: PresetBlockContext): ReactNode {
  const attrs = node.attrs as Json | undefined
  switch (node.type) {
    case 'image':
      return (
        <figure key={key} className="rich-content-image" style={{ margin: '24px 0' }}>
          {/* Uploaded assets already have responsive sizes; arbitrary CMS URLs cannot use Next Image optimization. */}
          <img src={attrs?.src as string} alt={(attrs?.alt as string) ?? ''} loading="lazy" style={{ maxWidth: '100%', height: 'auto' }} />
          {attrs?.caption ? <figcaption style={{ fontSize: '0.875em', color: 'var(--muted, #64748b)', marginTop: 8, textAlign: 'center' }}>{attrs.caption as string}</figcaption> : null}
        </figure>
      )
    case 'paragraph':
      return (
        <p key={key} style={textAlignStyle(attrs)}>
          {renderChildren(node, true, ctx)}
        </p>
      )
    case 'heading': {
      const level = attrs?.level as number
      const Tag = (`h${level}`) as 'h2' | 'h3' | 'h4'
      return (
        <Tag key={key} style={textAlignStyle(attrs)}>
          {renderChildren(node, true, ctx)}
        </Tag>
      )
    }
    case 'bulletList':
      return <ul key={key}>{renderChildren(node, false, ctx)}</ul>
    case 'orderedList':
      return (
        <ol key={key} start={typeof attrs?.start === 'number' ? attrs.start : undefined}>
          {renderChildren(node, false, ctx)}
        </ol>
      )
    case 'listItem':
      return <li key={key}>{renderChildren(node, false, ctx)}</li>
    case 'blockquote':
      return <blockquote key={key}>{renderChildren(node, false, ctx)}</blockquote>
    case 'horizontalRule':
      return <hr key={key} />
    case 'presetBlock': {
      const blockAttrs = node.attrs as Json | undefined
      return (
        <PresetBlockRenderer
          key={key}
          blockType={blockAttrs?.blockType as string}
          data={(blockAttrs?.data as Json | undefined) ?? {}}
          context={ctx}
        />
      )
    }
    case 'codeBlock':
      return (
        <pre key={key}>
          <code>{(node.content as Json[] | undefined)?.map((child) => child.text).join('')}</code>
        </pre>
      )
    default:
      return null
  }
}

export function RichContent({ doc, className = 'rich-content', context }: { doc: unknown; className?: string; context?: PresetBlockContext }) {
  if (typeof doc !== 'object' || doc === null || (doc as Json).type !== 'doc') {
    return <div className={className} />
  }
  const sanitized = sanitizeContentDoc(doc)
  const ctx: PresetBlockContext = {
    ...context,
    renderDoc: (answerDoc: unknown) => <RichContent doc={answerDoc} className="rich-content rich-content--nested" context={context} />,
  }
  return <div className={className}>{sanitized.content.map((node, i) => renderBlock(node, i, ctx))}</div>
}
