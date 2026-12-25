// Play-through of "Factorising further": the by-hand beats and the guided questions with the usual wrong tries first, the other exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

/** The piece that can be dragged, taken only part of the way: it goes back, and why is said. */
const short = async (c, t, re, what) => {
  const d = await c.api("figDrag")
  await c.drag(d.from, [0, 1].map(i => d.from[i] + (d.to[i] - d.from[i]) * t), 12)
  await c.sleep(300)
  await c.voiceLike(re, what)
}

playNumber("factorising-further", "play-factor2", {
  "fp-fit": async c => { await short(c, 0.2, /same length/, "a piece let go too soon"); await c.solve("fp-fit") },
  "fp-low": async c => { await c.slip("3(x+3y)", /./); await c.solve("fp-low") },
  "fp-sides": async c => { await c.slip("3a(x+y)", /in a bracket/); await c.slip("x+y+3+a", /adds the sides/); await c.solve("fp-sides") },
  "gp-a3": async c => { await c.slip("5b(x+y)", /./); await c.solve("gp-a3") },
  "gp-neg": async c => { await c.slip("−3", /negatives make a positive/); await c.solve("gp-neg") },
  // right but not the form this step needs, then a sign slip named
  "x1-p2": async c => { await c.notYet("3(−2d−e)", /take out -3/); await c.slip("−3(2d−e)", /sign/); await c.solve("x1-p2") },
  "x1-out": async c => { await c.slip("(2d+e)(c+3)", /c - 3/); await c.solve("x1-out") },
  "fp-one": async c => { await c.slip("0", /there once/); await c.solve("fp-one") },
  "fp-one2": async c => { await c.slip("x(y−2)", /is left as well/); await c.solve("fp-one2") },
  "fp-mix": async c => { await c.tapAtom("q1"); await c.noteLike(/nothing in common/, "a term that shares nothing"); await c.solve("fp-mix") },
  "fp-opp": async c => { await c.pick(1); await c.noteLike(/2 - 5 is -3/, "the same"); await c.solve("fp-opp") },
  "fp-opp2": async c => { await c.slip("y−x", /turns both signs/); await c.solve("fp-opp2") },
  "ds-cut": async c => { await c.pick(2); await c.noteLike(/more than that left/, "the small square"); await c.solve("ds-cut") },
  "ds-carry": async c => { await short(c, 0.25, /right side of the blue/, "let go too soon"); await c.solve("ds-carry") },
  "ds-sides": async c => { await c.slip("5x(x−5)", /added together/); await c.solve("ds-sides") },
  "ds-a1": async c => { await c.slip("(x−7)²", /One bracket needs/); await c.solve("ds-a1") },
  "ds-sq": async c => { await c.slip("4b", /16b/); await c.solve("ds-sq") },
  "ds-more2": async c => { await c.slip("(x+3)(x−3)", /Keep the 2/); await c.solve("ds-more2") },
  "fq-corner": async c => { await short(c, 0.2, /goes under the/, "let go too soon"); await c.solve("fq-corner") },
  "fq-sides": async c => { await c.slip("(x+6)(x+1)", /./); await c.solve("fq-sides") },
  "fq-pick": async c => { await c.tapStrip("pp0"); await c.noteLike(/add to/, "wrong pair"); await c.solve("fq-pick") },
  "x8-ask": async c => { await c.slip("(x+1)(x−6)", /Swap the signs/); await c.slip("(x+2)(x−3)", /add to give/); await c.solve("x8-ask") },
  "fx-c1": async c => { await c.slip("2x²+3", /adds them/); await c.solve("fx-c1") },
  "fx-c2": async c => { await c.slip("7x", /adds them/); await c.solve("fx-c2") },
  "fx-split": async c => { await c.notYet("2x²+7x+3", /two terms/); await c.solve("fx-split") },
  "x10-ask": async c => { await c.notYet("4x²+8x−3x−6", /pairs/); await c.notYet("4x(x+2)−3(x+2)", /in both parts/); await c.solve("x10-ask") },
  "fx-cube2": async c => { await c.slip("(x+3)(2x+1)", /Keep the x/); await c.solve("fx-cube2") },
})
