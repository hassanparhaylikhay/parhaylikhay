// Play-through of "Possibility diagrams": two coins, the grid of every pair, two dice (thrown at random), cards that are not put back.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("possibility-diagrams", "play-pairs", {
  "t-p": slips(["1/3", /4 results/], ["1/2", /one coin/]),
  "d-count": slips(["12", /6 \+ 6/]),
  "d-sum": slips(["3\n6\n9\n12", /you add/]),
  "d-p7": slips(["1/11", /not equally likely/], ["7/36", /7 is the total/]),
  "d-more": slips(["10/36", /does not count the 9s/]),
  "n-count": slips(["16", /shaded/]),
  "n-p": slips(["4/16", /shaded/], ["2/12", /Count both/]),
  "x1-p6": slips(["15/25", /does not count the 6s/]),
  "x2-fill": slips(["5\n6\n4\n5\n6\n7", /you multiply/]),
  "x2-c": async (c, id) => { await c.notYet("12/16", /simplest form/); await c.solve(id) },
  "x4-c": slips(["4/16", /shaded/]),
  "x5-a": slips(["18/36", /30 boxes left/]),
  "x6-ii": slips(["3/9", /two pairs/]),
  "x7-c": slips(["1/6", /Count both/]),
  "x8-fill": slips(["25\n45\n65\n35", /starts with 5/]),
  "x8-iii": slips(["6/25", /shaded/]),
  "c5": slips(["4/25", /20 boxes left/]),
})
