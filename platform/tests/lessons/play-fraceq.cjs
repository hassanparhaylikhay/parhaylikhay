// Play-through of "Equations with fractions": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("equations-with-fractions", "play-fraceq", {
  "x1-ans": async c => { await c.slip("10", /not 7 \+ 3/); await c.solve("x1-ans") },
  "x3-ans": async c => { await c.slip("1", /negative/); await c.solve("x3-ans") },
  "x4-r": async c => { await c.slip("2", /the 2 on the right too/); await c.solve("x4-r") },
  "x4-t1": async c => { await c.slip("6x−1", /all of 2x - 1/); await c.slip("4(2x−1)", /is 3, not 4/); await c.solve("x4-t1") },
  "x4-exp": async c => { await c.notYet("6x−3+4x−8", /like terms/); await c.solve("x4-exp") },
  "x5-line": async c => { await c.slip("10x+11", /-4x/); await c.solve("x5-line") },
  "x6-exp": async c => { await c.slip("2−3x", /every term|both/); await c.solve("x6-exp") },
  "x7-line": async c => { await c.slip("9x+10", /the 10 too/); await c.solve("x7-line") },
  "x8-tap": async c => { await c.tapAtom("c2"); await c.noteLike(/not on this bottom/, "wrong bracket"); await c.solve("x8-tap") },
  "x8-t1": async c => { await c.slip("x(x−1)", /is what is left/); await c.solve("x8-t1") },
  "x8-left": async c => { await c.slip("x²−8x−5", /both terms/); await c.solve("x8-left") },
  "x9-left": async c => { await c.slip("3x²+x+8", /OTHER bottom/); await c.solve("x9-left") },
  "x10-zero": async c => { await c.slip("x²+6x−12", /becomes -5x/); await c.solve("x10-zero") },
  "x11-left": async c => { await c.slip("7x−4", /OTHER bottom/); await c.solve("x11-left") },
  "x11-zero": async c => { await c.slip("x²+8x+5", /changes the signs/); await c.solve("x11-zero") },
  "x12-quad": async c => { await c.slip("x²+2x−6", /The 5 is a term too/); await c.solve("x12-quad") },
})
