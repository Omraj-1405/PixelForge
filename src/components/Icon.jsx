import React from 'react'

// Small line icons share one stroke style. Buttons supply the accessible name.
const lines = {
  grip: 'M9 5h.2m5.8 0h.2M9 12h.2m5.8 0h.2M9 19h.2m5.8 0h.2',
  up: 'M12 20V4m-6 6 6-6 6 6',
  lower: 'M12 4v16m-6-6 6 6 6-6',
  undo: 'M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7',
  forward: 'm6 4 8 8-8 8m9-16 7 8-7 8',
  eye: 'M2 12Q12-3 22 12 12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  previous: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  back: 'm10 5-7 7 7 7M3 12h18',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  minus: 'M5 12h14',
  plus: 'M5 12h14m-7-7v14',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  exchange: 'M3 7h17l-4-4m5 14H4l4 4',
  reorder: 'M4 9V3h6v6ZM14 15h6v6h-6Zm1-10h4v6m-3-3 3 3 3-3M9 19H5v-6m-3 3 3-3 3 3',
  page: 'M6 2h12v20H6zM9 7h6m-6 4h6m-6 4h4',
  redact: 'M6 4h12M6 20h9M3 9h18v6H3zM6 12h12',
  metadata: 'M14 2H5v20h14V8ZM14 2v6h5M12 17v-4m0-3h.01',
  numbers: 'M10 3 6 21M18 3l-4 18M4 9h17M3 15h17',
  margin: 'M4 3h16v18H4zM4 8h16M4 16h16',
  photo: 'M3 7V4h13v3m-9 1h14v13H7zm0 10 4-4 3 3 3-4 4 4M11 11h.1M3 8v9',
  system: 'M4 4h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 18v3m-4 0h8',
  light: 'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M4 20l1.6-1.6M18.4 5.6 20 4M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
  dark: 'M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z',
  custom: 'M12 3a9 9 0 1 0 0 18c2 0 2.6-1.5 1.7-3.1-.8-1.7.2-2.9 1.8-2.9h2a4.6 4.6 0 0 0 4-5C21 6 16.8 3 12 3Zm-5 9h.1M9 8h.1M13 7h.1M17 10h.1',
  down: 'm7 10 5 5 5-5',
  check: 'm4.5 12 5 5 10-11',
  shield: 'm12 2 8 3v6c0 5-3.8 9.2-8 11-4.2-1.8-8-6-8-11V5l8-3Zm-3.5 9.6 2.4 2.4 4.8-5',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  close: 'm6 6 12 12M18 6 6 18',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  alert: 'M12 8v5m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  file: 'M14 2H6q-2 0-2 2v16q0 2 2 2h12q2 0 2-2V8ZM14 2v6h6M8 13h8m-8 4h5',
  merge: 'M3 3h9v5m-9-5v13h5m0-8h9v5M8 8v13h7m3-5v6m-3-3h6',
  split: 'M3 7V4h6v16H3v-3M21 7V4h-6v16h6v-3M2 12h7m-7 0 2.5-2.5M2 12l2.5 2.5M22 12h-7m7 0-2.5-2.5M22 12l-2.5 2.5',
  rotate: 'M4 10a8.6 8.6 0 1 1 .2 5M4 4v6h5m.5 0V8h5v8h-5v-6',
  extract: 'M11 4H5q-2 0-2 2v13q0 2 2 2h11q2 0 2-2v-6M10 14 21 3m-7 0h7v7',
  remove: 'M3.5 6h17M9 6V3h6v3M6 6l1 13q.1 2 2 2h6q1.9 0 2-2l1-13m-8 4 .3 7m3.7-7-.3 7',
  crop: 'M6 2v14q0 2 2 2h14M2 6h14q2 0 2 2v14',
  edit: 'm13 6 5 5M4 20l1-6L16 3q1.5-1.5 3 0l2 2q1 1 0 2L10 18.5ZM13 21h8',
  pen: 'm14 3 7 7-8 8-7-7Zm-7 9-4 5 4 4 5-4m-9 4h12',
  stamp: 'M3 21h18m-16-8h4c3-2-1-4-1-7a4 4 0 1 1 8 0c0 3-4 5-1 7h4l2 4H3Z',
  water: 'M12 2c-1 3-7 8-7 13a7 7 0 1 0 14 0c0-5-6-10-7-13ZM9 15q0 2 2 3',
  erase: 'm7 20-4-4q-1-1 0-2L14 3q1-1 2 0l5 5q1 1 0 2L11 20ZM8 9l7 7m-6 4h12',
  compress: 'M3 8h5V3M3 3l5 5m13 0h-5V3m5 0-5 5M3 16h5v5m-5 0 5-5m13 0h-5v5m5 0-5-5',
  image: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 18l5-5 3 3 5-6 5 6M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  text: 'M4 7V4h16v3M12 4v16m-4 0h8',
  ocr: 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 8h8m-4 0v8m-2 0h4',
  scan: 'M4 4h16v5H4ZM2 13h20m-18 4v3h16v-3',
  translate: 'M2 6h12M8 3v3M4 10q2 4 7 6m1-10Q11 14 3 18M12 21l5-12 5 12m-8-4h6',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  unlock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM8 10V7a4 4 0 0 1 8 0m-4 7v3'
}

export default function Icon({ name, size = 20, className }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    className={className} aria-hidden="true"><path d={lines[name]} /></svg>
}
