import { describe, expect, it } from 'vitest'
import { START, afterCheck, photoReducer } from './flow.js'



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



// CHECKS

const BAD = { ok: false, status: 502, body: { reason: 'busy' } }
const GONE = { ok: false, status: 404, body: { reason: 'unknown' } }
const OFFLINE = { ok: false, status: 0, body: { reason: 'offline' } }
const MATCHING = { ok: true, status: 200, body: { step: 'matching' } }
const DONE = { ok: true, status: 200, body: { step: 'done', answer: { ok: true } } }

function checkAll(replies) {
  let state = run([{ type: 'choose', photo: { url: 'blob:one' } }, { type: 'send' }, { type: 'ticket', ticket: 'a' }])
  let misses = 0
  let checks = 0

  for (const reply of replies) {
    const next = afterCheck(reply, 'a', misses)
    checks += 1

    if (next.action) state = photoReducer(state, next.action)
    if (next.misses === undefined) break
    misses = next.misses
  }

  return { state, checks }
}

describe('afterCheck', () => {
  it('keeps waiting after two failed checks and then finishes', () => {
    const { state, checks } = checkAll([BAD, BAD, DONE])

    expect(checks).toBe(3)
    expect(state.screen).toBe('result')
    expect(state.answer).toEqual({ ok: true })
  })

  it('fails after three failed checks in a row', () => {
    const { state, checks } = checkAll([BAD, BAD, BAD, DONE])

    expect(checks).toBe(3)
    expect(state.screen).toBe('fail')
    expect(state.reason).toBe('busy')
  })

  it('starts counting again after a good reply', () => {
    const { state, checks } = checkAll([BAD, BAD, MATCHING, BAD, BAD, DONE])

    expect(checks).toBe(6)
    expect(state.screen).toBe('result')
  })

  it('fails at once when the ticket is gone', () => {
    const { state, checks } = checkAll([GONE, DONE])

    expect(checks).toBe(1)
    expect(state.screen).toBe('fail')
    expect(state.reason).toBe('busy')
  })

  it('says offline when the last three checks could not connect', () => {
    expect(checkAll([OFFLINE, OFFLINE, OFFLINE]).state.reason).toBe('offline')
  })

  it('shows the step while matching', () => {
    expect(checkAll([MATCHING]).state.step).toBe(2)
  })

  it('passes a failed match on', () => {
    const { state } = checkAll([{ ok: true, status: 200, body: { step: 'failed', reason: 'nomatch' } }])

    expect(state.reason).toBe('nomatch')
  })
})
