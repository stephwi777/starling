import Chevron from '../ui/Chevron.jsx'
import { advancedLine, skyFacts } from '../../map/darkScale.js'
import { checkLine, directionsUrl, placeLine, websiteLink } from '../../map/placeWords.js'
import { coordinates } from '../../map/spotWords.js'



// PLACE VIEW

function PlaceView({ place, home, clouds, tonight, nights = null, advanced, onBack, backRef }) {
  const facts = skyFacts(place.step)
  const check = checkLine(place)
  const site = websiteLink(place)

  return (
    <section className="map-spot" aria-labelledby="place-title">
      <div className="map-spot-title">
        <button ref={backRef} type="button" className="map-spot-back" aria-label="Back to all places" onClick={onBack}>
          <svg viewBox="0 0 30 30" width="34" height="34" aria-hidden="true">
            <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="M20 15 H10 M14.5 10.5 L10 15 L14.5 19.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h2 id="place-title">{place.name}</h2>
      </div>

      <p className="map-spot-where">{placeLine(place, home)}</p>

      <dl className="map-spot-facts">
        <div>
          <dt>Light pollution</dt>
          <dd>{facts ? `${facts.word} · ${place.step} of 9` : 'Couldn’t get light pollution right now.'}</dd>
        </div>
        {facts && (
          <>
            <div>
              <dt>Milky Way</dt>
              <dd>{facts.milkyWay}</dd>
            </div>
            <div>
              <dt>Stars you can see</dt>
              <dd>{facts.stars}</dd>
            </div>
          </>
        )}
        <div>
          <dt>Moon</dt>
          <dd>{tonight.moon}</dd>
        </div>
        <div>
          <dt>Fully dark from</dt>
          <dd>{tonight.dark}</dd>
        </div>
        <div>
          <dt>Clouds tonight</dt>
          <dd>{clouds}</dd>
        </div>
      </dl>

      {nights && (
        <p className="map-place-nights">
          {nights.line}
          {' '}
          <a className="map-link" href={nights.link} target="_blank" rel="noreferrer">
            Visit the club’s site
            <Chevron />
          </a>
        </p>
      )}

      {check && <p className="map-place-check">{check}</p>}

      {advanced && (
        <div className="map-spot-more">
          {facts && <p>{advancedLine(place.step)}</p>}
          <p>{coordinates(place.latitude, place.longitude)}</p>
          {place.year && <p>{`Certified ${place.year}`}</p>}
        </div>
      )}

      <div className="map-place-links">
        <a className="press" href={directionsUrl(place)} target="_blank" rel="noreferrer">Get directions</a>
        {site && (
          <a className="map-link" href={site.href} target="_blank" rel="noreferrer">
            {site.text}
            <Chevron />
          </a>
        )}
      </div>
    </section>
  )
}

export default PlaceView
