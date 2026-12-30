import React,{useState} from 'react'
import {Link} from 'react-router-dom'
import {directory,groups,screens,lookup} from './catalog'
import {links} from '../site/pages'
import {Num} from './ui'
const guides=[
 ['Get a signature ready for a form','trim','Crop the empty space first. Then resize to the exact pixel dimensions from the form and set the maximum KB. Zoom in and check every stroke before submitting.'],
 ['Turn a scan into searchable text','ocr','Choose the language printed on the page. Use a straight, high-contrast scan. Compare the recognised names, dates and amounts with the original.'],
 ['Print four labels on one sheet','crop','Start with PDFs that share a layout. Mark the label, check every page and select A4 with four labels. Print one sheet at actual size and test the barcode.'],
 ['Make a lighter PDF','compress','Try lossless compression first. If the result is still too big, choose a stronger setting and check thin text, seals and signatures.'],
 ['Remove private information','redact','Use the redaction tool to mark every occurrence. Download the flattened copy, reopen it and check each page before sharing. A white shape in the editor leaves the original text underneath.'],
 ['Read a PDF in English','translate','Select Hindi and English OCR for mixed scans. Compare both columns, correct the translation and save. Always review official documents with a person who understands both languages.'],
 ['Reuse the same steps','workflow','Select a template or add steps in order. Save the settings as a JSON file and open it later. Keep a copy of the original documents.'],
 ['Send a PDF as a Word file','word','Use editable text to revise paragraphs. Choose page images when matching the appearance matters more than editing the text.']
]
const copy={
 '/terms':['Use documents you own or have permission to edit. Respect the rights and privacy of others.','Keep originals. Check the result before submitting it. Changing a signed PDF may invalidate an existing digital signature.','Use a password you know to open a protected file. No recovery service is provided.'],
 '/cookies':['PixelForge uses local browser storage for theme settings and favourite and recent tool names. Its optional offline cache holds app resources, language data and models.','The tools do not use tracking cookies. The hosting provider may process ordinary web requests. Clearing site data resets local settings and removes cached resources.'],
 '/editorial':['These guides describe the tools on this site. They are written as practical examples, with known limits explained alongside them.','Official instructions can change. Always check the latest notice from the organisation that runs your application. Report any mistakes through Contact.'],
 '/disclaimer':['PixelForge is an independent utility. It is not a government office, examination board or marketplace.','Automated cropping, conversion, translation, OCR and background removal can make mistakes. Review every result and check the requirements of the receiving organisation.']
}
function Forms(){
 const [w,width]=useState(200),[h,height]=useState(230),[kb,limit]=useState(50)
 return <>
 <p>Choose a starting size or copy the requirements from your exam notice. These are editable examples. Each form has its own rules.</p>
 <div className="x-filter">{[['Photo',200,230,50],['Signature',140,60,20],['Thumb impression',240,240,50],['Declaration',800,400,100],['ID portrait',413,531,100]].map(([label,x,y,k])=><button key={label} onClick={()=>{width(x);height(y);limit(k)}}>{label} · {x} × {y}</button>)}</div>
 <div className="x-row"><Num value={w} label="Width (px)" change={width} min={1}/><Num value={h} label="Height (px)" change={height} min={1}/><Num value={kb} label="Maximum KB" change={limit} min={1}/></div>
 {w>0&&h>0&&kb>0&&<Link className="primary" to={'/tools/resize?w='+w+'&h='+h+'&kb='+kb}>Prepare image</Link>}
 <h2>Quick size targets</h2><div className="x-filter">{[10,20,30,40,50,100,150,200,250,300,500].map(n=><Link key={n} to={'/tools/squeeze?kb='+n}>Image to {n} KB</Link>)}{[50,100,200,300,500,1024,2048].map(n=><Link key={n} to={'/convert/compress?kb='+n}>PDF to {n} KB</Link>)}</div>
 </>
}
export default function Extras({screen}){
 const p=screen.path
 return <div className="studio-x x-stack">
  <Link className="plain" to="/alltools">← All tools</Link>
  <div className="glass x-panel x-stack"><h1>{screen.label}</h1>
  {p==='/forms'?<Forms/>:p==='/blogs'?guides.map(([name,k,body])=><article key={k}><h2>{name}</h2><p>{body}</p><Link to={lookup(k).path}>{lookup(k).name} →</Link></article>):p==='/sitemap'?<>
    <div className="x-filter"><Link to="/">Home</Link><Link to="/batch">Batch processing</Link>{[...links,...screens].map(t=><Link key={t.path} to={t.path}>{t.label}</Link>)}</div>
    {groups.map(g=><article key={g}><h2>{g}</h2><div className="x-filter">{directory.filter(t=>t.group===g).map(t=><Link key={t.path} to={t.path}>{t.name}</Link>)}</div></article>)}
   </>:<>{copy[p].map(s=><p key={s}>{s}</p>)}<Link to="/contact">Contact PixelForge →</Link></>}
  </div></div>
}
