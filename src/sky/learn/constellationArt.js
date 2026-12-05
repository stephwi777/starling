// CONSTELLATION ART

const CONSTELLATION_ART = {
  Taurus: { src: `${import.meta.env.BASE_URL}constellations/taurus.jpg`, credit: 'Sidney Hall, Urania’s Mirror (1825)' },
}

export function artFor(name) {
  return CONSTELLATION_ART[name] ?? null
}
