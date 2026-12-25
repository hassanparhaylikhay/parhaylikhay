// Play-through of "Indices in algebra": the by-hand beats and the guided questions with the usual wrong tries first, the other exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

const tapped = async (c, id, re, what) => { await c.tapAtom(id); await c.sleep(300); await c.noteLike(re, what) }

playNumber("indices-in-algebra", "play-algind", {
  "mu-count": async c => { await c.slip("6", /then three more/); await c.solve("mu-count") },
  "mu-a1": async c => { await c.slip("24", /adds the indices/); await c.solve("mu-a1") },
  // a mistake of the rule, then one read part by part
  "mu-a2": async c => { await c.slip("7a^{7}", /numbers multiply/); await c.slip("10a^{12}", /adds the indices/); await c.solve("mu-a2") },
  "x1-num": async c => { await c.slip("9", /Here they multiply/); await c.solve("x1-num") },
  "x1-ind": async c => { await c.slip("−3", /its 1 is added too/); await c.solve("x1-ind") },
  "mu-frac": async c => { await c.slip("2\n6", /bottoms the same first/); await c.solve("mu-frac") },
  "dv-count": async c => { await c.slip("7", /fewer than five/); await c.solve("dv-count") },
  "dv-one": async c => { await c.pick(2); await c.noteLike(/a 1 is left/, "nothing left"); await c.solve("dv-one") },
  "dv-neg": async c => { await c.slip("1", /goes below 0/); await c.solve("dv-neg") },
  "x3-y": async c => { await c.slip("7", /Don't add them/); await c.solve("x3-y") },
  "x3-x": async c => { await c.pick(1); await c.noteLike(/three on the bottom/, "the wrong side"); await c.solve("x3-x") },
  "pb-count": async c => { await c.slip("5", /two x\^3s here/); await c.solve("pb-count") },
  "pb-num": async c => { await c.slip("6", /2 \\?times 2/); await c.solve("pb-num") },
  "pb-ind": async c => { await c.slip("7", /multiplies/); await c.solve("pb-ind") },
  "x6-turn": async c => { await tapped(c, "be", /doesn't turn it over/, "the fraction in the index"); await c.solve("x6-turn") },
  "x6-top": async c => { await c.slip("3", /multiplies/); await c.solve("x6-top") },
  "x6-bot": async c => { await c.slip("24", /cube root/); await c.solve("x6-bot") },
  "fb-32": async c => { await c.slip("2\n6", /2 \\?times 2/); await c.solve("fb-32") },
  "x11-ask": async c => { await c.slip("16", /How many 2s/); await c.solve("x11-ask") },
  "x12-sub": async c => { await c.pick(1); await c.noteLike(/takes the indices away/, "added"); await c.solve("x12-sub") },
  "x12-ask": async c => { await c.slip("3", /bigger than 6/); await c.solve("x12-ask") },
  "x14-27": async c => { await c.slip("9", /counts the 3s/); await c.solve("x14-27") },
  "x14-eq": async c => { await c.pick(1); await c.noteLike(/multiplies the indices/, "added"); await c.solve("x14-eq") },
  "x14-ask": async c => { await c.slip("3\n2", /divide by 3/); await c.solve("x14-ask") },
})
