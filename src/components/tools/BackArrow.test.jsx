import { expect, test, vi } from 'vitest'
import { goBack, goesBack } from './BackArrow.jsx'



// HELPERS

function tap(previous) {
  const event = { preventDefault: vi.fn() }
  const navigate = vi.fn()

  goBack(event, navigate, previous)

  return { event, navigate }
}



// BACK

test('the arrow goes back in history only when the visitor came from Sky tools', () => {
  expect(goesBack('/tools')).toBe(true)
  expect(goesBack('/')).toBe(false)
  expect(goesBack(null)).toBe(false)
})

test('coming from Sky tools, a tap steps back in history so Tools reopens where the visitor was', () => {
  const { event, navigate } = tap('/tools')

  expect(event.preventDefault).toHaveBeenCalled()
  expect(navigate).toHaveBeenCalledWith(-1)
})

test('coming from anywhere else, a tap follows the link to Sky tools', () => {
  const { event, navigate } = tap('/')

  expect(event.preventDefault).not.toHaveBeenCalled()
  expect(navigate).not.toHaveBeenCalled()
})
