// CONSTELLATION ART
// Antique engravings from Sidney Hall's Urania's Mirror (1825), public domain, via Wikimedia Commons.

const FOLDER = () => `${import.meta.env.BASE_URL}constellations/`
const CREDIT = 'Sidney Hall, Urania’s Mirror (1825)'

const CONSTELLATION_ART = {
  Orion: { src: `${FOLDER()}orion.jpg`, credit: CREDIT },
  Auriga: { src: `${FOLDER()}auriga.jpg`, credit: CREDIT },
  Gemini: { src: `${FOLDER()}gemini.jpg`, credit: CREDIT },
  Leo: { src: `${FOLDER()}leo.jpg`, credit: CREDIT },
  'Ursa Major': { src: `${FOLDER()}ursa-major.jpg`, credit: CREDIT },
  Scorpius: { src: `${FOLDER()}scorpius.jpg`, credit: CREDIT },
  Lyra: { src: `${FOLDER()}cygnus-lyra.jpg`, credit: `${CREDIT}, shared plate with Cygnus` },
  Sagittarius: { src: `${FOLDER()}sagittarius.png`, credit: CREDIT },
  Cygnus: { src: `${FOLDER()}cygnus-lyra.jpg`, credit: `${CREDIT}, shared plate with Lyra` },
  Pegasus: { src: `${FOLDER()}pegasus.jpg`, credit: CREDIT },
  Cassiopeia: { src: `${FOLDER()}cassiopeia.jpg`, credit: CREDIT },
  Taurus: { src: `${FOLDER()}taurus.jpg`, credit: CREDIT },
}

const ASTERISM_PARENTS = { 'Big Dipper': 'Ursa Major', 'Great Square': 'Pegasus' }

export function artFor(name) {
  return CONSTELLATION_ART[ASTERISM_PARENTS[name] ?? name] ?? null
}
