import type { CollectionConfig } from 'payload'
import { canManageUsers, canReadUser, denyAccess } from '../policies/content-policies.mjs'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: '사용자', plural: '사용자' },
  admin: {
    useAsTitle: 'email',
    group: '설정',
    hidden: ({ user }) => user?.role !== 'admin',
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    tokenExpiration: 2 * 60 * 60,
    useSessions: true,
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  endpoints: [
    {
      path: '/forgot-password',
      method: 'post',
      handler: () => Response.json({ message: 'Password recovery is not configured. Contact the system administrator.' }, { status: 503 }),
    },
    {
      path: '/first-register',
      method: 'post',
      handler: () => Response.json({ message: 'Initial account creation is disabled.' }, { status: 403 }),
    },
  ],
  access: {
    read: canReadUser,
    create: canManageUsers,
    update: canManageUsers,
    delete: denyAccess,
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      label: '권한 역할',
      required: true,
      defaultValue: 'editor',
      index: true,
      options: [
        { label: '관리자', value: 'admin' },
        { label: '편집자', value: 'editor' },
      ],
      access: {
        create: canManageUsers,
        update: canManageUsers,
      },
    },
    // Email added by default
    // Add more fields as needed
  ],
}
