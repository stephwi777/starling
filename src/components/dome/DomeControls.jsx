import ToolTitle from '../tools/ToolTitle.jsx'
import { wideCompass } from '../../sky/words.js'



// SETTINGS

const LETTERS = { north: 'N', northeast: 'NE', east: 'E', southeast: 'SE', south: 'S', southwest: 'SW', west: 'W', northwest: 'NW' }
const HALF_POINT = 22.5



// TURNING

export function nextTurn(az) {
  return ((Math.floor((az + HALF_POINT) / 90) + 1) * 90) % 360
}



// ICONS

const ICONS = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="3" /><path d="M15.5 15.5 L20.5 20.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></>,
  layers: <><path d="M12 4 L21 9 L12 14 L3 9 Z" fill="var(--teal)" /><path d="M5.5 13 L3 14.5 L12 19.5 L21 14.5 L18.5 13" fill="none" stroke="var(--lilac)" strokeWidth="2.4" strokeLinejoin="round" /></>,
  list: <><circle cx="5" cy="7" r="2" fill="var(--beak)" /><circle cx="5" cy="12" r="2" fill="var(--teal)" /><circle cx="5" cy="17" r="2" fill="var(--lilac)" /><path d="M10 7 H20 M10 12 H20 M10 17 H17" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></>,
}

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>
}

function CompassDial({ az }) {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      <circle r="17" fill="var(--raised)" />
      <g transform={`rotate(${-az})`}>
        <path d="M0 -14 L5 0 L-5 0 Z" fill="var(--beak)" />
        <path d="M0 14 L5 0 L-5 0 Z" fill="var(--mist)" />
      </g>
    </svg>
  )
}



// CONTROLS

function DomeControls({ layout, view, time, timeLine, narrow, gear, onFind, onLayers, onList, onTurn, onTime, onGear, children }) {
  const full = layout === 'full'
  const facing = wideCompass(view.az)

  const compass = (
    <button className="dome-pill dome-compass" type="button" aria-label={`Facing ${facing}. Turn to the next direction`} onClick={() => onTurn(nextTurn(view.az))}>
      <CompassDial az={view.az} />
      <span className="dome-compass-word">{narrow ? LETTERS[facing] : `Facing ${LETTERS[facing]}`}</span>
    </button>
  )

  return (
    <>
      {/* TOP */}

      <div className="dome-float dome-top-left">
        <div className="dome-pill dome-title"><ToolTitle>Star dome</ToolTitle></div>
      </div>

      {full && !narrow && (
        <div className="dome-float dome-top-middle">
          <button className="dome-pill dome-search-pill" type="button" onClick={onFind}><Icon name="search" />Find a planet, star or shape</button>
        </div>
      )}

      {full && narrow && (
        <div className="dome-float dome-top-right">
          <button className="dome-round" type="button" aria-label="Find something" onClick={onFind}><Icon name="search" /></button>
        </div>
      )}

      <div className="dome-float dome-under">
        {gear && <button className="dome-pill dome-gear-pill" type="button" onClick={onGear}>{gear.name} · {gear.field.toFixed(1)}°</button>}
        {children}
      </div>



      {/* BOTTOM */}

      {full && (
        <div className="dome-float dome-bottom-left">
          <button className="dome-round" type="button" aria-label="Layers" onClick={onLayers}><Icon name="layers" /></button>
          <button className="dome-round" type="button" aria-label="What’s up list" onClick={onList}><Icon name="list" /></button>
        </div>
      )}

      {!narrow && <div className="dome-float dome-bottom-middle">{compass}</div>}

      <div className="dome-float dome-bottom-right">
        {narrow && compass}
        <button className="dome-pill dome-time" type="button" onClick={onTime}>
          <strong>{time}</strong>
          {timeLine && <small>{timeLine}</small>}
          <span className="visually-hidden">, change the time</span>
        </button>
      </div>
    </>
  )
}

export default DomeControls
