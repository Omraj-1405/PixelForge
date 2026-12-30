import { pageList, parseGroups } from '../lib/organise.js'

export const descriptions = {
  crop: 'Choose one label or a grid. Repeat the cut across pages and PDFs.',
  ocr: 'Turn printed English or Hindi scans into searchable PDFs on this device.',
  scan: 'Give PDF pages a paper texture with adjustable tilt, grain and colour.'
}
export const whole = { left: 0, top: 0, right: 1, bottom: 1 }
export const topHalf = { ...whole, bottom: 0.5 }
export const bottomHalf = { ...whole, top: 0.5 }
export const defaultOptions = kind => ({
  range: '', dpi: kind === 'crop' ? 300 : kind === 'scan' ? 144 : 216,
  area: topHalf, grid: '1x1', stock: 'actual', bundle: 'combined',
  language: 'eng', layout: '3', tilt: -0.7, grain: 12, grey: true
})
export const layouts = {
  '1x1': [1,1], '1x2': [1,2], '2x1': [2,1], '2x2': [2,2], '2x3': [2,3], '2x4': [2,4]
}
export const resolutions = { crop: [150,203,300], scan: [96,144,216], ocr: [144,216,288] }

export function selection(from, to) {
  const clamp = n => Math.max(0, Math.min(1, n))
  const [left,right] = [from.x,to.x].map(clamp).sort((a,b) => a-b)
  const [top,bottom] = [from.y,to.y].map(clamp).sort((a,b) => a-b)
  return { left, right, top, bottom }
}

// Relative coordinates follow the visible, rotated page. Rows come first.
export function regions({ area, grid }) {
  const {left,top,right,bottom} = area
  if (![left,top,right,bottom].every(n => Number.isFinite(n) && n >= 0 && n <= 1) ||
      right <= left || bottom <= top || !Object.hasOwn(layouts, grid)) {
    throw new Error('Drag a rectangle around the labels or adjust the four edges.')
  }
  const [cols,rows] = layouts[grid]
  const dx = (right-left)/cols, dy = (bottom-top)/rows
  return Array.from({length: cols*rows}, (_,i) => {
    const col = i%cols, row = Math.floor(i/cols)
    return { left:left+col*dx, right:col===cols-1 ? right : left+(col+1)*dx,
      top:top+row*dy, bottom:row===rows-1 ? bottom : top+(row+1)*dy }
  })
}

export function plan(kind, sources, opts) {
  if (!sources.length || (kind !== 'crop' && sources.length !== 1)) throw new Error('Check the number of PDFs.')
  if (!resolutions[kind]?.includes(opts.dpi)) throw new Error('Choose a supported resolution.')
  if (kind === 'crop' && (!['actual','4x6','6x4','a6','a4','a42','a44'].includes(opts.stock) ||
      !['combined','zip'].includes(opts.bundle))) throw new Error('Choose the paper size and download format.')
  if (kind === 'ocr' && (!['eng','hin','eng+hin'].includes(opts.language) ||
      !['3','6','11'].includes(opts.layout))) throw new Error('Choose the language and layout.')
  if (kind === 'scan' && (!Number.isFinite(opts.tilt) || Math.abs(opts.tilt)>5 ||
      !Number.isInteger(opts.grain) || opts.grain<0 || opts.grain>50 || typeof opts.grey!=='boolean')) {
    throw new Error('Check the tilt, grain and colour settings.')
  }
  const cuts = kind === 'crop' ? regions(opts) : [whole]
  return sources.flatMap(({count,name}, index) => {
    if (!Number.isInteger(count) || count<1) throw new Error('The PDF has no pages.')
    let pages
    try { pages = opts.range.trim() ? parseGroups(opts.range,count).flat() : pageList(count) }
    catch (e) { throw new Error((sources.length>1 ? name + ' — ' : '') + e.message) }
    return pages.flatMap(number => cuts.map((region,cut) => ({index,number,region,cut})))
  })
}

// Keep the whole image inside the paper, even after rotation.
export function placement(width,height,stock='actual',tilt=0) {
  if (![width,height,tilt].every(Number.isFinite) || width<=0 || height<=0) throw new Error('Invalid page size.')
  const papers = { actual:[width,height], '4x6':[288,432], '6x4':[432,288], a4:[595.28,841.89],a42:[571.28,396.94],a44:[273.64,396.94],a6:[105*72/25.4,148*72/25.4] }
  if (!Object.hasOwn(papers,stock)) throw new Error('Choose a valid sheet size.')
  const [w,h] = papers[stock]
  const angle = tilt*Math.PI/180
  const c = Math.cos(angle), s = Math.sin(angle)
  const scale = Math.min(w/(width*Math.abs(c)+height*Math.abs(s)), h/(width*Math.abs(s)+height*Math.abs(c)))
  const iw = width*scale, ih = height*scale
  return { w,h,scale,width:iw,height:ih,x:(w-iw*c+ih*s)/2,y:(h-iw*s-ih*c)/2 }
}

// The same seed gives the same grain every time you export a page.
export function texture(rgba, {grey,grain,bw}, page) {
  let state = (page*2654435761)>>>0
  const random = () => {
    state = (Math.imul(1664525,state)+1013904223)>>>0
    return state / 4294967296
  }
  for (let i=0; i<rgba.length; i+=4) {
    const light = rgba[i]*0.299 + rgba[i+1]*0.587 + rgba[i+2]*0.114
    const delta = grain ? (random()+random()-1)*grain - grain*0.22 : 0
    for (let ch=0; ch<3; ch++) rgba[i+ch] = bw ? (light+delta>152?255:0) : (grey ? light : rgba[i+ch]) + delta
  }
  return rgba
}
