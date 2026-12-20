// Play-through of "Graphs of functions": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

/** Drag through world points on the graph (a part of a trace, a ruler turned the wrong way). */
async function dragWorld(c, pts) {
  const scr = []
  for (const q of pts) { const p = await c.api("graphAt", q[0], q[1]); if (p) scr.push(p) }
  await c.path(scr); await c.sleep(700)
}

playNumber("graphs-of-functions", "play-graphs", {
  "r-3": async c => { await c.slip("6", /3 times 3/); await c.solve("r-3") },
  "r-neg": async c => { await c.slip("-4", /negative times a negative/); await c.solve("r-neg") },
  "r-p2": async c => { await c.tapGraphAt(2, 2); await c.noteLike(/y is 4/, "right column, wrong height"); await c.solve("r-p2") },
  // a guess: the wrong one is calm, then the lesson shows
  "r-join": async c => { await c.pick(0); await c.moved("r-join") },
  "r-trace": async c => {
    const pts = []; for (let x = -3; x <= -1.5; x += 0.1) pts.push([x, x * x])
    await dragWorld(c, pts); await c.noteLike(/Keep going/, "trace let go early"); await c.solve("r-trace")
  },
  "t-n2a": async c => { await c.slip("8", /Three negatives/); await c.solve("t-n2a") },
  "x1-a": async c => { await c.slip("46", /-27/); await c.solve("x1-a") },
  "x3-a": async c => { await c.slip("20", /Divide 3\^3 by 2/); await c.solve("x3-a") },
  "x3-tap": async c => { await c.tapGraphAt(-1.4, 4.8); await c.noteLike(/less than 0/, "the maximum on the left"); await c.solve("x3-tap") },
  "x3-cross": async c => { await c.tapGraphAt(-1, 0); await c.noteLike(/does not cross there/, "not a crossing"); await c.solve("x3-cross") },
  "x4-add": async c => { await c.slip("1", /Keep going up/); await c.solve("x4-add") },
  "g-turn": async c => {
    const pts = []; for (let i = 0; i <= 10; i++) { const m = 1.5 + (0.5 * i) / 10; pts.push([3.1, 4 + m * 1.1]) }
    await dragWorld(c, pts); await c.noteLike(/cuts through/, "ruler not the tangent"); await c.solve("g-turn")
  },
  "x5-a": async c => { await c.slip("0", /power 0 is 1/); await c.solve("x5-a") },
})
