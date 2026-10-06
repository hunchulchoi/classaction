import type { CollectionConfig } from 'payload'
import { canReadPublicOrAuthenticated, canWriteAuthenticated, denyAccess, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { contentDocField } from './fields/contentDoc'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'

export const Notices: CollectionConfig = {
  slug: 'notices',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'lawsuit', 'publicationStatus', 'updatedAt'] },
  access: {
    read: canReadPublicOrAuthenticated,
    create: canWriteAuthenticated,
    update: canUpdateContent,
    delete: denyAccess,
  },
  hooks: { beforeChange: [syncDeletedBy, validateRestore], afterChange: [recordContentAudit] },
  fields: [
    { name: 'title', type: 'text', required: true, index: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'featuredImage', type: 'relationship', relationTo: 'media' },
    { name: 'bodyMedia', type: 'relationship', relationTo: 'media', hasMany: true },
    { name: 'lawsuit', type: 'relationship', relationTo: 'lawsuits', index: true },
    contentDocField({ name: 'contentBlocks', label: '본문' }),
    {
      name: 'publicationStatus',
      access: { create: canManageSensitiveContent, update: canManageSensitiveContent },
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: '초안', value: 'draft' },
        { label: '발행', value: 'published' },
        { label: '비공개', value: 'private' },
      ],
      index: true,
    },
    { name: 'publishedAt', type: 'date', index: true, access: { create: canManageSensitiveContent, update: canManageSensitiveContent } },
    ...deletedAtFields(),
    { name: 'auditReason', type: 'textarea', access: { read: canManageSensitiveContent, create: canManageSensitiveContent, update: canManageSensitiveContent }, admin: { description: '상태 변경이나 복원 사유를 기록합니다.' } },
  ],
}
