// Play-through of "Algebra basics": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

playNumber("algebra-basics", "play-algebra", {
  "sb-count": async c => { await c.slip("12", /2 small squares/); await c.solve("sb-count") },
  "lt-ask1": async c => { await c.slip("11x", /apart/); await c.solve("lt-ask1") },
  "x2-ask": async c => { await c.notYet("6x+15−2x+8", /like terms/); await c.solve("x2-ask") },
  "x4-ask": async c => { await c.slip("3a+b", /below zero/); await c.solve("x4-ask") },
})
