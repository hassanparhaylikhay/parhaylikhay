// Play-through of "Position vectors": a dot pulled out of O to a point, back along one arrow and out along the other, where a vector ends and begins, halfway and further, a side of a parallelogram slid across, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** A wrong place or arrow tapped first, with the note it should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re, ms] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(ms ?? 500) } await c.solve(id) }
/** A wrong option first, and what is said about it. */
const picks = (k, re) => async (c, id) => { await c.pick(k); await c.noteLike(re, id); await sleep(400); await c.solve(id) }
playNumber("position-vectors", "play-position", {
  "p-write": slips(["2\n-3", /wrong way round/], ["3\n2", /to the left/]),
  "p-tap": taps([[-3, 2], /wrong way round/], [[2, 3], /go down/]),
  "p-which": taps([[-3.5, 2], /begin at/], [[2.5, -3], /begin at/]),
  "r-num": slips(["-3\n2", /from/], ["7\n6", /You added/]),
  "r-ba": picks(0, /takes you from/),
  "r-new": slips(["-2\n-3", /1 \+ 3|top one/], ["-4\n3", /from/]),
  "f-tap": taps([[6, 2], /from/], [[0, 0], /Put your finger/]),
  "f-add": slips(["8\n-8", /took the vector away/], ["-5\n6", /That is the vector/]),
  "f-back": taps([[4, 3], /go back/], [[6, 4], /went on/]),
  "f-sub": slips(["6\n-1", /You added/], ["-4\n-1", /first number is right/]),
  "m-mid": slips(["4\n2", /how far/], ["3\n3", /half of the way/]),
  "m-num": slips(["-6\n4", /Begin at/], ["2\n0", /twice as far/]),
  "g-which": picks(0, /goes down/),
  "g-num": slips(["-1\n-1", /next to/], ["-5\n-3", /That is the vector/]),
  "x1-way": picks(1, /ends at/),
  "x1-ab": slips(["2\n-4", /top one/], ["10\n4", /less than/]),
  "x1-from": picks(0, /Look at the letters/),
  "x1-c": slips(["9\n-3", /same as/]),
  "x2-ab": slips(["-5\n5", /from/], ["13\n9", /You added/]),
  "x2-m": slips(["50", /square root/], ["7.1", /significant/]),
  "x2-c": slips(["0\n8", /You added it to/]),
  "x2-way": picks(1, /opposite way/),
  "x2-d": slips(["1\n4", /Begin at/]),
  "x3-hj": slips(["8\n-4", /from/], ["-2\n4", /top one/]),
  "x3-m": slips(["80", /square root/], ["6.93", /positive/]),
  "x3-mid": slips(["-4\n2", /half of/], ["2\n8", /Now halve/]),
  "x4-ob": slips(["10\n-10", /away/]),
  "x4-m": slips(["9", /before you add/]),
  "x4-cb": slips(["18\n-9", /divide/]),
  "x4-c": taps([[4, 3], /went on/], [[-2, 6], /last part/]),
  "x5-m": slips(["34", /square root/], ["4", /positive/]),
  "x5-a": slips(["16\n1", /You added/], ["4\n1", /first number is right/]),
  "x5-d": slips(["-6\n10", /Begin at/], ["1\n2", /twice as far/]),
  "c1": slips(["6\n-4", /from/]),
  "c2": slips(["-2\n8", /You added/]),
  "c3": slips(["9\n-6", /Begin at/], ["-1\n1", /further/]),
})
