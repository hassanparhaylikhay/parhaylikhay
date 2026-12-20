// Play-through of "Functions": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("functions", "play-funcs", {
  "m-out4": async c => { await c.slip("12", /first step/); await c.solve("m-out4") },
  "m-fneg": async c => { await c.slip("8", /a negative/); await c.solve("m-fneg") },
  "x2-a": async c => { await c.slip("-7", /\+12/); await c.solve("x2-a") },
  "b-18": async c => { await c.slip("22", /taking 2 away/); await c.solve("b-18") },
  "x5-x": async c => { await c.slip("-2.6", /cut short/); await c.solve("x5-x") },
  "i-type": async c => { await c.slip("x/2-5", /reverse order/); await c.solve("i-type") },
  "x12-g": async c => { await c.slip("7", /goes first/); await c.solve("x12-g") },
  "x13-first": async c => { await c.pick(0); await c.noteLike(/g goes first/, "h first"); await c.pick(1); await c.moved("x13-first") },
  "x16-pick": async c => { await c.pick(1); await c.noteLike(/below 50/, "range the wrong way"); await c.pick(0); await c.moved("x16-pick") },
  "x17-g": async c => { await c.slip("2p+9", /inside the bracket/); await c.solve("x17-g") },
})
