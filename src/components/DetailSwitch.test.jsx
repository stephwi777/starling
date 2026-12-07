import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { SettingsContext } from '../settings/useSettings.js'
import DetailSwitch from './DetailSwitch.jsx'



// HELPERS

function render(mode) {
  return renderToStaticMarkup(
    <SettingsContext value={{ mode, setMode: () => {} }}>
      <DetailSwitch />
    </SettingsContext>,
  )
}



// TESTS

test('Show details is on when the site is in Advanced mode', () => {
  expect(render('advanced')).toContain('aria-checked="true"')
  expect(render('hobbyist')).toContain('aria-checked="false"')
  expect(render('hobbyist')).toContain('Show details')
})
