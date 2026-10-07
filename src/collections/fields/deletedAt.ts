import type { Field } from 'payload'
import { canManageSensitiveContent } from '../../policies/content-policies.mjs'

/**
 * 소프트 삭제 공통 필드. deletedAt은 관리자만 직접 변경할 수 있고,
 * deletedBy는 훅이 시스템적으로 기록한다.
 */
export function deletedAtFields(): Field[] {
  return [
    {
      name: 'deletedAt',
      label: '삭제 상태',
      type: 'date',
      index: true,
      access: { create: canManageSensitiveContent, update: canManageSensitiveContent },
      admin: {
        components: { Field: '@/components/fields/DeletedAtField#DeletedAtField', Cell: '@/components/admin/DeletedStatusCell#DeletedStatusCell' },
        description: '삭제 즉시 공개 대상에서 제외되고, 비우면 복원됩니다.',
      },
    },
    {
      name: 'deletedBy',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, position: 'sidebar', description: '삭제를 실행한 계정(자동 기록)' },
    },
  ]
}
