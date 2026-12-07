import { useSettings } from '../settings/useSettings.js'
import './MotionToggle.css'



// MOTION TOGGLE

function MotionToggle() {
  const { still, setStill } = useSettings()

  return (
    <button type="button" className="motion" onClick={() => setStill(!still)}>
      {still ? 'Play animations' : 'Pause animations'}
    </button>
  )
}

export default MotionToggle
