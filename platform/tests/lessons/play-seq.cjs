// Play-through of "Sequences": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("sequences", "play-seq", {
  "tr-count": async c => { await c.slip("9", /top and the bottom/); await c.solve("tr-count") },
  "tr-tap": async c => { await c.tapSeqCell("pc:0"); await c.noteLike(/1st term/, "wrong term"); await c.solve("tr-tap") },
  "x1-p4": async c => { await c.slip("13", /add 3/); await c.solve("x1-p4") },
  "x2-ask": async c => { await c.slip("16", /Multiply by 2 first/); await c.slip("26", /add 3 as well/); await c.solve("x2-ask") },
  "x3-ask": async c => { await c.slip("−21", /negative number squared/); await c.solve("x3-ask") },
  "x4-ask": async c => { await c.slip("2\n4", /One is right/); await c.solve("x4-ask") },
  "nt-use": async c => { await c.slip("100", /Multiply first/); await c.solve("nt-use") },
  "x7-ask": async c => { await c.slip("8\n35\n80", /Square n first/); await c.slip("−1\n2\n11", /n = 1|n=1/); await c.solve("x7-ask") },
  "x8-ask": async c => { await c.slip("216", /Only the n is cubed/); await c.solve("x8-ask") },
  // the usual slips, then a rule written out and compared with the sequence
  "x9-ask": async c => { await c.slip("n+6", /adds 6 to the position/); await c.slip("6n+1", /gives 7 first/); await c.slip("7n−6", /goes up by 7/); await c.solve("x9-ask") },
  "x11-ask": async c => { await c.slip("4n+31", /go down/); await c.solve("x11-ask") },
  "x13-next": async c => { await c.slip("7k−1", /in a bracket/); await c.solve("x13-next") },
  "x17-whole": async c => { await c.slip("37", /152/); await c.solve("x17-whole") },
  "x18-step": async c => { await c.slip("−12", /all 3 steps/); await c.solve("x18-step") },
  "x20-ask": async c => { await c.slip("3^{n}", /one step earlier/); await c.solve("x20-ask") },
  "x22-ask": async c => { await c.slip("2^{n+1}+3", /3 less/); await c.solve("x22-ask") },
  "x25-ask": async c => { await c.slip("4n²+1", /half the second difference/); await c.solve("x25-ask") },
  "x27-ans": async c => { await c.slip("n²", /2, 4, 6 more/); await c.slip("n²+3n", /Your rule gives 4, 10, 18/); await c.solve("x27-ans") },
  "c1": async c => { await c.slip("30", /subtract 2/); await c.solve("c1") },
  "x28-ans": async c => { await c.slip("5n−2", /Add the square/); await c.solve("x28-ans") },
})
