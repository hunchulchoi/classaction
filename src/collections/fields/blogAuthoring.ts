import type { Field } from 'payload'

type FieldPlacement = string | string[]

interface AuthoringLayout {
  canvas: string[]
  sidebar: string[]
  hidden?: string[]
  groups: {
    label: string
    fields: FieldPlacement[]
    collapsed?: boolean
  }[]
}

/** Reorder only the admin form: unnamed rows and collapsibles retain root API paths. */
export function blogAuthoringFields(fields: Field[], layout: AuthoringLayout): Field[] {
  const remaining = new Map(fields.map((field) => {
    if (!('name' in field)) throw new Error('Authoring layout expects named data fields.')
    return [field.name, field] as const
  }))

  const take = (name: string): Field => {
    const field = remaining.get(name)
    if (!field) throw new Error(`Authoring field "${name}" is missing or used twice.`)
    remaining.delete(name)
    return field
  }

  const canvas = layout.canvas.map(take)
  const sidebar = layout.sidebar.map((name): Field => {
    const field = take(name)
    return { ...field, admin: { ...field.admin, position: 'sidebar' } } as Field
  })
  const groups = layout.groups.map(({ label, fields: placements, collapsed = true }): Field => ({
    type: 'collapsible',
    label,
    admin: { position: 'sidebar', initCollapsed: collapsed, className: 'cms-settings-group' },
    fields: placements.map((placement): Field => {
      if (typeof placement === 'string') return take(placement)
      return {
        type: 'row',
        fields: placement.map((name): Field => {
          const field = take(name)
          return { ...field, admin: { ...field.admin, width: `${100 / placement.length}%` } } as Field
        }),
      }
    }),
  }))
  const hidden = (layout.hidden ?? []).map((name): Field => {
    const field = take(name)
    return { ...field, admin: { ...field.admin, hidden: true } } as Field
  })

  if (remaining.size) {
    throw new Error(`Authoring fields need a placement: ${[...remaining.keys()].join(', ')}`)
  }
  return [...canvas, ...sidebar, ...groups, ...hidden]
}
