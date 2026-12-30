import {zipSync,strToU8,strFromU8,unzipSync} from 'fflate'

export function csvRows(source,sep=','){
 const rows=[],row=[]
 let cell='',quoted=false
 for(let i=0;i<source.length;i++){
   const c=source[i]
   if(c==='"'){
     if(quoted&&source[i+1]==='"'){cell+='"';i++}
     else if(!cell||quoted)quoted=!quoted
     else cell+=c
   }else if(!quoted&&c===sep){row.push(cell);cell=''}
   else if(!quoted&&/[\r\n]/.test(c)){
     if(c==='\r'&&source[i+1]==='\n')i++
     rows.push([...row,cell]);cell='';row.length=0
   }else cell+=c
 }
 if(quoted)throw Error('A quoted CSV cell is incomplete.')
 if(cell||row.length)rows.push([...row,cell])
 return rows
}
export const escapeXML=s=>s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function unpack(bytes){
 let size=0
 return unzipSync(bytes,{filter:f=>{
   if(!/^(word\/document\.xml|xl\/(worksheets\/sheet\d+\.xml|sharedStrings\.xml|workbook\.xml|_rels\/workbook\.xml.rels))$/.test(f.name))return false
   size+=f.originalSize
   if(size>192*1024**2)throw new RangeError()
   return true
 }})
}
// Read only text and cached values. Never execute macros or follow external relationships.
export function readOffice(files,id){
 function xml(n){
   if(!files[n])throw Error('Missing document data. Use a valid, unlocked '+(id==='sheet'?'XLSX':'DOCX')+' file.')
   const s=strFromU8(files[n])
   if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('Unsupported XML declarations.')
   const doc=new DOMParser().parseFromString(s,'application/xml')
   if(doc.querySelector('parsererror'))throw Error('The Office document is damaged.')
   return doc
 }
 const tags=(node,name)=>[...node.getElementsByTagNameNS('*',name)]
 if(id==='docx')return tags(xml('word/document.xml'),'p').map(p=>tags(p,'*').map(n=>n.localName==='t'?n.textContent:n.localName==='br'?'\n':n.localName==='tab'?'\t':'').join('')).join('\n')
 const strings=files['xl/sharedStrings.xml']?tags(xml('xl/sharedStrings.xml'),'si').map(x=>tags(x,'t').map(t=>t.textContent).join('')):[]
 const relationships=tags(xml('xl/_rels/workbook.xml.rels'),'Relationship')
 return tags(xml('xl/workbook.xml'),'sheet').map(sheet=>{
   const rel=relationships.find(r=>r.getAttribute('Id')===sheet.getAttribute('r:id'))
   const path=rel?.getAttribute('Target')?.replace(/^\/xl\//,'')
   const rows=tags(xml('xl/'+path),'row').map(r=>{
     const row=[]
     for(const c of tags(r,'c')){
       const letters=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
       const pos=letters?[...letters].reduce((n,a)=>26*n+a.charCodeAt(0)-64,0)-1:row.length
       if(pos>16383)throw Error('Invalid column number.')
       const type=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent||''
       row[pos]=type==='s'?strings[Number(v)]||'':type==='inlineStr'?tags(c,'t').map(t=>t.textContent).join(''):v
     }
     return row
   })
   return {name:sheet.getAttribute('name'),rows}
 })
}

const main='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships/'
const xml=s=>strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+s)
const para=(s,heading=false)=>'<w:p><w:r>'+(heading?'<w:rPr><w:b/><w:sz w:val="32"/></w:rPr>':'')+'<w:t xml:space="preserve">'+escapeXML(s)+'</w:t></w:r></w:p>'
export function wordBytes(text,pictures=[]){
 const files={},images=[]
 const pages=text.split('\f').map((page,i)=>{
   let out='',table=false
   for(const [n,line] of page.split('\n').entries()){
     if(line.includes('\t')){
       if(!table)out+='<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/></w:tblPr>'
       table=true;out+='<w:tr>'+line.split('\t').map(s=>'<w:tc>'+para(s)+'</w:tc>').join('')+'</w:tr>'
     }else{
       if(table)out+='</w:tbl>'
       table=false;out+=para(line,!n&&line.length<72)
     }
   }
   if(table)out+='</w:tbl>'
   if(pictures[i]){
    const img=pictures[i],key='picture'+i,width=Math.round(Math.min(5300000,7650000*img.width/img.height)),height=Math.round(width*img.height/img.width)
    files['word/media/'+key+'.jpg']=img.bytes
    images.push('<Relationship Id="'+key+'" Type="'+rel+'image" Target="media/'+key+'.jpg"/>')
    out+='<w:p><w:r><w:drawing><wp:inline><wp:extent cx="'+width+'" cy="'+height+'"/><wp:docPr id="'+(i+1)+'" name="Page '+(i+1)+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+(i+1)+'" name="Page"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+key+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+width+'" cy="'+height+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
   }
   return out
 })
 files['[Content_Types].xml']=xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
 const rels=inner=>xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+inner+'</Relationships>')
 files['_rels/.rels']=rels('<Relationship Id="rId1" Type="'+rel+'officeDocument" Target="word/document.xml"/>')
 files['word/_rels/document.xml.rels']=rels(images.join(''))
 files['word/document.xml']=xml('<w:document xmlns:w="'+main+'" xmlns:r="'+rel.slice(0,-1)+'" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+pages.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>')
 return zipSync(files)
}
export function breakLines(value,fit){
 const lines=[]
 for(const para of String(value).replaceAll('\t','    ').split(/\r?\n/)){
  let line=''
  for(const token of para.split(/(\s+)/)){
   if(line&&!fit(line+token)){lines.push(line);line=''}
   if(fit(token))line+=token
   else for(const c of token){if(line&&!fit(line+c)){lines.push(line);line=''}line+=c}
  }
  lines.push(line)
 }
 return lines
}
