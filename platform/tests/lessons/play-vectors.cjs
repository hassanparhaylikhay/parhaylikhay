// Play-through of "Vectors": an arrow pulled by its tip and slid about, one drawn with a finger, stretched and turned round, joined tip to start, its length from Pythagoras, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** A wrong shape or arrow tapped first, with the note it should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re, ms] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(ms ?? 500) } await c.solve(id) }
/** An arrow drawn with two taps (where it begins, where it ends), then the note it should bring. */
const drawn = (...pairs) => async (c, id) => { for (const [a, b, re] of pairs) { await c.tapGraphAt(...a); await sleep(300); await c.tapGraphAt(...b); await sleep(300); await c.noteLike(re, id); await sleep(900) } await c.solve(id) }
/** A wrong option first, and what is said about it. */
const picks = (k, re) => async (c, id) => { await c.pick(k); await c.noteLike(re, id); await sleep(400); await c.solve(id) }
playNumber("vectors", "play-vectors", {
  "v-same": taps([[-2, -3], /goes down/, 5000], [[3, 2], /it is longer/, 5000]),
  "v-write": slips(["-3\n-4", /wrong way round/], ["4\n-3", /to the left/]),
  "v-draw": drawn([[-3, 0], [-6, 2], /opposite way/], [[0, 0], [3, 2], /should go down/]),
  "v-qp": slips(["5\n3", /begins at/]),
  "k-three": slips(["6\n-1", /bottom number/], ["5\n2", /You added/]),
  "k-minus": slips(["-2\n4", /turns it round/], ["-2\n-4", /positive/]),
  "a-num": slips(["4\n3", /You multiplied/]),
  "t-num": slips(["3\n2", /less than/], ["5\n4", /take away/]),
  "t-mix": slips(["4\n-1", /first/], ["8\n-2", /Only/]),
  "l-sq": slips(["7", /Square each number/]),
  "l-root": slips(["12.5", /half/]),
  "l-neg": slips(["29", /square root/], ["5.4", /significant/]),
  "l-ring": taps([[2, 2], /2\.83/], [[4, 3], /already/]),
  "x1-p": drawn([[1, 1], [4, 3], /wrong way round/]),
  "x1-2q": slips(["-6\n2", /bottom number/]),
  "x1-b": drawn([[6, 2], [3, 4], /twice as long/]),
  "x1-pq": slips(["-1\n1", /top one/], ["-1\n5", /take away/]),
  "x2-i": slips(["-7\n-11", /bottom one/], ["7\n-1", /Begin with/]),
  "x2-f": slips(["25", /square root/]),
  "x2-g": slips(["4.9", /never negative/]),
  "x2-ii": picks(0, /Compare/),
  "x3-a": slips(["5\n15", /take away/], ["5\n9", /top one/]),
  "x3-n": slips(["2", /We want/]),
  "x4-a": drawn([[1, 1], [3, 2], /three times/]),
  "x4-b": drawn([[5, 5], [8, 3], /take/]),
  "x5-a": slips(["136", /square root/], ["12", /round/]),
  "c1": slips(["5\n0", /bottom one/]),
  "c2": drawn([[0, 0], [-4, 2], /turns it round/]),
  "c3": slips(["52", /square root/]),
})
