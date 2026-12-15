// Play-through of "Interest, growth and decay": 4 for 4% of $500, the yellow
// piece tapped first in simple interest, 100 for the compound year-2 piece,
// 1.2 for the 2% multiplier, 1308 (simple) for Kamal, 16000 for the car,
// 11 years for the country.
const { playNumber } = require("./number-lib.cjs")

playNumber("interest-growth-decay", "play-interest", {
  "in-4": async c => { await c.slip("4", /100/); await c.solve("in-4") },
  "si-tap": async c => { await c.tapYear("c1", 1); await c.noteLike(/interest itself earns nothing/); await c.solve("si-tap") },
  "ci-2": async c => { await c.slip("100", /all/); await c.solve("ci-2") },
  "cm-102m": async c => { await c.slip("1.2", /120/); await c.solve("cm-102m") },
  "x7-ask": async c => { await c.notYet("1312", /nearest cent/); await c.solve("x7-ask") },
  "dc-2": async c => { await c.slip("16000", /18/); await c.solve("dc-2") },
  "y2-ans": async c => { await c.slip("11", /under/); await c.solve("y2-ans") },
})
