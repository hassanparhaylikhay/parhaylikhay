// Play-through of "Simultaneous equations": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

playNumber("simultaneous-equations", "play-simul", {
  "sp-tap": async c => { await c.tapAtom("t1ax"); await c.noteLike(/different/, "x terms"); await c.solve("sp-tap") },
  "t1-op": async c => { await c.pick(0); await c.noteLike(/same/, "add or take away"); await c.solve("t1-op") },
  "x1-col": async c => { await c.slip("2", /adding the lines/); await c.solve("x1-col") },
  "x4-ma": async c => { await c.pick(0); await c.noteLike(/match/, "multiplier"); await c.solve("x4-ma") },
})
