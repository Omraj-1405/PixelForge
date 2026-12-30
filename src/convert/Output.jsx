import React, { useEffect, useRef, useState } from 'react'
import { Continue } from '../pro/Workspace'
import Result, { Download } from '../components/Result'
import { PageControl } from '../pages/Preview'
import Icon from '../components/Icon'
import { formatSize } from '../lib/pdf'
import { compactRange, countLabel } from '../lib/organise'

function Comparison({ result }) {
  const { before, files, unchanged, level } = result
  const after = files[0].size
  const saved = before - after
  const percent = saved / before * 100
  const label = !saved ? '0%' : percent < .1 ? '<0.1%' : percent.toFixed(1) + '%'
  return <div className="comparison" aria-label="File size comparison">
    <div className="compare-numbers">
      <div>Before<strong>{formatSize(before)}</strong><small>{before.toLocaleString()} bytes</small></div>
      <Icon name="arrow" size={20}/>
      <div>After<strong>{formatSize(after)}</strong><small>{after.toLocaleString()} bytes</small></div>
      <div className="savings">{level} compression<strong>{label} saved</strong></div>
    </div>
    <div className="size-track" aria-hidden="true"><span style={{ width: (after / before * 100) + '%' }}/></div>
    <p>{unchanged ? 'This setting couldn’t make the PDF smaller. The download keeps your original file.' :
      'Saved ' + formatSize(saved) + '. Check the preview, especially photos and small text.'}</p>
  </div>
}

function Picture({ page }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const local = URL.createObjectURL(page.file)
    setUrl(local)
    return () => URL.revokeObjectURL(local)
  }, [page])
  return <div className="picture-preview">{url && <img src={url} alt={'Converted page ' + page.number}/>}</div>
}

function ExportPreview({ result, onEdit, original }) {
  const title = useRef(null)
  const [current, change] = useState(1)
  const [copyState, setCopy] = useState('')
  const { pages, zip, format } = result
  const picture = pages?.[current - 1]
  const file = zip || result.file
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  async function copyText() {
    try {
      await navigator.clipboard.writeText(result.text)
      setCopy('Text copied.')
    } catch { setCopy('Clipboard unavailable. Select the text below and copy it manually.') }
  }

  return <section className="reader result" aria-label="Output preview">
    <div className="reader-links">
      <button className="plain back-link" onClick={onEdit}><Icon name="back" size={17}/>Back to options</button>
      <span className="result-count">{pages ? countLabel(pages.length, 'image') : countLabel(result.count)} ready</span>
    </div>
    <div className="reader-card glass">
      <div className="document-bar">
        <div className="document-meta">
          <span className="file-symbol"><Icon name={zip ? 'image' : 'text'} size={23}/></span>
          <div className="min-w-0">
            <h2 ref={title} tabIndex="-1" dir="auto">{file.name}</h2>
            <p>{zip ? format + ' images' : 'UTF-8 text'} · {formatSize(file.size)}</p>
          </div>
        </div>
        <div className="download-actions">
          {picture ? <Download key={current} file={picture.file}>Download {format}</Download> :
            <button className="secondary" onClick={copyText}>Copy text</button>}
          <Download file={file} primary>{zip ? 'Download ZIP' : 'Download TXT'}</Download>
          {pages ? <Continue images={pages.map(p=>p.file)}/> : <Continue file={original} original/>}
        </div>
      </div>
      {picture ? <>
        <div className="reader-controls image-controls">
          <PageControl count={pages.length} page={current} change={change}/>
          <p role="status">Source page {picture.number} · {picture.width} × {picture.height} px · {formatSize(picture.file.size)}</p>
        </div>
        <Picture key={current} page={picture}/>
      </> : <>
        {result.blank.length > 0 && <p className="export-warning" role="status">
          No selectable text on {countLabel(result.blank.length)} ({compactRange(result.blank)}). Scans need OCR.
        </p>}
        <div role="status" className="copy-message">{copyState}</div>
        <pre className="text-preview" aria-label="Extracted text" dir="auto" tabIndex={0}>{result.text}</pre>
      </>}
    </div>
    <p className="reader-hint"><Icon name="shield" size={16}/>Created on this device. Your original PDF is unchanged.</p>
  </section>
}

export default function Output({ result, onEdit, original }) {
  if (!result.files) return <ExportPreview original={original} result={result} onEdit={onEdit}/>
  return <Result result={result} onEdit={onEdit}>
    {result.before && <Comparison result={result}/>}
  </Result>
}
