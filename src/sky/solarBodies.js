// BODIES

export const BODIES = [
  { name: 'Mercury', color: 'var(--mist)', years: 0.2408, year: '88 Earth days', fact: 'The smallest planet. Its days are hot enough to melt lead, its nights colder than Antarctica.' },
  { name: 'Venus', color: 'var(--meteor-gold)', years: 0.6152, year: '225 Earth days', fact: 'It spins backwards, so the Sun rises in the west there. Clouds of acid hide its surface.' },
  { name: 'Earth', color: 'var(--earth-sea)', years: 1, year: '365 days', fact: 'The only place we know of with oceans on the surface, and the only one with birds.' },
  { name: 'Mars', color: 'var(--mars)', years: 1.8808, year: '687 Earth days', fact: 'Home to Olympus Mons, a volcano almost three times as tall as Mount Everest.' },
  { name: 'Jupiter', color: 'var(--jupiter-belt)', years: 11.862, year: '12 Earth years', fact: 'Its Great Red Spot is a storm wider than Earth that has raged for at least 350 years.' },
  { name: 'Saturn', color: 'var(--bronze)', years: 29.457, year: '29 Earth years', fact: 'Its rings are mostly ice, some pieces as small as sand and some as big as houses.' },
  { name: 'Uranus', color: 'var(--uranus)', years: 84.011, year: '84 Earth years', fact: 'It rolls around the Sun on its side, so each pole gets 42 years of sunlight, then 42 of night.' },
  { name: 'Neptune', color: 'var(--neptune)', years: 164.79, year: '165 Earth years', fact: 'The windiest planet. Its storms blow faster than the speed of sound on Earth.' },
  { name: 'Pluto', color: 'var(--pluto)', years: 247.94, year: '248 Earth years', fact: 'A dwarf planet with a heart-shaped plain of nitrogen ice, seen up close by New Horizons in 2015.', dwarf: true },
]



// SHOWN

export function bodiesShown(real) {
  return BODIES.filter(body => real || !body.dwarf)
}
