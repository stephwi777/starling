import { describe, expect, it } from 'vitest'
import { START, photoReducer } from './flow.js'



// FLOW

function run(actions, state = START) {
  return actions.reduce(photoReducer, state)
}

describe('photoReducer', () => {
  const photo = { url: 'blob:one' }

  it('follows the happy path', () => {
    let state = run([{ type: 'choose', photo }])
    expect(state.screen).toBe('ask')
    expect(state.photo).toBe(photo)

    state = run([{ type: 'send' }], state)
    expect(state.screen).toBe('wait')
    expect(state.step).toBe(0)

    state = run([{ type: 'ticket', ticket: 'a' }], state)
    expect(state.step).toBe(1)

    state = run([{ type: 'progress', step: 2 }], state)
    expect(state.step).toBe(2)

    state = run([{ type: 'done', answer: { ok: true } }], state)
    expect(state.screen).toBe('result')
    expect(state.answer).toEqual({ ok: true })

    expect(run([{ type: 'again' }], state).screen).toBe('start')
  })

  it('ignores a late answer after stop', () => {
    const state = run([
      { type: 'choose', photo },
      { type: 'send' },
      { type: 'ticket', ticket: 'a' },
      { type: 'stop' },
      { type: 'done', answer: {} },
    ])

    expect(state.screen).toBe('start')
  })

  it('ignores a ticket that does not match', () => {
    const state = run([
      { type: 'choose', photo },
      { type: 'send' },
      { type: 'ticket', ticket: 'a' },
      { type: 'ticket', ticket: 'b' },
      { type: 'progress', ticket: 'b', step: 2 },
    ])

    expect(state.ticket).toBe('a')
    expect(state.step).toBe(1)
  })

  it('clears the photo on cancel', () => {
    const state = run([{ type: 'choose', photo }, { type: 'cancel' }])

    expect(state.screen).toBe('start')
    expect(state.photo).toBeNull()
  })

  it('shows a failure with its reason', () => {
    const state = run([{ type: 'choose', photo }, { type: 'send' }, { type: 'fail', reason: 'nomatch' }])

    expect(state.screen).toBe('fail')
    expect(state.reason).toBe('nomatch')
  })

  it('opens a sample', () => {
    const sample = { id: 'orion', answer: { wcs: {} } }
    const state = run([{ type: 'sample', sample }])

    expect(state.screen).toBe('result')
    expect(state.answer).toBe(sample.answer)
  })
})
