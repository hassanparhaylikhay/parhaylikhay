// Play-through of "Drawing a cumulative frequency curve": every total typed, every cross put on and every curve drawn, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("cumulative-frequency", "play-cumfreq", {
  "r-155": slips(["6", /only the new ones/], ["8", /on the right/]),
})
