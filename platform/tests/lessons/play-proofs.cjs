// Play-through of "Vector proofs": an arrow pulled longer and past its beginning, one vector as a number times another, a parallel arrow slid onto the end of another, any four-sided shape whose midpoints make a parallelogram, and six exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** A wrong option first, and what is said about it. */
const picks = (k, re) => async (c, id) => { await c.pick(k); await c.noteLike(re, id); await sleep(400); await c.solve(id) }
playNumber("vector-proofs", "play-proofs", {
  "p-which": picks(0, /points another way/),
  "p-number": slips(["3", /multiplied by/]),
  "p-frac": slips(["2\n3", /longer one/]),
  "l-bend": picks(0, /hasn't changed/),
  "l-rails": picks(0, /never meet/),
  "l-ratio": slips(["2\n1", /comes first/], ["1\n3", /second part/]),
  "x1-hk": slips(["2a+2b", /half of each side/]),
  "x1-cd": slips(["2a+2b-2d", /Change all/]),
  "x1-ml": slips(["a+b-d", /half of/]),
  "x2-am": slips(["3c+a", /needs a minus/], ["3c-2a", /only go down half/]),
  "x2-at": slips(["2c+4/3a", /Begin at/], ["3/2c-a", /parts out of/]),
  "x2-k": slips(["3\n2", /shorter one/]),
  "x2-why": picks(0, /on both of them/),
  "x3-pb": slips(["b-a", /starts at/], ["b+1/3a", /needs a minus/]),
  "x3-oq": slips(["1/2b-1/6a", /Begin at/]),
  "x3-or": slips(["1/3a+b", /together/]),
  "x3-ar": slips(["3/2b+3/2a", /needs a minus/]),
  "x3-k": slips(["2\n3", /longer one/]),
  "x4-ab": slips(["2b+a", /needs a minus/]),
  "x4-ac": slips(["6b-3a", /parts/], ["8b-a", /both parts/]),
  "x4-oc": slips(["8b-5a", /along the arrow/]),
  "x4-k": slips(["3\n1", /shorter/]),
  "x5-ps": slips(["2/3p+4/3q", /longer than/]),
  "x5-sr": slips(["11/2p+6q", /goes back/]),
  "x5-name": picks(0, /longer than the other/),
  "x5-why": picks(0, /doesn't show/),
  "x5-ratio": slips(["5\n8", /comes first/]),
  "x6-ap": slips(["7a+2b", /against the arrow/]),
  "x6-ob": slips(["a+6b", /parts to/]),
  "x6-qp": slips(["3/2a+5b", /shorter/]),
  "c1": slips(["2\n5", /longer one/]),
  "c2": slips(["1\n4", /second part/]),
  "c3": slips(["2b-2a", /Begin at/]),
})
