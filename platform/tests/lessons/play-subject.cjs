// Play-through of "Changing the subject": the machine beats with the usual wrong tries first, the exam questions by their model lines.
const { playNumber } = require("./number-lib.cjs")

const step = async (c, id) => { const p = await c.api("fmAt", id); await c.tap(p[0], p[1]); await c.sleep(600) }

playNumber("changing-the-subject", "play-subject", {
  "su-tap": async c => { await c.tapAtom("sl"); await c.noteLike(/on its own/, "l"); await c.solve("su-tap") },
  "fm-in": async c => { await c.slip("8", /one more step/); await c.slip("11", /take 3 away/); await c.solve("fm-in") },
  // before the −3 is right so far, not wrong
  "fm-out": async c => { await c.slip("65", /Go back from 17/); await c.slip("7.25", /done last/); await c.notYet("20", /before the -3/); await c.solve("fm-out") },
  // the first step isn't the first to be undone
  "fm-undo": async c => { await step(c, "t4"); await c.noteLike(/came after it/, "× 4 first"); await c.solve("fm-undo") },
  "sq-undo": async c => { await step(c, "sq"); await c.noteLike(/\+2 came after it/, "the square first"); await step(c, "p2"); await c.sleep(1500); await step(c, "p2"); await c.noteLike(/undone already/, "the same one again"); await c.solve("sq-undo") },
  "tw-num": async c => { await c.slip("9", /7 \+ 2/); await c.solve("tw-num") },
  "tw-let": async c => { await c.slip("2−r", /Start with r/); await c.solve("tw-let") },
  // the first question of each sort, done together: a wrong try at a step here and there
  "x7-a": async c => { await c.pick(1); await c.noteLike(/opposite of a root/, "another root"); await c.solve("x7-a") },
  "x9-b": async c => { await c.slip("rt−5", /5 as well/); await c.solve("x9-b") },
})
