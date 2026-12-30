import React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import {siteRoot} from './site/root'
import {legacyRoute,pageFor} from './site/pages'
// The PDF tools share form and preview styles, even on a direct visit.
import './convert/convert.css'
import './edit/editor.css'
import './special/special.css'
import './translate/translation.css'
import './security/security.css'
import './index.css'
import './reader.css'
import './organise.css'
import './pro/pro.css'
import './site/frame.css'
import './suite/suite.css'

// Old saved links continue to open the right tool. Do not pass names or files in the URL.
const base=siteRoot.pathname.replace(/\/$/,'')
const current=location.pathname.slice(base.length)
const path=legacyRoute(location.hash) || pageFor(current)?.path
if(path && (path!==current || legacyRoute(location.hash))) {
  history.replaceState(null,'',base+path)
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter basename={base || '/'}>
        <App/>
      </BrowserRouter>
    </MotionConfig>
  </React.StrictMode>
)
