import React from 'react'
import DropZone from '../components/DropZone'
import Catalogue from '../components/Catalogue'

export default function Home({ preview, replaceDocument, filters }) {
  return <>
    <section className="hero text-center">
      <h1>Your PDF <span>workspace</span></h1>
      <p>Read, organise, edit and convert PDFs privately, right in your browser.</p>
    </section>
    <DropZone preview={preview} setPreview={replaceDocument}/>
    <Catalogue {...filters}/>
    <footer className="flex items-center justify-between flex-wrap gap-2">
      <span>PixelForge · PDF workspace</span>
      <span>Free to use. No sign-in, uploads or added watermarks.</span>
    </footer>
  </>
}
