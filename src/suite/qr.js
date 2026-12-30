import qrcode from 'qrcode-generator'
export const fields={URL:['Website'],Text:['Message'],WiFi:['Network','Password','Security'],Contact:['Name','Phone','Email','Company'],Email:['Email','Subject','Message'],Phone:['Phone'],SMS:['Phone','Message'],WhatsApp:['Phone','Message'],Location:['Latitude','Longitude'],Event:['Event','Start','End','Place'],Batch:['One code per line']}
const esc=s=>(s||'').replace(/([,;:\\"])/g,'\\$1').replace(/\r?\n/g,'\\n')
export function payload(kind,f){
 const v=key=>String(f[key]||'').trim(),encode=encodeURIComponent
 if(!v(fields[kind][0]))throw Error('Complete the first field to generate a code.')
 if(kind==='URL'){
   const url=new URL(/^https?:\/\//i.test(v('Website'))?v('Website'):'https://'+v('Website'))
   return url.href
 }
 if(kind==='WiFi')return 'WIFI:T:'+(f.Security||'WPA')+';S:'+esc(f.Network)+';P:'+esc(f.Password)+';;'
 if(kind==='Contact')return ['BEGIN:VCARD','VERSION:3.0','FN:'+esc(f.Name),'N:'+esc(f.Name)+';;;;','TEL:'+esc(f.Phone),'EMAIL:'+esc(f.Email),'ORG:'+esc(f.Company),'END:VCARD'].join('\r\n')
 if(kind==='Email')return 'mailto:'+encode(v('Email'))+'?subject='+encode(v('Subject'))+'&body='+encode(v('Message'))
 if(kind==='Phone')return 'tel:'+v('Phone')
 if(kind==='SMS')return 'SMSTO:'+v('Phone')+':'+v('Message')
 if(kind==='WhatsApp')return 'https://wa.me/'+v('Phone').replace(/\D/g,'')+'?text='+encode(v('Message'))
 if(kind==='Location'){
   if(!(v('Longitude')&&Math.abs(+f.Latitude)<=90&&Math.abs(+f.Longitude)<=180))throw Error('Enter valid coordinates.')
   return 'geo:'+Number(f.Latitude)+','+Number(f.Longitude)
 }
 if(kind==='Event'){
  if(!f.Start||!f.End||f.Start>=f.End)throw Error('Choose an event start and a later end.')
  const date=s=>s.replace(/[-:]/g,'')+'00'
  return ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','SUMMARY:'+esc(f.Event),'DTSTART:'+date(f.Start),'DTEND:'+date(f.End),'LOCATION:'+esc(f.Place),'END:VEVENT','END:VCALENDAR'].join('\r\n')
 }
 return v(fields[kind][0])
}
export function matrix(text,ecc){
 try{
  const code=qrcode(0,ecc)
  qrcode.stringToBytes=s=>Array.from(new TextEncoder().encode(s))
  code.addData(text,'Byte');code.make()
  const n=code.getModuleCount()
  return Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>code.isDark(y,x)))
 }catch{throw Error('Too much text for one QR code. Shorten the content or lower error correction.')}
}
