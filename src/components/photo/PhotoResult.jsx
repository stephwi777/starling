import { useMemo, useRef, useState } from 'react'
import { photoContents } from '../../sky/photo/contents.js'
import { brightSpot } from '../../sky/photo/brightSpot.js'
import { takenAt } from '../../sky/photo/exif.js'
import { fitLabels } from '../../sky/photo/labels.js'
import { fieldOf } from '../../sky/photo/wcs.js'
import { altText, fieldWords, hours, summary } from '../../sky/photo/words.js'
import Card from '../ui/Card.jsx'
import PressButton from '../ui/PressButton.jsx'
import DateInput from '../ui/DateInput.jsx'
import PhotoDrawing from './PhotoDrawing.jsx'
import InPhoto from './InPhoto.jsx'
import { savePicture } from './savePicture.js'
import './Photo.css'



// SETTINGS

const FIRST_WIDTH = 700
const NOTHING_BRIGHT = () => false



// HELPERS

function pixelsOf(photo, wcs) {
  const canvas = document.createElement('canvas')
  canvas.width = wcs.width
  canvas.height = wcs.height

  const context = canvas.getContext('2d')
  context.drawImage(photo, 0, 0, wcs.width, wcs.height)

  return context.getImageData(0, 0, wcs.width, wcs.height)
}

function dateOf(value, timeZone) {
  const [day, time] = value.split('T')
  if (!time) return null

  return takenAt({ taken: `${day.replaceAll('-', ':')} ${time.slice(0, 5)}:00`, offset: null }, timeZone)
}

function turnOf(orientation) {
  return orientation > 180 ? orientation - 360 : orientation
}



// DATE FIELD

function WhenField({ timeZone, onWhen }) {
  return (
    <div className="ph-when">
      <label htmlFor="ph-date"><strong>When did you take it?</strong> Add the date to see planets and the Moon.</label>
      <DateInput id="ph-date" type="datetime-local" onChange={(event) => onWhen(dateOf(event.target.value, timeZone))} />
    </div>
  )
}



// ADVANCED NUMBERS

function PhotoNumbers({ wcs, calibration }) {
  const field = fieldOf(wcs)
  const turn = turnOf(calibration.orientation)
  const scale = calibration.pixscale

  return (
    <dl className="ph-numbers">
      <dt>Center</dt>
      <dd>RA {hours(calibration.ra / 15)}, Dec {calibration.dec >= 0 ? '+' : '−'}{Math.abs(calibration.dec).toFixed(1)}°</dd>
      <dt>Field</dt>
      <dd>{fieldWords(field.width)} × {fieldWords(field.height)}</dd>
      <dt>Rotation</dt>
      <dd>{Math.abs(turn).toFixed(0)}° {turn < 0 ? 'west' : 'east'} of north</dd>
      <dt>Pixel scale</dt>
      <dd>{scale.toFixed(scale < 10 ? 1 : 0)}″ per pixel</dd>
    </dl>
  )
}



// RESULT

function PhotoResult({ answer, photoUrl, taken, observer, timeZone, advanced, onAgain, isBright }) {
  const { wcs, annotations, calibration } = answer
  const { latitude, longitude } = observer
  const photo = useRef(null)
  const [width, setWidth] = useState(FIRST_WIDTH)
  const [lines, setLines] = useState(true)
  const [picked, setPicked] = useState(null)
  const [when, setWhen] = useState(null)
  const [photoRead, setPhotoRead] = useState(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const bright = isBright ?? (photoRead?.src === photoUrl ? photoRead.isBright : NOTHING_BRIGHT)

  const contents = useMemo(
    () => photoContents({ wcs, annotations, taken: taken ?? when, observer: { latitude, longitude }, isBright: bright }),
    [wcs, annotations, taken, when, latitude, longitude, bright]
  )

  const kept = useMemo(() => fitLabels(contents.labels, width, wcs.width, wcs.height), [contents, width, wcs])

  function showPhoto(image) {
    photo.current = image
    if (isBright) return

    const pixels = pixelsOf(image, wcs)
    setPhotoRead({ src: photoUrl, isBright: (x, y) => brightSpot(pixels, x, y) })
  }

  function pick(id) {
    setPicked((current) => (current === id ? null : id))
  }

  function save() {
    if (!photo.current) return

    setSaveFailed(false)
    savePicture({ photo: photo.current, scale: wcs.width / photo.current.naturalWidth, contents, kept, shownWidth: width })
      .catch(() => setSaveFailed(true))
  }

  return (
    <div className="ph-result">
      <Card className="ph-shot" labelledBy="ph-found">
        <PhotoDrawing
          photoUrl={photoUrl}
          wcs={wcs}
          contents={contents}
          kept={kept}
          alt={altText(contents)}
          lines={lines}
          picked={picked}
          onLines={setLines}
          onPick={pick}
          onWidth={setWidth}
          onPhoto={showPhoto}
        />
        <div className="ph-under">
          <h2 id="ph-found" tabIndex="-1">Found your stars!</h2>
          <p className="ph-note">{summary(contents, wcs)}</p>
          <div className="ph-actions">
            <PressButton onClick={save}>Save picture</PressButton>
            <button type="button" className="ph-quiet soft-button" onClick={onAgain}>Try another photo</button>
          </div>
          <p className="ph-save-note" role="status">{saveFailed && 'Couldn’t save the picture. Try again?'}</p>
        </div>
      </Card>

      <Card className="ph-list" labelledBy="ph-in">
        <h2 id="ph-in">In your photo</h2>
        <InPhoto contents={contents} picked={picked} onPick={pick} />
        {!taken && <WhenField timeZone={timeZone} onWhen={setWhen} />}
        {advanced && <PhotoNumbers wcs={wcs} calibration={calibration} />}
        <p className="ph-credit">Star positions found by astrometry.net.</p>
      </Card>
    </div>
  )
}

export default PhotoResult
