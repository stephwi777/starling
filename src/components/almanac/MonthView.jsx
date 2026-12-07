import { useMemo } from 'react'
import { bounds, keyOf, noonOf, skipped } from '../../sky/almanac/days.js'
import { PLANETS } from '../../sky/almanac/events.js'
import { TOPICS, monthTable, toCsv } from '../../sky/almanac/month.js'
import { fmt } from '../../sky/almanac/words.js'
import BodyIcon from './BodyIcon.jsx'
import { fileName, saveFile } from './saveFile.js'



// SETTINGS

const DAY = 24 * 60 * 60 * 1000



// DATE CELL

function DateCell({ place, day, onOpenDay }) {
  const { start, end } = bounds(day, place.timeZone)
  const noon = noonOf(day, place.timeZone)
  const label = `${fmt(noon, place.timeZone, { weekday: 'long', month: 'long', day: 'numeric' })}: open this day`
  let shift = end - start === DAY ? null : end - start > DAY ? 'Clocks go back' : 'Clocks go forward'

  if (skipped(day, place.timeZone)) shift = 'Date skipped'

  return (
    <th scope="row">
      <button type="button" className="date-link" aria-label={label} onClick={() => onOpenDay(day)}>
        <span>{fmt(noon, place.timeZone, { weekday: 'short' })}</span> {day.day}
      </button>
      {shift && <small>{shift}</small>}
    </th>
  )
}



// MONTH VIEW

function MonthView({ place, d, details, topic, planet, today, onTopic, onPlanet, onOpenDay }) {
  const { year, month } = d
  const table = useMemo(() => monthTable(place, topic, planet, { year, month, day: 1 }, details), [place, topic, planet, year, month, details])
  const monthKey = keyOf(d).slice(0, 7)

  return (
    <div className="card">
      <div className="table-head">
        <div className="chips" role="group" aria-label="Show in the table">
          {TOPICS.map(t => <button key={t.id} type="button" className="topic-chip soft-button" aria-pressed={topic === t.id} onClick={() => onTopic(t.id)}>{t.name}</button>)}
        </div>

        <div className="actions">
          <button type="button" className="soft-button small-button" onClick={() => saveFile(fileName(place, `${monthKey}-${topic === 'planets' ? planet.toLowerCase() : topic}`), toCsv(table))}>Download CSV</button>
          <button type="button" className="soft-button small-button" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      {topic === 'planets' && (
        <div className="chips planet-chips" role="group" aria-label="Planet">
          {PLANETS.map(name => (
            <button key={name} type="button" className="topic-chip soft-button" aria-pressed={planet === name} onClick={() => onPlanet(name)}>
              <BodyIcon body={name} />
              {name}
            </button>
          ))}
        </div>
      )}

      <div className="table-scroll">
        <table className="month-table">
          <caption>{table.title}</caption>
          <thead>
            {table.groups && (
              <tr className="group-row">
                <td />
                {table.groups.map(group => <th key={group.name} scope="colgroup" colSpan={group.span}>{group.name}</th>)}
              </tr>
            )}
            <tr>
              <th scope="col">Date</th>
              {table.columns.map((column, i) => <th key={i} scope="col">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(row => (
              <tr key={row.day.day} className={keyOf(row.day) === today ? 'today' : null}>
                <DateCell place={place} day={row.day} onOpenDay={onOpenDay} />
                {row.cells.map((c, i) => (
                  <td key={i}>
                    {c.angle !== undefined && <BodyIcon body="Moon" angle={c.angle} />}
                    <strong>{c.main}</strong>
                    {c.sub && <small>{c.sub}</small>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default MonthView
