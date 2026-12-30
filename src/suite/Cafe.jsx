import React,{useState,useEffect,useRef} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {directory,suggest,find} from './catalog'
import Icon from '../components/Icon'
import './cafe.css'

const counters=[
 ['📄','PDF','ka kaam',directory.filter(t=>t.group==='PDF Tools'||t.group==='Convert & Create')],
 ['📷','Photo','ID aur forms',find('','Photo & Validate').concat(find('','Image Tools').filter(t=>['resize','squeeze','background'].includes(t.icon)))],
 ['🖼️','Image','ka kaam',find('','Image Tools')],
 ['🖨️','Print','labels & sheets',directory.filter(t=>['crop','passport','meesho','flipkart','amazon','sheet','txt','photo','docx'].includes(t.icon))],
 ['🔎','Scan / OCR','text nikalo',directory.filter(t=>['scan','ocr','translate','text','word','qr'].includes(t.icon))],
 ['🧰','Toolbox','all tools',directory]
]
const apps=[['🖥️','My Computer'],['🌐','Internet'],['💾','Pen Drive'],['🌄','Photos'],['📝','Notepad'],['🧮','Calculator']]
function Tools({items}){
 return <div className="cc-list">{items.map(t=><Link key={t.icon} to={t.path}><Icon name={t.symbol||t.icon} size={15}/>{t.name}</Link>)}</div>
}
function Tape(){
 const [list,load]=useState([]),[n,select]=useState(0),[playing,set]=useState(false),[error,fail]=useState('')
 const deck=useRef()
 function play(){deck.current.play().catch(()=>fail('Choose a playable audio file.'))}
 useEffect(()=>{
  if(!list[n])return
  const url=URL.createObjectURL(list[n]);deck.current.src=url;play()
  return ()=>URL.revokeObjectURL(url)
 },[list,n])
 function skip(){if(list.length===1){deck.current.currentTime=0;play()}else select((n+1)%list.length)}
 return <div className="cc-deck">
  <strong>STEREO &nbsp; // &nbsp; 04</strong>
  <div className={'cc-tape'+(playing?' plays':'')}><i/><span/><i/></div>
  <div>{error||list[n]?.name||'Your music, from this device'}</div>
  <audio ref={deck} onEnded={skip} onPlay={()=>set(true)} onPause={()=>set(false)}/>
  <div><button disabled={!list.length} onClick={()=>playing?deck.current.pause():play()}>{playing?'Ⅱ Pause':'▶ Play'}</button>
  <button disabled={!list.length} onClick={skip} aria-label="Next track">▶▏</button>
  <label>+ Tapes<input className="sr-only" type="file" accept="audio/*" multiple onChange={e=>{fail('');select(0);load([...e.target.files])}}/></label></div>
  <input type="range" aria-label="Music volume" min="0" max="1" step=".01" defaultValue="1" onChange={e=>deck.current.volume=+e.target.value}/>
 </div>
}
function Calculator(){
 const [r,set]=useState({a:0,b:'0',op:'',fresh:true})
 const {a,b,op,fresh}=r
 function key(v){
   if(v==='C'||b==='Error')return set({a:0,b:'0',op:'',fresh:true})
   if('0123456789.'.includes(v)){
    let s=fresh?'0':b
    if(v==='.'&&s.includes('.'))return
    set({...r,b:s==='0'&&v!=='.'?v:s+v,fresh:false})
   }else{
    const value=fresh?a:op==='+'?a+Number(b):op==='−'?a-b:op==='×'?a*b:op==='÷'?a/b:Number(b)
    set({a:value,b:Number.isFinite(value)?String(+value.toPrecision(12)):'Error',op:v==='='?'':v,fresh:true})
   }
 }
 return <div className="cc-calc"><output>{b} {op}</output>
  {'789÷456×123−0.C+='.split('').map(v=><button key={v} onClick={()=>key(v)}>{v}</button>)}</div>
}
function Helper(){
 const [q,set]=useState(''),[last,ask]=useState(''),[params]=useSearchParams()
 const list=suggest(last).filter(Boolean)
 const max=last.match(/(\d+)\s*kb/i)?.[1]
 return <aside className="cc-help">
  <h2><span>✦</span> CAFÉ HELPER</h2>
  <div className="cc-msg"><b>Namaste! 👋</b><p>What do you need? Try “photo 50 KB karni hai” or “pdf jodna hai”.</p></div>
  {last&&<div className="cc-response" aria-live="polite"><b>{last}</b>
   {list.length?<>{list.map(t=><Link key={t.icon} to={t.path+(max&&['squeeze','resize','compress'].includes(t.icon)?'?kb='+max:'')}>{t.name} ↗</Link>)}</>:<><p>Try a shorter phrase.</p><Link to="/alltools">Browse all tools ↗</Link></>}
  </div>}
  <form onSubmit={e=>{e.preventDefault();ask(q.trim());set('')}}><input aria-label="Ask the café helper" autoFocus={params.has('help')} value={q} onChange={e=>set(e.target.value)} placeholder="Batao, bhai…"/><button aria-label="Ask" disabled={!q.trim()}>➜</button></form>
  <small>Local keyword search · English / Hinglish</small>
 </aside>
}
export default function Cafe(){
 const [app,set]=useState('Main menu'),[max,zoom]=useState(false),[show,visible]=useState(true),[start,open]=useState(false)
 const [note,write]=useState(''),[time,clock]=useState(new Date()),[online,network]=useState(navigator.onLine)
 const [sound,toggle]=useState(false),audio=useRef(),[query,search]=useState('')
 const counter=counters.find(c=>c[1]===app)
 useEffect(()=>{
  const id=setInterval(()=>{clock(new Date());network(navigator.onLine)},2000)
  return ()=>{clearInterval(id);audio.current?.close()}
 },[])
 function launch(name){visible(true);set(name);open(false);search('')}
 function click(){
  if(!sound||!window.AudioContext)return
  const a=audio.current??=new AudioContext(),osc=a.createOscillator(),g=a.createGain()
  osc.frequency.value=610;osc.type='triangle';osc.connect(g);g.connect(a.destination)
  g.gain.setValueAtTime(.075,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.05);osc.start();osc.stop(a.currentTime+.051)
 }
 function save(){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([note],{type:'text/plain'}));a.download='notes.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 return <div className="cc" onClickCapture={click}>
  <div className="cc-banner"><div className="cc-sign"><h1>PIXELFORGE <em>CYBER CAFÉ</em></h1><small>PRINT &nbsp; • &nbsp; SCAN &nbsp; • &nbsp; PHOTO STUDIO</small></div>
  <Link to="/alltools">↖ Back to site</Link></div>
  <div className="cc-room">
   <div className="cc-left">
    <div className="cc-board"><b>⚡ SYSTEM STATUS</b>
     {['Free','Busy','Free','You','Busy','Free'].map((state,i)=><div key={i} data-state={state}>PC 0{i+1}<strong>● {state}</strong></div>)}
     <hr/><div>Internet<strong>{online?'Online':'Offline'}</strong></div><div>Session<strong>Free</strong></div>
     <small>Simulated workstations</small>
    </div>
    <Tape/>
   </div>
   <div className="cc-monitor">
    <div className="cc-bezel">
     <div className="cc-screen">
      <div className="cc-desktop">{apps.map(([icon,name])=><button key={name} onClick={()=>launch(name)}><span>{icon}</span>{name}</button>)}</div>
      {show&&<section className={'cc-window'+(max?' cc-max':'')}>
       <div className="cc-top"><b>💻 PixelForge · {app}</b>
       <button aria-label="Minimise" onClick={()=>visible(false)}>_</button><button aria-label="Maximise" onClick={()=>zoom(!max)}>□</button><button aria-label="Close" onClick={()=>{visible(false);zoom(false);set('Main menu')}}>×</button></div>
       <div className="cc-body">
        {app==='Main menu'?<>
         <h2>Aaj kya karna hai?</h2><p>Choose a counter to begin</p>
         <div className="cc-counters">{counters.map(([icon,name,desc])=><button key={name} onClick={()=>launch(name)}><span>{icon}</span><b>{name}</b>{desc}</button>)}</div>
         <small>PC 04 &nbsp; • &nbsp; Your files stay here</small>
        </>:<>
         <button onClick={()=>launch('Main menu')}>← Counters</button>
         {app==='Notepad'?<><textarea aria-label="Notepad" placeholder="Write a quick note…" value={note} onChange={e=>write(e.target.value)}/><button onClick={save}>Save TXT</button> · Clears on exit</>:app==='Calculator'?<Calculator/>:app==='Internet'?<>
          <h2>Internet desk</h2><p>{online?'Browser connected':'Offline'}</p>
          <div className="cc-list"><Link to="/forms">Form sizes</Link><Link to="/blogs">Guides</Link><Link to="/contact">Help</Link></div>
         </>:app==='Pen Drive'?<><h2>Save for later</h2><p>Save and reopen recipes on any drive. Your files stay in your browser.</p><div className="cc-list"><Link to="/workflow">Workflow builder</Link><Link to="/batch">Batch processing</Link></div></>:
         <><input type="search" aria-label="Search counter" value={query} onChange={e=>search(e.target.value)} placeholder="Find a tool…"/>
         <Tools items={(counter?.[3]|| (app==='Photos'?find('','Image Tools'):directory)).filter(t=>find(query).includes(t))}/>
         {app==='Print'&&<p>Open the saved PDF in your device’s print dialog.</p>}</>}
        </>}
       </div>
      </section>}
      {start&&<div className="cc-start">{['Main menu',...apps.map(a=>a[1])].map(name=><button key={name} onClick={()=>launch(name)}>{name}</button>)}</div>}
      <div className="cc-bar"><button aria-expanded={start} onClick={()=>open(!start)}>✿ start</button><button onClick={()=>visible(!show)}>▣ {app}</button><button onClick={()=>toggle(!sound)}>{sound?'🔊':'🔇'} Sounds {sound?'on':'off'}</button><time>{time.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</time></div>
     </div>
     <div className="cc-brand"><b>PF • 2004</b><span>Computer 04</span><i/></div>
    </div>
    <div className="cc-foot"/>
   </div>
   <div className="cc-side"><Helper/><div className="cc-sticky">Print preview first!<br/>Fees ₹0 &nbsp; ☺</div></div>
  </div>
  <nav><Link to="/">Home</Link><a href="#counters">How to use</a><Link to="/alltools">All {directory.length} tools</Link><Link to="/contact">Support & feedback</Link></nav>
  <div className="cc-index" id="counters"><h2>Using the café</h2><p>Open a counter and pick a tool. Choose your files, adjust the settings, then review and download. Save any notes before leaving this page. Music plays only while you’re here.</p>
  {counters.map(([icon,name,,items])=><details key={name}><summary>{icon} {name} · {items.length}</summary><Tools items={items}/></details>)}</div>
 </div>
}
