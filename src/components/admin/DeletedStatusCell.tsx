import type { DateFieldClient, DefaultCellComponentProps } from 'payload'
import { formatDeletedAt } from '@/admin/trash-control'

export function DeletedStatusCell({ cellData }: Pick<DefaultCellComponentProps<DateFieldClient>, 'cellData'>) {
  if (!cellData) return <span>활성</span>
  return (
    <span
      title={formatDeletedAt(String(cellData))}
      style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, background: 'var(--theme-error-100)', color: 'var(--theme-error-800)', fontWeight: 600 }}
    >
      삭제됨 · 보관함
    </span>
  )
}
