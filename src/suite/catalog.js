import {tools,toolPath} from '../data/tools.js'

// Each record points to a real workspace. PDF tools keep their original URLs.
export const groups=['PDF Tools','Image Tools','Convert & Create','Photo & Validate','Utilities']
const extras=[
 ['clean',1,'Image Watermark Remover','Brush out marks on your own photos','erase','violet','watermark logo repair'],
 ['squeeze',1,'Image Compressor','Shrink photos by quality or target KB','compress','blue','compress jpg reduce size small'],
 ['resize',1,'Image Resizer','Set pixels, cm, mm, inches and DPI','expand','violet','resize dimension signature'],
 ['increase',1,'Increase Image Size','Meet a minimum, exact or range in KB','up','mint','increase enlarge kb bigger'],
 ['format',1,'Image Converter','Switch between eight image formats','exchange','blue','jpg jpeg png webp gif bmp tiff avif ico'],
 ['trim',1,'Image Crop','Cut a frame by hand or aspect ratio','crop','rose','crop trim rectangle'],
 ['turn',1,'Image Rotate','Turn, straighten or mirror a photo','rotate','gold','flip rotate'],
 ['background',1,'Background Remover','Cut out portraits or clear a flat colour','cutout','cyan','remove bg transparent ai'],
 ['word',2,'PDF to Word','Edit extracted text and OCR scans in DOCX','doc','blue','pdf docx word text'],
 ['docx',2,'DOCX to PDF','Turn Word paragraphs into a readable PDF','file','violet','word docx'],
 ['sheet',2,'CSV / Excel to PDF','Lay out a spreadsheet for printing','grid','mint','xlsx table csv excel'],
 ['txt',2,'TXT to PDF','Typeset a text file or a pasted note','text','gold','text notepad'],
 ['passport',3,'Passport Photo','Frame portraits and print photo sheets','person','violet','id photo visa passport'],
 ['info',3,'File Info','Inspect type, dimensions and metadata','metadata','blue','validate properties size'],
 ['meesho',4,'Meesho Label Cropper','Separate shipping labels from invoices','crop','rose','label meesho sku'],
 ['flipkart',4,'Flipkart Label Cropper','Prepare seller labels for A4 or thermal','crop','blue','shipping label flipkart'],
 ['amazon',4,'Amazon Label Cropper','Trim whitespace and organise dispatches','crop','gold','shipping label amazon'],
 ['qr',4,'QR Code Generator & Reader','Design codes or scan an image','qr','mint','qr wifi contact camera scan'],
 ['workflow',4,'Workflow Builder','Link several edits and reuse a recipe','flow','violet','pipeline automation steps']
]
export const additions=extras.map(([icon,g,name,line,symbol,color,keywords])=>({
 icon,group:groups[g],name,line,symbol,color,keywords,phase:10,
 path:icon==='workflow'?'/workflow':'/tools/'+icon
}))
const originals=tools.map(t=>({...t,path:toolPath(t),group:groups[t.icon==='photo'?2:t.icon==='crop'?4:0]}))
export const directory=[...originals,...additions]
export const lookup=key=>directory.find(t=>t.icon===key)
export const find=(query,group='All')=>directory.filter(t=>(group==='All'||t.group===group)&&
  query.toLowerCase().trim().split(/\s+/).every(w=>[t.name,t.line,t.keywords,t.category,t.group,t.icon].join(' ').toLowerCase().includes(w)))
export const screens=[
  ['/alltools','All PixelForge Tools','Search the full PixelForge library for PDFs, images, documents, print and QR codes.'],
  ['/cyber-cafe','Cyber Café','Find a tool in English or Hinglish, prepare a print job and use a retro calculator and notepad.'],
  ['/forms','Exam & form sizes','Prepare a photo or signature for an application with custom size and file limits.'],
  ['/hi/tools','हिंदी टूल्स','अपने ब्राउज़र में PDF और फ़ोटो पर काम करें।'],
  ['/blogs','Guides','Short guides for scanning, resizing, converting and protecting documents.'],
  ['/sitemap','Sitemap','Browse every PixelForge page and tool in one place.'],
  ['/terms','Terms of use','Rules for using the PixelForge web tools, editing files and reviewing results.'],
  ['/cookies','Cookie policy','How local preferences and browser caches work in PixelForge.'],
  ['/editorial','Editorial policy','How PixelForge guides and examples are prepared and checked.'],
  ['/disclaimer','Disclaimer','What to check before using a generated document or submitting a photo.']
].map(([path,label,description])=>({path,label,title:label+' | PixelForge',description}))

export function suggest(raw) {
 const q=raw.trim().toLowerCase(), picture=/image|photo|tasv|pic|jpg|png|फोटो/.test(q)
 const pairs=[
 [/signatur|exam|ssc|upsc|neet|ibps/,'resize'],[/passport|पासपोर्ट/,'passport'],[/word.*pdf|docx.*pdf/,'docx'],
 [/pdf.*(word|docx)/,'word'],[/फोटो.*पीडीएफ|photo.*pdf|image.*pdf/,'photo'],[/excel|table|csv/,'sheet'],
 [/qr/,'qr'],[/background|bg |बैकग्राउंड/,'background'],[/unlock|khol|hat.*pass/,'unlock'],[/password|lock|पासवर्ड/,'lock'],
 [/merge|jod|join|mila|जोड़|मिला/,'merge'],[/alag|split|tod|अलग/,'split'],[/bada|badha|बड़ा|increase/,'increase'],
 [/chho?t|chot|kam|\d+\s*kb|small|compress|छोट|कम|size ghata/,picture?'squeeze':'compress'],
 [/resize|size/,picture?'resize':'compress'],[/rotate|ghuma|घुमा/,picture?'turn':'rotate'],
 [/crop|kaat|कट/,picture?'trim':'crop'],[/edit|likh|likna|लिख/,'edit'],[/translate|angrezi/,'translate'],[/ocr|scan|स्कैन/,'ocr']]
 const key=pairs.find(([re])=>re.test(q))?.[1]
 return (q&&find(q).length?find(q):key?[lookup(key)]:[]).slice(0,6)
}
