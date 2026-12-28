// Play-through of "Describing transformations": the loose sheet of tracing paper made to fit, the four kinds told apart, what is missing from an answer, two moves found again as one, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong shapes tapped first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A wrong option first, and what is said about it. */
const picks = (k, re) => async (c, id) => { await c.pick(k); await c.noteLike(re, id); await sleep(400); await c.solve(id) }
playNumber("describing-transformations", "play-describe", {
  "w-e": taps([[5.3, -2.7], /same size/], [[-1.3, 2.4], /same size/]),
  "w-c": taps([[-1.3, 2.4], /if you turn it/], [[5.3, -2.7], /faces the same way/]),
  "w-d": taps([[2.4, -1.3], /flipped over/]),
  "m-turn": picks(1, /angle is there/),
  "m-flip": picks(1, /no centre/),
  "m-grow": picks(1, /doesn't turn/),
  "m-vec": slips(["5\n4", /./], ["4\n-5", /wrong way round/]),
  "x1-a": picks(2, /not the same size/),
  "x2-a": picks(1, /without flipping/),
  "x3-a": picks(2, /won't fit/),
  "x5-b": slips(["6\n-3", /other way/]),
})
