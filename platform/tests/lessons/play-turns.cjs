// Play-through of "Describing rotations": the angle from the paper and from one side, the centre found by dragging the pin and by lines of equal distance, rotations described, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
playNumber("describing-rotations", "play-turns", {
  "h-side": async (c, id) => { await c.pick(0); await c.noteLike(/goes down next/, id); await sleep(300); await c.pick(2); await c.noteLike(/point left/, id); await c.solve(id) },
  "h-own": async (c, id) => { await c.pick(0); await c.noteLike(/straight up and down/, id); await c.solve(id) },
  "c-cross": taps([[1, 2], /only one of the lines/], [[3, 3], /both dashed lines/]),
  "c-half": taps([[0, 0], /all three lines cross/]),
  // a wrong kind, a wrong angle and a wrong centre: each is acted out, and the right parts stay
  "d-one": async (c, id) => {
    await c.pick(1); await c.noteLike(/turn/, id); await sleep(600)
    await c.pick(2); await sleep(1600)
    await c.pick(0); await c.noteLike(/points this way/, id); await sleep(5400)
    await c.pick(1); await sleep(1600)
    await c.tapGraphAt(1, 1); await c.noteLike(/wrong place/, id); await sleep(5600)
    await c.solve(id)
  },
  "x4-a": async (c, id) => { await c.pick(0); await c.noteLike(/points a different way/, id); await sleep(500); await c.solve(id) },
  "c1": slips(["0\n0", /doesn't land on B/]),
})
