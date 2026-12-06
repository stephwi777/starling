import { SHELF } from './shelfList.js'



// PICK

function Pick({ pick }) {
  return (
    <a href={pick.href} target="_blank" rel="noopener noreferrer">
      <strong>{pick.title}<span aria-hidden="true">{' ↗'}</span></strong>
      <span className="visually-hidden"> (opens in a new tab)</span>
      <span className="learn-shelf-line">{pick.line}</span>
      <span className="learn-shelf-tag">{pick.tag}</span>
    </a>
  )
}



// SHELF

function Shelf() {
  return (
    <div className="learn-shelf">
      {SHELF.map(({ title, Scene, picks: [featured, ...rest] }, index) => (
        <section key={title} className={index % 2 ? 'learn-shelf-group flip' : 'learn-shelf-group'}>
          <h2>{title}</h2>

          <div className="learn-shelf-row">
            <div className="learn-shelf-feature">
              <div className="learn-shelf-art"><Scene /></div>
              <Pick pick={featured} />
            </div>

            <ul className="learn-shelf-list">
              {rest.map(pick => <li key={pick.href}><Pick pick={pick} /></li>)}
            </ul>
          </div>
        </section>
      ))}
    </div>
  )
}

export default Shelf
