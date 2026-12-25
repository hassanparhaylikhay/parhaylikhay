// Play-through of "Parallel and perpendicular lines": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

/** Drag a point of the plane from one world place to another, through the places between. */
async function dragPt(c, from, to, n = 12) {
  const scr = []
  for (let i = 0; i <= n; i++) { const p = await c.api("graphAt", from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n); if (p) scr.push(p) }
  await c.path(scr); await c.sleep(900)
}

playNumber("parallel-and-perpendicular", "play-perp", {
  "pa-drag": async c => { await dragPt(c, [0, 1], [-2, 4]); await c.noteLike(/steeper/, "a steeper line"); await c.solve("pa-drag") },
  "pa-tap": async c => { await c.tapGraphAt(1, -2); await c.noteLike(/goes down/, "the line going down"); await c.solve("pa-tap") },
  "pa-pick": async c => { await c.pick(0); await c.noteLike(/gradient is 5/, "y = 5x + 2"); await c.solve("pa-pick") },
  "pa-m": async c => { await c.slip("-1", /crosses the y-axis/); await c.solve("pa-m") },
  "pa-slide": async c => { await dragPt(c, [0, 0], [0, -5]); await c.noteLike(/Slide it down/, "not far enough"); await c.solve("pa-slide") },
  "pa-c": async c => { await c.slip("1", /takes it away/); await c.solve("pa-c") },
  "x1-a": async c => { await c.tapGraphAt(-2, 4); await c.noteLike(/Line 2 is/, "line 2"); await c.solve("x1-a") },
  "x2-a": async c => { await c.slip("3", /crosses the y-axis/); await c.solve("x2-a") },
  "x2-c": async c => { await c.slip("3", /takes it away/); await c.solve("x2-c") },
  "pa-m1": async c => { await c.slip("3", /goes like this/); await c.solve("pa-m1") },
  "pe-tap": async c => { await c.tapGraphAt(2, -1); await c.noteLike(/only flips it/, "flipped, not turned"); await c.solve("pe-tap") },
  "x5": async c => { await c.openSlip("m=2÷3", /upside down too/); await c.playOpen("x5") },
  "x6": async c => { await c.openSlip("m=2÷5", /change its sign too/); await c.playOpen("x6") },
  "c2": async c => { await c.slip("3÷4", /upside down too/); await c.solve("c2") },
  "pe-drag": async c => { await dragPt(c, [4, 1], [3, 4]); await c.noteLike(/Upside down is right/, "sign kept"); await c.solve("pe-drag") },
  "pe-a": async c => { await c.slip("0.25", /change its sign/); await c.solve("pe-a") },
  "pe-b": async c => { await c.slip("-2.5", /change its sign/); await c.solve("pe-b") },
  "x3-b": async c => { await c.slip("-3", /upside down too/); await c.solve("x3-b") },
  "pq-m": async c => { await c.slip("2", /parallel/); await c.solve("pq-m") },
  "x4-l": async c => { await c.slip("0.6", /Check the sign/); await c.solve("x4-l") },
  "x4-c": async c => { await c.slip("3", /negative/); await c.solve("x4-c") },
  "x7-mid": async c => { await c.slip("-1\n4", /half the step/); await c.solve("x7-mid") },
  "x7-c": async c => { await c.slip("1.5", /takes it away/); await c.solve("x7-c") },
})
