// Play-through of "Probability": counters out of the bag, the mark pulled from 0 to 1, the spinner, the cards, and probabilities typed as fractions, decimals and percentages.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("probability", "play-chance", {
  "b-pink": slips(["7/3", /all 10 counters/], ["10/7", /upside down/], ["3/10", /probability of blue/], ["70", /percentage/]),
  "b-dec": slips(["0.03", /hundredths/]),
  "s-max": async (c, id) => { await c.pick(0); await c.noteLike(/more likely than that/, id); await c.solve(id) },
  "e-blue": slips(["1/3", /not the 3 colours/]),
  "n-p7": slips(["4/10", /starts at 8/]),
  "x1-b": async (c, id) => { await c.slip("2/11", /Yellow is not blue/); await c.notYet("0.5", /rounded/); await c.solve(id) },
  "x3-a": slips(["3/6", /number is the same/]),
  "x4-a": async (c, id) => { await c.slip("1/12", /two tiles/); await c.notYet("2/12", /simplest form/); await c.solve(id) },
  "x6-a": slips(["20", /away from 28/]),
  "x7-d": slips(["3/50", /number of people/]),
  "c4": slips(["3/9", /has the 6 in it/]),
})
