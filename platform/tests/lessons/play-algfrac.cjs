// Play-through of "Algebraic fractions": the by-hand beats and the guided questions with the usual wrong tries first, the other exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

const tapped = async (c, id, re, what) => { await c.tapAtom(id); await c.sleep(300); await c.noteLike(re, what) }

playNumber("algebraic-fractions", "play-algfrac", {
  "af-num": async c => { await tapped(c, "b01", /There's no 4 on the top/, "a number that isn't in both"); await c.solve("af-num") },
  // the right one on the top, then another one on the bottom
  "af-alg": async c => { await c.tapAtom("t01"); await c.sleep(300); await tapped(c, "b02", /Tap 3 on the bottom/, "not the same one"); await c.solve("af-alg") },
  "af-left": async c => { await c.slip("2÷3", /One of them is left/); await c.solve("af-left") },
  "af-try": async c => { await c.slip("3\n6", /Put 1 where/); await c.solve("af-try") },
  "af-try2": async c => { await c.pick(1); await c.noteLike(/more than/, "the same"); await c.solve("af-try2") },
  "af-top": async c => { await c.slip("(x−3)²", /One bracket has a plus/); await c.solve("af-top") },
  "af-tap": async c => { await tapped(c, "t01", /There's no .* on the bottom/, "a bracket that isn't in both"); await c.solve("af-tap") },
  "af-res": async c => { await c.slip("−3", /can't cancel/); await c.solve("af-res") },
  "x1-ans": async c => { await c.slip("(5x−3)÷(6x)", /term, not a factor/); await c.solve("x1-ans") },
  "af-one2": async c => { await c.slip("0", /divided by itself is 1/); await c.solve("af-one2") },
  "am-left": async c => { await c.slip("3÷2", /upside down/); await c.solve("am-left") },
  "x4-top": async c => { await c.slip("15m²n", /in both tops/); await c.solve("x4-top") },
  "x4-ans": async c => { await c.slip("m²n²÷6", /cancels one/); await c.solve("x4-ans") },
  "am-flip": async c => { await tapped(c, "vat", /stays as it is/, "the first one"); await c.solve("am-flip") },
  "am-flip2": async c => { await c.slip("2x÷3", /upside down/); await c.solve("am-flip2") },
  "aa-nin": async c => { await c.slip("2x", /Count the blue parts/); await c.solve("aa-nin") },
  "aa-sum": async c => { await c.slip("7x÷18", /still ninths/); await c.solve("aa-sum") },
  "x8-bot": async c => { await c.slip("27", /a smaller one works/); await c.solve("x8-bot") },
  "x8-top": async c => { await c.slip("4b", /so the top is too/); await c.solve("x8-top") },
  "x8-ans": async c => { await c.slip("17b÷18", /bottom stays/); await c.solve("x8-ans") },
  "aa-all": async c => { await c.slip("2x+1", /so the 1 is too/); await c.solve("aa-all") },
  "aa-min": async c => { await c.slip("4x−3", /both terms/); await c.solve("aa-min") },
  "aa-let": async c => { await c.slip("5a", /doesn't go into/); await c.notYet("6a²", /a smaller one/); await c.solve("aa-let") },
  "ab-top": async c => { await c.slip("5x−1", /./); await c.solve("ab-top") },
  "x12-bot": async c => { await c.slip("2x+1", /aren't added/); await c.solve("x12-bot") },
  "x12-tap": async c => { await tapped(c, "q1b", /The other bottom/, "its own bottom"); await c.solve("x12-tap") },
  "ab-min": async c => { await c.slip("1−x", /both terms/); await c.solve("ab-min") },
})
