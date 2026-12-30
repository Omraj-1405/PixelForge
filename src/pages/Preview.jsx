import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import { friendlyError, paintPage } from '../lib/pdf'

function ToolButton({ name, icon, onClick, disabled }) {
  return (
    <button type="button" className="icon-button" aria-label={name} title={name}
      onClick={onClick} disabled={disabled}>
      <Icon name={icon} size={19}/>
    </button>
  )
}

// Only one page is drawn at a time. Changing pages or zoom cancels older work.
export function Sheet({ doc, page, zoom }) {
  const stage = useRef(null)
  const holder = useRef(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const frame = stage.current
    const paper = holder.current
    let drawing, delay, previousPage
    frame.scrollTo(0, 0)
    paper.replaceChildren()
    setError('')
    setStatus('Opening page ' + page + '…')

    async function render() {
      drawing?.abort()
      drawing = new AbortController()
      const { signal } = drawing
      try {
        const pdfPage = await doc.getPage(page)
        signal.throwIfAborted()
        previousPage = pdfPage
        const natural = pdfPage.getViewport({ scale: 1 })
        const fit = Math.min(frame.clientWidth - 36, (frame.clientHeight - 36) * natural.width / natural.height)
        const width = Math.max(1, fit * zoom / 100)
        const canvas = document.createElement('canvas')
        canvas.setAttribute('role', 'img')
        canvas.setAttribute('aria-label', 'PDF page ' + page)
        canvas.style.width = width + 'px'
        await paintPage(pdfPage, canvas, width, signal)
        if (signal.aborted) return
        paper.replaceChildren(canvas)
        setError('')
        setStatus('')
        // Centre horizontal zoom while leaving the top of the page visible.
        frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2
      } catch (err) {
        if (signal.aborted) return
        setStatus('')
        setError(friendlyError(err, 'Page ' + page + ' could not be drawn. It may contain damaged or unsupported data.'))
      }
    }

    const observer = new ResizeObserver(() => {
      clearTimeout(delay)
      delay = setTimeout(render, 55)
    })
    observer.observe(frame)
    return () => {
      observer.disconnect()
      clearTimeout(delay)
      drawing?.abort()
      previousPage?.cleanup()
      paper.replaceChildren()
    }
  }, [doc, page, zoom, retry])

  return (
    <div className="stage" ref={stage} role="region" aria-label="PDF page area" tabIndex={0}>
      <div className="sheet" ref={holder}/>
      {status && <div className="reader-message" role="status">{status}</div>}
      {error && <div className="reader-message" role="alert">
        <p>{error}</p>
        <button className="secondary" onClick={() => setRetry(retry + 1)}>Try again</button>
      </div>}
    </div>
  )
}

export function PageControl({ count, page, change }) {
  const [text, setText] = useState(String(page))
  useEffect(() => setText(String(page)), [page])

  function commit() {
    const number = Number(text)
    if (Number.isInteger(number) && number >= 1 && number <= count) change(number)
    else setText(String(page))
  }

  return (
    <div className="reader-group" role="group" aria-label="Page navigation">
      <ToolButton icon="previous" name="Previous page" onClick={() => change(page - 1)} disabled={page <= 1}/>
      <label className="page-field">
        <span className="sr-only">Go to page</span>
        <input value={text} inputMode="numeric" aria-label="Go to page"
          style={{ width: Math.max(3, String(count).length + 2) + 'ch' }}
          onChange={event => setText(event.target.value.replace(/\D/g, ''))}
          onFocus={event => event.target.select()} onBlur={commit}
          onKeyDown={event => {
            if (event.key === 'Enter') event.target.blur()
            if (event.key === 'Escape') setText(String(page))
          }}/>
      </label>
      <span>of {count}</span>
      <ToolButton icon="next" name="Next page" onClick={() => change(page + 1)} disabled={page >= count}/>
    </div>
  )
}

export default function Preview({ info, page, setPage, zoom, setZoom, remove }) {
  const [url, setUrl] = useState('')

  // Link straight to the original local bytes. No PDF rewrite or branding.
  useEffect(() => {
    const local = URL.createObjectURL(info.file)
    setUrl(local)
    return () => URL.revokeObjectURL(local)
  }, [info.file])

  useEffect(() => {
    function keys(event) {
      if (document.querySelector('dialog[open]')) return
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target.matches('input, textarea, select, [contenteditable=true]')) return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (zoom > 100 && event.target.closest('.stage')) return
        event.preventDefault()
        const delta = event.key === 'ArrowRight' ? 1 : -1
        setPage(current => Math.min(info.count, Math.max(1, current + delta)))
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [info.count, setPage, zoom])

  return (
    <section className="reader" aria-label="PDF preview">
      <div className="reader-links">
        <Link className="back-link plain" to="/"><Icon name="back" size={17}/>Back to tools</Link>
        <button className="clear-pdf" onClick={remove}><Icon name="close" size={17}/>Remove PDF</button>
      </div>
      <div className="reader-card glass">
        <div className="document-bar">
          <div className="document-meta">
            <span className="file-symbol"><Icon name="file" size={24}/></span>
            <div className="min-w-0">
              <h1 dir="auto" title={info.name}>{info.name}</h1>
              <p>{info.count} {info.count === 1 ? 'page' : 'pages'} &nbsp;·&nbsp; {info.size}</p>
            </div>
          </div>
          {url && <a className="primary" href={url} download={info.name}>
            <Icon name="download" size={18}/>Download original
          </a>}
        </div>
        <nav className="tools-shortcuts" aria-label="Tools for this PDF">
          {['merge','split','rotate','extract','remove','reorder'].map(id =>
            <Link to={'/organise/' + id} key={id}><Icon name={id} size={16}/>{id === 'remove' ? 'Remove pages' : id[0].toUpperCase() + id.slice(1)}</Link>
          )}
          <Link to="/edit/edit"><Icon name="edit" size={16}/>Edit PDF</Link>
          <Link to="/convert/image"><Icon name="image" size={16}/>JPG / PNG</Link>
          <Link to="/convert/text"><Icon name="text" size={16}/>Extract text</Link>
          <Link to="/convert/compress"><Icon name="compress" size={16}/>Compress</Link>
          <Link to="/security/lock"><Icon name="lock" size={16}/>Add Password</Link>
          <Link to="/security/redact"><Icon name="redact" size={16}/>Redact</Link>
          <Link to="/security/metadata"><Icon name="metadata" size={16}/>Metadata</Link>
          <Link to="/security/erase"><Icon name="erase" size={16}/>Watermark Remover</Link>
          <Link to="/special/crop"><Icon name="crop" size={16}/>Label Cropper</Link>
          <Link to="/special/ocr"><Icon name="ocr" size={16}/>OCR</Link>
          <Link to="/special/scan"><Icon name="scan" size={16}/>Make Scanned PDF</Link>
          <Link to="/translate/hi-en"><Icon name="translate" size={16}/>Hindi to English</Link>
        </nav>
        <div className="reader-controls">
          <PageControl count={info.count} page={page} change={setPage}/>
          <span className="zoom-divider"/>
          <div className="reader-group" role="group" aria-label="Zoom controls">
            <ToolButton icon="minus" name="Zoom out" onClick={() => setZoom(zoom - 25)} disabled={zoom <= 25}/>
            <span className="percentage">{zoom}%</span>
            <ToolButton icon="plus" name="Zoom in" onClick={() => setZoom(zoom + 25)} disabled={zoom >= 800}/>
            <button className="fit" onClick={() => setZoom(100)} aria-label="Fit page">Fit</button>
          </div>
        </div>
        <div className="sr-only" role="status">Page {page} of {info.count}, zoom {zoom}%</div>
        <Sheet doc={info.doc} page={page} zoom={zoom}/>
      </div>
      <p className="reader-hint"><Icon name="shield" size={16}/>Your PDF stays on this device. Downloading keeps the original file unchanged.</p>
    </section>
  )
}
