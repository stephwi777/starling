import { useState } from 'react'
import { Link } from 'react-router'
import Chevron from '../ui/Chevron.jsx'
import IconWell from '../ui/IconWell.jsx'
import PressButton from '../ui/PressButton.jsx'
import MapSearch from './MapSearch.jsx'
import StepPill from './StepPill.jsx'
import { placeIcon } from './placeIcons.js'
import { homeSkyLine } from '../../map/darkScale.js'
import { answerLines, nearPlaces, placeLine } from '../../map/placeWords.js'



// SETTINGS

const STAR_PARTIES = 'https://nightsky.jpl.nasa.gov/events/'
const FIRST = 12



// PLACE ROW

function PlaceRow({ place, home, light, chosen, onChoose }) {
  return (
    <li>
      <button type="button" className="map-place" data-place={place.id} aria-current={chosen || undefined} onClick={event => onChoose(place, event.currentTarget)}>
        <IconWell>
          <span className="place-icon" dangerouslySetInnerHTML={{ __html: placeIcon(place.kind) }} />
        </IconWell>
        <span>
          <strong>{place.name}</strong>
          <small>{placeLine(place, home)}</small>
        </span>
        <StepPill step={place.step} light={light} />
      </button>
    </li>
  )
}



// LIST VIEW

function ListView({ isSample, placeName, home = null, homeStep = null, places = [], light, chosenId = null, onSetPlace, onTown, onPlace, onChoose }) {
  const [all, setAll] = useState(false)
  const answer = isSample ? null : answerLines({ home, homeStep, places })
  const homeLine = !isSample && homeStep ? homeSkyLine(placeName, homeStep) : null
  const near = !isSample && home ? nearPlaces(home, places) : []
  const shown = all ? near : near.slice(0, FIRST)

  return (
    <>
      <MapSearch places={places} onTown={onTown} onPlace={onPlace} />

      {answer ? (
        <div className="map-answer-box">
          <p className="map-answer">{answer.first}</p>
          {answer.second && <p className="map-answer-more">{answer.second}</p>}
        </div>
      ) : (
        homeLine && <p className="map-home-sky">{homeLine}</p>
      )}

      {isSample && (
        <div className="map-no-place">
          <p>Set your location to see places near you</p>
          <PressButton onClick={onSetPlace}>Set your location</PressButton>
        </div>
      )}

      {!isSample && home && (
        <section className="map-places">
          <h2>Stargazing places near you</h2>

          {near.length ? (
            <ul>
              {shown.map(place => (
                <PlaceRow key={place.id} place={place} home={home} light={light} chosen={place.id === chosenId} onChoose={onChoose} />
              ))}
            </ul>
          ) : (
            <p className="map-none">No certified dark sky places within 300 miles yet.</p>
          )}

          {near.length > FIRST && (
            <button type="button" className="map-more" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Show fewer' : `Show ${near.length - FIRST} more`}
              <Chevron className="map-more-chevron" />
            </button>
          )}
        </section>
      )}

      <a className="map-link" href={STAR_PARTIES} target="_blank" rel="noreferrer">
        Find star parties near you
        <Chevron />
      </a>

      <Link className="map-suggest" to="/contact?topic=suggestion">Suggest a place we missed</Link>
    </>
  )
}

export default ListView
