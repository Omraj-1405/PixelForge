import {asset} from '../site/root.js'
import React, { useRef, useState, useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Icon from './Icon'
import Folder from './Folder'
import { Link } from 'react-router-dom'
import { previewFile, oneFile, friendlyError, unreadable, locked } from '../lib/pdf'

export default function DropZone({ preview, setPreview, requestUnlock }) {
  const input = useRef(null)
  const running = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pending,setPending] = useState(null)
  const reduced = useReducedMotion()
  const [large, setLarge] = useState(false)

  useEffect(() => () => running.current?.abort(), [])

  function clear() {
    running.current?.abort()
    setBusy(false)
    setError('')
    // Cancelling a replacement keeps the previously opened PDF.
    if (!busy) setPreview(null)
  }

  async function choose(files) {
    if (!files?.length) return
    if (files.length !== 1) {
      running.current?.abort()
      setBusy(false)
      setError(oneFile)
      return
    }
    await read(async () => files[0])
  }

  async function sample() {
    await read(async () => {
      const response = await fetch(asset('sample.pdf'))
      if (!response.ok) throw new Error('Sample unavailable. Please choose your own PDF.')
      return new File([await response.blob()], 'Coastal field notes.pdf', { type: 'application/pdf' })
    })
  }

  async function read(getFile) {
    running.current?.abort()
    const job = new AbortController()
    running.current = job
    setPending(null)
    setLarge(false)
    setBusy(true)
    setError('')
    let file
    try {
      file = await getFile()
      job.signal.throwIfAborted()
      // This is a progress hint, never a refusal based on file size.
      setLarge(file.size > 50 * 1024 * 1024)
      const result = await previewFile(file, job.signal)
      if (job.signal.aborted) { await result.close(); return }
      // The app owns this open reader until the PDF is removed or replaced.
      running.current = null
      setPreview(result)
    } catch (err) {
      if (job.signal.aborted) return
      const fallback = err instanceof DOMException || err instanceof TypeError ? unreadable : err.message
      const message = friendlyError(err, fallback || unreadable)
      if (message === locked) setPending(file)
      setError(message)
    } finally {
      if (!job.signal.aborted) {
        setBusy(false)
        running.current = null
      }
    }
  }

  return (
    <section className={'drop glass' + (dragging ? ' dragging' : '')} aria-label="Local PDF preview"
      onDragOver={event => { event.preventDefault(); setDragging(true) }}
      onDragLeave={event => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
      onDrop={event => { event.preventDefault(); setDragging(false); choose([...event.dataTransfer.files]) }}>
      <input type="file" className="hidden" accept=".pdf,application/pdf" ref={input}
        aria-label="PDF file" onChange={event => {
          const files = Array.from(event.target.files)
          event.target.value = ''
          choose(files)
        }}/>
      <div className="drop-body" aria-live="polite" aria-busy={busy}>
        {/* Mount the latest state immediately, even if validation finished in one frame. */}
          <motion.div className="drop-inner" key={busy ? 'reading' : preview ? 'preview' : 'ready'}
            initial={{ opacity: 0, y: reduced ? 0 : 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.15 }}>
            {busy ? (
              <div className="flex items-center justify-center gap-4 flex-wrap">
                <span className="spinner" aria-hidden="true"/>
                <strong>{large ? 'Opening a large PDF in sections…' : 'Reading PDF on this device…'}</strong>
                <button type="button" className="secondary" onClick={clear}>Cancel</button>
              </div>
            ) : preview ? (
              <div className="summary">
                <img className="thumbnail" alt="First page preview" src={preview.image} />
                <div className="min-w-0">
                  <div className="tagline"><Icon name="check" size={16}/> Local preview</div>
                  <h2 dir="auto">{preview.name}</h2>
                  <p>Page 1 of {preview.count} &nbsp;·&nbsp; {preview.size}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Link className="primary" to="/preview">View PDF <Icon name="arrow" size={18}/></Link>
                  <button className="secondary" onClick={() => input.current.click()}>Change PDF</button>
                  <button className="secondary" onClick={clear}>Remove</button>
                </div>
              </div>
            ) : (
              <div className="prompt">
                <Folder/>
                <div className="prompt-copy">
                  <h2>Drop your PDF here</h2>
                  <p>Or choose a file to open the viewer</p>
                </div>
                <div className="choices">
                  <button className="primary" onClick={() => input.current.click()}>
                    <Icon name="upload" size={19}/> Choose PDF
                  </button>
                  <button className="plain sample" onClick={sample}>Try a sample</button>
                </div>
              </div>
            )}
          </motion.div>
      </div>
      {dragging && <div className="drag-label">Release to preview</div>}
      {error && <div className="notice" role="alert">
        <Icon name="alert" size={18}/><span>{error}</span>
        {error===locked && pending && <button className="plain" onClick={()=>requestUnlock(pending)}>Unlock PDF</button>}
        <button className="icon-button" aria-label="Dismiss error" onClick={() => {setPending(null);setError('')}}><Icon name="close" size={17}/></button>
      </div>}
    </section>
  )
}
