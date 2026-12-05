import Card from '../ui/Card.jsx'
import { brightWords } from '../../sky/passes/brightness.js'
import { dateLine, fistsUp, nightLabel, nightOf, notes, passTime, rowLabel, stationName } from '../../sky/passes/passWords.js'
import { Brightness, Station } from './passIcons.jsx'



// NIGHTS

function nightsOf(passes, now, timeZone) {
  const groups = []

  for (const pass of passes) {
    const label = nightLabel(pass, now, timeZone)
    const date = dateLine(nightOf(pass), timeZone)
    const group = groups.at(-1)

    if (group?.label === label && group.date === date) group.passes.push(pass)
    else groups.push({ label, date, passes: [pass] })
  }
  return groups
}



// ROW

function Row({ pass, now, timeZone, advanced, picked, onPick }) {
  const bright = brightWords(pass.mag)

  return (
    <li>
      <button type="button" className={picked ? 'week-row picked' : 'week-row'} aria-pressed={picked} aria-label={rowLabel(pass, now, timeZone)} onClick={() => onPick(pass.id)}>
        <strong className="week-time">{passTime(pass.start, timeZone)}</strong>
        <span className="week-station"><Station id={pass.station} size={24} />{stationName(pass.station)}</span>
        <span className="week-bright"><Brightness size={bright.size} />{advanced ? pass.mag.toFixed(1) : bright.short}</span>
        <span className="week-high">{advanced ? `${Math.round(pass.p.alt)}°` : `${fistsUp(pass.p.alt)} high`}</span>
        <span className="week-notes">{notes(pass).map(note => <em key={note}>{note}</em>)}</span>
      </button>
    </li>
  )
}



// WEEK

function PassWeek({ passes, now, timeZone, advanced, pickedId, onPick, quiet }) {
  return (
    <Card labelledBy="week" className="week">
      <div className="week-head">
        <h2 id="week">This week</h2>
        <p>{passes.length === 1 ? '1 pass' : `${passes.length} passes`} you can see in the next 7 days</p>
      </div>

      {nightsOf(passes, now, timeZone).map(group => (
        <div key={`${group.label} ${group.date}`} className="week-night">
          <h3>{group.label} <span>{group.date}</span></h3>
          <ul>
            {group.passes.map(pass => <Row key={pass.id} pass={pass} now={now} timeZone={timeZone} advanced={advanced} picked={pass.id === pickedId} onPick={onPick} />)}
          </ul>
        </div>
      ))}

      {quiet && <p className="week-quiet">{quiet}</p>}
    </Card>
  )
}

export default PassWeek
