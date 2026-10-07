'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useListQuery } from '@payloadcms/ui'
import { archiveListColumns, isDeletedLawsuitListWhere, requestedLawsuitListWhere } from '@/admin/lawsuit-trash-filter'

export function LawsuitTrashFilter() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { query, refineListData } = useListQuery()
  const requestedStatus = searchParams.get('status')
  const requestedArchive = requestedStatus === 'deleted'
  const requestedActive = requestedStatus === 'active'
  const isArchive = requestedArchive || (!requestedActive && isDeletedLawsuitListWhere(query.where))

  useEffect(() => {
    if (!requestedArchive && !requestedActive) return
    const deleted = requestedArchive
    const where = requestedLawsuitListWhere(query.where, requestedStatus)
    const columns = deleted ? archiveListColumns(query.columns) : query.columns
    if (JSON.stringify(where) === JSON.stringify(query.where) && JSON.stringify(columns) === JSON.stringify(query.columns)) return
    void refineListData({ where, columns, page: 1 })
  }, [query.columns, query.where, refineListData, requestedActive, requestedArchive, requestedStatus])

  return (
    <nav aria-label="사건 보관함 필터" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
      <span role="status">{isArchive ? '적용 필터: 삭제된 사건 (보관함)' : '사건 목록'}</span>
      {isArchive ? (
        <Link className="btn btn--style-secondary btn--size-small" href={`${pathname}?status=active`}>전체 사건</Link>
      ) : (
        <Link className="btn btn--style-secondary btn--size-small" href={`${pathname}?status=deleted`}>보관함 보기</Link>
      )}
    </nav>
  )
}
