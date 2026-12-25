/**
 * Circle theorems I: what the student works out for themselves where the
 * lesson used to say it, words for the wrong answers, and the exam questions
 * and the check on the number board, where they chase the angles in any order.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Beat as NumberBeat } from "../number/kit"
import { type RuleId, meetOf, polar } from "../number/chase"
import { X, made } from "../number/chase-kit"
import { round } from "../number/circ-kit"
import { type ChaseQ, chase } from "../number/openchase"
import { type CheckQ, checkUp, practise } from "../number/open-kit"
import { BLUE, ORANGE } from "./scene"
import { BEATS } from "./beats"

const D = "^\\circ"
const c = (col: string, tex: string) => `\\textcolor{${col}}{${tex}}`
const slip = (v: number, say: string) => ({ v, say })
const TAKE = `That's the two you know. Now take it from $180${D}$.`

export const OWN = rework(BEATS, {
  drop: ["two-parts", "ends", "arms", "same-seg", "same-two-rule", "centre-same-two", "share", "not-twice", "always-twice"],
  joins: {
    compass: "centre", "draw-diameter": "diameter", "draw-chord": "chord",
    "join-P": "angle-P", "tap-Q-points": "same-two", "join-centre": "centre-angle", "tap-O-points": "both-from", "guess-twice": "twice", "into-minor": "reflex",
    "draw-through": "split", "tap-a": "fill", "make-diameter": "straight", "make-90": "only-way",
  },
  words: {
    "draw-diameter": "That's a *diameter*. It goes through the centre.",
    "draw-chord": "A *chord* joins two points on the circle.",
    "into-minor": "Now it's the reflex angle at the centre. It's still twice.",
    "make-diameter": `The angle at the centre is now $180${D}$.`,
  },
  says: {
    segment: "A chord cuts the circle into two *segments*.",
    "put-P": "$AB$ is your diameter. Tap the circle to put $P$ on it.",
    "made-from": "Its lines go to $A$ and $B$. It's *made from* $A$ and $B$.",
    end: "In summary, the angle at the centre is twice the angle at the circumference. The other circle rules come from this one.",
  },
  asks: {
    "same-distance": {
      say: "Move it again. What never changes?", options: ["Its distance from $O$", "Its height"], no: "Move it to the top, then to the side.",
      then: "radius", yes: "Its distance never changes. That distance is the *radius*.", hide: S => { S.pulseSegs = new Set() },
    },
    "two-radii": {
      say: "How many times does the radius fit in the diameter?", options: ["$2$", "$1$", "$3$"], no: "The radius goes from the centre to the edge.",
      yes: "Twice. A diameter is two *radii* in a line.", hide: S => { S.note = null; S.ticks = []; S.segColour = {}; S.segs = S.segs.filter(s => s.id === "AB") }, lit: S => { S.note = null },
    },
    semicircle: {
      say: "You can't. What is the angle every time?", options: [`$90${D}$`, `$180${D}$`, `$45${D}$`], no: "Move $P$ and read the angle.",
      yes: `The angle in a *semicircle* is always $90${D}$.`, hide: S => { S.note = null; S.tints = [] },
    },
    stays: {
      say: "What happened to the angle as $P$ moved?", options: ["It stayed the same", "It got bigger"], no: "Move $P$ again and read the angle.",
      yes: "It stays the same, wherever you put $P$.", hide: S => { S.pulse = new Set() },
    },
    "same-seg-rule": {
      say: "$P$ and $Q$ are in the same segment. What do you notice?", options: ["Their angles are equal", `They add up to $180${D}$`], no: "Read both angles again.",
      yes: "Angles in the same segment are equal.", hide: S => { S.pulse = new Set() },
    },
    "other-seg": {
      say: "Is $Q$'s angle still the same as $P$'s?", options: ["No", "Yes"], no: "Read both angles again.", yes: "It isn't. They must be in the same segment.",
    },
    radii: {
      say: "Look at $OA$ and $OP$. What do you know about them?", options: ["They're equal", "$OP$ is longer"], no: "Both go from the centre to the circle.",
      yes: "They're both radii, so they're equal.", hide: S => { S.ticks = [] },
    },
    isosceles: {
      say: "So what do you know about triangle $OAP$?", options: ["It's isosceles", "It's equilateral"], no: "It has two equal sides, not three.",
      yes: "It's isosceles, so its two base angles are equal.", hide: S => { S.pulse = new Set(); S.show = new Set(["aP", "bP"]) },
    },
    "gap-2a": {
      say: `Both make $180${D}$. So how big is the gap?`, options: ["$a + a$", "$a$", `$180${D}$`], no: `In the triangle, what did you add to make $180${D}$?`,
      yes: "The gap is exactly $a + a$.", hide: S => { S.pulse = new Set() },
    },
    "sum-both": {
      say: "The angle at $P$ is $a + b$. What's the one at the centre?", options: ["$2a + 2b$", "$a + b$"], no: "Count the pieces at the centre.",
      then: "so-twice", yes: "It's $2a + 2b$. That's twice the angle at $P$.", hide: S => { S.lineTex = `\\angle APB = ${c(BLUE, "a")} + ${c(ORANGE, "b")}` },
    },
    "half-of": {
      say: "So how big is the angle at $P$?", options: [`$90${D}$`, `$180${D}$`, `$45${D}$`], no: "It's half of the angle at the centre.",
      yes: `Half of $180${D}$ is $90${D}$. That's the angle in a semicircle.`, hide: S => { S.label = { ...S.label, P: "?" } },
    },
    halves: {
      say: "$P$ and $Q$ share one angle at the centre. What follows?", options: ["They're equal", `They add up to $180${D}$`], no: "Each one is half of that angle.",
      yes: "Each is half of the same angle, so they're equal.", hide: S => { S.label = { ...S.label, P: "", Q: "" }; S.lineFn = null },
    },
    "why-not": {
      say: "Why couldn't you do it?", options: [`$120${D}$ isn't twice $50${D}$`, `$120${D}$ is too big`], no: `The centre can be $120${D}$. What would $P$ be then?`,
      then: "must-100", yes: `With $50${D}$ at $P$, the centre must be $100${D}$.`,
    },
  },
  slips: {
    "semi-q": [slip(125, TAKE), slip(145, `The angle at $P$ is $90${D}$. Take that away too.`), slip(90, "That's the angle at $P$. Find the one at $B$."), slip(35, `These two aren't equal. All three add up to $180${D}$.`), slip(235, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(65, "Nearly. Add $90$ and $35$ again."), slip(45, "Nearly. Add $90$ and $35$ again.")],
    "seg-q": [slip(142, "They're in the same segment. They don't add up, they're equal."), slip(52, "There's no right angle here. Both are in the same segment."), slip(76, "Both are on the circle, so neither is double.")],
    "centre-q1": [slip(42, "The one at the centre is twice as big."), slip(21, "The one at the centre is the bigger one. Double it."), slip(138, "These two don't add up. One is twice the other."), slip(82, "Nearly. Double $42$ again."), slip(94, "Nearly. Double $42$ again.")],
    "centre-q2": [slip(260, "The one on the circle is the smaller one. Halve it."), slip(130, "The one at $P$ is only half as big."), slip(50, "These two don't add up. One is twice the other."), slip(115, `Halve the $130${D}$. It's on the same side as $P$'s angle.`), slip(60, "Nearly. Halve $130$ again."), slip(55, "Nearly. Halve $130$ again.")],
    "use-semi": [slip(114, TAKE), slip(156, `$AB$ is a diameter, so $P$ is $90${D}$. Take that away too.`), slip(90, "That's the angle at $P$. Find the one at $B$."), slip(24, `These two aren't equal. All three add up to $180${D}$.`), slip(246, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(76, "Nearly. Add $90$ and $24$ again."), slip(56, "Nearly. Add $90$ and $24$ again.")],
    "use-bowtie": [slip(148, "They're in the same segment. They don't add up, they're equal."), slip(64, "Both are on the circle, so neither is double."), slip(58, "There's no right angle here. Both are in the same segment.")],
    "use-reflex": [slip(55, "$P$ is in the small segment. It goes with the reflex angle."), slip(110, "That's the rest of the turn. $P$ goes with the reflex angle."), slip(250, "$x$ is on the circle, so it's half of that."), slip(500, "$x$ is on the circle. Halve it, don't double it.")],
    "use-OAB": [slip(70, "That's angle $AOB$. Now use triangle $OAB$."), slip(110, "That's both base angles together. Share it between them."), slip(35, "Find angle $AOB$ first. It's twice this one."), slip(145, "Find angle $AOB$ first. It's twice $35$."), slip(72.5, `Double the $35${D}$ first. That's angle $AOB$.`), slip(17.5, `The angle at the centre is twice $35${D}$, not half.`)],
    "use-exam": [slip(90, "That's angle $ADB$. Angle $ADC$ is bigger than that."), slip(24, "That's angle $BDC$. Add angle $ADB$ to it."), slip(66, "$DB$ is inside angle $ADC$. Add the two parts."), slip(156, `Those two aren't opposite angles. Look at $DB$, which cuts the angle in two.`)],
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const LIKE: RuleId[] = ["semi", "same", "centre", "iso", "tri", "line", "vert", "point"]

/** 2019 November, Paper 12, question 20. */
const four = (b: number, d: number): ChaseQ => {
  const A = 140
  return {
    fig: round({ A, B: A - 2 * b, C: 275, D: A + 2 * d }, ["AB", "BC", "CD", "DA", "AC", "BD", "OA", "OD"], ["ACB", "DCA", "ABD", "AOD", "DAB", "ADB"]),
    given: { ACB: b, DCA: d }, find: ["ABD", "AOD", "DAB"], like: LIKE,
  }
}
const W19 = chase({ id: "ex-four", say: "This one is from a past paper. We'll do it together.", guide: true, card: `In the diagram, the points $A$, $B$, $C$ and $D$ lie on the circle, centre $O$. Angle $ACB = 69${D}$ and angle $DCA = 34${D}$. (a) Find angle $ABD$. (b) Find angle $AOD$. (c) Find angle $DAB$.` }, four(69, 34))

/** 2020 November, Paper 12, question 22. */
const five = (o: number, e: number, C: number): ChaseQ => {
  const B = 294
  return {
    fig: round({ A: B - o, B, C, D: B + 2 * e, E: 160 }, ["ED", "EB", "OD", "OA", "OB", "AB", "BD", "DC", "CB"], ["AOB", "DEB", "OAB", "OBA", "DOB", "DOB*", "DCB"]),
    given: { AOB: o, DEB: e }, find: ["OAB", "DOB", "DCB"], call: { OAB: "x", DOB: "y", DCB: "z" }, like: LIKE,
  }
}
const FIVE = (o: number, e: number) => `In the diagram, $A$, $B$, $C$, $D$ and $E$ lie on the circle, centre $O$. Angle $AOB = ${o}${D}$, angle $DEB = ${e}${D}$. (a) Find $x$. (b) Find $y$. (c) Find $z$.`
const W20 = [chase({ id: "ex-five", say: "This one is yours.", card: FIVE(48, 54) }, five(48, 54, 10)), chase({ id: "ex-five-2", say: "Now one like it.", card: FIVE(56, 47) }, five(56, 47, 345))]

/** 2021 June, Paper 22, question 10(a). */
const outside = (d: number): ChaseQ => {
  const o = 180 - 2 * (180 - d), A = 90, B = A - o
  return {
    fig: round({ A, B, C: 212 }, ["OA", "OBD", "AB", "AC", "BC"], ["ABD", "OBA", "OAB", "AOB", "ACB"], { more: { D: polar([0, 0], 1.7, B) } }),
    given: { ABD: d }, find: "ACB", like: LIKE,
  }
}
const OUT = (d: number) => `$A$, $B$ and $C$ are points on the circumference of a circle, centre $O$. $OBD$ is a straight line and angle $ABD = ${d}${D}$. Find angle $ACB$, giving a reason for each step of your working.`
const S21 = [chase({ id: "ex-out", say: "Now this one.", card: OUT(130) }, outside(130)), chase({ id: "ex-out-2", say: "Now one like it.", card: OUT(122) }, outside(122))]

/** 2014 June, Paper 21, question 4(a)(i) to (iii). */
const cross = (e: number, d: number): ChaseQ => {
  const A = 158, C = A - 2 * d, E = A + 2 * e, at = (t: number) => polar([0, 0], 1, t)
  return {
    fig: round({ A, B: 52, C, D: A + 180, E }, ["AOFD", "CFE", "AC", "CD", "ED", "AB", "BC"], ["ACE", "ADC", "ADE", "CED", "CFD", "ACD", "ECD", "CAD", "DFE"], { more: { F: meetOf(at(A), at(A + 180), at(C), at(E)) } }),
    given: { ACE: e, ADC: d }, find: ["ADE", "CED", "CFD"], like: [...LIKE, "parts"],
  }
}
const CROSS = (e: number, d: number) => `$A$, $B$, $C$, $D$ and $E$ are points on a circle with centre $O$. $AD$ is a diameter of the circle and $F$ is the point of intersection of $AD$ and $CE$. Angle $ACE = ${e}${D}$ and angle $ADC = ${d}${D}$. Find (i) angle $ADE$, (ii) angle $CED$, (iii) angle $CFD$.`
const S14 = [chase({ id: "ex-cross", say: "This is the hardest one. Start with any angle.", card: CROSS(24, 72) }, cross(24, 72)), chase({ id: "ex-cross-2", say: "Now one like it.", card: CROSS(31, 67) }, cross(31, 67))]

// ── the check ────────────────────────────────────────────────────────────

const half = (a: number, up: 1 | -1): ChaseQ => ({
  fig: round({ A: 180, B: 0, C: up * (2 * a) }, ["AOB", "AC", "BC"], ["CAB", "ABC", "ACB"]), given: { CAB: a }, find: "ABC", call: { ABC: "x" }, like: ["semi", "tri"],
})
/** AC and BD cross at E. */
const bow = (a: number, e: number, bc: number): ChaseQ => {
  const x = 180 - e - a, A = 140, B = A + 2 * x, C = B + bc, at = (t: number) => polar([0, 0], 1, t)
  return {
    fig: round({ A, B, C, D: C + 2 * a }, ["AEC", "BED", "AD", "BC"], ["CAD", "BEC", "DBC", "ACB", "ADB"], { c: null, more: { E: meetOf(at(A), at(C), at(B), at(C + 2 * a)) } }),
    given: { CAD: a, BEC: e }, find: "ACB", call: { ACB: "x" }, like: ["same", "tri", "vert"],
  }
}
const under = (a: number): ChaseQ => {
  const o = 180 - 2 * a
  return { fig: round({ A: 270 - o / 2, B: 270 + o / 2, C: 78 }, ["OA", "OB", "AB", "AC", "BC"], ["OAB", "OBA", "AOB", "ACB"]), given: { OAB: a }, find: "ACB", call: { ACB: "x" }, like: ["iso", "centre"] }
}
const small = (o: number): ChaseQ => ({
  fig: round({ A: 90 + o / 2, B: 90 - o / 2, P: 100 }, ["OA", "OB", "AP", "BP"], ["AOB", "AOB*", "APB"]), given: { AOB: o }, find: "APB", call: { APB: "x" }, like: ["point", "centre"],
})
const mixed = (d: number): ChaseQ => ({
  fig: round({ A: 180, B: 0, C: 180 - 2 * d, D: 292 }, ["AOB", "AC", "BC", "AD", "DC"], ["ADC", "ABC", "ACB", "CAB"]), given: { ADC: d }, find: "CAB", call: { CAB: "x" }, like: ["same", "semi", "tri"],
})
const ON = (p: string) => `${p} are points on a circle, centre $O$.`
const CHECK: CheckQ[] = [
  { ...made("c-half", half(37, 1), `$AB$ is a diameter of the circle. ${X}`), what: "The angle in a semicircle", like: made("c-half-2", half(52, -1), `$AB$ is a diameter of the circle. ${X}`) },
  { ...made("c-bow", bow(41, 105, 100), `$A$, $B$, $C$ and $D$ are points on a circle. $AC$ and $BD$ cross at $E$. ${X}`), what: "Angles in the same segment", like: made("c-bow-2", bow(36, 97, 95), `$A$, $B$, $C$ and $D$ are points on a circle. $AC$ and $BD$ cross at $E$. ${X}`) },
  { ...made("c-under", under(32), `${ON("$A$, $B$ and $C$")} ${X}`), what: "The angle at the centre", like: made("c-under-2", under(27), `${ON("$A$, $B$ and $C$")} ${X}`) },
  { ...made("c-small", small(146), `${ON("$A$, $B$ and $P$")} ${X}`), what: "The reflex angle at the centre", like: made("c-small-2", small(128), `${ON("$A$, $B$ and $P$")} ${X}`) },
  { ...made("c-mixed", mixed(57), `${ON("$A$, $B$, $C$ and $D$")} $AB$ is a diameter. ${X}`), what: "Two rules together", like: made("c-mixed-2", mixed(64), `${ON("$A$, $B$, $C$ and $D$")} $AB$ is a diameter. ${X}`) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions", [...practise(W19), ...practise(W20[0], W20[1]), ...practise(S21[0], S21[1]), ...practise(S14[0], S14[1])]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
