// Play-through of "Quadratic equations": the by-hand beats with the usual wrong tries first, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("quadratic-equations", "play-quadeq", {
  "tz-make": async c => {
    await c.slip("5\n3", /5 times 3 is 15, not 0/)
    await c.type("7\n0"); await c.voiceLike(/find a different pair/, "the first pair"); await c.sleep(1500)
    await c.notYet("7\n0", /that pair already/)
    await c.solve("tz-make")
  },
  "tz-can": async c => { await c.pick(0); await c.noteLike(/3 times 5 is 15/, "yes"); await c.solve("tz-can") },
  "x4-why": async c => { await c.pick(1); await c.noteLike(/multiply to 484/, "each one equal to 22"); await c.solve("x4-why") },
  "x6a-half": async c => { await c.slip("10", /whole strip/); await c.solve("x6a-half") },
  "x6b-b": async c => { await c.pick(1); await c.noteLike(/two answers/, "no plus or minus"); await c.solve("x6b-b") },
  "x8-in": async c => { await c.slip("5\n6", /so -b is/); await c.solve("x8-in") },
  // a number that makes them different, one of the two that don't, the same one again, then the other
  "tw-find": async c => {
    await c.slip("3", /3\^2 is 9, but 4 times 3 is 12/)
    await c.type("4"); await c.voiceLike(/both are \$16\$/, "the first number"); await c.sleep(1800)
    await c.notYet("4", /have that one/)
    await c.solve("tw-find")
  },
  "tw-lost": async c => { await c.pick(1); await c.noteLike(/still have/, "x = 4"); await c.pick(2); await c.noteLike(/both sides the same/, "neither"); await c.solve("tw-lost") },
  "cs-half": async c => { await c.slip("6", /whole strip/); await c.slip("12", /double/); await c.solve("cs-half") },
  // let go too soon: it goes back
  "cs-move": async c => {
    const d = await c.api("figDrag")
    await c.drag(d.from, [d.from[0] + (d.to[0] - d.from[0]) * 0.2, d.from[1] + (d.to[1] - d.from[1]) * 0.2], 12)
    await c.sleep(300)
    await c.voiceLike(/goes under the/, "let go too soon")
    await c.solve("cs-move")
  },
  "cs-corner": async c => { await c.slip("3", /one side of it/); await c.slip("6", /length times width/); await c.solve("cs-corner") },
  "cs-take": async c => { await c.slip("3", /one side of the corner/); await c.slip("6", /pink corner/); await c.solve("cs-take") },
  "x7-ab": async c => { await c.slip("−16\n−3", /other way round/); await c.slip("3\n−16", /takes the minus/); await c.solve("x7-ab") },
  "qf-none": async c => { await c.pick(0); await c.noteLike(/add to 4/, "1 and 3"); await c.pick(1); await c.noteLike(/multiply to 6/, "2 and 3"); await c.solve("qf-none") },
  "qf-abc": async c => { await c.slip("2\n5\n1", /keeps the sign/); await c.slip("−5\n2\n−1", /goes with x/); await c.solve("qf-abc") },
  "x10-dim": async c => { await c.slip("5\n8", /That's y/); await c.solve("x10-dim") },
  "x11a": async c => { await c.slip("30−x", /multiply to make 30/); await c.solve("x11a") },
})
