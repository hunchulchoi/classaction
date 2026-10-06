import assert from 'node:assert/strict'
import test from 'node:test'
import { Lawsuits } from '../src/collections/Lawsuits'
import { Notices } from '../src/collections/Notices'
import { FAQs } from '../src/collections/FAQs'
import { Popups } from '../src/collections/Popups'
import { Banners } from '../src/collections/Banners'

const collections = { lawsuits: Lawsuits, notices: Notices, faqs: FAQs, popups: Popups, banners: Banners }

test('authoring collections autosave server drafts without touching published content', () => {
  for (const [slug, collection] of Object.entries(collections)) {
    const versions = collection.versions as { drafts?: { autosave?: { interval?: number } | boolean; validate?: boolean }; maxPerDoc?: number } | boolean
    assert.ok(versions && typeof versions === 'object', `${slug} must enable versions`)
    const autosave = (versions as { drafts: { autosave: { interval: number } | boolean } }).drafts.autosave
    assert.ok(autosave, `${slug} must autosave drafts`)
    assert.ok(
      typeof autosave === 'object' && typeof autosave.interval === 'number' && autosave.interval <= 2000,
      `${slug} autosave interval must be responsive`,
    )
    assert.equal((versions as { drafts: { validate: boolean } }).drafts.validate, false, `${slug} drafts skip required-field checks until publish`)
    assert.ok((versions as { maxPerDoc: number }).maxPerDoc >= 50, `${slug} keeps bounded version history`)
  }
})

test('authoring collections lock documents during concurrent edits', () => {
  for (const [slug, collection] of Object.entries(collections)) {
    const lock = collection.lockDocuments
    assert.ok(lock && typeof lock === 'object' && lock.duration > 0, `${slug} must lock documents against silent overwrites`)
  }
})
