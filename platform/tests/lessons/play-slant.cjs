// Play-through of "Slanted mirror lines": the lines y = x and y = −x found by tapping points, the paper folded over them, a point dragged about to see its numbers swap, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A whole wrong image tapped, then its note. */
const drawn = (pts, re) => async (c, id) => { for (const [x, y] of pts) { await c.tapGraphAt(x, y); await sleep(160) } await sleep(700); await c.noteLike(re, id); await sleep(900); await c.solve(id) }
playNumber("slanted-mirror-lines", "play-slant", {
  "l-find": taps([[2, 3], /want them to be the same/]),
  "l-count": slips(["6", /all the way from ring to ring/]),
  "l-one": taps([[4, 0], /straight across the squares/], [[0, 4], /y = -x|other sign|-x/]),
  "l-own": drawn([[-3, -3], [-2, -2], [-4, -4]], /diagonals|corner/),
  "s-ask": slips(["-5\n3", /changed the signs too/]),
  "n-find": taps([[3, 3], /same sign/], [[3, 1], /should be/]),
  "n-which": async (c, id) => { await c.tapGraphAt(3, 3); await c.noteLike(/it is y = x/, id); await sleep(400); await c.solve(id) },
  "n-ask": slips(["-1\n3", /change both signs/], ["-3\n1", /swap places too/]),
  "n-own": drawn([[1, 1], [4, 1], [4, 3]], /y = x/),
  "t-one": async (c, id) => { await c.pick(1); await sleep(1400); await c.pick(3); await c.noteLike(/lands here/, id); await sleep(5600); await c.solve(id) },
  "x1-line": async (c, id) => { await c.tapGraphAt(-2, 2); await c.noteLike(/signs are different/, id); await sleep(300); await c.solve(id) },
  "x3-b": drawn([[2, 1], [3, 1], [3, 3]], /y = x/),
  "x5-a": slips(["1\n2", /signs change too/]),
  "c3": slips(["2\n5", /signs change too/]),
})
