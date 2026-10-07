'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useListQuery } from '@payloadcms/ui'
import { hasLawsuitDeletedAtState, lawsuitListWhereForState } from '@/admin/lawsuit-trash-filter'

export function LawsuitTrashFilter() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { query, refineListData } = useListQuery()
  const requestedStatus = searchParams.get('status')
  const requestedArchive = requestedStatus === 'deleted'
  const requestedActive = requestedStatus === 'active'
  const isArchive = requestedArchive || (!requestedActive && hasLawsuitDeletedAtState(query.where, true))

  useEffect(() => {
    if (!requestedArchive && !requestedActive) return
    const deleted = requestedArchive
    if (hasLawsuitDeletedAtState(query.where, deleted)) return
    void refineListData({ where: lawsuitListWhereForState(query.where, deleted), page: 1 })
  }, [query.where, refineListData, requestedActive, requestedArchive])

  return (
    <nav aria-label="사건 보관함 필터" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
      {isArchive ? (
        <Link className="btn btn--style-secondary btn--size-small" href={`${pathname}?status=active`}>전체 사건</Link>
      ) : (
        <Link className="btn btn--style-secondary btn--size-small" href={`${pathname}?status=deleted`}>보관함 보기</Link>
      )}
    </nav>
  )
}
