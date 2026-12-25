// Play-through of "Inequalities": every task solved from the scene, a few wrong tries first.
const { playNumber } = require("./number-lib.cjs")

const tapLine = async (c, hint) => { const p = await c.api("ilineAt", hint); await c.tap(p[0], p[1]); await c.sleep(500) }
const press = async (c, name) => { await c.sleep(700); await c.tapSel(`[class*=ctaWrap] button[aria-label="${name}"]`); await c.sleep(500) }

playNumber("inequalities", "play-ineq", {
  "is-try": async c => {
    await tapLine(c, "v:1"); await c.voiceLike(/\$1\$ is less than \$2\$/, "too small")
    await tapLine(c, "v:2"); await c.voiceLike(/equal to it/, "the end itself")
    await c.solve("is-try")
  },
  "is-two": async c => { await c.pick(0); await c.noteLike(/has to be more than/, "2 itself"); await c.solve("is-two") },
  "is-less": async c => { await tapLine(c, "side:1"); await c.noteLike(/more than/, "wrong side"); await c.solve("is-less") },
  "dr-side": async c => { await tapLine(c, "side:-1"); await c.noteLike(/bigger numbers are to the right/, "wrong side"); await c.solve("dr-side") },
  // drawn alone: a wrong number, a circle that should be open, and the wrong side, each named when the line is checked
  d2: async c => {
    await tapLine(c, "v:2"); await tapLine(c, "c:2"); await tapLine(c, "side:1")
    await press(c, "Check my line"); await c.voiceLike(/Your circle is at \$2\$/, "wrong number")
    const a = await c.api("ilineAt", "v:2"), b = await c.api("ilineAt", "v:3")
    await c.drag(a, b, 14); await c.sleep(600)
    await press(c, "Check my line"); await c.voiceLike(/can't be \$3\$ itself/, "filled")
    await tapLine(c, "c:3")
    await press(c, "Check my line"); await c.voiceLike(/smaller numbers/, "wrong side")
    await c.solve("d2")
  },
  "db-try": async c => { await tapLine(c, "v:-1"); await c.voiceLike(/isn't more than \$-1\$/, "the open end"); await tapLine(c, "v:4"); await c.voiceLike(/more than \$3\$/, "past the end"); await c.solve("db-try") },
  "x1-fill": async c => { await tapLine(c, "c:-3"); await c.noteLike(/not included/, "open end"); await c.solve("x1-fill") },
  "in-tap": async c => { await tapLine(c, "v:-2"); await c.noteLike(/open circle/, "open end"); await c.solve("in-tap") },
  // the same off both sides, or it does not count
  "so-tip": async c => {
    const block = async id => { const p = await c.api("tileAt", id); await c.tap(p[0], p[1]); await c.sleep(1300) }
    await block("x0"); await c.voiceLike(/Leave the \$x\$ on/, "x itself")
    await block("r6"); await c.voiceLike(/more off the right side/, "one side only")
    await block("l2"); await c.voiceLike(/tips as before/, "both sides")
    await block("l1"); await c.voiceLike(/the right side is heavier/, "tipped the other way")
    await c.solve("so-tip")
  },
  "ng-flip": async c => {
    await tapLine(c, "v:3"); await c.voiceLike(/Only its sign changes/, "not times -1")
    await tapLine(c, "v:-2"); await c.sleep(2200)
    await tapLine(c, "v:-5"); await c.sleep(2200)
    await tapLine(c, "v:-5"); await c.voiceLike(/smaller one/, "the smaller one")
    await c.solve("ng-flip")
  },
  "x9-count": async c => { await c.slip("7", /Count the lit/); await c.solve("x9-count") },
  // in the check a wrong tap counts: one more like it comes after the marks
  "c5-ints": async c => { await tapLine(c, "v:-2"); await c.noteLike(/less than that/, "outside"); await c.solve("c5-ints") },
  // the first question of each sort, done together: a wrong try at a step here and there
  "x8-div": async c => { await c.slip("1.67\n2", /negative/); await c.solve("x8-div") },
  n1: async c => { await c.slip("−2\n11", /right side too/); await c.solve("n1") },
})
