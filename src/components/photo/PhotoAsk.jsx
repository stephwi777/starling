import Card from '../ui/Card.jsx'
import PressButton from '../ui/PressButton.jsx'
import { LockGlyph } from './photoGlyphs.jsx'
import './Photo.css'



// ASK

function PhotoAsk({ photo, onSend, onCancel }) {
  return (
    <Card className="ph-ask" labelledBy="ph-ask">
      <img src={photo.url} alt="The photo you chose" />
      <div>
        <h2 id="ph-ask" tabIndex="-1">Before we look</h2>
        <p>To find the stars, Starling sends a smaller copy of this photo to <strong>astrometry.net</strong>, a free science service run by the Canadian Astronomy Data Centre.</p>
        <p>They keep it on their servers, and we can’t delete it for you. It works best with photos of just sky.</p>
        <p className="ph-private"><LockGlyph />We take out where the photo was taken first. Your full-size photo stays on your device.</p>
        <div className="ph-actions">
          <PressButton onClick={onSend}>Find the stars</PressButton>
          <button type="button" className="ph-quiet soft-button" onClick={onCancel}>Not now</button>
        </div>
      </div>
    </Card>
  )
}

export default PhotoAsk
