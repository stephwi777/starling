import { useEffect, useRef, useState } from 'react'
import { readyLayers } from '../../map/layers.js'
import useExit from '../ui/useExit.js'
import RedLightSwitch from '../RedLightSwitch.jsx'
import MotionToggle from '../MotionToggle.jsx'
import LightScale from './LightScale.jsx'
import { ICON_KEY } from './placeIcons.js'
import { kindWord, nearRule } from '../../map/placeWords.js'
import { reachWords } from '../../map/cloudWords.js'



// SETTINGS

const VIEWS = [['night', 'Night lights'], ['steps', 'Darkness steps']]
const REACHES = [['near', 'Near you'], ['world', 'Worldwide']]



// SWITCHES

function ViewChoice({ lightsView, onLightsView }) {
  return (
    <fieldset className="map-view-choice">
      <legend className="visually-hidden">Show light pollution as</legend>
      <div className="map-choice-track">
        {VIEWS.map(([value, name]) => (
          <label key={value}>
            <input type="radio" name="lights-view" value={value} checked={lightsView === value} onChange={() => onLightsView(value)} />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function CloudChoice({ home, cloudReach, onCloudReach }) {
  return (
    <fieldset className="map-view-choice">
      <legend className="visually-hidden">Show clouds near you ({reachWords(home)}) or worldwide</legend>
      <div className="map-choice-track">
        {REACHES.map(([value, name]) => (
          <label key={value}>
            <input type="radio" name="cloud-reach" value={value} checked={cloudReach === value} onChange={() => onCloudReach(value)} />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function LayerSwitches({ layers, lightsView, light = 'normal', home = null, cloudReach = 'near', onChange, onLightsView, onCloudReach = () => {} }) {
  return (
    <>
      <ul>
        {readyLayers().map(layer => (
          <li key={layer.id}>
            <button type="button" className="map-switch" role="switch" aria-checked={layers[layer.id]} aria-label={layer.name} aria-describedby={`layer-note-${layer.id}`} onClick={() => onChange(layer.id, !layers[layer.id])}>
              <span>
                {layer.name}
                <small id={`layer-note-${layer.id}`}>{layer.note}</small>
              </span>
              <i aria-hidden="true" />
            </button>

            {layer.id === 'lights' && layers.lights && <ViewChoice lightsView={lightsView} onLightsView={onLightsView} />}

            {layer.id === 'clouds' && layers.clouds && home && <CloudChoice home={home} cloudReach={cloudReach} onCloudReach={onCloudReach} />}
          </li>
        ))}
      </ul>

      <h3>On the map</h3>
      <p className="map-key">
        <span className="home-dot" aria-hidden="true" />
        Your location
      </p>

      {ICON_KEY.filter(({ layer }) => layers[layer]).map(({ group, name, icon }) => (
        <p key={group} className="map-key">
          <span className="place-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon }} />
          {group === 'camp' ? kindWord('campground', home) : name}
        </p>
      ))}

      {(layers.places || layers.observatories) && <p className="map-key-note">{nearRule(home)}</p>}

      {layers.lights && (
        <>
          <LightScale view={lightsView} light={light} />

          <details className="map-how">
            <summary>How the scale works</summary>
            <p>Higher means more light. 1 is the darkest sky on Earth, 9 a city center. The steps come from the World Atlas of Artificial Night Sky Brightness (Falchi and others, 2016), built from satellite measurements made in 2014, so treat them as a guide.</p>
          </details>
        </>
      )}
    </>
  )
}



// LAYERS MENU

function LayersMenu({ layers, lightsView, light, home, cloudReach, onChange, onLightsView, onCloudReach, onDismiss }) {
  const [open, setOpen] = useState(false)
  const { shown, leaving } = useExit(open)
  const box = useRef(null)
  const button = useRef(null)

  useEffect(() => {
    if (!open) return

    const outside = event => {
      if (box.current.contains(event.target)) return

      setOpen(false)
      onDismiss?.()
    }

    document.addEventListener('pointerdown', outside)

    return () => document.removeEventListener('pointerdown', outside)
  }, [open, onDismiss])

  function keyDown(event) {
    if (event.key !== 'Escape' || !open) return

    event.preventDefault()
    setOpen(false)
    button.current.focus()
  }

  return (
    <div ref={box} className="map-layers" onKeyDown={keyDown}>
      <button ref={button} type="button" className="map-layers-button" aria-expanded={open} aria-controls="map-layers" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 3 2 8l10 5 10-5Z M2 13l10 5 10-5 M2 17.5l10 5 10-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        Layers
      </button>

      {shown && (
        <div id="map-layers" className={leaving ? 'map-layers-card leaving' : 'map-layers-card'}>
          <h2>Show on the map</h2>
          <LayerSwitches layers={layers} lightsView={lightsView} light={light} home={home} cloudReach={cloudReach} onChange={onChange} onLightsView={onLightsView} onCloudReach={onCloudReach} />

          <h3>Screen</h3>
          <div className="map-screen">
            <RedLightSwitch />
            <MotionToggle />
          </div>
        </div>
      )}
    </div>
  )
}

export default LayersMenu
