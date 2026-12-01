// PRESETS

export const GEAR_PRESETS = [
  { id: 'b735', name: 'Binoculars 7×35', kind: 'binoculars', power: 7, field: 8 },
  { id: 'b1050', name: 'Binoculars 10×50', kind: 'binoculars', power: 10, field: 6.5 },
  { id: 'b1570', name: 'Binoculars 15×70', kind: 'binoculars', power: 15, field: 4.4 },
]

const MOON_WIDTH = 0.5



// TELESCOPE

export function telescope({ focal, eyepiece, apparent = 52 }) {
  const power = focal / eyepiece

  return {
    id: `t-${focal}-${eyepiece}-${apparent}`,
    name: `Telescope ${focal}mm + ${eyepiece}mm`,
    kind: 'telescope',
    power,
    field: apparent / power,
  }
}



// WORDS

export function gearLine(setup) {
  const moons = Math.max(1, Math.round(setup.field / MOON_WIDTH))
  const widths = moons === 1 ? 'Moon-width' : 'Moon-widths'

  return `${Math.round(setup.power)}× · shows about ${setup.field.toFixed(1)}° of sky, ${moons} ${widths}`
}
