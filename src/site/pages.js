import {screens} from '../suite/catalog.js'
import {catalog, pathFor} from '../pro/library.js'

// The same data drives React navigation and the static HTML built for each URL.
export const links = [
  {path:'/about', label:'About', title:'About PixelForge | Free PDF tools', description:'Learn how PixelForge lets you organise, edit, convert and protect documents on your own device.'},
  {path:'/privacy', label:'Privacy', title:'Privacy | PixelForge PDF tools', description:'See what stays in memory, what your browser remembers, and how to clear files, preferences and offline resources.'},
  {path:'/contact', label:'Contact', title:'Contact and support | PixelForge', description:'Prepare a support message about a PDF tool and find the PixelForge developer. Keep your document and personal details private.'}
]

const subjects = {
  edit:'Free PDF Editor', pen:'Annotate a PDF', stamp:'Stamp a PDF', water:'Add a PDF Watermark',
  numbers:'Add PDF Page Numbers', margin:'PDF Headers & Footers', erase:'PDF Watermark Remover',
  extract:'Extract PDF Pages', remove:'Remove PDF Pages', reorder:'Reorder PDF Pages', crop:'Shipping Label Cropper',
  image:'Convert PDF to JPG or PNG', text:'Extract PDF Text', ocr:'Searchable PDF with Hindi & English OCR',
  translate:'Translate Hindi PDFs to English', lock:'Password Protect a PDF', metadata:'Edit PDF Metadata',
  unlock:'Unlock a PDF with a Password',batch:'Batch PDF Processing'
}

export const pages=[
  {path:'/',title:'PixelForge | Free PDF, image and document tools',description:'Merge, compress, sign, edit and translate PDFs in your browser. Free tools with no account, uploads or added watermarks.'},
  ...links, ...screens,
  ...catalog.map(tool=>({
    path:pathFor(tool),
    title:(subjects[tool.icon] || tool.name)+' | PixelForge',
    description:(tool.line || 'Run one operation on several PDFs and download the successful results together')+
      '. Process files in your browser with PixelForge. No signup or file upload.'
  }))
]

const byPath=new Map(pages.map(page=>[page.path,page]))
export function pageFor(path) {
  return byPath.get(path.replace(/\/+$/, '') || '/')
}

export function updateHead(path) {
  const page=pageFor(path) || {title:'PDF preview | PixelForge',description:'View your PDF privately in this tab.'}
  document.title=page.title
  document.querySelector('meta[name="description"]').content=page.description
  for (const key of ['title','description']) {
    document.querySelector('meta[property="og:'+key+'"]').content=page[key]
  }
}

// Only known routes are accepted from older #/ bookmarks.
export function legacyRoute(hash) {
  if(!hash.startsWith('#/'))return null
  return pageFor(hash.slice(1))?.path || null
}

export function supportMessage(tool,topic,description) {
  const subject=catalog.some(item=>item.name===tool)?tool:'General'
  return ['PixelForge · '+topic, 'Tool — '+subject, '', description.trim() ||
    'What I did …\nWhat I expected …\nWhat happened …\nBrowser and device …'].join('\n')
}
