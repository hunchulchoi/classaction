import assert from 'node:assert/strict'
import test from 'node:test'
import { listenForPreviewSaves, type PreviewWindow } from '../src/preview/refresh'

function previewWindow(popup = false) {
  const messages: unknown[] = []
  const target = { postMessage: (message: unknown, origin: string) => messages.push({ message, origin }) }
  const listeners = new Set<(event: MessageEvent) => void>()
  const host: PreviewWindow = {
    postMessage: () => assert.fail('preview must not send messages to itself'),
    location: { origin: 'https://law.example.com' },
    parent: target,
    opener: popup ? target : null,
    addEventListener: (_type, listener) => { listeners.add(listener) },
    removeEventListener: (_type, listener) => { listeners.delete(listener) },
  }
  if (popup) host.parent = host
  return { host, target, messages, listeners }
}

test('embedded and popup previews announce readiness once and refresh on trusted saved events only', () => {
  for (const popup of [false, true]) {
    const { host, target, messages, listeners } = previewWindow(popup)
    let refreshes = 0
    const stop = listenForPreviewSaves(host, () => { refreshes++ })
    assert.deepEqual(messages, [{ message: { type: 'payload-live-preview', ready: true }, origin: host.location.origin }])
    const send = (data: unknown, origin = host.location.origin, source: unknown = target) => {
      for (const listener of listeners) listener({ data, origin, source } as MessageEvent)
    }
    send({ type: 'payload-document-event' }, 'https://other.example.com')
    send({ type: 'payload-document-event' }, host.location.origin, {})
    send({ type: 'payload-live-preview', data: { title: 'unsaved edit' } })
    send(null)
    send('payload-document-event')
    assert.equal(refreshes, 0)
    send({ type: 'payload-document-event' })
    send({ type: 'payload-document-event' })
    assert.equal(refreshes, 2, 'save and subsequent autosave each refresh the saved server preview')
    assert.equal(messages.length, 1, 'refresh events must not resend readiness and create a loop')
    stop()
    send({ type: 'payload-document-event' })
    assert.equal(refreshes, 2)
    assert.equal(listeners.size, 0)
  }
})

test('standalone preview does not send a readiness message to itself', () => {
  const { host, listeners, messages } = previewWindow()
  host.parent = host
  const stop = listenForPreviewSaves(host, () => assert.fail('standalone preview has no editor source'))
  assert.equal(listeners.size, 0)
  assert.equal(messages.length, 0)
  stop()
})
