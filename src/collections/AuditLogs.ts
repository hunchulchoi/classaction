import type { CollectionConfig } from 'payload'
import { canReadAuthenticated, denyAccess } from '../policies/content-policies.mjs'

export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  admin: { useAsTitle: 'resource', defaultColumns: ['resource', 'resourceId', 'action', 'actor', 'occurredAt'] },
  access: {
    read: canReadAuthenticated,
    create: denyAccess,
    update: denyAccess,
    delete: denyAccess,
  },
  fields: [
    { name: 'resource', type: 'text', required: true, index: true },
    { name: 'resourceId', type: 'text', required: true, index: true },
    { name: 'action', type: 'select', required: true, options: [
      { label: '생성', value: 'create' },
      { label: '수정', value: 'update' },
    ] },
    { name: 'actor', type: 'relationship', relationTo: 'users' },
    { name: 'occurredAt', type: 'date', required: true, index: true },
    { name: 'reason', type: 'textarea' },
    { name: 'beforeData', type: 'json' },
    { name: 'afterData', type: 'json' },
  ],
}
