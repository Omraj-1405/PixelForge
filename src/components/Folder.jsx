import React from 'react'

// Decorative, layered folder. It contains no image of the selected PDF.
export default function Folder() {
  return (
    <svg viewBox="0 0 198 150" className="folder" aria-hidden="true">
      <defs>
        <linearGradient id="back" x2=".2" y2="1">
          <stop stopColor="#b3a1ff"/><stop offset="1" stopColor="#6442ec"/>
        </linearGradient>
        <linearGradient id="leaf" x2=".2" y2="1">
          <stop stopColor="white"/><stop offset="1" stopColor="#e9e4ff"/>
        </linearGradient>
        <linearGradient id="lip" x1=".07" x2=".84" y1="0" y2="1">
          <stop stopColor="#c2b6ff"/><stop offset=".38" stopColor="#a38afe"/>
          <stop offset="1" stopColor="#7650f9"/>
        </linearGradient>
        <linearGradient id="edge" x2=".6" y2="1">
          <stop stopColor="white"/><stop offset="1" stopColor="#beadff"/>
        </linearGradient>
        <linearGradient id="tag" x2="1" y2=".7">
          <stop stopColor="#ff7c85"/><stop offset="1" stopColor="#fa4861"/>
        </linearGradient>
        <radialGradient id="shadow">
          <stop stopColor="#5535d3" stopOpacity=".4"/><stop offset="1" stopColor="#7756ff" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="103" cy="133" rx="80" ry="12" fill="url(#shadow)"/>
      <g transform="rotate(-5 100 90)">
        <path fill="url(#back)" stroke="#997fff" d="M38 119V46q0-8 8-8h31l12 11h65q9 0 9 10v60q0 10-10 10H48q-10 0-10-10Z"/>
        <rect x="62" y="29" width="80" height="90" rx="7" fill="#d7d2ff" transform="rotate(-9 82 75)"/>
        <g transform="rotate(13 115 70)">
          <path d="M78 18q0-6 6-6h52l17 17v78q0 5-5 5H84q-6 0-6-6Z" fill="url(#leaf)" stroke="#dad6ff"/>
          <path d="M136 12v12q0 5 5 5h12Z" fill="#d5d0fa"/>
          <path d="M89 55h48m-48 9h37m-37 9h47" stroke="#d9d5f4" strokeWidth="4" strokeLinecap="round"/>
          <rect x="70" y="25" rx="5" width="45" height="23" fill="url(#tag)"/>
          <text x="92.5" y="41.4" fill="white" fontSize="14" fontWeight="800" textAnchor="middle">PDF</text>
        </g>
        <path d="M34 70h133q8 0 6 9l-9 44q-1 8-11 8H47q-8 0-10-9l-10-44q-2-8 7-8Z" fill="url(#lip)" stroke="url(#edge)" strokeWidth="1.7"/>
        <path d="M36 72h130q7 0 5 7l-1 6q-65-18-140 1l-1-7q-2-7 7-7" fill="white" opacity=".12"/>
        <path d="M101 113V87m-11 11 11-11 11 11" stroke="white" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round"/>
      </g>
      <path d="M24 23q1 11 11 12-10 1-11 12-1-11-11-12 10-1 11-12M174 24q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9" fill="#9d85ff"/>
      <path d="M179 93q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9" fill="#bd9bfa"/>
      <circle cx="15" cy="92" r="3" fill="#98b7ff"/>
    </svg>
  )
}
