/**
 * Angles in a triangle: what the student works out for themselves where the
 * lesson used to say it, words for the wrong answers, and the exam questions
 * and the check on the number board, where they chase the angles in any order.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type Vec, RAD } from "../geometry"
import type { Beat as NumberBeat } from "../number/kit"
import { type RuleId, cornerOf, meetOf, polar } from "../number/chase"
import { OUR, X, made } from "../number/chase-kit"
import { type ChaseQ, chase } from "../number/openchase"
import { type CheckQ, checkUp, practise } from "../number/open-kit"
import { BEATS } from "./beats"

const D = "^\\circ"
const slip = (v: number, say: string) => ({ v, say })

export const OWN = rework(BEATS, {
  drop: ["angles", "sizes", "iso-marks", "iso-angles", "iso-sum", "p1-a", "p1-b", "cannot-exist", "always-180"],
  joins: { tear: "line", "iso-make": "iso-name", "equi-make": "equi-name" },
  words: {
    "iso-make": "Two equal sides make it *isosceles*. The marks show which.",
    "equi-make": "Three equal sides make it *equilateral*.",
  },
  says: {
    again: "Move the corners again. Watch the total.",
    "iso-move": "Move the glowing corner. Watch the other two angles.",
    "equi-move": "Move any corner. Do the angles change?",
  },
  asks: {
    spot: {
      say: "One thing never changes. Move a corner. What is it?", options: ["The total", "The biggest angle", "The sides"], no: "Move a corner and watch it. That one changes.",
      then: "add", yes: "Add the three angles. The total never changes.",
    },
    always: {
      say: "What was the total every time?", options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "Add the three angles you see.",
      yes: `The total is always $180${D}$.`, hide: S => { S.vis.sum.t = 0 },
    },
    "line-180": {
      say: "How big is the angle on a straight line?", options: [`$180${D}$`, `$90${D}$`, `$360${D}$`], no: "It's half of a full turn.",
      then: "rule", yes: `It's $180${D}$, so the three angles add up to $180${D}$.`, hide: S => { S.vis.fan180.t = 0 },
    },
    "iso-equal": {
      say: "What's always true of the other two angles?", options: ["They match", `They add up to $180${D}$`], no: "Read both of them again.",
      yes: "They're opposite the equal sides. They always match.",
    },
    "equi-60": {
      say: "All three angles are equal. How big is each one?", options: [`$60${D}$`, `$90${D}$`, `$180${D}$`], no: `Three of them must make $180${D}$.`,
      then: "equi-why", yes: `Three equal angles share $180${D}$. That's $60${D}$ each.`, hide: S => { S.vis.values.t = 0 },
    },
    "equi-stays": {
      say: "Did any of the angles change?", options: ["No", "Yes"], no: "Read them again. What is each one?", yes: `No. Each angle stays $60${D}$.`,
    },
    "p3-square": {
      say: "What does the little square mean?", options: [`$90${D}$`, `$60${D}$`, `$180${D}$`], no: "It marks a square corner, like the corner of a page.",
      yes: `The square means a right angle. That's $90${D}$.`, hide: S => { S.label = ["", "", ""] },
    },
    "why-not": {
      say: "Why couldn't you do it?", options: ["They add up to too much", `$100${D}$ is too big`], no: `A triangle can have a $100${D}$ angle. Add all three.`,
      then: "adds-210", yes: `They add up to $210${D}$. It must be $180${D}$.`,
    },
  },
  slips: {
    "p1-c": [slip(110, `That's the two you know. Now take it from $180${D}$.`), slip(130, `Take away the $60${D}$ too.`), slip(120, `Take away the $50${D}$ too.`), slip(250, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(80, "Nearly. Add $50$ and $60$ again."), slip(60, "Nearly. Add $50$ and $60$ again.")],
    p2: [slip(115, `That's the two you know. Now take it from $180${D}$.`), slip(140, `Take away the $75${D}$ too.`), slip(105, `Take away the $40${D}$ too.`), slip(245, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(75, "Nearly. Add $40$ and $75$ again."), slip(55, "Nearly. Add $40$ and $75$ again.")],
    p3: [slip(125, `That's the two you know. Now take it from $180${D}$.`), slip(145, `Take away the right angle too. It's $90${D}$.`), slip(90, `Take away the $35${D}$ too.`), slip(235, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(65, "Nearly. Add $90$ and $35$ again."), slip(45, "Nearly. Add $90$ and $35$ again.")],
    p4: [slip(140, "That's both of them together. Share it between the two."), slip(40, "The two equal angles are opposite the equal sides."), slip(20, `Take the $40${D}$ from $180${D}$ first. Then halve.`), slip(160, `The two equal angles share what's left of $180${D}$.`), slip(80, "Nearly. Work out $180 - 40$ again.")],
    p5: [slip(130, `That's the two equal ones. Now take it from $180${D}$.`), slip(115, "There are two of them. Take both away."), slip(65, "This one isn't one of the two equal angles."), slip(230, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(60, "Nearly. Add $65$ and $65$ again."), slip(40, "Nearly. Add $65$ and $65$ again.")],
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const LIKE: RuleId[] = ["iso", "tri", "line", "vert", "corr", "alt", "coint"]

/** 2025 June, Paper 13, question 3(b). */
const equalSides = (apex: number, lean: number): ChaseQ => ({
  fig: { at: { P: [0, 0], Q: polar([0, 0], 1, lean - apex / 2), R: polar([0, 0], 1, lean + apex / 2) }, lines: ["PQ", "QR", "PR"], eq: [["PQ", "PR"]], angles: ["QPR", "PQR", "PRQ"] },
  given: { QPR: apex }, find: "PQR", call: { PQR: "y" }, like: LIKE,
})
const S25 = chase({ id: "ex-iso", say: "This one is from a past paper. We'll do it together.", guide: true, card: `$PQR$ is an isosceles triangle with $PQ = PR$. Angle $QPR = 46${D}$. Work out the value of $y$.` }, equalSides(46, 240))

/** 2025 November, Paper 21, question 5: the angle inside, and all the way round outside. */
const insideOut = (apex: number): ChaseQ => ({
  fig: { at: { A: [0, 0], B: polar([0, 0], 1.7, 270 - apex / 2), C: polar([0, 0], 1.7, 270 + apex / 2) }, lines: ["AB", "BC", "AC"], eq: [["AB", "AC"]], angles: ["BAC", "ABC", "ACB", "ABC*"] },
  draw: { names: { A: OUR("A"), B: OUR("B"), C: OUR("C") } },
  given: { BAC: apex }, find: ["ABC", "ABC*"], call: { ABC: "x", "ABC*": "y" }, like: [...LIKE, "point"],
})
const ISO = "The diagram shows an isosceles triangle. (a) Work out the value of $x$. (b) Work out the value of $y$."
const W25 = [chase({ id: "ex-reflex", say: "This one is yours.", card: ISO }, insideOut(56)), chase({ id: "ex-reflex-2", say: "Now one like it.", card: ISO }, insideOut(38))]

/** 2024 June, Paper 21, question 3(a): the angle outside. */
const outside = (ext: number): ChaseQ => {
  const b = 180 - ext, P: Vec = [0, 0], R: Vec = [2.3, 0]
  return {
    fig: { at: { P, R, Q: cornerOf(P, R, b, b), S: [3.1, 0] }, lines: ["PRS", "PQ", "QR"], eq: [["PQ", "QR"]], angles: ["PQR", "QPR", "PRQ", "QRS"] },
    draw: { names: { P: "P", Q: "Q", R: "R", S: OUR("S") } }, given: { QRS: ext }, find: "PQR", like: LIKE,
  }
}
const EXT = (a: number) => `Triangle $PQR$ is isosceles with $PQ = QR$. The exterior angle of the triangle at $R$ is $${a}${D}$. Calculate angle $PQR$.`
const S24 = [chase({ id: "ex-ext", say: "Now this one.", card: EXT(142) }, outside(142)), chase({ id: "ex-ext-2", say: "Now one like it.", card: EXT(126) }, outside(126))]

/** 2025 June, Paper 12, question 4: two triangles that meet at a crossing. */
const crossing = (d: number, b: number): ChaseQ => {
  const x = 2 * d - b, A: Vec = [0, 0], B: Vec = [2.62, 0], E = cornerOf(A, B, x, b), r = 0.93 * Math.hypot(E[0], E[1]), C = polar(E, r, x)
  return {
    fig: { at: { A, B, C, D: polar(E, r, 180 - b), E }, lines: ["AEC", "BED", "AB", "BC", "CD"], eq: [["ED", "EC"]], angles: ["CDE", "DCE", "CED", "AEB", "ABE", "BAE", "AED", "BEC"] },
    given: { CDE: d, ABE: b }, find: "BAE", call: { BAE: "x" }, like: LIKE,
  }
}
const CROSS = "$AEC$ and $BED$ are straight lines. $ED = EC$. Find the value of $x$."
const J25 = [chase({ id: "ex-cross", say: "Now this one.", card: CROSS }, crossing(35, 48)), chase({ id: "ex-cross-2", say: "Now one like it.", card: CROSS }, crossing(41, 53))]

/** 2024 November, Paper 21, question 9(a): a triangle with a line across it. */
const inside = (a: number, e: number): ChaseQ => {
  const d = 180 - 2 * a, A: Vec = [0, 0], end: Vec = [2.68, 0], B = cornerOf(A, end, a, d), b = 180 - (180 - a) - e, k = Math.sin(b * RAD) / Math.sin((180 - b - d) * RAD)
  const on = (p: Vec, q: Vec, t: number): Vec => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
  return {
    fig: { at: { A, B, D: end, E: on(end, A, k), C: on(end, B, k) }, lines: ["AB", "BCD", "AED", "BE", "EC"], par: [["AB", "EC"]], eq: [["CD", "DE"]], angles: ["BAE", "AEB", "BEC", "CED", "DCE", "CDE", "ABE", "BCE"] },
    given: { BAE: a, BEC: e }, find: ["AEB", "CDE"], call: { AEB: "x", CDE: "y" }, like: LIKE,
  }
}
const ACROSS = "$ABD$ is a triangle. $C$ is a point on $BD$ and $E$ is a point on $AD$. $AB$ is parallel to $EC$ and $CD = DE$. Find the value of $x$ and the value of $y$."
const N24 = [chase({ id: "ex-across", say: "This is the hardest one. Start with any angle.", card: ACROSS }, inside(54, 28)), chase({ id: "ex-across-2", say: "Now one like it.", card: ACROSS }, inside(57, 31))]

// ── the check ────────────────────────────────────────────────────────────

const third = (a: number, b: number): ChaseQ => {
  const A: Vec = [0, 0], B: Vec = [2, 0]
  return { fig: { at: { A, B, C: cornerOf(A, B, a, b) }, lines: ["AB", "BC", "AC"], angles: ["BAC", "ABC", "ACB"] }, given: { BAC: a, ABC: b }, find: "ACB", call: { ACB: "x" }, like: ["tri"] }
}
const base = (apex: number, lean: number): ChaseQ => ({
  fig: { at: { A: [0, 0], B: polar([0, 0], 1, lean - apex / 2), C: polar([0, 0], 1, lean + apex / 2) }, lines: ["AB", "BC", "AC"], eq: [["AB", "AC"]], angles: ["BAC", "ABC", "ACB"] },
  given: { BAC: apex }, find: "ACB", call: { ACB: "x" }, like: ["iso"],
})
const carried = (a: number, b: number): ChaseQ => {
  const A: Vec = [0, 0], B: Vec = [2, 0]
  return { fig: { at: { A, B, C: cornerOf(A, B, a, 180 - a - b), D: [2.9, 0] }, lines: ["ABD", "BC", "AC"], angles: ["BAC", "ACB", "ABC", "CBD"] }, given: { BAC: a, ACB: b }, find: "CBD", call: { CBD: "x" }, like: ["tri", "line"] }
}
const bow = (a: number, b: number, c: number): ChaseQ => {
  const A: Vec = [0, 0], B: Vec = [2, 0], E = cornerOf(A, B, a, b), C = polar(E, 1.05, a), t = 180 - b
  return {
    fig: { at: { A, B, E, C, D: meetOf(C, polar(C, 1, a + 180 - c), E, polar(E, 1, t)) }, lines: ["AEC", "BED", "AB", "CD"], angles: ["BAE", "ABE", "AEB", "CED", "DCE", "CDE", "AED", "BEC"] },
    given: { BAE: a, ABE: b, DCE: c }, find: "CDE", call: { CDE: "x" }, like: ["tri", "vert"],
  }
}
const chain = (a: number): ChaseQ => {
  const A: Vec = [0, 0], C: Vec = [1.4, 0], B = cornerOf(A, C, a, a), s = Math.hypot(B[0], B[1])
  return {
    fig: { at: { A, B, C, D: [1.4 + s, 0] }, lines: ["ACD", "AB", "BC", "BD"], eq: [a === 60 ? ["AB", "BC", "CD", "AC"] : ["AB", "BC", "CD"]], angles: ["BAC", "ABC", "ACB", "BCD", "CBD", "BDC"] },
    given: a === 60 ? {} : { BAC: a }, find: "BDC", call: { BDC: "x" }, like: ["equi", "iso", "line"],
  }
}
const CHECK: CheckQ[] = [
  { ...made("c-third", third(47, 68), `Work out the value of $x$.`), what: "The third angle", like: made("c-third-2", third(38, 101), X) },
  { ...made("c-base", base(38, 270), `$AB = AC$. ${X}`), what: "Isosceles triangles", like: made("c-base-2", base(64, 240), `$AB = AC$. ${X}`) },
  { ...made("c-ext", carried(52, 61), `$ABD$ is a straight line. ${X}`), what: "The angle outside", like: made("c-ext-2", carried(43, 75), `$ABD$ is a straight line. ${X}`) },
  { ...made("c-bow", bow(50, 62, 75), `$AEC$ and $BED$ are straight lines. ${X}`), what: "Two triangles that cross", like: made("c-bow-2", bow(58, 47, 66), `$AEC$ and $BED$ are straight lines. ${X}`) },
  { ...made("c-chain", chain(60), `$ABC$ is an equilateral triangle. $ACD$ is a straight line and $BC = CD$. ${X}`), what: "Equal sides, twice", like: made("c-chain-2", chain(52), `$ACD$ is a straight line. $AB = BC = CD$. ${X}`) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions", [...practise(S25), ...practise(W25[0], W25[1]), ...practise(S24[0], S24[1]), ...practise(J25[0], J25[1]), ...practise(N24[0], N24[1])]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
