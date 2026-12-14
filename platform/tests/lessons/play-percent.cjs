// Play-through of "Percentages": 7 for the 37 lit squares, 90 for 0.09,
// 10 for 10% of $200, 44 for the sale price (added on), 100 squares after
// the column and row, 150 for the coat (25% of the sale price added).
const { playNumber } = require("./number-lib.cjs")

playNumber("percentages", "play-percent", {
  "pc-37": async c => { await c.slip("7", /full rows/); await c.solve("pc-37") },
  "x1-ask": async c => { await c.slip("90", /9\s*hundredths/); await c.solve("x1-ask") },
  "pa-10v": async c => { await c.slip("10", /200/); await c.solve("pa-10v") },
  "pi-sale": async c => { await c.slip("44", /adds the part on/); await c.solve("pi-sale") },
  "x8-n": async c => { await c.slip("100", /added/); await c.solve("x8-n") },
  "z1-ask": async c => { await c.slip("150", /old price/); await c.solve("z1-ask") },
})
