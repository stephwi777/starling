import { FAIL_WORDS } from '../../sky/photo/words.js'
import Card from '../ui/Card.jsx'
import IconWell from '../ui/IconWell.jsx'
import PressButton from '../ui/PressButton.jsx'
import { ClearIcon } from '../ui/icons.jsx'
import { HorizonGlyph, SteadyGlyph } from './photoGlyphs.jsx'
import './Photo.css'



// SETTINGS

const NO_MATCH = ['nomatch', 'timeout']



// FAIL

function PhotoFail({ reason, photo, onAgain }) {
  const noMatch = NO_MATCH.includes(reason)
  const words = FAIL_WORDS[reason] ?? FAIL_WORDS.busy

  return (
    <Card className={photo ? 'ph-fail' : 'ph-fail alone'} labelledBy="ph-fail">
      {photo && <img src={photo.url} alt="" />}
      <div>
        <h2 id="ph-fail" tabIndex="-1">{noMatch ? words : 'We couldn’t look at this one'}</h2>

        {noMatch ? (
          <>
            <p>It happens a lot with night photos! It usually means:</p>
            <ul>
              <li><IconWell><ClearIcon /></IconWell><span className="row-text"><strong>Too few stars showed up</strong><small>Try Night mode, or a longer exposure.</small></span></li>
              <li><IconWell><SteadyGlyph /></IconWell><span className="row-text"><strong>The stars are streaks</strong><small>Lean the phone on something steady.</small></span></li>
              <li><IconWell><HorizonGlyph /></IconWell><span className="row-text"><strong>Clouds, haze, or lots of ground</strong><small>Point a little higher next time.</small></span></li>
            </ul>
          </>
        ) : (
          <p>{words}</p>
        )}

        <div className="ph-actions">
          <PressButton onClick={onAgain}>Try another photo</PressButton>
        </div>
      </div>
    </Card>
  )
}

export default PhotoFail
