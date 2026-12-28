// Play-through of "Reflections": tracing paper folded over a mirror line, the mirror line and the corners pulled about, images drawn, mirror lines named and found, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A whole wrong image tapped, then its note. */
const drawn = (pts, re) => async (c, id) => { for (const [x, y] of pts) { await c.tapGraphAt(x, y); await sleep(160) } await sleep(700); await c.noteLike(re, id); await sleep(900); await c.solve(id) }
playNumber("reflections", "play-reflect", {
  "r-which": async (c, id) => { await c.tapGraphAt(3.7, -3.3); await c.noteLike(/slide to get to Q/, "Q"); await sleep(5200); await c.tapGraphAt(-1.7, -2); await c.noteLike(/turn to get to R/, "R"); await sleep(5200); await c.solve(id) },
  "d-count": slips(["1", /y-axis/]),
  "d-other": slips(["4", /all the way from A to B/]),
  "w-one": taps([[1, 1], /y-axis/], [[0, 0], /Count from the ring/]),
  "w-own": drawn([[-5, -1], [-2, 0], [-3, -3]], /x-axis/),
  "w-on": taps([[-3, 1], /How far is the ring/]),
  "w-cross": drawn([[-4, 0], [-1, 0], [-1, -4]], /x-axis/),
  "n-which": async (c, id) => { await c.tapGraphAt(-2, 3); await c.noteLike(/x is/, id); await sleep(300); await c.tapGraphAt(4, 2); await c.noteLike(/goes through 2/, id); await sleep(300); await c.solve(id) },
  "n-axis": async (c, id) => { await c.pick(0); await c.noteLike(/two points/, id); await c.solve(id) },
  "f-apart": slips(["2", /only half/]),
  "f-half": slips(["4", /all the way/]),
  "f-line": async (c, id) => { await c.pick(0); await c.noteLike(/straight up/, id); await sleep(5600); await c.pick(1); await sleep(1500); await c.slip("2", /halfway/); await sleep(5600); await c.solve(id) },
  "x1-i": async (c, id) => { await c.pick(0); await c.noteLike(/straight across/, id); await c.solve(id) },
  "x3-a": drawn([[-3, 0], [-3, -3], [-2, 0]], /y = 1/),
  "x5-a": async (c, id) => { await c.pick(2); await c.noteLike(/turn A any way/, id); await sleep(400); await c.solve(id) },
  "c3": slips(["-4\n1", /y-axis/]),
})
