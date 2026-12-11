// Play-through of "Fractions": the bar cut into 5 parts, a part lit and
// turned off again, the wrong guess, an added top first,
// a fraction the right size that is not simplest (it is made smaller step
// by step), and the smaller fraction picked first.
const { playNumber } = require("./number-lib.cjs")

playNumber("fractions", "play-fractions", {
  make5: async c => {
    // each tap adds a part: four taps from one whole make five parts
    for (let i = 0; i < 4; i++) await c.tapPart("a")
    await c.expect(await c.moved("make5"), "5 parts were not taken")
  },
  // a part lit and turned off again, then two parts that are not side by side
  light2: async c => { await c.tapPart("a", 0); await c.tapPart("a", 0); await c.tapPart("a", 1); await c.tapPart("a", 3); await c.expect(await c.moved("light2"), "2 parts were not taken") },
  guess: async c => { await c.tapAtom("pat"); await c.expect(await c.moved("guess"), "the guess was not taken") },
  twelfths: async c => { await c.slip("11", /Multiply instead/); await c.solve("twelfths") },
  s1824: async c => { await c.type("9\n12"); await c.solve("s1824") },
  cmp58: async c => { await c.pick(0); await c.noteLike(/6 over 8|frac34|6/, "picked 5/8"); await c.pick(1); await c.expect(await c.moved("cmp58"), "3/4 was not taken") },
})
