import { Link } from 'react-router'
import { GUIDES, MORE_LINKS } from './guideList.js'



// GUIDE GRID

function GuideGrid() {
  return (
    <>
      <section className="learn-guides" aria-labelledby="guides-h">
        <h2 id="guides-h">Guides</h2>

        <ul className="learn-guide-grid">
          {GUIDES.map(guide => (
            <li key={guide.title} className="learn-guide">
              <h3>{guide.to ? <Link to={guide.to}>{guide.title}</Link> : guide.title}</h3>
              <p>{guide.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="learn-more" aria-labelledby="more-h">
        <h2 id="more-h">More to explore</h2>

        <ul className="learn-more-list">
          {MORE_LINKS.map(link => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                <strong>{link.title}</strong>
                <span>{link.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default GuideGrid
