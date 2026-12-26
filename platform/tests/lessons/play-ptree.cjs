// Play-through of "Tree diagrams": a counter taken twice, the grid of pairs, why the probabilities are multiplied, the tree filled in branch by branch, paths tapped, multiplied and added.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** One path worked out on its own goes on the tree, and then the whole answer. */
const carried = (v, re, ...pairs) => async (c, id) => { for (const [w, r] of pairs) await c.slip(w, r); await c.notYet(v, re); await c.solve(id) }
playNumber("tree-diagrams", "play-ptree", {
  "g-n": slips(["10", /That adds them/]),
  "g-p": slips(["3/5", /one counter/], ["6/25", /3 lines of 3/]),
  "m-mul": slips(["6/10", /adds the tops/]),
  "m-bp": slips(["9/25", /second one has to be pink/], ["12/25", /pink first as well/]),
  "t-p1": slips(["3\n2", /out of/], ["3/5\n3/5", /What is left for/]),
  "t-p2": slips(["2/4\n2/4\n3/5\n2/5", /went back in/]),
  "t-mul": slips(["3÷5+3÷5", /That adds the two branches/], ["3/5", /only one branch/], ["6/25", /That is the path for/]),
  "t-ends": slips(["9/25\n6/25\n4/25", /That is the one for blue, then blue/]),
  "o-p": carried("6/25", /blue, then pink.*Which other path/, ["9/25", /blue, then blue/], ["36/625", /so add them/]),
  "a-p": carried("9/25", /Which other paths/, ["4/25", /pink, then pink/]),
  "x1-fill": slips(["0.7\n0.3\n0.7\n0.3", /What is left for/]),
  "x1-p": slips(["1.4", /That adds/]),
  "x1-q": carried("0.21", /Which other path has one hit/, ["0.49", /hit, then hit/]),
  "x2-e": slips(["4/10", /card of its own/]),
  "x2-fill": slips(["6/10\n4/10\n5/9\n4/9\n6/10\n4/10", /The card is replaced/]),
  "x2-p": carried("24/100", /Which other path has one of each/),
  "x3-fill": slips(["4/10\n6/10\n3/9\n6/9\n4/10\n6/10", /It goes back in/]),
  "x4-n": async (c, id) => { await c.notYet("10.85", /whole days/); await c.solve(id) },
  "x5-f2": slips(["0.3\n0.3", /Jim not playing/]),
  "x5-p": carried("0.56", /In which other path/, ["1.4", /two different matches/]),
  "x6-q": slips(["14/15", /does/], ["4/15", /grey, then red/]),
  "x7-z": slips(["16/49", /other bag/]),
  "x7-q": slips(["23/35", /two red beads/]),
  "c3": carried("6/16", /win, then lose and lose, then win.*Which other paths/),
})
