// Play-through of "Without replacement": the counter stays out, what is left is counted, the second branches of the tree, words that say whether it goes back, and seven exam questions.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** One path worked out on its own goes on the tree, and then the whole answer. */
const carried = (v, re, ...pairs) => async (c, id) => { for (const [w, r] of pairs) await c.slip(w, r); await c.notYet(v, re); await c.solve(id) }
playNumber("without-replacement", "play-noback", {
  "a-n": slips(["5", /one of them is out/]),
  "a-p": slips(["3/5", /One counter is out now/]),
  "a-q": slips(["1/4", /Count the blue ones/]),
  "b-f1": slips(["2/5\n2/5", /fewer counters altogether/], ["3/4\n1/4", /one blue fewer/]),
  "b-f2": slips(["2/4\n2/4", /All 3 of the blue ones/]),
  "b-p": slips(["9/25", /first one put back/], ["11/10", /adds the two branches/]),
  "b-one": carried("6/20", /Which other path/),
  "b-same": carried("6/20", /Which other path has two of the same/),
  "x1-f2": slips(["3/12\n9/12\n2/12", /so there are 11 left/]),
  "x1-p": slips(["81/144", /first one put back/]),
  "x2-fill": slips(["8/12\n7/11\n4/11\n7/11", /All 8 of the consonant/]),
  "x2-q": carried("32/132", /vowel can come second/),
  "x3-fill": slips(["7/16\n7/15\n9/15\n7/15", /one yellow fewer/]),
  "x3-p": carried("72/240", /same colour/),
  "x4-fill": slips(["3/10\n6/10\n4/10\n5/10", /fewer biscuits altogether/]),
  "x4-q": carried("24/90", /one of each/),
  "x5-n": slips(["6", /before the bead/]),
  "x5-f2": slips(["2/6\n4/6", /A bead has gone in/], ["3/7\n4/7", /This time it was white/]),
  "x5-p": carried("9/35", /ends in black/, ["5/7", /Multiply along each path first/]),
  "x6-fill": slips(["2/4\n2/4", /about a red ball/]),
  "x6-p": async (c, id) => { await c.notYet("2/20", /simplest form/); await c.solve(id) },
  "x6-q": carried("1/10", /first one can be red/),
  "x7-x": slips(["3/4", /one of those fewer/], ["2/5", /Only 4 are left/]),
  "x7-q": carried("6/20", /other order/),
  "c1": slips(["5/8\n3/8\n5/8\n3/8\n5/8\n3/8", /so there are 7 left/]),
  "c4": slips(["4/6\n2/6\n3/5\n2/5\n4/5\n1/5", /goes back in/]),
})
