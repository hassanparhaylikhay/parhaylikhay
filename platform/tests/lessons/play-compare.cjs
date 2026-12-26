// Play-through of "Comparing data": the dots tapped and pulled, every comment finished in words, with untrue ones first, and a true one the other way round.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** The words for each gap in order, then what the lesson says about that sentence; then a right one. */
const says = (...tries) => async (c, id) => {
  for (const [words, re] of tries) {
    for (const k of words) await c.pick(k)
    await sleep(1100)
    if (re) await c.noteLike(re, id)
  }
  await c.solve(id)
}
playNumber("comparing-data", "play-compare", {
  "s-say": says([[0, 0], /medians/]),
  "c-range": slips(["60", /highest/]),
  "c-say": says([[0, 1]]),
  "f-a": slips(["120", /Share/]),
  "x1-two": says([[1, 0], /smaller range/]),
  "x2-jay": says([[1, 0, 0], /reason is true/]),
  "x4-why": says([[1, 0, 0], /average mass/]),
  "x6-c": slips(["12", /8.* minutes or less/]),
  "x6-d": says([[1, 0], /look the same/]),
  "c5": says([[0, 0], /so does the lowest/]),
})
