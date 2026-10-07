import { randomUUID } from 'node:crypto'
import type { CollectionBeforeOperationHook, CollectionConfig } from 'payload'
import { canManageUsers, canWriteAuthenticated } from '../policies/content-policies.mjs'

export const MAX_MEDIA_FILE_BYTES = 10 * 1024 * 1024
export const ALLOWED_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MEDIA_REQUEST_LIMITS = {
  abortOnLimit: true,
  requestSizeLimit: 12 * 1024 * 1024,
  limits: { fileSize: MAX_MEDIA_FILE_BYTES, files: 1 },
}

const extensionsByMimeType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

function detectImageType(data: Buffer): string | undefined {
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'image/jpeg'
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png'
  if (data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return undefined
}

export const prepareMediaUpload: CollectionBeforeOperationHook = ({ operation, req, args }) => {
  if (operation !== 'create' && operation !== 'update') return

  const data = (args as { data?: { url?: string | null; filename?: string | null } } | undefined)?.data
  if (!req.file) {
    // The S3 plugin clears req.file before persisting the verified upload's metadata.
    // REST requests start with empty context; data/query flags cannot enable this path.
    if (operation === 'update' && req.context?.skipCloudStorage === true) return
    if (data?.url || data?.filename) {
      throw new Error('Media must be added by direct file upload; remote URL fetches are not accepted.')
    }
    return
  }

  const file = req.file as unknown as { name: string; mimetype?: string; mimeType?: string; data?: Buffer; size?: number }
  const bytes = file.data?.length ?? file.size ?? 0
  if (bytes > MAX_MEDIA_FILE_BYTES) {
    throw new Error(`Image files must be 10 MB or smaller.`)
  }
  const mimeType = file.mimetype ?? file.mimeType
  const detectedType = file.data ? detectImageType(file.data) : undefined
  if (!mimeType || !extensionsByMimeType[mimeType] || mimeType !== detectedType) {
    throw new Error('Only valid JPEG, PNG, or WebP image files are accepted.')
  }
  file.name = `${randomUUID()}${extensionsByMimeType[mimeType]}`
}

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: '이미지', plural: '이미지 보관함' },
  admin: {
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'filesize', 'updatedAt'],
    group: '콘텐츠',
  },
  access: {
    read: () => true,
    create: canWriteAuthenticated,
    update: canManageUsers,
    delete: () => false,
  },
  hooks: {
    beforeOperation: [prepareMediaUpload],
  },
  upload: {
    staticDir: 'uploads/media',
    mimeTypes: ALLOWED_MEDIA_TYPES,
    imageSizes: [
      {
        name: 'thumbnail',
        width: 400,
        height: 300,
        position: 'centre',
        formatOptions: { format: 'webp', options: { quality: 82 } },
      },
      {
        name: 'card',
        width: 1200,
        height: 630,
        position: 'centre',
        formatOptions: { format: 'webp', options: { quality: 84 } },
      },
      {
        name: 'body',
        width: 1600,
        withoutEnlargement: true,
        formatOptions: { format: 'webp', options: { quality: 84 } },
      },
    ],
    adminThumbnail: 'thumbnail',
    formatOptions: { format: 'webp', options: { quality: 86 } },
    crop: false,
    focalPoint: false,
    pasteURL: false,
  },
  fields: [
    { name: 'alt', type: 'text', label: '사진 설명', required: true, admin: { description: '이미지를 보지 못하는 이용자를 위한 설명입니다.' } },
    { name: 'caption', type: 'text', label: '사진 아래 설명' },
  ],
}
