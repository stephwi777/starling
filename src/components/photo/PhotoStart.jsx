import { useEffect, useState } from 'react'
import samples from '../../sky/photo/samples.json'
import Card from '../ui/Card.jsx'
import IconWell from '../ui/IconWell.jsx'
import { ClearIcon } from '../ui/icons.jsx'
import { HorizonGlyph, PhotoGlyph, SteadyGlyph } from './photoGlyphs.jsx'
import './Photo.css'



// SETTINGS

const NO_HELPER = 'Sharing your own photo works when Starling runs on a computer with its photo helper.'
const SAMPLES = `${import.meta.env.BASE_URL}photo-samples/`



// START

function PhotoStart({ helper, onChoose, onSample }) {
  const [over, setOver] = useState(false)

  useEffect(() => {
    if (!helper) return

    function paste(event) {
      const file = [...event.clipboardData.files].find((item) => item.type.startsWith('image/'))

      if (file) onChoose(file)
    }

    window.addEventListener('paste', paste)

    return () => window.removeEventListener('paste', paste)
  }, [helper, onChoose])

  function pick(event) {
    const file = event.target.files[0]

    event.target.value = ''

    if (file) onChoose(file)
  }

  function drop(event) {
    event.preventDefault()
    setOver(false)

    if (event.dataTransfer.files[0]) onChoose(event.dataTransfer.files[0])
  }

  function dragOver(event) {
    event.preventDefault()
    setOver(true)
  }

  return (
    <div className="ph-start">
      <section
        className={over ? 'ph-drop over' : 'ph-drop'}
        aria-labelledby="ph-share"
        onDragOver={helper ? dragOver : undefined}
        onDragLeave={helper ? () => setOver(false) : undefined}
        onDrop={helper ? drop : undefined}
      >
        <IconWell><PhotoGlyph /></IconWell>
        <h2 id="ph-share" tabIndex="-1">Share a night photo</h2>

        {helper ? (
          <>
            <label>
              <input className="ph-file" type="file" accept="image/*" onChange={pick} />
              <span className="press">Choose a photo</span>
            </label>
            <p className="ph-or"><span className="ph-drag">or drop it here, </span>or paste it</p>
            <p className="ph-note">Your photo is sent to astrometry.net, a free science service, to find its stars. We’ll ask before anything is sent.</p>
          </>
        ) : (
          <p className="ph-note">{NO_HELPER}</p>
        )}
      </section>

      <Card className="ph-tips" labelledBy="ph-tips">
        <h2 id="ph-tips">What works best</h2>
        <ul>
          <li><IconWell><ClearIcon /></IconWell><span className="row-text"><strong>Lots of stars</strong><small>Night mode on phones helps a lot.</small></span></li>
          <li><IconWell><SteadyGlyph /></IconWell><span className="row-text"><strong>A steady shot</strong><small>So stars are dots, not streaks.</small></span></li>
          <li><IconWell><HorizonGlyph /></IconWell><span className="row-text"><strong>Mostly sky</strong><small>Trees and roofs at the edges are fine!</small></span></li>
        </ul>
      </Card>

      <Card className="ph-samples" labelledBy="ph-samples">
        <h2 id="ph-samples">No photo handy? Try one of ours</h2>
        <ul>
          {samples.map((sample) => (
            <li key={sample.id}>
              <button type="button" className="ph-sample" onClick={() => onSample(sample.id)}>
                <img src={`${SAMPLES}${sample.file}-small.jpg`} alt="" />
                <span><strong>{sample.title}</strong><small>{sample.credit.author}</small></span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

export default PhotoStart
