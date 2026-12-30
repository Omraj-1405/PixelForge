import React, { useState } from 'react'
import { PageControl, Sheet } from '../pages/Preview'
import Icon from '../components/Icon'
import { Continue } from '../pro/Workspace'
import { Download } from '../components/Result'
import { ready, statusFor, hasHindi, brokenMap } from './language'

export default function Review({rows,setRows,doc,repeat,again,create,textFile,sourceFile}) {
  const [index,select]=useState(0)
  const [show,showPage]=useState(false)
  const [confirm,ask]=useState('')
  const row=rows[index]
  const state=statusFor(row)
  const changed=state==='Source changed'
  const complete=ready(rows)
  const warnings=rows.filter(r=>!r.source.trim()&&!r.english.trim())
  const aside=hasHindi(row.source) && !brokenMap(row.source)
  const update=changes=>setRows(rows.map((r,i)=>i===index?{...r,...changes}:r))

  function change(to) {select(to-1);ask('')}
  function translate() {
    if (row.edited && confirm!=='replace') {ask('replace');return}
    ask('')
    repeat(row)
  }
  return <section className="glass tr-box tr-review" aria-label="Review translation">
    <div className="tr-row">
      <div className="tr-actions">
        <select aria-label="Review source page" value={index} onChange={e=>change(Number(e.target.value)+1)}>
          {rows.map((r,i)=><option key={r.number} value={i}>Page {r.number} · {statusFor(r)}</option>)}
        </select>
        <button className="plain" aria-expanded={show} onClick={()=>showPage(!show)}>
          <Icon name="eye" size={17}/>{show?'Hide original':'View original'}
        </button>
      </div>
      {rows.length>1 && <PageControl page={index+1} count={rows.length} change={change}/>}
    </div>
    {show && <div className="reader-card"><Sheet doc={doc} page={row.number} zoom={100}/></div>}
    <div className="tr-sides">
      <label className="tr-pane">
        <span className="tr-cap"><span><span className="tr-lang">HI</span>Hindi</span>
          <small>{row.method}{row.confidence!=null?' · '+row.confidence+'% confidence':''}</small>
        </span>
        <textarea key={'hi'+row.number} aria-label="Hindi source" value={row.source} lang="hi"
          spellCheck={false} autoComplete="off" placeholder="Enter the Hindi text from this page"
          onChange={e=>{ask('');update({source:e.target.value})}}/>
      </label>
      <label className="tr-pane">
        <span className="tr-cap"><span><span className="tr-lang">EN</span>English</span>
          <small>Machine translation</small></span>
        <textarea key={'en'+row.number} aria-label="English translation" value={row.english} lang="en"
          spellCheck={false} autoComplete="off" placeholder="Enter an English correction"
          onChange={e=>{ask('');update({english:e.target.value,edited:true,basedOn:row.source})}}/>
      </label>
    </div>
    {!aside && <p className="tr-note" role="status">{!row.source.trim()?'No text found. Type the Hindi from the original, then translate this page.':
      brokenMap(row.source)?'These characters may be garbled. Check the original or try Hindi OCR.':
      'No Hindi letters detected. Non-Hindi lines are copied as read. Check the source if you expected Hindi.'}</p>}
    {changed && <div className="tr-alert" role="status">
      <p>The Hindi has changed. Translate this page again or correct the English before export.</p>
      {row.english.trim() && <button className="secondary" onClick={()=>update({basedOn:row.source,edited:true})}>Keep this English</button>}
      {!row.source.trim() && !row.english.trim() && <button className="secondary" onClick={()=>update({basedOn:row.source,edited:true})}>Mark page as empty</button>}
    </div>}
    {confirm && <div className="tr-alert" role="alert">
      <p>{confirm==='replace'?'Replace your English corrections on this page?':'Going back discards the text edits on all selected pages.'}</p>
      <div className="tr-actions">
        <button className="secondary" onClick={confirm==='replace'?translate:again}>{confirm==='replace'?'Replace English':'Discard edits'}</button>
        <button className="plain" onClick={()=>ask('')}>Cancel</button>
      </div>
    </div>}
    <div className="tr-row">
      <button className="plain" onClick={()=>rows.some(r=>r.edited||r.basedOn!==r.source)?ask('back'):again()}>
        <Icon name="back" size={16}/>Reading options</button>
      <button className="secondary" onClick={translate} disabled={!row.source.trim()}>
        <Icon name="translate" size={17}/>Translate this page again</button>
    </div>
    <p className="tr-note">Check names, numbers and meaning against the original. The downloads contain the English column in page order.</p>
    {warnings.length>0 && <p className="tr-note">Empty pages will be marked in the output. Check page {warnings.map(r=>r.number).join(', ')}.</p>}
    <div className="tr-row tr-foot">
      <span className="sec-badge" role="status">{complete?'Ready for export':'Check the page list before export'}</span>
      {complete && <div className="tr-actions"><Download file={textFile}>Download TXT</Download>
        <Continue file={sourceFile} original/>
        <button className="primary" onClick={create}><Icon name="eye" size={18}/>Preview PDF</button></div>}
    </div>
  </section>
}
