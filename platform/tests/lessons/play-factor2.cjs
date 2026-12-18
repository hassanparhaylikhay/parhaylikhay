// Play-through of "Factorising further": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("factorising-further", "play-factor2", {
  "gp-a3": async c => { await c.slip("5b(x+y)", /bracket/); await c.solve("gp-a3") },
  // right but not the form this step needs, then a sign slip named
  "x1-p2": async c => { await c.notYet("3(−2d−e)", /take out -3/); await c.slip("−3(2d−e)", /sign/); await c.solve("x1-p2") },
  "x1-out": async c => { await c.slip("(2d+e)(c+3)", /c - 3/); await c.solve("x1-out") },
  // a partial factorisation is kept as a line, and the next line finishes it
  "x2-ask": async c => { await c.notYet("x(3c+2b)−2y(3c+2b)", /in both parts/); await c.solve("x2-ask") },
  "x4-ask": async c => { await c.notYet("y(7+2x)−3(2x+7)", /same bracket/); await c.solve("x4-ask") },
  "ds-a1": async c => { await c.slip("(x−7)²", /One bracket needs/); await c.solve("ds-a1") },
  "ds-sq": async c => { await c.slip("4b", /16b/); await c.solve("ds-sq") },
  "x7-ask": async c => { await c.notYet("3(a²−4b²)", /square take away a square/); await c.solve("x7-ask") },
  "fq-pick": async c => { await c.tapStrip("pp0"); await c.noteLike(/add to/, "wrong pair"); await c.solve("fq-pick") },
  "x8-ask": async c => { await c.slip("(x+1)(x−6)", /Swap the signs/); await c.slip("(x+2)(x−3)", /add to give/); await c.solve("x8-ask") },
  "x10-ask": async c => { await c.notYet("4x²+8x−3x−6", /pairs/); await c.notYet("4x(x+2)−3(x+2)", /in both parts/); await c.solve("x10-ask") },
  "x12-ask": async c => { await c.notYet("x(6x²+5x−4)", /factorises too/); await c.slip("(2x−1)(3x+4)", /Keep the/); await c.solve("x12-ask") },
})
