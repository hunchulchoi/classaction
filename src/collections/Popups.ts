import type { CollectionConfig } from 'payload'
import { canReadPublicPopupsOrAuthenticated, canWriteAuthenticated, denyAccess, isValidTimeWindow, isAllowedWebURL, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'

export const Popups: CollectionConfig = {
  slug: 'popups',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'startAt', 'endAt', 'publicationStatus'] },
  versions: {
    drafts: { autosave: { interval: 1000 }, validate: false },
    maxPerDoc: 100,
  },
  lockDocuments: { duration: 300 },
  access: {
    read: canReadPublicPopupsOrAuthenticated,
    create: canWriteAuthenticated,
    update: canUpdateContent,
    delete: denyAccess,
  },
  hooks: { beforeChange: [syncDeletedBy, validateRestore], afterChange: [recordContentAudit] },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'body', type: 'textarea' },
    { name: 'image', type: 'relationship', relationTo: 'media' },
    { name: 'buttonLabel', type: 'text', label: '버튼 문구', defaultValue: '자세히 보기' },
    { name: 'buttonUrl', type: 'text', label: '버튼 링크', validate: (value: unknown) => isAllowedWebURL(value) || '링크는 http 또는 https 주소여야 합니다.' },
    { name: 'isActive', type: 'checkbox', label: '노출 활성', defaultValue: true, index: true, access: { create: canManageSensitiveContent, update: canManageSensitiveContent } },
    { name: 'sortOrder', type: 'number', label: '우선순위', defaultValue: 0, index: true, admin: { description: '작을수록 먼저 표시됩니다.' } },
    {
      name: 'startAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm' } },
    },
    {
      name: 'endAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm' } },
      validate: (value: unknown, options: { siblingData: unknown }) => {
        const startAt = (options.siblingData as { startAt?: unknown } | undefined)?.startAt
        if (!value || !startAt) return true
        return isValidTimeWindow(startAt, value) || '종료 시각은 시작 시각보다 늦어야 합니다.'
      },
    },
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
