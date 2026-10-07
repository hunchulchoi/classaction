import type { CollectionAfterReadHook, CollectionBeforeValidateHook } from 'payload'
import { popupButtonSettings } from '../popups/button-settings'

export const normalizePopupButtonBeforeSave: CollectionBeforeValidateHook = ({ data, originalDoc }) =>
  data ? popupButtonSettings(data, originalDoc) : data

/** Older label-only records are exposed consistently as close-only, without rewriting history. */
export const normalizePopupButtonAfterRead: CollectionAfterReadHook = ({ doc }) => Object.hasOwn(doc, 'buttonUrl') ? popupButtonSettings(doc) : doc
