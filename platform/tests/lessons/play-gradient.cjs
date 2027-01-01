// Play-through of "Coordinates and gradient": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

/** Drag a point of the plane from one world place to another, through the places between. */
async function dragPt(c, from, to, n = 12) {
  const scr = []
  for (let i = 0; i <= n; i++) { const p = await c.api("graphAt", from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n); if (p) scr.push(p) }
  await c.path(scr); await c.sleep(900)
}

/** Where a point is now. */
const at = (c, id) => c.page.evaluate(id => { const p = window.__beatScene.graph.pts.find(q => q.id === id); return [p.x, p.y] }, id)

playNumber("coordinates-and-gradient", "play-gradient", {
  "c-first": async c => { const p = await at(c, "p"); await dragPt(c, p, [p[0] - 2, p[1] + 1]); await c.noteLike(/Both numbers/, "both numbers changed"); await c.thenSays(/across/, "what the first number is"); await c.solve("c-first") },
  "c-left": async c => { const p = await at(c, "p"); await dragPt(c, p, [p[0] - 2, p[1]]); await c.noteLike(/still on the right/, "not far enough"); await c.thenSays(/negative/, "x is negative"); await c.solve("c-left") },
  "s-steep": async c => { const p = await at(c, "B"); await dragPt(c, p, [7, 2]); await c.noteLike(/Steeper/, "a gentle line"); await c.solve("s-steep") },
  "s-run": async c => { await c.slip("5", /Count from A/); await c.thenSays(/run/, "its name"); await c.solve("s-run") },
  "g-make": async c => { const p = await at(c, "B"); await dragPt(c, p, [4, 2]); await c.noteLike(/3 up for every/, "a third"); await c.solve("g-make") },
  "n-rise": async c => { await c.slip("2", /minus sign/); await c.solve("n-rise") },
  "f-pick": async c => { await c.pick(0); await c.noteLike(/from D to C/, "the two ways round"); await c.solve("f-pick") },
  "c2": async c => { await c.slip("7", /misses B/); await c.solve("c2") },
  "c5": async c => { await c.slip("2", /add that on/); await c.solve("c5") },
  "c-drag": async c => { await dragPt(c, await at(c, "p"), [4, 5]); await c.noteLike(/across first/, "the point swapped round"); await c.solve("c-drag") },
  "x1-plot": async c => { await c.tapGraphAt(6, 3); await c.noteLike(/across first/, "D swapped round"); await c.solve("x1-plot") },
  "x2-a": async c => { await c.slip("1\n-2", /wrong way round/); await c.solve("x2-a") },
  "s-which": async c => { await c.tapGraphAt(4.5, 2); await c.noteLike(/gentler/, "the gentle line"); await c.solve("s-which") },
  "s-arun": async c => { await c.slip("7", /starts at A/); await c.solve("s-arun") },
  "g-first": async c => { await c.slip("4/2", /run over the rise/); await c.solve("g-first") },
  "g-steeper": async c => { await dragPt(c, [5, 3], [6, 3]); await c.noteLike(/less steep/, "a gentler line"); await c.solve("g-steeper") },
  "n-grad": async c => { await c.slip("0.5", /sign/); await c.solve("n-grad") },
  "n-tap": async c => { await c.tapGraphAt(2, 4); await c.noteLike(/goes up/, "the line going up"); await c.solve("n-tap") },
  "n-build": async c => { await c.sleep(1500); await dragPt(c, [6, 6], [1, 4]); await c.noteLike(/goes up/, "a gradient of 2"); await c.solve("n-build") },
  "f-run": async c => { await c.slip("6", /where B is/); await c.solve("f-run") },
  "x4-rise": async c => { await c.slip("6", /negative/); await c.solve("x4-rise") },
  "x5-grad": async c => { await c.slip("12/4", /6 \+ 2/); await c.solve("x5-grad") },
  "x7-s1": async c => { await c.tapGraphAt(6, 1); await c.noteLike(/Move only 1 right/, "two across"); await c.solve("x7-s1") },
  "x8-p": async c => { await c.slip("8", /add the 1/); await c.solve("x8-p") },
})
