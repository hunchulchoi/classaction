import assert from 'node:assert/strict'
import test from 'node:test'
import { act, createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { hydrateRoot, type Root } from 'react-dom/client'
import { Window } from 'happy-dom'
import { PopupLayer } from '../src/components/public/PopupLayer'

const popups = [{ id: 1, title: '첫 안내', body: '내용' }, { id: 2, title: '다음 안내' }]

async function withPopup(storage: Record<string, string>, check: (window: Window, errors: unknown[]) => Promise<void> | void, blockedStorage = false) {
  const window = new Window({ url: 'https://law.example.com/' })
  const container = window.document.createElement('div')
  container.innerHTML = renderToString(createElement(PopupLayer, { popups }))
  window.document.body.append(container)
  for (const [key, value] of Object.entries(storage)) window.localStorage.setItem(key, value)
  const globals: Record<string, unknown> = {
    window, document: window.document, navigator: window.navigator,
    HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node,
    localStorage: blockedStorage ? { getItem: () => { throw new Error('storage unavailable') }, setItem: () => { throw new Error('storage unavailable') } } : window.localStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
  }
  const previous = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  let root: Root | undefined
  const errors: unknown[] = []
  try {
    for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { configurable: true, value })
    await act(async () => {
      root = hydrateRoot(container as unknown as Element, createElement(PopupLayer, { popups }), { onRecoverableError: error => errors.push(error) })
    })
    await check(window, errors)
  } finally {
    if (root) await act(async () => { root?.unmount() })
    await window.happyDOM.abort()
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
}

test('fresh and expired-hide sessions mount their popup after hydration without errors', async () => {
  const sessions: Record<string, string>[] = [{}, { 'popup-hide-all-today': new Date(Date.now() - 60_000).toISOString() }]
  for (const storage of sessions) {
    await withPopup(storage, (window, errors) => {
      assert.equal(window.document.querySelectorAll('[role="dialog"]').length, 1)
      assert.equal(window.document.querySelector('.popup-title')?.textContent, '첫 안내')
      assert.equal(window.document.body.style.overflow, 'hidden')
      assert.deepEqual(errors, [])
    })
  }
})

test('unavailable storage cannot prevent an active popup from mounting', async () => {
  await withPopup({}, (window, errors) => {
    assert.equal(window.document.querySelector('.popup-title')?.textContent, '첫 안내')
    assert.deepEqual(errors, [])
  }, true)
})

test('active hide-today preference suppresses the queue after matching initial hydration', async () => {
  await withPopup({ 'popup-hide-all-today': new Date(Date.now() + 60_000).toISOString() }, (window, errors) => {
    assert.equal(window.document.querySelectorAll('[role="dialog"]').length, 0)
    assert.equal(window.document.body.style.overflow, '')
    assert.deepEqual(errors, [])
  })
})

test('Escape advances the mounted queue and hide-today dismisses its remainder', async () => {
  await withPopup({}, async (window, errors) => {
    await act(async () => { window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' })) })
    assert.equal(window.document.querySelector('.popup-title')?.textContent, '다음 안내')
    await act(async () => { (window.document.querySelector('.popup-hide-today') as unknown as HTMLButtonElement).click() })
    assert.equal(window.document.querySelectorAll('[role="dialog"]').length, 0)
    assert.ok(Date.parse(window.localStorage.getItem('popup-hide-all-today') ?? '') > Date.now())
    assert.equal(window.document.body.style.overflow, '')
    assert.deepEqual(errors, [])
  })
})
