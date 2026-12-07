// DEFAULTS

export const DEFAULT_SETTINGS = {
  mode: 'hobbyist',
  gear: 3,
  light: 'normal',
  still: false,
}

const STORAGE_KEY = 'starling.settings'
const OLD_STILL_KEY = 'starling-still'
const VERSION = 1
const MODES = ['hobbyist', 'advanced']
const GEARS = [1, 2, 3]
const LIGHTS = ['normal', 'red']



// HELPERS

function isSettings(settings) {
  return (
    MODES.includes(settings?.mode) &&
    GEARS.includes(settings.gear) &&
    LIGHTS.includes(settings.light) &&
    [undefined, true, false].includes(settings.still)
  )
}

function oldStill(storage) {
  return storage.getItem(OLD_STILL_KEY) === 'yes'
}



// STORAGE

export function loadSettings(storage) {
  const store = storage ?? globalThis.localStorage

  try {
    const saved = JSON.parse(store.getItem(STORAGE_KEY))

    if (saved?.version !== VERSION || !isSettings(saved.settings)) {
      return { ...DEFAULT_SETTINGS, still: oldStill(store) }
    }

    const { mode, gear, light, still } = saved.settings

    return { mode, gear, light, still: still ?? oldStill(store) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, settings }))
  } catch {
    return
  }
}
