import type { Payload } from 'payload'
import { NextResponse } from 'next/server'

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

/**
 * 데모 로그인 응답 생성:
 * 절대 URL(localhost:3000 등)을 배제하고 브라우저 상대 경로(/admin)로 리다이렉트합니다.
 */
export function createDemoLoginResponse(token: string, isJson: boolean): NextResponse {
  const htmlBody = `<!DOCTYPE html><html><head><meta http-equiv="refresh" content="0;url=/admin"><script>window.location.replace('/admin');</script></head><body><p><a href="/admin">/admin으로 이동</a></p></body></html>`

  const response = isJson
    ? NextResponse.json({ success: true, redirect: '/admin' })
    : new NextResponse(htmlBody, {
        status: 303,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          Location: '/admin',
        },
      })

  response.cookies.set('payload-token', token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 2 * 60 * 60, // 2 hours
  })

  return response
}

