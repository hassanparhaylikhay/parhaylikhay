// Play-through of "Sketching curves": curves drawn wrong first (upside down, straight, on the wrong side), then right; the numbers with the usual wrong tries.
const { playNumber } = require("./number-lib.cjs")

playNumber("sketching-curves", "play-sketch", {
  "k-draw": async c => { await c.stroke(x => 4 - x * x, -2.8, 2.8); await c.noteLike(/come down first/, "a U drawn upside down"); await c.stroke(x => 1.4 * x, -2.8, 2.8); await c.noteLike(/curve|Turn at/, "a line for a U"); await c.solve("k-draw") },
  "x8-draw": async c => { await c.stroke(x => 2 + 2 * x, -1.8, 1.8); await c.noteLike(/goes down to the right/, "a line sloping up"); await c.solve("x8-draw") },
  "s-quad-d": async c => { await c.stroke(x => x * x, -2.4, 2.4); await c.noteLike(/upside down/, "x² for −x²"); await c.solve("s-quad-d") },
  "s-rec-d": async c => { await c.stroke(x => -2 / x, 0.4, 3.8); await c.noteLike(/positive/, "the wrong corner"); await c.solve("s-rec-d") },
  "x1-a": async c => { await c.pick(2); await c.noteLike(/-8/, "wrong y-intercept"); await c.solve("x1-a") },
  "x2-y": async c => { await c.slip("3", /below O/); await c.solve("x2-y") },
  "x4-b": async c => { await c.slip("-5", /divide by 2/); await c.solve("x4-b") },
  "x4-draw": async c => { await c.stroke(x => -0.6 * (x + 2.8) * (x + 1.2) * (x - 2.4), -3.3, 3); await c.noteLike(/positive x\^3/, "the cubic upside down"); await c.solve("x4-draw") },
  "x12-draw": async c => { await c.stroke(x => 0.9 * (x - 1) * (x - 4), -0.4, 5.4); await c.noteLike(/on the left|below/, "the U on the wrong side"); await c.solve("x12-draw") },
  "x12-x": async c => { await c.slip("1\n-4", /x \+ 1 is 0/); await c.solve("x12-x") },
  "p-drag": async c => { await c.solve("p-drag") },
  "p-neg": async c => { await c.pick(0); await c.noteLike(/never negative/, "a square below 0"); await c.solve("p-neg") },
  "x6": async c => { await c.slip("2\n-16", /sign of x/); await c.solve("x6") },
  "y-exp3": async c => { await c.slip("-3", /2\^0 is 1/); await c.solve("y-exp3") },
  "y-exp-d": async c => { await c.stroke(x => 0.6 * x - 2, -3.6, 2.8); await c.noteLike(/flat|never goes below/, "a line for a curve"); await c.solve("y-exp-d") },
  "x11-br": async c => { await c.slip("(x+2)(x+5)", /x = -2/); await c.solve("x11-br") },
  "x11-ab": async c => { await c.slip("7\n10", /keeps the minus/); await c.solve("x11-ab") },
  "x15": async c => { await c.slip("1\n8", /higher/); await c.solve("x15") },
  "x16-a": async c => { await c.slip("9", /a\^2/); await c.solve("x16-a") },
})
