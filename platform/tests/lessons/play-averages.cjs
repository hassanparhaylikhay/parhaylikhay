// Play-through of "Mean, median, mode and range": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("mean-median-mode", "play-averages", {
  "mn-total": slips(["5", /how many friends/]),
  "mn-dec": slips(["50", /is the total/], ["39.5", /only divided the last/]),
  "mn-zero": slips(["5.33", /0 counts too/]),
  "bk-total": slips(["10", /four piles/]),
  "bk-missing": slips(["17", /three we know/]),
  "md-half": slips(["13", /Now halve/]),
  "mo-list": slips(["3", /how many times/]),
  "ra-neg": slips(["3", /up to 0 is 4/]),
  "x1-mode": slips(["3", /how many times/]),
  "x2-range": slips(["−5", /up to 0 is 45/]),
  "x3-i": slips(["−7", /as it is printed/]),
  "x4": slips(["185", /two of them/]),
  "x5": slips(["17", /sum, not their mean/]),
  "x6": slips(["5", /mean went up/]),
  "x7": slips(["67.5", /same size/]),
  "x8-b": slips(["1", /is the median/]),
  "x9-top": slips(["22", /lowest number/]),
  "x10": slips(["10\n10\n10\n15\n30", /four times/]),
  "c2": slips(["15", /as it is printed/]),
  "c5": slips(["11.5", /count too/]),
})
