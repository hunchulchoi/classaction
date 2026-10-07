'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { listenForPreviewSaves } from '../../preview/refresh'

export function PreviewRefresh() {
  const router = useRouter()
  useEffect(() => listenForPreviewSaves(window, () => router.refresh()), [router])
  return null
}
