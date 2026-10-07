import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { DEMO_ADMIN, ensureDemoAdmin } from '@/config/demo-admin'

export const dynamic = 'force-dynamic'

async function handleDemoLogin(request: Request) {
  try {
    const payload = await getPayload({ config })
    await ensureDemoAdmin(payload)

    const loginResult = await payload.login({
      collection: 'users',
      data: {
        email: DEMO_ADMIN.email,
        password: DEMO_ADMIN.password,
      },
    })

    if (!loginResult.token) {
      return NextResponse.json({ error: '데모 계정 인증에 실패했습니다.' }, { status: 500 })
    }

    const isJson = request.headers.get('accept')?.includes('application/json')
    const redirectUrl = new URL('/admin', request.url)

    const response = isJson
      ? NextResponse.json({ success: true, redirect: '/admin' })
      : NextResponse.redirect(redirectUrl, 303)

    response.cookies.set('payload-token', loginResult.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 2 * 60 * 60, // 2 hours
    })

    return response
  } catch (error) {
    console.error('Demo login error:', error)
    return NextResponse.json({ error: '데모 로그인 처리 중 오류가 발생했습니다.' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  return handleDemoLogin(request)
}

export async function POST(request: Request) {
  return handleDemoLogin(request)
}
