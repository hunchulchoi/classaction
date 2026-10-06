import type { CollectionConfig } from 'payload'
import { canReadPublicOrAuthenticated, canWriteAuthenticated, denyAccess, isAllowedStage, isAllowedWebURL, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { applyEffectiveRecruitmentStatus } from '../hooks/apply-effective-recruitment'
import { contentDocField } from './fields/contentDoc'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'

export const Lawsuits: CollectionConfig = {
  slug: 'lawsuits',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'recruitmentStatus', 'publicationStatus', 'updatedAt'] },
  access: {
    read: canReadPublicOrAuthenticated,
    create: canWriteAuthenticated,
    update: canUpdateContent,
    delete: denyAccess,
  },
  hooks: { beforeChange: [syncDeletedBy, validateRestore], afterRead: [applyEffectiveRecruitmentStatus], afterChange: [recordContentAudit] },
  fields: [
    { name: 'title', type: 'text', required: true, index: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true },
    { name: 'summary', type: 'textarea' },
    { name: 'featuredImage', type: 'relationship', relationTo: 'media', admin: { description: '대표 이미지는 1200×630 비율을 권장합니다.' } },
    { name: 'bodyMedia', type: 'relationship', relationTo: 'media', hasMany: true },
    {
      name: 'recruitmentDeadline',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm' } },
    },
    {
      name: 'recruitmentStatus',
      type: 'select',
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
      required: true,
      min: 1,
      max: 4,
      defaultValue: 1,
      validate: (value: unknown) => isAllowedStage(value) || '진행 단계는 1부터 4까지의 정수여야 합니다.',
    },
    contentDocField({ name: 'contentBlocks', label: '본문' }),
    {
      name: 'applicationUrl',
      type: 'text',
      validate: (value: unknown) => isAllowedWebURL(value) || '신청 URL은 http 또는 https 주소여야 합니다.',
    },
    { name: 'showCTA', type: 'checkbox', defaultValue: true },
    { name: 'ctaPriority', type: 'number', defaultValue: 0, min: 0 },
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
