// Play-through of "Functions": the machine beats and the guided parts with the usual wrong tries first, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("functions", "play-funcs", {
  "m-in4": async c => { await c.slip("12", /one more step/); await c.solve("m-in4") },
  "m-fneg": async c => { await c.slip("8", /a negative/); await c.solve("m-fneg") },
  "m-tap": async c => { await c.tapAtom("n3"); await c.noteLike(/It stays/, "tapped the 3"); await c.tapAtom("nx"); await c.moved("m-tap") },
  "b-out": async c => { await c.slip("22", /take it away/); await c.solve("b-out") },
  "b-eq": async c => { await c.pick(1); await c.noteLike(/It came out/, "20 put in"); await c.pick(0); await c.moved("b-eq") },
  "i-four": async c => { await c.slip("31", /goes back/); await c.solve("i-four") },
  "i-swap": async c => { await c.pick(1); await c.sleep(500); await c.pick(0); await c.moved("i-swap") },
  "c-in": async c => { await c.slip("-4", /into the second/); await c.solve("c-in") },
  "c-first": async c => { await c.pick(1); await c.noteLike(/next to the/, "g first"); await c.pick(0); await c.moved("c-first") },
  "x16-end": async c => { await c.slip("-46", /48/); await c.solve("x16-end") },
  "x16-pick": async c => { await c.pick(1); await c.noteLike(/below 50/, "range the wrong way"); await c.pick(0); await c.moved("x16-pick") },
})
