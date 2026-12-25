// Play-through of "Solving equations": the balance and the first steps from the scene, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("solving-equations", "play-equations", {
  "m1-1": async c => { await c.slip("17", /./); await c.solve("m1-1") },
  // the first question of each sort, done together: a wrong try at a step here and there
  "x1-1": async c => { await c.slip("2", /below zero/); await c.solve("x1-1") },
  "n1-1": async c => { await c.slip("3", /negative/); await c.solve("n1-1") },
  "x5-exp": async c => { await c.slip("3x−4", /multiplies/); await c.solve("x5-exp") },
  "x5-0": async c => { await c.slip("3x−17", /add 5/); await c.solve("x5-0") },
  n2: async c => { await c.slip("−2x+6", /-6/); await c.solve("n2") },
})
