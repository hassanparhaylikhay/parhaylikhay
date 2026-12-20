// Play-through of "Length and midpoint": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

async function dragPt(c, from, to, n = 12) {
  const scr = []
  for (let i = 0; i <= n; i++) { const p = await c.api("graphAt", from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n); if (p) scr.push(p) }
  await c.path(scr); await c.sleep(900)
}

playNumber("length-and-midpoint", "play-length", {
  "l-ab2": async c => { await c.slip("7", /Square each one/); await c.solve("l-ab2") },
  "l-ab": async c => { await c.slip("25", /square root/); await c.solve("l-ab") },
  "l-drag": async c => { await dragPt(c, [5, 4], [5, 1]); await c.noteLike(/row and column/, "B on A's row"); await c.solve("l-drag") },
  "n-ab2": async c => { await c.slip("-28", /not -64/); await c.solve("n-ab2") },
  "x1-n": async c => { await c.slip("18", /Square each one/); await c.solve("x1-n") },
  "x3-n": async c => { await c.slip("52", /square 4 out/); await c.solve("x3-n") },
  "x4-len": async c => { await c.notYet("8.2", /3 significant/); await c.solve("x4-len") },
  "m-drag": async c => { await dragPt(c, [2.5, 2], [3.25, 2.5]); await c.noteLike(/nearer to A/, "M short of the middle"); await c.solve("m-drag") },
  "m-y": async c => { await c.slip("2", /half the gap/); await c.solve("m-y") },
  "x5-m": async c => { await c.slip("1.5\n-3", /half the step/); await c.solve("x5-m") },
  "x8-tap": async c => { await c.tapGraphAt(1, 3); await c.noteLike(/From M/, "a wrong place"); await c.solve("x8-tap") },
  "x10-b": async c => { await c.slip("-4\n2", /found that end already/); await c.solve("x10-b") },
})
