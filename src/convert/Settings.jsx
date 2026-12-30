import React from 'react'
import Icon from '../components/Icon'
import { compactRange, countLabel } from '../lib/organise'
import { presets } from './helpers'

function Choices({ title, values, selected, onChange }) {
  return <fieldset>
    <legend>{title}</legend>
    <div className="angle-choices">{values.map(value =>
      <button key={value} type="button" aria-pressed={selected === value} onClick={() => onChange(value)}>
        {value}
      </button>
    )}</div>
  </fieldset>
}

export default function Settings({ id, pages, range, setRange, options, update, numbers,
  error, busy, large, build }) {
  const { format, dpi, quality, level, paper, orientation, margin, separator } = options
  const select = id === 'text' || id === 'image'
  const label = { image: 'Images in a ZIP', photo: 'One PDF', compress: 'One PDF', text: 'Plain text' }
  const notes = {
    image: 'Each image includes the visible page on a white background. Higher resolutions need more memory.',
    photo: 'Each picture fits on one page without cropping. Check the PDF preview before sharing.',
    text: 'Text order can vary in columns and tables. Use OCR for scans.',
    compress: options.target ? 'If normal compression cannot reach your target, an image-only PDF will be tried. Selectable text, forms and links may be lost. Check readability.' : 'Selectable text stays text. Compression can invalidate digital signatures. Keep the original.'
  }
  return <aside className="options glass" aria-label="Conversion options">
    <h2>Options</h2>
    <div className="option-fields">
      {id === 'image' && <>
        <Choices title="Image format" values={['JPG', 'PNG']} selected={format} onChange={format => update({ format })}/>
        <label>Resolution
          <select value={dpi} onChange={e => update({ dpi: Number(e.target.value) })}>
            <option value={72}>72 dpi · Screen</option>
            <option value={144}>144 dpi · Standard</option>
            <option value={216}>216 dpi · Detailed</option>
            <option value={300}>300 dpi · Print</option>
          </select>
        </label>
        {format === 'JPG' && <label className="quality">JPG quality <span>{quality}%</span>
          <input type="range" min="1" max="100" value={quality} aria-label="JPG quality"
            aria-valuetext={quality + '%'} onChange={e => update({ quality: Number(e.target.value) })}/>
        </label>}
      </>}
      {id === 'compress' && <>
        <Choices title="Compression level" values={Object.keys(presets)} selected={level}
          onChange={level => update({ level })}/>
        <p>{presets[level].hint} If the result grows, we keep the original.</p>
        <label>Optional maximum KB
          <input type="number" min="1" placeholder="No target" value={options.target||''} onChange={e=>update({target:Number(e.target.value)})}/>
        </label>
        <div className="x-filter">{[100,200,500,1024].map(k=><button key={k} aria-pressed={options.target===k} onClick={()=>update({target:k})}>{k} KB</button>)}</div>
      </>}
      {id === 'photo' && <>
        <Choices title="Page size" values={['A4', 'Letter', 'Original']} selected={paper} onChange={paper => update({ paper })}/>
        {paper === 'Original' ? <p>Matches the size of each image at 96 dpi, with no margins.</p> : <>
          <label>Orientation
            <select value={orientation} onChange={e => update({ orientation: e.target.value })}>
              <option value="Auto">Auto · Match each image</option>
              <option>Portrait</option><option>Landscape</option>
            </select>
          </label>
          <label>Minimum margin
            <select value={margin} onChange={e => update({ margin: Number(e.target.value) })}>
              <option value={0}>None</option><option value={5}>5 mm</option>
              <option value={10}>10 mm</option><option value={20}>20 mm</option>
            </select>
          </label>
        </>}
      </>}
      {id === 'text' && <Choices title="Between pages" values={['Blank line', 'Page break']} selected={separator}
        onChange={separator => update({ separator })}/>}
      {select && <>
        <label>Pages to convert
          <input value={range} onChange={e => setRange(e.target.value)} placeholder="e.g. 1, 3-5"
            aria-invalid={Boolean(error)} aria-describedby="selection-note"/>
        </label>
        <div className="range-controls">
          <button className="plain" onClick={() => setRange(compactRange(pages))}>Select all</button>
          <button className="plain" onClick={() => setRange('')}>Clear</button>
        </div>
        <p>Choose thumbnails or enter page ranges in the order you want.</p>
      </>}
    </div>
    <div className="outcome" role="status" id="selection-note">{error ||
      <><strong>{countLabel(numbers.length)}</strong> · {label[id]}</>}</div>
    {large && <p className="large-hint">Large job. Close unused tabs or try a smaller batch if the browser runs low on memory.</p>}
    <button className="primary" disabled={!!error || !!busy} onClick={build}>
      <Icon name="eye" size={19}/>{id === 'compress' ? 'Compress and compare' : 'Preview result'}
    </button>
    <p className="small-note">{notes[id]}</p>
  </aside>
}
