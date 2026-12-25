/**
 * Circle theorems III: what the student works out for themselves where the
 * lesson used to say it, words for the wrong answers, and the exam questions
 * and the check on the number board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { RAD, type Vec } from "../geometry"
import { type RuleId, polar } from "../number/chase"
import { X, made } from "../number/chase-kit"
import { round } from "../number/circ-kit"
import { type GeoSpec, geoAng, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, checkUp, practise } from "../number/open-kit"
import type { ChaseQ } from "../number/openchase"
import type { Work } from "../number/openwork"
import { addSlips, lone, ownWork, pyth, root, takeOff, takeSlips, worked } from "../number/pyth-kit"
import { CHALK, GREEN, ORANGE, PINK } from "../number/scene"
import { BEATS } from "./beats"

const D = "^\\circ"
const slip = (v: number, say: string) => ({ v, say })

export const OWN = rework(BEATS, {
  drop: ["turning", "always-equal"],
  joins: { "slide-X": "middle", shortest: "shortest-is", longest: "diameter", "slide-round": "never-changes", "turn-onto": "fits", "q-sym": "sym-why" },
  words: { "slide-round": "However far it goes, its distance never changes." },
  says: { equidistant: "They're *equidistant* from the centre. That means the same distance." },
  clean: ["equidistant"],
  asks: {
    "through-O": { say: "What does the line go through?", options: ["The centre $O$", "The end $A$"], no: "Follow it all the way across the circle.", yes: "It goes through the centre.", hide: S => { S.pulseO = false } },
    perpendicular: { say: "What angle does it make with the chord?", options: [`$90${D}$`, `$60${D}$`, `$45${D}$`], no: "Look at the corner where they meet.", yes: `It meets the chord at $90${D}$. It's *perpendicular* to the chord.`, hide: S => { S.angles = []; S.pulse = new Set() } },
    bisects: { say: "How do $AM$ and $MB$ compare?", options: ["They're equal", "$AM$ is longer"], no: "Move your eye along the chord. Where is $M$?", yes: "It *bisects* the chord. That means it cuts it in half.", hide: S => { S.ticks = []; S.note = null }, lit: S => { S.note = null } },
    radii: { say: "What do you know about $OA$ and $OB$?", options: ["They're equal", "$OA$ is longer"], no: "Both go from the centre to the circle.", yes: "They're both radii, so they're equal.", hide: S => { S.ticks = []; S.pulseSegs = new Set(); S.note = null }, lit: S => { S.note = null } },
    isosceles: { say: "So what is triangle $OAB$?", options: ["Isosceles", "Equilateral"], no: "You only know that two of its sides are equal.", yes: "Triangle $OAB$ is isosceles." },
    lands: { say: "Where did $A$ land?", options: ["On $B$", "On $O$", "On $M$"], no: "Watch the corner at $A$ as it folds.", yes: "$A$ lands on $B$, and the two halves match.", hide: S => { S.ticks = ["OA", "OB"] } },
    "so-90": { say: "The halves match. So how big is the angle at $M$?", options: [`$90${D}$`, `$60${D}$`, `$45${D}$`], no: `The two angles at $M$ are equal, and they make $180${D}$.`, yes: `So $OM$ meets the chord at $90${D}$ and cuts it in half.`, hide: S => { S.angles = []; S.pulse = new Set() } },
    found: { say: "It's on both lines. So where is the centre?", options: ["Where they cross", "Halfway along one"], no: "It has to be on both lines at once.", yes: "The centre is where they cross.", hide: S => { S.oVis.t = 0; S.letters = new Set(); S.pulseO = false; S.oRing = null } },
    distance: { say: "Which length is the chord's distance from $O$?", options: ["The shortest one", "The longest one"], no: "How far away is a road? You'd walk straight to it.", yes: `A chord's *distance* from the centre is the shortest way, at $90${D}$.`, hide: S => { S.note = null }, lit: S => { S.note = null } },
    closer: { say: "Which chords are closer to the centre?", options: ["Longer ones", "Shorter ones"], no: "Watch the chord grow. What does its distance do?", yes: "Longer chords are closer to the centre." },
    distances: { say: "The lengths are equal. What about their distances from $O$?", options: ["They're equal too", "The first is further"], no: "Read the two distances.", yes: "Their distances are equal too." },
    "equal-angles": { say: "What do you notice about the two angles at $O$?", options: ["They're equal", `They add up to $180${D}$`], no: "Read the two angles.", yes: "Equal chords make equal angles at the centre, too.", hide: S => { S.pulse = new Set() } },
    "right-tri": { say: "The chord is $8$ cm. How long is $AM$?", options: ["$4$ cm", "$8$ cm", "$3$ cm"], no: "$M$ is the middle of the chord.", yes: "Half the chord, the distance and a radius make a right-angled triangle.", hide: S => { S.segText = { AM: () => "?" }; S.fills = [] } },
    pythagoras: { say: "Which side of the triangle is the longest?", options: ["$OA$", "$OM$", "$AM$"], no: "It's the one opposite the right angle.", hide: S => { S.lineTex = null } },
    "why-not": { say: "Why couldn't you do it?", options: ["The length fixes the distance", "$8$ cm is too long"], no: "You can make $8$ cm. Look at its distance when you do.", then: "must-3" },
  },
  slips: {
    "q-OMA": [slip(45, "The line goes to the middle of the chord. It's square on."), slip(180, "That's a straight line. This is where two lines meet."), slip(60, "The line goes to the middle of the chord. It's square on.")],
    "q-AOM": [slip(34, "These two aren't equal. There's a right angle at $M$ too."), slip(146, `The angle at $M$ is $90${D}$. Take that away too.`), slip(124, "You've added them. Now take that from $180^\\circ$."), slip(236, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(66, "Nearly. Take $34$ from $90$ again."), slip(46, "Nearly. Take $34$ from $90$ again."), slip(90, "That's the angle at $M$. Find the one at $O$.")],
    "q-dist": [slip(1, "Square them first, then subtract."), slip(9, "That's $d^2$. Now take the square root."), slip(4, "That's half the chord. Find the distance from $O$."), slip(6.2, "That uses the whole chord. $AM$ is only half of it."), slip(39, "That uses the whole chord. $AM$ is only half of it."), slip(6.4, "The radius is the longest side. Subtract the squares."), slip(41, "The radius is the longest side. Subtract the squares."), slip(5, "That's the radius. The chord is nearer than that."), slip(9.4, "The radius is the longest side, and $AM$ is half the chord.")],
    "q-PQ": [slip(8, "That's $PX$, half the chord. $PQ$ is the whole chord."), slip(64, "That's $PX^2$. Take the square root, then double it."), slip(4, "Square them first, then subtract."), slip(32, "Take the square root of $64$. Don't halve it."), slip(128, "Take the square root before you double."), slip(11.7, "The radius is the longest side. Subtract the squares."), slip(23.3, "The radius is the longest side. Subtract the squares."), slip(20, "That's the diameter. $PQ$ is shorter.")],
    "q-DOE": [slip(108, `These two aren't equal. With two right angles they make $360${D}$.`), slip(252, "Take away the two right angles too."), slip(162, "There are two right angles. Take both away."), slip(288, `That's the three you know. Now take it from $360${D}$.`), slip(216, "That's for two points on the circle. $D$ and $E$ aren't on it."), slip(54, "$D$ and $E$ aren't on the circle. Use the right angles at them."), slip(62, "Nearly. Take $288$ from $360$ again."), slip(82, "Nearly. Take $288$ from $360$ again.")],
    "q-BOC": [slip(220, "That's both of them together. Share it between them."), slip(140, `That one is for $CA$. $AB$ and $BC$ are the equal chords.`), slip(20, `All the way round is $360${D}$, not $180${D}$.`), slip(40, `All the way round is $360${D}$, not $180${D}$.`), slip(70, "Take $140$ from $360$ first. Then share it."), slip(120, "Nearly. Halve $220$ again."), slip(100, "Nearly. Halve $220$ again.")],
    "q-QCO": [slip(70, "That's both base angles together. Share it between them."), slip(110, "That's the angle at $O$. The equal ones are at $B$ and $C$."), slip(125, `A triangle's angles add up to $180${D}$, not $360${D}$.`), slip(55, `Take $110${D}$ from $180${D}$ first. Then halve.`), slip(20, "Use triangle $OBC$. The angle at $O$ is $110^\\circ$."), slip(45, "Nearly. Halve $70$ again.")],
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2013 November, Paper 21, question 8(a): a chord of one circle that touches another. */
const touching = (ab: number, r: number): { spec: GeoSpec; W: Work } => {
  const h = ab / 2, d = Math.sqrt(r * r - h * h), up = 126, m = polar([0, 0], d, up), t: Vec = polar([0, 0], h, up - 90)
  const at = { O: [0, 0] as Vec, A: [m[0] - t[0], m[1] - t[1]] as Vec, B: [m[0] + t[0], m[1] + t[1]] as Vec, m, e: polar([0, 0], r, 15) }
  return {
    spec: { at, arcs: [{ c: "O", r }, { c: "O", r: d }], dots: ["O"], segs: [{ a: "A", b: "B", tex: String(ab), left: true }, { a: "O", b: "e", dash: true, tex: String(r) }] },
    W: pyth({
      ways: [[
        { v: h, name: "half of the chord", as: `${ab}÷2`, start: `${ab}÷`, ask: { say: "Join $O$ to where $AB$ touches. What does that do to $AB$?", right: "Cuts it in half", wrong: [{ t: "Nothing", say: `It meets the chord at $90${D}$. Think of the rule.` }], yes: `Yes, a line from $O$ at $90${D}$ cuts it in half.`, show: S => { geoSeg(S, { a: "O", b: "m", col: PINK }); geoAng(S, { id: "OmB", right: true }) } } },
        takeOff(r, h, { ask: { say: "Join $O$ to $A$. Which side is the longest now?", right: `The radius, $${r}$ cm`, wrong: [{ t: `Half the chord, $${h}$ cm`, say: "The longest side is opposite the right angle." }], yes: "Yes. So subtract the squares.", show: S => geoSeg(S, { a: "O", b: "A", tex: String(r), col: CHALK }) } }),
        root(r * r - h * h),
      ], [{ v: h, as: `${ab}÷2` }, { v: d, as: `√(${r}²−${h}²)` }]],
      also: lone(r, h), end: `Yes, the radius is $${d.toPrecision(3)}$ cm to $3$ significant figures.`,
      slips: [{ v: r * r + ab * ab, say: "That's the whole chord. The triangle only has half of it.", what: "half of the chord" }, { v: Math.sqrt(r * r + ab * ab), say: "That's the whole chord. The triangle only has half of it.", what: "half of the chord" }, { v: ab * ab - r * r, say: "That's the whole chord. The triangle only has half of it.", what: "half of the chord" }, { v: Math.sqrt(ab * ab - r * r), say: "That's the whole chord. The triangle only has half of it.", what: "half of the chord" }, ...takeSlips(r, h)],
    }),
  }
}
const N13 = touching(14, 10)
const CHORD = worked("ex-touching", "This one is from a past paper. We'll do it together.", `In the diagram, the circles each have centre $O$. $AB$ is a chord of the larger circle and also a tangent to the smaller circle. $AB = 14$ cm and the radius of the larger circle is $10$ cm. Find the radius of the smaller circle.`, N13.W, N13.spec, { guide: true })

/** 2014 November, Paper 11, question 9: a tangent, a radius and the line to T. */
const tangent = (r: number, x: number): { spec: GeoSpec; W: Work } => {
  const o = r + x, a = Math.acos(r / o) / RAD, at = Math.sqrt(o * o - r * r), past = (p: Vec): Vec => [o + (p[0] - o) * 1.28, p[1] * 1.28]
  const A = polar([0, 0], r, a), B = polar([0, 0], r, -a)
  return {
    spec: { at: { O: [0, 0], A, B, X: [r, 0], T: [o, 0], a: past(A), b: past(B) }, arcs: [{ c: "O", r }], dots: ["O"], segs: [{ a: "T", b: "a" }, { a: "T", b: "b" }, { a: "O", b: "X" }, { a: "X", b: "T", tex: String(x), left: true }] },
    W: pyth({
      ways: [[
        { v: o, name: "all of $OT$", as: `${r}+${x}`, start: `${r}+`, ask: { say: "How long is $OT$?", right: `$${r} + ${x}$`, wrong: [{ t: `$${r} - ${x}$`, say: `$OX$ is a radius, so it's $${r}$ cm. Then $XT$ goes on from there.` }], yes: "Yes, the radius and then $XT$.", show: S => geoSeg(S, { a: "O", b: "X", tex: String(r), left: true }) } },
        takeOff(o, r, { ask: { say: `Join $O$ to $A$. That's $90${D}$. Which side is the longest?`, right: "$OT$", wrong: [{ t: "$AT$", say: "The longest side is opposite the right angle, and that's at $A$." }], yes: "Yes. So subtract the squares.", show: S => { geoSeg(S, { a: "O", b: "A", tex: String(r), left: true, col: CHALK }); geoAng(S, { id: "OAT", right: true }) } } }),
        root(o * o - r * r),
      ], [{ v: o, as: `${r}+${x}` }, { v: at, as: `√(${o}²−${r}²)` }]],
      also: lone(o, r), tag: "AT", end: `Yes, $AT$ is $${at}$ cm.`,
      slips: [...[r * r + x * x, Math.abs(r * r - x * x)].flatMap(v => [v, Math.sqrt(v)]).map(v => ({ v, say: `$${x}$ is only $XT$. Find all of $OT$ first.`, what: "the side $OT$" })), ...takeSlips(o, r)],
    }),
  }
}
const TAN = (r: number, x: number) => `The diagram shows a circle, centre $O$, with radius $${r}$ cm. Tangents are drawn from $T$ to touch the circle at $A$ and $B$. $OXT$ is a straight line intersecting the circle at $X$ with $XT = ${x}$ cm. Calculate $AT$.`
const T1 = tangent(6, 4), T2 = tangent(5, 8)
const N14 = [worked("ex-tangent", "This one is yours.", TAN(6, 4), T1.W, T1.spec), worked("ex-tangent-2", "Now one like it.", TAN(5, 8), T2.W, T2.spec)]

// ── the check ────────────────────────────────────────────────────────────

const LIKE: RuleId[] = ["mid", "chords", "iso", "tri", "poly", "point"]
/** M is the middle of AB: the angle at O. */
const middle = (a: number): ChaseQ => {
  const A = 270 - (90 - a), B = 270 + (90 - a), M: Vec = [0, -Math.sin(a * RAD)]
  return { fig: round({ A, B }, ["AMB", "OM", "OA"], ["OMA", "OAM", "AOM"], { more: { M }, mid: [["AMB", "M"]], eq: [["AM", "MB"]] }), given: { OAM: a }, find: "AOM", call: { AOM: "x" }, like: LIKE }
}
/** Two equal chords, and a base angle on the second. */
const equal = (o: number): ChaseQ => ({
  fig: round({ A: 200, B: 200 - o, C: 20 + o / 2, D: 20 - o / 2 }, ["AB", "CD", "OA", "OB", "OC", "OD"], ["AOB", "COD", "OCD", "ODC"], { eq: [["AB", "CD"]] }), given: { AOB: o }, find: "OCD", call: { OCD: "x" }, like: LIKE,
})
/** D and E are the middles of two chords from B. */
const twoMids = (b: number): ChaseQ => {
  const B = 250, A = B - 2 * (180 - b) * 0.56, C = B + 2 * (180 - b) * 0.44, p = (t: number) => polar([0, 0], 1, t), mid = (s: Vec, t: Vec): Vec => [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2]
  return { fig: round({ A, B, C }, ["ADB", "BEC", "OD", "OE"], ["ABC", "ODB", "OEB", "DOE"], { more: { D: mid(p(A), p(B)), E: mid(p(B), p(C)) }, mid: [["ADB", "D"], ["BEC", "E"]], eq: [["AD", "DB"], ["BE", "EC"]], poly: ["ODBE"] }), given: { ABC: b }, find: "DOE", call: { DOE: "x" }, like: LIKE }
}
/** A chord, its middle and the centre, in centimetres. */
const chordFig = (r: number, d: number, tex: { AB?: string; OM?: string }): GeoSpec => {
  const h = Math.sqrt(r * r - d * d)
  return { at: { O: [0, 0], A: [-h, -d], B: [h, -d], M: [0, -d] }, arcs: [{ c: "O", r }], dots: ["O"], segs: [{ a: "A", b: "B" }, { a: "O", b: "M", tex: tex.OM, left: true, col: tex.OM === "?" ? PINK : undefined }, { a: "O", b: "A", tex: String(r) }], angs: [{ id: "OMA", right: true }] }
}
const howFar = (r: number, ab: number): Work => {
  const h = ab / 2, d = Math.sqrt(r * r - h * h)
  return pyth({ ways: [[{ v: h, name: "half of the chord", as: `${ab}÷2`, start: `${ab}÷`, ask: { say: "$M$ is the middle of $AB$. How long is $AM$?", right: `$${ab} \\div 2$`, wrong: [{ t: `$${ab}$`, say: "That's all of $AB$." }], yes: "Yes, half of the chord.", show: S => geoSeg(S, { a: "A", b: "M", tex: String(h), col: ORANGE }) } }, takeOff(r, h), root(r * r - h * h)], [{ v: h, as: `${ab}÷2` }, { v: d, as: `√(${r}²−${h}²)` }]], also: lone(r, h), tag: "OM", end: `Yes, $OM$ is $${d}$ cm.`, slips: [...[r * r + ab * ab, Math.abs(ab * ab - r * r)].flatMap(v => [v, Math.sqrt(v)]).map(v => ({ v, say: "That's the whole chord. $AM$ is only half of it.", what: "half of the chord" })), ...takeSlips(r, h)] })
}
const howLong = (r: number, d: number): Work => {
  const sq = r * r - d * d, h = Math.sqrt(sq)
  return pyth({ ways: [[takeOff(r, d), root(sq, { name: "half of the chord", show: S => geoSeg(S, { a: "A", b: "M", tex: String(h), col: GREEN }) }), { v: 2 * h, as: `${h}×2`, start: `${h}×`, ask: { say: "That's $AM$. How do you get $AB$?", right: "Double it", wrong: [{ t: "Halve it", say: "$M$ is the middle, so $AB$ is longer than $AM$." }], yes: "Yes, $AB$ is two of them." } }], [{ v: 2 * h, as: `2×√(${r}²−${d}²)` }]], also: lone(r, d), tag: "AB", end: `Yes, $AB$ is $${2 * h}$ cm.`, slips: [{ v: 2 * sq, say: "Take the square root before you double.", what: "the square root" }, ...takeSlips(r, d), ...addSlips(r, d).slice(4, 5)] })
}
const FAR = (r: number, ab: number) => `A circle has centre $O$ and radius $${r}$ cm. $M$ is the midpoint of the chord $AB$, and $AB = ${ab}$ cm. Work out the length of $OM$.`
const LONG = (r: number, d: number) => `A circle has centre $O$ and radius $${r}$ cm. $M$ is the midpoint of the chord $AB$, and $OM = ${d}$ cm. Work out the length of $AB$.`
const MID = `$A$ and $B$ are points on a circle, centre $O$. $M$ is the midpoint of $AB$. ${X}`
const EQ = `$A$, $B$, $C$ and $D$ are points on a circle, centre $O$. $AB = CD$. ${X}`
const MIDS = `$A$, $B$ and $C$ are points on a circle, centre $O$. $D$ and $E$ are the midpoints of $AB$ and $BC$. ${X}`
const far = (id: string, r: number, ab: number) => ownWork(id, FAR(r, ab), howFar(r, ab), chordFig(r, Math.sqrt(r * r - (ab * ab) / 4), { OM: "?" }))
const long = (id: string, r: number, d: number) => ownWork(id, LONG(r, d), howLong(r, d), chordFig(r, d, { OM: String(d) }))
const CHECK: CheckQ[] = [
  { ...made("c-mid", middle(28), MID), what: "The middle of a chord", like: made("c-mid-2", middle(37), MID) },
  { ...made("c-equal", equal(76), EQ), what: "Equal chords", like: made("c-equal-2", equal(64), EQ) },
  { ...far("c-far", 13, 24), what: "The distance from the centre", like: far("c-far-2", 10, 12) },
  { ...long("c-long", 17, 8), what: "The length of a chord", like: long("c-long-2", 25, 7) },
  { ...made("c-mids", twoMids(116), MIDS), what: "Two chords together", like: made("c-mids-2", twoMids(104), MIDS) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions", [...practise(CHORD), ...practise(N14[0], N14[1])]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
