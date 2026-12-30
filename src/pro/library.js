import {additions} from '../suite/catalog.js'
import {tools, toolPath} from '../data/tools.js'

export const bookKey='pixelforge.tools.v1'
export const batchTool={icon:'batch',name:'Batch processing',color:'violet'}
export const catalog=[...tools,...additions,batchTool]
export const pathFor=tool=>tool.icon==='batch'?'/batch':tool.path || toolPath(tool)
export const currentTool=path=>catalog.find(tool=>pathFor(tool)===path)

// Only catalogue names are allowed in these two arrays. Never persist user data.
function names(input) {
  return Array.isArray(input) ? [...new Set(input.filter(name=>catalog.some(t=>t.name===name)))] : []
}

export function cleaned(value) {
  return {favourites:names(value?.favourites),recent:names(value?.recent).slice(0,8)}
}

export function readBook() {
  try {return cleaned(JSON.parse(localStorage.getItem(bookKey)))}
  catch {return cleaned(null)}
}

export function saveBook(value) {
  try {localStorage.setItem(bookKey,JSON.stringify(cleaned(value)));return true}
  catch {return false}
}

export function updateBook(book,action,name) {
  if (action==='clear') return {...book,recent:[]}
  if (action==='visit') return cleaned({...book,recent:[name,...book.recent]})
  const list=book.favourites
  return cleaned({...book,favourites:list.includes(name)?list.filter(n=>n!==name):[name,...list]})
}

export function destinations(current,kind) {
  if (kind==='locked') return tools.filter(t=>t.icon==='unlock')
  if (kind==='images') return tools.filter(t=>t.icon==='photo')
  const priority=['compress','merge','edit','rotate','split','lock','ocr']
  const weight=t=>priority.includes(t.icon)?priority.indexOf(t.icon):99
  return tools.filter(t=>t.icon!==current && !['photo','unlock'].includes(t.icon) && toolPath(t))
    .sort((a,b)=>weight(a)-weight(b))
}

export function shortcut(event,home,viewer) {
  if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey ||
      event.target?.closest?.('input, textarea, select, [contenteditable], [role="textbox"], dialog')) return ''
  if (event.altKey) return ''
  if (event.key==='?') return 'keys'
  if (home) return ({f:'favourites',r:'recent',b:'batch',o:'open'})[event.key]||''
  if (viewer) return ({'[':'previous',']':'next','+':'in','=':'in','-':'out','0':'fit'})[event.key]||''
  return ''
}
