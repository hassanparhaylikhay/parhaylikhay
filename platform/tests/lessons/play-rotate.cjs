// Play-through of "Rotations": the paper turned about a pin, the still point found, a clock's face for the direction, points and shapes turned step by step, tracing paper with an arrow on it, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A whole wrong image tapped, then its note. */
const drawn = (pts, re) => async (c, id) => { for (const [x, y] of pts) { await c.tapGraphAt(x, y); await sleep(160) } await sleep(700); await c.noteLike(re, id); await sleep(900); await c.solve(id) }
playNumber("rotations", "play-rotate", {
  "r-find": taps([[-3, 3], /moves when the paper turns/]),
  "r-which": async (c, id) => { await c.tapGraphAt(-3.4, -1.7); await c.noteLike(/half a turn/, "P"); await sleep(5200); await c.tapGraphAt(-1.7, 3.3); await c.noteLike(/anticlockwise/, "R"); await sleep(5200); await c.solve(id) },
  "p-up": taps([[-3, 0], /That is anticlockwise/], [[2, 0], /not as far/]),
  "p-r": async (c, id) => { await c.pick(0); await c.noteLike(/anticlockwise/, id); await c.solve(id) },
  "p-u": async (c, id) => { await c.pick(2); await c.noteLike(/half a turn/, id); await c.solve(id) },
  "p-own": taps([[-2, 4], /That is anticlockwise/], [[4, -2], /reflection/]),
  "p-acw": taps([[1, -3], /That is clockwise/]),
  "p-cen": taps([[3, -4], /about the origin/]),
  "p-half": taps([[-1, 3], /quarter turn/]),
  "s-one": taps([[-1, 1], /anticlockwise|reflection/]),
  "s-own": drawn([[2, -1], [2, -4], [4, -4]], /That is clockwise/),
  "s-half": drawn([[-1, -2], [-4, -2], [-1, -4]], /about the origin/),
  "e-which": async (c, id) => { await c.pick(0); await c.noteLike(/clockwise/, id); await c.solve(id) },
  "x1-c": taps([[1, 2], /two axes cross/]),
  "x2-c": taps([[0, 0], /We want/]),
  "x3-b": drawn([[4, 2], [3, 2], [4, 5]], /reflection/),
  "x4-b": drawn([[2, -1], [3, -1], [3, -3], [2, -2]], /about the origin/),
  "x5-c": slips(["0\n3", /the image of A/], ["1\n8", /anticlockwise/]),
  "c1": drawn([[2, 0], [2, -3], [4, -3]], /about the origin/),
  "c2": drawn([[-2, -1], [-5, -1], [-2, -3]], /about the origin/),
  "c3": slips(["1\n-4", /That is clockwise/]),
})
