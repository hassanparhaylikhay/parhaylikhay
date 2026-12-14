// Play-through of "Limits of accuracy": the probe slid along the line, 8.5
// tapped as the smallest length (the other end), 45 for the lower bound, -6.5
// for the upper temperature, both planks at their biggest for the smallest
// total, 3860 for the car and caravan, a wrong pick for the biggest gap, 120
// for the garden's lower perimeter, and 83.8 for the car's speed.
const { playNumber } = require("./number-lib.cjs")

playNumber("limits-of-accuracy", "play-bounds", {
  "lb-lo": async c => { await c.tapLine("n", 8.5); await c.noteLike(/biggest end/, "8.5 as the smallest"); await c.solve("lb-lo") },
  "st-lo": async c => { await c.slip("45", /upper bound/); await c.solve("st-lo") },
  "x5-ask": async c => { await c.slip("−6.5", /lower bound/); await c.solve("x5-ask") },
  "ad-pick": async c => { await c.pick(2); await c.noteLike(/biggest total/, "both biggest"); await c.solve("ad-pick") },
  "x6-tot": async c => { await c.slip("3860", /measured/); await c.solve("x6-tot") },
  "df-pick": async c => { await c.pick(1); await c.noteLike(/stick short/, "both biggest"); await c.solve("df-pick") },
  "y2-ask": async c => { await c.slip("120", /lower bounds/); await c.solve("y2-ask") },
  "z1-ask": async c => { await c.slip("83.8", /bounds you found/); await c.solve("z1-ask") },
})
