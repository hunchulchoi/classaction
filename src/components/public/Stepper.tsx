import { STEP_LABELS, stageIndex } from '../../lawsuits/public'

export function Stepper({ stage }: { stage: unknown }) {
  const current = stageIndex(stage)
  return (
    <ol className="card-stepper" aria-label={`진행 단계 ${current}단계, ${STEP_LABELS[current - 1]}`}>
      {STEP_LABELS.map((label, i) => (
        <li key={label} className={i + 1 === current ? 'is-current' : i + 1 < current ? 'is-done' : ''} aria-current={i + 1 === current ? 'step' : undefined}>
          {label}
        </li>
      ))}
    </ol>
  )
}
