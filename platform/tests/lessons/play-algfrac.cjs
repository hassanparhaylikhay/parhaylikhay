// Play-through of "Algebraic fractions": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("algebraic-fractions", "play-algfrac", {
  // a fraction that still cancels is kept as a line
  "as-a1": async c => { await c.notYet("10y÷15", /goes into the top and the bottom/); await c.slip("2÷3", /left on the top/); await c.solve("as-a1") },
  "as-tap": async c => { await c.tapAtom("t2"); await c.noteLike(/only on the top/, "not in both"); await c.solve("as-tap") },
  "x1-ans": async c => { await c.slip("(5x−3)÷(6x)", /term, not a factor/); await c.slip("2x−1÷2x", /goes under the line/); await c.solve("x1-ans") },
  "x2-ask": async c => { await c.notYet("2c(c−4)÷((2c+3)(c−4))", /both have/); await c.solve("x2-ask") },
  "x3-ask": async c => { await c.notYet("15m²n²÷(90m)", /goes into the top/); await c.slip("mn÷6", /n times n/); await c.solve("x3-ask") },
  "x5-ask": async c => { await c.slip("9b÷12", /Don't add the bottoms/); await c.solve("x5-ask") },
  "x6-ask": async c => { await c.slip("(9x+1)÷16", /both terms/); await c.solve("x6-ask") },
  "x9-top": async c => { await c.slip("2x−1", /both terms/); await c.solve("x9-top") },
})
