import React from 'react'
import { compactRange } from '../lib/organise'

const words = { rotate: 'Pages to rotate', extract: 'Pages to extract', remove: 'Pages to remove', split: 'Page ranges' }

export default function Options({ tool, options, change, pages, itemCount }) {
  const split = tool === 'split'
  const pick = ['rotate', 'extract', 'remove'].includes(tool)
  const all = compactRange(pages)
  return (
    <div className="option-fields">
      {split && <>
        <label>Split by
          <select value={options.mode} onChange={e => change({ mode: e.target.value })}>
            <option value="pages">One PDF per page</option>
            <option value="ranges">Custom ranges</option>
            <option value="every">Fixed group size</option>
            <option value="cuts" disabled={pages.length < 2}>Split after chosen pages</option>
          </select>
        </label>
        {options.mode === 'every' && <label>Pages per file
          <input inputMode="numeric" value={options.every} onChange={e => change({ every: e.target.value })}/>
        </label>}
        {options.mode === 'cuts' && <p>Pick the last page of each part. The final page always ends the last file.</p>}
        {options.mode === 'pages' && <p>Each page becomes its own PDF. Download a single part or the full ZIP.</p>}
        {options.mode === 'every' && <p>The last file includes any remaining pages.</p>}
      </>}
      {tool === 'rotate' && <fieldset>
        <legend>Turn selected pages</legend>
        <div className="angle-choices">
          {[[90, '90° right'], [180, '180°'], [270, '90° left']].map(([angle, name]) =>
            <button type="button" key={angle} aria-pressed={options.angle === angle}
              onClick={() => change({ angle })}>{name}</button>
          )}
        </div>
      </fieldset>}
      {(pick || (split && options.mode === 'ranges')) && <>
        <label>{words[tool]}
          <input autoComplete="off" spellCheck="false" placeholder="e.g. 1, 3-5" value={options.range}
            onChange={event => change({ range: event.target.value })}/>
        </label>
        <div className="range-controls">
          <button className="plain" onClick={() => change({ range: all })}>Select all</button>
          <button className="plain" onClick={() => change({ range: '' })}>Clear</button>
        </div>
        <p>{split ? 'Each comma starts a new file. For example, 1-3, 5 saves two PDFs and skips page 4.' :
          tool === 'extract' ? 'Choose thumbnails or enter ranges. The output follows your selection order.' :
          tool === 'remove' ? 'Marked pages will be omitted. This tool does not securely redact sensitive data.' :
          'Select pages below or enter ranges. Rotation is added to each original page angle.'}</p>
      </>}
      {['merge', 'reorder'].includes(tool) && <>
        <p>Drag the dotted handles or use the arrows to change the order. Positions run from left to right.</p>
        <button className="secondary reverse-order" disabled={itemCount < 2} onClick={() => change({ reverse: true })}>Reverse order</button>
      </>}
    </div>
  )
}
