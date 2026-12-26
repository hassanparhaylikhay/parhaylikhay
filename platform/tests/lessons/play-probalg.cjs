// Play-through of "Probability with algebra": a letter on the branches of a tree, equations made from a probability on the open board, which answer fits, and six exam questions.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("probability-with-algebra", "play-probalg", {
  "a-n": slips(["n−10", /Start with all 10/], ["6", /use the letter/]),
  "a-b0": slips(["1÷n", /goes on the top/]),
  "a-b1": slips(["10−n", /write it out of 10/]),
  "a-left": slips(["n", /one of them is out/]),
  "a-b00": slips(["(n−1)÷10", /only 9 left/], ["n÷9", /out already/]),
  "a-b01": slips(["(9−n)÷9", /All the pink ones are still there/]),
  "a-b10": slips(["(n−1)÷9", /All the blue ones are still there/]),
  "a-b11": async (c, id) => { await c.slip("(10−n)÷9", /out already/); await c.type("(10−n−1)÷9"); await c.voiceLike(/take away/, "after an answer not made simpler"); await c.moved(id, 12000) },
  "e-mul": slips(["(n−1)÷9", /only one of the two/]),
  "x1-a1": slips(["3÷n", /for white/]),
  "x1-a2": slips(["(n−4)÷(n−1)", /still there/]),
  "x1-a3": slips(["(n−3)÷(n−1)", /out already/]),
  "x2-b": slips(["n(n−1)÷1260", /another path/]),
  "x2-e2": async (c, id) => { await c.notYet("870/1260", /simplest form|simpler/); await c.solve(id) },
  "x3-a3": slips(["(12−x)÷11", /out already/]),
  "x4-p": slips(["150", /top of the fraction/]),
  "x5-f2": slips(["1/10", /for white/]),
  "c1": slips(["(9−n)÷8", /eaten already/]),
})
