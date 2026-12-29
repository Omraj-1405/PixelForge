import { PDFName, PDFDict, PDFTextField, PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup } from 'pdf-lib'
import { lengthOf } from './layout.js'

function formOf(doc) {
  const acro = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict)
  // Calling pdf-lib's getForm on an XFA document would discard the XFA data.
  if (!acro || acro.has(PDFName.of('XFA'))) return null
  return doc.getForm()
}

function describe(field) {
  if (field.isReadOnly()) return
  const name = field.getName()
  if (field instanceof PDFTextField) {
    if (field.isPassword() || field.isFileSelector() || field.isRichFormatted()) return
    return { name, type:'text', multiline:field.isMultiline(), max:field.getMaxLength(), value:field.getText() || '' }
  }
  if (field instanceof PDFCheckBox) return { name, type:'check', value:field.isChecked() }
  if (field instanceof PDFRadioGroup) return { name, type:'radio', values:field.getOptions(), value:field.getSelected() || '' }
  if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
    if (field.isMultiselect()) return
    return { name, type:'choice', values:field.getOptions(), value:field.getSelected()[0] || '' }
  }
}

export function fieldsOf(doc) {
  try {
    const form = formOf(doc)
    if (!form) return []
    const pages = new Map(doc.getPages().map((page,i)=>[page.ref.toString(), i+1]))
    const widgetPages = new Map()
    for (const [index,page] of doc.getPages().entries()) {
      for (const ref of page.node.Annots()?.asArray() || []) widgetPages.set(String(ref), index+1)
    }
    const fields = []
    for (const field of form.getFields()) {
      try {
        const item = describe(field)
        if (!item) continue
        const widget = field.acroField.getWidgets()[0]
        if (!widget) continue
        const widgetRef = doc.context.getObjectRef(widget.dict)
        const page = pages.get(String(widget.P())) || widgetPages.get(String(widgetRef)) || 1
        fields.push({ ...item, page })
      } catch { /* A single unsupported widget should not block other fields. */ }
    }
    return fields
  } catch { return [] }
}

export function applyForms(doc, edits) {
  if (!edits.length) return
  const form = formOf(doc)
  if (!form) throw new Error('This PDF has no supported fillable form.')
  for (const edit of edits) {
    const field = form.getField(edit.name)
    const info = describe(field)
    if (!info) throw new Error('A selected field is locked or unsupported.')
    const value = edit.value
    if (info.type === 'text') {
      if (typeof value !== 'string' || (info.max && value.length > info.max)) throw new Error('Check the length of ' + info.name + '.')
      for (const line of value.split(/\r?\n/)) lengthOf(line,'Helvetica',12)
      field.setText(value)
    } else if (info.type === 'check') {
      if (typeof value !== 'boolean') throw new Error('Choose a checkbox value.')
      value ? field.check() : field.uncheck()
    } else {
      if (!info.values.includes(value)) throw new Error('Select an available option in ' + info.name + '.')
      field.select(value)
    }
    // Only regenerate fields that were edited. Never flatten the form.
    field.defaultUpdateAppearances(form.getDefaultFont())
  }
}
