// Play-through of "Enlargements": a shape pulled out along the light, its sides and scale factor, the centre, images drawn by counting, a scale factor of a half, the area, the centre found with a ruler, and six exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A whole drawing that is wrong, corner by corner, with the note it should bring. */
const draws = (pts, re) => async (c, id) => { for (const [x, y] of pts) { await c.tapGraphAt(x, y); await sleep(300) } await sleep(600); await c.noteLike(re, id); await sleep(700); await c.solve(id) }
playNumber("enlargements", "play-enlarge", {
  "g-fac": slips(["4", /how much longer/], ["9", /times the area/]),
  "g-which": taps([[-2, -2.7], /longer across/], [[3.6, -3.5], /taller/]),
  "c-find": taps([[0, 0], /until all three meet/]),
  "c-tap": taps([[-6, 3], /counted on from the corner/], [[2, -1], /other side of the centre/]),
  "c-cen": taps([[-2, 1], /times as far from the centre/], [[0, 0], /not on the line/]),
  "d-one": taps([[-2, 2], /counted on from the corner/]),
  "d-own": draws([[-1, 2], [3, 2], [3, 4]], /right size/),
  "h-tap": taps([[3, 2], /not on the line/]),
  "h-own": draws([[1, 1], [2, 1], [2, 3]], /right size/),
  "h-fac": slips(["3", /That takes B to A/], ["0.33", /not exact/]),
  "a-fit": async (c, id) => { await c.pick(0); await c.noteLike(/bottom half/, id); await c.solve(id) },
  "a-three": slips(["6", /3 times as tall/], ["9", /how many of A/]),
  "t-join": taps([[2, -1], /different corner/]),
  // a wrong kind, a wrong scale factor and a wrong centre
  "t-one": async (c, id) => {
    await c.pick(0); await c.noteLike(/not the same size/, id); await sleep(600)
    await c.pick(3); await sleep(1600)
    await c.slip("9", /times the area/)
    await c.solve(id)
  },
  "x4-c": draws([[-1, -2], [5, -2], [-1, 1]], /right size/),
  "x5-side": taps([[-1, 5.6], /straight up/]),
  "x5-a": slips(["2", /cut off/]),
  "x5-ii": slips(["4.5", /squared/]),
  "x6-k": slips(["9", /squared/]),
  "c3": slips(["6\n4", /origin/]),
})
