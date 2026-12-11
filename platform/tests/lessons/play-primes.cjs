// Play-through of "Prime factors": a split with 1 first, 72 split another
// way (8 × 9), the power key with a product of the wrong size and one with a
// number that is not prime, and the lonely primes tapped (a partnered one
// first).
const { playNumber } = require("./number-lib.cjs")

playNumber("prime-factors", "play-primes", {
  split4: async c => { await c.tapNode("tr"); await c.slip("1\n4", /1 in it/); await c.type("2\n2"); await c.expect(await c.moved("split4", 9000), "4 was not split") },
  tree72: async c => { await c.tapNode("t"); await c.type("8\n9"); await c.solve("tree72") },
  type72: async c => { await c.notYet("8*9", /not prime/); await c.slip("2^2*3^2", /36/); await c.type("2^3*3^2"); await c.expect(await c.moved("type72", 9000), "2^3 × 3^2 was not taken") },
  "s10-tap": async c => { await c.tapAtom("q0"); await c.noteLike(/pair already/, "tapped a partnered 2"); for (const id of ["q2", "q3", "q4"]) await c.tapAtom(id); await c.expect(await c.moved("s10-tap"), "the lonely primes were not taken") },
  "s10-q9": async c => { await c.slip("12", /pink/); await c.solve("s10-q9") },
  "w19-tap": async c => { await c.tapAtom("q0"); await c.noteLike(/pair already/, "tapped a partnered 2"); for (const id of ["q2", "q3"]) await c.tapAtom(id); await c.expect(await c.moved("w19-tap"), "the lonely primes were not taken") },
  "s17-tap": async c => { await c.tapAtom("q1"); await c.noteLike(/three already/, "tapped a 3"); await c.tapAtom("q0"); await c.expect(await c.moved("s17-tap"), "the lone 2 was not taken") },
  "w24-tap": async c => { await c.tapAtom("q0"); await c.noteLike(/three already/, "tapped a 2"); for (const id of ["q3", "q4", "q5"]) await c.tapAtom(id); await c.expect(await c.moved("w24-tap"), "the primes were not taken") },
})
