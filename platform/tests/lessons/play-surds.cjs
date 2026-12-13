// Play-through of "Surds": √16 tapped as a surd, 2√18 for √72 (right size,
// not finished), 3 for 5√7 − 2√7 (the √7 dropped), 5 + 2√3 for the grid,
// a cell with no partner tapped, 6 for 1 − 7, and 6 + 3√5 (the signs).
const { playNumber } = require("./number-lib.cjs")

playNumber("surds", "play-surds", {
  "su-pick": async c => { await c.tapStrip("a"); await c.noteLike(/whole number/, "√16"); await c.solve("su-pick") },
  "sp-72": async c => { await c.notYet("2√18", /simplified more/); await c.solve("sp-72") },
  "ad-3": async c => { await c.slip("3", /Keep the/); await c.solve("ad-3") },
  "br-sum": async c => { await c.slip("5+2√3", /three lots/); await c.solve("br-sum") },
  "pr-cancel": async c => { await c.tapXCell("0-0"); await c.noteLike(/no partner/, "the 7"); await c.solve("pr-cancel") },
  "r4-bot": async c => { await c.slip("6", /below zero/); await c.solve("r4-bot") },
  "r5-ans": async c => { await c.slip("6+3√5", /sign/); await c.solve("r5-ans") },
})
