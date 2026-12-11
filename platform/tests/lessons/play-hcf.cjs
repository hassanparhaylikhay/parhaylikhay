// Play-through of "HCF and LCM": a factor of only one number tapped first,
// a common multiple that is not the lowest typed first, a bus that leaves
// alone tapped first, the time with the minutes not added, a Venn prime
// dropped outside the middle, and a bigger power tapped for an HCF.
const { playNumber } = require("./number-lib.cjs")

playNumber("hcf-and-lcm", "play-hcf", {
  "tap-common": async c => { await c.tapList("a", 4); await c.noteLike(/not of 18/, "tapped 4"); await c.solve("tap-common") },
  "lcm-3-5": async c => { await c.slip("30", /smaller/); await c.solve("lcm-3-5") },
  "bus-tap": async c => { await c.tapList("a", 72); await c.noteLike(/Only bus A/, "tapped 72"); await c.tapList("a", 144); await c.expect(await c.moved("bus-tap"), "144 was not taken") },
  "bus-time": async c => { await c.slip("11\n24", /24 minutes/); await c.type("11\n54"); await c.expect(await c.moved("bus-time", 9000), "11 54 was not taken") },
  "venn-drag": async c => { await c.vennDrop("a0", "B"); await c.noteLike(/middle/, "dropped in the pink circle"); await c.solve("venn-drag") },
  "w22-tap": async c => { await c.pcell(1, 0); await c.noteLike(/smaller power/, "tapped the bigger power"); await c.solve("w22-tap") },
})
