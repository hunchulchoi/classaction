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

/**
 * `?draft=true` 요청 여부. 미인증 요청에 초안 버전을 노출하지 않기 위해
 * 공개 읽기 정책에서 반드시 차단한다.
 * @param {import('payload').PayloadRequest} req
 */
export function isDraftRequest(req) {
  const draft = req?.query?.draft
  return draft === 'true' || draft === true || req?.draft === true
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadPublicOrAuthenticated({ req }) {
  if (hasActiveSession(req.user) && req.user.role === 'admin') return true
  if (hasActiveSession(req.user) && req.user.role === 'editor') {
    return { deletedAt: { exists: false } }
  }
  if (isDraftRequest(req)) return false
  return publicContentWhere()
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadPublicPopupsOrAuthenticated({ req }) {
  if (hasActiveSession(req.user) && req.user.role === 'admin') return true
  if (hasActiveSession(req.user) && req.user.role === 'editor') {
    return { deletedAt: { exists: false } }
  }
  if (isDraftRequest(req)) return false
  return publicPopupWhere()
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadPublicBannersOrAuthenticated({ req }) {
  if (hasActiveSession(req.user) && req.user.role === 'admin') return true
  if (hasActiveSession(req.user) && req.user.role === 'editor') {
    return { deletedAt: { exists: false } }
  }
  if (isDraftRequest(req)) return false
  return publicBannerWhere()
}

/** @param {{ _sid?: unknown, sessions?: Array<{ id?: unknown, expiresAt?: unknown }> } | null | undefined} user @param {Date} [now] */
export function hasActiveSession(user, now = new Date()) {
  if (!user || typeof user._sid !== 'string' || !Array.isArray(user.sessions)) return false
  const session = user.sessions.find(({ id }) => id === user._sid)
  if (!session || typeof session.expiresAt !== 'string') return false
  const expiresAt = Date.parse(session.expiresAt)
  return Number.isFinite(expiresAt) && expiresAt > now.getTime()
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canReadUser({ req }) {
  if (!hasActiveSession(req.user)) return false
  if (req.user.role === 'admin') return true
  if (req.user.role === 'editor') return { id: { equals: req.user.id } }
  return false
}

/** @param {{ req: import('payload').PayloadRequest }} args @returns {boolean} */
export function canReadAdmin({ req }) {
  return hasActiveSession(req.user) && req.user.role === 'admin'
}

/** @param {{ req: import('payload').PayloadRequest }} args @returns {boolean} */
export function canManageUsers({ req }) {
  return canReadAdmin({ req })
}

/** @param {{ req: import('payload').PayloadRequest }} args @returns {boolean} */
export function canManageSensitiveContent({ req }) {
  return canReadAdmin({ req })
}

/** @param {import('payload').AccessArgs} args @returns {boolean} */
export function canReadAuthenticated({ req }) {
  return hasActiveSession(req.user)
}

/** @param {import('payload').AccessArgs} args @returns {boolean} */
export function canWriteAuthenticated({ req }) {
  return hasActiveSession(req.user) && ['admin', 'editor'].includes(req.user.role)
}

/** @param {import('payload').AccessArgs} args @returns {import('payload').AccessResult} */
export function canUpdateContent({ req }) {
  if (!hasActiveSession(req.user)) return false
  if (req.user.role === 'admin') return true
  if (req.user.role === 'editor') {
    return {
      and: [
        { publicationStatus: { equals: 'draft' } },
        { deletedAt: { exists: false } },
      ],
    }
  }
  return false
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
