import type { CollectionConfig } from 'payload'
import { canReadAdmin, denyAccess } from '../policies/content-policies.mjs'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: '감사 로그', plural: '감사 로그' },
  admin: {
    useAsTitle: 'resource',
    group: '설정',
    defaultColumns: ['resource', 'resourceId', 'action', 'actor', 'occurredAt'],
    hidden: ({ user }) => user?.role !== 'admin',
  },
  access: {
    read: canReadAdmin,
    create: denyAccess,
    update: denyAccess,
    delete: denyAccess,
  },
  fields: [
    { name: 'resource', type: 'text', label: '대상 항목', required: true, index: true },
    { name: 'resourceId', type: 'text', label: '대상 ID', required: true, index: true },
    { name: 'action', type: 'select', label: '작업 구분', required: true, options: [
      { label: '생성', value: 'create' },
      { label: '수정', value: 'update' },
    ] },
    { name: 'actor', type: 'relationship', label: '작업자', relationTo: 'users' },
    { name: 'occurredAt', type: 'date', label: '발생 시각', required: true, index: true },
    { name: 'reason', type: 'textarea', label: '작업 사유' },
    { name: 'beforeData', type: 'json', label: '변경 전 데이터' },
    { name: 'afterData', type: 'json', label: '변경 후 데이터' },
  ],
}
