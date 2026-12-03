import { useMemo } from 'react'
import { yearCsv, yearLine, yearSummary } from '../../sky/almanac/year.js'
import { BandKey } from './DayStrip.jsx'
import YearPicture from './YearPicture.jsx'
import useYear from './useYear.js'
import { fileName, saveFile } from './saveFile.js'



// YEAR VIEW

function YearView({ place, d, details, onPick, onOpenDay }) {
  const { days, ready } = useYear(place, d.year)
  const summary = useMemo(() => (ready ? yearSummary(place, days) : null), [ready, place, days])

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h2>Daylight through {d.year}</h2>
          <div className="actions">
            <button type="button" className="soft-button small-button" disabled={!ready} onClick={() => saveFile(fileName(place, String(d.year)), yearCsv(place, days))}>Download CSV</button>
          </div>
        </div>

        {summary ? <p className="year-line">{yearLine(summary, place.timeZone, details)}</p> : <p className="year-line">Working out the whole year…</p>}

        <YearPicture place={place} year={d.year} days={days} chosen={d} onPick={onPick} onOpen={onOpenDay} />
        <BandKey />
        <p className="hint">Tap any day to see it in full. The steps are the clock changes.</p>
      </div>

      {summary && (
        <div className="card">
          <div className="card-head"><h2>Month by month</h2></div>
          <div className="table-scroll">
            <table className="month-table year-table">
              <caption className="visually-hidden">Sun and full Moon for each month of {d.year}</caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Earliest sunrise</th>
                  <th scope="col">Latest sunset</th>
                  <th scope="col">Day length</th>
                  <th scope="col">Full Moon</th>
                </tr>
              </thead>
              <tbody>
                {summary.months.map(month => (
                  <tr key={month.name}>
                    <th scope="row"><strong>{month.name}</strong></th>
                    <td><strong>{month.rise}</strong></td>
                    <td><strong>{month.set}</strong></td>
                    <td><strong>{month.length}</strong></td>
                    <td><strong>{month.full}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

export default YearView
