import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'

// Fictional labels for testing. The demonstration bars contain no shipment data.
export async function sampleLabels() {
  const files=[]
  for (let n=0; n<2; n++) {
    const doc=await PDFDocument.create({updateMetadata:false})
    const bold=await doc.embedFont(StandardFonts.HelveticaBold)
    const regular=await doc.embedFont(StandardFonts.Helvetica)
    const page=doc.addPage([432,576])
    for (let side=0;side<2;side++) {
      const i=n*2+side, bottom=side===0?288:0
      const navy=rgb(.09,.13,.23), teal=rgb(.03,.41,.44)
      const text=(value,x,y,size=12,font=regular,color=navy)=>page.drawText(value,{x,y:y+bottom,size,font,color})
      const block=(x,y,width,height,color)=>page.drawRectangle({x,y:y+bottom,width,height,color})
      page.drawRectangle({x:17,y:bottom+17,width:398,height:254,borderColor:navy,borderWidth:1.5})
      block(17,225,398,46,navy)
      text('PARCEL   /   0'+(i+1),33,241,17,bold,rgb(1,1,1))
      text('DEMO    |    6 x 4 in',292,242,12,bold,rgb(1,1,1))
      text('DELIVER TO',34,199,10,bold,teal)
      text(['Cedar Studio','Rose Books','Iris Press','Pine Workshop'][i],33,172,21,bold)
      text((10+i*3)+' Garden Road, Sample City',34,150,13)
      block(284,138,1,70,navy)
      text('ZONE',310,193,11,bold,teal)
      text('N0'+(i+1),308,151,36,bold)
      block(33,125,366,1,navy)
      let x=38
      for(let b=0;b<80 && x<389;b++) {
        const w=1+((b*b+i*3+b)%5)
        block(x,66,w,43,navy)
        x+=w+(b%3===0?5:2)
      }
      text('SAMPLE   000'+(i+1)+'    /    NOT FOR SHIPPING',106,39,11,bold)
    }
    files.push({name:'Sample '+(n+1)+'.pdf',bytes:await doc.save()})
  }
  return files
}
