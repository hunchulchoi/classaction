import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

test('official logo and favicon assets are valid local images with the required dimensions', async () => {
  const logo = await sharp('public/images/brand/jihyanglaw-logo.png').metadata()
  assert.equal(logo.width, 200)
  assert.equal(logo.height, 51)
  const icon = await sharp('public/icon.png').metadata()
  assert.equal(icon.width, 64)
  assert.equal(icon.height, 64)
  assert.equal(icon.hasAlpha, true)
  const touch = await sharp('public/apple-touch-icon.png').metadata()
  assert.equal(touch.width, 180)
  const ico = await readFile('public/favicon.ico')
  assert.deepEqual([...ico.subarray(0, 6)], [0, 0, 1, 0, 3, 0])
  const layout = await readFile('src/app/(frontend)/layout.tsx', 'utf8')
  assert.match(layout, /\/favicon\.ico/)
  assert.match(layout, /\/apple-touch-icon\.png/)
})
