import type { CollectionConfig } from 'payload'
import { canReadPublicOrAuthenticated, canWriteAuthenticated, denyAccess, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { contentDocField } from './fields/contentDoc'
import { blogAuthoringFields } from './fields/blogAuthoring'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'
import { removeSearchDoc, syncSearchIndex } from '../hooks/sync-search'

export const FAQs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: '자주 묻는 질문', plural: '자주 묻는 질문' },
  defaultSort: 'sortOrder',
  admin: {
    useAsTitle: 'question',
    group: '콘텐츠',
    defaultColumns: ['question', 'lawsuit', 'sortOrder', 'publicationStatus'],
    components: { edit: { Status: '@/components/admin/PublicationStatus#PublicationStatus' } },
  },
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
  fields: blogAuthoringFields([
    { name: 'question', admin: { className: 'cms-article-title', placeholder: '질문을 입력하세요' }, type: 'text', label: '질문', required: true },
    contentDocField({ name: 'answer', label: '답변', required: true }),
    { name: 'bodyMedia', type: 'relationship', relationTo: 'media', hasMany: true },
    { name: 'lawsuit', type: 'relationship', label: '연결 사건', relationTo: 'lawsuits', index: true },
    { name: 'sortOrder', type: 'number', label: '표시 순서', required: true, defaultValue: 0, min: 0, index: true },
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
    {
      name: 'assignee',
      type: 'relationship',
      relationTo: 'users',
      label: '담당자 (선택)',
      admin: { description: '작업 담당자를 지정합니다. 비어 있으면 목록에서 미배정으로 보입니다.' },
    },
    { name: 'auditReason', type: 'textarea', label: '변경 사유', access: { read: canManageSensitiveContent, create: canManageSensitiveContent, update: canManageSensitiveContent }, admin: { description: '상태 변경이나 복원 사유를 기록합니다.' } },
  ], {
    canvas: ['question', 'answer'],
    sidebar: ['publicationStatus', 'assignee'],
    hidden: ['bodyMedia'],
    groups: [
      { label: 'FAQ 기본 설정', collapsed: false, fields: ['lawsuit', 'sortOrder'] },
      { label: '발행 정보', fields: ['publishedAt'] },
      { label: '변경 기록 및 보관', fields: ['auditReason', 'deletedAt', 'deletedBy'] },
    ],
  }),
}
