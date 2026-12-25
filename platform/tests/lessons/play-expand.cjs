// Play-through of "Expanding and factorising": the by-hand beats and the guided questions with the usual wrong tries first, the other exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

/** Rows pulled down part of the way to where they should go (or past it), let go there; then the words for it. */
const rows = async (c, t, re, what) => {
  const d = await c.api("pullTo")
  await c.drag(d.from, [0, 1].map(i => d.from[i] + (d.to[i] - d.from[i]) * t), 14)
  await c.sleep(500)
  await c.voiceLike(re, what)
}

playNumber("expanding-and-factorising", "play-expand", {
  "eb-rows": async c => { await rows(c, 0.5, /That's \$2\$ rows/, "two rows"); await c.solve("eb-rows") },
  "eb-count": async c => { await c.slip("3\n2", /2 small tiles/); await c.solve("eb-count") },
  "eb-claw": async c => { await c.tapAtom("qo"); await c.voiceLike(/is what multiplies/, "the number outside"); await c.solve("eb-claw") },
  "eb-neg": async c => { await c.slip("2x", /Only one of them is negative/); await c.solve("eb-neg") },
  "eb-sq": async c => { await c.slip("2x", /added to x/); await c.solve("eb-sq") },
  "eb-num": async c => { await c.slip("6x", /so multiply them/); await c.solve("eb-num") },
  "x1-fill": async c => { await c.slip("8x", /Here they multiply/); await c.solve("x1-fill") },
  "eb-out": async c => { await c.tapAtom("gf1"); await c.voiceLike(/That's a letter/, "a letter before the numbers"); await c.solve("eb-out") },
  "x3-a": async c => { await c.slip("6x−3", /multiplies the -3 as well/); await c.solve("x3-a") },
  "x3-b": async c => { await c.slip("5x+2", /multiplies the 2 as well/); await c.solve("x3-b") },
  "x3-c": async c => { await c.slip("11x−1", /up past zero/); await c.solve("x3-c") },
  "es-minus": async c => { await c.tapAtom("ao"); await c.voiceLike(/multiplies the first bracket/, "the 5"); await c.solve("es-minus") },
  "tb-box": async c => { await c.slip("2x", /added to x/); await c.solve("tb-box") },
  "tb-sum": async c => { await c.slip("x²+6", /two middle parts/); await c.solve("tb-sum") },
  "tb-pairs": async c => { await c.tapAtom("qa0"); await c.sleep(300); await c.tapAtom("qa1"); await c.voiceLike(/same bracket/, "two terms of one bracket"); await c.solve("tb-pairs") },
  "x6-fill": async c => { await c.slip("2x", /added to x/); await c.solve("x6-fill") },
  "x6-sum": async c => { await c.slip("x²−7x−12", /goes up from -4x/); await c.solve("x6-sum") },
  "sq-mean": async c => { await c.pick(1); await c.noteLike(/36 - 25 is 11/, "x squared take away 25"); await c.solve("sq-mean") },
  "tb-2x": async c => { await c.slip("3x", /3x is 2x added to x/); await c.solve("tb-2x") },
  "tb-xy": async c => { await c.slip("2x", /2x is x added to x/); await c.solve("tb-xy") },
  "tb-three": async c => { await c.slip("x^{2}", /Check the letters/); await c.solve("tb-three") },
  "x11-two": async c => { await c.slip("2x²−15", /middle products count too/); await c.notYet("2x²+5x−6x−15", /like terms/); await c.solve("x11-two") },
  "x11-box": async c => { await c.slip("2x^{2}", /x/); await c.solve("x11-box") },
  "x11-sum": async c => { await c.slip("2x^{3}+5x^{2}−17x−30", /belongs to the term/); await c.solve("x11-sum") },
  "fa-share": async c => { await rows(c, 2, /aren't equal\. \$3\$ doesn't go into \$2\$/, "three rows"); await c.solve("fa-share") },
  "fa-most": async c => { await rows(c, 0.34, /equal, but you can make more/, "two equal rows"); await c.solve("fa-most") },
  "fa-side": async c => { await c.slip("5", /not into 6x/); await c.solve("fa-side") },
  "fa-top": async c => { await c.slip("3x", /is 9x, not 6x/); await c.solve("fa-top") },
  "fa-back": async c => { await c.slip("6x+5", /every term inside the bracket/); await c.solve("fa-back") },
  "x12-out": async c => { await c.slip("6", /not into 9/); await c.solve("x12-out") },
  "x12-in": async c => { await c.slip("2a−9", /9 has to be divided by 3/); await c.solve("x12-in") },
  "fl-tap": async c => { await c.tapAtom("cb1"); await c.voiceLike(/no \$3\$ in the other line/, "a 3 that only one has"); await c.solve("fl-tap") },
  "fl-left": async c => { await c.slip("x+6", /so a 3 is left/); await c.solve("fl-left") },
  "x14-out": async c => { await c.slip("3", /letter in both as well/); await c.solve("x14-out") },
  "x14-in": async c => { await c.slip("a+12", /12 has to be divided by 3/); await c.solve("x14-in") },
  "fl-two": async c => { await c.tapAtom("ca3"); await c.voiceLike(/no \$y\$ in the other line/, "a y that only one has"); await c.solve("fl-two") },
})
