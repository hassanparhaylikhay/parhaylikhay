// Play-through of "Estimating the mean": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("estimating-the-mean", "play-grouped", {
  "m-15": slips(["5", /more than 10/], ["30", /halve it/]),
  "m-wide": slips(["15", /half of the width/]),
  "e-four": slips(["19", /four times/]),
  "e-mean": slips(["45", /You divided by 4/], ["23", /end of each group/]),
  "x1-mean": slips(["2710", /is the total/]),
  "x4-i": slips(["26", /they count too/]),
  "x6-pq": slips(["41", /ones we know/]),
  "x6-q": slips(["300", /divide by 20/]),
  "x7": slips(["8\n10", /mean would be/], ["9\n8", /add up to 50/]),
  "c1": slips(["12.5", /half of the width/]),
})
