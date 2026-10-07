import type { Payload } from 'payload'

export const DEMO_ADMIN = {
  email: 'demo@jihyanglaw.com',
  password: 'JihyangDemo2026!',
  role: 'admin' as const,
}

/**
 * 데모 관리자 계정이 데이터베이스에 존재하도록 보장합니다.
 * 없으면 생성하고, 이미 있으면 비밀번호 및 역할을 갱신합니다.
 */
export async function ensureDemoAdmin(payload: Payload): Promise<{ id: string | number; created: boolean }> {
  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: DEMO_ADMIN.email } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs.length > 0) {
    const user = existing.docs[0]
    await payload.update({
      collection: 'users',
      id: user.id,
      data: {
        role: DEMO_ADMIN.role,
        password: DEMO_ADMIN.password,
      },
      overrideAccess: true,
    })
    return { id: user.id, created: false }
  }

  const created = await payload.create({
    collection: 'users',
    data: {
      email: DEMO_ADMIN.email,
      password: DEMO_ADMIN.password,
      role: DEMO_ADMIN.role,
    },
    overrideAccess: true,
  })

  return { id: created.id, created: true }
}
