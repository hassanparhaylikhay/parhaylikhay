// Play-through of "Rounding and estimating": 30 tapped for 37 (the steps),
// the hundreds digit tapped for the thousands, 4300 for 4382 (the 8 goes
// up), a 0 tapped as the first significant figure, 0.00203 (the 5 rounds
// up), 29 in the estimate's boxes, 96 for 240 ÷ 0.4, and 35 for Petra.
const { playNumber } = require("./number-lib.cjs")

playNumber("rounding-and-estimating", "play-rounding", {
  "rn-37": async c => { await c.tapLine("n", 30); await c.noteLike(/Count the steps/, "30 for 37"); await c.solve("rn-37") },
  "rd-tap": async c => { await c.tapAtom("a1"); await c.noteLike(/hundreds digit/, "the 7 for thousands"); await c.solve("rd-tap") },
  "rd-4382": async c => { await c.slip("4300", /goes up/); await c.solve("rd-4382") },
  "x4-ask": async c => { await c.slip("35", /halfway/); await c.solve("x4-ask") },
  "sg-first": async c => { await c.tapAtom("g0"); await c.noteLike(/Zeros at the front/, "a 0 as first figure"); await c.solve("sg-first") },
  "y2-ask": async c => { await c.slip("0.00203", /rounds up/); await c.solve("y2-ask") },
  "e1-round": async c => { await c.slip("29\n8\n0.4", /Check/); await c.solve("e1-round") },
  "e1-div": async c => { await c.slip("96", /dividing/); await c.solve("e1-div") },
})
