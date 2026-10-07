export interface PopupSection {
  heading: string
  text: string
}

export function visiblePopups<T extends { id: number | string }>(
  popups: T[],
  hiddenIds: Set<string>,
  hideAll: boolean,
): T[] {
  return hideAll ? [] : popups.filter((popup) => !hiddenIds.has(String(popup.id)))
}

export function popupDismissIndex(currentIndex: number, queueLength: number, hideToday: boolean): number {
  return hideToday ? queueLength : currentIndex + 1
}


/** Parse the `## heading` and blank-line convention used by the reference demo. */
export function parsePopupContent(body: string): PopupSection[] {
  const sections: PopupSection[] = []
  let current: PopupSection | undefined

  for (const line of body.split('\n')) {
    const heading = line.match(/^##\s*(.*)$/)
    if (heading) {
      current = { heading: heading[1].trim(), text: '' }
      sections.push(current)
    } else if (current) {
      current.text += `${current.text ? '\n' : ''}${line}`
    } else {
      current = { heading: '', text: line }
      sections.push(current)
    }
  }

  return sections.map(section => ({ ...section, text: section.text.trim() })).filter(section => section.heading || section.text)
}
