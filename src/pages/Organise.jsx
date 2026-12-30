import {asset} from '../site/root.js'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError, previewFile, unreadable } from '../lib/pdf'
import { compactRange, countLabel, initialOptions, moveItem, pageList, parseGroups, planJob } from '../lib/organise'
import { runJob } from '../lib/runJob'
import Icon from '../components/Icon'
import Folder from '../components/Folder'
import Options from '../components/Options'
import { PageTiles, SortableList, Thumbnail } from '../components/PageTiles'
import Result from '../components/Result'

const intro = {
  merge: 'Combine documents in the order you choose.',
  split: 'Save individual pages or groups of pages as separate PDFs.',
  rotate: 'Turn selected pages without changing the others.',
  extract: 'Copy the pages you want into a new PDF.',
  remove: 'Choose the pages to leave out of a new copy.',
  reorder: 'Move pages into the order you need.'
}

let serial = 0
function identify(info) { return { ...info, id: ++serial } }

export default function Organise({ tool, initial }) {
  const id = tool.icon
  const merge = id === 'merge'
  const [sources, setSources] = useState(() => initial ? [identify(initial)] : [])
  const [options, setOptions] = useState(() => initialOptions(id, initial?.count || 0))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [dragging, setDragging] = useState(false)
  const [result, setResult] = useState(null)
  const picker = useRef(null)
  const job = useRef(null)
  const owned = useRef(new Set())
  const first = sources[0]
  const pages = useMemo(() => pageList(first?.count || 0), [first])
  const multi = sources.reduce((n, source) => n + source.count, 0)
  // This is only a warning. Available memory varies between devices.
  const large = sources.reduce((n, source) => n + source.file.size, 0) >= 50 * 1024 * 1024
  const [expanded, setExpanded] = useState(null)
  const expandedSource = sources.find(source => source.id === expanded)

  // Only close readers opened by this route. A PDF from Home belongs to App.
  useEffect(() => () => {
    job.current?.abort()
    for (const source of owned.current) source.close().catch(() => {})
    owned.current.clear()
  }, [])

  function release(source) {
    if (owned.current.delete(source)) source.close().catch(() => {})
  }

  function reset() {
    setError('')
    setExpanded(null)
    setOptions(initialOptions(id, first?.count || 0))
    if (merge) setSources([...sources].sort((a, b) => a.id - b.id))
  }

  function cancel() {
    job.current?.abort()
    job.current = null
    setBusy('')
    setError('')
  }

  async function load(files) {
    if (!files.length || job.current) return
    if (!merge && files.length !== 1) {
      setError('Choose one PDF for this tool. Merge PDF accepts multiple files.')
      return
    }
    setError('')
    const controller = new AbortController()
    job.current = controller
    const opened = []
    let file
    try {
      for (file of files) {
        setBusy('Reading PDF ' + (opened.length + 1) + ' of ' + files.length + '…')
        const source = identify(await previewFile(file, controller.signal))
        opened.push(source)
        controller.signal.throwIfAborted()
      }
      if (!merge) sources.forEach(release)
      opened.forEach(source => owned.current.add(source))
      setSources(merge ? [...sources, ...opened] : opened)
      setOptions(initialOptions(id, opened[0].count))
      setExpanded(null)
    } catch (err) {
      for (const source of opened) source.close().catch(() => {})
      if (!controller.signal.aborted) {
        const reason = friendlyError(err, err instanceof TypeError ? unreadable : err.message || unreadable)
        setError((file?.name || 'Document') + ' — ' + reason)
      }
    } finally {
      if (job.current === controller) { job.current = null; setBusy('') }
    }
  }

  async function useSample() {
    if (job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy('Opening the sample…')
    setError('')
    try {
      const response = await fetch(asset('sample.pdf'), { signal: controller.signal })
      if (!response.ok) throw new Error()
      const bytes = await response.blob()
      const sample = new File([bytes], 'Coastal field notes.pdf', { type: 'application/pdf' })
      controller.signal.throwIfAborted()
      job.current = null
      await load([sample])
    } catch {
      if (!controller.signal.aborted) setError('The sample could not load. Try choosing a PDF instead.')
    } finally {
      if (job.current === controller) { job.current = null; setBusy('') }
    }
  }

  function removeSource(i) {
    release(sources[i])
    setSources(sources.filter((_, n) => n !== i))
    setError('')
  }

  const check = useMemo(() => {
    try { return { plan: planJob(id, sources, options) } }
    catch (err) { return { reason: err.message } }
  }, [id, sources, options])
  const selected = useMemo(() => {
    // If every page is marked for removal, keep the marks so one can be undone.
    if (!check.plan && first && id === 'remove') {
      try { return new Set(parseGroups(options.range, first.count).flat()) }
      catch { return new Set() }
    }
    return new Set(check.plan?.selected || [])
  }, [check, first, id, options.range])
  const groups = useMemo(() => {
    const assignment = new Map()
    if (id === 'split') check.plan?.outputs.forEach((output, i) =>
      output.parts[0].pages.forEach(n => assignment.set(n, i + 1)))
    return assignment
  }, [id, check])

  function change(patch) {
    setError('')
    if (patch.reverse) {
      if (merge) setSources([...sources].reverse())
      else setOptions({ ...options, order: [...options.order].reverse() })
    } else setOptions({ ...options, ...patch })
  }

  function toggle(number) {
    const toggleIn = set => set.has(number) ? [...set].filter(n => n !== number) : [...set, number]
    if (id === 'split' && options.mode === 'cuts') {
      change({ cuts: toggleIn(new Set(options.cuts)) })
    } else if (id === 'split') {
      // Tapping pages in range mode makes one part per tapped page.
      // Preserve existing range boundaries when appending another part.
      const existing = check.plan?.outputs.map(output => output.parts[0].pages) || []
      const next = selected.has(number) ? existing.map(group => group.filter(n => n !== number)) : [...existing, [number]]
      change({ range: next.filter(group => group.length).map(compactRange).join(', ') })
    } else {
      const values = toggleIn(selected)
      if (id !== 'extract') values.sort((a, b) => a - b)
      change({ range: compactRange(values) })
    }
  }

  async function build() {
    if (!check.plan || job.current) return
    const controller = new AbortController()
    job.current = controller
    setBusy('Building your preview…')
    setError('')
    try {
      const files = await runJob(sources, check.plan, controller.signal, (done, total) => {
        setBusy(done === total ? 'Finishing your files…' : 'Building PDF ' + done + ' of ' + total + '…')
      })
      if (!controller.signal.aborted) setResult(files)
    } catch (err) {
      if (!controller.signal.aborted) setError(friendlyError(err, err.message))
    } finally {
      if (job.current === controller) { job.current = null; setBusy('') }
    }
  }

  if (result) return <Result result={result} onEdit={() => setResult(null)}/>

  const numberOfFiles = check.plan?.outputs.length
  return (
    <section className="organiser" aria-label={tool.name}>
      <div className="reader-links">
        <Link className="plain back-link" to="/"><Icon name="back" size={17}/>All tools</Link>
        {first && !busy && <button className="clear-pdf" onClick={reset}>
          <Icon name="undo" size={17}/>Reset options
        </button>}
      </div>
      <div className="tool-heading">
        <span className={'tool-icon ' + tool.color}><Icon name={id} size={27}/></span>
        <div><h1>{tool.name}</h1><p>{intro[id]}</p></div>
      </div>
      <input type="file" className="hidden" ref={picker} multiple={merge}
        accept="application/pdf,.pdf" aria-label="PDF files"
        onChange={event => {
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
        {!first ? (
          <div className="drop glass">
            <div className="drop-body"><div className="prompt">
              <Folder/>
              <div className="prompt-copy">
                <h2>{merge ? 'Drop your PDFs here' : 'Drop your PDF here'}</h2>
                <p>{merge ? 'Choose several files or add them one by one.' : 'Choose a PDF to see its pages.'}</p>
              </div>
              <div className="choices">
                <button className="primary" onClick={() => picker.current.click()}>
                  <Icon name="upload" size={18}/>{merge ? 'Choose PDFs' : 'Choose PDF'}
                </button>
                <button className="plain sample" onClick={useSample}>Try a sample</button>
              </div>
            </div></div>
          </div>
        ) : (
          <div className="organise-layout">
            <div className="board glass">
              <div className="board-header">
                <div className="min-w-0">
                  <h2 dir="auto" title={merge ? undefined : first.name}>{merge ? countLabel(sources.length, 'file') : first.name}</h2>
                  <p>{countLabel(multi)}{merge ? ' in all' : ' · ' + first.size}</p>
                </div>
                <div className="board-actions">
                  <button className="secondary" onClick={() => picker.current.click()}>
                    <Icon name={merge ? 'plus' : 'exchange'} size={17}/>{merge ? 'Add PDFs' : 'Change PDF'}
                  </button>
                  {!merge && <button className="icon-button" onClick={() => removeSource(0)}
                    title="Clear PDF" aria-label="Clear PDF"><Icon name="close" size={18}/></button>}
                </div>
              </div>
              {merge ? <>
                <SortableList label="Merge order" items={sources} kind="file" itemKey={item => item.id}
                  onMove={(from, to) => setSources(moveItem(sources, from, to))}
                  render={(source, i) => <>
                    <button className="file-thumb" aria-label={'Show pages of file ' + (i + 1) + ', ' + source.name}
                      aria-expanded={expanded === source.id}
                      onClick={() => setExpanded(expanded === source.id ? null : source.id)}>
                      <Thumbnail source={source} number={1}/>
                      <span className="tile-label" dir="auto" title={source.name}>{source.name}</span>
                      <span className="tile-caption">{countLabel(source.count)} · {source.size}</span>
                    </button>
                    <button className="discard" aria-label={'Remove file ' + (i + 1)}
                      title="Remove file" onClick={() => removeSource(i)}><Icon name="close" size={16}/></button>
                  </>}/>
                <p className="board-hint">Select a cover to see every page in that file.</p>
                {expandedSource && <div className="expanded-pages">
                  <h3>{expandedSource.name}</h3>
                  <ol className="page-grid">{pageList(expandedSource.count).map(n =>
                    <li key={n} className="tile"><Thumbnail source={expandedSource} number={n}/>
                      <span className="tile-label">Page {n}</span></li>)}</ol>
                </div>}
              </> : id === 'reorder' ?
                <SortableList label="Page order" kind="page" items={options.order} itemKey={n => n}
                  onMove={(from, to) => change({ order: moveItem(options.order, from, to) })}
                  render={number => <>
                    <Thumbnail source={first} number={number}/>
                    <span className="tile-label">Page {number}</span>
                  </>}/> :
                <PageTiles tool={id} source={first} pages={pages} options={options}
                  selected={selected} toggle={toggle} groups={groups}/>
              }
            </div>
            <aside className="options glass" aria-label="PDF options">
              <h2>Options</h2>
              <Options tool={id} pages={pages} options={options} change={change}
                itemCount={merge ? sources.length : first.count}/>
              {merge && <button className="plain add-sample" onClick={useSample}>Add sample PDF</button>}
              <div className="outcome" role="status">{check.reason || <>
                <strong>{countLabel(check.plan.total)}</strong> in {countLabel(numberOfFiles, 'PDF')}
                {id === 'split' && check.plan.total < first.count &&
                  <span> · {countLabel(first.count - check.plan.total)} omitted</span>}
                {id === 'rotate' && <span> · {selected.size} rotated</span>}
                {id === 'remove' && <span> · {selected.size} removed</span>}
              </>}</div>
              {large && <p className="large-hint">Large job. Exporting needs more memory than reading. Close unused tabs or try a smaller batch if needed.</p>}
              <button className="primary" disabled={!check.plan || Boolean(busy)} onClick={build}>
                <Icon name="eye" size={19}/>Preview result
              </button>
              <p className="small-note">Best for ordinary PDFs. Forms, signatures and bookmarks may change or disappear in a new copy.</p>
            </aside>
          </div>
        )}
        {dragging && <div className="drop-mask">{merge ? 'Release to add PDFs' : 'Release to open a PDF'}</div>}
      </div>
    </section>
  )
}
