import Chevron from '../ui/Chevron.jsx'
import PressButton from '../ui/PressButton.jsx'
import MapSearch from './MapSearch.jsx'
import { homeSkyLine } from '../../map/darkScale.js'



// SETTINGS

const STAR_PARTIES = 'https://nightsky.jpl.nasa.gov/events/'



// LIST VIEW

function ListView({ isSample, placeName, homeStep = null, onSetPlace, onTown, onPlace }) {
  return (
    <>
      <MapSearch places={[]} onTown={onTown} onPlace={onPlace} />

      {!isSample && homeStep && <p className="map-home-sky">{homeSkyLine(placeName, homeStep)}</p>}

      {isSample && (
        <div className="map-no-place">
          <p>Set your location to see places near you</p>
          <PressButton onClick={onSetPlace}>Set your location</PressButton>
        </div>
      )}

      <a className="map-link" href={STAR_PARTIES} target="_blank" rel="noreferrer">
        Find star parties near you
        <Chevron />
      </a>
    </>
  )
}

export default ListView
