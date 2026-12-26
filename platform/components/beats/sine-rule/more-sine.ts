/**
 * The sine rule: what the student works out for themselves where the lesson
 * used to say it, and exam questions and the check on the number board, line
 * by line. The lesson's own five exam questions, one step at a time on its
 * triangle, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { type GeoSpec, geo, geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { PINK } from "../number/scene"
import { type SineAngleQ, type SineQ, endAngle, endSide, fn, go, inv, sineAlso, sineAngleSlips, sineAngleSteps, sineSlips, sineStep, thirdAngle, trig } from "../number/trig-kit"
import { BEATS } from "./beats"

export const OWN = rework(BEATS, {
  joins: { "tap-big-side": "longest", "tap-small-side": "shortest" },
  asks: {
    faces: { say: "Where is the biggest angle every time?", options: ["Across from the longest side", "Next to the longest side"], no: "Find the biggest angle. Now look straight across from it." },
    always: { say: "What do you notice about the three fractions?", options: ["They always match", "The biggest side has the biggest one"], no: "Read what all three come to." },
    "x-zero": { say: "Can you write this as just $12$?", options: ["No, write $12.0$", "Yes, it's the same"], no: "It needs $3$ significant figures. $12$ only has two." },
    "two-angles": { say: "What did you notice about $\\sin 30^\\circ$ and $\\sin 150^\\circ$?", options: ["They're the same", "One is bigger"], no: "Both of them gave $0.5$." },
    "add-180": { say: "What do the two angles at $B$ add up to?", options: ["$180^\\circ$", "$90^\\circ$", "$360^\\circ$"], no: "Add the two blue angles together.", hide: S => { S.eqFn = null } },
    "ex4-acute": { say: "Is this the angle the question wants?", options: ["No, it wants the obtuse one", "Yes"], no: "Read the question again. It says *obtuse*." },
  },
})

const deg = (t: number) => `${t}^\\circ`

// ── exam questions ───────────────────────────────────────────────────────

/** 2012 November, Paper 22, question 9(a): four points on level ground. */
interface Ground { ad: number; dc: number; B: number; D: number }
const groundFig = ({ ad, dc, B, D }: Ground): GeoSpec => {
  const A: Vec = [0, ad * fn("sin", D)], d: Vec = [ad * fn("cos", D), 0], b: Vec = [-A[1] / fn("tan", B), 0]
  return { at: { A, B: b, D: d, C: [d[0] + dc, 0] }, segs: [{ a: "B", b: "A", tex: "?", col: PINK, left: true }, { a: "A", b: "D", tex: String(ad), left: true }, { a: "A", b: "C" }, { a: "B", b: "D" }, { a: "D", b: "C", tex: String(dc) }], angs: [{ id: "ABD", tex: deg(B) }, { id: "ADB", tex: deg(D) }] }
}
const GROUND = (id: string, say: string, o: Ground): Q => {
  const q: SineQ = { k: o.ad, K: o.B, X: o.D, x: "AB" }, s = sineStep(q)
  return worked(id, say, `$A$, $B$, $C$ and $D$ are four points on level ground. $BDC$ is a straight line. $AD = ${o.ad}$ m and $DC = ${o.dc}$ m. $A\\hat{B}D = ${deg(o.B)}$ and $A\\hat{D}B = ${deg(o.D)}$. (a) Calculate $AB$.`,
    trig({ ways: [[s]], also: sineAlso(q), tag: "AB", unit: "\\text{ m}", end: endSide(s.v, "$AB$", " m"), slips: [{ v: (o.dc * fn("sin", o.D)) / fn("sin", o.B), say: `$DC$ isn't in triangle $ABD$. Use $AD$.`, what: "which triangle it is in" }, ...sineSlips(q)] }), groundFig(o))
}

/** 2012 November, Paper 21, question 9(a): the same kind, with the angle across from the side still to find. */
interface Third { ad: number; cd: number; A: number; D: number }
const thirdFig = ({ ad, cd, A, D }: Third): GeoSpec => {
  const a: Vec = [ad * fn("cos", D), ad * fn("sin", D)], B: Vec = [a[0] + a[1] / fn("tan", 180 - A - D), 0]
  return { at: { A: a, B, C: [-cd, 0], D: [0, 0] }, segs: [{ a: "C", b: "A" }, { a: "D", b: "A", tex: String(ad), left: true }, { a: "A", b: "B", tex: "?", col: PINK, left: true }, { a: "C", b: "D", tex: String(cd) }, { a: "D", b: "B" }], angs: [{ id: "DAB", tex: deg(A) }, { id: "ADB", tex: deg(D) }] }
}
const THIRD = (id: string, say: string, o: Third): Q => {
  const B = 180 - o.A - o.D, q: SineQ = { k: o.ad, K: B, X: o.D, x: "AB" }, s = sineStep(q)
  const third = thirdAngle(o.A, o.D, "ABD", { ask: [
    { say: `You know $AD$. Which angle is across from it?`, right: "Angle $ABD$", wrong: [{ t: "Angle $ADB$", say: "$AD$ makes that angle. Look across from it." }], yes: "Yes, and you don't have that one yet.", show: S => geoLit(S, ["DA"]) },
    { say: "How do you find the third angle of a triangle?", right: "Take the other two from $180^\\circ$", wrong: [{ t: "Take the other two from $360^\\circ$", say: "That's for four angles. A triangle has three." }], yes: "Yes, they add up to $180^\\circ$." },
  ], show: S => { const G = S.geo; if (G) G.angs = [...G.angs.filter(x => x.id !== "ABD"), { id: "ABD", tex: deg(B), t0: S.time }] } })
  return worked(id, say, `$A$, $B$, $C$ and $D$ are four points on horizontal ground. $CDB$ is a straight line. $AD = ${o.ad}$ m and $CD = ${o.cd}$ m. $D\\hat{A}B = ${deg(o.A)}$ and $A\\hat{D}B = ${deg(o.D)}$. (a) Calculate $AB$.`,
    trig({ ways: [[third, s]], also: sineAlso(q), tag: "AB", unit: "\\text{ m}", end: endSide(s.v, "$AB$", " m"), slips: [{ v: (o.ad * fn("sin", o.D)) / fn("sin", o.A), say: `$${deg(o.A)}$ is across from $BD$, not from $AD$.`, what: "the full pair" }, { v: (o.ad * fn("sin", o.A)) / fn("sin", B), say: `That's $BD$. $AB$ is across from the $${deg(o.D)}$.`, what: "which side it is" }, ...sineSlips(q)] }), thirdFig(o))
}

/** 2022 June, Paper 22, question 9(c): a rope from the top of a pole. */
const ropeFig = (pq: number, P: number, Q: number): GeoSpec => {
  const T = 180 - P - Q, qt = (pq * fn("sin", P)) / fn("sin", T), q: Vec = [0, 0]
  return { at: { P: [0, pq], Q: q, T: go(q, qt, 90 + Q) }, segs: [{ a: "P", b: "Q", tex: pq.toFixed(2), left: true, w: 3 }, { a: "Q", b: "T" }, { a: "T", b: "P", tex: "?", col: PINK, left: true }], angs: [{ id: "TPQ", tex: deg(P) }, { id: "PQT", tex: deg(Q) }] }
}
const ROPE = (id: string, say: string, pq: number, P: number, Q: number): Q => {
  const T = 180 - P - Q, q: SineQ = { k: pq, K: T, X: Q, x: "PT" }, s = sineStep(q)
  return worked(id, say, `A third rope is attached from $P$ to a point $T$. $T\\hat{P}Q = ${deg(P)}$ and $P\\hat{Q}T = ${deg(Q)}$. Calculate $PT$.`,
    trig({ ways: [[thirdAngle(P, Q, "PTQ"), s]], also: sineAlso(q), tag: "PT", unit: "\\text{ m}", end: endSide(s.v, "$PT$", " m"), slips: [{ v: (pq * fn("sin", Q)) / fn("sin", P), say: `$${deg(P)}$ is across from $QT$, not from $PQ$.`, what: "the full pair" }, { v: (pq * fn("sin", P)) / fn("sin", T), say: `That's $QT$. $PT$ is across from the $${deg(Q)}$.`, what: "which side it is" }, ...sineSlips(q)] }), ropeFig(pq, P, Q))
}

/** 2014 June, Paper 22, question 5(c): an angle in the frame that holds up a sign. */
interface Frame { ac: number; cd: number; C: number }
const frame = ({ ac, cd, C }: Frame) => Math.sqrt(ac * ac + cd * cd - 2 * ac * cd * fn("cos", C))
const frameFig = (o: Frame): GeoSpec => {
  const { ac, cd, C } = o, a = 90 - (180 - C), c: Vec = [0, 0], A = go(c, ac, C), B: Vec = [A[0], A[1] - ac / fn("cos", 90 - (180 - C) > 0 ? C - 90 : a)]
  return { at: { A, B, C: c, D: [cd, 0], E: [cd - 6, -34], F: [14, -34] }, fills: [{ id: "sign", pts: ["C", "D", "E", "F"], col: "#c8c6be", op: 0.12 }], segs: [{ a: "A", b: "B" }, { a: "A", b: "C", tex: String(ac), left: true }, { a: "B", b: "C" }, { a: "C", b: "D", tex: String(cd) }, { a: "A", b: "D", tex: frame(o).toFixed(1), left: true }, { a: "D", b: "E" }, { a: "E", b: "F" }, { a: "F", b: "C" }], angs: [{ id: "BCA", right: true }, { id: "ACD", tex: deg(C) }, { id: "ADC", tex: "?", col: PINK }] }
}
const FRAME = (id: string, say: string, o: Frame): Q => {
  const ad = Number(frame(o).toFixed(1)), q: SineAngleQ = { s: o.ac, k: ad, K: o.C, x: "ADC" }, W = sineAngleSteps(q), v = W[1].v
  return worked(id, say, `The diagram shows a framework $ABCD$ supporting a shop sign. The framework is fixed to a vertical wall $AB$ with $CD$ horizontal. $AC = ${o.ac}$ cm and $CD = ${o.cd}$ cm. $B\\hat{A}C = ${deg(o.C - 90)}$, $B\\hat{C}A = 90^\\circ$ and $A\\hat{C}D = ${deg(o.C)}$. (c) Calculate $A\\hat{D}C$.`,
    trig({ ways: [W, [{ ...W[1], as: `sin⁻¹(${o.ac}×sin(${o.C})÷${ad})` }]], also: [{ v: ad / fn("sin", o.C), name: "the full pair", unit: "" }], unit: "^\\circ", end: endAngle(v, "ADC"), slips: [{ v: 180 - o.C - v, say: "That's angle $CAD$. The question wants the one at $D$.", what: "which angle it is" }, { v: inv("sin", (o.cd * fn("sin", o.C)) / ad), say: "That's angle $CAD$, across from $CD$. Angle $ADC$ is across from $AC$.", what: "which angle it is" }, ...sineAngleSlips(q)] }), frameFig(o),
    { short: `(c) Calculate $A\\hat{D}C$. From part (b), $AD = ${ad}$ cm.`, read: `Read it first. $AD = ${ad}$ cm comes from part (b).` })
}

// ── the check ────────────────────────────────────────────────────────────

/** Triangle ABC with angles A and B and the side AB = c between them, or worked out from a side across from one of them. */
const abc = (A: number, B: number, c: number): Record<string, Vec> => { const b = (c * fn("sin", B)) / fn("sin", 180 - A - B); return { A: [0, 0], B: [c, 0], C: go([0, 0], b, A) } }
const TRI = "In triangle $ABC$, "
/** BC and angle A are a pair, and AC (across from B) is wanted. */
const sideQ = (id: string, bc: number, A: number, B: number) => {
  const q: SineQ = { k: bc, K: A, X: B, x: "AC" }, s = sineStep(q), c = (bc * fn("sin", 180 - A - B)) / fn("sin", A)
  return ownWork(id, `${TRI}$BC = ${bc}$ cm, angle $BAC = ${deg(A)}$ and angle $ABC = ${deg(B)}$. Work out the length of $AC$.`, trig({ ways: [[s]], also: sineAlso(q), tag: "AC", unit: "\\text{ cm}", end: endSide(s.v, "$AC$"), slips: sineSlips(q) }),
    { at: abc(A, B, c), segs: [{ a: "A", b: "B" }, { a: "B", b: "C", tex: String(bc) }, { a: "C", b: "A", tex: "?", col: PINK }], angs: [{ id: "BAC", tex: deg(A) }, { id: "ABC", tex: deg(B) }] })
}
/** AB is given, with the angles at its two ends: the third angle comes first. */
const twoStep = (id: string, ab: number, A: number, B: number) => {
  const q: SineQ = { k: ab, K: 180 - A - B, X: A, x: "BC" }, s = sineStep(q)
  return ownWork(id, `${TRI}$AB = ${ab}$ cm, angle $BAC = ${deg(A)}$ and angle $ABC = ${deg(B)}$. Work out the length of $BC$.`, trig({ ways: [[thirdAngle(A, B, "ACB"), s]], also: sineAlso(q), tag: "BC", unit: "\\text{ cm}", end: endSide(s.v, "$BC$"), slips: [{ v: (ab * fn("sin", A)) / fn("sin", B), say: `$${deg(B)}$ is across from $AC$, not from $AB$.`, what: "the full pair" }, ...sineSlips(q)] }),
    { at: abc(A, B, ab), segs: [{ a: "A", b: "B", tex: String(ab) }, { a: "B", b: "C", tex: "?", col: PINK }, { a: "C", b: "A" }], angs: [{ id: "BAC", tex: deg(A) }, { id: "ABC", tex: deg(B) }] })
}
/** Angle ABC from AC, BC and angle A; `wide`: it is the obtuse one that is wanted. */
const angQ = (id: string, bc: number, A: number, ac: number, wide = false) => {
  const q: SineAngleQ = { s: ac, k: bc, K: A, x: "ABC" }, W = sineAngleSteps(q), a = W[1].v, B = wide ? 180 - a : a, c = (bc * fn("sin", 180 - A - B)) / fn("sin", A)
  const last: Step = { v: 180 - a, unit: "^\\circ", as: `180−${a.toFixed(2)}`, start: "180−", ask: { say: "That's acute. How do you get the obtuse one?", right: "Take it from $180^\\circ$", wrong: [{ t: "Add $90^\\circ$", say: "The two angles with the same $\\sin$ add up to $180^\\circ$." }], yes: "Yes, they add up to $180^\\circ$." } }
  return ownWork(id, `${TRI}$BC = ${bc}$ cm, $AC = ${ac}$ cm and angle $BAC = ${deg(A)}$. ${wide ? "Angle $ABC$ is obtuse. Work it out." : "Work out angle $ABC$."}`,
    trig({ ways: wide ? [[W[0], { ...W[1], name: "the acute one" }, last]] : [W, [{ ...W[1], as: `sin⁻¹(${ac}×sin(${A})÷${bc})` }]], also: [{ v: bc / fn("sin", A), name: "the full pair", unit: "" }], unit: "^\\circ", end: endAngle(B, "ABC"), slips: sineAngleSlips(q) }),
    { at: abc(A, B, c), segs: [{ a: "A", b: "B" }, { a: "B", b: "C", tex: String(bc) }, { a: "C", b: "A", tex: String(ac) }], angs: [{ id: "BAC", tex: deg(A) }, { id: "ABC", tex: "?", col: PINK }] })
}
/** A story with no figure: a fire seen from two towers. */
const fire = (id: string, ab: number, A: number, B: number) => {
  const q: SineQ = { k: ab, K: 180 - A - B, X: B, x: "AF" }, s = sineStep(q), P = abc(A, B, ab)
  const draw: GeoSpec = { at: { A: P.A, B: P.B, F: P.C }, segs: [{ a: "A", b: "B", tex: String(ab) }, { a: "B", b: "F" }, { a: "F", b: "A", tex: "?", col: PINK }], angs: [{ id: "BAF", tex: deg(A) }, { id: "ABF", tex: deg(B) }] }
  return ownWork(id, `Two towers, $A$ and $B$, are $${ab}$ m apart. A fire, $F$, can be seen from both. Angle $FAB = ${deg(A)}$ and angle $FBA = ${deg(B)}$. Work out the distance from $A$ to $F$.`, trig({ ways: [[thirdAngle(A, B, "AFB", { show: S => geo(S, draw) }), s]], also: sineAlso(q), tag: "AF", unit: "\\text{ m}", end: endSide(s.v, "$AF$", " m"), slips: [{ v: (ab * fn("sin", A)) / fn("sin", 180 - A - B), say: `That's $BF$. $AF$ is across from the $${deg(B)}$.`, what: "which side it is" }, { v: (ab * fn("sin", B)) / fn("sin", A), say: `$${deg(A)}$ is across from $BF$, not from $AB$.`, what: "the full pair" }, ...sineSlips(q)] }), { ...draw, segs: draw.segs!.map(x => ({ ...x })) })
}
const CHECK: CheckQ[] = [
  { ...sideQ("c-side", 9, 42, 65), what: "A side", like: sideQ("c-side-2", 11, 38, 71) },
  { ...twoStep("c-third", 14, 53, 48), what: "A side, with an angle to find first", like: twoStep("c-third-2", 12, 61, 47) },
  { ...angQ("c-angle", 13, 64, 9), what: "An angle", like: angQ("c-angle-2", 15, 72, 11) },
  { ...angQ("c-obtuse", 7, 34, 10, true), what: "An obtuse angle", like: angQ("c-obtuse-2", 8, 39, 11, true) },
  { ...fire("c-fire", 800, 62, 47), what: "A fire seen from two towers", like: fire("c-fire-2", 650, 58, 71) },
]

const G1: Ground = { ad: 30, dc: 64, B: 37, D: 58 }, G2: Ground = { ad: 42, dc: 70, B: 41, D: 63 }
const D1: Third = { ad: 65, cd: 84, A: 48, D: 60 }, D2: Third = { ad: 54, cd: 72, A: 43, D: 65 }
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(GROUND("ex-ground", "This one is yours.", G1), GROUND("ex-ground-2", "Now one like it.", G2)),
    ...practise(FRAME("ex-frame", "Now an angle.", { ac: 64, cd: 80, C: 125 }), FRAME("ex-frame-2", "Now one like it.", { ac: 58, cd: 75, C: 118 })),
    ...led(THIRD("ex-third", "", D1), THIRD("ex-third-2", "", D2), "We'll do this one together."),
    ...practise(ROPE("ex-rope", "One more. $PQ$ is a pole.", 16.7, 40, 97), ROPE("ex-rope-2", "Now one like it.", 14.5, 37, 104)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
