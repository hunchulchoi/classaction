import type { CollectionConfig } from 'payload'
import { canReadPublicBannersOrAuthenticated, canWriteAuthenticated, denyAccess, isAllowedWebURL, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: '배너', plural: '배너' },
  defaultSort: 'sortOrder',
  admin: {
    useAsTitle: 'title',
    group: '노출 관리',
    defaultColumns: ['title', 'position', 'sortOrder', 'publicationStatus'],
    components: { edit: { Status: '@/components/admin/PublicationStatus#PublicationStatus' } },
  },
  versions: {
    drafts: { autosave: { interval: 1000 }, validate: false },
    maxPerDoc: 100,
  },
  lockDocuments: { duration: 300 },
  access: {
    read: canReadPublicBannersOrAuthenticated,
    create: canWriteAuthenticated,
    update: canUpdateContent,
    delete: denyAccess,
  },
  hooks: { beforeChange: [syncDeletedBy, validateRestore], afterChange: [recordContentAudit] },
  fields: [
    { name: 'title', type: 'text', label: '배너 제목', required: true },
    { name: 'body', type: 'textarea', label: '배너 문구/설명' },
    { name: 'image', type: 'relationship', label: '배너 이미지', relationTo: 'media' },
    { name: 'position', type: 'select', label: '노출 위치', required: true, options: [
      { label: '상단', value: 'top' },
      { label: '메인', value: 'hero' },
      { label: '하단', value: 'bottom' },
    ] },
    { name: 'sortOrder', type: 'number', label: '표시 순서', required: true, defaultValue: 0, min: 0, index: true },
    { name: 'destinationUrl', type: 'text', label: '이동 링크 (URL)', validate: (value: unknown) => isAllowedWebURL(value) || '링크는 http 또는 https 주소여야 합니다.' },
    { name: 'isActive', type: 'checkbox', label: '노출 활성', defaultValue: true, index: true, access: { create: canManageSensitiveContent, update: canManageSensitiveContent } },
    {
      name: 'publicationStatus',
      access: { create: canManageSensitiveContent, update: canManageSensitiveContent },
      type: 'select',
      label: '게시 상태',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: '초안', value: 'draft' },
        { label: '발행', value: 'published' },
        { label: '비공개', value: 'private' },
      ],
      index: true,
    },
    { name: 'publishedAt', type: 'date', label: '발행 시각', index: true, access: { create: canManageSensitiveContent, update: canManageSensitiveContent } },
    ...deletedAtFields(),
    { name: 'auditReason', type: 'textarea', label: '변경 사유', access: { read: canManageSensitiveContent, create: canManageSensitiveContent, update: canManageSensitiveContent }, admin: { description: '상태 변경이나 복원 사유를 기록합니다.' } },
  ],
}
