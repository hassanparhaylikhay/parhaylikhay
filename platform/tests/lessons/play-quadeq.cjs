// Play-through of "Quadratic equations": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("quadratic-equations", "play-quadeq", {
  "pz-tap": async c => { const p = await c.api("curveAt", "3"); await c.tap(p[0], p[1]); await c.sleep(500); await c.noteLike(/not on the/, "wrong place"); await c.solve("pz-tap") },
  "pz-ask": async c => { await c.slip("−3\n4", /wrong way round/); await c.solve("pz-ask") },
  "x1-roots": async c => { await c.slip("6\n5", /is right/); await c.solve("x1-roots") },
  "x2-roots": async c => { await c.slip("0\n1.67", /not 5 div 3/); await c.solve("x2-roots") },
  // a right value in the wrong form, then the usual slips
  "cs-a1": async c => { await c.notYet("x²+8x", /bracket squared/); await c.slip("(x+8)²−64", /Halve/); await c.solve("cs-a1") },
  "x4-ask": async c => { await c.slip("(x+5)²+6", /Take away the/); await c.solve("x4-ask") },
  "x5-ask": async c => { await c.slip("5\n19", /Move the/); await c.solve("x5-ask") },
  "x6-ab": async c => { await c.slip("3\n−16", /Half of/); await c.solve("x6-ab") },
  "qf-c": async c => { await c.slip("1", /sign/); await c.solve("qf-c") },
  "qf-disc": async c => { await c.slip("17", /c is -1/); await c.solve("qf-disc") },
  "qf-plus": async c => { await c.slip("−5+√33÷4", /whole top/); await c.notYet("0.186", /round/); await c.solve("qf-plus") },
  "x9-zero": async c => { await c.slip("2x²−3x−24", /becomes/); await c.solve("x9-zero") },
})
