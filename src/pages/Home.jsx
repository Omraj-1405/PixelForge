import React from 'react'
import DropZone from '../components/DropZone'
import Catalogue from '../components/Catalogue'

export default function Home({ preview, replaceDocument, filters, requestUnlock }) {
  return <>
    <section className="hero text-center">
      <h1>Your PDF <span>workspace</span></h1>
      <p>Organise, edit, convert and protect PDFs right in your browser.</p>
    </section>
    <DropZone preview={preview} setPreview={replaceDocument} requestUnlock={requestUnlock}/>
    <Catalogue {...filters}/>
  </>
}
