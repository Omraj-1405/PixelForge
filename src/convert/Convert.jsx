import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Folder from '../components/Folder'
import Icon from '../components/Icon'
import { PageTiles, SortableList, Thumbnail } from '../components/PageTiles'
import { friendlyError, formatSize, previewFile } from '../lib/pdf'
import { compactRange, countLabel, moveItem, pageList, parseGroups } from '../lib/organise'
import { defaults } from './helpers'
import { convert, openPhoto, sampleFiles } from './jobs'
import Settings from './Settings'
import Output from './Output'

const instructions = {
  image: 'Choose pages, set the resolution and download individual images or one ZIP.',
  text: 'Review selectable text in reading order, then copy it or save a text file.',
  photo: 'Arrange JPG and PNG images and choose a page size for your PDF.',
  compress: 'Reduce file size and compare the result before you download.'
}

// The viewer owns its open document. Close only files that this tool opened.
function release(source, initial) {
  if (source === initial) return
  if (source.url) URL.revokeObjectURL(source.url)
  else source.close().catch(() => {})
}

export default function Convert({ tool, initial, initialImages }) {
  const id = tool.icon, photos = id === 'photo'
  const picker = useRef(null)
  const active = useRef(null)
  const owned = useRef([])
  const [sources, setSources] = useState(() => !photos && initial ? [initial] : [])
  const [options, setOptions] = useState(()=>({...defaults,target:Number(new URLSearchParams(location.search).get('kb'))||0}))
  const [range, setRange] = useState(() => compactRange(pageList(sources[0]?.count || 0)))
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const first = sources[0]
  const total = photos ? sources.length : first?.count || 0
  const pages = useMemo(() => pageList(total), [total])
  const size = sources.reduce((sum, entry) => sum + entry.file.size, 0)
  const selection = useMemo(() => {
    if (photos || id === 'compress' || !total) return { numbers: pages }
    try { return { numbers: parseGroups(range, total).flat() } }
    catch (err) { return { numbers: [], error: err.message } }
  }, [id, photos, total, range, pages])
  const selected = new Set(selection.numbers)

  useEffect(() => () => {
    active.current?.abort()
    active.current = null
    owned.current.forEach(item => release(item, initial))
    owned.current = []
  }, [initial])

  function replace(next) {
    owned.current.filter(item => !next.includes(item)).forEach(item => release(item, initial))
    owned.current = next.filter(item => item !== initial)
    setSources(next)
    setError('')
    if (!photos) setRange(compactRange(pageList(next[0]?.count || 0)))
  }

  function reset() {
    setOptions(defaults)
    setRange(compactRange(pages))
    if (photos) setSources([...sources].sort((a, b) => a.id - b.id))
    setError('')
  }

  function toggle(n) {
    setRange(compactRange(selected.has(n) ? selection.numbers.filter(x => x !== n) : [...selection.numbers, n]))
  }

  // A shared cancellation path covers importing, converting and leaving the page.
  async function run(message, work) {
    if (active.current) return
    const job = new AbortController()
    active.current = job
    setBusy(message)
    setError('')
    window.scrollTo(0, 0)
    try {
      await work(job.signal, value => { if (!job.signal.aborted) setBusy(value) })
    } catch (err) {
      if (!job.signal.aborted) setError(friendlyError(err, err.message || 'Could not process these files. Try another copy.'))
    } finally {
      if (active.current === job) { active.current = null; setBusy('') }
    }
  }

  function cancel() {
    active.current?.abort()
    active.current = null
    setBusy('')
  }

  function load(input) {
    if (input && !input.length) return
    run(input ? 'Checking files…' : 'Preparing the sample…', async (signal, progress) => {
      const files = input || await sampleFiles(photos, signal)
      signal.throwIfAborted()
      if (!photos && files.length !== 1) throw new Error('Choose one PDF at a time for this tool.')
      const added = []
      try {
        for (const file of files) {
          progress('Opening file ' + (added.length + 1) + ' of ' + files.length + '…')
          added.push(photos ? await openPhoto(file, signal) : await previewFile(file, signal))
          signal.throwIfAborted()
        }
        replace(photos ? [...sources, ...added] : added)
      } catch (err) {
        added.forEach(item => release(item, initial))
        if (photos && files.length > 1 && !signal.aborted) {
          throw new Error('Image ' + (added.length + 1) + ' could not be added. ' + err.message)
        }
        throw err
      }
    })
  }

  useEffect(() => {
    if (photos && initialImages?.length) load(initialImages)
  }, [initialImages])

  function build() {
    run('Starting conversion…', async (signal, progress) => {
      const output = await convert(id, sources, selection.numbers, options, signal, progress)
      signal.throwIfAborted()
      setResult(output)
    })
  }

  if (result) return <Output original={first?.file} result={result} onEdit={() => { setResult(null); window.scrollTo(0, 0) }}/>

  const choose = () => picker.current.click()
  return <section className="organiser converter" aria-label={tool.name}>
    <div className="reader-links">
      <Link className="plain back-link" to="/"><Icon name="back" size={17}/>All tools</Link>
      {first && !busy && <button className="clear-pdf" onClick={reset}><Icon name="undo" size={17}/>Reset options</button>}
    </div>
    <div className="tool-heading">
      <span className={'tool-icon ' + tool.color}><Icon name={id} size={27}/></span>
      <div><h1>{tool.name}</h1><p>{instructions[id]}</p></div>
    </div>
    <input type="file" className="hidden" ref={picker} multiple={photos}
      accept={photos ? 'image/jpeg,image/png,.jpg,.jpeg,.png' : 'application/pdf,.pdf'}
      aria-label={photos ? 'Images' : 'PDF file'} onChange={event => {
        const files = [...event.target.files]
        event.target.value = ''
        load(files)
      }}/>
    {error && <div role="alert" className="notice">
      <Icon name="alert"/><span>{error}</span>
      <button className="icon-button" aria-label="Dismiss error" onClick={() => setError('')}><Icon name="close"/></button>
    </div>}
    {busy && <div className="processing glass" role="status">
      <span className="spinner"/>{busy}<button className="secondary" onClick={cancel}>Cancel</button>
    </div>}
    <div className={'tool-workspace' + (dragging ? ' receiving' : '')} inert={busy ? '' : undefined}
      onDragOver={event => {
        if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setDragging(true) }
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
      }}
      onDrop={event => { event.preventDefault(); setDragging(false); load([...event.dataTransfer.files]) }}>
      {!first ? <div className="drop glass">
        <div className="drop-body"><div className="prompt">
          <Folder/>
          <div className="prompt-copy">
            <h2>{photos ? 'Drop your images here' : 'Drop your PDF here'}</h2>
            <p>{photos ? 'Choose one or more JPG or PNG files.' : 'Your PDF stays on this device.'}</p>
          </div>
          <div className="choices">
            <button className="primary" onClick={choose}><Icon name="upload" size={18}/>{photos ? 'Choose images' : 'Choose PDF'}</button>
            <button className="plain sample" onClick={() => load(null)}>Try a sample</button>
          </div>
        </div></div>
      </div> : <div className="organise-layout">
        <div className="board glass">
          <div className="board-header">
            <div className="min-w-0">
              <h2 dir="auto" title={photos ? undefined : first.name}>{photos ? countLabel(total, 'image') : first.name}</h2>
              <p>{countLabel(total)} · {formatSize(size)}</p>
            </div>
            <div className="board-actions">
              <button className="secondary" onClick={choose}>
                <Icon name={photos ? 'plus' : 'exchange'} size={17}/>{photos ? 'Add images' : 'Change PDF'}
              </button>
              <button className="icon-button" aria-label={photos ? 'Clear images' : 'Clear PDF'}
                onClick={() => replace([])}><Icon name="close" size={18}/></button>
            </div>
          </div>
          {photos ? <>
            <SortableList label="Image order" kind="image" items={sources} itemKey={item => item.id}
              onMove={(from, to) => setSources(moveItem(sources, from, to))}
              render={(item, i) => <>
                <span className="thumb"><img loading="lazy" src={item.url} alt={item.name}/></span>
                <span className="tile-label" dir="auto" title={item.name}>{item.name}</span>
                <span className="tile-caption">{item.width} × {item.height} px</span>
                <button className="discard" aria-label={'Remove image ' + (i + 1)} title="Remove image"
                  onClick={() => replace(sources.filter(entry => entry !== item))}><Icon name="close" size={16}/></button>
              </>}/>
            {sources.length > 1 && <p className="board-hint">Use the drag handles or arrow buttons to change the page order.</p>}
          </> : id === 'compress' ?
            <ol className="page-grid" aria-label="Source pages">{pages.map(n =>
              <li className="tile" key={n}><Thumbnail source={first} number={n}/><span className="tile-label">Page {n}</span></li>
            )}</ol> :
            <PageTiles tool={id} source={first} pages={pages} options={options} selected={selected} toggle={toggle} groups={new Map()}/>
          }
        </div>
        <Settings {...{ id, pages, range, setRange, options, build, busy, ...selection }}
          update={patch => setOptions({ ...options, ...patch })}
          large={size > 50 * 1024 ** 2 || (id === 'image' && selection.numbers.length * (options.dpi / 72) ** 2 > 160)}/>
      </div>}
      {dragging && <div className="drop-mask">{photos ? 'Release to add images' : 'Release to open a PDF'}</div>}
    </div>
  </section>
}
