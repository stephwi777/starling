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
