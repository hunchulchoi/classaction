'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { listMediaImagePage, uploadMediaImage, validateImageFile, type EditorImageAttrs, type MediaLibraryItem } from '../../editor/media-images'

export type ImagePickerProps = {
  onSelect: (image: EditorImageAttrs) => void
  onClose: () => void
  initialImage?: EditorImageAttrs
  title?: string
  metadataReadOnly?: boolean
}

export function ImagePicker({ onSelect, onClose, initialImage, title = '본문에 사진 넣기', metadataReadOnly = false }: ImagePickerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const headingId = useId()
  const altId = useId()
  const captionId = useId()
  const [tab, setTab] = useState<'upload' | 'library'>(initialImage ? 'library' : 'upload')
  const [file, setFile] = useState<File>()
  const [preview, setPreview] = useState('')
  const [selected, setSelected] = useState<EditorImageAttrs | undefined>(initialImage)
  const [alt, setAlt] = useState(initialImage?.alt ?? '')
  const [caption, setCaption] = useState(initialImage?.caption ?? '')
  const [search, setSearch] = useState('')
  const [images, setImages] = useState<MediaLibraryItem[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [nextPage, setNextPage] = useState<number>()
  const moreController = useRef<AbortController | undefined>(undefined)
  const libraryGeneration = useRef(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const metadataLocked = metadataReadOnly && tab === 'library'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    libraryGeneration.current += 1
    moreController.current?.abort()
    setLoadingMore(false)
    if (tab !== 'library') return
    const controller = new AbortController()
    setLoading(true)
    setImages([])
    setNextPage(undefined)
    const timer = setTimeout(() => {
      listMediaImagePage(search, 1, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return
          setImages(result.items)
          setNextPage(result.nextPage)
          setError('')
        })
        .catch((reason: unknown) => {
          if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : '사진 목록을 불러오지 못했습니다.')
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    }, 250)
    return () => { clearTimeout(timer); controller.abort(); moreController.current?.abort() }
  }, [search, tab])

  const loadMore = async () => {
    if (!nextPage || loadingMore) return
    const generation = libraryGeneration.current
    const controller = new AbortController()
    moreController.current = controller
    setLoadingMore(true)
    setError('')
    try {
      const result = await listMediaImagePage(search, nextPage, controller.signal)
      if (controller.signal.aborted || generation !== libraryGeneration.current) return
      setImages((current) => [...current, ...result.items.filter((item) => !current.some((saved) => saved.id === item.id))])
      setNextPage(result.nextPage)
    } catch (reason) {
      if (!controller.signal.aborted && generation === libraryGeneration.current) setError(reason instanceof Error ? reason.message : '사진 목록을 불러오지 못했습니다.')
    } finally {
      if (!controller.signal.aborted && generation === libraryGeneration.current) setLoadingMore(false)
    }
  }

  const chooseFile = (next?: File) => {
    if (!next) return
    const issue = validateImageFile(next)
    if (issue) { setError(issue); return }
    setFile(next)
    setError('')
    setSelected(undefined)
    setTab('upload')
  }

  const chooseImage = (image: MediaLibraryItem) => {
    setSelected({ src: image.url, alt: image.alt, caption: image.caption, mediaId: image.id })
    setAlt(image.alt)
    setCaption(image.caption ?? '')
    setError('')
  }

  const insert = async () => {
    if (!metadataLocked && !alt.trim()) { setError('사진 설명을 입력해 주세요.'); dialog.current?.querySelector<HTMLInputElement>('[data-image-alt]')?.focus(); return }
    if (tab === 'upload' && !file || tab === 'library' && !selected) { setError('넣을 사진을 선택해 주세요.'); return }
    setBusy(true)
    setError('')
    try {
      const uploaded = tab === 'upload' && file ? await uploadMediaImage(file, alt, caption) : undefined
      const image = uploaded ? { src: uploaded.url, mediaId: uploaded.id } : selected!
      onSelect(metadataLocked ? { ...selected! } : { ...image, alt: alt.trim(), caption: caption.trim() })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '사진을 넣지 못했습니다. 다시 시도해 주세요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="rte-image-dialog"
      aria-labelledby={headingId}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}
    >
      <div className="rte-image-dialog__header">
        <div><h2 id={headingId}>{title}</h2><p>사진을 올리거나 저장된 사진을 선택하세요.</p></div>
        <button type="button" className="rte-btn" aria-label="사진 선택 닫기" disabled={busy} onClick={onClose}>닫기</button>
      </div>
      <div className="rte-image-dialog__tabs" role="tablist" aria-label="사진 선택 방법">
        <button type="button" role="tab" aria-selected={tab === 'upload'} className="rte-btn" disabled={busy} onClick={() => { setTab('upload'); setError('') }}>새 사진 올리기</button>
        <button type="button" role="tab" aria-selected={tab === 'library'} className="rte-btn" disabled={busy} onClick={() => { setTab('library'); setError('') }}>저장된 사진</button>
      </div>
      <div className="rte-image-dialog__body" aria-busy={busy}>
        {tab === 'upload' ? (
          <div className="rte-image-upload">
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="업로드할 사진 파일" disabled={busy} onChange={(event) => chooseFile(event.target.files?.[0])} />
            <button
              type="button" className="rte-image-dropzone" disabled={busy} onClick={() => fileInput.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => { event.preventDefault(); if (!busy) chooseFile(event.dataTransfer.files[0]) }}
            >
              {preview ? <img src={preview} alt="선택한 사진 미리보기" className="rte-image-preview" /> : <><strong>사진을 끌어 놓거나 클릭해서 선택</strong><span>JPEG · PNG · WebP / 최대 10 MB</span></>}
              {file ? <span>{file.name} · 다른 사진 선택</span> : null}
            </button>
          </div>
        ) : (
          <div>
            <input type="search" aria-label="저장된 사진 검색" placeholder="사진 설명이나 파일명 검색" value={search} disabled={busy} onChange={(event) => setSearch(event.target.value)} />
            {loading ? <p role="status">사진을 불러오는 중…</p> : images.length ? (
              <div className="rte-image-library">
                {images.map((image) => <button
                  key={image.id} type="button" className={`rte-image-card${selected?.mediaId === image.id ? ' rte-image-card--selected' : ''}`}
                  aria-pressed={selected?.mediaId === image.id} disabled={busy} onClick={() => chooseImage(image)}
                ><img src={image.thumbnailURL ?? image.url} alt="" /><span>{image.alt || image.filename || '설명 없는 사진'}</span></button>)}
              </div>
            ) : <p>일치하는 사진이 없습니다. 새 사진을 올려 주세요.</p>}
            {!loading && nextPage ? <button type="button" className="rte-btn rte-image-more" disabled={busy || loadingMore} onClick={() => void loadMore()}>{loadingMore ? '사진을 더 불러오는 중…' : '사진 더보기'}</button> : null}
            {selected ? <div className="rte-image-selection"><img src={selected.src} alt="선택한 사진 미리보기" className="rte-image-preview" /><p>선택한 사진</p></div> : null}
          </div>
        )}
        <label htmlFor={altId}>사진 설명 <span aria-hidden="true">*</span></label>
        <input id={altId} data-image-alt value={metadataLocked ? selected?.alt ?? '' : alt} maxLength={500} disabled={busy} readOnly={metadataLocked} aria-required={!metadataLocked} placeholder="예: 법무법인 지향 상담 공간" onChange={(event) => setAlt(event.target.value)} />
        <p className="rte-image-help">{metadataLocked ? '저장된 사진의 설명을 그대로 사용합니다.' : '사진을 보지 못하는 방문자에게 전달할 설명입니다.'}</p>
        <label htmlFor={captionId}>사진 아래 설명 (선택)</label>
        <input id={captionId} value={metadataLocked ? selected?.caption ?? '' : caption} maxLength={1000} disabled={busy} readOnly={metadataLocked} placeholder="사진과 함께 보여 줄 짧은 글" onChange={(event) => setCaption(event.target.value)} />
        {error ? <p role="alert" className="rte-image-error">{error}</p> : null}
      </div>
      <div className="rte-image-dialog__actions">
        <button type="button" className="rte-btn" disabled={busy} onClick={onClose}>취소</button>
        <button type="button" className="rte-btn rte-btn--primary" disabled={busy || (tab === 'upload' ? !file : !selected)} onClick={() => void insert()}>{busy ? '사진을 올리는 중…' : '이 사진 넣기'}</button>
      </div>
    </dialog>
  )
}
