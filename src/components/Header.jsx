import {asset} from '../site/root'
import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { modes, defaults } from '../lib/theme'
import { OfflineButton } from '../pro/Workspace'
import Icon from './Icon'

export default function Header({ theme, setTheme, saved }) {
  const [open, show] = useState(null)
  const location = useLocation()
  useEffect(() => { show(null) }, [location.pathname])
  const bar = useRef(null)
  const privacy = useRef(null)
  const appearance = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!bar.current?.contains(event.target)) show(null)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        show(null)
        const trigger = open === 'privacy' ? privacy : appearance
        trigger.current.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const toggle = name => show(open === name ? null : name)
  return (
    <header className="topbar">
      <div className="bar-content mx-auto flex items-center justify-between">
        <Link to="/" onClick={() => window.scrollTo(0, 0)} className="brand inline-flex items-center gap-2" aria-label="PixelForge home">
          <img src={asset('mark.svg')} alt="" width="33" height="33"/>PixelForge
        </Link>
        <nav className="x-links" aria-label="Tools">
          <Link to="/alltools?category=Image+Tools">Image Tools</Link><Link to="/alltools?category=PDF+Tools">PDF Tools</Link>
          <Link to="/workflow">Workflow</Link><Link to="/tools/passport">Passport Photo</Link><Link to="/tools/info">Validate</Link>
          <Link to="/blogs">Blog</Link><Link to="/about">About</Link>
        </nav>
        <div className="relative flex items-center" ref={bar}>
          <Link to="/cyber-cafe" className="x-cafe"><Icon name="cafe" size={16}/><span>Cyber </span>Café<i/></Link>
          <OfflineButton/>
          <button className="privacy" ref={privacy} onClick={() => toggle('privacy')}
            aria-expanded={open === 'privacy'} aria-label="Privacy details">
            <Icon name="shield" size={18}/><span>Files stay on device</span>
          </button>
          <span className="divider"/>
          <button className="mode-button" ref={appearance} onClick={() => toggle('theme')}
            aria-expanded={open === 'theme'} aria-label={'Theme: ' + theme.mode}>
            <Icon name={theme.mode.toLowerCase()} size={18}/>{theme.mode}
            <Icon name="down" size={16}/>
          </button>
          <Link className="primary x-menu" to="/alltools">All Tools</Link><AnimatePresence>
            {open && <motion.section key={open} aria-label={open === 'theme' ? 'Theme options' : 'Privacy'}
              className={'popover ' + open + '-panel'}
              initial={{ opacity: 0, y: reduced ? 0 : -6 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.15 }}>
              <div className="flex items-center justify-between">
                <h2>{open === 'theme' ? 'Appearance' : 'Private by design'}</h2>
                <button className="icon-button" aria-label="Close panel" onClick={() => {
                  show(null)
                  const trigger = open === 'privacy' ? privacy : appearance
                  trigger.current.focus()
                }}>
                  <Icon name="close" size={18}/>
                </button>
              </div>
              {open === 'theme' ? <>
                {modes.map(mode => (
                  <button key={mode} className="theme-choice" aria-pressed={theme.mode === mode}
                    onClick={() => setTheme({ ...theme, mode })}>
                    <Icon name={mode.toLowerCase()} size={18}/>{mode}
                    {theme.mode === mode && <Icon className="ml-auto" name="check" size={17}/>}
                  </button>
                ))}
                {theme.mode === 'Custom' && <div className="color-picks">
                  {['accent', 'background'].map(key => (
                    <label key={key} className="flex items-center justify-between">
                      <span className="capitalize">{key}</span>
                      <input type="color" value={theme[key]} onChange={e => setTheme({ ...theme, [key]: e.target.value })}/>
                    </label>
                  ))}
                </div>}
                <button className="plain reset" onClick={() => setTheme({ ...defaults })}>Reset to system</button>
                {!saved && <p>Theme changes will last for this tab only. Storage is unavailable.</p>}
              </> : <>
                <p>Your files and results stay in this tab. Page tools create new files without adding branding.</p>
                <p>Leaving a tool clears its work. A PDF opened on the home page stays until removed or reloaded. The browser remembers your theme and tool names. Saved workflows are downloaded as files. Offline storage contains app resources.</p>
                <Link to="/privacy" className="plain pf-privacy-link" onClick={()=>show(null)}>Read the privacy guide <Icon name="arrow" size={17}/></Link>
              </>}
            </motion.section>}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
