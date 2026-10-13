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
    <nav className="cms-trash-filter" aria-label="사건 보관함 필터">
      <div className="cms-trash-filter__group">
        <Link
          className={`cms-trash-filter__tab${!isArchive ? ' is-active' : ''}`}
          href={`${pathname}?status=active`}
          aria-current={!isArchive ? 'page' : undefined}
        >
          진행·발행 사건
        </Link>
        <Link
          className={`cms-trash-filter__tab${isArchive ? ' is-active' : ''}`}
          href={`${pathname}?status=deleted`}
          aria-current={isArchive ? 'page' : undefined}
        >
          삭제 보관함
        </Link>
      </div>
      <span className="cms-trash-filter__badge" role="status">
        {isArchive ? '현재 보기: 삭제 보관함' : '현재 보기: 일반 사건'}
      </span>
    </nav>
  )
}
