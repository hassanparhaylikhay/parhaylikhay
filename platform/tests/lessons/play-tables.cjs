// Play-through of "Averages from a table": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("averages-from-a-table", "play-tables", {
  "tb-all": slips(["4", /how many piles/], ["6", /numbers of brothers/]),
  "mn-four": slips(["7", /four times/]),
  "mn-mean": slips(["4.75", /not 4/]),
  "mn-cars2": slips(["7.25", /You divided by 4/]),
  "ra-cars": slips(["5", /how many houses/]),
  "md-25": slips(["12.5", /Add 1 first/]),
  "md-half": slips(["10.5", /middle place/]),
  "x1-place": slips(["10", /Add 1 first/]),
  "x1-mean": slips(["6", /You divided by 6/]),
  "x3-i": slips(["11", /how many children/]),
  "x4-b": slips(["11", /You divided by 5/]),
  "x5-b": slips(["42", /Keith/]),
  "x7": slips(["9\n8", /mean would be 2.23/], ["10\n8", /add up to 60/]),
  "x8-a": slips(["5", /equally often/]),
  "c1": slips(["9", /how many students/]),
})
