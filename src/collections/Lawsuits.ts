import type { CollectionConfig } from 'payload'
import { lawsuitAdminBaseFilter } from '../admin/lawsuit-list-base-filter'
import { canReadPublicOrAuthenticated, canWriteAuthenticated, denyAccess, isAllowedStage, isAllowedWebURL, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { applyEffectiveRecruitmentStatus } from '../hooks/apply-effective-recruitment'
import { ensureUniqueSlug, stampPublishedAt } from '../hooks/lawsuit-admin'
import { contentDocField } from './fields/contentDoc'
import { validateArticleSlug } from './fields/articleSlug'
import { blogAuthoringFields } from './fields/blogAuthoring'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'
import { removeSearchDoc, syncSearchIndex } from '../hooks/sync-search'

export const Lawsuits: CollectionConfig = {
  slug: 'lawsuits',
  labels: { singular: '사건', plural: '사건' },
  admin: {
    useAsTitle: 'title',
    baseFilter: lawsuitAdminBaseFilter,
    group: '콘텐츠',
    defaultColumns: ['title', 'category', 'recruitmentStatus', 'publicationStatus', 'deletedAt', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'summary'],
    livePreview: {
      url: ({ data }) => (data?.id ? `/preview/lawsuit/${data.id}` : ''),
      breakpoints: [
        { label: '모바일', name: 'mobile', width: 375, height: 667 },
        { label: '데스크톱', name: 'desktop', width: 1440, height: 900 },
      ],
    },
    components: {
      beforeList: ['@/components/admin/LawsuitTrashFilter#LawsuitTrashFilter'],
      edit: { Status: '@/components/admin/PublicationStatus#PublicationStatus' },
    },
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
  hooks: {
    beforeValidate: [ensureUniqueSlug],
    beforeChange: [stampPublishedAt, syncDeletedBy, validateRestore],
    afterRead: [applyEffectiveRecruitmentStatus],
    afterChange: [recordContentAudit, syncSearchIndex],
    afterDelete: [removeSearchDoc],
  },
  fields: blogAuthoringFields([
    { name: 'title', type: 'text', admin: { className: 'cms-article-title', placeholder: '제목을 입력하세요' }, label: '사건 제목', required: true, index: true },
    {
      name: 'slug',
      type: 'text',
      label: '공개 주소',
      required: true,
      unique: true,
      index: true,
      validate: validateArticleSlug,
      admin: { description: '비워두면 자동으로 만들어집니다. 필요할 때만 공개 주소를 수정하세요.' },
    },
    {
      name: 'category',
      type: 'select',
      label: '사건 유형',
      required: true,
      index: true,
      options: [
        { label: '증권관련집단소송', value: 'securities' },
        { label: '주주대표소송', value: 'derivative' },
        { label: '소비자', value: 'consumer' },
        { label: '개인정보', value: 'privacy' },
        { label: '기타', value: 'etc' },
      ],
    },
    { name: 'summary', type: 'textarea', label: '한 줄 요약' },
    { name: 'featuredImage', type: 'relationship', label: '대표 이미지', relationTo: 'media', admin: { description: '권장 크기 1200 × 630px · JPEG, PNG, WebP', components: { Field: '@/components/fields/CoverImageField#CoverImageField' } } },
    { name: 'bodyMedia', type: 'relationship', label: '본문 미디어', relationTo: 'media', hasMany: true },
    {
      name: 'recruitmentStart',
      type: 'date',
      label: '모집 시작일',
      admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm' } },
    },
    {
      name: 'recruitmentDeadline',
      type: 'date',
      label: '모집 마감일',
      admin: {
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm' },
        description: '입력한 시각 정각부터 모집이 마감됩니다. 날짜만 입력하면 다음 날 0시부터 마감입니다.',
      },
      validate: (value: unknown, { data }: { data?: Record<string, unknown> }) => {
        const start = data?.recruitmentStart ? new Date(data.recruitmentStart as string) : undefined
        if (value && start && start.getTime() > new Date(value as string).getTime()) {
          return '모집 시작일이 마감일보다 늦을 수 없습니다.'
        }
        return true
      },
    },
    {
      name: 'recruitmentStatus',
      type: 'select',
      label: '모집 상태',
      required: true,
      defaultValue: 'recruiting',
      options: [
        { label: '모집중', value: 'recruiting' },
        { label: '모집마감', value: 'recruitmentClosed' },
        { label: '진행중', value: 'inProgress' },
        { label: '종결', value: 'concluded' },
      ],
      index: true,
    },
    {
      name: 'stage',
      type: 'number',
      label: '진행 단계',
      required: true,
      min: 1,
      max: 4,
      defaultValue: 1,
      admin: { description: '1 원고 모집 · 2 모집 마감 · 3 소송 진행 · 4 판결' },
      validate: (value: unknown) => isAllowedStage(value) || '진행 단계는 1부터 4까지의 정수여야 합니다.',
    },
    contentDocField({ name: 'contentBlocks', label: '본문' }),
    {
      name: 'applicationUrl',
      type: 'text',
      label: '신청 URL',
      validate: (value: unknown) => isAllowedWebURL(value) || '신청 URL은 http 또는 https 주소여야 합니다.',
    },
    { name: 'showCTA', type: 'checkbox', label: '신청 버튼 노출', defaultValue: true },
    { name: 'ctaPriority', type: 'number', label: 'CTA 우선순위', defaultValue: 0, min: 0, admin: { description: '클수록 상단 CTA 후보가 됩니다.' } },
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
    { name: 'publishedAt', type: 'date', label: '발행 시각', index: true, access: { create: canManageSensitiveContent, update: canManageSensitiveContent }, admin: { readOnly: true, description: '첫 발행 시각이 자동 기록됩니다.' } },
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
    canvas: ['title', 'featuredImage', 'summary', 'contentBlocks'],
    sidebar: ['publicationStatus', 'assignee'],
    hidden: ['bodyMedia'],
    groups: [
      { label: '사건 기본 설정', collapsed: false, fields: ['category', ['recruitmentStatus', 'stage']] },
      { label: '모집 기간', fields: [['recruitmentStart', 'recruitmentDeadline']] },
      { label: '참여 신청 버튼', fields: ['applicationUrl', ['showCTA', 'ctaPriority']] },
      { label: '공개 주소 및 발행 정보', fields: ['slug', 'publishedAt'] },
      { label: '변경 기록 및 보관', fields: ['auditReason', 'deletedAt', 'deletedBy'] },
    ],
  }),
}
