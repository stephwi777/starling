import { STEP_ALPHAS, STEP_COLORS } from './lightSteps.js'
import { paletteFor, toRed } from './baseStyle.js'



// SWATCH

export function swatch(step, light) {
  const land = paletteFor(light).land

  if (!STEP_COLORS[step]) return land

  const color = light === 'red' ? toRed(STEP_COLORS[step]) : STEP_COLORS[step]

  return `color-mix(in srgb, ${color} ${Math.round((STEP_ALPHAS[step] / 255) * 100)}%, ${land})`
}
