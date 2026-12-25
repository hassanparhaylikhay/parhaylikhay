// Play-through of "Speed-time graphs": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("speed-time-graphs", "play-speed", {
  "ng-up": async c => { await c.tapGraphAt(35, 10); await c.noteLike(/stays at 10/, "flat part"); await c.solve("ng-up") },
  // a guess: the wrong one is calm, then the lesson shows
  "ng-flat": async c => { await c.pick(0); await c.moved("ng-flat") },
  "ac-each": async c => { await c.slip("2", /Share the 10/); await c.solve("ac-each") },
  "de-ask": async c => { await c.slip("-1", /without a minus/); await c.solve("de-ask") },
  "x2-pick": async c => { await c.pick(0); await c.noteLike(/flat means a steady speed/, "stopped"); await c.pick(1); await c.moved("x2-pick") },
  "x3-acc": async c => { await c.slip("0.17", /significant figures/); await c.solve("x3-acc") },
  "ar-tri-ask": async c => { await c.slip("200", /half of the rectangle/); await c.solve("ar-tri-ask") },
  "x4-c": async c => { await c.slip("400", /Half of/); await c.solve("x4-c") },
  "x6-s": async c => { await c.slip("20", /top speed/); await c.solve("x6-s") },
  "x7-a": async c => { await c.slip("160", /Half of/); await c.solve("x7-a") },
  "x10-w": async c => { await c.slip("60", /5 times width/); await c.solve("x10-w") },
  "x5-tot": async c => { await c.slip("4100", /Halve it/); await c.slip("2100", /triangle on top/); await c.solve("x5-tot") },
  "x12-tri": async c => { await c.slip("12T", /halve 12T/); await c.solve("x12-tri") },
  "x12-wide": async c => { await c.slip("T-140", /take T away from 140/); await c.solve("x12-wide") },
  "c1": async c => { await c.pick(0); await c.noteLike(/only when the speed is 0/, "stopped"); await c.pick(1); await c.moved("c1") },
  "c4": async c => { await c.slip("40", /first part is a triangle/); await c.solve("c4") },
  "x13-flat": async c => { await c.tapGraphAt(60, 10); await c.noteLike(/until 80 seconds/, "too short"); await c.solve("x13-flat") },
})
