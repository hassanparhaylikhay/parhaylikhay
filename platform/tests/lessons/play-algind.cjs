// Play-through of "Indices in algebra": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("indices-in-algebra", "play-algind", {
  "mu-a1": async c => { await c.slip("24", /adds the indices/); await c.solve("mu-a1") },
  // a mistake of the rule, then one read part by part
  "mu-a2": async c => { await c.slip("7a^{7}", /numbers multiply/); await c.slip("10a^{12}", /adds the indices/); await c.slip("10a^{8}", /number is right. Check the power of a/); await c.solve("mu-a2") },
  "x1-ask": async c => { await c.slip("18a^{−3}", /index 1 is added/); await c.slip("9a^{−2}", /numbers multiply/); await c.solve("x1-ask") },
  "x2-ask": async c => { await c.slip("4y^{1÷8}", /multiply them/); await c.solve("x2-ask") },
  "x3-ask": async c => { await c.slip("7xy^{3}", /goes on the bottom/); await c.slip("8y^{3}÷x", /letters are right/); await c.solve("x3-ask") },
  "x5-b": async c => { await c.slip("3x^{6}", /number too/); await c.slip("9x^{5}", /multiplies the indices/); await c.solve("x5-b") },
  // right but not finished: kept as a line, and the next line finishes it
  "x6-ans": async c => { await c.notYet("x÷8^{1÷3}", /number with its power/); await c.solve("x6-ans") },
  "x7-ask": async c => { await c.slip("4÷x^{3}", /upside down/); await c.notYet("(x^{6}÷16)^{1÷2}", /every part inside the bracket/); await c.solve("x7-ask") },
  "x8-ans": async c => { await c.slip("x^{9}÷2", /2 too/); await c.solve("x8-ans") },
  "x10-ans": async c => { await c.slip("y^{4}÷(9x)", /9 too/); await c.solve("x10-ans") },
  "x11-ask": async c => { await c.slip("16", /index/); await c.solve("x11-ask") },
  "x13-ask": async c => { await c.slip("2.5", /negative/); await c.solve("x13-ask") },
  "x15-left": async c => { await c.slip("2^{n+2}", /multiplies the indices/); await c.solve("x15-left") },
})
