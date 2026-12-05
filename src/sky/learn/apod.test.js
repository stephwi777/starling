import { afterEach, expect, test, vi } from 'vitest'
import { apodUrl } from './apod.js'

afterEach(() => {
  vi.unstubAllEnvs()
})

test('uses the configured NASA API key when present', () => {
  vi.stubEnv('VITE_NASA_API_KEY', 'abc123')
  expect(apodUrl()).toBe('https://api.nasa.gov/planetary/apod?api_key=abc123')
})

test('falls back to DEMO_KEY when no key is configured', () => {
  vi.stubEnv('VITE_NASA_API_KEY', '')
  expect(apodUrl()).toBe('https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY')
})
