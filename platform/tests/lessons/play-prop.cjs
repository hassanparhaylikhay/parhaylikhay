// Play-through of "Proportion": the by-hand beats and the guided questions with the usual wrong tries first, the other exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("proportion", "play-prop", {
  "dp-two": async c => { await c.slip("5", /another/); await c.solve("dp-two") },
  "dp-four": async c => { await c.slip("8", /twice two pens/); await c.solve("dp-four") },
  "dp-double": async c => { await c.pick(1); await c.noteLike(/Look at the arrows/, "adds 2"); await c.solve("dp-double") },
  "dp-per4": async c => { await c.slip("48", /Here we divide/); await c.solve("dp-per4") },
  "dp-letters": async c => { await c.slip("x+3", /3 times the pens/); await c.solve("dp-letters") },
  "x1-put": async c => { await c.slip("9\n27", /wrong way round/); await c.solve("x1-put") },
  "x1-k": async c => { await c.slip("243", /Divide 27 by 9/); await c.solve("x1-k") },
  "x1-r": async c => { await c.slip("99", /Divide 33 by 3/); await c.solve("x1-r") },
  // the squares pulled into 4 rows, too far first
  "ip-pull": async c => { await c.rows(6); await c.noteLike(/Push it back up/, "too many rows"); await c.rows(4); await c.moved("ip-pull") },
  "ip-8": async c => { await c.slip("12", /fewer in each row/); await c.solve("ip-8") },
  "ip-xy": async c => { await c.pick(1); await c.noteLike(/divides when it crosses/, "multiplied"); await c.solve("ip-xy") },
  "x3-put": async c => { await c.slip("-50\n-10", /this box is for x|This box is for x/); await c.solve("x3-put") },
  "x3-k": async c => { await c.slip("150", /negative/); await c.solve("x3-k") },
  "x3-y": async c => { await c.slip("-15", /negative divided by a negative/); await c.solve("x3-y") },
  "sq-4": async c => { await c.slip("2", /This one has 16/); await c.solve("sq-4") },
  "x4-f": async c => { await c.slip("kx", /square of x/); await c.solve("x4-f") },
  "x4-k": async c => { await c.slip("2", /divide 8 by 16/); await c.solve("x4-k") },
  "x4-y": async c => { await c.slip("1.5", /Square the 3 first/); await c.solve("x4-y") },
  "cu-2": async c => { await c.slip("7", /hidden at the back/); await c.solve("cu-2") },
  "x5-ask": async c => { await c.slip("6", /2 times 2 times 2/); await c.solve("x5-ask") },
  "wf-1": async c => { await c.slip("kx²", /directly proportional/); await c.slip("x²/k", /goes on top/); await c.solve("wf-1") },
  "x10-sq": async c => { await c.slip("20", /10 times 10/); await c.solve("x10-sq") },
  "wf-4": async c => { await c.slip("k/x²+1", /Keep the bracket/); await c.solve("wf-4") },
  "x15-k": async c => { await c.slip("4t", /divides when it crosses/); await c.solve("x15-k") },
  "x15-x": async c => { await c.slip("t/8", /divide 8 by t/); await c.solve("x15-x") },
})
