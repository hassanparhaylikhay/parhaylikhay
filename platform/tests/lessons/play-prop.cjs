// Play-through of "Proportion": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

playNumber("proportion", "play-prop", {
  "dp-four": async c => { await c.slip("8", /twice two pens/); await c.solve("dp-four") },
  "dp-per4": async c => { await c.slip("48", /divide the cost by the pens/); await c.solve("dp-per4") },
  "dk-k": async c => { await c.slip("48", /multiplied by 4/); await c.slip("4/12", /not 4 by 12/); await c.solve("dk-k") },
  "x1-k": async c => { await c.slip("243", /Divide 27 by 9/); await c.solve("x1-k") },
  "x2-k": async c => { await c.slip("125/1.5", /cost by the juice/); await c.solve("x2-k") },
  // the squares pulled into 4 rows, too far first
  "ip-pull": async c => { await c.rows(6); await c.noteLike(/Push it back up/, "too many rows"); await c.rows(4); await c.moved("ip-pull") },
  "ip-8": async c => { await c.slip("12", /fewer in each row/); await c.solve("ip-8") },
  "ik-k": async c => { await c.slip("8/3", /Multiply 8 by 3/); await c.solve("ik-k") },
  "x3-y": async c => { await c.slip("-15", /negative divided by a negative/); await c.solve("x3-y") },
  "sq-4": async c => { await c.slip("2", /Count the squares/); await c.solve("sq-4") },
  "x4-k": async c => { await c.slip("2", /Divide 8 by 16/); await c.solve("x4-k") },
  "x5-ask": async c => { await c.slip("6", /2 times 2 times 2/); await c.solve("x5-ask") },
  "x9-p": async c => { await c.slip("0.0625", /square root/); await c.solve("x9-p") },
  "wf-1": async c => { await c.slip("kx^{2}", /directly proportional/); await c.slip("x^{2}/k", /goes on top/); await c.solve("wf-1") },
  "wf-4": async c => { await c.slip("k/x^{2}+1", /Keep the bracket/); await c.solve("wf-4") },
  "x13-br": async c => { await c.slip("-25", /Two negatives/); await c.solve("x13-br") },
  "x14-y": async c => { await c.slip("0.25", /Square it/); await c.solve("x14-y") },
  "x15-x": async c => { await c.slip("t/8", /Multiply both sides by 4/); await c.solve("x15-x") },
})
