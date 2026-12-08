import ApodPlaceholder from './ApodPlaceholder.jsx'

// APOD DATE

function apodDateLine(date) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}



// APOD CARD

function ApodCard({ apod, status }) {
  const ready = status === 'ready'
  const video = ready && apod.media_type === 'video'

  return (
    <section className="learn-apod" aria-labelledby="apod-h">
      <h2 id="apod-h">Today’s picture</h2>

      <div className="learn-apod-media">
        <div className="learn-apod-photo">
          {ready && apod.image
            ? <img src={apod.image} alt={apod.alt} />
            : <ApodPlaceholder />}
        </div>
      </div>

      {status === 'loading' && <p>Getting today’s picture…</p>}
      {status === 'failed' && <p>Couldn’t get today’s picture right now. Try again in a few minutes.</p>}

      {ready && (
        <>
          <p className="learn-apod-meta">{apodDateLine(apod.date)} · NASA{video && ' · Video'}</p>
          <h3>{apod.title}</h3>
          <p className="learn-apod-text">{apod.explanation}</p>
          <p>
            <a href={apod.page} target="_blank" rel="noopener noreferrer">
              {video ? 'Watch the video on NASA' : 'Read more on NASA'}<span aria-hidden="true"> ↗</span>
            </a>
            <span className="visually-hidden"> (opens in a new tab)</span>
          </p>
          {apod.credit && <p className="learn-apod-credit">{video ? 'Video' : 'Image'} credit: {apod.credit}</p>}
        </>
      )}
    </section>
  )
}

export default ApodCard
