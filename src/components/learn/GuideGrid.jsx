import { Link } from 'react-router'
import IconWell from '../ui/IconWell.jsx'
import { ClockIcon, MilkyWayIcon, MoonIcon, PineIcon, SparkleIcon, TelescopeIcon } from '../ui/icons.jsx'
import { GUIDES, MORE_LINKS } from './guideList.js'



// ICONS

const ICONS = {
  sparkle: SparkleIcon,
  telescope: TelescopeIcon,
  moon: MoonIcon,
  wheel: ClockIcon,
  pine: PineIcon,
  myth: MilkyWayIcon,
}



// GUIDE GRID

function GuideGrid() {
  return (
    <>
      <section className="learn-guides" aria-labelledby="guides-h">
        <h2 id="guides-h">Guides</h2>

        <ul className="learn-guide-grid">
          {GUIDES.map(guide => {
            const Icon = ICONS[guide.icon]

            return (
              <li key={guide.title} className="learn-guide">
                <IconWell><Icon /></IconWell>
                <h3>{guide.to ? <Link to={guide.to}>{guide.title}</Link> : guide.title}</h3>
                <p>{guide.text}</p>
                <span className="learn-guide-tag">{guide.tag ?? 'Guide'}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="learn-more" aria-labelledby="more-h">
        <h2 id="more-h">More to explore</h2>

        <ul className="learn-more-list">
          {MORE_LINKS.map(link => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                <strong>{link.title}<span aria-hidden="true"> ↗</span></strong>
                <span>{link.text}</span>
              </a>
              <span className="visually-hidden"> (opens in a new tab)</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default GuideGrid
