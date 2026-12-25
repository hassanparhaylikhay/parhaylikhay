/**
 * Circle theorems II: what the student works out for themselves where the
 * lesson used to say it, words for the wrong answers, and the exam questions
 * and the check on the number board, where they chase the angles in any order.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Beat as NumberBeat } from "../number/kit"
import { RAD } from "../geometry"
import { type RuleId, polar } from "../number/chase"
import { X, XY, made } from "../number/chase-kit"
import { along, round } from "../number/circ-kit"
import { type ChaseQ, chase } from "../number/openchase"
import { type CheckQ, checkUp, practise } from "../number/open-kit"
import { BLUE, ORANGE } from "./scene"
import { BEATS } from "./beats"

const D = "^\\circ"
const c = (col: string, tex: string) => `\\textcolor{${col}}{${tex}}`
const slip = (v: number, say: string) => ({ v, say })

export const OWN = rework(BEATS, {
  drop: ["corners", "two-segments", "share-OP", "alt-name", "never-changed", "equal-rule", "always-180"],
  joins: {
    "join-quad": "cyclic", "guess-180": "add-AC", "pull-D": "off", "slide-on": "cuts", "just-touch": "tangent", tilt: "cuts-again",
    "join-TA": "tc-angle", "slide-C": "becomes",
  },
  words: {
    "join-quad": "All four corners are on the circle. It's a *cyclic quadrilateral*.",
    "guess-180": `They add up to $180${D}$.`,
    tilt: "Any tilt at all, and it cuts the circle again.",
  },
  says: {
    "alt-rule": "The angle between tangent and chord equals the one in the alternate segment.",
    alternate: "$C$ is in the *alternate segment*, on the other side of the chord.",
  },
  asks: {
    opposite: {
      say: "Which angle is opposite $A$?", options: ["$C$", "$B$", "$D$"], no: "That one is next to $A$. Go straight across.",
      yes: "$A$ and $C$ are opposite each other.", hide: S => { S.pulse = new Set(["A"]); S.fixed = { ...S.fixed, C: S.fixed.B } },
    },
    BD: {
      say: "What about $B$ and $D$? Add them.", options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "Read the two angles and add them.",
      yes: `They're opposite too, and they add up to $180${D}$.`, hide: S => { S.lineFn = null },
    },
    "from-BD": {
      say: "Which two points are $A$ and $C$ both made from?", options: ["$B$ and $D$", "$A$ and $C$"], no: "Follow the two lines from $A$. Where do they go?",
      yes: "Both are made from $B$ and $D$.", hide: S => { S.pulsePts = new Set(); S.pulseSegs = new Set() },
    },
    "A-centre": {
      say: "How does the angle at the centre compare with $A$?", options: ["Twice $A$", "The same as $A$", "Half of $A$"], no: "You met this rule in the last lesson.",
      then: "C-centre", yes: "It's twice $A$. The other one is twice $C$.", hide: S => { S.label = { ...S.label, cA: "?" } },
    },
    "full-turn": {
      say: "What do the two at the centre add up to?", options: [`$360${D}$`, `$180${D}$`], no: "Together they go all the way round.",
      yes: `They go all the way round. That's $360${D}$.`, hide: S => { S.ringAt = false },
    },
    "half-360": {
      say: `$2A + 2C = 360${D}$. So what is $A + C$?`, options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "It's half of that.",
      yes: `It's half of $360${D}$, so $A + C = 180${D}$.`, hide: S => { S.lineTex = `2${c(BLUE, "A")} + 2${c(ORANGE, "C")} = 360${D}` },
    },
    "tangent-rule": {
      say: "What did the angle do as $T$ moved?", options: [`It stayed $90${D}$`, "It changed"], no: "Look at the angle again.",
      yes: `A tangent always meets the radius at $90${D}$.`, hide: S => { S.pulse = new Set() },
    },
    equal: {
      say: "What do you notice about the two lengths?", options: ["They're equal", "One is longer"], no: "Move $P$ and read them both.",
      yes: "Tangents from a point are always equal.", hide: S => { S.ticks = [] },
    },
    "why-equal": {
      say: "Why? First, what do you know about $OA$ and $OB$?", options: ["They're equal", "$OA$ is longer"], no: "Both go from the centre to the circle.",
      yes: "They're both radii, so they're equal.", hide: S => { S.note = null; S.ticks = []; S.pulseSegs = new Set() }, lit: S => { S.note = null },
    },
    "right-angles": {
      say: "How big are the angles at $A$ and $B$?", options: [`$90${D}$`, `$45${D}$`, `$60${D}$`], no: "A radius meets a tangent there.",
      yes: `Each tangent meets its radius at $90${D}$.`, hide: S => { S.angles = []; S.pulse = new Set() },
    },
    isosceles: {
      say: "$PA$ and $PB$ are equal. So what is triangle $PAB$?", options: ["Isosceles", "Equilateral"], no: "Two of its sides are equal, not three.",
      yes: "It's isosceles, so its two base angles are equal.", hide: S => { S.pulse = new Set(); S.angles = [] },
    },
    "always-equal": {
      say: "What do you notice about the two angles?", options: ["They're equal", `They add up to $180${D}$`], no: "Move $C$ and read them both.",
      yes: "They're always equal.", hide: S => { S.pulse = new Set() },
    },
    "all-along": {
      say: "Did the angle at $C$ change on the way?", options: ["No", "Yes"], no: "$C$ stayed in the same segment the whole time.",
      yes: "It never changed. So it's the tangent angle too.", hide: S => { S.pulse = new Set() },
    },
    "why-not": {
      say: "Why couldn't you do it?", options: [`They'd add up to $200${D}$`, `$100${D}$ is too big`], no: `One of them can be $100${D}$. What would the other one be?`,
      then: "too-much", yes: `They'd make $200${D}$. Opposite angles make $180${D}$.`,
    },
  },
  slips: {
    "cyclic-q": [slip(122, `Opposite angles here aren't equal. They add up to $180${D}$.`), slip(238, `Opposite angles add up to $180${D}$, not $360${D}$.`), slip(61, "It isn't the angle at the centre. These two are opposite."), slip(68, "Nearly. Take $122$ from $180$ again."), slip(48, "Nearly. Take $122$ from $180$ again.")],
    "tangent-q": [slip(142, "That's the two you know. Now take it from $180^\\circ$."), slip(128, `The angle at $T$ is $90${D}$. Take that away too.`), slip(52, `These two aren't equal. All three add up to $180${D}$.`), slip(90, "That's the angle at $T$. Find the one at $P$."), slip(48, "Nearly. Take $52$ from $90$ again."), slip(218, `A triangle's angles add up to $180${D}$, not $360${D}$.`)],
    "two-q1": [slip(142, "That's both base angles together. Share it between them."), slip(38, "The equal angles are opposite the equal sides, $PA$ and $PB$."), slip(19, `Take $38${D}$ from $180${D}$ first. Then halve.`), slip(52, "Angle $PAB$ goes to $B$, not to $O$. Use triangle $PAB$."), slip(90, "That's the angle with the radius. This one goes to $B$."), slip(76, "Nearly. Halve $142$ again."), slip(81, "Nearly. Work out $180 - 38$ again.")],
    "two-q2": [slip(38, `These two aren't equal. With two right angles they make $360${D}$.`), slip(322, "Take away the two right angles too."), slip(232, "There are two right angles. Take both away."), slip(76, "$P$ isn't on the circle, so it isn't double."), slip(218, `That's the three you know. Now take it from $360${D}$.`), slip(52, `Four angles add up to $360${D}$, not $270${D}$.`)],
    "two-q3": [slip(142, "$D$ is on the circle, so it's half of that."), slip(284, "The one at the centre is the bigger one. Halve it."), slip(38, "That's the angle at $P$. Use the one at the centre."), slip(109, "That's for the other side. Halve the angle at the centre."), slip(76, "Nearly. Halve $142$ again."), slip(19, "That's half the angle at $P$. Use the one at the centre.")],
    "alt-q1": [slip(130, "They're equal. They don't add up."), slip(40, "There's no radius here. Use the angle in the alternate segment."), slip(100, "Nothing here is at the centre. The two are equal."), slip(25, "Nothing here is at the centre. The two are equal.")],
    "alt-q2": [slip(85, "That's angle $PSQ$. It goes with the tangent on the other side."), slip(58, "That's angle $QPS$. Look for the angle made from $P$ and $S$."), slip(143, "They're equal. They don't add up."), slip(53, "There's no radius here. Use the alternate segment."), slip(74, "Nothing here is at the centre. The two are equal.")],
    "alt-q3": [slip(58, "That's angle $QPS$. Angle $QRS$ is opposite it."), slip(143, "Angle $QRS$ is opposite angle $QPS$. Find that one first."), slip(95, "Angle $QRS$ is opposite angle $QPS$. Find that one first."), slip(85, "$S$ isn't opposite $R$. Find angle $QPS$ first."), slip(302, `Opposite angles add up to $180${D}$, not $360${D}$.`)],
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const LIKE: RuleId[] = ["cyc", "tan", "altseg", "tans", "same", "semi", "centre", "iso", "tri", "line", "vert"]

/** 2024 June, Paper 11, question 16. */
const centreO = (b: number, cc: number): ChaseQ => {
  const B = 97, C = B - 2 * (180 - b - cc)
  return {
    fig: round({ A: 170, B, C, D: C - 2 * b }, ["AB", "BC", "CD", "DA", "BD", "OC", "OD"], ["DBC", "BCD", "DAB", "DOC", "OCD", "ODC", "BCO"]),
    given: { BCD: cc, DBC: b }, find: ["DAB", "DOC", "BCO"], like: [...LIKE, "parts"],
  }
}
const S24 = chase({ id: "ex-cyclic", say: "This one is from a past paper. We'll do it together.", guide: true, card: `$A$, $B$, $C$ and $D$ are points on the circumference of a circle centre $O$. Angle $BCD = 58${D}$ and angle $DBC = 72${D}$. (a) Complete the statement below. Angle $DAB = \\,.....$ because $.....$ (b)(i) Find angle $DOC$. (ii) Find angle $BCO$.` }, centreO(72, 58))

/** 2024 June, Paper 12, question 17. */
const kite = (a: number, b: number): ChaseQ => {
  const y = 90 - b, B = 97, C = B - 2 * y
  return {
    fig: round({ A: 132, B, C, D: C - 2 * (180 - y - (180 - a)) }, ["AB", "BC", "CD", "DA", "BD", "OB", "OC"], ["BAD", "OBC", "OCB", "BOC", "BCD", "OCD", "BDC"]),
    given: { BAD: a, OBC: b }, find: ["OCD", "BDC"], call: { OCD: "x", BDC: "y" }, like: [...LIKE, "parts"],
  }
}
const KITE = (a: number, b: number) => `$A$, $B$, $C$ and $D$ are points on a circle, centre $O$. Angle $BAD = ${a}${D}$ and angle $OBC = ${b}${D}$. (a) Find the value of $x$. (b) Find the value of $y$.`
const J24 = [chase({ id: "ex-kite", say: "This one is yours.", card: KITE(120, 20) }, kite(120, 20)), chase({ id: "ex-kite-2", say: "Now one like it.", card: KITE(115, 24) }, kite(115, 24))]

/** 2021 November, Paper 12, question 19. */
const touch = (q: number): ChaseQ => {
  const o = 90 - q, B = 24, C = B - o, off = 1 / Math.cos(o * RAD)
  return {
    fig: round({ A: 190, B, C }, ["PBQ", "OCQ", "OB", "AB", "AC"], ["BQO", "OBQ", "BOQ", "BAC"], { more: { Q: polar([0, 0], off, C), P: along(B, 1.25) }, tan: [["PBQ", "B"]] }),
    given: { BQO: q }, find: "BAC", call: { BAC: "x" }, like: LIKE,
  }
}
const TOUCH = (q: number) => `$A$, $B$ and $C$ lie on a circle, centre $O$. The line $PBQ$ is a tangent to the circle at $B$. $OCQ$ is a straight line. Angle $BQO = ${q}${D}$ and angle $BAC = x${D}$. Find the value of $x$.`
const N21 = [chase({ id: "ex-touch", say: "Now one with a tangent.", card: TOUCH(36) }, touch(36)), chase({ id: "ex-touch-2", say: "Now one like it.", card: TOUCH(28) }, touch(28))]

/** 2025 November, Paper 11, question 16. */
const across = (s: number): ChaseQ => {
  const S = 172, Q = S + 180, T = Q + 2 * s, off = 1 / Math.cos(2 * s * RAD)
  return {
    fig: round({ Q, R: 262, S, T }, ["UTV", "SOQV", "ST", "TR", "TQ", "RQ"], ["QST", "QRT", "STQ", "TQS", "QTV", "TVQ", "TQV"], { more: { V: polar([0, 0], off, Q), U: along(T, 1.15) }, tan: [["UTV", "T"]] }),
    given: { QST: s }, find: ["QRT", "TQS", "TVQ"], like: LIKE,
  }
}
const ACROSS = (s: number) => `Points $Q$, $R$, $S$ and $T$ lie on a circle, centre $O$. $UV$ is a tangent to the circle at $T$. $SOQV$ is a straight line. Angle $QST = ${s}${D}$. (a) Find angle $QRT$. Give a geometrical reason to explain your answer. (b) Find angle $TQS$. (c) Find angle $TVQ$.`
const N25 = [chase({ id: "ex-across", say: "Now this one.", card: ACROSS(32) }, across(32)), chase({ id: "ex-across-2", say: "Now one like it.", card: ACROSS(29) }, across(29))]

/** 2025 June, Paper 23, question 17. */
const chord = (e: number): ChaseQ => {
  const B = 292, F = B + 2 * e, E = F + 2 * e
  return {
    fig: round({ B, D: 230, E, F }, ["ABC", "EF", "FB", "EB", "ED", "DB"], ["BEF", "EBF", "BFE", "FBC", "EDB", "EBA"], { c: null, more: { A: along(B, -1.5), C: along(B, 1.5) }, tan: [["ABC", "B"]], eq: [["EF", "BF"]] }),
    given: { BEF: e }, find: ["FBC", "EDB"], call: { FBC: "x", EDB: "y" }, like: LIKE,
  }
}
const CHORD = (e: number) => `Points $B$, $D$, $E$ and $F$ lie on a circle. $AC$ is a tangent to the circle at $B$. Angle $BEF = ${e}${D}$ and $EF = BF$. (a) Find the value of $x$. Give a geometrical reason for your answer. (b) Find the value of $y$. Give a geometrical reason for each step of your working.`
const J25 = [chase({ id: "ex-chord", say: "Now this one.", card: CHORD(50) }, chord(50)), chase({ id: "ex-chord-2", say: "Now one like it.", card: CHORD(56) }, chord(56))]

/** 2025 November, Paper 12, question 14. */
const both = (f: number, o: number): ChaseQ => {
  const A = 222, B = A + 2 * f
  return {
    fig: round({ A, B, C: 28, D: A - o }, ["EAF", "AB", "BC", "AC", "DC", "OA", "OD"], ["BAF", "AOD", "ACB", "ACD", "BCD"], { more: { E: along(A, -1.3), F: along(A, 1.3) }, tan: [["EAF", "A"]] }),
    given: { BAF: f, AOD: o }, find: "BCD", like: [...LIKE, "parts"],
  }
}
const BOTH = (f: number, o: number) => `$A$, $B$, $C$ and $D$ are points on a circle, centre $O$. $EF$ is a tangent to the circle at $A$. Angle $BAF = ${f}${D}$ and angle $AOD = ${o}${D}$. Find angle $BCD$. Give a geometrical property to explain each step of your working.`
const O25 = [chase({ id: "ex-both", say: "This is the hardest one. Start with any angle.", card: BOTH(65, 80) }, both(65, 80)), chase({ id: "ex-both-2", say: "Now one like it.", card: BOTH(58, 96) }, both(58, 96))]

// ── the check ────────────────────────────────────────────────────────────

const quad = (a: number, b: number): ChaseQ => {
  // (the arc from B to D that A looks at is 2a, and the arc from A to C on D's side is 2b)
  const A = 165, ad = 2 * b - 78, Dd = A - ad, C = Dd - 78, B = Dd - 2 * a
  return { fig: round({ A, B, C, D: Dd }, ["AB", "BC", "CD", "DA"], ["DAB", "ABC", "BCD", "CDA"], { c: null }), given: { DAB: a, ABC: b }, find: ["BCD", "CDA"], call: { BCD: "x", CDA: "y" }, like: ["cyc"] }
}
const tanTri = (o: number): ChaseQ => {
  const T = 270
  return { fig: round({ T }, ["PTR", "OT", "OP"], ["TOP", "OTP", "OPT"], { more: { P: along(T, -Math.tan(o * RAD)), R: along(T, 0.8) }, tan: [["PTR", "T"]] }), given: { TOP: o }, find: "OPT", call: { OPT: "x" }, like: ["tan", "tri"] }
}
const two = (p: number): ChaseQ => {
  const off = 1 / Math.sin((p / 2) * RAD), A = 90 - p / 2
  return { fig: round({ A, B: -A }, ["PA", "PB", "AB"], ["APB", "PAB", "PBA"], { more: { P: [off, 0] }, tan: [["PA", "A"], ["PB", "B"]] }), given: { APB: p }, find: "PAB", call: { PAB: "x" }, like: ["tans"] }
}
const alt = (t: number, a: number): ChaseQ => {
  const T = 270, A = T + 2 * t
  return { fig: round({ T, A, C: A + 2 * (180 - t - a) }, ["PTQ", "TA", "TC", "AC"], ["ATQ", "ACT", "CAT", "ATC"], { c: null, more: { P: along(T, -1.2), Q: along(T, 1.2) }, tan: [["PTQ", "T"]] }), given: { ATQ: t, CAT: a }, find: "ATC", call: { ATC: "x" }, like: ["altseg", "tri", "line"] }
}
const mixed = (o: number): ChaseQ => {
  const B = 270 - o / 2, D1 = 270 + o / 2
  return { fig: round({ A: 96, B, C: 262, D: D1 }, ["AB", "BC", "CD", "DA", "OB", "OD"], ["BOD", "BAD", "BCD"]), given: { BOD: o }, find: "BCD", call: { BCD: "x" }, like: ["centre", "cyc"] }
}
const TWO = (a: string) => `${a} are tangents to a circle, centre $O$. ${X}`
const CHECK: CheckQ[] = [
  { ...made("c-quad", quad(84, 71), `$A$, $B$, $C$ and $D$ are points on a circle. ${XY}`, "Find $x$ and $y$."), what: "Cyclic quadrilaterals", like: made("c-quad-2", quad(98, 77), `$A$, $B$, $C$ and $D$ are points on a circle. ${XY}`, "Find $x$ and $y$.") },
  { ...made("c-tan", tanTri(57), `$PTR$ is a tangent to the circle, centre $O$. ${X}`), what: "A tangent and a radius", like: made("c-tan-2", tanTri(49), `$PTR$ is a tangent to the circle, centre $O$. ${X}`) },
  { ...made("c-two", two(52), TWO("$PA$ and $PB$")), what: "Two tangents from a point", like: made("c-two-2", two(64), TWO("$PA$ and $PB$")) },
  { ...made("c-alt", alt(62, 71), `$PTQ$ is a tangent to the circle at $T$. ${X}`), what: "The alternate segment theorem", like: made("c-alt-2", alt(55, 68), `$PTQ$ is a tangent to the circle at $T$. ${X}`) },
  { ...made("c-mixed", mixed(134), `$A$, $B$, $C$ and $D$ are points on a circle, centre $O$. ${X}`), what: "Two rules together", like: made("c-mixed-2", mixed(116), `$A$, $B$, $C$ and $D$ are points on a circle, centre $O$. ${X}`) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions", [...practise(S24), ...practise(J24[0], J24[1]), ...practise(N21[0], N21[1]), ...practise(N25[0], N25[1]), ...practise(J25[0], J25[1]), ...practise(O25[0], O25[1])]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
