// SETTINGS

export const LOADING = 'Loading…'
export const HOLD = 600



// HOLD

export function spotOnShow({ latest, held, waited }) {
  const ready = latest.step !== undefined && latest.clouds !== LOADING

  return ready || waited || !held ? latest : held
}
