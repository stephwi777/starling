import SkyIcon from '../sky-icons/SkyIcon.jsx'
import { iconSize } from './iconImages.js'



// PLANET ZOOM

function PlanetZoom({ item, x, y, radiusPx, moonAngle }) {
  const half = iconSize(item.object, radiusPx)

  return (
    <div className="planet-zoom" style={{ left: x - half, top: y - half, width: half * 2, height: half * 2 }} aria-hidden="true">
      <SkyIcon object={item.object} moonAngle={moonAngle} />
    </div>
  )
}

export default PlanetZoom
