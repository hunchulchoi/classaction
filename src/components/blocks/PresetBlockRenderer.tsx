import type { ReactNode } from 'react'
import { getBlockDefinition } from '../../editor/blocks/registry'
import type { FieldSpec } from '../../editor/blocks/fields'

type Json = Record<string, unknown>

const rows = (data: Json, key: string): Json[] => (Array.isArray(data[key]) ? (data[key] as Json[]) : [])
const texts = (data: Json, key: string): string[] => (Array.isArray(data[key]) ? (data[key] as string[]).filter((v) => typeof v === 'string') : [])

function Timeline({ data }: { data: Json }) {
  return (
    <ol className="pb-timeline">
      {rows(data, 'steps').map((step, i) => (
        <li key={i}>
          <span className="pb-timeline-date">{step.date as string}</span>
          <strong>{step.title as string}</strong>
          {step.description ? <p>{step.description as string}</p> : null}
        </li>
      ))}
    </ol>
  )
}

function DamageList({ data }: { data: Json }) {
  const leaked = texts(data, 'leaked')
  const encrypted = texts(data, 'encrypted')
  return (
    <div className="pb-damage">
      {leaked.length > 0 && (
        <ul className="pb-damage-leaked" aria-label="유출 확인 항목">
          {leaked.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )}
      {encrypted.length > 0 && (
        <ul className="pb-damage-encrypted" aria-label="암호화 항목">
          {encrypted.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function FeeStructure({ data }: { data: Json }) {
  const presetField = getBlockDefinition('feeStructure').fields.find((f): f is Extract<FieldSpec, { kind: 'select' }> => f.kind === 'select')
  const presetLabel = presetField?.options.find((o) => o.value === data.preset)?.label
  return (
    <div className="pb-fee">
      {presetLabel ? <p className="pb-fee-preset">{presetLabel}</p> : null}
      <dl>
        {rows(data, 'items').map((item, i) => (
          <div key={i} className="pb-fee-item">
            <dt>{item.label as string}</dt>
            <dd>{item.value as string}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function FaqList({ data }: { data: Json }) {
  return (
    <div className="pb-faq">
      {rows(data, 'items').map((item, i) => (
        <details key={i}>
          <summary>{item.question as string}</summary>
          <p>{item.answer as string}</p>
        </details>
      ))}
    </div>
  )
}

function Notices({ data }: { data: Json }) {
  return (
    <aside className="pb-notices" data-case-number={data.caseNumber as string}>
      <p>
        사건번호 <strong>{data.caseNumber as string}</strong> 공지
      </p>
    </aside>
  )
}

const RENDERERS: Record<string, (props: { data: Json }) => ReactNode> = {
  timeline: Timeline,
  damageList: DamageList,
  feeStructure: FeeStructure,
  faqList: FaqList,
  notices: Notices,
}

export function PresetBlockRenderer({ blockType, data }: { blockType: string; data: Json }) {
  const Renderer = Object.hasOwn(RENDERERS, blockType) ? RENDERERS[blockType] : undefined
  if (!Renderer) {
    return (
      <div className="pb-unsupported" data-block-type={blockType}>
        지원하지 않는 블록입니다.
      </div>
    )
  }
  return (
    <section className={`pb pb-${blockType}`} data-block-type={blockType}>
      <Renderer data={data} />
    </section>
  )
}
