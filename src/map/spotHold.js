// SETTINGS

export const CHECKING = 'Checking…'
export const HOLD = 600



// HOLD

export function spotOnShow({ latest, held, waited }) {
  const ready = latest.step !== undefined && latest.clouds !== CHECKING

  return ready || waited || !held ? latest : held
}
