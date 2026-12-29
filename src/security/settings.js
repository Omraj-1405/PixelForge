export function passwordProblem(value, confirm) {
  if (!value || (confirm!==undefined && !value.trim())) return 'Enter a password.'
  if (/[\u0000-\u001f\u007f]/.test(value)) return 'The password cannot contain control characters.'
  if (new TextEncoder().encode(value).length>127) return 'This PDF password format supports at most 127 UTF-8 bytes. Try a shorter password.'
  if (confirm!==undefined && value!==confirm) return 'The passwords do not match.'
  return ''
}

const clamp=v=>Math.min(1,Math.max(0,v))

// Coordinates are fractions of the displayed page, including crop and rotation.
export function rectangle(page,a,b) {
  const left=clamp(Math.min(a.x,b.x)), top=clamp(Math.min(a.y,b.y))
  const right=clamp(Math.max(a.x,b.x)), bottom=clamp(Math.max(a.y,b.y))
  return {page,left,top,right,bottom}
}


export const securityInfo = {
  lock: ['Add Password','Require a password to open a new copy of your PDF.','Protect PDF','protected'],
  unlock: ['Unlock','Use the opening password to save an unencrypted copy.','Unlock PDF','unlocked'],
  metadata: ['Metadata','Review the document properties, then update or remove them.','Preview changes','properties'],
  redact: ['Redact PDF','Mark the areas to remove and review the rebuilt pages before sharing.','Preview redactions','redacted'],
  erase: ['Watermark Remover','Select separate watermark objects from your own PDF.','Preview removal','cleaned']
}

export const fieldNames={Title:'Title',Author:'Author',Subject:'Subject',Keywords:'Keywords',Creator:'Creator application',Producer:'PDF producer'}
