// Play-through of "Negative numbers": 8 for the thermometer at -8 (needs a
// minus), 1 for the gap from -4 to 3 (it crosses zero), -18 for 7 - (-25),
// 8 for -3 x -1 ... then the right answers; the drag beats are dragged.
const { playNumber } = require("./number-lib.cjs")

playNumber("negative-numbers", "play-negative", {
  "bz-read": async c => { await c.slip("8", /minus/); await c.solve("bz-read") },
  "df-ask": async c => { await c.slip("1", /crosses zero/); await c.solve("df-ask") },
  "x14-ask": async c => { await c.slip("−18", /same as adding/); await c.solve("x14-ask") },
  "mu-p1": async c => { await c.slip("−3", /up by/); await c.solve("mu-p1") },
  "x15-ask": async c => { await c.slip("−40", /Same signs/); await c.solve("x15-ask") },
})
