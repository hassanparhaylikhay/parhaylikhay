// Play-through of "Inequalities": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

const tapLine = async (c, hint) => { const p = await c.api("ilineAt", hint); await c.tap(p[0], p[1]); await c.sleep(500) }

playNumber("inequalities", "play-ineq", {
  "dr-side": async c => { await tapLine(c, "side:-1"); await c.noteLike(/bigger numbers are to the right/, "wrong side"); await c.solve("dr-side") },
  "x1-fill": async c => { await tapLine(c, "c:-3"); await c.noteLike(/not included/, "open end"); await c.solve("x1-fill") },
  "in-tap": async c => { await tapLine(c, "v:-2"); await c.noteLike(/open circle/, "open end"); await c.solve("in-tap") },
  "x5-5": async c => { await c.slip("6", /negative/); await c.solve("x5-5") },
  "x7-4": async c => { await c.act(); await c.pick(1); await c.noteLike(/positive/, "sign stays"); await c.solve("x7-4") },
})
