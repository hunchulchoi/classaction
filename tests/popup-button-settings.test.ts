import assert from 'node:assert/strict'
import test from 'node:test'
import { popupButtonSettings } from '../src/popups/button-settings'
import { Popups } from '../src/collections/Popups'

test('close-only popups never default or expose an orphan CTA label', () => {
  assert.deepEqual(popupButtonSettings({ buttonLabel: '안내 확인' }), { buttonLabel: null })
  assert.deepEqual(popupButtonSettings({ buttonUrl: '  ', buttonLabel: '안내 확인' }), { buttonUrl: null, buttonLabel: null })
  const label = Popups.fields.find((field) => 'name' in field && field.name === 'buttonLabel')
  assert.ok(label && label.type === 'text')
  assert.equal(label.defaultValue, undefined)
  assert.equal(label.admin?.condition?.({}, { buttonUrl: null }, {} as never), false)
  assert.equal(label.admin?.condition?.({}, { buttonUrl: 'https://example.com' }, {} as never), true)
})

test('partial updates preserve configured links but removing a URL also removes its label', () => {
  const original = { buttonUrl: 'https://example.com', buttonLabel: '진행 상황' }
  assert.deepEqual(popupButtonSettings({ title: '새 제목' }, original), { title: '새 제목' })
  assert.deepEqual(popupButtonSettings({ buttonUrl: null }, original), { buttonUrl: null, buttonLabel: null })
  assert.deepEqual(popupButtonSettings({ title: '새 제목' }, { buttonUrl: null, buttonLabel: '옛 문구' }), { title: '새 제목', buttonLabel: null })
  assert.equal(original.buttonLabel, '진행 상황', 'normalization does not mutate history')
})

test('popup button input is trimmed and blank custom labels allow the public fallback', () => {
  assert.deepEqual(popupButtonSettings({ buttonUrl: ' https://example.com ', buttonLabel: ' 안내 ' }), { buttonUrl: 'https://example.com', buttonLabel: '안내' })
  assert.deepEqual(popupButtonSettings({ buttonUrl: 'https://example.com', buttonLabel: ' ' }), { buttonUrl: 'https://example.com', buttonLabel: null })
})

test('collection normalization fixes legacy read output and cleans up on the next save', async () => {
  const beforeSave = Popups.hooks?.beforeValidate?.[0]
  const afterRead = Popups.hooks?.afterRead?.[0]
  assert.ok(beforeSave)
  assert.ok(afterRead)
  const legacy = { id: 1, buttonUrl: null, buttonLabel: '옛 문구' }
  assert.deepEqual(await afterRead({ doc: legacy } as never), { id: 1, buttonUrl: null, buttonLabel: null })
  assert.equal(legacy.buttonLabel, '옛 문구', 'read projection preserves stored history')
  assert.deepEqual(await beforeSave({ data: { body: '안내문' }, originalDoc: legacy } as never), { body: '안내문', buttonLabel: null })
})

 test('partial reads do not clear CTA labels when the URL was not selected', async () => {
  const afterRead = Popups.hooks?.afterRead?.[0]
  assert.ok(afterRead)
  assert.deepEqual(await afterRead({ doc: { id: 2, buttonLabel: '진행 상황' } } as never), { id: 2, buttonLabel: '진행 상황' })
 })
