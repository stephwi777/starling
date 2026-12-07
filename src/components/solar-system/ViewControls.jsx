// GLYPHS

const GLYPHS = {
  turn: 'M12 17c-4.4 0-8-2.2-8-5s3.6-5 8-5 8 2.2 8 5c0 1.5-1 2.8-2.6 3.7M17.6 12.3v4h-4',
  edge: 'M3.5 12a8.5 3 0 1 0 17 0 8.5 3 0 1 0-17 0',
  above: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0',
  zoomIn: 'M12 6v12M6 12h12',
  zoomOut: 'M6 12h12',
  reset: 'M5 12a7 7 0 1 0 2-5M5 4v4h4',
}

export function Glyph({ d, flip }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" style={flip ? { scale: '-1 1' } : undefined}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}



// VIEW CONTROLS

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value))
}

const BUTTONS = [
  { name: 'Turn left', glyph: GLYPHS.turn, flip: true, change: v => ({ ...v, turn: v.turn - 20 }) },
  { name: 'Turn right', glyph: GLYPHS.turn, change: v => ({ ...v, turn: v.turn + 20 }) },
  { name: 'Tilt toward side view', glyph: GLYPHS.edge, change: v => ({ ...v, tilt: clamp(v.tilt + 15, 0, 88) }) },
  { name: 'Tilt toward top view', glyph: GLYPHS.above, change: v => ({ ...v, tilt: clamp(v.tilt - 15, 0, 88) }) },
  { name: 'Zoom in', glyph: GLYPHS.zoomIn, change: v => ({ ...v, zoom: clamp(v.zoom * 1.4, 0.6, 60) }) },
  { name: 'Zoom out', glyph: GLYPHS.zoomOut, change: v => ({ ...v, zoom: clamp(v.zoom / 1.4, 0.6, 60) }) },
]

function ViewControls({ onView, onReset, real, onReal }) {
  return (
    <div className="view-controls">
      <div className="view-extra">
        <button type="button" className="soft-button text" onClick={onReset}>
          <Glyph d={GLYPHS.reset} /> Reset view
        </button>

        <button type="button" role="switch" aria-checked={real} className="solar-switch" onClick={() => onReal(!real)}>
          <span className="track" aria-hidden="true"><span className="thumb" /></span>
          Real distances
        </button>
      </div>

      <div className="icon-buttons">
        {BUTTONS.map(button => (
          <button key={button.name} type="button" className="soft-button icon" aria-label={button.name} title={button.name} onClick={() => onView(button.change)}>
            <Glyph d={button.glyph} flip={button.flip} />
          </button>
        ))}
      </div>
    </div>
  )
}

export default ViewControls
