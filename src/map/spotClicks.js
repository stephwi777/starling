// SETTINGS

const WAIT = 250
const SKIP = 500



// CLICKS

export function spotClicks(open) {
  let waiting = null
  let skipped = -Infinity

  function cancel() {
    clearTimeout(waiting)
    waiting = null
  }

  return {
    click(where) {
      cancel()

      if (Date.now() - skipped < SKIP) {
        skipped = -Infinity
        return
      }

      waiting = setTimeout(() => {
        waiting = null
        open(where)
      }, WAIT)
    },
    doubleClick: cancel,
    skip() {
      skipped = Date.now()
    },
    stop: cancel,
  }
}
