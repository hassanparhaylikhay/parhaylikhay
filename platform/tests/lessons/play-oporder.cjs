// Play-through of "Order of operations": 20 sweets (five packs), 6 for
// 12 - 2 + 4 (adds first), 36 for 2 x 3 squared, a calculator typed without
// brackets round the bottom; then the right answers and taps.
const { playNumber } = require("./number-lib.cjs")

playNumber("order-of-operations", "play-oporder", {
  "wf-count": async c => { await c.slip("20", /packs/); await c.solve("wf-count") },
  "lr-ans": async c => { await c.slip("6", /left to right/); await c.solve("lr-ans") },
  "pw-ask": async c => { await c.slip("36", /power belongs/); await c.solve("pw-ask") },
  "ca-ask": async c => { await c.slip("(4.6+2.9)÷1.2×0.5", /bottom too/); await c.solve("ca-ask") },
})
