// All editing coordinates are in page units, measured from the top left of
// the visible, rotated page. Both the SVG overlay and the PDF use this layout.
import { Encodings, Font } from '@pdf-lib/standard-fonts'
import { parseGroups, compactRange } from '../lib/organise.js'

export const types = {
  text: 'Text', image: 'Image', sign: 'Signature', form: 'Forms', replace: 'Change text',
  shape: 'Shape', link: 'Link', cover: 'Whiteout', highlight: 'Highlight', pen: 'Draw', note: 'Sticky note', stamp: 'Stamp',
  water: 'Watermark', numbers: 'Page numbers', margin: 'Header & footer'
}
export const modes = {
  edit: 'text', pen: 'highlight', stamp: 'stamp', water: 'water', numbers: 'numbers', margin: 'margin'
}
export const repeat = kind => ['water', 'numbers', 'margin'].includes(kind)
export const positions = ['Top left','Top centre','Top right','Middle left','Centre','Middle right','Bottom left','Bottom centre','Bottom right']
export const fonts = ['Helvetica','Helvetica-Bold','Helvetica-Oblique','Helvetica-BoldOblique','Times-Roman','Times-Bold','Times-Italic','Courier']
export const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value))

export function newLayer(kind, page, count) {
  const size = { text: 18, shape:72, link:24, cover:24, image: 36, sign: 30, highlight: 18, pen: 3, note: 22, stamp: 25, water: 48, numbers: 12, margin: 12 }
  return {
    kind, page, size: size[kind] || 12, x: .5, y: .5,
    shape:'Rectangle', thickness:2, filled:false, url:'', underline:false,
    color: ({ cover:'#ffffff', link:'#1948ca', shape:'#6b43df', highlight: '#ffda24', pen: '#3059db', stamp: '#087961', water: '#65677c', note: '#ffc534' })[kind] || '#182441',
    opacity: kind === 'water' ? 24 : kind === 'highlight' ? 42 : 100,
    angle: kind === 'water' ? -30 : kind === 'stamp' ? -10 : 0,
    font: ['stamp','water'].includes(kind) ? 'Helvetica-Bold' : 'Helvetica',
    text: kind === 'water' || kind === 'stamp' ? 'DRAFT' : '',
    range: count === 1 ? '1' : '1-' + count,
    position: kind === 'numbers' ? 'Bottom centre' : 'Centre',
    header: '', footer: '', align: 'Centre', start: 1, pattern: 'Page # of N',
    medium: 'Text', width: 30
  }
}

export function frame(view, rotation = 0) {
  const [x, y, x1, y1] = view
  const w = x1 - x, h = y1 - y
  const r = ((rotation % 360) + 360) % 360
  const matrix = {
    0: [1,0,0,1,x,y], 90: [0,1,-1,0,x1,y],
    180: [-1,0,0,-1,x1,y1], 270: [0,-1,1,0,x,y1]
  }[r]
  if (!matrix || !(w > 0 && h > 0)) throw new Error('This page has an invalid size or rotation.')
  return { w: r % 180 ? h : w, h: r % 180 ? w : h, matrix }
}

export function pageFrame(page) {
  const media = page.getMediaBox(), crop = page.getCropBox()
  const area = box => [box.x, box.y, box.x + box.width, box.y + box.height]
  const a = area(media), b = area(crop)
  const intersection = a.map((v,i) => i < 2 ? Math.max(v,b[i]) : Math.min(v,b[i]))
  const [x,y,x1,y1] = intersection
  return frame(x1 > x && y1 > y ? intersection : a, page.getRotation().angle)
}

export function inPDF({ matrix: [a,b,c,d,e,f], h }, x, y) {
  return [a*x + c*(h-y) + e, b*x + d*(h-y) + f]
}

const metrics = new Map()
export function lengthOf(text, font, size) {
  if (!metrics.has(font)) metrics.set(font, Font.load(font))
  const face = metrics.get(font)
  let units = 0
  for (const char of text) {
    const n = char.codePointAt(0)
    if (n < 32 || !Encodings.WinAnsi.canEncodeUnicodeCodePoint(n)) {
      throw new Error('The standard PDF fonts cannot print “' + char + '”. Use Western European text or insert an image.')
    }
    const glyph = Encodings.WinAnsi.encodeUnicodeCodePoint(n)
    units += face.getWidthOfGlyph(glyph.name) ?? 500
  }
  return units * size / 1000
}

export function selectPages(item, count) {
  if (!repeat(item.kind)&&!(item.kind==='stamp'&&item.multi)) return [item.page]
  const pages = parseGroups(item.range, count).flat()
  return pages.sort((a,b) => a-b)
}

export function normalise(item, count) {
  if (!item) throw new Error('Choose an editing tool.')
  const { kind, size, page } = item
  if (!Number.isInteger(page) || page < 1 || page > count) throw new Error('Choose an existing page.')
  if (kind==='pageAction'){
    if(![0,90,180,270].includes(item.turn))throw Error('Choose a quarter turn.')
    return {...item,pages:[page]}
  }
  if (kind==='link'){
    let url
    try{url=new URL(item.url)}catch{}
    if(!url||!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Enter a web address starting with https:// or http://.')
    item={...item,url:url.href,angle:0}
  }
  if (!Object.hasOwn(types, kind)) throw new Error('Unknown edit.')
  if (kind === 'form' || kind === 'replace') return item
  if (!Number.isFinite(size) || size <= 0) throw new Error('Choose a positive size.')
  if (item.asset && !Number.isFinite(item.asset.aspect)) throw new Error('Choose a valid image.')
  if (['image','sign'].includes(kind) || (['water','stamp'].includes(kind) && item.medium === 'Image')) {
    if (!item.asset) throw new Error(kind === 'sign' ? 'Draw or choose a signature first.' : 'Choose a JPG or PNG first.')
  }
  if (kind === 'pen' && !item.points?.length) throw new Error('Draw a stroke directly on the page.')
  if (kind === 'numbers' && (!Number.isSafeInteger(item.start) || item.start < 0)) throw new Error('Enter a whole start number of 0 or more.')
  if (kind === 'margin' && !(item.header.trim() || item.footer.trim())) throw new Error('Enter a header, a footer or both.')
  if (['text','note'].includes(kind) || (['water','stamp'].includes(kind) && item.medium === 'Text')) {
    if (!item.text.trim()) throw new Error('Enter some text first.')
  }
  if (kind !== 'note') {
    const values = kind === 'margin' ? [item.header, item.footer] :
      ['water','stamp'].includes(kind) && item.medium === 'Image' ? [] : [item.text]
    for (const v of values) for (const line of v.split('\n')) lengthOf(line, item.font, size)
  }
  const pages = selectPages(item, count)
  return { ...item, pages, range: compactRange(pages) }
}

export function pointBox(points) {
  let x=Infinity, y=Infinity, right=-Infinity, bottom=-Infinity
  for (const [a,b] of points) {
    x=Math.min(x,a); y=Math.min(y,b); right=Math.max(right,a); bottom=Math.max(bottom,b)
  }
  return { x, y, w: Math.max(right-x,.1), h: Math.max(bottom-y,.1) }
}

export function stroke(points, item, view) {
  const box = pointBox(points)
  const width = Math.max(box.w, item.size), height = Math.max(box.h, item.size)
  return { ...item, x:(box.x+box.w/2)/view.w, y:(box.y+box.h/2)/view.h,
    strokeWidth:width, strokeHeight:height,
    points:points.map(([x,y])=>[x-box.x-box.w/2,y-box.y-box.h/2]) }
}

export function pathData(points) {
  return points.map(([x,y],i) => (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2)).join(' ')
}

function place(item, view, width, height, position) {
  const t = item.angle * Math.PI / 180, cos = Math.abs(Math.cos(t)), sin = Math.abs(Math.sin(t))
  const edge = Math.min(24, Math.min(view.w,view.h)*.045)
  const margin = position ? edge : 0
  const bw = width*cos + height*sin, bh = width*sin + height*cos
  const scale = Math.min(1, (view.w-margin*2)/bw, (view.h-margin*2)/bh)
  const dx = bw*scale/2+margin, dy = bh*scale/2+margin
  const index = positions.indexOf(position)
  const x = index < 0 ? item.x*view.w : [dx, view.w/2, view.w-dx][index%3]
  const y = index < 0 ? item.y*view.h : [dy, view.h/2, view.h-dy][Math.floor(index/3)]
  return { ...item, cx:clamp(x,dx,view.w-dx), cy:clamp(y,dy,view.h-dy),
    w:width*scale, h:height*scale, scale, size:item.size*scale }
}

// The same list of centred boxes is used for preview and export.
export function boxes(item, view, page) {
  const { kind, size } = item
  if (!item.pages?.includes(page) || ['form','replace','pageAction'].includes(kind)) return []
  const put = (w,h,position) => place(item,view,w,h,position)
  if (kind === 'pen') return [put(item.strokeWidth,item.strokeHeight)]
  if (['highlight','shape','link','cover'].includes(kind)) return [put(view.w*item.width/100,size)]
  if (kind === 'note') return [put(size,size)]
  if (kind === 'image' || kind === 'sign' || (['water','stamp'].includes(kind) && item.medium === 'Image')) {
    const width = view.w*size/100
    return [put(width,width/item.asset.aspect,kind === 'water' ? item.position : undefined)]
  }
  const words = (text, position) => {
    const lines = text.split('\n')
    const widths = lines.map(line => lengthOf(line,item.font,size))
    const padding = kind === 'stamp' ? size*.52 : 0
    const width = widths.reduce((a,b)=>Math.max(a,b),1) + padding*2
    const box = put(width, size*1.24*lines.length + padding, position)
    return { ...box, lines:lines.map((str,i)=>({ str, width:widths[i]*box.scale,
      x:-box.w/2+padding*box.scale, y:-box.h/2+(i*1.24+.92)*box.size+padding*box.scale/2 })) }
  }
  if (kind === 'margin') {
    const side = item.align.toLowerCase()
    return [item.header.trim() && words(item.header,'Top '+side),
      item.footer.trim() && words(item.footer,'Bottom '+side)].filter(Boolean)
  }
  if (kind === 'numbers') {
    const number = item.start+item.pages.indexOf(page)
    return [words(item.pattern.replace('#',number).replace('N',item.start+item.pages.length-1),item.position)]
  }
  return [words(item.text,kind === 'water' ? item.position : undefined)]
}

export const emptyHistory = { past: [], layers: [], future: [] }
export function history(state, action) {
  const { past, layers, future } = state
  if (action.type === 'undo') return past.length ? { past:past.slice(0,-1), layers:past.at(-1), future:[layers,...future] } : state
  if (action.type === 'redo') return future.length ? { past:[...past,layers], layers:future[0], future:future.slice(1) } : state
  const id = action.id ?? action.layer?.id
  let next
  if (action.type === 'delete') next = layers.filter(item=>item.id !== id)
  else if (action.type === 'clear') next = []
  else if (action.type === 'put') next = layers.some(item=>item.id === id)
    ? layers.map(item => item.id === id ? action.layer : item) : [...layers,action.layer]
  else return state
  return { past:[...past,layers], layers:next, future:[] }
}
