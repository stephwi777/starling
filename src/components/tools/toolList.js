import PrintablesScene from '../printables/PrintablesScene.jsx'
import MoonMapScene from './MoonMapScene.jsx'
import AuroraScene from './AuroraScene.jsx'
import SunScene from './SunScene.jsx'
import DomeScene from './DomeScene.jsx'
import SkyColorsScene from './SkyColorsScene.jsx'
import AlmanacScene from './AlmanacScene.jsx'
import SolarSystemScene from './SolarSystemScene.jsx'
import PhoneScene from './PhoneScene.jsx'
import PassesScene from './PassesScene.jsx'
import PhotoScene from './PhotoScene.jsx'
import MapScene from './MapScene.jsx'



// TOOLS

function tool(id, title, line, to = `/tools/${id}`) {
  return { id, title, line, to, ready: false, Scene: null }
}



// GROUPS

export const TOOL_GROUPS = [
  {
    id: 'find',
    title: 'Find your way around the sky',
    tools: [
      { ...tool('dome', 'Star dome', 'Find your way around tonight’s sky.'), ready: true, Scene: DomeScene },
      { ...tool('phone', 'Phone sky view', 'Hold up your phone and see what you’re looking at.'), Scene: PhoneScene },
      { ...tool('photo', 'Photo star finder', 'Share a night photo and we’ll name what’s in it.'), ready: true, Scene: PhotoScene },
      { ...tool('solar-system', 'Solar system view', 'See where the planets are around the Sun.'), ready: true, Scene: SolarSystemScene },
    ],
  },
  {
    id: 'catch',
    title: 'Catch something special',
    tools: [
      { ...tool('passes', 'Space station passes', 'See when the station flies over you!'), ready: true, Scene: PassesScene },
      { ...tool('aurora', 'Aurora', 'Could you catch an aurora tonight?'), ready: true, Scene: AuroraScene },
      { ...tool('sky-colors', 'Sky colors', 'Sunsets, rainbows, moonbows and halos: here’s when to look!'), ready: true, Scene: SkyColorsScene },
    ],
  },
  {
    id: 'plan',
    title: 'Plan your night out',
    tools: [
      { ...tool('map', 'Sky map', 'Dark places, light pollution, clouds and the aurora on one map.', '/map'), ready: true, Scene: MapScene },
      { ...tool('almanac', 'Almanac', 'Rise, set and twilight times for any date.'), ready: true, Scene: AlmanacScene },
      { ...tool('printables', 'Printable charts', 'Star wheels and finder charts to print and take outside.'), ready: true, Scene: PrintablesScene },
    ],
  },
  {
    id: 'closer',
    title: 'Look closer',
    tools: [
      { ...tool('moon-map', 'Moon map', 'Seas and craters you can spot with binoculars.'), ready: true, Scene: MoonMapScene },
      { ...tool('sun', 'The Sun today', 'Today’s sunspots and flares, straight from NASA!'), ready: true, Scene: SunScene },
    ],
  },
]

export const TOOLS = TOOL_GROUPS.flatMap(group => group.tools)
