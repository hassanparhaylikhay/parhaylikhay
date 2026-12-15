// Play-through of "Time, speed and rates": 3 15 for 3.15 pm, 1 h 95 min for
// the film (not yet), 2 h 84 min for the train, 25 for a quarter hour,
// 259.09 for Henry (not yet), 16 for the bus, 12 for Samantha's average.
const { playNumber } = require("./number-lib.cjs")

playNumber("time-speed-rates", "play-time", {
  "tc-315": async c => { await c.slip("3\n15", /add/); await c.solve("tc-315") },
  "hl-tot": async c => { await c.notYet("1\n95", /60 minutes/); await c.solve("hl-tot") },
  "x1-tot": async c => { await c.slip("2\n84", /normal numbers/); await c.solve("x1-tot") },
  "hd-q": async c => { await c.slip("25", /100/); await c.solve("hd-q") },
  "x8-ask": async c => { await c.notYet("259.09", /nearest dollar/); await c.solve("x8-ask") },
  "x9-ask": async c => { await c.slip("16", /divides/); await c.solve("x9-ask") },
  "y3-ask": async c => { await c.slip("12", /mean/); await c.solve("y3-ask") },
})
