'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import { RichTextEditor } from '../editor/RichTextEditor'

type Props = {
  field: { label?: string; admin?: { description?: string } }
  path: string
  required?: boolean
  readOnly?: boolean
}

export function ContentDocField({ field, path, required, readOnly = false }: Props) {
  const { value, setValue, showError, errorMessage } = useField<unknown>({ path })
  return (
    <div className="field-type json content-doc-field">
      <FieldLabel label={field.label} path={path} required={required} />
      <RichTextEditor value={value} onChange={setValue} readOnly={readOnly} />
      {showError && <FieldError message={errorMessage} />}
      <FieldDescription description={field.admin?.description} path={path} />
    </div>
  )
}
