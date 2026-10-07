type ButtonSettings = { buttonUrl?: string | null; buttonLabel?: string | null }

/** Blank URLs mean close-only; never invent a destination for a stored label. */
export function popupButtonSettings<T extends object>(data: T, original?: ButtonSettings): T & ButtonSettings {
  const result: T & ButtonSettings = { ...data }
  if (Object.hasOwn(result, 'buttonUrl') && typeof result.buttonUrl === 'string') result.buttonUrl = result.buttonUrl.trim() || null
  const effectiveURL = Object.hasOwn(result, 'buttonUrl') ? result.buttonUrl : original?.buttonUrl
  if (effectiveURL == null || (typeof effectiveURL === 'string' && !effectiveURL.trim())) result.buttonLabel = null
  else if (Object.hasOwn(result, 'buttonLabel') && typeof result.buttonLabel === 'string') result.buttonLabel = result.buttonLabel.trim() || null
  return result
}
