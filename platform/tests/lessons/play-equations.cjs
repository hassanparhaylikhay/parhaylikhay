// Play-through of "Solving linear equations": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

playNumber("solving-equations", "play-equations", {
  "x1-3": async c => { await c.slip("0.4", /negative/); await c.solve("x1-3") },
})
