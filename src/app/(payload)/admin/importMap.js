import { ContentDocField as ContentDocField_42a9302dc16603c7ddd00356939e1691 } from '@/components/fields/ContentDocField'
import { DeletedAtField as DeletedAtField_47c33130c395e73529e2517ba0afadab } from '@/components/fields/DeletedAtField'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { S3ClientUploadHandler as S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24 } from '@payloadcms/storage-s3/client'

/** @type import('payload').ImportMap */
export const importMap = {
  "@/components/fields/ContentDocField#ContentDocField": ContentDocField_42a9302dc16603c7ddd00356939e1691,
  "@/components/fields/DeletedAtField#DeletedAtField": DeletedAtField_47c33130c395e73529e2517ba0afadab,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/storage-s3/client#S3ClientUploadHandler": S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24
}
