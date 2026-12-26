// Play-through of "Reading a cumulative frequency curve": every dot slid along its curve and every reading typed, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("reading-cumulative-frequency", "play-cumread", {
  "a-above": slips(["20", /or shorter/]),
  "a-158": slips(["60", /want the others/]),
  "m-read": slips(["40", /count/]),
  "q-three": slips(["20", /one quarter/]),
  "p-30": slips(["56", /other/]),
  "p-tall2": slips(["145.5", /shortest/]),
  "x3-b": slips(["226", /lightest/]),
  "x4-iii": slips(["132", /want the others/], ["28", /percentage/]),
})
