// Play-through of "Bar charts and pictograms": every task solved from the scene, with the usual mistakes first.
const { playNumber } = require("./number-lib.cjs")

/** Tap a wrong place on the picture and hear why. */
const wrongTap = (place, re) => async (c, id) => {
  const p = await c.api("statPlace", place)
  if (!p) return c.fail(`${id}: nothing called ${place}`)
  await c.tap(p[0], p[1]); await c.sleep(600)
  await c.noteLike(re, id)
  await c.solve(id)
}
const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("bar-charts", "play-bars", {
  "fb-walk": slips(["6", /higher than 6/], ["8", /doesn't reach 8/]),
  "fb-most": wrongTap("car", /not the tallest/),
  "rs-step": slips(["5", /how many steps/], ["1", /only make 5/]),
  "rs-tue": slips(["32", /each step is 2/]),
  "rs-rest": slips(["23\n18\n42", /is 2, not 1/]),
  "rs-more": slips(["68", /both days together/]),
  "tb-tue": slips(["14", /girls and the boys together/]),
  "tb-wed": slips(["10", /only the girls/]),
  "tb-thu": slips(["17", /doesn't start at 0/]),
  "pg-five": slips(["5", /how many circles/]),
  "pg-half": slips(["0.5", /half of 4/]),
  "pg-orange": slips(["12", /not whole/], ["2.75", /how many circles/]),
  "x1-table": slips(["3\n7", /each one is 4 people/]),
  "x3": slips(["35\n22\n39", /small steps above 30/]),
  "x4": slips(["3\n20", /number of pets/]),
  "x5": slips(["6", /how many bars/]),
  "c1": slips(["43", /is 5, not 1/]),
  "c2": slips(["24", /not whole/]),
  "c5": slips(["19", /top of the whole bar/]),
})
