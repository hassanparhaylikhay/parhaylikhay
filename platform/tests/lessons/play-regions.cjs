// Play-through of "Regions and inequalities": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

/** Drag P from where it is to another place. */
async function dragP(c, to, n = 12) {
  const from = await c.page.evaluate(() => { const p = window.__beatScene.graph.pts.find(q => q.id === "P"); return [p.x, p.y] }), scr = []
  for (let i = 0; i <= n; i++) { const p = await c.api("graphAt", from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n); if (p) scr.push(p) }
  await c.path(scr); await c.sleep(900)
}

playNumber("regions-and-inequalities", "play-regions", {
  "r-line": async c => { await c.tapGraphAt(3, 2); await c.noteLike(/how far across/, "x is 3"); await c.solve("r-line") },
  "r-drag": async c => { await dragP(c, [2, 1]); await c.noteLike(/exactly 2/, "on the line"); await c.solve("r-drag") },
  "r-solid": async c => { await c.pick(1); await c.noteLike(/equal to/, "said no"); await c.solve("r-solid") },
  "r-dash": async c => { await c.pick(0); await c.noteLike(/not more than/, "said yes"); await c.solve("r-dash") },
  "s-drag": async c => { await dragP(c, [3, 1]); await c.noteLike(/y is less/, "still below"); await c.solve("s-drag") },
  "s-below": async c => { await c.tapGraphAt(-2, 3); await c.noteLike(/more than x/, "above the line"); await c.solve("s-below") },
  "s-origin": async c => { await c.tapGraphAt(1, 2); await c.noteLike(/on the line too/, "on the line"); await c.tapGraphAt(-2, 3); await c.sleep(500); await c.voiceLike(/is in the region/, "a point that fits"); await c.solve("s-origin") },
  "s-origin2": async c => { await c.tapGraphAt(3, 0); await c.noteLike(/on the other side/, "the wrong side"); await c.solve("s-origin2") },
  "x2": async c => { await c.openSlip("y≥x+1", /doesn't fit/); await c.openSlip("y≤x+5", /Right gradient/); await c.playOpen("x2") },
  "x3": async c => { await c.openSlip("y≤2", /broken/); await c.playOpen("x3") },
  "x4": async c => { await c.openSlip("y≥2", /uses/); await c.playOpen("x4") },
  "c5": async c => { await c.tapGraphAt(1, 0); await c.noteLike(/broken line/, "on the line x = 1"); await c.solve("c5") },
  "r-left": async c => { await c.tapGraphAt(4, 0); await c.noteLike(/more than 2/, "the right side"); await c.solve("r-left") },
  "r-up": async c => { await c.tapGraphAt(0, -2); await c.noteLike(/less than 1/, "below the line"); await c.solve("r-up") },
  "r-which": async c => { await c.pick(1); await c.noteLike(/broken/, "y ≤ −1"); await c.solve("r-which") },
  "r-which2": async c => { await c.pick(1); await c.noteLike(/solid/, "x > −2"); await c.solve("r-which2") },
  "s-put": async c => { await c.pick(0); await c.noteLike(/not less than/, "said yes"); await c.solve("s-put") },
  "s-tap": async c => { await c.tapGraphAt(-2, 2); await c.noteLike(/did not fit/, "the side with O"); await c.solve("s-tap") },
  "s-xy": async c => { await c.tapGraphAt(4, 4); await c.noteLike(/Test/, "the side without O"); await c.solve("s-xy") },
  "h-a1": async c => { await c.pick(1); await c.noteLike(/solid/, "broken for ≥"); await c.solve("h-a1") },
  "h-a2": async c => { await c.tapGraphAt(3, 3); await c.noteLike(/stay clear/, "the side that fits"); await c.solve("h-a2") },
  "h-b1": async c => { await c.pick(0); await c.noteLike(/broken/, "solid for <"); await c.solve("h-b1") },
  "h-c2": async c => { await c.tapGraphAt(0, 2); await c.noteLike(/It fits/, "the side with O"); await c.solve("h-c2") },
  "h-in": async c => { await c.tapGraphAt(5, 1); await c.noteLike(/shaded part/, "outside R"); await c.solve("h-in") },
  "x1-x": async c => { await c.pick(1); await c.noteLike(/other side/, "x ≤ 1"); await c.solve("x1-x") },
  "x1-y": async c => { await c.pick(3); await c.noteLike(/solid/, "y < 5"); await c.solve("x1-y") },
  "x1-l": async c => { await c.slip("2x-1", /sign of c/); await c.solve("x1-l") },
  "x4-k": async c => { await c.tapGraphAt(6, 7); await c.noteLike(/outside/, "(6, 7)"); await c.solve("x4-k") },
})
