import type { CollectionConfig } from 'payload'
import { canReadPublicPopupsOrAuthenticated, canWriteAuthenticated, denyAccess, isValidTimeWindow, isAllowedWebURL, canManageSensitiveContent, canUpdateContent } from '../policies/content-policies.mjs'
import { recordContentAudit } from '../hooks/record-content-audit'
import { deletedAtFields } from './fields/deletedAt'
import { syncDeletedBy, validateRestore } from '../hooks/soft-delete'
import { normalizePopupButtonAfterRead, normalizePopupButtonBeforeSave } from '../hooks/popup-button-settings'

export const Popups: CollectionConfig = {
  slug: 'popups',
  labels: { singular: '팝업', plural: '팝업' },
  admin: {
    useAsTitle: 'title',
    group: '노출 관리',
    defaultColumns: ['title', 'startAt', 'endAt', 'publicationStatus'],
  },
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
  hooks: { beforeValidate: [normalizePopupButtonBeforeSave], beforeChange: [syncDeletedBy, validateRestore], afterRead: [normalizePopupButtonAfterRead], afterChange: [recordContentAudit] },
  fields: [
    { name: 'title', type: 'text', label: '팝업 제목', required: true },
    { name: 'body', type: 'textarea', label: '팝업 내용' },
    { name: 'image', type: 'relationship', label: '대표 이미지', relationTo: 'media' },
    { name: 'buttonUrl', type: 'text', label: '버튼 링크 (선택)', admin: { description: '비워두면 안내 팝업으로 표시하며 닫기 버튼만 제공합니다. 링크를 입력하면 이동 버튼이 추가됩니다.' }, validate: (value: unknown) => isAllowedWebURL(value) || '링크는 http 또는 https 주소여야 합니다.' },
    { name: 'buttonLabel', type: 'text', label: '버튼 문구 (선택)', admin: { condition: (_data, siblingData) => Boolean(typeof siblingData?.buttonUrl === 'string' && siblingData.buttonUrl.trim()), description: '비워두면 자세히 보기를 사용합니다. 링크가 있는 경우에만 표시됩니다.' } },
    { name: 'isActive', type: 'checkbox', label: '노출 활성', defaultValue: true, index: true, access: { create: canManageSensitiveContent, update: canManageSensitiveContent } },
    { name: 'sortOrder', type: 'number', label: '우선순위', defaultValue: 0, index: true, admin: { description: '작을수록 먼저 표시됩니다.' } },
    {
      name: 'startAt',
      type: 'date',
      label: '노출 시작일시',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'yyyy-MM-dd HH:mm' } },
    },
    {
      name: 'endAt',
      type: 'date',
      label: '노출 종료일시',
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
