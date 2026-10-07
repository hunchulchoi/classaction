import assert from 'node:assert/strict'
import test from 'node:test'
import { Lawsuits } from '../src/collections/Lawsuits'
import { Notices } from '../src/collections/Notices'
import { FAQs } from '../src/collections/FAQs'
import { Banners } from '../src/collections/Banners'
import { publicationStatusLabel } from '../src/admin/publication-status'

test('document status section reflects the content publication field across versioned collections', () => {
  for (const collection of [Lawsuits, Notices, FAQs, Banners]) {
    const status = (collection.admin?.components as { edit?: { Status?: unknown } } | undefined)?.edit?.Status
    assert.equal(status, '@/components/admin/PublicationStatus#PublicationStatus', `${collection.slug} must replace Payload version status`)
  }
  assert.equal(publicationStatusLabel('published'), '발행')
  assert.equal(publicationStatusLabel('private'), '비공개')
  assert.equal(publicationStatusLabel('draft'), '초안')
})
