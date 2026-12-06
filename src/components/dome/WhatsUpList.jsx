import DomePanel from './DomePanel.jsx'
import SkyIcon from '../sky-icons/SkyIcon.jsx'
import { clock } from '../../sky/words.js'
import { iconOf } from './FindPanel.jsx'
import './DomeLists.css'



// LIST

function WhatsUpList({ open, rows, time, timeZone, onPick, onClose }) {
  return (
    <DomePanel open={open} side="left" title="What’s up" subtitle={`At ${clock(time, timeZone)}, brightest first`} onClose={onClose}>
      <ul className="dome-list">
        {rows.map(row => (
          <li key={row.item.id ?? row.name}>
            <button type="button" onClick={() => onPick(row.item)}>
              <span className="dome-well"><SkyIcon object={iconOf(row.item)} /></span>
              <span>{row.name}<small>{row.where}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </DomePanel>
  )
}

export default WhatsUpList
