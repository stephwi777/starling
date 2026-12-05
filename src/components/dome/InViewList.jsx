import DomePanel from './DomePanel.jsx'
import SkyIcon from '../sky-icons/SkyIcon.jsx'
import { iconOf } from './FindPanel.jsx'
import './DomeLists.css'
import './Follow.css'



// LIST

function InViewList({ open, groups, subtitle, onPick, onClose }) {
  return (
    <DomePanel open={open} title="In view now" subtitle={subtitle} onClose={onClose}>
      {groups.map(group => (
        <section className="follow-group" key={group.title}>
          <h2>{group.title}</h2>
          <ul className="dome-list">
            {group.rows.map(row => (
              <li key={row.item.id ?? row.name}>
                <button type="button" onClick={() => onPick(row.item)}>
                  <span className="dome-well"><SkyIcon object={iconOf(row.item)} /></span>
                  <span>{row.name}<small>{row.where}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </DomePanel>
  )
}

export default InViewList
