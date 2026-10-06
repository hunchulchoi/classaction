import type { GlobalConfig } from 'payload'
import { canManageUsers, isAllowedWebURL } from '../policies/content-policies.mjs'
import { recordGlobalAudit } from '../hooks/record-content-audit'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: { hidden: ({ user }) => user?.role !== 'admin' },
  access: {
    read: () => true,
    update: canManageUsers,
  },
  hooks: { afterChange: [recordGlobalAudit] },
  fields: [
    { name: 'siteTitle', type: 'text', required: true, defaultValue: '집단소송센터' },
    { name: 'contactPhone', type: 'text' },
    { name: 'contactEmail', type: 'email' },
    { name: 'mainCtaEnabled', type: 'checkbox', defaultValue: true },
    { name: 'mainCtaLabel', type: 'text', defaultValue: '참여 신청하기' },
    { name: 'mainCtaUrl', type: 'text', validate: (value: unknown) => isAllowedWebURL(value) || '링크는 http 또는 https 주소여야 합니다.' },
    { name: 'legalName', type: 'text', label: '법인명', required: true, defaultValue: '법무법인 지향' },
    { name: 'representative', type: 'text', label: '대표변호사' },
    { name: 'address', type: 'text', label: '주소' },
    { name: 'businessNumber', type: 'text', label: '사업자등록번호' },
    { name: 'legalNote', type: 'textarea', label: '고지 문구', admin: { description: '발주처 법무 담당 검토 문구로 교체하세요.' } },
    {
      name: 'bannerDisplayLimit',
      type: 'number',
      required: true,
      min: 0,
      max: 10,
      defaultValue: 3,
      validate: (value: unknown) => (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 10) || '배너 노출 개수는 0부터 10까지의 정수여야 합니다.',
    },
  ],
}
