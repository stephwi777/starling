import { clock } from '../../sky/words.js'



// WATERFALLS

const FALLS = [
  { name: 'Cumberland Falls, Kentucky', when: 'Nights around each full Moon, all year.', link: 'Park page', href: 'https://parks.ky.gov/corbin/parks/resort/cumberland-falls-state-resort-park' },
  { name: 'Yosemite Falls, California', when: 'Spring snowmelt, about April to June.', link: 'Yosemite National Park', href: 'https://www.nps.gov/yose/' },
  { name: 'Victoria Falls, Zambia and Zimbabwe', when: 'Nights around full Moon, best March to July.', link: 'Lunar rainbow guide', href: 'https://www.victoriafalls-guide.net/lunar-rainbow.html' },
]



// SIDE NOTES

function SideNotes({ updated, timeZone }) {
  return (
    <aside className="side">
      <section className="note" aria-labelledby="colors-sure">
        <h2 id="colors-sure">How sure is this?</h2>
        <p>These are rough guesses from weather forecasts. Clouds are hard to predict, so treat this as a nudge, not a promise!</p>
        <p>Guesses get shakier after a day or two, so check back on the day.</p>
        {updated && <p className="updated">Forecast from {clock(updated, timeZone)} today</p>}
      </section>

      <section className="note" aria-labelledby="colors-falls">
        <h2 id="colors-falls">Famous moonbow waterfalls</h2>
        <p>Waterfall spray makes moonbows on clear nights around the full Moon. A rare treat worth a trip!</p>
        <ul>
          {FALLS.map(fall => (
            <li key={fall.name}><b>{fall.name}</b>{fall.when} <a href={fall.href}>{fall.link}</a></li>
          ))}
        </ul>
      </section>
    </aside>
  )
}

export default SideNotes
