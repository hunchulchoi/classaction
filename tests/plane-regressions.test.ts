import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

const styles = readFileSync(new URL('../src/app/(frontend)/styles.css', import.meta.url), 'utf8')

test('public sticky CTA is visible on desktop and compact screens keep floating banners from covering content', () => {
  assert.doesNotMatch(styles, /\.cta-bar\s*\{\s*display:\s*none;/)
  assert.doesNotMatch(styles, /@media\s*\(max-width:\s*800px\)[\s\S]*?\.floating-banner-panel\s*\{\s*display:\s*none;/)
  assert.match(styles, /\.floating-banner\.is-collapsed\s+\.floating-banner-panel\s*\{\s*display:\s*none;/)
  assert.match(styles, /\.floating-banner-panel\s*\{[^}]*max-height:\s*50dvh/s)
  const banner = readFileSync(new URL('../src/components/public/FloatingBanners.tsx', import.meta.url), 'utf8')
  assert.match(banner, /className=\{`floating-banner\$\{collapsed \? ' is-collapsed' : ''\}`\}/)
})

test('popup scrolling stays inside the modal and its hint dismisses after scrolling begins', () => {
  assert.match(styles, /\.popup-body\s*\{[^}]*overscroll-behavior:\s*contain/s)
  const component = readFileSync(new URL('../src/components/public/PopupLayer.tsx', import.meta.url), 'utf8')
  assert.match(component, /setReachedEnd\(!scrollable\s*\|\|\s*el\.scrollTop\s*>\s*12\)/)
})
