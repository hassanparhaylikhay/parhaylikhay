// Play-through of "Multiplying and dividing fractions": the white parts over
// the wrong count first, 7 itself for its reciprocal, multiplying by 6
// instead of dividing, and every flip of a ÷ tapped.
const { playNumber } = require("./number-lib.cjs")

playNumber("multiplying-fractions", "play-mulfrac", {
  "two34-ask": async c => { await c.slip("6\n7", /Count all/); await c.solve("two34-ask") },
  "s25-q5a": async c => { await c.slip("7\n1", /upside down/); await c.solve("s25-q5a") },
  "w22-q6b": async c => { await c.slip("18\n10", /multiply by/); await c.solve("w22-q6b") },
})
