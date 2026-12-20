// Play-through of "Sketching curves": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("sketching-curves", "play-sketch", {
  "x1-a": async c => { await c.pick(2); await c.noteLike(/-8/, "wrong y-intercept"); await c.solve("x1-a") },
  "x2-y": async c => { await c.slip("3", /below O/); await c.solve("x2-y") },
  "x4-b": async c => { await c.slip("-5", /divide by 2/); await c.solve("x4-b") },
  "p-neg": async c => { await c.pick(0); await c.noteLike(/never negative/, "a square below 0"); await c.solve("p-neg") },
  "x5-b": async c => { await c.slip("-8", /further down/); await c.solve("x5-b") },
  "x9-in": async c => { await c.slip("2", /\+1 at the end/); await c.solve("x9-in") },
  "y-exp3": async c => { await c.slip("-3", /2\^0 is 1/); await c.solve("y-exp3") },
  "x11-br": async c => { await c.slip("(x+2)(x+5)", /x = -2/); await c.solve("x11-br") },
})
