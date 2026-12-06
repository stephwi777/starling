import { BookScene, ElevatorScene, GalaxyScene, OrbitScene } from './ShelfScenes.jsx'



// SHELF

export const SHELF = [
  {
    title: 'Play with space',
    Scene: ElevatorScene,
    picks: [
      { title: 'Space Elevator', line: 'Ride from the ground to the edge of space, one floor at a time.', tag: '5 min', href: 'https://neal.fun/space-elevator/' },
      { title: 'If the Moon Were Only 1 Pixel', line: 'Scroll across the solar system drawn to true scale. It’s a long way!', tag: '10 min', href: 'https://www.joshworth.com/dev/pixelspace/pixelspace_solarsystem.html' },
      { title: 'Scale of the Universe', line: 'Zoom from the tiniest things there are to the whole universe.', tag: '5 min', href: 'https://scaleofuniverse.com/en' },
    ],
  },
  {
    title: 'Fly through space',
    Scene: OrbitScene,
    picks: [
      { title: 'Eyes on the Solar System', line: 'Ride along with real NASA spacecraft in 3D, right in your browser.', tag: '3D', href: 'https://eyes.nasa.gov/apps/solar-system/' },
      { title: 'Eyes on Exoplanets', line: 'Visit thousands of planets circling other stars.', tag: '3D', href: 'https://eyes.nasa.gov/apps/exo/' },
      { title: 'Webb’s pictures', line: 'The sharpest pictures of deep space ever taken.', tag: 'Pictures', href: 'https://science.nasa.gov/mission/webb/multimedia/images/' },
    ],
  },
  {
    title: 'Help real scientists',
    Scene: GalaxyScene,
    picks: [
      { title: 'Galaxy Zoo', line: 'Sort galaxies by shape for real research. No experience needed!', tag: 'Real science', href: 'https://www.zooniverse.org/projects/zookeeper/galaxy-zoo' },
      { title: 'Globe at Night', line: 'Count the stars from your yard to help map light pollution.', tag: 'Tonight', href: 'https://globeatnight.org/' },
      { title: 'NASA citizen science', line: 'Dozens more ways to help NASA, no science degree needed.', tag: 'Real science', href: 'https://science.nasa.gov/citizen-science/' },
    ],
  },
  {
    title: 'Read and watch',
    Scene: BookScene,
    picks: [
      { title: 'NASA Space Place', line: 'Games, crafts and short reads for kids (and grown-ups).', tag: 'Kid-friendly', href: 'https://spaceplace.nasa.gov/' },
      { title: 'Crash Course Astronomy', line: 'Short, lively videos that cover the whole sky.', tag: 'Videos', href: 'https://thecrashcourse.com/topic/astronomy/' },
      { title: 'OpenStax Astronomy', line: 'A whole astronomy textbook by experts, free to read.', tag: 'Free book', href: 'https://openstax.org/details/books/astronomy-2e' },
    ],
  },
]
