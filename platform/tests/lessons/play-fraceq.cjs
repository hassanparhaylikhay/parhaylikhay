// Play-through of "Equations with fractions": the by-hand beats with the usual wrong tries first, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

playNumber("equations-with-fractions", "play-fraceq", {
  "nb-parts": async c => { await c.slip("7", /That's 4 \+ 3/); await c.slip("4", /one part/); await c.solve("nb-parts") },
  "x1-ans": async c => { await c.slip("10", /not 7 \+ 3/); await c.solve("x1-ans") },
  "nb-whole": async c => { await c.pick(1); await c.noteLike(/divides both terms/, "only the k"); await c.solve("nb-whole") },
  // a number that clears one bottom, none of them, or is no use at all
  "tf-try": async c => {
    await c.type("4"); await c.voiceLike(/\$3\$ doesn't go into \$4\$/, "one left")
    await c.type("5"); await c.voiceLike(/don't go into \$5\$/, "both left")
    await c.type("1"); await c.voiceLike(/changes nothing/, "times 1")
    await c.type("0"); await c.voiceLike(/would be gone too/, "times 0")
    await c.solve("tf-try")
  },
  "xt-pick": async c => { await c.pick(0); await c.voiceLike(/still on the bottom/, "one bracket"); await c.solve("xt-pick") },
  "xt-c-0": async c => { await c.tapAtom("c10"); await c.noteLike(/That's x \+ 2/, "the other bracket"); await c.solve("xt-c-0") },
  "xt-c-r": async c => { await c.pick(1); await c.voiceLike(/is a term too/, "left as it was"); await c.solve("xt-c-r") },
})
