import React, { useRef, useState } from 'react'
import Icon from '../components/Icon'
import Signature from './Signature'
import { types, fonts, positions, repeat, lengthOf } from './layout'

function Choice({ label, value, options, change }) {
  return <label>{label}<select value={value} onChange={e=>change(e.target.value)}>
    {options.map(option=><option key={option} value={option}>{option}</option>)}
  </select></label>
}

function Slider({ label, value, min, max, change, unit='', step=1 }) {
  return <label className="pf-slider">{label}<span>{Math.round(value*10)/10}{unit}</span>
    <input type="range" aria-label={label} min={min} max={Math.max(max,value)} step={step} value={value}
      aria-valuetext={Math.round(value*10)/10+unit} onChange={e=>change(Number(e.target.value))}/>
  </label>
}

function FieldInput({ field, value, change }) {
  if (field.type === 'check') return <label className="pf-check"><input type="checkbox" checked={value}
    onChange={e=>change(e.target.checked)}/>{field.name}</label>
  if (field.type !== 'text') return <label>{field.name}<select value={value} onChange={e=>change(e.target.value)}>
    <option disabled value="">Choose an option</option>
    {field.values.map(v=><option key={v}>{v}</option>)}
  </select></label>
  const Tag = field.multiline ? 'textarea' : 'input'
  return <label>{field.name}<Tag value={value} maxLength={field.max} onChange={e=>change(e.target.value)}/></label>
}

function Fields({ fields, layers, put, erase, setPage, sample }) {
  const [pending,setPending] = useState({})
  if (!fields.length) return <>
    <p>This PDF has no supported editable fields. Use Text to write on a flat form.</p>
    <button className="secondary" onClick={sample}>Open sample form</button>
  </>
  return <><p>Choose Apply field after each change. Fields stay editable in your PDF.</p>
    {fields.map(field=>{
      const saved = layers.find(l=>l.kind==='form' && l.name===field.name)
      const id = 'field-'+field.name
      const value = Object.hasOwn(pending,id) ? pending[id] : (saved?.value ?? field.value)
      const dirty = value !== (saved?.value ?? field.value)
      return <div className="pf-field" key={id}>
        <FieldInput field={field} value={value} change={v=>setPending({...pending,[id]:v})}/>
        <div className="pf-row"><button className="plain" onClick={()=>setPage(field.page)}>Page {field.page}</button>
          <button className="secondary" disabled={!dirty} onClick={()=>{
            if (value === field.value && saved) erase(saved.id)
            else put({id,kind:'form',name:field.name,value,page:field.page})
            const next = {...pending}
            delete next[id]
            setPending(next)
          }}>{dirty || !saved ? 'Apply field' : 'Applied ✓'}</button></div>
      </div>
    })}
  </>
}

function Replacement({ runs, page, layers, put, erase, current }) {
  const [key,setKey] = useState(current?.key || runs[0]?.key)
  const run = runs.find(r=>r.key===key)
  const id = 'run-'+page+'-'+key
  const old = layers.find(l=>l.id===id)
  const [value,setValue] = useState(null)
  const [style,restyle]=useState({})
  const options={...(old?.style||{}),...style}
  const change=patch=>restyle({...options,...patch})
  if (!run) return <p>No safe text matches on this page. Only standalone lines in standard PDF fonts are supported. Try another page or use Text to add a new line.</p>
  const text = value ?? old?.text ?? run.text
  let reason = ''
  if (options.remove)reason=''
  else if (!/^[ -~]+$/.test(text) || !text.trim()) reason='Use plain English letters, numbers or punctuation.'
  else if (lengthOf(text,options.font||run.font,options.size||run.size)>run.width+.01) reason='Use shorter text to fit the original space.'
  return <>
    <p>Choose an outlined line on the page or select it below. Complex text and scans are skipped.</p>
    <label>Original line<select value={key} onChange={e=>{setKey(e.target.value);setValue(null);restyle({})}}>
      {runs.map((r,i)=><option key={r.key} value={r.key}>{i+1}. {r.text}</option>)}
    </select></label>
    <label><input type="checkbox" checked={!!options.remove} onChange={e=>change({remove:e.target.checked})}/> Remove this line</label>
    {!options.remove&&<>
      <label>Replacement<input value={text} onChange={e=>setValue(e.target.value)}/></label>
      <Choice label="Font" value={options.font||run.font} options={[...new Set([run.font,...fonts])]} change={font=>change({font})}/>
      <Slider label="Type size" value={options.size||run.size} min={Math.min(3,run.size)} max={run.size} change={size=>change({size})} unit=" pt" step={.5}/>
      <Choice label="Alignment" value={options.align||'Left'} options={['Left','Centre','Right']} change={align=>change({align})}/>
      <label className="pf-colour">Colour<input aria-label="Replacement colour" type="color" value={options.color||'#000000'} onChange={e=>change({color:e.target.value})}/></label>
      {options.color&&<button className="plain" onClick={()=>change({color:undefined})}>Use original colour</button>}
    </>}
    <p>{reason || run.font + ' · ' + run.size + ' pt'}</p>
    <button className="primary" disabled={!!reason || !Object.keys(style).length&&text === (old?.text ?? run.text)} onClick={()=>{
      if (text === run.text && old&&!Object.keys(options).length) erase(id)
      else put({id,kind:'replace',page,key,original:run.text,text,style:options})
      setValue(null)
    }}>Apply replacement</button>
    <p>Use Preview result to see the new text. Replacing text is unsuitable for removing secrets.</p>
  </>
}

function Asset({ item, useFile, busy }) {
  const picker=useRef(null)
  return <>
    {item.kind === 'sign' && <Signature useFile={useFile} busy={busy}/>}
    <input ref={picker} type="file" hidden accept=".jpeg,.jpg,.png,image/jpeg,image/png" onChange={e=>{
      if(e.target.files[0]) useFile(e.target.files[0])
      e.target.value=''
    }}/>
    <button className="secondary" disabled={busy} onClick={()=>picker.current.click()}>
      <Icon name="image" size={16}/>{item.kind==='sign' ? 'Upload signature' : 'Choose image'}
    </button>
    {item.asset ? <div className="pf-asset"><img src={item.asset.url} alt="Selected image"/><span>{item.asset.name}</span></div> :
      <p>{item.kind==='sign' ? 'Draw above or choose a JPG or PNG. A signature here is a visual mark, without a certificate.' : 'Use a JPG or PNG. Transparent PNGs are supported.'}</p>}
  </>
}

export default function Inspector(props) {
  const { settings:item, patch, draft, reason, add, cancelEdit, selected, erase, useFile, busy, page,
    analysis, layers, put, setPage, sample, current, count } = props
  const {kind} = item
  const special = kind==='form' || kind==='replace'
  const asset = kind==='image' || kind==='sign' || (['stamp','water'].includes(kind) && item.medium==='Image')
  const box=['shape','cover','link','highlight'].includes(kind)
  const ordinary = !box && !special && !['pen','highlight','note','margin','numbers'].includes(kind) && !asset
  const sizeLabel = asset ? 'Width' : box ? 'Height' : kind==='pen' ? 'Stroke' : kind==='note' ? 'Marker size' : 'Font size'
  const editable = selected && !special
  const addLabel = editable ? 'Update '+types[kind].toLowerCase() : 'Add '+types[kind].toLowerCase()
  const fields = analysis?.fields || [], runs = analysis?.runs || []
  return <div className="pf-controls">
    <div className="pf-row">
      <h2>{types[kind]}</h2>
      {editable && <button className="plain" onClick={cancelEdit}>Cancel edit</button>}
    </div>
    {special ? !analysis ? <p role="status">Reading fields and text…</p> :
      analysis.error ? <p role="alert">{analysis.error}</p> :
      kind==='form' ? <Fields {...{fields,layers,put,erase,setPage,sample}}/> :
        <Replacement key={page+'-'+(current?.id || 'new')} {...{runs,page,layers,put,erase,current}}/> :
      <>
        {kind==='cover'&&<p>Whiteout only covers content. Use Redact PDF to remove private information.</p>}
        {kind==='shape'&&<>
          <Choice label="Shape" value={item.shape} options={['Rectangle','Ellipse','Line','Arrow']} change={shape=>patch({shape})}/>
          <Slider label="Line thickness" min={1} max={18} value={item.thickness} change={thickness=>patch({thickness})} unit=" pt"/>
          {['Ellipse','Rectangle'].includes(item.shape)&&<label><input type="checkbox" checked={item.filled} onChange={e=>patch({filled:e.target.checked})}/> Fill shape</label>}
        </>}
        {kind==='link'&&<><label>Destination<input type="url" placeholder="https://example.org" value={item.url} onChange={e=>patch({url:e.target.value})}/></label><p>Place the blue area over text or an image. Only the optional underline prints. Open the saved PDF to test the link.</p></>}
        {['text','link'].includes(kind)&&<label><input type="checkbox" checked={item.underline} onChange={e=>patch({underline:e.target.checked})}/> Underline</label>}
        {['water','stamp'].includes(kind) && <div className="angle-choices" role="group" aria-label="Mark type">
          {['Text','Image'].map(m=><button key={m} aria-pressed={m===item.medium}
            onClick={()=>patch({medium:m,size:m==='Text'?48:40})}>{m}</button>)}
        </div>}
        {kind==='stamp' && <label><input type="checkbox" checked={!!item.multi} onChange={e=>patch({multi:e.target.checked})}/> Place on multiple pages</label>}
        {kind==='stamp' && !asset && <div className="pf-swatches">
          {[['DRAFT','#6843d6'],['APPROVED','#087961'],['PAID','#2652bf'],['CONFIDENTIAL','#b7324a'],['RECEIVED','#16675a'],['VERIFIED','#144fb0'],['REJECTED','#a80e31'],['ORIGINAL','#672a96'],['COPY','#886310'],['URGENT','#c41933'],['ENTERED','#232e7b'],['SIGNED','#222337']].map(([text,color])=>
            <button key={text} onClick={()=>patch({text,color})} aria-pressed={item.text===text}>{text}</button>)}
        </div>}
        {asset && <Asset {...{item,useFile,busy}}/>}
        {kind==='text'||kind==='note' ? <label>{kind==='text'?'Your text':'Comment'}
          <textarea rows={3} placeholder={kind==='text'?'Type your text…':'Write a note…'} value={item.text} onChange={e=>patch({text:e.target.value})}/></label> :
          ordinary && <label>{kind==='water'?'Watermark text':'Stamp text'}<input value={item.text} onChange={e=>patch({text:e.target.value})}/></label>}
        {kind==='margin' && <>
          <label>Header<input value={item.header} placeholder="Top of each page" onChange={e=>patch({header:e.target.value})}/></label>
          <label>Footer<input value={item.footer} placeholder="Bottom of each page" onChange={e=>patch({footer:e.target.value})}/></label>
          <Choice label="Alignment" value={item.align} options={['Left','Centre','Right']} change={align=>patch({align})}/>
        </>}
        {kind==='numbers' && <>
          <Choice label="Format" options={['Page # of N','Page #','# / N','#']} value={item.pattern} change={pattern=>patch({pattern})}/>
          <label>Start at<input type="number" min="0" step="1" value={item.start} onChange={e=>patch({start:e.target.value===''?'':Number(e.target.value)})}/></label>
        </>}
        {kind==='water'||kind==='numbers' ? <Choice label="Position" value={item.position}
          options={kind==='numbers'?positions.filter(v=>!v.includes('Middle') && v!=='Centre'):positions}
          change={position=>patch({position})}/> : null}
        {(repeat(kind)||kind==='stamp'&&item.multi) && <div className="pf-range"><label>Page range<input value={item.range} onChange={e=>patch({range:e.target.value})} placeholder="1, 3-5"/></label>
          <button className="plain pf-all" type="button" onClick={()=>patch({range:count===1?'1':'1-'+count})}>All pages</button></div>}
        {(ordinary || kind==='numbers' || kind==='margin') && <Choice label="Font" value={item.font} options={fonts} change={font=>patch({font})}/>}
        {!asset && <label className="pf-colour">Colour<input type="color" aria-label="Colour" value={item.color}
          onChange={e=>patch({color:e.target.value})}/></label>}
        <Slider label={sizeLabel} value={item.size} min={kind==='pen'?1:asset?3:4} max={kind==='pen'?24:asset?100:kind==='water'?140:box?600:96}
          change={size=>patch({size})} unit={asset?'%':' pt'}/>
        {box && <Slider label="Width" value={item.width} min={1} max={100} change={width=>patch({width})} unit="%"/>}
        {!['note','margin','numbers','link','cover'].includes(kind) && <Slider label="Opacity" value={item.opacity} min={1} max={100} change={opacity=>patch({opacity})} unit="%"/>}
        {['stamp','text','image','sign','water','shape','cover'].includes(kind) && <Slider label="Rotation" value={item.angle} min={-180} max={180} unit="°" change={angle=>patch({angle})}/>}
        {!repeat(kind) && (kind!=='pen'||editable) && <details>
          <summary>Precise position</summary>
          <Slider label="Horizontal" min={0} max={100} step={.1} value={item.x*100} change={x=>patch({x:x/100})} unit="%"/>
          <Slider label="Vertical" min={0} max={100} step={.1} value={item.y*100} change={y=>patch({y:y/100})} unit="%"/>
        </details>}
        {reason && <p className="pf-message" role="status">{reason}</p>}
        {kind==='pen'&&!editable ? <p>Drag over the page to draw. Each stroke is saved as one change.</p> :
          <button className="primary" disabled={!draft || busy} onClick={add}>
            <Icon name={editable?'check':'plus'} size={17}/>{addLabel}
          </button>}
        {kind==='highlight' && <p>Drag over the page to apply a highlight, or use the size controls and Add.</p>}
        {kind==='note' && <p>Open the marker in a PDF reader to see your comment.</p>}
        {repeat(kind) && draft && !draft.pages.includes(page) && <button className="plain" onClick={()=>setPage(draft.pages[0])}>Show first selected page</button>}
      </>}
    {editable && draft && !repeat(kind)&&<button className="secondary" onClick={()=>put({...draft,id:undefined,x:draft.x>.9?draft.x-.04:draft.x+.04,y:draft.y>.9?draft.y-.04:draft.y+.04})}>Duplicate</button>}
    {editable && <button className="plain pf-delete" onClick={()=>erase(selected)}>Delete change</button>}
  </div>
}
