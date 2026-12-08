// NIGHT BARS

function NightBars({ nights, peak }) {
  const top = Math.max(...nights.map(night => night.rate))

  return (
    <div className="night-block">
      <h3>Meteors an hour, night by night</h3>
      <p>From a dark place at the best hour. Towns and moonlight cut this a lot.</p>

      <ul className="night-bars">
        {nights.map(night => {
          const [weekday, day] = night.label.split(' ')

          return (
            <li key={night.day} className={night.day === peak ? 'peak' : undefined}>
              <b aria-hidden="true">{night.rate}</b>
              <i style={{ '--h': `${Math.max(3, (night.rate / top) * 100)}%` }} aria-hidden="true" />
              <small aria-hidden="true"><span>{weekday.slice(0, 2)}</span><span>{day}</span></small>
              <span className="visually-hidden">{night.label}, {night.rate ? `about ${night.rate} an hour` : 'under 1 an hour'}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default NightBars
