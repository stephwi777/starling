import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { SettingsContext } from '../settings/useSettings.js'
import MotionToggle from './MotionToggle.jsx'



// HELPERS

function render(still) {
  return renderToStaticMarkup(
    <SettingsContext value={{ still, setStill: () => {} }}>
      <MotionToggle />
    </SettingsContext>
  )
}



// TESTS

test('the button reads the saved choice from the settings', () => {
  expect(render(false)).toContain('Pause animations')
  expect(render(true)).toContain('Play animations')
})
