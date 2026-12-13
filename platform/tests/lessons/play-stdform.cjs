// Play-through of "Standard form": 42 × 10⁵ picked, the 5 tapped for the
// point, 28 × 10⁴ (right size, not finished), 7.2 × 10⁴ for 0.000 72 (the
// sign), 12 × 10²⁰ (not finished), 2000 tapped first in the order, and
// 3.4 × 10⁻¹ (indices taken away).
const { playNumber } = require("./number-lib.cjs")

playNumber("standard-form", "play-stdform", {
  "bg-pick": async c => { await c.pick(0); await c.noteLike(/less than \$?10/, "42 × 10⁵"); await c.solve("bg-pick") },
  "bg-tap": async c => { await c.tapAtom("a1"); await c.noteLike(/Not that digit/, "the 5"); await c.solve("bg-tap") },
  "bg-280": async c => { await c.notYet("28\n4", /right size/); await c.solve("bg-280") },
  "sm-72": async c => { await c.slip("7.2\n4", /negative/); await c.solve("sm-72") },
  "f1-b": async c => { await c.slip("3.4\n−1", /take them away/); await c.solve("f1-b") },
  "s22-order": async c => { await c.tapStrip("a"); await c.noteLike(/biggest/, "2000 first"); await c.solve("s22-order") },
  "m2-ask": async c => { await c.notYet("12\n20", /more than/); await c.solve("m2-ask") },
})
