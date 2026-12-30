import React, { useEffect, useRef, useState } from 'react'
import { Continue } from '../pro/Workspace'
import Icon from './Icon'
import { Sheet, PageControl } from '../pages/Preview'
import { previewFile, formatSize } from '../lib/pdf'
import { countLabel } from '../lib/organise'

export function Download({ file, children, primary }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const link = URL.createObjectURL(file)
    setUrl(link)
    return () => URL.revokeObjectURL(link)
  }, [file])
  return url && <a href={url} className={primary ? 'primary' : 'secondary'} download={file.name}>
    <Icon name="download" size={17}/>{children}
  </a>
}

// Load the generated file back into PDF.js. The download uses this exact File.
export default function Result({ result, onEdit, children }) {
  const [index, setIndex] = useState(0)
  const [page, setPage] = useState(result.startPage || 1)
  const [zoom, setZoom] = useState(100)
  const [opened, setOpened] = useState(null)
  const [error, setError] = useState('')
  const title = useRef(null)
  const file = result.files[index]
  // Security tools already reopened their exact output, including encrypted
  // results. Reuse the reader and keep the password out of result state.
  const reader = result.checked || opened
  const ready = reader?.file === file

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    if (result.checked) return
    const job = new AbortController()
    setError('')
    setOpened(null)
    previewFile(file, job.signal).then(info => {
      if (!job.signal.aborted) setOpened(info)
      else info.close().catch(() => {})
    }).catch(err => { if (!job.signal.aborted) setError(err.message) })
    return () => job.abort()
  }, [file,result.checked])

  return <section className="reader result" aria-label="Output preview">
    <div className="reader-links">
      <button className="plain back-link" onClick={onEdit}><Icon name="back" size={17}/>{result.startPage && !result.checked ? 'Back to editor' : 'Back to options'}</button>
      <span className="result-count">{countLabel(result.files.length, 'PDF')} ready</span>
    </div>
    <div className="reader-card glass">
      {children}
      <div className="document-bar">
        <div className="document-meta">
          <span className="file-symbol"><Icon name="file" size={23}/></span>
          <div className="min-w-0">
            <h2 ref={title} tabIndex="-1" title={file.name} dir="auto">{file.name}</h2>
            <p>{ready ? countLabel(reader.count) + ' · ' : ''}{formatSize(file.size)}</p>
          </div>
        </div>
        <div className="download-actions">
          {ready && <Download key={index} file={file} primary={!result.zip}>{result.unchanged ? 'Download original' : 'Download PDF'}</Download>}
          {ready && <Continue key={file.name+index} file={file}/>}
          {ready && result.zip && <Download file={result.zip} primary>Download all as ZIP</Download>}
        </div>
      </div>
      {result.zip && <label className="output-select">Preview file
        <select value={index} onChange={e => { setPage(1); setZoom(100); setIndex(Number(e.target.value)) }}>
          {result.files.map((part, i) => <option key={i} value={i}>{i + 1}. {part.name}</option>)}
        </select>
      </label>}
      {error ? <p role="alert" className="notice">Could not preview the result. {error}</p> : ready ? <>
        <div className="reader-controls">
          <PageControl count={reader.count} page={page} change={setPage}/>
          <span className="zoom-divider"/>
          <div className="reader-group">
            <button className="icon-button" aria-label="Zoom out" disabled={zoom <= 25}
              onClick={() => setZoom(zoom - 25)}><Icon name="minus"/></button>
            <span className="percentage">{zoom}%</span>
            <button className="icon-button" aria-label="Zoom in" disabled={zoom >= 800}
              onClick={() => setZoom(zoom + 25)}><Icon name="plus"/></button>
            <button className="fit" onClick={() => setZoom(100)}>Fit</button>
          </div>
        </div>
        <Sheet doc={reader.doc} page={page} zoom={zoom}/>
      </> : <p className="processing" role="status">Opening the generated PDF…</p>}
    </div>
    <p className="reader-hint"><Icon name="shield" size={16}/>Review the result before sharing. Your original files are unchanged.</p>
  </section>
}
