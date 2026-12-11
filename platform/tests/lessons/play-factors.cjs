// Play-through of "Factors, multiples and primes": rows pulled (a wrong
// number first), every rectangle found (with one that leaves squares over),
// a partner typed with the adding slip first, the multiples of 4 tapped (6
// first), Mei's claim tested (a pair that agrees with her first), 7 squares
// tried, the primes ringed on the number square (a crossed-out number first),
// and the exam taps and cards, each with a wrong one first.
const { playNumber, sleep } = require("./number-lib.cjs")

playNumber("factors-multiples-primes", "play-factors", {
  rows2: async c => { await c.rows(3); await c.noteLike(/3 rows/, "pulled to 3"); await c.rows(2); await c.expect(await c.moved("rows2"), "2 rows not taken") },
  rows5: async c => { await c.rows(5); await c.expect(await c.moved("rows5"), "5 rows not taken") },
  every: async c => { await c.rows(5); await c.noteLike(/left over/, "5 rows"); for (const r of [1, 2, 3, 4, 6]) await c.rows(r); await c.next() },
  "f18-2": async c => { await c.slip("16", /adds up/); await c.solve("f18-2") },
  tap4: async c => {
    await c.tapLine("l", 6); await c.noteLike(/not in the 4 times table/, "tapped 6")
    for (const v of [4, 8, 12, 16, 20]) await c.tapLine("l", v)
    await c.expect(await c.moved("tap4", 12000), "the multiples of 4 were not taken")
  },
  "mei-test": async c => {
    await c.tapLine("l", 3); await c.tapLine("l", 9); await sleep(1200)
    await c.noteLike(/Try another pair/, "3 + 9"); await sleep(2800)
    await c.tapLine("l", 3); await c.tapLine("l", 6)
    await c.expect(await c.moved("mei-test", 12000), "3 + 6 was not taken")
  },
  seven: async c => { await c.rows(2); await c.noteLike(/left over/, "2 rows of 7"); await c.rows(3); await c.next() },
  ring2: async c => { await c.tapCell(2); await c.expect(await c.moved("ring2", 16000), "2 was not ringed") },
  ring3: async c => { await c.tapCell(4); await c.noteLike(/crossed out/, "tapped 4"); await c.tapCell(3); await c.expect(await c.moved("ring3", 12000), "3 was not ringed") },
  ring5: async c => { await c.tapCell(5); await c.expect(await c.moved("ring5", 12000), "5 was not ringed") },
  ring7: async c => { await c.tapCell(7); await c.expect(await c.moved("ring7", 12000), "7 was not ringed") },
  "s22-q6": async c => { await c.tapCell(12); await c.noteLike(/2 times 6/, "tapped 12"); await c.tapCell(13); await c.expect(await c.moved("s22-q6"), "13 was not taken") },
  "s25-q": async c => { await c.tapCell(25); await c.noteLike(/5 times 5/, "tapped 25"); await c.tapCell(29); await c.expect(await c.moved("s25-q"), "29 was not taken") },
  "s24-q6": async c => { await c.slip("1", /13 is prime/); await c.type("9"); await c.expect(await c.moved("s24-q6", 9000), "93 was not taken") },
  "s13-q8": async c => { await c.tapAtom("fb26"); await c.noteLike(/2 times 13/, "tapped 26"); await c.tapAtom("fb13"); await c.expect(await c.moved("s13-q8"), "13 was not taken") },
})
