// Play-through of "Adding and subtracting fractions": a doubled bottom
// first, both bars cut into twelfths (not the default sixths, carried into
// the next beat), a common bottom that is not the smallest (calm), tops not
// multiplied like their bottoms, and every exam question.
const { playNumber } = require("./number-lib.cjs")

playNumber("adding-fractions", "play-addfrac", {
  a37: async c => { await c.slip("5\n14", /stays 7/); await c.solve("a37") },
  recut: async c => {
    for (let i = 0; i < 5; i++) await c.tapPart("a")
    for (let i = 0; i < 3; i++) await c.tapPart("b")
    await c.noteLike(/twelfths/, "cut into twelfths")
    await c.expect(await c.moved("recut"), "the twelfths were not taken")
  },
  "s12-bottom": async c => { await c.notYet("80", /smaller one/); await c.type("40"); await c.expect(await c.moved("s12-bottom", 9000), "40 was not taken") },
  "s12-tops": async c => { await c.slip("16\n16", /Do the same to the top, 3/); await c.solve("s12-tops") },
})
