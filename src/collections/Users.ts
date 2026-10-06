import type { CollectionConfig } from 'payload'
import { canReadAuthenticated, canWriteAuthenticated, denyAccess } from '../policies/content-policies.mjs'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  endpoints: [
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
