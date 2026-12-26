// Play-through of "Probabilities add up to 1": the counters in a line, the mark pulled along the bar, the table with one missing, and the number of counters.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("probabilities-add-up-to-1", "play-whole", {
  "w-sum": slips(["10/20", /keep the bottom/]),
  "n-rest": slips(["0.6", /probability of rain/], ["4", /more than 1/]),
  "n-sunday": slips(["0.25", /too much/]),
  "n-frac": slips(["3/8", /Ali wins/]),
  "n-bus": slips(["35%", /it is late/]),
  "m-add": slips(["0.52", /Line up the points/]),
  "m-two": slips(["0.3", /left to make 1/]),
  "h-ask": slips(["4", /first 10/]),
  "r-do": slips(["4.8", /divide, not multiply/], ["3", /one part/]),
  "x1-sum": slips(["0.6", /30 hundredths/]),
  "x2-a": async (c, id) => { await c.pick(0); await c.noteLike(/don't have to be the same/, id); await c.solve(id) },
  "x2-b": slips(["0.1", /too big/]),
  "x3-b": slips(["9/20", /rest of the bar/]),
  "x5-i": slips(["0.78", /other three/]),
  "x7-a": slips(["24", /blue pegs/]),
  "x7-tot": slips(["4.8", /divide, not multiply/]),
  "x7-b": slips(["96", /there before/]),
  "c5": slips(["1.6", /divide, not multiply/]),
})
