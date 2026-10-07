import type { CollectionConfig } from 'payload'
import { canReadPublicOrAuthenticated, canWriteAuthenticated, denyAccess, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { contentDocField } from './fields/contentDoc'
import { validateArticleSlug } from './fields/articleSlug'
import { blogAuthoringFields } from './fields/blogAuthoring'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'
import { removeSearchDoc, syncSearchIndex } from '../hooks/sync-search'
import { ensureUniqueSlug, stampPublishedAt } from '../hooks/lawsuit-admin'

export const Notices: CollectionConfig = {
  slug: 'notices',
  labels: { singular: '공지사항', plural: '공지사항' },
  admin: {
    useAsTitle: 'title',
    group: '콘텐츠',
    defaultColumns: ['title', 'lawsuit', 'publicationStatus', 'updatedAt'],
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
  hooks: { beforeValidate: [ensureUniqueSlug], beforeChange: [stampPublishedAt, syncDeletedBy, validateRestore], afterChange: [recordContentAudit, syncSearchIndex],
    afterDelete: [removeSearchDoc] },
  fields: blogAuthoringFields([
    { name: 'title', type: 'text', admin: { className: 'cms-article-title', placeholder: '제목을 입력하세요' }, label: '공지 제목', required: true, index: true },
    { name: 'slug', type: 'text', label: '공개 주소', validate: validateArticleSlug, admin: { description: '비워두면 자동으로 만들어집니다. 필요할 때만 수정하세요.' }, required: true, unique: true, index: true },
    {
      name: 'caseNumber',
      type: 'text',
      label: '사건번호 말머리 (예: 2026가합1234)',
      index: true,
      admin: { description: '공지 목록에서 제목 앞에 표시됩니다. 사건 구분은 아래 사건 연결(FK)로 관리합니다.' },
    },
    { name: 'featuredImage', type: 'relationship', label: '대표 이미지', relationTo: 'media', admin: { description: '권장 크기 1200 × 630px · JPEG, PNG, WebP', components: { Field: '@/components/fields/CoverImageField#CoverImageField' } } },
    { name: 'bodyMedia', type: 'relationship', label: '본문 미디어', relationTo: 'media', hasMany: true },
    { name: 'lawsuit', type: 'relationship', label: '연결 사건', relationTo: 'lawsuits', index: true, required: true },
    contentDocField({ name: 'contentBlocks', label: '본문' }),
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
    canvas: ['title', 'featuredImage', 'contentBlocks'],
    sidebar: ['publicationStatus', 'assignee'],
    hidden: ['bodyMedia'],
    groups: [
      { label: '연결 사건', collapsed: false, fields: ['lawsuit', 'caseNumber'] },
      { label: '공개 주소 및 발행 정보', fields: ['slug', 'publishedAt'] },
      { label: '변경 기록 및 보관', fields: ['auditReason', 'deletedAt', 'deletedBy'] },
    ],
  }),
}
