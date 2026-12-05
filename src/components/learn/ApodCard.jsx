import ApodPlaceholder from './ApodPlaceholder.jsx'

// APOD LINKS

function apodPageUrl(date) {
  return `https://apod.nasa.gov/apod/ap${date.replace(/-/g, '').slice(2)}.html`
}

function apodDateLine(date) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}



// APOD CARD

function ApodCard({ apod, status }) {
  return (
    <section className="learn-apod" aria-labelledby="apod-h">
      <h2 id="apod-h">Today’s picture</h2>

      <div className="learn-apod-media">
        <div className="learn-apod-photo">
          {status === 'ready' && apod.media_type === 'image'
            ? <img src={apod.url} alt={apod.title} />
            : <ApodPlaceholder />}
        </div>
      </div>

      {status === 'loading' && <p>Loading today’s picture…</p>}
      {status === 'failed' && <p>Couldn’t reach today’s picture right now.</p>}

      {status === 'ready' && (
        <>
          <p className="learn-apod-meta">{apodDateLine(apod.date)} · NASA</p>
          <h3>{apod.title}</h3>
          <p>{apod.explanation}</p>
          <p className="learn-apod-credit">
            {apod.copyright && `Image credit: ${apod.copyright} · `}
            <a href={apodPageUrl(apod.date)} target="_blank" rel="noopener noreferrer">
              via APOD<span aria-hidden="true"> ↗</span>
            </a>
            <span className="visually-hidden"> (opens in a new tab)</span>
          </p>
        </>
      )}
    </section>
  )
}

export default ApodCard
