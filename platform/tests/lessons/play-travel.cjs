// Play-through of "Travel and conversion graphs": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

const hm = (h, m) => h * 60 + m
playNumber("travel-graphs", "play-travel", {
  // a place off the line, then the right one
  "cv-tap": async c => { await c.tapGraphAt(64, 20); await c.noteLike(/Go up from 64/, "below the line"); await c.solve("cv-tap") },
  "cv-read": async c => { await c.slip("64", /Read the miles/); await c.solve("cv-read") },
  "x1-tap": async c => { await c.tapGraphAt(56, 100); await c.noteLike(/Dollars go along the bottom/, "axes swapped"); await c.solve("x1-tap") },
  "x2-read": async c => { await c.slip("64", /Read the pounds/); await c.solve("x2-read") },
  // a section of the line: the first part is moving, not stopped
  "jg-stop": async c => { await c.tapGraphAt(10, 3); await c.noteLike(/he is moving/, "moving part"); await c.solve("jg-stop") },
  "jg-long": async c => { await c.slip("35", /sets off again/); await c.solve("jg-long") },
  "jg-fast": async c => { await c.tapGraphAt(40, 7); await c.noteLike(/less steep/, "slower part"); await c.solve("jg-fast") },
  "sp-km": async c => { await c.slip("2", /further, not less/); await c.solve("sp-km") },
  "sp-3": async c => { await c.slip("0.2", /each minute/); await c.solve("sp-3") },
  "x3-time": async c => { await c.slip("1.3", /half an hour/); await c.solve("x3-time") },
  "x4-s": async c => { await c.slip("54", /from B to C/); await c.slip("0.2", /each minute/); await c.slip("77", /21 km and C is at 27/); await c.solve("x4-s") },
  "c3": async c => { await c.slip("75", /How many lots of 15/); await c.solve("c3") },
  "x5-min": async c => { await c.slip("15", /walk there/); await c.solve("x5-min") },
  "x6-end": async c => { await c.tapGraphAt(hm(8, 40), 1200); await c.noteLike(/15 minutes after/, "wrong time"); await c.solve("x6-end") },
  "x7-far": async c => { await c.slip("800", /how far from the shop/); await c.solve("x7-far") },
  "x9-time": async c => { await c.slip("42*35", /distance/); await c.solve("x9-time") },
})
