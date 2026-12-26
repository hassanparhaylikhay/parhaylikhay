// Play-through of "Scatter diagrams": every cross put on, every line drawn and every estimate read, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("scatter-diagrams", "play-scatter", {
  "u-read": slips(["20", /across to the side/]),
  "u-back": slips(["2", /down to the bottom/]),
  "x1-d": slips(["500", /across to the side/]),
  "x3-c": slips(["20", /across to the side/]),
  "x4-c": slips(["40", /down to the bottom/]),
})
