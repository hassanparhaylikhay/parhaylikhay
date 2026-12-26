// Play-through of "Probability from Venn diagrams": a class of dots, a student picked at random, the parts tapped and counted, one circle only, numbers and probabilities in the circles.
const { playNumber } = require("./number-lib.cjs")

const slips = (...pairs) => async (c, id) => { for (const [v, re] of pairs) await c.slip(v, re); await c.solve(id) }
playNumber("probability-from-venn-diagrams", "play-vennp", {
  "v-all": slips(["13", /outside the circles/]),
  "v-f-p": slips(["6/20", /middle play football too/], ["9/13", /outside the circles/]),
  "v-and-p": slips(["3/9", /Anyone in the class/]),
  "v-or-p": slips(["16/20", /middle twice/]),
  "v-not-p": slips(["7/20", /only cricket/]),
  "o-n": slips(["20", /Only the cricket players/]),
  "o-p": slips(["3/20", /can't go on the bottom/]),
  "o-f": slips(["3/7", /football players are there/]),
  "n-only": slips(["13/30", /swim too/]),
  "n-none": slips(["24/30", /The dash/]),
  "n-from": slips(["5/30", /Only a swimmer/], ["5/11", /16 swimmers/]),
  "p-r": slips(["0.5", /all of/]),
  "p-out": slips(["0.1", /middle twice/]),
  "p-or": slips(["0.9", /middle twice/]),
  "x1-n": slips(["3", /The dash/]),
  "x1-p": slips(["3/5", /not only from/]),
  "x2-p": slips(["4/12", /only/], ["2/7", /multiple of 3 too/]),
  "x3-p": slips(["8/12", /means not in/]),
  "x4-n": slips(["15", /how many there are/]),
  "x4-p": slips(["7/10", /11 numbers/], ["8/11", /only one number/]),
  "x5-n": slips(["3", /not prime/]),
  "x5-p": slips(["3/10", /11 numbers/]),
  "x7-n": slips(["11", /once/]),
  "x7-p": slips(["1/10", /all three overlap/]),
  "c5": slips(["1.1", /middle twice/]),
})
