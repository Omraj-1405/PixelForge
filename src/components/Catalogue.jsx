import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { categories, findTools, tools, toolPath } from '../data/tools'
import { Favourite, QuickTools } from '../pro/Workspace'
import Icon from './Icon'

export default function Catalogue({ query, setQuery, category, select }) {
  const search = useRef(null)
  const reduced = useReducedMotion()
  const results = findTools(query, category)
  const filtered = query.trim() || category !== 'All tools'

  useEffect(() => {
    function shortcut(event) {
      if (document.querySelector('dialog[open]') || event.key !== '/' || event.altKey || event.metaKey || event.ctrlKey ||
        event.target.matches('input, textarea, select, [contenteditable]')) return
      event.preventDefault()
      search.current?.focus()
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  }, [])

  function clearSearch() {
    setQuery('')
    search.current.focus()
  }

  return (
    <section aria-labelledby="tools" className="catalogue">
      <h2 id="tools" className="sr-only">PDF tools</h2>
      <QuickTools/>
      <div className="toolbar flex justify-between gap-4">
        <div className="filters" role="group" aria-label="Tool categories">
          {['All tools', ...categories].map(name =>
            <button key={name} aria-pressed={category === name} onClick={() => select(name)}>
              {name === 'All tools' && <Icon name="grid" size={16}/>}
              {name}
            </button>
          )}
        </div>
        <div role="search" className="search">
          <Icon name="search" size={19}/>
          <input type="search" ref={search} value={query} placeholder="Search tools..."
            aria-label="Search tools" onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === 'Escape') clearSearch() }}/>
          {query ? <button className="icon-button" aria-label="Clear search" onClick={clearSearch}>
            <Icon name="close" size={17}/></button> : <kbd>/</kbd>}
        </div>
      </div>
      <div className="sr-only" role="status">{results.length} of {tools.length} tools</div>
      {!results.length && <div className="empty glass">
        <Icon name="search" size={30}/>
        <h3>No matching tools</h3>
        <p>Try another word or search all categories.</p>
        <button className="secondary" onClick={() => { select('All tools'); clearSearch() }}>Clear filters</button>
      </div>}
      {categories.map(group => {
        const items = results.filter(tool => tool.category === group)
        if (!items.length) return null
        return (
          <motion.section className="tool-group" key={group} aria-label={group + ' tools'}
            initial={reduced || filtered ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px 50px 0px' }}
            transition={{ duration: reduced ? 0 : 0.32 }}>
            <div className="group-title flex items-center gap-2.5">
              <h3>{group}</h3>
              <span className="count">{items.length}</span>
              <span className="hairline grow" />
              <span className="planned">{items.some(toolPath) ?
                items.filter(toolPath).length + ' available' : 'Planned'}</span>
            </div>
            <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(tool => (
                <li key={tool.name} className={toolPath(tool) ? 'live-card' : 'tool glass'}>
                  {toolPath(tool) ? (
                    <><Link className="tool glass" to={toolPath(tool)} aria-label={tool.name}>
                      <div className={'tool-icon ' + tool.color}><Icon name={tool.icon} size={25}/></div>
                      <div className="grow"><h4>{tool.name}</h4><p>{tool.line}</p></div>
                    </Link><Favourite tool={tool}/></>
                  ) : <>
                  <div className={'tool-icon ' + tool.color}><Icon name={tool.icon} size={25}/></div>
                  <div className="grow">
                    <div className="title-row">
                      <h4>{tool.name}</h4>
                      <span className="phase">Phase {tool.phase}</span>
                    </div>
                    <p>{tool.line}</p>
                  </div>
                  </>}
                </li>
              ))}
            </ul>
          </motion.section>
        )
      })}
    </section>
  )
}
