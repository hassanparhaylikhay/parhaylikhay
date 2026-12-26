// Play-through of "Pie charts": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("pie-charts", "play-pie", {
  "sl-each": slips(["12", /how many there are/]),
  "sl-van": slips(["30", /That is one friend/]),
  "sl-two": slips(["4\n60", /Each one is 30/]),
  "bg-fifty": slips(["18000", /so divide/]),
  "bg-tea": slips(["105", /don't round/]),
  "rp-bus": slips(["900", /only 60 people/]),
  "rp-frac": slips(["360\n90", /upside down/]),
  "rp-each": slips(["0.2", /people divided by degrees/]),
  "x3-yoga": slips(["165", /square corner/]),
  "x3-ii": slips(["75\n240", /degrees too/]),
  "x5": slips(["900", /everybody/]),
  "x6": slips(["32", /count too/]),
  "x7-senior": slips(["120", /not a half/]),
  "x8-b": async (c, id) => { await c.notYet("80\n120\n160", /can still be divided by 40/); await c.solve(id) },
  "x8-c": slips(["18", /all the girls/]),
  "c1": slips(["12", /That is one person/]),
  "c3": slips(["116", /count too/]),
  "c5": slips(["144\n216", /whole circle/]),
})
