// Play-through of "Ordering numbers": 16 for 11/20 in hundredths (added),
// 0.34 for 3/4, 120 for the bottom of four fractions (not the smallest);
// then the right answers, picks and taps.
const { playNumber } = require("./number-lib.cjs")

playNumber("ordering-numbers", "play-ordering", {
  "x2-20": async c => { await c.slip("16", /Multiply/); await c.solve("x2-20") },
  "x3-34": async c => { await c.slip("0.34", /bottom/); await c.solve("x3-34") },
  "x7-lcm": async c => { await c.notYet("120", /smaller/); await c.solve("x7-lcm") },
})
