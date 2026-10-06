import type { ReactNode } from 'react'
import { getBlockDefinition } from '../../editor/blocks/registry'
import type { FieldSpec } from '../../editor/blocks/fields'

type Json = Record<string, unknown>

const rows = (data: Json, key: string): Json[] => (Array.isArray(data[key]) ? (data[key] as Json[]).filter((row) => typeof row === 'object' && row !== null) : [])
const text = (value: unknown): string => (typeof value === 'string' ? value : '')

export interface FaqContextItem {
  question: string
  answer: unknown
}

export interface NoticeContextItem {
  title: string
  slug: string
  publishedAt: string | null
  isNew: boolean
}

export interface PresetBlockContext {
  /** FAQs 컬렉션에서 sortOrder로 정렬된 항목. faqList 블록의 단일 데이터 원본. */
  faqItems?: FaqContextItem[]
  /** 사건 FK로 조회한 공지 목록. notices 블록의 단일 데이터 원본. */
  noticeItems?: NoticeContextItem[]
  /** 답변 문서를 같은 렌더러로 그리기 위한 재귀 렌더 함수 */
  renderDoc?: (doc: unknown) => ReactNode
}

function Timeline({ data }: { data: Json }) {
  return (
    <ol className="pb-timeline">
      {rows(data, 'steps').map((step, i) => (
        <li key={i}>
          <span className="pb-timeline-date">{text(step.date) || '일정 미정'}</span>
          <strong>{text(step.title)}</strong>
          {step.description ? <p>{text(step.description)}</p> : null}
        </li>
      ))}
    </ol>
  )
}

const DAMAGE_STATUS: Record<string, { label: string; className: string }> = {
  leaked: { label: '유출 확인', className: 'pb-badge--leaked' },
  encrypted: { label: '암호화', className: 'pb-badge--encrypted' },
}

function DamageList({ data }: { data: Json }) {
  const items = rows(data, 'items')
  if (!items.length) return <p className="pb-empty">등록된 항목이 없습니다.</p>
  return (
    <ul className="pb-damage">
      {items.map((item, i) => {
        const status = DAMAGE_STATUS[text(item.status)] ?? { label: text(item.status) || '상태 미정', className: 'pb-badge--unknown' }
        return (
          <li key={i} className="pb-damage-item">
            <span className={`pb-badge ${status.className}`}>{status.label}</span>
            <span className="pb-damage-name">{text(item.name)}</span>
            {item.description ? <span className="pb-damage-desc">{text(item.description)}</span> : null}
          </li>
        )
      })}
    </ul>
  )
}

function FeeStructure({ data }: { data: Json }) {
  const presetField = getBlockDefinition('feeStructure').fields.find((f): f is Extract<FieldSpec, { kind: 'select' }> => f.kind === 'select')
  const presetLabel = presetField?.options.find((o) => o.value === data.preset)?.label
  const steps = rows(data, 'steps')
  return (
    <div className="pb-fee">
      {presetLabel ? <p className="pb-fee-preset">{presetLabel}</p> : null}
      <dl>
        {rows(data, 'items').map((item, i) => (
          <div key={i} className="pb-fee-item">
            <dt>{text(item.label)}</dt>
            <dd>
              {text(item.amount) || '금액 별도 안내'}
              {item.unit ? <span className="pb-fee-unit"> {text(item.unit)}</span> : null}
              {item.condition ? <span className="pb-fee-condition">{text(item.condition)}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
      {steps.length > 0 && (
        <ol className="pb-fee-steps">
          {steps.map((step, i) => (
            <li key={i}>
              <strong>{text(step.title)}</strong>
              {step.description ? <p>{text(step.description)}</p> : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

function FaqList({ data, context }: { data: Json; context?: PresetBlockContext }) {
  const items = context?.faqItems ?? []
  const heading = text(data.heading) || '자주 묻는 질문'
  if (!items.length) {
    return (
      <div className="pb-faq">
        <h3>{heading}</h3>
        <p className="pb-empty">등록된 질문이 없습니다.</p>
      </div>
    )
  }
  return (
    <div className="pb-faq">
      <h3>{heading}</h3>
      {items.map((item, i) => (
        <details key={i} className="pb-faq-item">
          <summary>{item.question}</summary>
          <div className="pb-faq-answer">{context?.renderDoc ? context.renderDoc(item.answer) : null}</div>
        </details>
      ))}
    </div>
  )
}

function Notices({ data, context }: { data: Json; context?: PresetBlockContext }) {
  const items = context?.noticeItems ?? []
  return (
    <aside className="pb-notices" data-case-number={text(data.caseNumber)}>
      <p className="pb-notices-head">
        사건번호 <strong>{text(data.caseNumber)}</strong> 공지
      </p>
      {items.length === 0 ? (
        <p className="pb-empty">등록된 공지가 없습니다.</p>
      ) : (
        <ul className="pb-notice-list">
          {items.map((item) => (
            <li key={item.slug}>
              <a href={`/notices/${item.slug}`}>
                {item.isNew ? <span className="pb-badge pb-badge--new">N</span> : null}
                {item.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}

const RENDERERS: Record<string, (props: { data: Json; context?: PresetBlockContext }) => ReactNode> = {
  timeline: Timeline,
  damageList: DamageList,
  feeStructure: FeeStructure,
  faqList: FaqList,
  notices: Notices,
}

export function PresetBlockRenderer({ blockType, data, context }: { blockType: string; data: Json; context?: PresetBlockContext }) {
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
      <Renderer data={data} context={context} />
    </section>
  )
}
