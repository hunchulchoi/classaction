'use client'

import { useField } from '@payloadcms/ui'
import { publicationStatusLabel } from '@/admin/publication-status'

/** The native Payload status tracks version publication; the site publishes via publicationStatus. */
export function PublicationStatus() {
  const { value } = useField<string>({ path: 'publicationStatus' })
  return (
    <div className="status">
      <div className="status__label">게시 상태</div>
      <div className="status__value">{publicationStatusLabel(value)}</div>
    </div>
  )
}
