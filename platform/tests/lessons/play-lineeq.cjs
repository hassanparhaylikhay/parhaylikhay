// Play-through of "Equation of a line": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

async function dragPt(c, from, to, n = 12) {
  const scr = []
  for (let i = 0; i <= n; i++) { const p = await c.api("graphAt", from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n); if (p) scr.push(p) }
  await c.path(scr); await c.sleep(900)
}
/** the line y = 2x + 1 is green while the point held on it fits, and only then */
async function lineLit(c, want, where) {
  const on = await c.page.evaluate(() => (window.__beatScene.dl["lg:l"] ?? 0) > 0.5)
  await c.expect(on === want, `the line is ${on ? "lit" : "not lit"} at ${where}`)
}

playNumber("equation-of-a-line", "play-lineeq", {
  "i-0": async c => { await c.slip("2", /is 0, not 2/); await c.solve("i-0") },
  "i-3": async c => { await c.tapGraphAt(3, 6); await c.noteLike(/Then add 1/, "only doubled"); await c.solve("i-3") },
  "i-half": async c => { await c.slip("3", /Now add 1/); await c.solve("i-half") },
  "i-free": async c => {
    await dragPt(c, [4, 6], [3, 7]); await lineLit(c, true, "(3, 7)")
    await dragPt(c, [3, 7], [3, 4]); await lineLit(c, false, "(3, 4)")
    await c.solve("i-free")
  },
  "i-when": async c => { await c.pick(0); await c.noteLike(/isn't lit/, "close to the line"); await c.solve("i-when") },
  "i-type": async c => { await c.slip("2\n6", /doesn't fit/); await c.solve("i-type") },
  "i-far": async c => { await c.notYet("3\n7", /still see it/); await c.solve("i-far") },
  "e-4": async c => { await c.slip("7", /add 3/); await c.solve("e-4") },
  "e-rule": async c => { await c.pick(1); await c.noteLike(/is 4, not 2/, "y = 2x + 2"); await c.solve("e-rule") },
  "g-steep": async c => { await c.pick(1); await c.noteLike(/same point/, "moves up"); await c.solve("g-steep") },
  "g-rise": async c => { await c.slip("1", /to the right/); await c.solve("g-rise") },
  "g-make": async c => { await dragPt(c, [1, 3], [1, 2]); await c.noteLike(/goes up/, "y = 2x"); await c.solve("g-make") },
  "g-still": async c => { await c.tapGraphAt(1, 1); await c.noteLike(/Not every line/, "(1, 1)"); await c.solve("g-still") },
  "g-lifted": async c => { await c.tapGraphAt(0, 0); await c.noteLike(/old line/, "the origin"); await c.solve("g-lifted") },
  "e-test": async c => { await c.pick(1); await c.noteLike(/it fits/, "said no"); await c.solve("e-test") },
  "k-b1": async c => { await dragPt(c, [0, 1], [0, 2]); await c.noteLike(/That is \+2/, "c of +2"); await c.solve("k-b1") },
  "k-b2": async c => { await dragPt(c, [1, -1], [1, 0]); await c.noteLike(/gradient 2\. We want 3/, "a gradient of 2"); await c.solve("k-b2") },
  "e-off": async c => { await c.pick(0); await c.noteLike(/is 9, not 6/, "said yes"); await c.solve("e-off") },
  "k-m": async c => { await c.slip("0.5", /run over the rise/); await c.solve("k-m") },
  "k-c": async c => { await c.slip("2", /That is the gradient/); await c.solve("k-c") },
  "k-slid": async c => { await c.pick(0); await c.noteLike(/stayed at 2/, "the wrong number"); await c.solve("k-slid") },
  "k-turned": async c => { await c.pick(1); await c.noteLike(/same place/, "the wrong number"); await c.solve("k-turned") },
  "k-read": async c => { await c.slip("-3", /That is c/); await c.solve("k-read") },
  "k-ask7": async c => { await c.slip("4", /minus sign/); await c.solve("k-ask7") },
  "d-c": async c => { await c.tapGraphAt(0, 3); await c.noteLike(/That is \+3/, "c of +3"); await c.solve("d-c") },
  "d-s1": async c => { await c.tapGraphAt(2, -2); await c.noteLike(/2 across and 1 up/, "the step on its side"); await c.solve("d-s1") },
  "r-move1": async c => { await c.act(); await c.pick(1); await c.noteLike(/opposite/, "+3x kept"); await c.solve("r-move1") },
  "r-m": async c => { await c.slip("1.5", /minus sign/); await c.solve("r-m") },
  "x2-c": async c => { await c.slip("0\n-5", /before dividing/); await c.solve("x2-c") },
  "x3-a": async c => { await c.slip("0\n6", /That is 2y/); await c.solve("x3-a") },
  "x4-l4": async c => { await c.slip("8", /Divide by 2/); await c.solve("x4-l4") },
  "x4-b": async c => { await c.tapGraphAt(2.5, 4); await c.noteLike(/No other line/, "line 3"); await c.solve("x4-b") },
  "x5-c": async c => { await c.tapGraphAt(1, 6); await c.noteLike(/not 1/, "line 1"); await c.solve("x5-c") },
  "x6": async c => { await c.openSlip("3h+2×7=5", /wrong way round/); await c.playOpen("x6") },
  "v-x": async c => { await c.pick(1); await c.noteLike(/It changes/, "y is 3"); await c.solve("v-x") },
  "v-t1": async c => { await c.tapGraphAt(2, 0.5); await c.noteLike(/to the left/, "x = 2"); await c.solve("v-t1") },
  "x7-bc": async c => { await c.pick(2); await c.noteLike(/same for both/, "y = 3"); await c.solve("x7-bc") },
  "x8-eq": async c => { await c.slip("-2x-3", /sign of c/); await c.solve("x8-eq") },
  "x8-c": async c => { await c.slip("5", /That is C/); await c.solve("x8-c") },
  "x9-c": async c => { await c.slip("11", /negative/); await c.solve("x9-c") },
  "x10": async c => { await c.openSlip("m=1÷2", /run over the rise/); await c.playOpen("x10") },
  "x11": async c => { await c.openSlip("m=1÷2", /goes down/); await c.playOpen("x11") },
  "x12-on": async c => { await c.pick(1); await c.noteLike(/It fits/, "said no"); await c.solve("x12-on") },
})
