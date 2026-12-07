import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Chevron from '../ui/Chevron.jsx'
import IconWell from '../ui/IconWell.jsx'
import PressButton from '../ui/PressButton.jsx'
import AuroraAnswer from './AuroraAnswer.jsx'
import CloudAnswer from './CloudAnswer.jsx'
import MapSearch from './MapSearch.jsx'
import StepPill from './StepPill.jsx'
import { placeIcon } from './placeIcons.js'
import { STEPS, homeSkyNote, skyFacts } from '../../map/darkScale.js'
import { swatch } from '../../map/swatch.js'
import { nearObservatories, nearPlaces, noneNear, placeLine, skyPicks } from '../../map/placeWords.js'



// SETTINGS

const STAR_PARTIES = 'https://nightsky.jpl.nasa.gov/events/'
const FIRST = 12
const FIRST_OBSERVATORIES = 5
const STEP = 10
const OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright'



// PLACE ROW

function PlaceRow({ place, home, light, label = null, pill = true, rowRef, onChoose, onHover }) {
  return (
    <li>
      <button type="button" ref={rowRef} className="map-place" data-place={place.id} onClick={event => onChoose(place, event.currentTarget)} onMouseEnter={() => onHover(place)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(place)} onBlur={() => onHover(null)}>
        <IconWell>
          <span className="place-icon" dangerouslySetInnerHTML={{ __html: placeIcon(place.kind) }} />
        </IconWell>
        <span>
          {label && <em>{label}</em>}
          <strong>{place.name}</strong>
          <small>{placeLine(place, home)}</small>
          {pill && <StepPill step={place.step} light={light} />}
        </span>
      </button>
    </li>
  )
}



// PLACE LIST

export function PlaceList({ title, places, home, light, pill = true, first, shown, empty = null, onShown, onChoose, onHover }) {
  const rows = useRef([])
  const moreButton = useRef(null)
  const focusAt = useRef(null)
  const count = Math.min(shown, places.length)
  const left = places.length - count

  useEffect(() => {
    if (focusAt.current === null) return

    if (focusAt.current === 'more') moreButton.current?.focus()
    else rows.current[focusAt.current]?.focus()
    focusAt.current = null
  }, [count])

  function more() {
    focusAt.current = count
    onShown(count + STEP)
  }

  function fewer() {
    focusAt.current = 'more'
    onShown(first)
  }

  return (
    <section className="map-places">
      <h2>{title}</h2>

      {places.length ? (
        <ul>
          {places.slice(0, count).map((place, i) => (
            <PlaceRow key={place.id} place={place} home={home} light={light} pill={pill} rowRef={element => { rows.current[i] = element }} onChoose={onChoose} onHover={onHover} />
          ))}
        </ul>
      ) : (
        <p className="map-none">{empty}</p>
      )}

      {(left > 0 || count > first) && (
        <div className="map-more">
          {left > 0 && <button type="button" ref={moreButton} onClick={more}>Show {Math.min(STEP, left)} more <span>· {left.toLocaleString('en-US')} left</span></button>}
          {count > first && <button type="button" className="quiet" onClick={fewer}>Show fewer</button>}
        </div>
      )}
    </section>
  )
}



// HOME SKY

function HomeSky({ placeName, step, light, aurora, clouds }) {
  const facts = skyFacts(step)
  const [startedWith] = useState(Boolean(aurora))

  return (
    <section className="map-answer-box" aria-labelledby="home-sky-title">
      <h2 id="home-sky-title">Your sky in {placeName}</h2>
      {facts && <p className="map-answer">{homeSkyNote(step)}</p>}
      {facts && (
        <p className="map-step">
          <i style={{ background: swatch(step, light) }} />
          {`${facts.word} · ${step} of 9`}
        </p>
      )}

      {aurora && <AuroraAnswer line={aurora} arriving={!startedWith} />}

      {clouds !== undefined && <CloudAnswer answer={clouds} />}

      <details className="map-how">
        <summary>What 1–9 means</summary>
        <p>1 is the darkest sky on Earth, 9 a city center. The dot beside each place shows its color on the map.</p>
        <ol className="map-steps">
          {STEPS.map(({ step: each, word }) => (
            <li key={each}>
              <i style={{ background: swatch(each, light) }} />
              {each}
              <span className="visually-hidden">{` ${word}`}</span>
            </li>
          ))}
        </ol>
        <p className="map-scale-ends" aria-hidden="true">
          <span>Darkest</span>
          <span>Very bright</span>
        </p>
      </details>
    </section>
  )
}



// LIST VIEW

function ListView({ isSample, placeName, home = null, homeStep = null, places = [], light, answerReady = true, aurora = null, clouds, searchPlaces = places, onSearchStart, onSetPlace, onTown, onPlace, onChoose, onHover = () => {} }) {
  const [shown, setShown] = useState(FIRST)
  const [shownDomes, setShownDomes] = useState(FIRST_OBSERVATORIES)
  const picks = isSample || !answerReady ? [] : skyPicks({ home, homeStep, places })
  const near = !isSample && home ? nearPlaces(home, places) : []
  const domes = !isSample && home ? nearObservatories(home, places) : []
  const fromOsm = [...near, ...domes].some(place => place.source === 'osm')
  const hoverNow = useRef(onHover)

  useEffect(() => {
    hoverNow.current = onHover
  })

  useEffect(() => () => hoverNow.current(null), [])

  return (
    <>
      <MapSearch places={searchPlaces} home={home} onTown={onTown} onPlace={onPlace} onStart={onSearchStart} />

      {!isSample && home && <HomeSky placeName={placeName} step={homeStep} light={light} aurora={aurora} clouds={clouds} />}

      {picks.length > 0 && (
        <div className="map-places">
          <ul>
            {picks.map(({ label, place }) => (
              <PlaceRow key={place.id} place={place} home={home} light={light} label={label} onChoose={onChoose} onHover={onHover} />
            ))}
          </ul>
        </div>
      )}

      {isSample && (
        <div className="map-no-place">
          <p>Set your location to see places near you</p>
          <PressButton onClick={onSetPlace}>Set your location</PressButton>
        </div>
      )}

      {!isSample && home && (
        <PlaceList title="Stargazing places near you" places={near} home={home} light={light} first={FIRST} shown={shown} empty={noneNear(home)} onShown={setShown} onChoose={onChoose} onHover={onHover} />
      )}

      {domes.length > 0 && (
        <PlaceList title="Observatories and planetariums" places={domes} home={home} light={light} pill={false} first={FIRST_OBSERVATORIES} shown={shownDomes} onShown={setShownDomes} onChoose={onChoose} onHover={onHover} />
      )}

      <footer className="map-foot">
        <a className="map-link" href={STAR_PARTIES} target="_blank" rel="noreferrer">
          Find star parties near you
          <Chevron />
        </a>

        {fromOsm && (
          <p className="map-credit">Parks and observatories © <a className="map-suggest" href={OSM_COPYRIGHT} target="_blank" rel="noreferrer">OpenStreetMap contributors</a></p>
        )}

        <Link className="map-suggest" to="/contact?topic=suggestion">Suggest a place we missed</Link>
        <p className="map-credit"><Link className="map-suggest" to="/about">About Starling</Link> · <Link className="map-suggest" to="/credits">Where our sky data comes from</Link></p>
      </footer>
    </>
  )
}

export default ListView
