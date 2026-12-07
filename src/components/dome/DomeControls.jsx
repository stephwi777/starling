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
  phone: <><rect x="7" y="3" width="10" height="18" rx="3" fill="var(--teal)" /><circle cx="12" cy="10" r="2.4" fill="var(--ink)" /></>,
  check: <><circle cx="12" cy="12" r="10" fill="var(--teal)" /><path d="M7 12.5 L10.5 16 L17 8.5" fill="none" stroke="var(--ink)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></>,
  sun: <><circle cx="12" cy="12" r="4.6" fill="var(--beak)" /><path d="M12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M5.3 18.7L7 17M17 7L18.7 5.3" stroke="var(--beak)" strokeWidth="2.2" strokeLinecap="round" /></>,
  shaky: <><circle cx="12" cy="12" r="10" fill="var(--bronze)" /><path d="M5.5 13 Q8 8 10 12 T14.5 12 T18.5 11" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" /></>,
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

function DomeControls({ layout, view, time, timeLine, narrow, canFollow, following, badge, daytime, onFind, onLayers, onList, onTurn, onTime, onFollow, onBadge, children }) {
  const full = layout === 'full'
  const follow = layout === 'following'
  const facing = wideCompass(view.az)

  const compass = (
    <button className="dome-pill dome-compass" type="button" aria-label={`Facing ${facing}. Turn to the next direction`} onClick={() => onTurn(nextTurn(view.az))}>
      <CompassDial az={view.az} />
      <span className="dome-compass-word">{narrow ? LETTERS[facing] : `Facing ${LETTERS[facing]}`}</span>
    </button>
  )

  const showsFollow = canFollow && (full || follow)

  const followPill = canFollow && (
    <button className="dome-pill dome-follow" type="button" aria-pressed={following} onClick={onFollow}>
      <Icon name="phone" />{following ? 'Following' : 'Follow'}<span className="visually-hidden"> my phone</span>
    </button>
  )

  return (
    <>
      {/* TOP */}

      <div className="dome-float dome-top-left">
        <div className={showsFollow ? 'dome-pill dome-title dome-title-short' : 'dome-pill dome-title'}><ToolTitle>Star dome</ToolTitle></div>
        {daytime && <p className="dome-pill dome-day"><Icon name="sun" /><span className="dome-day-word">Daytime</span><span className="visually-hidden">. Here’s where everything is behind the sunlight.</span></p>}
      </div>

      {full && !narrow && (
        <div className="dome-float dome-top-middle">
          <button className="dome-pill dome-search-pill" type="button" onClick={onFind}><Icon name="search" />Find a planet, star or shape</button>
        </div>
      )}

      {full && !narrow && canFollow && (
        <div className="dome-float dome-top-right">{followPill}</div>
      )}

      {full && narrow && (
        <div className="dome-float dome-top-right">
          {followPill}
          <button className="dome-round" type="button" aria-label="Find something" onClick={onFind}><Icon name="search" /></button>
        </div>
      )}

      {follow && (
        <div className="dome-float dome-top-right">
          {followPill}
          <button className="dome-round" type="button" aria-label="In view now list" onClick={onList}><Icon name="list" /></button>
        </div>
      )}

      <div className="dome-float dome-under">
        {children}
      </div>



      {/* BOTTOM */}

      {full && (
        <div className="dome-float dome-bottom-left">
          <button className="dome-round" type="button" aria-label="Layers" onClick={onLayers}><Icon name="layers" /></button>
          <button className="dome-round" type="button" aria-label="What’s up list" onClick={onList}><Icon name="list" /></button>
        </div>
      )}

      {follow && (
        <>
          <div className="dome-float dome-bottom-left">
            <button className="dome-pill" type="button" onClick={onFind}><Icon name="search" />Find</button>
          </div>

          <div className="dome-float dome-bottom-right">
            <button className={`dome-pill dome-badge${badge?.shaky ? ' dome-shaky' : ''}`} type="button" aria-label={badge?.shaky ? 'Compass shaky. Tap for help' : 'Compass is steady. Tap for help'} onClick={onBadge}>
              <Icon name={badge?.shaky ? 'shaky' : 'check'} />{badge?.shaky ? 'Compass shaky' : 'Compass'}
            </button>
          </div>
        </>
      )}

      {full && !narrow && <div className="dome-float dome-bottom-middle">{compass}</div>}

      {full && (
        <div className="dome-float dome-bottom-right">
          {narrow && compass}
          <button className="dome-pill dome-time" type="button" onClick={onTime}>
            <strong>{time}</strong>
            {timeLine && <small>{timeLine}</small>}
            <span className="visually-hidden">, change the time</span>
          </button>
        </div>
      )}
    </>
  )
}

export default DomeControls
