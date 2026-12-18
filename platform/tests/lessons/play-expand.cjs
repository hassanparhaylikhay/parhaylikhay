// Play-through of "Expanding and factorising": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

playNumber("expanding-and-factorising", "play-expand", {
  "eb-a2": async c => { await c.slip("−2x−10", /Same signs/); await c.solve("eb-a2") },
  // a mistake no slip names: worked out (only the first term multiplied)
  "x1-ask": async c => { await c.slip("15x+10", /Check the sign/); await c.slip("−10+15x+2", /number part/); await c.solve("x1-ask") },
  "x8-ask": async c => { await c.slip("x²+25", /middle parts|four parts/); await c.solve("x8-ask") },
  // right but not finished: kept as a line, and the next line puts the like terms together
  "x9-ask": async c => { await c.notYet("2x²−14x+3x−21", /like terms/); await c.solve("x9-ask") },
  "x10-ask": async c => { await c.slip("2a−3", /inside the bracket/); await c.slip("3(2a−9)", /as well/); await c.solve("x10-ask") },
  "x11-ask": async c => { await c.notYet("3(a²+4a)", /Take it out too/); await c.solve("x11-ask") },
  "x12-hcf": async c => { await c.slip("4", /letter/); await c.solve("x12-hcf") },
})
