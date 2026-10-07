'use client'

import { useEffect, useRef, useState } from 'react'
import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import { ImagePicker } from '../editor/ImagePicker'
import { mediaItemToImage, type EditorImageAttrs } from '../../editor/media-images'

type Props = {
  field: { label?: string; admin?: { description?: string } }
  path: string
  required?: boolean
  readOnly?: boolean
}

export function CoverImageField({ field, path, required, readOnly = false }: Props) {
  const { value, setValue, showError, errorMessage } = useField<number | string | null>({ path })
  const [image, setImage] = useState<EditorImageAttrs | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const readOnlyRef = useRef(readOnly)
  readOnlyRef.current = readOnly

  useEffect(() => {
    const controller = new AbortController()
    if (!value) return
    void fetch(`/api/media/${encodeURIComponent(String(value))}?depth=0`, {
      credentials: 'same-origin', signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('이미지를 불러오지 못했습니다.')
      const next = mediaItemToImage(await response.json())
      if (!next) throw new Error('이미지를 불러오지 못했습니다.')
      setImage(next)
      setLoadError(false)
    }).catch(() => { if (!controller.signal.aborted) setLoadError(true) })
    return () => controller.abort()
  }, [value])

  const currentImage = value && image && String(image.mediaId) === String(value) ? image : null
  return (
    <div className="field-type cms-cover-field">
      <FieldLabel label={field.label} path={path} required={required} />
      <button ref={button} type="button" disabled={readOnly} className={`cms-cover${currentImage ? ' cms-cover--filled' : ''}`} onClick={() => setPickerOpen(true)}>
        {currentImage ? <img src={currentImage.src} alt={currentImage.alt} /> : <span className="cms-cover__icon" aria-hidden="true">＋</span>}
        <span className="cms-cover__hint">{value ? '대표 사진 변경' : '대표 사진을 넣어보세요'}</span>
        {!currentImage && <span className="cms-cover__description">새 사진 업로드 또는 이미지 보관함에서 선택</span>}
      </button>
      {value && <button type="button" className="cms-cover-remove" disabled={readOnly} onClick={() => { setValue(null); setImage(null); setLoadError(false) }}>대표 사진 삭제</button>}
      {value && loadError && <p role="status" className="rte-image-error">사진을 불러오지 못했습니다. 사진 변경을 눌러 다시 선택해주세요.</p>}
      {showError && <FieldError message={errorMessage} />}
      <FieldDescription description={field.admin?.description} path={path} />
      {pickerOpen && !readOnly && <ImagePicker metadataReadOnly title="대표 사진 선택" onClose={() => { setPickerOpen(false); button.current?.focus() }} onSelect={next => {
        if (readOnlyRef.current || next.mediaId == null) return
        setValue(next.mediaId)
        setImage(next)
        setLoadError(false)
        setPickerOpen(false)
        button.current?.focus()
      }} />}
    </div>
  )
}
