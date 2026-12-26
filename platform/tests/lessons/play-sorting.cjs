// Play-through of "Sorting data": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

/** Tap the wrong row of the table (or a wrong box) and hear why. */
const wrongRow = (row, re) => async (c, id) => {
  const p = await c.api("statPlace", row)
  if (!p) return c.fail(`${id}: nothing called ${row}`)
  await c.tap(p[0], p[1]); await c.sleep(600)
  await c.noteLike(re, id)
  await c.solve(id)
}
playNumber("sorting-data", "play-sorting", {
  "sc-sort": wrongRow("car", /comes by bus/),
  "sc-count": async c => { await c.slip("8\n4\n7", /add up to 19/); await c.solve("sc-count") },
  "sc-total": async c => { await c.slip("3", /how many rows/); await c.solve("sc-total") },
  "ta-mark": wrongRow("Hockey", /next answer in the list is Cricket/),
  "ta-freq": async c => { await c.slip("9\n6\n4", /goes across counts too/); await c.solve("ta-freq") },
  "gr-put": wrongRow("11", /has 23 in it/),
  "gr-more": async c => { await c.slip("6", /41 to 50/); await c.solve("gr-more") },
  "ng-put": wrongRow("a", /more than 10 and less than 20/),
  "tw-sort": wrongRow("11f", /Class 10 and plays cricket/),
  "tw-read": wrongRow("c10:f", /Class 10/),
  "tw-gap": async c => { await c.slip("26", /all the boys/); await c.solve("tw-gap") },
  "x1-put": wrongRow("b", /more than 3 and less than 5/),
  "x2-apple": async c => { const p = await c.api("statPlace", "it0"); await c.tap(p[0], p[1]); await c.sleep(500); await c.noteLike(/That one is Orange/, "x2-apple"); await c.solve("x2-apple") },
  "x2-rest": async c => { await c.slip("12\n8", /wrong way round/); await c.solve("x2-rest") },
  "x3": async c => { await c.slip("3\n7\n7", /add up to 17/); await c.solve("x3") },
  "x4": async c => { await c.slip("0\n1\n2\n3\n4", /zero|lots of 0/); await c.solve("x4") },
  "c2": wrongRow("c", /keeps 15 in/),
})
