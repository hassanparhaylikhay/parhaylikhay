// Play-through of "Simultaneous equations": the by-hand beats with the usual wrong tries first, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("simultaneous-equations", "play-simul", {
  "tu-pairs": async c => {
    await c.slip("3\n5", /3 \+ 5 is 8, not 7/)
    await c.type("3\n4"); await c.voiceLike(/find a different pair/, "the first pair"); await c.sleep(1500)
    await c.notYet("3\n4", /that pair already/)
    await c.solve("tu-pairs")
  },
  "tu-try": async c => { await c.tapAtom("cq0"); await c.voiceLike(/has to be \$11\$/, "a pair that doesn't fit"); await c.solve("tu-try") },
  // y off alone, then x: further from level; then blocks off the other side: closer
  "tb-take": async c => {
    const off = async id => { const p = await c.api("tileAt", id); await c.tap(p[0], p[1]); await c.sleep(1300) }
    await off("y0"); await c.voiceLike(/It tips/, "y off")
    await off("x1"); await c.voiceLike(/even more/, "x off too")
    await off("r10"); await c.voiceLike(/closer/, "a block off the other side")
    await c.solve("tb-take")
  },
  "tb-y": async c => { await c.slip("11", /That's 4 \+ 7/); await c.solve("tb-y") },
  // two terms that aren't the same, then two that are
  "sp-tap": async c => { await c.tapAtom("t1ax"); await c.tapAtom("t1by"); await c.noteLike(/2x and y aren't the same/, "2x and y"); await c.solve("sp-tap") },
  // the line each choice makes shows whether y has gone
  "sp-go": async c => { await c.pick(0); await c.voiceLike(/\$y\$ is still there/, "adding + y and + y"); await c.solve("sp-go") },
  "ad-go": async c => { await c.pick(1); await c.voiceLike(/\$y\$ is still there/, "taking away −2y"); await c.solve("ad-go") },
  "nn-go": async c => { await c.pick(0); await c.voiceLike(/\$y\$ is still there/, "adding −3y and −3y"); await c.solve("nn-go") },
  "go-rule": async c => { await c.pick(1); await c.noteLike(/different signs/, "the other rule"); await c.solve("go-rule") },
  "mm-match": async c => { await c.tapAtom("m1aup"); await c.voiceLike(/don't match yet/, "times 2"); await c.solve("mm-match") },
  // the plus three times and the minus once: the line goes back
  "bo-match": async c => { await c.tapAtom("m2aup"); await c.voiceLike(/times \$2\$/, "line (1) times 2"); await c.tapAtom("m2adn"); await c.voiceLike(/back as it was/, "back to times 1"); await c.solve("bo-match") },
})
