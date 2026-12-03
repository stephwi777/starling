// BANDS

export const BANDS = [
  { id: 'day', name: 'Day', color: 'var(--sky-day)' },
  { id: 'civil', name: 'Civil twilight', color: 'var(--sky-civil)' },
  { id: 'nautical', name: 'Nautical twilight', color: 'var(--sky-nautical)' },
  { id: 'astro', name: 'Astronomical twilight', color: 'var(--sky-astro)' },
  { id: 'night', name: 'Night', color: 'var(--sky-night)' },
]

export const BAND_COLOR = Object.fromEntries(BANDS.map(band => [band.id, band.color]))
