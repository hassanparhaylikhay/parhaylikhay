// Play-through of "Solving equations": the balance and the first steps from the scene, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("solving-equations", "play-equations", {
  "m1-1": async c => { await c.slip("17", /./); await c.solve("m1-1") },
})
