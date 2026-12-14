// Play-through of "Ratio and proportion": 4 : 6 : 8 (not simplest yet),
// 3 : 2 for 12 : 18 (order), 8 for one part (that's the parts), a tap on
// the smaller share's row, a tap on the boys' row, and 75 : 3 (not grams).
const { playNumber } = require("./number-lib.cjs")

playNumber("ratio-and-proportion", "play-ratio", {
  "rs-203040": async c => { await c.notYet("4\n6\n8", /divided by/); await c.solve("rs-203040") },
  "rs-1218": async c => { await c.slip("3\n2", /order matters/); await c.solve("rs-1218") },
  "x1-ask": async c => { await c.slip("75\n3", /grams/); await c.solve("x1-ask") },
  "sh-one": async c => { await c.slip("8", /how many parts/); await c.solve("sh-one") },
  "y5-tap": async c => { await c.tapBlock("a", 0); await c.noteLike(/in both shares/, "a smaller-share part"); await c.solve("y5-tap") },
  "w1-tap": async c => { await c.tapBlock("a", 1); await c.noteLike(/other row/, "a boys' part"); await c.solve("w1-tap") },
})
