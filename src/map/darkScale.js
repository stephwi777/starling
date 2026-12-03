// SETTINGS

export const DARK = 4

export const STEPS = [
  { step: 1, word: 'Darkest', milkyWay: 'Stunning', stars: 'Over 5,000', range: '21.99 and darker', bortle: 1 },
  { step: 2, word: 'Very dark', milkyWay: 'Stunning', stars: 'About 4,000', range: '21.89–21.99', bortle: 2 },
  { step: 3, word: 'Dark', milkyWay: 'Easy to see', stars: 'About 2,500', range: '21.69–21.89', bortle: 3 },
  { step: 4, word: 'Fairly dark', milkyWay: 'Easy to see', stars: 'About 1,500', range: '20.49–21.69', bortle: 4 },
  { step: 5, word: 'In between', milkyWay: 'Faint', stars: 'About 1,000', range: '19.50–20.49', bortle: 5 },
  { step: 6, word: 'Suburban', milkyWay: 'Very faint', stars: 'About 600', range: '18.94–19.50', bortle: 6 },
  { step: 7, word: 'Bright', milkyWay: 'Not visible', stars: 'About 400', range: '18.38–18.94', bortle: 7 },
  { step: 8, word: 'City', milkyWay: 'Not visible', stars: 'About 200', range: '17.80–18.38', bortle: 8 },
  { step: 9, word: 'Very bright', milkyWay: 'Not visible', stars: 'Under 100', range: 'brighter than 17.80', bortle: 9 },
]

const HOW_BRIGHT = { 5: 'somewhat bright', 6: 'bright', 7: 'bright', 8: 'bright', 9: 'very bright' }
const MILKY_WAY = { 5: 'only a faint Milky Way', 6: 'only a very faint Milky Way', 7: 'no Milky Way', 8: 'no Milky Way', 9: 'no Milky Way' }



// FACTS

export function skyFacts(step) {
  return STEPS.find(entry => entry.step === step) ?? null
}

export function advancedLine(step) {
  const facts = skyFacts(step)

  return facts ? `${facts.range} mag/arcsec² · about Bortle ${facts.bortle}` : null
}



// HOME SKY

export function homeSkyLine(name, step) {
  const facts = skyFacts(step)

  if (!facts) return null
  if (step <= DARK) return `Your sky is already dark (${step} of 9)! The Milky Way should be easy to see from home.`

  const stars = step === 9 ? 'fewer than 100' : facts.stars.toLowerCase()

  return `Your sky in ${name} is ${HOW_BRIGHT[step]} (${step} of 9), so you’ll see ${stars} stars and ${MILKY_WAY[step]}.`
}
