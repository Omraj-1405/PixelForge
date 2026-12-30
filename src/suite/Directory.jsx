import React,{useEffect,useRef,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {groups,directory,find} from './catalog'
import {Favourite,QuickTools} from '../pro/Workspace'
import Icon from '../components/Icon'

const labels=['सभी','पीडीएफ','इमेज','बदलें और बनाएं','फ़ोटो और जाँच','अन्य टूल']
const names='जोड़ें|बांटें|घुमाएं|पेज निकालें|पेज हटाएं|क्रम बदलें|शिपिंग लेबल|संपादक|हाइलाइट|मुहर|वॉटरमार्क|पेज नंबर|हेडर और फ़ुटर|वॉटरमार्क हटाएं|PDF छोटा करें|PDF से इमेज|इमेज से PDF|टेक्स्ट निकालें|स्कैन पढ़ें|स्कैन बनाएं|हिंदी से अंग्रेज़ी|पासवर्ड लगाएं|गोपनीय भाग हटाएं|फ़ाइल विवरण|अनलॉक|निशान हटाएं|इमेज छोटी करें|आकार बदलें|केबी बढ़ाएं|फ़ॉर्मैट बदलें|फ़ोटो काटें|फ़ोटो घुमाएं|बैकग्राउंड हटाएं|PDF से वर्ड|वर्ड से PDF|एक्सेल से PDF|टेक्स्ट से PDF|पासपोर्ट फ़ोटो|फ़ाइल की जाँच|मीशो लेबल|फ़्लिपकार्ट लेबल|अमेज़न लेबल|क्यूआर कोड|वर्कफ़्लो'.split('|')
const badge={compress:'Popular',merge:'Popular',edit:'Updated',squeeze:'Batch',resize:'Batch',increase:'Batch',format:'Batch',passport:'Popular',background:'AI',ocr:'OCR',crop:'Batch',workflow:'New',qr:'New'}
const hue={violet:'#8756ed',rose:'#ed507a',blue:'#486df2',mint:'#0ba471',gold:'#e2940d',cyan:'#089fc2'}
export default function Directory({children,home,hindi}){
 const [params,setParams]=useSearchParams(),[q,setQ]=useState(''),ref=useRef()
 const group=groups.includes(params.get('category'))?params.get('category'):'All'
 const results=find(q,group)
 if(hindi)directory.forEach((t,i)=>{if(names[i]?.includes(q.trim())&&!results.includes(t)&&(group==='All'||group===t.group))results.push(t)})
 function change(g){setQ('');setParams(g==='All'?{}:{category:g},{preventScrollReset:true})}
 useEffect(()=>{
   function focus(e){if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('input,textarea,select,dialog,[contenteditable]')&&!document.querySelector('dialog[open]')){e.preventDefault();ref.current?.focus()}}
   document.addEventListener('keydown',focus)
   return ()=>document.removeEventListener('keydown',focus)
 },[])
 return <div className="x-dir">
   <section className="x-hero"><div><div className="x-tag"><Icon name="star" size={14}/>{directory.length} free tools · No sign-up</div>
    <h1>{hindi?'सभी ':home?'':'All '}<span>PixelForge</span> {hindi?'टूल':home?'Studio':'Tools'}</h1>
    <p>{hindi?'PDF और फ़ोटो पर काम करें। आपकी फ़ाइलें इसी डिवाइस पर रहती हैं।':'Edit PDFs, resize photos and convert documents. Your files stay on your device.'}</p>
    <div className="x-search"><Icon name="search"/><input type="search" value={q} ref={ref} aria-label="Search tools" onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Escape'&&setQ('')} placeholder={hindi?'टूल खोजें…':'Search tools…'}/><kbd>/</kbd></div>
   </div>{home?<div className="x-start">{children}<Link className="x-enter" to="/cyber-cafe"><Icon name="cafe"/> Cyber Café <span>Try the retro desktop</span></Link></div>:<div className="x-art" aria-hidden="true"><b><Icon name="image" size={68}/></b><b><Icon name="file" size={72}/>PDF</b><i>✦</i></div>}</section>
   <div className="x-filter" role="group" aria-label="Tool categories">{['All',...groups].map((g,i)=><button key={g} aria-pressed={g===group} onClick={()=>change(g)}>{hindi?labels[i]:g} <span>{find('',g).length}</span></button>)}</div>
   <div className="x-utility"><QuickTools/><Link to={hindi?'/alltools':'/hi/tools'}>{hindi?'English':'हिंदी'}</Link><Link to="/forms">Exam sizes</Link></div>
   <div className="sr-only" role="status">{results.length} of {directory.length} tools</div>
   {!results.length&&<div className="empty glass"><h2>No matching tools</h2><button className="secondary" onClick={()=>change('All')}>Clear filters</button></div>}
   {groups.map((g,i)=>{
    const list=results.filter(t=>t.group===g)
    return list.length?<section className="x-group" key={g} aria-label={g}>
     {group==='All'&&<h2>{hindi?labels[i+1]:g} <small>{list.length}</small></h2>}
     <ul>{list.map(t=><li key={t.icon} style={{'--hue':hue[t.color]}}>
      <Link to={t.path} aria-label={t.name}>
        <span className="x-pic"><Icon name={t.symbol||t.icon} size={22}/></span>
        <div><h3>{hindi?names[directory.indexOf(t)]:t.name}</h3>
        {badge[t.icon]&&<small>{badge[t.icon]}</small>}<p>{hindi?t.name:t.line}</p></div>
      </Link><Favourite tool={t}/>
     </li>)}</ul></section>:null
   })}
   <Link className="x-float" aria-label="Ask the café helper" title="Find a tool in English or Hinglish" to="/cyber-cafe?help=1"><Icon name="contact" size={23}/></Link>
 </div>
}
