import React from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './index.css'
import './reader.css'
import './organise.css'
import './pro/pro.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <App/>
      </HashRouter>
    </MotionConfig>
  </React.StrictMode>
)
