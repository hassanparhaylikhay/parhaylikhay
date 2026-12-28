// Play-through of "Negative enlargements": a shape pulled through the light, one point and its vector, images drawn, the sign and the size of the scale factor, the centre between the shapes, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A whole drawing that is wrong, corner by corner, with the note it should bring. */
const draws = (pts, re) => async (c, id) => { for (const [x, y] of pts) { await c.tapGraphAt(x, y); await sleep(300) } await sleep(600); await c.noteLike(re, id); await sleep(700); await c.solve(id) }
playNumber("negative-enlargements", "play-neggrow", {
  "p-vec": slips(["6\n-2", /minus sign too/], ["-6\n-2", /What sign/]),
  "p-tap": taps([[2, 4], /other side of the centre/], [[-1, -2], /times as far/]),
  "p-half": taps([[2, -1], /other side of the centre/]),
  "d-one": taps([[2, -1], /times as far/]),
  "d-own": draws([[-2, 1], [0, 1], [0, 2]], /other side of the centre/),
  "f-sign": async (c, id) => { await c.pick(0); await c.noteLike(/same way up/, id); await c.solve(id) },
  "f-num": slips(["2", /what sign/]),
  "f-half": slips(["-2", /That takes B to A/]),
  "t-join": taps([[-6, 0], /different corner/]),
  // the sign left off, then a wrong centre
  "t-one": async (c, id) => {
    await c.pick(3); await sleep(1600)
    await c.slip("3", /upside down/)
    await c.solve(id)
  },
  "x4-c": draws([[-5, 0], [-3, 0], [-5, 6]], /other side of the centre/),
  "c3": slips(["6\n3", /other side of the centre/]),
})
