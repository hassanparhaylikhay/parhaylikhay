// Play-through of "Vectors on diagrams": a finger along the lines of a diagram with the working written after it, against an arrow, the same vector on the opposite side, any way across a net, part of a line, a line that has to be found first, and six exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** A wrong place tapped first, with the note it should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re, ms] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(ms ?? 500) } await c.solve(id) }
/** A wrong option first, and what is said about it. */
const picks = (k, re) => async (c, id) => { await c.pick(k); await c.noteLike(re, id); await sleep(400); await c.solve(id) }
playNumber("vectors-on-diagrams", "play-routes", {
  "r-ab": slips(["a+b", /Check the sign of/], ["a-b", /takes you from/]),
  "s-other": picks(0, /opposite/),
  "s-sum": slips(["3a+b", /against the arrow/], ["2a+b", /at the start/]),
  "h-mid": picks(1, /twice as long/),
  "h-frac": slips(["2\n1", /whole line/], ["1\n3", /longer piece/]),
  "h-ap": slips(["1/3b", /one part/], ["b/2", /Check how much|parts out of/]),
  "h-bp": slips(["1/3b", /against the arrow/], ["-2/3b", /sign is right/]),
  "l-ab": slips(["a+b", /against the arrow/]),
  "l-am": slips(["1/2b-a", /Halve both/], ["b-a", /only halfway/]),
  "l-om": slips(["1/2b", /leaves some/], ["a+1/2b", /as well/]),
  "x1-pq": slips(["3a+2b", /changes both signs/], ["5a+2b", /added/]),
  "x2-pq": slips(["p+q", /against the arrow/]),
  "x2-os": slips(["1/2q", /some/]),
  "x2-sr": slips(["5/6q-1/2p", /against the arrow/]),
  "x3-parts": picks(0, /together/),
  "x3-or": slips(["3/2c", /starts at/], ["5c", /divide/]),
  "x3-cq": slips(["3a+3/2c", /parts/], ["4a+5/2c", /Begin at/]),
  "x3-area": slips(["10\n1", /comes first/], ["1\n4", /only one of them/]),
  "x4-ac": slips(["a+c", /against the arrow/]),
  "x4-mark": taps([[2, 1], /on the line/], [[3, 4.17], /too near/]),
  "x4-mark2": taps([[4.6, 5], /longer part/]),
  "x4-x": slips(["1/2c-1/2a", /Begin at/]),
  "x4-yx": slips(["1/2a+1/6c", /from/]),
  "x5-oc": slips(["3p+q", /parts/]),
  "x5-ax": slips(["3p+q", /only part of/], ["3p+2/5q", /longer part/]),
  "x5-ex": slips(["4p+2/5q", /goes down/]),
  "x6-ox": slips(["2a-1/2b", /Begin at/], ["2a+3/2b", /against the arrow/]),
  "c1": slips(["3a-2b", /both signs/]),
  "c2": slips(["a+1/2c", /goes back/]),
  "c3": slips(["2/3p+1/3q", /Count all/]),
})
