import { useState } from 'react'
import { usePlace } from '../place/usePlace.js'
import { useSettings } from '../settings/useSettings.js'
import { pickHighlight } from '../sky/colorsDays.js'
import { useSkyColors } from '../sky/useSkyColors.js'
import ToolTitle from '../components/tools/ToolTitle.jsx'
import ColorsDefs from '../components/colors/ColorsDefs.jsx'
import CornerRainbow from '../components/colors/CornerRainbow.jsx'
import DayCard from '../components/colors/DayCard.jsx'
import Highlight from '../components/colors/Highlight.jsx'
import SideNotes from '../components/colors/SideNotes.jsx'
import WhyCards from '../components/colors/WhyCards.jsx'
import '../components/colors/SkyColors.css'



// PAGE

export function SkyColorsView({ place, isSample, status, days, updated, advanced, onRetry }) {
  const where = place.region ? `${place.name}, ${place.region}` : place.name

  return (
    <main className="colors-page">
      <title>Sky colors | Starling</title>
      <ColorsDefs />
      <CornerRainbow />

      <div className="inner">
        <ToolTitle>Sky colors</ToolTitle>
        <p className="colors-intro">Colorful sunsets, rainbows, moonbows and halos: here’s when to look!</p>
        <p className="colors-place">{where}{isSample && ' (sample)'} · {days[0].weekday} to {days.at(-1).weekday}</p>



        {/* HIGHLIGHT */}

        <Highlight pick={status === 'ready' ? pickHighlight(days) : null} status={status} days={days} onRetry={onRetry} />



        {/* DAYS */}

        <div className="colors-main">
          <div className="days">
            {days.map((day, index) => <DayCard key={day.key} day={day} index={index} advanced={advanced} status={status} />)}
          </div>

          <SideNotes updated={status === 'ready' ? updated : null} timeZone={place.timeZone} />
        </div>



        {/* WHY IT HAPPENS */}

        <WhyCards />

        <p className="colors-credit"><a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a> · Sun and Moon positions by Astronomy Engine</p>
      </div>
    </main>
  )
}



// DATA

function SkyColors() {
  const { place, isSample } = usePlace()
  const { mode } = useSettings()
  const [refresh, setRefresh] = useState(0)
  const { status, days, updated } = useSkyColors(place, refresh)

  return <SkyColorsView place={place} isSample={isSample} status={status} days={days} updated={updated} advanced={mode === 'advanced'} onRetry={() => setRefresh(count => count + 1)} />
}

export default SkyColors
