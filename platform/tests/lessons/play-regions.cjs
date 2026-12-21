// Play-through of "Regions and inequalities": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("regions-and-inequalities", "play-regions", {
  "r-left": async c => { await c.tapGraphAt(4, 0); await c.noteLike(/more than 2/, "the right side"); await c.solve("r-left") },
  "r-up": async c => { await c.tapGraphAt(0, -2); await c.noteLike(/less than 1/, "below the line"); await c.solve("r-up") },
  "r-which": async c => { await c.pick(1); await c.noteLike(/broken/, "y ≤ −1"); await c.solve("r-which") },
  "r-which2": async c => { await c.pick(1); await c.noteLike(/solid/, "x > −2"); await c.solve("r-which2") },
  "s-put": async c => { await c.pick(0); await c.noteLike(/not less than/, "said yes"); await c.solve("s-put") },
  "s-tap": async c => { await c.tapGraphAt(-2, 2); await c.noteLike(/did not fit/, "the side with O"); await c.solve("s-tap") },
  "s-xy": async c => { await c.tapGraphAt(4, 4); await c.noteLike(/Test/, "the side without O"); await c.solve("s-xy") },
  "h-a1": async c => { await c.pick(1); await c.noteLike(/solid/, "broken for ≥"); await c.solve("h-a1") },
  "h-a2": async c => { await c.tapGraphAt(3, 3); await c.noteLike(/stay clear/, "the side that fits"); await c.solve("h-a2") },
  "h-b1": async c => { await c.pick(0); await c.noteLike(/broken/, "solid for <"); await c.solve("h-b1") },
  "h-c2": async c => { await c.tapGraphAt(0, 2); await c.noteLike(/It fits/, "the side with O"); await c.solve("h-c2") },
  "h-in": async c => { await c.tapGraphAt(5, 1); await c.noteLike(/shaded part/, "outside R"); await c.solve("h-in") },
  "x1-x": async c => { await c.pick(1); await c.noteLike(/other side/, "x ≤ 1"); await c.solve("x1-x") },
  "x1-y": async c => { await c.pick(3); await c.noteLike(/solid/, "y < 5"); await c.solve("x1-y") },
  "x1-l": async c => { await c.slip("2x-1", /sign of c/); await c.solve("x1-l") },
  "x2-bc": async c => { await c.pick(0); await c.noteLike(/other side/, "x ≥ 4"); await c.solve("x2-bc") },
  "x3-y2": async c => { await c.pick(1); await c.noteLike(/broken/, "y ≤ 2"); await c.solve("x3-y2") },
  "x3-d": async c => { await c.slip("x+2", /sign of the gradient/); await c.solve("x3-d") },
  "x3-hs": async c => { await c.pick(1); await c.noteLike(/other side/, "y ≤ x/2"); await c.solve("x3-hs") },
  "x4-ab": async c => { await c.pick(1); await c.noteLike(/left out/, "y ≥ 2"); await c.solve("x4-ab") },
  "x4-cas": async c => { await c.pick(1); await c.noteLike(/not true/, "y > 2x"); await c.solve("x4-cas") },
  "x4-k": async c => { await c.tapGraphAt(6, 7); await c.noteLike(/outside/, "(6, 7)"); await c.solve("x4-k") },
})
