import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Workspace, useTools, Guide, Panels } from './pro/Workspace'
import { links, updateHead } from './site/pages'
import { Footer, LoadError } from './site/Frame'
import Header from './components/Header'
import Home from './pages/Home'
import { tools, toolPath } from './data/tools'
import { readTheme, saveTheme, themeValues } from './lib/theme'

// Load a tool only when someone visits it. The offline pack includes every route.
const Batch = lazy(()=>import('./pro/Batch.jsx'))
const SitePage = lazy(()=>import('./site/SitePage'))
const Preview = lazy(()=>import('./pages/Preview'))
const Organise = lazy(()=>import('./pages/Organise'))
const Convert = lazy(()=>import('./convert/Convert'))
const Editor = lazy(()=>import('./edit/Editor'))
const Special = lazy(()=>import('./special/Special'))
const Translate = lazy(()=>import('./translate/Translate'))
const Security = lazy(()=>import('./security/Security'))

const More = lazy(()=>import('./suite/More'))
import Directory from './suite/Directory'
const Extras = lazy(()=>import('./suite/Extras'))
const Cafe = lazy(()=>import('./suite/Cafe'))
import {additions, screens} from './suite/catalog'

export default function App() {
  const [documentInfo, setDocument] = useState(null)
  const [lockedFile,setLockedFile] = useState(null)
  const [query, setQuery] = useState('')
  const [category, select] = useState('All tools')
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(100)
  const location = useLocation()
  const navigate = useNavigate()
  const main = useRef(null)
  const lastPage = useRef(location.pathname)
  const reduced = useReducedMotion()
  const workspace=useTools({page,setPage,count:documentInfo?.count||1,setZoom})
  const {incoming}=workspace
  const input=incoming?.info || documentInfo
  const firstPage=incoming ? 1 : page
  const [theme, setTheme] = useState(readTheme)
  const [saved, setSaved] = useState(true)
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const { appearance, style } = themeValues(theme, systemDark)

  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(scheme.matches)
    scheme.addEventListener('change', update)
    return () => scheme.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.style.colorScheme = appearance
    setSaved(saveTheme(theme))
  }, [appearance, theme])

  // Prevent an accidental drop outside the target from opening a PDF over the app.
  useEffect(() => {
    const prevent = event => { if (event.dataTransfer?.types.includes('Files')) event.preventDefault() }
    window.addEventListener('dragover', prevent)
    window.addEventListener('drop', prevent)
    return () => {
      window.removeEventListener('dragover', prevent)
      window.removeEventListener('drop', prevent)
    }
  }, [])

  // Switch routes without putting file contents or names into the address.
  useLayoutEffect(() => {
    updateHead(location.pathname)
    if (lastPage.current !== location.pathname) {
      window.scrollTo(0, 0)
      main.current.focus({ preventScroll: true })
    }
    lastPage.current = location.pathname
  }, [location.pathname])

  useEffect(() => () => {
    documentInfo?.close().catch(() => {})
  }, [documentInfo])

  // Keep a locked file only in memory during the handoff from Home.
  useEffect(() => {
    if (location.pathname !== '/security/unlock') setLockedFile(null)
  }, [location.pathname])

  function requestUnlock(file) {
    setLockedFile(file)
    navigate('/security/unlock')
  }

  function replaceDocument(info) {
    setDocument(info)
    setPage(1)
    setZoom(100)
    if (info) navigate('/preview')
    else navigate('/', { replace: true })
  }

  return (
    <div id="home" data-appearance={appearance} data-custom={theme.mode === 'Custom'} style={style}>
      <div className="sky" aria-hidden="true"><div className="aurora"/></div>
      <a className="skip" href="#main" onClick={event => {
        event.preventDefault()
        main.current.focus()
        main.current.scrollIntoView({ block: 'start' })
      }}>Skip to workspace</a>
      <Workspace.Provider value={workspace}>
      <Header theme={theme} setTheme={setTheme} saved={saved}/>
      <main className={'page mx-auto' + (['/','/alltools','/cyber-cafe','/hi/tools'].includes(location.pathname)?' directory-page':'') + (location.pathname.startsWith('/edit/') ? ' wide-editor' : '')} tabIndex="-1" ref={main} id="main">
        <motion.div key={location.pathname}
          initial={reduced ? false : { opacity: 0.4, y: 9, filter: 'blur(5px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: reduced ? 0 : 0.24, ease: 'easeOut' }}>
          <LoadError>
          <Suspense fallback={<div role="status" className="launch-wait">Opening PixelForge…</div>}>
          <Routes>
            {links.map(item=><Route key={item.path} path={item.path} element={<SitePage page={item}/>}/>)}
            <Route path="/" element={
              <Home preview={documentInfo} replaceDocument={replaceDocument}
                filters={{ query, setQuery, category, select }} requestUnlock={requestUnlock}/>
            }/>
            <Route path="/alltools" element={<Directory/>}/>
            <Route path="/hi/tools" element={<Directory hindi/>}/>
            <Route path="/cyber-cafe" element={<Cafe/>}/>
            {screens.slice(2).filter(s=>s.path!=='/hi/tools').map(s=><Route key={s.path} path={s.path} element={<Extras screen={s}/>}/>)}
            {additions.map(t=><Route key={t.path} path={t.path} element={<More key={t.icon} tool={t} requestUnlock={requestUnlock}/>}/>)}
            <Route path="/preview" element={documentInfo ?
              <Preview info={documentInfo} page={page} setPage={setPage}
                zoom={zoom} setZoom={setZoom} remove={() => replaceDocument(null)}/>
              : <Navigate to="/" replace/>}/>
            <Route path="/batch" element={<Batch/>}/>
            {tools.filter(toolPath).map(tool =>
              <Route key={tool.icon} path={toolPath(tool)}
                element={tool.phase === 2 ? <Organise tool={tool} initial={input}/> :
                  tool.phase === 3 ? <Convert tool={tool} initial={input} initialImages={incoming?.images}/> :
                  tool.phase === 4 ? <Editor tool={tool} initial={input} initialPage={firstPage}/> :
                  tool.phase === 6 ? <Special tool={tool} initial={input} initialPage={firstPage} requestUnlock={requestUnlock}/> :
                  tool.phase === 7 ? <Translate tool={tool} initial={input} initialPage={firstPage} requestUnlock={requestUnlock}/> :
                  <Security tool={tool} initial={input} initialPage={firstPage} lockedFile={incoming?.locked || lockedFile} requestUnlock={requestUnlock}/>}/>
            )}
            <Route path="*" element={<Navigate to="/" replace/>}/>
          </Routes>
          <Guide/>
          </Suspense>
          </LoadError>
        </motion.div>
      </main>
      <Footer/>
      <Panels/>
      </Workspace.Provider>
    </div>
  )
}
