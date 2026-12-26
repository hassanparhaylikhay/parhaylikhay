// Play-through of "Picking two or three": counters taken out to make each way, the lines worked out and added, at least one as 1 take away none, three picks, and eight exam questions.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** One way worked out on its own gets its line, and then the whole answer. */
const carried = (v, re, ...pairs) => async (c, id) => { for (const [w, r] of pairs) await c.slip(w, r); await c.notYet(v, re); await c.solve(id) }
playNumber("picking-two-or-three", "play-picks", {
  "a-p1": slips(["4/8", /How many are|That is for/]),
  "a-p2": slips(["3/9", /so there are 8 left/], ["2/8", /All 3 of these are still there|That is for/]),
  "a-sum": carried("12/72", /What other way/, ["7/17", /./]),
  "n-fill": slips(["4/9", /What is left for/]),
  "n-one": slips(["20/72", /no blue/]),
  "t-f1": slips(["4/9\n5/9\n4/9", /One is out by now/]),
  "t-sum": carried("80/504", /What other way/),
  "x1-p": carried("15/132", /What other way/, ["30/144", /put back/]),
  "x2-n": slips(["6", /how many .?are.? red/]),
  "x2-p": carried("90/240", /take it away from 1/),
  "x3-p": async (c, id) => { await c.notYet("28/156", /that is red, then green/); await c.notYet("56/156", /green, then red/); await c.notYet("56/156", /the same colour/); await c.solve(id) },
  "x4-p": carried("6/72", /Which other letter/),
  "x5-p": carried("42/720", /What other way/),
  "x6-p": slips(["4/25", /She takes three/]),
  "x7-p": slips(["1/1320", /two T/], ["12/1320", /only one way/]),
  "x8-a": slips(["16", /overlap/]),
  "x8-b": slips(["12", /study History as well/]),
  "x8-c": slips(["24/9240", /study both/]),
  "c1": carried("12/72", /other order/),
  "c2": carried("20/56", /take it away from 1/),
  "c4": carried("40/210", /another place/),
})
