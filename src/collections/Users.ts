import type { CollectionConfig } from 'payload'
import { canReadAuthenticated, canWriteAuthenticated, denyAccess } from '../policies/content-policies.mjs'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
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
    read: canReadAuthenticated,
    create: canWriteAuthenticated,
    update: canWriteAuthenticated,
    delete: denyAccess,
  },
  fields: [
    // Email added by default
    // Add more fields as needed
  ],
}
