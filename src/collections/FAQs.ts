import type { CollectionConfig } from 'payload'
import { canReadPublicOrAuthenticated, canWriteAuthenticated, denyAccess, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { contentDocField } from './fields/contentDoc'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'
import { removeSearchDoc, syncSearchIndex } from '../hooks/sync-search'

export const FAQs: CollectionConfig = {
  slug: 'faqs',
  defaultSort: 'sortOrder',
  admin: { useAsTitle: 'question', defaultColumns: ['question', 'lawsuit', 'sortOrder', 'publicationStatus'] },
  versions: {
    drafts: { autosave: { interval: 1000 }, validate: false },
    maxPerDoc: 100,
  },
  lockDocuments: { duration: 300 },
  access: {
    read: canReadPublicOrAuthenticated,
    create: canWriteAuthenticated,
    update: canUpdateContent,
    delete: denyAccess,
  },
  hooks: { beforeChange: [syncDeletedBy, validateRestore], afterChange: [recordContentAudit, syncSearchIndex],
    afterDelete: [removeSearchDoc] },
  fields: [
    { name: 'question', type: 'text', required: true },
    contentDocField({ name: 'answer', label: '답변', required: true }),
    { name: 'bodyMedia', type: 'relationship', relationTo: 'media', hasMany: true },
    { name: 'lawsuit', type: 'relationship', relationTo: 'lawsuits', index: true },
    { name: 'sortOrder', type: 'number', required: true, defaultValue: 0, min: 0, index: true },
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
    {
      name: 'assignee',
      type: 'relationship',
      relationTo: 'users',
      label: '담당자 (선택)',
      admin: { description: '작업 담당자를 지정합니다. 비어 있으면 목록에서 미배정으로 보입니다.' },
    },
    { name: 'auditReason', type: 'textarea', access: { read: canManageSensitiveContent, create: canManageSensitiveContent, update: canManageSensitiveContent }, admin: { description: '상태 변경이나 복원 사유를 기록합니다.' } },
  ],
}
