import React, {useRef, useState} from 'react'
import {Link,NavLink} from 'react-router-dom'
import Icon from '../components/Icon'
import {catalog} from '../pro/library'
import {links,supportMessage} from './pages'
import './site.css'

const privacy=[
  ['file','Your documents','PixelForge reads files in this tab. Edits, passwords, signatures, OCR and translations are processed here. The app has no upload form or document server.'],
  ['recent','What stays on this device','Your browser can remember your theme, favourite tools and the last eight tool names. It can save the app, sample and optional language packs for offline use. Your own files are never included in those caches. Camera scanning starts only with your permission. QR content, photos, notes and workflow inputs stay in the tab. Saving a recipe downloads a file with its settings, excluding passwords.'],
  ['offline','What uses the network','The browser requests the website, tools, fonts and language files from this site. A hosting provider can receive normal connection details such as your IP address, requested page and browser. PixelForge adds no advertising or analytics scripts.'],
  ['remove','How to clear your work','Download what you want to keep. Leave the tool, remove the original from Home and close the tab to discard unsaved work. Use Recent to clear tool history. Clearing site data in your browser resets settings and offline files. Downloads and clipboard copies must be removed separately.']
]
const about=[
  ['merge','Organise','Combine documents, change page order or extract just the pages you need.','/organise/merge','Merge PDFs'],
  ['edit','Edit','Add text and images, fill a form, or draw a signature on the page.','/edit/edit','Open the editor'],
  ['ocr','Convert','Recognise Hindi or English print in a scan and save a searchable PDF.','/special/ocr','Try OCR'],
  ['shield','Protect','Remove sensitive areas from a copy of your PDF before sharing it.','/security/redact','Redact a PDF']
]
const intro={
  '/about':['About PixelForge','One workspace for your files','Use 44 free tools and batch processing in your browser. Start with a file or an example. No account, payment or added branding.'],
  '/privacy':['Privacy','Your files stay on your device','Here’s what happens when you open a PDF, work offline or leave the site.'],
  '/contact':['Contact','Get help with PixelForge','Describe a problem or suggest an improvement. You control what you copy and share.']
}
function Cards({items}) {
  return <div className="site-cards">{items.map(([icon,title,body,to,label],i)=>
    <section key={title} className="glass site-card">
      <div className={'tool-icon '+['violet','blue','mint','gold'][i]}><Icon name={icon} size={22}/></div>
      <h2>{title}</h2><p>{body}</p>
      {to&&<Link className="site-link" to={to}>{label}<Icon name="arrow" size={16}/></Link>}
    </section>)}</div>
}

function Support() {
  const [topic,setTopic]=useState('Report a problem')
  const [tool,setTool]=useState('General')
  const [description,change]=useState('')
  const [notice,say]=useState('')
  const output=useRef(null)
  const message=supportMessage(tool,topic,description)
  async function copy(){
    try {
      await navigator.clipboard.writeText(message)
      say('Message copied. Share it only where you choose.')
    } catch {
      output.current?.focus()
      output.current?.select()
      say('Automatic copying is blocked. Use Copy on the selected message.')
    }
  }
  return <div className="support-layout">
    <section className="glass site-card support-form" onChange={()=>say('')}>
      <h2>Prepare a message</h2>
      <p>Leave out names, filenames, passwords and document text. A built-in example is best for reproducing a problem.</p>
      <div className="support-fields">
        <label>Topic<select value={topic} onChange={e=>setTopic(e.target.value)}>
          <option>Report a problem</option><option>Suggest a feature</option><option>Ask a question</option>
        </select></label>
        <label>Tool<select value={tool} onChange={e=>setTool(e.target.value)}>
          <option>General</option>{catalog.map(item=><option key={item.name}>{item.name}</option>)}
        </select></label>
      </div>
      <label>Details<textarea autoComplete="off" spellCheck="false" rows={4} value={description}
        placeholder="What did you try? What happened instead? Include your browser and device if helpful."
        onChange={e=>change(e.target.value)}/></label>
      <label>Message preview<textarea ref={output} readOnly rows={6} value={message} spellCheck="false"/></label>
      <div className="support-buttons"><button className="primary" onClick={copy}><Icon name="duplicate" size={18}/>Copy message</button>
        <button className="plain" onClick={()=>{change('');setTool('General');setTopic('Report a problem');say('Draft reset.')}}>Reset</button></div>
      <p role="status">{notice || 'Nothing is sent. Leaving this page clears the draft.'}</p>
    </section>
    <aside className="glass site-card">
      <div className="tool-icon violet"><Icon name="contact" size={23}/></div>
      <h2>Find the developer</h2>
      <p>Visit <strong>Omraj-1405</strong> on GitHub and look for a public contact link. If no contact link is listed, keep the draft for later. Opening the profile won’t send it.</p>
      <a className="site-link" href="https://github.com/Omraj-1405" target="_blank" rel="noopener noreferrer">Open GitHub profile <Icon name="external" size={16}/></a>
      <hr/>
      <h3>Need a quick answer?</h3>
      <p>Each tool has instructions and an FAQ below its workspace. For offline problems, use the cloud button and check your saved files.</p>
      <Link className="site-link" to="/privacy">Read the privacy guide<Icon name="arrow" size={15}/></Link>
    </aside>
  </div>
}

export default function SitePage({page}) {
  const [eyebrow,title,body]=intro[page.path]
  return <div className="site-page">
    <div className="site-nav">
      <Link className="site-link" to="/"><Icon name="back" size={17}/>All tools</Link>
      <nav aria-label="Information">{links.map(p=><NavLink key={p.path} to={p.path}>{p.label}</NavLink>)}</nav>
    </div>
    <div className="site-intro">
      <span>{eyebrow}</span><h1>{title}</h1><p>{body}</p>
    </div>
    {page.path==='/contact'?<Support/>:<>
      <Cards items={page.path==='/privacy'?privacy:about}/>
      <div className="site-note glass">
        <Icon name={page.path==='/privacy'?'shield':'help'} size={22}/>
        <p>{page.path==='/privacy'?
          'Contact drafts stay in this page until you copy them. Opening the developer profile takes you to GitHub, which has its own privacy practices.':
          'PixelForge runs locally, so available memory matters. Keep your original and check the result before sharing it. Always review OCR and machine translations.'}</p>
        <Link className="site-link" to="/contact">Get help<Icon name="arrow" size={16}/></Link>
      </div>
    </>}
  </div>
}
