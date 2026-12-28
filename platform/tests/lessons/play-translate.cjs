// Play-through of "Translations": tracing paper slid about and fitted onto a shape, vectors typed (the paper does what is typed), images drawn corner by corner, and five exam questions.
const { playNumber, sleep } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
/** Wrong places tapped on the plane first, with the note each should bring. */
const taps = (...pairs) => async (c, id) => { for (const [[x, y], re] of pairs) { await c.tapGraphAt(x, y); await c.noteLike(re, `${id} at ${x},${y}`); await sleep(500) } await c.solve(id) }
playNumber("translations", "play-translate", {
  "s-which": async (c, id) => { await c.tapGraphAt(5.4, 2); await c.noteLike(/faces the other way/, "Q"); await sleep(5200); await c.tapGraphAt(-5, -4); await c.noteLike(/bigger/, "S"); await sleep(5200); await c.solve(id) },
  "v-count": slips(["4\n5", /gap between/], ["5\n6", /other way round/]),
  "v-all": taps([[2, 2], /corner of triangle/]),
  "v-one": slips(["4\n-5", /gap between/], ["-5\n6", /wrong way round/], ["6\n5", /goes down/]),
  "v-two": slips(["6\n-5", /back the other way/]),
  "v-zero": slips(["0\n-7", /wrong way round/]),
  "v-back": slips(["3\n-4", /further away/]),
  "d-read": async (c, id) => { await c.pick(0); await c.noteLike(/negative/, id); await c.solve(id) },
  "d-one": taps([[6, 1], /5 to the right/], [[-3, 2], /4 left and 5 up/]),
  "d-point": slips(["8\n2", /5 to the right/]),
  "d-nogrid": slips(["32\n8", /You added 20/]),
  "d-find": slips(["1\n-1", /added the coordinates/]),
  "x1-a": async (c, id) => { await c.pick(1); await c.noteLike(/flip it over/, id); await sleep(400); await c.pick(0); await sleep(1600); await c.slip("5\n4", /takes B to A/); await sleep(5000); await c.solve(id) },
  "x2-a": taps([[1, 2], /Now go 5 down/]),
  "x5-b": slips(["2\n5", /where B goes/]),
  "c1": slips(["4\n-4", /gap between/]),
})
