import Card from '../ui/Card.jsx'
import ShowIcon from './ShowIcon.jsx'



// ROW

function ShowRow({ show, advanced, status }) {
  return (
    <li className="show">
      <span className="well" aria-hidden="true"><ShowIcon kind={show.kind} /></span>

      <div className="show-text">
        <div className="show-top">
          <strong>{show.name}</strong>
          <time>{show.when}</time>
        </div>
        <p className="face">{show.face}</p>
        {show.reason && <p className="reason">{show.reason}</p>}
        {show.level === null && status === 'loading' && <p className="pending">Checking the clouds…</p>}
        {advanced && show.numbers && <p className="numbers">{show.numbers}</p>}
      </div>

      {show.word && <span className={`chance l${show.level}`}>{show.word}</span>}
    </li>
  )
}



// DAY

function DayCard({ day, index, advanced = false, status }) {
  const id = `day-${index}`

  return (
    <Card labelledBy={id} className={index === 0 ? 'day today' : 'day'}>
      <h2 id={id}>{day.title} <small>{day.date}</small></h2>
      {day.note && <p className="day-note">{day.note}</p>}

      <ul>
        {day.shows.map(show => <ShowRow key={`${show.kind}${show.start.getTime()}`} show={show} advanced={advanced} status={status} />)}
      </ul>
    </Card>
  )
}

export default DayCard
