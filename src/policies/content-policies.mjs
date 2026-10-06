const FIRST_STAGE = 1
const LAST_STAGE = 4

/** @returns {import('payload').Where} */
export function publicContentWhere() {
  /** @type {import('payload').Where} */
  const where = {
    and: [
      { publicationStatus: { equals: 'published' } },
      { deletedAt: { exists: false } },
    ],
  }
  return where
}

/** @param {Date} [now] @returns {import('payload').Where} */
export function publicPopupWhere(now = new Date()) {
  const nowISO = now.toISOString()
  /** @type {import('payload').Where} */
  const where = {
    and: [
      ...publicContentWhere().and ?? [],
      { startAt: { less_than_equal: nowISO } },
      { endAt: { greater_than: nowISO } },
    ],
  }
  return where
}

/** @returns {import('payload').Where} */
export function publicBannerWhere() {
  /** @type {import('payload').Where} */
  const where = {
    and: [
      ...publicContentWhere().and ?? [],
      { isActive: { equals: true } },
    ],
  }
  return where
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadPublicOrAuthenticated({ req }) {
  return req.user ? true : publicContentWhere()
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadPublicPopupsOrAuthenticated({ req }) {
  return req.user ? true : publicPopupWhere()
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadPublicBannersOrAuthenticated({ req }) {
  return req.user ? true : publicBannerWhere()
}

/** @param {import('payload').AccessArgs} args @returns {boolean} */
export function canReadAuthenticated({ req }) {
  return Boolean(req.user)
}

/** @param {import('payload').AccessArgs} args @returns {boolean} */
export function canWriteAuthenticated({ req }) {
  return Boolean(req.user)
}

export function denyAccess() {
  return false
}

/** @param {unknown} value */
export function isAllowedStage(value) {
  return Number.isInteger(value) && value >= FIRST_STAGE && value <= LAST_STAGE
}

/** @param {unknown} value */
export function isAllowedWebURL(value) {
  if (value === undefined || value === null || value === '') return true

  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && Boolean(url.hostname)
  } catch {
    return false
  }
}

/** @param {unknown} startAt @param {unknown} endAt */
export function isValidTimeWindow(startAt, endAt) {
  if (!startAt || !endAt) return false
  const start = Date.parse(startAt)
  const end = Date.parse(endAt)
  return Number.isFinite(start) && Number.isFinite(end) && end > start
}
