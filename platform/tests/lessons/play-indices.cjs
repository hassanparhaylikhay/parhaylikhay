// Play-through of "Indices": 12 for 2³ × 2⁴ (indices multiplied), 0 for 7⁰,
// 7 for 7⁻³ ÷ 7⁻⁴ (the signs), 3/1 for 3⁻¹, 18 for 36^½, and 2/6 for k
// (right, then simplified).
const { playNumber } = require("./number-lib.cjs")

playNumber("indices", "play-indices", {
  "mul-count": async c => { await c.slip("12", /multiplies the indices/); await c.solve("mul-count") },
  "z-7": async c => { await c.slip("0", /is 1, not 0/); await c.solve("z-7") },
  "s22-ix": async c => { await c.slip("7", /signs/); await c.solve("s22-ix") },
  "n-31": async c => { await c.slip("3\n1", /one over/); await c.solve("n-31") },
  "s19-i": async c => { await c.slip("18", /half of 36/); await c.solve("s19-i") },
  "s22b-q15b": async c => { await c.type("2\n6"); await c.solve("s22b-q15b") },
})
