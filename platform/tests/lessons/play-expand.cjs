// Play-through of "Expanding and factorising": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

playNumber("expanding-and-factorising", "play-expand", {
  "eb-a2": async c => { await c.slip("−2x−10", /Same signs/); await c.solve("eb-a2") },
  "x8-ask": async c => { await c.slip("x²+25", /two middle parts/); await c.solve("x8-ask") },
  "x11-ask": async c => { await c.notYet("3(a²+4a)", /Take that out too/); await c.solve("x11-ask") },
})
