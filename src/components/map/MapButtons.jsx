// MAP BUTTONS

function MapButtons({ home, onZoomIn, onZoomOut, onHome }) {
  return (
    <div className="map-buttons">
      {home && (
        <button type="button" className="map-home" aria-label="Back to my location" title="Back to my location" onClick={onHome}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
            <path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      )}

      <div className="map-zoom">
        <button type="button" aria-label="Zoom in" onClick={onZoomIn}>+</button>
        <button type="button" aria-label="Zoom out" onClick={onZoomOut}>−</button>
      </div>
    </div>
  )
}

export default MapButtons
