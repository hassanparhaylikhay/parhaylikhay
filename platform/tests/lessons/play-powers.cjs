// Play-through of "Powers and roots": 4 × 2 for 4², the 49 squares pulled
// into a wrong number of rows first, 8 for the cube root of 64, the 4s
// tapped to count them, 25 for (√5)², and 1 for 0.5² before 0.25.
const { playNumber } = require("./number-lib.cjs")

playNumber("powers-and-roots", "play-powers", {
  "sq-4": async c => { await c.slip("8", /4 times 2/); await c.solve("sq-4") },
  "rt-pull": async c => { await c.rows(5); await c.noteLike(/left over/, "5 rows of 49"); await c.rows(7); await c.expect(await c.moved("rt-pull", 9000), "7 rows did not make the square") },
  "cu-64r": async c => { await c.slip("8", /three the same/); await c.solve("cu-64r") },
  "w22-count": async c => { for (const id of ["f2", "f0", "f4", "f1", "f3"]) await c.tapAtom(id); await c.expect(await c.moved("w22-count", 9000), "counting the 4s did not finish") },
  "w22-q6b": async c => { await c.slip("25", /squared/); await c.solve("w22-q6b") },
  "s23-q2b": async c => { await c.slip("1", /0.5 \+ 0.5/); await c.type("0.25"); await c.expect(await c.moved("s23-q2b", 9000), "0.25 was not taken") },
})
