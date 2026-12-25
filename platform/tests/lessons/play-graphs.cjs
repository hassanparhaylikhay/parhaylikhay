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
    // it stops too early, then point to point with a ruler
    await c.stroke(x => x * x, -3, -0.5); await c.noteLike(/first cross to the last/, "half the curve")
    // (on a phone's small graph a ruled line is the curve to within a finger's width)
    if (!(+process.env.W < 700)) {
      const pts = []; for (let k = -3; k < 3; k++) for (let u = 0; u < 1; u += 0.1) pts.push([k + u, k * k + (2 * k + 1) * u])
      pts.push([3, 9])
      await dragWorld(c, pts); await c.noteLike(/straight lines|misses/, "ruled lines")
    }
    await c.solve("r-trace")
  },
  "x2-draw": async c => { await c.stroke(x => (x ** 3 - 5 * x + 4) * 0.4, -3, 3); await c.noteLike(/misses the cross|first cross/, "a flat curve"); await c.solve("x2-draw") },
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
  "u-half": async c => { await c.slip("1", /How many halves/); await c.solve("u-half") },
  "u-zero": async c => { await c.pick(0); await c.noteLike(/Nothing times 0/, "2 divided by 0"); await c.pick(2); await c.moved("u-zero") },
  "x6-a": async c => { await c.slip("1.75", /add 2/); await c.solve("x6-a") },
  "x6-grad": async c => { await c.slip("1.75", /negative/); await c.solve("x6-grad") },
  "x6-line": async c => { await c.tapGraphAt(2, 1); await c.noteLike(/makes 4/, "a point off the line"); await c.solve("x6-line") },
  "c4": async c => { await c.slip("-3", /not -3/); await c.solve("c4") },
  "x5-a": async c => { await c.slip("0", /power 0 is 1/); await c.solve("x5-a") },
})
