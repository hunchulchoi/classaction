'use client'

import { useState } from 'react'
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { getBlockDefinition } from '../../editor/blocks/registry'
import { cleanText, MAX_FIELD_TEXT, MAX_LIST_ITEMS, type FieldSpec } from '../../editor/blocks/fields'

type Json = Record<string, unknown>

function moveItem<T>(items: T[], from: number, to: number): T[] {
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

function StringListField({ field, value, onChange }: { field: FieldSpec; value: unknown; onChange: (items: string[]) => void }) {
  const [draft, setDraft] = useState('')
  const items = Array.isArray(value) ? (value as string[]).filter((v) => typeof v === 'string') : []
  const commit = () => {
    const text = cleanText(draft, 100)
    if (!text) return
    onChange([...items, text])
    setDraft('')
  }
  return (
    <div className="pbf-field">
      <span className="pbf-label">{field.label}</span>
      <div className="pbf-tags">
        {items.map((item, index) => (
          <button key={index} type="button" className="pbf-tag" title="눌러서 삭제" onClick={() => onChange(items.filter((_, i) => i !== index))}>
            {item} ✕
          </button>
        ))}
        <input
          value={draft}
          placeholder={items.length >= MAX_LIST_ITEMS ? '최대 50개' : '입력 후 Enter'}
          disabled={items.length >= MAX_LIST_ITEMS}
          maxLength={100}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              commit()
            }
          }}
          onBlur={commit}
        />
      </div>
    </div>
  )
}

function GroupListField({ field, value, onChange }: { field: Extract<FieldSpec, { kind: 'groupList' }>; value: unknown; onChange: (items: Json[]) => void }) {
  const items = Array.isArray(value) ? (value as Json[]) : []
  const update = (index: number, key: string, text: string) => {
    onChange(items.map((row, i) => (i === index ? { ...row, [key]: text } : row)))
  }
  const add = () => onChange([...items, Object.fromEntries(field.item.map((sub) => [sub.key, '']))])
  return (
    <div className="pbf-field">
      <span className="pbf-label">{field.label}</span>
      {items.map((row, index) => (
        <div key={index} className="pbf-row">
          <div className="pbf-row-fields">
            {field.item.map((sub) => (
              <label key={sub.key}>
                <span>{sub.label}</span>
                {sub.kind === 'select' ? (
                  <select value={(row[sub.key] as string) ?? ''} onChange={(e) => update(index, sub.key, e.target.value)}>
                    {sub.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={sub.kind === 'date' ? 'date' : 'text'}
                    value={(row[sub.key] as string) ?? ''}
                    maxLength={sub.kind === 'date' ? 40 : MAX_FIELD_TEXT}
                    onChange={(e) => update(index, sub.key, e.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
          <div className="pbf-row-actions">
            <button type="button" title="위로" disabled={index === 0} onClick={() => onChange(moveItem(items, index, index - 1))}>↑</button>
            <button type="button" title="아래로" disabled={index === items.length - 1} onClick={() => onChange(moveItem(items, index, index + 1))}>↓</button>
            <button type="button" title="삭제" onClick={() => onChange(items.filter((_, i) => i !== index))}>✕</button>
          </div>
        </div>
      ))}
      <button type="button" className="pbf-add" disabled={items.length >= MAX_LIST_ITEMS} onClick={add}>
        {items.length >= MAX_LIST_ITEMS ? `최대 ${MAX_LIST_ITEMS}개` : '+ 항목 추가'}
      </button>
    </div>
  )
}

export function PresetBlockView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const attrs = node.attrs as { blockType?: string; blockId?: string; data?: Json }
  const data = attrs.data ?? {}

  let def: ReturnType<typeof getBlockDefinition> | undefined
  try {
    def = getBlockDefinition(attrs.blockType)
  } catch {
    def = undefined
  }

  if (!def) {
    return (
      <NodeViewWrapper className="pbf pbf-unsupported" data-selected={selected}>
        <strong>지원하지 않는 블록</strong> ({attrs.blockType})
        <button type="button" onClick={deleteNode}>삭제</button>
      </NodeViewWrapper>
    )
  }

  const errors = def.validateData(data)
  const setField = (key: string, value: unknown) => updateAttributes({ data: { ...data, [key]: value } })

  return (
    <NodeViewWrapper className={`pbf${selected ? ' pbf--selected' : ''}`} data-block-type={def.type}>
      <div className="pbf-head">
        <strong>{def.label}</strong>
        {errors.length > 0 && <span className="pbf-badge">미완성 {errors.length}</span>}
        <button type="button" className="pbf-delete" title="블록 삭제" onClick={deleteNode}>✕</button>
      </div>
      <div className="pbf-body" contentEditable={false}>
        {def.fields.map((field) => {
          switch (field.kind) {
            case 'text':
            case 'date':
              return (
                <label key={field.key} className="pbf-field">
                  <span className="pbf-label">{field.label}</span>
                  <input
                    type={field.kind === 'date' ? 'date' : 'text'}
                    value={(data[field.key] as string) ?? ''}
                    maxLength={field.kind === 'date' ? 40 : MAX_FIELD_TEXT}
                    onChange={(e) => setField(field.key, e.target.value)}
                  />
                </label>
              )
            case 'select':
              return (
                <label key={field.key} className="pbf-field">
                  <span className="pbf-label">{field.label}</span>
                  <select value={(data[field.key] as string) ?? ''} onChange={(e) => setField(field.key, e.target.value)}>
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              )
            case 'stringList':
              return <StringListField key={`${attrs.blockId}-${field.key}`} field={field} value={data[field.key]} onChange={(items) => setField(field.key, items)} />
            case 'groupList':
              return <GroupListField key={field.key} field={field} value={data[field.key]} onChange={(items) => setField(field.key, items)} />
          }
        })}
        {errors.length > 0 && (
          <ul className="pbf-errors">
            {errors.map((error, i) => (
              <li key={i}>{error}</li>
            ))}
          </ul>
        )}
      </div>
    </NodeViewWrapper>
  )
}
