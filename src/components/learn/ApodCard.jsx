// VIDEO LINK

function videoUrl(date) {
  return `https://apod.nasa.gov/apod/ap${date.replace(/-/g, '').slice(2)}.html`
}



// APOD CARD

function ApodCard({ apod, status }) {
  return (
    <section className="learn-apod" aria-labelledby="apod-h">
      <h2 id="apod-h">Today's picture</h2>

      {status === 'loading' && <p>Loading today’s picture…</p>}
      {status === 'failed' && <p>Couldn’t reach today’s picture right now.</p>}

      {status === 'ready' && (
        <>
          {apod.media_type === 'image'
            ? <img src={apod.url} alt={apod.title} />
            : <p><a href={videoUrl(apod.date)} target="_blank" rel="noopener noreferrer">Watch today's video at apod.nasa.gov ↗</a></p>}
          <h3>{apod.title}</h3>
          <p>{apod.explanation}</p>
          {apod.copyright && <p className="learn-apod-credit">Image credit: {apod.copyright}</p>}
        </>
      )}
    </section>
  )
}

export default ApodCard
