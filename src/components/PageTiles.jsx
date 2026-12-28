import React, { useEffect, useRef, useState } from 'react'
import { friendlyError, paintPage } from '../lib/pdf'
import Icon from './Icon'

// A short queue keeps long documents from rendering all their pages at once.
const pending = []
let active = 0
function pump() {
  while (active < 3 && pending.length) {
    const next = pending.shift()
    if (next.signal.aborted) continue
    active++
    next.run().finally(() => { active--; pump() })
  }
}

export function Thumbnail({ source, number, angle = 0 }) {
  const holder = useRef(null)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const box = holder.current
    let controller
    function hide() {
      controller?.abort()
      controller = null
      box.replaceChildren()
    }
    function display() {
      if (controller) return
      controller = new AbortController()
      const { signal } = controller
      setMessage('Loading…')
      pending.push({ signal, run: async () => {
        let page
        try {
          page = await source.doc.getPage(number)
          signal.throwIfAborted()
          const canvas = document.createElement('canvas')
          const size = page.getViewport({ scale: 1 })
          // Fit very tall sheets without changing their aspect ratio.
          await paintPage(page, canvas, 320 * Math.min(1, size.width / size.height), signal, 1)
          signal.throwIfAborted()
          canvas.setAttribute('role', 'img')
          canvas.setAttribute('aria-label', 'Thumbnail of page ' + number)
          box.replaceChildren(canvas)
          setMessage('')
        } catch (error) {
          if (!signal.aborted) setMessage(friendlyError(error, 'Could not draw page ' + number + '. Check the source PDF.'))
        } finally { page?.cleanup() }
      } })
      pump()
    }
    if (typeof IntersectionObserver === 'undefined') display()
    else {
      const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) display()
        else hide()
      }, { rootMargin: '260px' })
      observer.observe(box)
      return () => { observer.disconnect(); hide() }
    }
    return hide
  }, [source, number])

  return (
    <span className="thumb">
      <span ref={holder} className="thumb-inner" style={{ transform: 'rotate(' + angle + 'deg)' }}/>
      {message && <span className="thumb-status">{message}</span>}
    </span>
  )
}

// A pointer handle works with touch, mouse and pen. Arrow buttons are the
// keyboard alternative. Holding the handle near a screen edge scrolls the page.
export function SortableList({ label, items, itemKey, onMove, render, kind }) {
  const list = useRef(null)
  const drag = useRef(null)
  const [highlight, setHighlight] = useState(null)
  const [announcement, announce] = useState('')
  useEffect(() => () => cancelAnimationFrame(drag.current?.frame), [])

  function start(event, index) {
    if (event.button !== 0 || items.length < 2 || drag.current) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const current = { from: index, to: index, pointer: event.pointerId, x: event.clientX, y: event.clientY }
    drag.current = current
    setHighlight({ from: index, to: index })
    function locate() {
      if (drag.current !== current || !list.current) return
      const screen = document.documentElement.clientHeight
      if (current.y < 100) window.scrollBy(0, -12)
      if (current.y > screen - 52) window.scrollBy(0, 12)
      const element = document.elementFromPoint(current.x, current.y)?.closest('[data-slot]')
      if (element && element.parentElement === list.current) {
        const to = Number(element.dataset.slot)
        if (current.to !== to) {
          current.to = to
          setHighlight({ from: index, to })
        }
      }
      current.frame = requestAnimationFrame(locate)
    }
    current.frame = requestAnimationFrame(locate)
  }

  function move(from, to) {
    if (to === from) return
    onMove(from, to)
    announce('Moved ' + kind + ' from position ' + (from + 1) + ' to ' + (to + 1) + '.')
  }

  function finish(event, drop) {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    drag.current = null
    cancelAnimationFrame(current.frame)
    setHighlight(null)
    if (drop) {
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-slot]')
      if (target?.parentElement === list.current) move(current.from, Number(target.dataset.slot))
    }
  }

  return <>
    <ol ref={list} className="page-grid" aria-label={label}>
      {items.map((item, i) => (
        <li key={itemKey(item)} data-slot={i} className={'sort-card' +
          (highlight?.from === i ? ' moving' : '') + (highlight?.to === i ? ' destination' : '')}>
          <div className="sort-top">
            <span className="slot-number">{i + 1}</span>
            {items.length > 1 && <span className="handle" title={'Drag to reorder ' + kind + 's'}
              aria-hidden="true" onPointerDown={event => start(event, i)}
              onPointerMove={event => {
                if (drag.current?.pointer === event.pointerId) {
                  drag.current.x = event.clientX
                  drag.current.y = event.clientY
                }
              }}
              onPointerUp={event => finish(event, true)}
              onPointerCancel={event => finish(event, false)}
              onLostPointerCapture={event => finish(event, false)}>
              <Icon name="grip" size={25}/>
            </span>}
          </div>
          {render(item, i)}
          {items.length > 1 && <div className="sort-buttons">
            <button type="button" className="icon-button" aria-label={'Move ' + kind + ' ' + (i + 1) + ' earlier'}
              title="Move earlier" disabled={i === 0} onClick={() => move(i, i - 1)}><Icon name="previous"/></button>
            <button type="button" className="icon-button" aria-label={'Move ' + kind + ' ' + (i + 1) + ' later'}
              title="Move later" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}><Icon name="next"/></button>
          </div>}
        </li>
      ))}
    </ol>
    <div className="sr-only" role="status">{announcement}</div>
  </>
}

export function PageTiles({ source, tool, pages, selected, options, toggle, groups }) {
  const cuts = tool === 'split' && options.mode === 'cuts'
  const canPick = tool !== 'split' || options.mode === 'ranges' || cuts
  const removed = tool === 'remove'
  const turns = { 90: '90° right', 180: '180°', 270: '90° left' }
  return <ol className="page-grid" aria-label="Source pages">
    {pages.map(number => {
      const chosen = cuts ? options.cuts.includes(number) : selected.has(number)
      const angle = tool === 'rotate' && chosen ? options.angle : 0
      const group = groups.get(number)
      const interactive = canPick && !(cuts && number === source.count)
      const caption = cuts ? (number === source.count ? 'Last page' : chosen ? 'Split here' : 'Split after') :
        tool === 'split' ? (group ? 'File ' + group : 'Omitted') :
        removed ? (chosen ? 'Remove' : 'Keep') : tool === 'rotate' ? (turns[angle] || 'Unchanged') :
        chosen ? 'Selected' : 'Select'
      const content = <>
        <Thumbnail source={source} number={number} angle={angle === 270 ? -90 : angle}/>
        <span className="tile-label">Page {number}</span>
        <span className="tile-caption">{caption}</span>
        {interactive && <span className="tile-check">{chosen && <Icon name={removed ? 'close' : 'check'} size={15}/>}</span>}
      </>
      const style = 'tile' + (chosen ? removed ? ' marked-remove' : ' picked' : '')
      return <li key={number}>{interactive ?
        <button type="button" aria-label={(cuts ? 'Split after page ' : 'Page ') + number}
          aria-pressed={chosen} className={style} onClick={() => toggle(number)}>{content}</button> :
        <div className={style}>{content}</div>}
      </li>
    })}
  </ol>
}
