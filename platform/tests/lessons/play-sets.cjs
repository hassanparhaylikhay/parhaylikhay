// Play-through of "Sets and Venn diagrams": 5 for n(A) (it is outside), 10
// for n(A ∪ B) (6 and 12 counted twice), 13 for both (the middle twice),
// 21 for the piano and guitar, 12 for the library.
const { playNumber } = require("./number-lib.cjs")

playNumber("sets", "play-sets", {
  "se-n": async c => { await c.slip("5", /outside/); await c.solve("se-n") },
  "tw-n": async c => { await c.slip("10", /once/); await c.solve("tw-n") },
  "ct-ask": async c => { await c.slip("13", /twice/); await c.solve("ct-ask") },
  "y1-both": async c => { await c.slip("21", /twice/); await c.solve("y1-both") },
  "y2-ask": async c => { await c.slip("12", /book circle/); await c.solve("y2-ask") },
})
