import DomePanel from './DomePanel.jsx'
import SwitchTrack from '../ui/SwitchTrack.jsx'
import './Follow.css'



// SHEET

function CompassSheet({ open, following, light, onLineUp, onFollow, onLight, onClose }) {
  return (
    <DomePanel open={open} side="right" title="Compass help" subtitle="Phone compasses get confused sometimes" onClose={onClose}>
      <ul className="follow-tips">
        <li>Step away from cars, railings and metal.</li>
        <li>Wave your phone in a slow figure 8 a few times.</li>
      </ul>
      {following && (
        <div className="follow-lineup">
          <h2>Line it up</h2>
          <p>Can you see something bright in the real sky? Tap it on the screen, then point your phone right at the real one.</p>
          <button className="dome-soft dome-yellow" type="button" onClick={onLineUp}>Line it up</button>
        </div>
      )}
      <div className="follow-switches">
        <button type="button" role="switch" aria-checked={!following} onClick={onFollow}>Stop following my phone<SwitchTrack /></button>
        <button type="button" role="switch" aria-checked={light === 'red'} onClick={() => onLight(light === 'red' ? 'normal' : 'red')}>Red light<SwitchTrack /></button>
      </div>
    </DomePanel>
  )
}

export default CompassSheet
