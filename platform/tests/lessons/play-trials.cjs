// Play-through of "Relative frequency": the drawing pin (its results are different every time), the line that settles, the coins, and results turned into how many to expect.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("relative-frequency", "play-trials", {
  "p-count": slips(["50", /all of them/]),
  "p-frac": slips(["1/50", /all 50 drops/]),
  "g-best": async (c, id) => { await c.pick(0); await c.noteLike(/still jumping/, id); await c.solve(id) },
  "e-dice": slips(["6", /number on the dice/]),
  "e-pin": slips(["80", /on their side/]),
  "f-two": async (c, id) => { await c.pick(0); await c.noteLike(/Look at the 6/, id); await c.solve(id) },
  "x1-a": slips(["1/6", /fair dice/]),
  "x1-b": slips(["80", /in 400 throws/]),
  "x2-b": slips(["4", /fair spinner/]),
  "x5-a": slips(["9/26", /count them twice/], ["2/6", /only 6 games/]),
  "x5-b": slips(["2.8", /Divide/]),
  "x6-b": slips(["32", /16 or more/]),
  "x7-q": slips(["252", /other five/]),
  "x8-ii": slips(["130", /plan B/]),
  "c3": slips(["16", /in 50 spins/]),
})
