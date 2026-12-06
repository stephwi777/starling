import Chevron from '../ui/Chevron.jsx'
import './MapPanel.css'



// MAP PANEL

function MapPanel({ panelRef, sheet, open, expanded, onClose, onExpand, closeRef, children }) {
  const state = sheet ? (expanded ? 'open' : 'small') : (open ? 'open' : 'closed')
  const hidden = !sheet && !open

  return (
    <>
      {hidden && <h1 className="visually-hidden">Sky map</h1>}

      <aside ref={panelRef} id="map-panel" className="map-panel" data-state={state} aria-labelledby="map-title" inert={hidden || undefined}>
        <div className="map-panel-head">
          <h1 id="map-title">Sky map</h1>

          {sheet ? (
            <button type="button" className="map-handle" aria-expanded={expanded} aria-controls="map-panel" onClick={onExpand}>
              {expanded ? 'Show less' : 'Show more'}
              <Chevron className="map-handle-chevron" />
            </button>
          ) : (
            <button ref={closeRef} type="button" className="map-close" aria-label="Close the panel" aria-expanded={open} aria-controls="map-panel" onClick={onClose}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
            </button>
          )}
        </div>

        <div className="map-panel-body">{children}</div>
      </aside>
    </>
  )
}

export default MapPanel
