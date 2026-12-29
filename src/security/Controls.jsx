import React, { useState } from 'react'
import Icon from '../components/Icon'
import { fieldNames, passwordProblem } from './settings'

export function Passwords({kind,submit,sample}) {
  const lock=kind==='lock'
  const [password,setPassword]=useState('')
  const [confirmation,confirm]=useState('')
  const [show,reveal]=useState(false)
  const problem=passwordProblem(password,lock?confirmation:undefined)
  const type=show?'text':'password'
  function proceed(e) {
    e.preventDefault()
    if(problem) return
    submit({password,confirmation})
    setPassword('')
    confirm('')
    reveal(false)
  }
  return <form onSubmit={proceed} className="sec-stack" autoComplete="off">
    <div className="sec-row"><h2>{lock?'Set a password':'Open your PDF'}</h2>
      {lock && <span className="sec-badge">AES-256</span>}</div>
    <p>{lock?'Choose a long, unique passphrase. Keep a safe copy. PixelForge cannot recover it.':'Enter the password that opens this PDF. We check it on your device.'}</p>
    {sample && !lock && <p className="sec-advice">The practice file opens with <strong>coast</strong>.</p>}
    <label>{lock?'New password':'Opening password'}
      <input type={type} value={password} autoCapitalize="off" autoComplete="off" spellCheck="false"
        onChange={e=>setPassword(e.target.value)} required/>
    </label>
    {lock && <label>Confirm password
      <input type={type} value={confirmation} autoCapitalize="off" autoComplete="off" spellCheck="false"
        onChange={e=>confirm(e.target.value)} required/>
    </label>}
    <label className="sec-check"><input type="checkbox" checked={show} onChange={e=>reveal(e.target.checked)}/>Show password</label>
    {!!password && problem && (problem!=='The passwords do not match.' || confirmation) && <p role="status" className="sec-warning">{problem}</p>}
    <button type="submit" className="primary" disabled={!!problem}><Icon name={kind} size={18}/>{lock?'Protect PDF':'Unlock PDF'}</button>
    <p>{lock?'We reopen the protected copy before showing it for download.':'Anyone with the downloaded copy will be able to open it.'}</p>
  </form>
}

export function Properties({analysis,fields,setFields}) {
  return <>
    <div className="sec-row"><h2>Document properties</h2><button className="plain" onClick={()=>setFields(Object.fromEntries(Object.keys(fieldNames).map(k=>[k,''])))}>Clear all</button></div>
    <p>Save only the values shown below. Empty fields are removed.</p>
    {Object.entries(fieldNames).map(([key,label])=><label key={key}>{label}
      <textarea rows={1} dir="auto" spellCheck="false" placeholder="Empty" value={fields[key] || ''}
        onChange={e=>setFields({...fields,[key]:e.target.value})}/>
    </label>)}
    {(analysis.extra.length>0 || analysis.xmp) && <p className="sec-advice">Also removed when saved
      {analysis.xmp && <strong> · Document XMP</strong>}{analysis.extra.map(key=><strong key={key}> · {key}</strong>)}
    </p>}
    <p>Saving replaces the Info dictionary and removes document XMP and dates. Page text, comments, attachments and image metadata may still identify you.</p>
    <button className="plain sec-reset" onClick={()=>setFields(analysis.fields)}><Icon name="undo" size={15}/>Restore original fields</button>
  </>
}

export function Marks({analysis,selected,setSelected,owned,setOwned,setPage}) {
  function toggle(id) {
    setSelected(selected.includes(id)?selected.filter(item=>item!==id):[...selected,id])
  }
  return <>
    <div className="sec-row"><h2>Separate marks</h2><span className="sec-badge">{analysis.length} found</span></div>
    {!analysis.length ? <p className="sec-advice">No supported watermark objects were found. The PDF will stay unchanged.</p> :
      <>
        <p>Choose the marks to remove. The preview lets you compare the result with the original.</p>
        <div className="sec-row"><button className="plain" onClick={()=>setSelected(analysis.map(m=>m.id))}>Select all</button>
          <button className="plain" onClick={()=>setSelected([])} disabled={!selected.length}>Deselect all</button></div>
        <div className="sec-list" role="group" aria-label="Detected marks">
          {analysis.map((mark,i)=><div className="sec-row" key={mark.id}>
            <label className="sec-check"><input type="checkbox" checked={selected.includes(mark.id)} onChange={()=>toggle(mark.id)}/>
              {i+1}. {mark.label}</label>
            <button className="plain" onClick={()=>setPage(mark.page)}>Page {mark.page}</button>
          </div>)}
        </div>
        <label className="sec-check"><input type="checkbox" checked={owned} onChange={e=>setOwned(e.target.checked)}/>This is my own PDF.</label>
      </>}
    <p>We look for standalone tagged streams and watermark annotations. We leave ordinary page text, mixed content, backgrounds and marks baked into images alone.</p>
  </>
}

export function Checked({kind,summary}) {
  const line={
    lock:'This copy required a password and reopened with the one you set.',
    unlock:'The new copy opened without a password. Keep it somewhere private.',
    metadata:'The saved properties were read back from the new file.',
    redact:'The masked pixels were checked in the new image-only PDF. Review all pages before sharing.',
    erase:'The selected objects were removed. Check the affected pages before saving.'
  }[kind]
  return <div className="sec-checked">
    <Icon name="check" size={20}/><div><h2>{summary.title}</h2><p>{line}</p>
      {summary.fields && <details><summary>Saved properties</summary>
        {Object.entries(summary.fields).map(([key,value])=><p key={key}><strong>{fieldNames[key]}</strong> · {value||'Empty'}</p>)}
      </details>}
    </div>
  </div>
}
