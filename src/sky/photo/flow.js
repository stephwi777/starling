// SETTINGS

const STEPS = { waiting: 1, matching: 2 }
const MISSES_ALLOWED = 3



// START

export const START = {
  screen: 'start',
  photo: null,
  sample: null,
  step: 0,
  ticket: null,
  answer: null,
  reason: null,
}



// REDUCER

function isCurrent(state, action) {
  if (state.screen !== 'wait') return false

  return action.ticket === undefined || action.ticket === state.ticket
}

export function photoReducer(state, action) {
  switch (action.type) {
    case 'choose':
      return { ...START, screen: 'ask', photo: action.photo }

    case 'cancel':
    case 'stop':
    case 'again':
      return START

    case 'send':
      return { ...START, screen: 'wait', photo: state.photo }

    case 'ticket':
      if (state.screen !== 'wait' || state.ticket !== null) return state
      return { ...state, ticket: action.ticket, step: 1 }

    case 'progress':
      if (!isCurrent(state, action)) return state
      return { ...state, step: action.step }

    case 'done':
      if (!isCurrent(state, action)) return state
      return { ...state, screen: 'result', answer: action.answer }

    case 'fail':
      if (!isCurrent(state, action) && action.reason !== 'notphoto') return state
      return { ...state, screen: 'fail', reason: action.reason }

    case 'sample':
      return { ...START, screen: 'result', sample: action.sample, answer: action.sample.answer }

    default:
      return state
  }
}



// CHECKS

export function afterCheck(reply, ticket, misses) {
  const { ok, status, body } = reply

  if (status === 404) return { action: { type: 'fail', reason: 'busy' } }
  if (!ok && misses + 1 < MISSES_ALLOWED) return { misses: misses + 1 }
  if (!ok) return { action: { type: 'fail', reason: body.reason === 'offline' ? 'offline' : 'busy' } }
  if (body.step === 'done') return { action: { type: 'done', ticket, answer: body.answer } }
  if (body.step === 'failed') return { action: { type: 'fail', reason: body.reason } }

  return { action: { type: 'progress', ticket, step: STEPS[body.step] ?? 1 }, misses: 0 }
}
