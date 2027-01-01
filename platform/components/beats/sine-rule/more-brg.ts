/**
 * Bearings with triangles: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number board,
 * line by line. The lesson's own exam questions, one step at a time on its
 * figure, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { type GeoSpec, geo, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { type Scene, PINK } from "../number/scene"
import { NORTH, backWork, deg, endBrg, north, on, three } from "../number/brg-kit"
import { type CosAngleQ, type CosQ, type SineQ, cosAngleSlips, cosAngleSteps, cosOf, cosSlips, cosSquare, cosSteps, endSide, fn, go, inv, sineSlips, sineStep, thirdAngle, trig } from "../number/trig-kit"
import { BEATS } from "./beats-brg"

export const OWN = rework(BEATS, {
  asks: {
    "b1-diff": { say: "How do you get the angle between two bearings?", options: ["Take the smaller from the bigger", "Add them"], no: "What did you do with the $192^\\circ$ and the $107^\\circ$?" },
    "b1-rule": { say: "You have two sides and the angle between. Which rule?", options: ["The cosine rule", "The sine rule"], no: "The sine rule needs a full pair. Is there one here?", yes: "Two sides and the angle between them, so it's the *cosine rule*." },
    "b2-all": { say: "We know all three sides. Which rule finds this angle?", options: ["The cosine rule", "The sine rule"], no: "The sine rule needs an angle to start with." },
    "b5-all": { say: "Which rule finds the angle this time?", options: ["The cosine rule", "The sine rule"], no: "You know three sides and no angles. Which rule works with that?" },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2023 June, Paper 22, question 9: three points on horizontal ground. */
interface Pts { ab: number; ac: number; B: number; C: number }
const ptsFig = (o: Pts, back = false): GeoSpec => {
  const A: Vec = [0, 0], C = on(A, o.C, o.ac), up = 0.45 * o.ab
  return { at: { A, B: on(A, o.B, o.ab), C, n: [0, up], ...(back ? { m: [C[0], C[1] + up] } : {}) }, names: { A: "A", B: "B", C: "C", n: NORTH }, dots: ["A", "B", "C"], segs: [north("A", "n"), ...(back ? [north("C", "m")] : []), { a: "A", b: "B", tex: String(o.ab), left: true }, { a: "A", b: "C", tex: String(o.ac), left: !!back }, { a: "C", b: "B", ...(back ? {} : { tex: "?", col: PINK }) }], angs: back ? [{ id: "mCA", tex: "?", col: PINK }] : [] }
}
const ptsText = (o: Pts) => `$A$, $B$ and $C$ are points on horizontal ground. The bearing of $B$ from $A$ is $${three(o.B)}^\\circ$. The bearing of $C$ from $A$ is $${three(o.C)}^\\circ$. $AB = ${o.ab}$ m and $AC = ${o.ac}$ m.`
/** The angle between two bearings from one place. */
const between = (b: number, c: number, name: string, ids: string[]): Step => ({
  v: c - b, unit: "^\\circ", name: `angle $${name}$`, as: `${c}−${b}`, start: `${c}−`, ask: { say: `Both bearings start at North. How do you get angle $${name}$?`, right: `Take $${three(b)}^\\circ$ from $${three(c)}^\\circ$`, wrong: [{ t: "Add the two bearings", say: `The $${three(b)}^\\circ$ is part of the $${three(c)}^\\circ$ already.` }], yes: "Yes, what is left is the angle between them.", show: S => geoLit(S, ids) },
  show: S => { const G = S.geo; if (G) G.angs = [...G.angs.filter(x => x.id !== name), { id: name, tex: deg(c - b), t0: S.time }] },
})
const BC = (id: string, say: string, o: Pts): Q => {
  const q: CosQ = { a: o.ab, b: o.ac, C: o.C - o.B, x: "BC" }, v = Math.sqrt(cosSquare(q))
  return worked(id, say, `${ptsText(o)} (a) Calculate $BC$.`, trig({ ways: [[between(o.B, o.C, "BAC", ["AB", "AC"]), ...cosSteps(q)]], tag: "BC", unit: "\\text{ m}", end: endSide(v, "$BC$", " m"), slips: [{ v: o.B + o.C, say: "The smaller bearing is part of the bigger one.", what: "the angle between two bearings" }, ...cosSlips(q)] }), ptsFig(o), { short: `The bearing of $B$ from $A$ is $${three(o.B)}^\\circ$ and of $C$ from $A$ is $${three(o.C)}^\\circ$. (a) Calculate $BC$.`, read: "Read the question first." })
}
/** Part (b) of it: the way back. */
const BACK = (id: string, say: string, o: Pts): Q => worked(id, say, `${ptsText(o)} (b) Find the bearing of $A$ from $C$.`, backWork(o.C, "A", "C"), ptsFig(o, true), { short: `The bearing of $C$ from $A$ is $${three(o.C)}^\\circ$. (b) Find the bearing of $A$ from $C$.` })

/** 2018 June, Paper 21, question 10(b): a boat, and a place due east of it. */
interface Boat { ab: number; bc: number; B: number }
const boatFig = (o: Boat): GeoSpec => {
  const A: Vec = [0, 0], B = on(A, o.B, o.ab)
  return { at: { A, B, C: [B[0] + o.bc, B[1]], n: [0, 0.42 * o.ab], s: [B[0], B[1] - 0.42 * o.ab] }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("A", "n"), { a: "A", b: "B", tex: String(o.ab), left: true }, { a: "B", b: "C", tex: String(o.bc), left: true }, { a: "A", b: "C", tex: "?", col: PINK }], angs: [{ id: "nAB", tex: deg(o.B) }] }
}
const BOAT = (id: string, say: string, o: Boat): Q => {
  const at = 90 + o.B, q: CosQ = { a: o.ab, b: o.bc, C: at, x: "AC" }, v = Math.sqrt(cosSquare(q)), down = (S: Scene) => geoSeg(S, { a: "B", b: "s", dash: true })
  const mark = (S: Scene, id2: string, tex: string) => { const G = S.geo; if (G) G.angs = [...G.angs.filter(x => x.id !== id2), { id: id2, tex, t0: S.time }] }
  const first: Step = { v: at, unit: "^\\circ", name: "angle $ABC$", as: `${o.B}+90`, start: `${o.B}+`, ask: [
    { say: `From straight down at $B$, how far round is $BA$?`, right: `$${deg(o.B)}$`, wrong: [{ t: `$${deg(180 - o.B)}$`, say: "They're alternate angles, so they're equal." }], yes: "Yes, they're alternate angles.", show: S => { down(S); mark(S, "ABs", deg(o.B)) } },
    { say: "$B$ is due west of $C$. How far is $BC$ from that line?", right: "$90^\\circ$", wrong: [{ t: "$180^\\circ$", say: "East is a quarter turn from South." }], yes: "Yes. Angle $ABC$ is the two of them together.", show: S => { down(S); mark(S, "sBC", "90^\\circ") } },
  ], show: S => { const G = S.geo; if (G) { G.segs = G.segs.filter(x => x.id !== "Bs"); G.angs = [...G.angs.filter(x => x.id !== "ABs" && x.id !== "sBC" && x.id !== "ABC"), { id: "ABC", tex: deg(at), t0: S.time }] } } }
  return worked(id, say, `A boat leaves $A$ and travels $${o.ab}$ km to $B$. (b) The bearing of $B$ from $A$ is $${three(o.B)}^\\circ$. $B$ is $${o.bc}$ km due west of $C$. Calculate $AC$.`, trig({ ways: [[first, ...cosSteps(q)]], tag: "AC", unit: "\\text{ km}", end: endSide(v, "$AC$", " km"), slips: [{ v: 180 - o.B, say: "That's the angle at $B$ on the other side of the line down. Draw a line straight down from $B$.", what: "the angle at $B$" }, ...cosSlips(q), ...cosSlips({ ...q, C: o.B }).filter(x => Math.abs(x.v - cosSquare({ ...q, C: o.B })) < 1e-9), { v: Math.sqrt(cosSquare({ ...q, C: o.B })), say: `$${deg(o.B)}$ is the angle at $A$ from North. You want angle $ABC$.`, what: "the angle at $B$" }] }), boatFig(o))
}

/** 2016 November, Paper 22, question 9(a): a bearing from three sides. */
interface Play { ab: number; bc: number; ca: number; D: number; A: number }
const playFig = (o: Play): GeoSpec => {
  const g = inv("cos", cosOf({ a: o.ca, b: o.bc, c: o.ab, x: "" })), C: Vec = [0, 0], A = go(C, o.ca, 90 + g), ad = (o.ca * fn("sin", 180 - o.D - o.A)) / fn("sin", o.D), n: Vec = [34, o.bc * 0.72]
  return { at: { A, B: [0, o.bc], C, D: go(A, ad, g - 90 - o.A), s: n, n: [n[0], o.bc * 1.18] }, names: { A: "A", B: "B", C: "C", D: "D", n: NORTH }, segs: [{ a: "A", b: "B", tex: String(o.ab), left: true }, { a: "B", b: "C", tex: String(o.bc), left: true }, { a: "C", b: "A", tex: String(o.ca), left: false }, { a: "A", b: "D" }, { a: "D", b: "C" }, north("s", "n")], angs: [{ id: "CDA", tex: deg(o.D) }, { id: "DAC", tex: deg(o.A) }] }
}
const PLAY = (id: string, say: string, o: Play): Q => {
  const q: CosAngleQ = { a: o.ca, b: o.bc, c: o.ab, x: "ACB" }, W = cosAngleSteps(q), g = W[1].v, v = 360 - g, [first, ...rest] = [W[0].ask!].flat()
  const found = (S: Scene) => { const G = S.geo; if (G) G.angs = [...G.angs.filter(x => x.id !== "BCA"), { id: "BCA", tex: deg(g.toFixed(2)), t0: S.time }] }
  return worked(id, say, `$ABCD$ is a level playing field. $AB = ${o.ab}$ m, $BC = ${o.bc}$ m and $CA = ${o.ca}$ m. $C\\hat{D}A = ${deg(o.D)}$, $D\\hat{A}C = ${deg(o.A)}$ and $C$ is due South of $B$. (a) Calculate the bearing of $A$ from $C$.`, trig({
    ways: [[
      { ...W[0], ask: [{ say: "Stand at $C$. Which line points North?", right: "$CB$", wrong: [{ t: "$CA$", say: "$C$ is due South of $B$. So which way is $B$ from $C$?" }], yes: "Yes. So you need the angle between $CB$ and $CA$.", show: S => geoLit(S, ["BC"]) }, first, ...rest] },
      { ...W[1], name: "angle $ACB$", show: found },
      { v, as: `360−${g.toFixed(2)}`, start: "360−", ask: { say: "Turn clockwise from North. How do you get to $CA$?", right: `Go round $360^\\circ$, less angle $ACB$`, wrong: [{ t: "It's angle $ACB$", say: "That's anticlockwise. A bearing goes the other way." }], yes: "Yes, a full turn less that angle.", show: S => geoLit(S, ["BC", "CA"]) } },
    ]], bearing: true, unit: "^\\circ", end: endBrg(v, "$A$ from $C$", 1),
    slips: [{ v: 180 + g, say: "$CB$ points North, so start from there. Go nearly a full turn, $360^\\circ$.", what: "from an angle to a bearing" }, { v: 180 - g, say: "$CB$ points North, so start from there. Go nearly a full turn, $360^\\circ$.", what: "from an angle to a bearing" }, ...cosAngleSlips(q)],
  }), playFig(o), { short: "$C$ is due South of $B$. (a) Calculate the bearing of $A$ from $C$.", read: "Read the question first." })
}

// ── the check ────────────────────────────────────────────────────────────

const km = "\\text{ km}"
/** Two places on two bearings from P. */
const twoQ = (id: string, pq: number, pr: number, b: number, c: number) => {
  const q: CosQ = { a: pq, b: pr, C: c - b, x: "QR" }, v = Math.sqrt(cosSquare(q)), P: Vec = [0, 0]
  return ownWork(id, `$Q$ is $${pq}$ km from $P$ on a bearing of $${three(b)}^\\circ$. $R$ is $${pr}$ km from $P$ on a bearing of $${three(c)}^\\circ$. Work out the distance $QR$.`, trig({ ways: [[between(b, c, "QPR", ["PQ", "PR"]), ...cosSteps(q)]], tag: "QR", unit: km, end: endSide(v, "$QR$", " km"), slips: [{ v: b + c, say: "The smaller bearing is part of the bigger one.", what: "the angle between two bearings" }, ...cosSlips(q)] }),
    { at: { P, Q: on(P, b, pq), R: on(P, c, pr), n: [0, 0.6 * pq] }, names: { P: "P", Q: "Q", R: "R", n: NORTH }, segs: [north("P", "n"), { a: "P", b: "Q", tex: String(pq), left: true }, { a: "Q", b: "R", tex: "?", col: PINK, left: true }, { a: "P", b: "R", tex: String(pr) }] })
}
const backQ = (id: string, b: number) => {
  const A: Vec = [0, 0], B = on(A, b, 10)
  return ownWork(id, `The bearing of $B$ from $A$ is $${three(b)}^\\circ$. Work out the bearing of $A$ from $B$.`, backWork(b, "A", "B"), { at: { A, B, n: [0, 5], m: [B[0], B[1] + 5] }, names: { A: "A", B: "B", n: NORTH }, segs: [north("A", "n"), north("B", "m"), { a: "A", b: "B" }], angs: [{ id: "nAB", tex: `${three(b)}^\\circ` }] })
}
/** A bearing from three sides: C is further round than B. */
const roundQ = (id: string, ab: number, ac: number, bc: number, b: number) => {
  const q: CosAngleQ = { a: ab, b: ac, c: bc, x: "BAC" }, W = cosAngleSteps(q), g = W[1].v, v = b + g, A: Vec = [0, 0]
  return ownWork(id, `$AB = ${ab}$ km, $AC = ${ac}$ km and $BC = ${bc}$ km. The bearing of $B$ from $A$ is $${three(b)}^\\circ$. Work out the bearing of $C$ from $A$.`, trig({
    ways: [[W[0], { ...W[1], name: "angle $BAC$" }, { v, as: `${b}+${g.toFixed(2)}`, start: `${b}+`, ask: { say: "$C$ is further round than $B$. How do you get its bearing?", right: `Add the angle to $${three(b)}^\\circ$`, wrong: [{ t: `Take the angle from $${three(b)}^\\circ$`, say: "That goes back towards North. $C$ is further round." }], yes: "Yes, first to $B$, then on to $C$." } }]],
    bearing: true, unit: "^\\circ", end: endBrg(v, "$C$ from $A$", 1), slips: [{ v: Math.abs(g - b), say: "$C$ is further round from North than $B$, so add.", what: "from an angle to a bearing" }, { v: v + 180, say: "That faces the other way. Start at $A$ and turn from North.", what: "where you stand" }, ...cosAngleSlips(q)],
  }), { at: { A, B: on(A, b, ab), C: on(A, v, ac), n: [0, 0.65 * ab] }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("A", "n"), { a: "A", b: "B", tex: String(ab), left: true }, { a: "B", b: "C", tex: String(bc), left: true }, { a: "A", b: "C", tex: String(ac) }], angs: [{ id: "nAB", tex: `${three(b)}^\\circ` }] })
}
/** Due east, and then on a bearing: how far back to the start? */
const legsQ = (id: string, ab: number, bc: number, b: number) => {
  const at = 270 - b, q: CosQ = { a: ab, b: bc, C: at, x: "AC" }, v = Math.sqrt(cosSquare(q)), A: Vec = [0, 0], B: Vec = [ab, 0]
  const draw: GeoSpec = { at: { A, B, C: on(B, b, bc), n: [ab, 0.45 * ab] }, names: { A: "A", B: "B", C: "C", n: NORTH }, segs: [north("B", "n"), { a: "A", b: "B", tex: String(ab), left: true }, { a: "B", b: "C", tex: String(bc), left: true }, { a: "A", b: "C", tex: "?", col: PINK }], angs: [{ id: "nBC", tex: `${three(b)}^\\circ` }] }
  return ownWork(id, `A ship sails $${ab}$ km due east from $A$ to $B$. Then it sails $${bc}$ km on a bearing of $${three(b)}^\\circ$ to $C$. Work out the distance $AC$.`, trig({
    ways: [[{ v: at, unit: "^\\circ", name: "angle $ABC$", as: `270−${b}`, start: "270−", ask: { say: "Stand at $B$. $A$ is due west of you. What is the bearing of $A$?", right: "$270^\\circ$", wrong: [{ t: "$090^\\circ$", say: "That's due east. $A$ is the other way." }], yes: `Yes. $C$ is on $${three(b)}^\\circ$, so take one from the other.` } }, ...cosSteps(q)]],
    tag: "AC", unit: km, end: endSide(v, "$AC$", " km"), slips: [{ v: Math.sqrt(cosSquare({ ...q, C: b })), say: `$${b}^\\circ$ is measured from North. You want angle $ABC$.`, what: "the angle at $B$" }, { v: 180 - b, say: "From $B$, $A$ is on a bearing of $270^\\circ$. Start from that.", what: "the angle at $B$" }, ...cosSlips(q)],
  }), draw)
}
/** A ship seen from two places, one due east of the other. */
const seenQ = (id: string, ab: number, a: number, b: number) => {
  const A = 90 - a, B = b - 270, T = 180 - A - B, q: SineQ = { k: ab, K: T, X: B, x: "AS" }, s = sineStep(q), P: Vec = [0, 0], up = 0.42 * ab
  const draw: GeoSpec = { at: { A: P, B: [ab, 0], S: on(P, a, s.v), n: [0, up], m: [ab, up] }, names: { A: "A", B: "B", S: "S", n: NORTH }, segs: [north("A", "n"), north("B", "m"), { a: "A", b: "B", tex: String(ab) }, { a: "A", b: "S", tex: "?", col: PINK, left: true }, { a: "S", b: "B" }] }
  const inA: Step = { v: A, unit: "^\\circ", name: "angle $SAB$", as: `90−${a}`, start: "90−", ask: { say: "$B$ is due east of $A$, on $090^\\circ$. So how do you get angle $SAB$?", right: `Take $${three(a)}^\\circ$ from $90^\\circ$`, wrong: [{ t: `It's $${three(a)}^\\circ$`, say: "That's measured from North. You want it from $AB$." }], yes: "Yes, that's the angle inside the triangle." } }
  const inB: Step = { v: B, unit: "^\\circ", name: "angle $SBA$", as: `${b}−270`, start: `${b}−`, ask: { say: "From $B$, $A$ is on $270^\\circ$. So how do you get angle $SBA$?", right: `Take $270^\\circ$ from $${b}^\\circ$`, wrong: [{ t: `Take $${b}^\\circ$ from $360^\\circ$`, say: "That's measured from North. You want it from $BA$." }], yes: "Yes, that's the angle inside the triangle." } }
  return ownWork(id, `$B$ is $${ab}$ km due east of $A$. A ship, $S$, is on a bearing of $${three(a)}^\\circ$ from $A$ and $${b}^\\circ$ from $B$. Work out the distance $AS$.`, trig({
    ways: [[inA, inB, thirdAngle(A, B, "ASB", { show: S => geo(S, { ...draw, angs: [{ id: "ASB", tex: deg(T) }] }) }), s]], tag: "AS", unit: km, end: endSide(s.v, "$AS$", " km"),
    slips: [{ v: 360 - b, say: "That's measured from North. You want the angle inside the triangle, from $BA$.", what: "the angles inside the triangle" }, { v: (ab * fn("sin", A)) / fn("sin", T), say: "That's $BS$. $AS$ is across from angle $SBA$.", what: "which side it is" }, ...sineSlips(q)],
  }), draw)
}
const CHECK: CheckQ[] = [
  { ...backQ("c-back", 118), what: "The bearing back", like: backQ("c-back-2", 247) },
  { ...twoQ("c-two", 8, 11, 48, 121), what: "The angle between two bearings", like: twoQ("c-two-2", 9, 13, 35, 97) },
  { ...roundQ("c-round", 9, 12, 10, 35), what: "A bearing from three sides", like: roundQ("c-round-2", 11, 13, 14, 28) },
  { ...legsQ("c-legs", 14, 9, 150), what: "The angle where the ship turns", like: legsQ("c-legs-2", 12, 10, 160) },
  { ...seenQ("c-seen", 20, 50, 330), what: "The angles inside the triangle", like: seenQ("c-seen-2", 16, 42, 325) },
]

const P1: Pts = { ab: 170, ac: 95, B: 72, C: 205 }, P2: Pts = { ab: 150, ac: 110, B: 64, C: 213 }
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(BC("ex-bc", "This one is yours.", P1), BC("ex-bc-2", "Now one like it.", P2)),
    ...practise(BACK("ex-back", "Now part (b) of the same question.", P1), BACK("ex-back-2", "Now one like it.", P2)),
    ...led(BOAT("ex-boat", "", { ab: 12, bc: 2, B: 56 }), BOAT("ex-boat-2", "", { ab: 10, bc: 3, B: 48 }), "We'll do this one together."),
    ...led(PLAY("ex-play", "", { ab: 65, bc: 70, ca: 110, D: 70, A: 58 }), PLAY("ex-play-2", "", { ab: 60, bc: 75, ca: 105, D: 68, A: 55 })),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
