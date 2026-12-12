// Play-through of "Types of number": 4 tapped when the integers run from −3
// to 2, six million for six billion, √4 for an irrational number between 2
// and 3 (rational) then 4π between 10 and 15 (a different right way), √9
// dropped in the irrational family first, 7/1 for the reciprocal of 7, √25
// tapped for a factor of 70 and for an irrational number.
const { playNumber } = require("./number-lib.cjs")

playNumber("types-of-number", "play-types", {
  "ty-tap": async c => {
    await c.tapLine("n", 4); await c.noteLike(/past 2/, "tapped 4")
    for (const v of [-3, -2, -1, 0, 1, 2]) await c.tapLine("n", v)
    await c.expect(await c.moved("ty-tap", 9000), "the integers were not taken")
  },
  "w-six": async c => { await c.slip("6000000", /six million/); await c.solve("w-six") },
  "s17-q9c": async c => { await c.slip("√4", /rational/); await c.slip("√10", /not between/); await c.type("√7"); await c.expect(await c.moved("s17-q9c", 9000), "√7 was not taken") },
  "s22-q6b": async c => { await c.type("4π"); await c.expect(await c.moved("s22-q6b", 9000), "4π was not taken") },
  "so-sort": async c => { await c.nestDrop("r9", "I"); await c.noteLike(/sqrt9 = 3|√9 = 3|9 = 3/, "√9 in irrational"); await c.solve("so-sort") },
  "s25-a": async c => { await c.slip("7\n1", /one over/); await c.solve("s25-a") },
  "s21-a": async c => { await c.tapStrip("e"); await c.noteLike(/is 5/, "√25 for a factor of 70"); await c.solve("s21-a") },
  "s21-c": async c => { await c.tapStrip("e"); await c.noteLike(/rational/, "√25 for irrational"); await c.solve("s21-c") },
})
