// Play-through of "Algebra basics": the by-hand beats and the guided questions with the usual wrong tries first, the other exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

/** The end of the bar, part of the way to where it should go, let go there; then the words for it. */
const short = async (c, t, re, what) => {
  const d = await c.api("pullTo")
  await c.drag(d.from, [0, 1].map(i => d.from[i] + (d.to[i] - d.from[i]) * t), 14)
  await c.sleep(500)
  await c.voiceLike(re, what)
}

playNumber("algebra-basics", "play-algebra", {
  "lb-own": async c => { await short(c, 0.5, /Now \$x\$ is \$\d\$/, "a number of their own"); await c.solve("lb-own") },
  "lb-3x": async c => { await short(c, 0.5, /3 .times 3\$ is \$9\$, so it's too small/, "3x at x = 3"); await c.solve("lb-3x") },
  "lb-plus": async c => { await short(c, 0.67, /4 \+ 3\$ is \$7\$, so it's too small/, "x + 3 at x = 4"); await c.solve("lb-plus") },
  "lb-sq": async c => { await short(c, 0.5, /3 .times 3\$ is \$9\$, so it's too small/, "x squared at x = 3"); await c.solve("lb-sq") },
  "lb-three": async c => { await c.slip("35\n8\n25", /not 35/); await c.slip("15\n8\n10", /not 5 times 2/); await c.solve("lb-three") },
  "lb-half": async c => { await c.pick(1); await c.noteLike(/two of them/, "2x"); await c.solve("lb-half") },
  "sb-do": async c => { await c.slip("18", /Multiply first/); await c.solve("sb-do") },
  "sb-negdo": async c => { await c.slip("13", /is -6, not 6/); await c.solve("sb-negdo") },
  "sb-sq": async c => { await c.slip("−9", /Two negatives make a positive/); await c.solve("sb-sq") },
  "sb-2sq": async c => { await c.slip("36", /Only the x is squared/); await c.solve("sb-2sq") },
  "x1-put": async c => { await c.slip("−5\n7", /two are swapped/); await c.slip("7\n5", /its minus has to go in/); await c.solve("x1-put") },
  "x1-a": async c => { await c.slip("11", /four lots of 7/); await c.solve("x1-a") },
  "x1-b": async c => { await c.slip("15", /below zero/); await c.solve("x1-b") },
  "x1-r": async c => { await c.slip("13", /same as adding 15/); await c.solve("x1-r") },
  "sb-frw": async c => { await c.pick(1); await c.noteLike(/everything on top/, "only the 6 divided"); await c.solve("sb-frw") },
  "sb-frdo": async c => { await c.slip("16", /That's the top/); await c.solve("sb-frdo") },
  "we-see": async c => { await c.slip("7x", /loose pens, not boxes/); await c.slip("x+4", /With 10 in a box there are 34/); await c.solve("we-see") },
  "we-less": async c => { await c.slip("2−5x", /Start with the 5 boxes/); await c.solve("we-less") },
  // without brackets it is right too
  "we-bag": async c => { await c.slip("3x+2", /only 2 loose pens/); await c.type("3x+6"); await c.voiceLike(/With brackets that's/, "3x + 6") },
  // two groups that aren't alike, then the right ones
  "lt-join": async c => {
    const at = async id => { const p = await c.api("tileAt", id); await c.tap(p[0], p[1]); await c.sleep(500) }
    await at("t0-0"); await c.voiceLike(/Now tap a group/, "the first group"); await at("t1-0"); await c.voiceLike(/aren't alike/, "a bar and a square")
    await c.solve("lt-join")
  },
  "lt-own": async c => { await c.slip("11x", /apart from the x terms/); await c.solve("lt-own") },
  "lt-below": async c => { const p = await c.api("tileAt", "n4"); await c.tap(p[0], p[1]); await c.sleep(400); await c.voiceLike(/no solid/, "a dashed bar with nothing over it"); await c.solve("lt-below") },
  "lt-unlike": async c => { await c.pick(0); await c.noteLike(/aren't alike/, "5x squared"); await c.solve("lt-unlike") },
  "lt-tap": async c => { await c.tapAtom("t1"); await c.noteLike(/has b in it/, "a b term"); await c.solve("lt-tap") },
  "x8-tap": async c => { await c.tapAtom("t1"); await c.noteLike(/That's a number/, "a number"); await c.solve("x8-tap") },
  "x8-x": async c => { await c.slip("8x", /belongs to the 2x/); await c.solve("x8-x") },
  "x8-n": async c => { await c.slip("7", /plus in front of it/); await c.solve("x8-n") },
})
