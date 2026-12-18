// Play-through of "Changing the subject": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

playNumber("changing-the-subject", "play-subject", {
  "fm-last": async c => { const p = await c.api("fmAt", "t4"); await c.tap(p[0], p[1]); await c.sleep(500); await c.noteLike(/first/, "first step"); await c.solve("fm-last") },
  "x3-ask": async c => { await c.slip("c÷4+9", /reverse order/); await c.solve("x3-ask") },
  "x6-root": async c => { await c.pick(1); await c.noteLike(/Halving/, "halve"); await c.solve("x6-root") },
  "x8-ans": async c => { await c.slip("w+5÷(3w−2)", /brackets/); await c.solve("x8-ans") },
})
