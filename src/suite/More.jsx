import React,{lazy} from 'react'
import {Link} from 'react-router-dom'
import Icon from '../components/Icon'
const Photo=lazy(()=>import('./Photo'))
const Office=lazy(()=>import('./Office'))
const QR=lazy(()=>import('./QR.jsx'))
const Flow=lazy(()=>import('./Flow'))
const Labels=lazy(()=>import('./Labels.jsx'))
export default function More({tool,requestUnlock}){
 const id=tool.icon
 const Screen=id==='qr'?QR:id==='workflow'?Flow:['meesho','amazon','flipkart'].includes(id)?Labels:
   ['word','docx','txt','sheet','info'].includes(id)?Office:Photo
 if(Screen===Labels)return <Labels id={id} requestUnlock={requestUnlock}/>
 return <section className="studio-x">
  <div className="reader-links"><Link className="plain" to="/alltools"><Icon name="back" size={16}/>All tools</Link>
  <Link to="/cyber-cafe" className="plain">Café mode</Link></div>
  <div className="tool-heading"><span className={'tool-icon '+tool.color}><Icon name={tool.symbol} size={26}/></span>
  <div><h1>{tool.name}</h1><p>{tool.line} · Processed in this tab</p></div></div>
  <Screen id={id}/>
 </section>
}
