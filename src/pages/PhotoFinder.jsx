import { useEffect, useRef } from 'react'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { takenAt } from '../sky/photo/exif.js'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import PhotoAsk from '../components/photo/PhotoAsk.jsx'
import PhotoFail from '../components/photo/PhotoFail.jsx'
import PhotoResult from '../components/photo/PhotoResult.jsx'
import PhotoStart from '../components/photo/PhotoStart.jsx'
import PhotoWait from '../components/photo/PhotoWait.jsx'
import { usePhotoFinder } from '../components/photo/usePhotoFinder.js'
import '../components/photo/Photo.css'



// SETTINGS

const SAMPLES = `${import.meta.env.BASE_URL}photo-samples/`

const TITLES = {
  start: 'Photo star finder | Starling',
  ask: 'Photo star finder | Starling',
  wait: 'Looking for stars… | Starling',
  result: 'Found your stars! | Starling',
  fail: 'Photo star finder | Starling',
}



// PAGE

function PhotoFinder() {
  const { place } = usePlace()
  const { mode } = useSettings()
  const { state, choose, send, cancel, stop, again, openSample } = usePhotoFinder()
  const page = useRef(null)
  const first = useRef(true)
  const { screen, photo, sample } = state

  useEffect(() => {
    if (first.current) {
      first.current = false

      return
    }

    page.current.querySelector('h2[tabindex="-1"]')?.focus()
    window.scrollTo({ top: 0 })
  }, [screen])

  function result() {
    if (sample) {
      return (
        <PhotoResult
          key={sample.id}
          answer={sample.answer}
          photoUrl={`${SAMPLES}${sample.file}.jpg`}
          taken={new Date(sample.taken)}
          observer={sample.observer}
          timeZone={place.timeZone}
          advanced={mode === 'advanced'}
          onAgain={again}
        />
      )
    }

    return (
      <PhotoResult
        key={state.ticket}
        answer={state.answer}
        photoUrl={photo.url}
        taken={takenAt(photo.exif, place.timeZone)}
        observer={{ latitude: place.latitude, longitude: place.longitude }}
        timeZone={place.timeZone}
        advanced={mode === 'advanced'}
        onAgain={again}
      />
    )
  }

  return (
    <main className="ph-page" ref={page}>
      <title>{TITLES[screen]}</title>

      <svg className="ph-filters" aria-hidden="true">
        <filter id="ph-red" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.13 0.25 0.05 0 0  0.09 0.18 0.03 0 0  0 0 0 1 0" />
        </filter>
      </svg>

      <div className="inner">
        <ToolTitle>Photo star finder</ToolTitle>
        <p className="ph-line">Share a night photo and we’ll name what’s in it!</p>

        {screen === 'start' && <PhotoStart helper={import.meta.env.DEV} onChoose={choose} onSample={openSample} />}
        {screen === 'ask' && <PhotoAsk photo={photo} onSend={send} onCancel={cancel} />}
        {screen === 'wait' && <PhotoWait photo={photo} step={state.step} onStop={stop} />}
        {screen === 'result' && result()}
        {screen === 'fail' && <PhotoFail reason={state.reason} photo={photo} onAgain={again} />}
      </div>
    </main>
  )
}

export default PhotoFinder
