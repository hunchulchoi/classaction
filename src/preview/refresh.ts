interface PreviewMessageTarget {
  postMessage(message: unknown, targetOrigin: string): void
}

export interface PreviewWindow extends PreviewMessageTarget {
  location: { origin: string }
  parent: PreviewMessageTarget
  opener: PreviewMessageTarget | null
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void
  removeEventListener(type: 'message', listener: (event: MessageEvent) => void): void
}

/** Payload sends this event after save, save draft, and autosave, not on unsaved form edits. */
export function listenForPreviewSaves(host: PreviewWindow, refresh: () => void): () => void {
  const editor = host.parent !== host ? host.parent : host.opener
  if (!editor) return () => {}

  const onMessage = (event: MessageEvent) => {
    if (event.origin !== host.location.origin || event.source !== editor) return
    if (event.data && typeof event.data === 'object' && event.data.type === 'payload-document-event') {
      refresh()
    }
  }
  host.addEventListener('message', onMessage)
  // This handshake enables the editor's server-preview save notifications.
  editor.postMessage({ type: 'payload-live-preview', ready: true }, host.location.origin)
  return () => host.removeEventListener('message', onMessage)
}
