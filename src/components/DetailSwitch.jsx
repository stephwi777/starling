import { useSettings } from '../settings/useSettings.js'
import './DetailSwitch.css'



// DETAIL SWITCH

function DetailSwitch() {
  const { mode, setMode } = useSettings()
  const on = mode === 'advanced'

  return (
    <button type="button" role="switch" aria-checked={on} className="detail-switch" onClick={() => setMode(on ? 'hobbyist' : 'advanced')}>
      Show details
      <span className="detail-switch-track" aria-hidden="true"><i /></span>
    </button>
  )
}

export default DetailSwitch
