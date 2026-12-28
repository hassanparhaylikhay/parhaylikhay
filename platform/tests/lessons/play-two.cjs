// Play-through of "Two transformations": one after the other, the same two in the other order, RM(A) read from the letter next to A, two moves found again as one, a move undone, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** A whole wrong image tapped, then its note. */
const drawn = (pts, re) => async (c, id) => { for (const [x, y] of pts) { await c.tapGraphAt(x, y); await sleep(160) } await sleep(700); await c.noteLike(re, id); await sleep(900); await c.solve(id) }
/** Wrong places tapped one at a time, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
/** A wrong option first, and what is said about it. */
const picks = (k, re) => async (c, id) => { await c.pick(k); await c.noteLike(re, id); await sleep(400); await c.solve(id) }
playNumber("two-transformations", "play-two", {
  "a-one": drawn([[1, -1], [4, -1], [4, -3]], /in the .?x/),
  "a-two": drawn([[-1, -1], [-4, -1], [-4, -3]], /That is .*A.* turned/),
  "n-first": picks(0, /next to/),
  "s-vec": slips(["4\n0", /how far apart/]),
  "s-turn": picks(1, /without flipping/),
  "b-slide": drawn([[2, -3], [4, -3], [4, 0]], /goes forward/),
  "b-turn": picks(0, /further round/),
  "b-flip": picks(1, /below/),
  "x1-b": taps([[-4, 3], /in the .?x/]),
  "x2-first": picks(1, /next to/),
  "x2-m": taps([[-3, 2], /dashed line/]),
  "x2-r": taps([[2, -1], /quarter turn/]),
  "x3-m": drawn([[1, 5], [1, 4], [3, 4]], /goes first/),
  "x3-r": drawn([[1, 5], [1, 4], [3, 4]], /you have just drawn/),
  "x4-c": taps([[-2, -1], /going back is/]),
  "x5-a": slips(["4", /area/], ["0.5", /takes/]),
  "x5-b": drawn([[0, 1], [3, 1], [3, 3]], /The centre is/),
  "c1": drawn([[-3, -2], [-1, -2], [-1, -4]], /goes first/),
  "c3": drawn([[3, -2], [5, -2], [5, 0]], /goes forward/),
})
