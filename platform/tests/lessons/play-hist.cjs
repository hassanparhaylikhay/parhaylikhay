// Play-through of "Histograms": the students spread out, every density typed, every bar pulled out by its corner and every bar read back, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("histograms", "play-hist", {
  "s-guess": slips(["2", /twice as wide/]),
  "s-full": slips(["8", /bottom line/]),
  "d-each": slips(["40", /Share/]),
  "d-ten": slips(["80", /Divide/]),
  "x5-28": slips(["35", /Only/]),
  "x5-pc": slips(["28", /how many days/]),
  "x7-h": slips(["6.4", /difference/]),
  "x8-46": slips(["23", /frequency/]),
})
