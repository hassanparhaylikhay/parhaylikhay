/**
 * The cosine rule: what the student works out for themselves where the lesson
 * used to say it, and exam questions and the check on the number board, line
 * by line. The lesson's own five exam questions, one step at a time on its
 * triangle, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { PINK, YELLOW } from "../number/scene"
import { type CosAngleQ, type CosQ, type SineQ, cosAngleLine, cosAngleSlips, cosAngleSteps, cosLine, cosOf, cosSlips, cosSteps, endAngle, endSide, fn, go, inv, sineAlso, sineSlips, sineStep, trig } from "../number/trig-kit"
import { BEATS } from "./beats-cos"

const noEq = (S: { eqFn: unknown }) => { S.eqFn = null }

export const OWN = rework(BEATS, {
  asks: {
    cant: { say: "Can the sine rule help here?", options: ["No", "Yes"], no: "It needs a side and the angle across from it. You just looked for one." },
    "is-bigger": { say: "What happened to $c^2$?", options: ["It's bigger than $a^2 + b^2$", "It's still the same as $a^2 + b^2$"], no: "Read the line under the triangle." },
    "is-smaller": { say: "And what about $c^2$ now?", options: ["It's smaller", "It's bigger", "It's the same"], no: "Read the line under the triangle." },
    "gap-0": { say: "How big is the gap at $90^\\circ$?", options: ["$0$", "$25$", "$12$"], no: "At $90^\\circ$ the two small squares make the big one. So what is left over?", hide: noEq },
    negative: { say: "Past $90^\\circ$, what is $\\cos C$?", options: ["Negative", "Positive"], no: "Look at the number at the end of the line.", yes: "Past $90^\\circ$, $\\cos C$ is *negative*, so the gap is too." },
    "y-adds": { say: "You're taking away a negative number. What does that do?", options: ["It adds", "It takes away"], no: "Two minus signs together make a plus.", hide: S => { S.timers = [] } },
    obtuse: { say: "The $\\cos$ was negative. What kind of angle is it?", options: ["Obtuse", "Acute"], no: "Look at the size of the angle. Is it more than $90^\\circ$?" },
    "use-sine": { say: "Here there's a full pair. Which rule do you use?", options: ["The sine rule", "The cosine rule"], no: "A full pair is all that the sine rule needs." },
    "use-cos": { say: "Here there's no full pair. Which rule do you use?", options: ["The cosine rule", "The sine rule"], no: "The sine rule can't start without a full pair." },
  },
})

const deg = (t: number) => `${t}^\\circ`
/** The two-line way first, then the same in one line. */
const sideWays = (q: CosQ) => [cosSteps(q), [cosLine(q)]]
const angWays = (q: CosAngleQ) => [cosAngleSteps(q), [cosAngleLine(q)]]
const lone = (...ns: number[]) => ns.map(n => ({ v: n * n, name: `$${n}^2$`, unit: "" }))

// ── exam questions ───────────────────────────────────────────────────────

/** 2014 June, Paper 21, question 9: a field beside a road. */
export interface Field { ab: number; bc: number; B: number }
export const fieldFig = ({ ab, bc, B }: Field, ac?: string): GeoSpec => {
  const b: Vec = [0, 0], A = go(b, ab, 197), C = go(b, bc, 197 + B)
  return { at: { A, B: b, C, X: go(A, 62, 197), Y: go(b, 78, 17) }, segs: [{ a: "X", b: "A", dash: true }, { a: "A", b: "B", tex: String(ab), left: true }, { a: "B", b: "Y", dash: true }, { a: "B", b: "C", tex: String(bc), left: true }, { a: "C", b: "A", ...(ac ? { tex: ac, col: PINK, left: true } : {}) }], angs: [{ id: "ABC", tex: deg(B) }] }
}
export const fieldText = ({ ab, bc, B }: Field) => `The diagram shows a field on horizontal ground. The side $AB$ is next to a straight road $XY$. $AB = ${ab}$ m, $BC = ${bc}$ m and $A\\hat{B}C = ${deg(B)}$.`
const FIELD = (id: string, say: string, o: Field): Q => {
  const q: CosQ = { a: o.ab, b: o.bc, C: o.B, x: "AC" }
  return worked(id, say, `${fieldText(o)} (a) Calculate $AC$.`, trig({ ways: sideWays(q), also: lone(o.ab, o.bc), tag: "AC", unit: "\\text{ m}", end: endSide(cosLine(q).v, "$AC$", " m"), slips: cosSlips(q) }), fieldFig(o, "?"))
}

/** 2025 November, Paper 22, question 22(b): an angle to be shown. */
interface Path { dc: number; bd: number; bc: number }
const pathFig = ({ dc, bd, bc }: Path): GeoSpec => {
  const D: Vec = [0, bd * fn("sin", 42)], A: Vec = [0, 0], B: Vec = [bd * fn("cos", 42), 0], C = go(D, dc, -42 + inv("cos", cosOf({ a: dc, b: bd, c: bc, x: "" })))
  return { at: { A, B, C, D }, segs: [{ a: "A", b: "D" }, { a: "A", b: "B" }, { a: "D", b: "B", tex: String(bd) }, { a: "B", b: "C", tex: String(bc) }, { a: "D", b: "C", tex: String(dc), left: true }], angs: [{ id: "DAB", right: true }, { id: "ABD", tex: deg(42) }, { id: "BDC", tex: "?", col: PINK }] }
}
const PATH = (id: string, say: string, o: Path): Q => {
  const q: CosAngleQ = { a: o.dc, b: o.bd, c: o.bc, x: "BDC" }, v = inv("cos", cosOf(q)), given = v.toFixed(1)
  return worked(id, say, `$ABCD$ is a field. A straight path crosses the field from $B$ to $D$. (b) Show that angle $BDC = ${given}^\\circ$, correct to $1$ decimal place.`,
    trig({ ways: angWays(q), also: lone(o.dc, o.bd, o.bc), proof: 2, unit: "^\\circ", end: `Yes, $${v.toFixed(2)}^\\circ$ is $${given}^\\circ$ to $1$ decimal place.`, slips: cosAngleSlips(q) }), pathFig(o))
}

/** 2022 November, Paper 22, question 7(a): an angle of a four-sided hall, with the line across it still to find. */
interface Hall { ab: number; ad: number; bc: number; cd: number }
const hallFig = ({ ab, ad, bc, cd }: Hall): GeoSpec => {
  const B: Vec = [0, ab], D: Vec = [ad, 0], d = Math.hypot(ab, ad), a = (bc * bc - cd * cd + d * d) / (2 * d), h = Math.sqrt(bc * bc - a * a), u: Vec = [(D[0] - B[0]) / d, (D[1] - B[1]) / d]
  return { at: { A: [0, 0], B, C: [B[0] + a * u[0] - h * u[1], B[1] + a * u[1] + h * u[0]], D }, segs: [{ a: "A", b: "B", tex: String(ab), left: true }, { a: "B", b: "C", tex: String(bc), left: true }, { a: "C", b: "D", tex: String(cd), left: true }, { a: "D", b: "A", tex: String(ad), left: true }], angs: [{ id: "BAD", right: true }, { id: "BCD", tex: "?", col: PINK }] }
}
const HALL = (id: string, say: string, o: Hall): Q => {
  const sq = o.ab * o.ab + o.ad * o.ad, bd = Math.sqrt(sq), q: CosAngleQ = { a: o.bc, b: o.cd, c: bd, x: "BCD" }, r = cosOf(q), v = inv("cos", r), W = cosAngleSteps(q)
  const cross = (S: Parameters<typeof geoSeg>[0]) => geoSeg(S, { a: "B", b: "D", col: YELLOW, dash: true })
  const across: Step = { v: sq, unit: "", name: "$BD^2$", as: `${o.ab}²+${o.ad}²`, start: `${o.ab}²+`, show: cross, ask: [
    { say: "Which line makes a triangle with angle $BCD$ in it?", right: "$BD$", wrong: [{ t: "$AC$", say: "That cuts angle $BCD$ in two. Keep it whole." }], yes: "Yes. Now you need its length.", show: cross },
    { say: "Triangle $ABD$ has a right angle. How do you find $BD$?", right: "Pythagoras", wrong: [{ t: "The sine rule", say: "There's a right angle at $A$, and you know both sides next to it." }], yes: "Yes, square the two short sides and add them.", show: S => geoLit(S, ["AB", "DA"]) },
  ] }
  const cosStep: Step = { ...W[0], as: `(${o.bc}²+${o.cd}²−${sq})÷(2×${o.bc}×${o.cd})`, start: `(${o.bc}²+${o.cd}²−`, ask: [
    { say: "You know all the sides of $BCD$. Which rule now?", right: "The cosine rule", wrong: [{ t: "The sine rule", say: "That needs an angle to start with. You have none here." }], yes: "Yes, turned round to find the $\\cos$." },
    { say: "Which side is across from angle $BCD$?", right: "$BD$", wrong: [{ t: "$BC$", say: "That one touches the angle. Look across from it." }], yes: `Yes. You take away $BD^2$, and that's the $${sq}$.` },
  ] }
  const near = (n: number) => cosOf({ ...q, c: Number(bd.toFixed(n)) })
  return worked(id, say, `$ABCD$ is the floor plan of an exhibition hall with dimensions shown in metres. Points $A$, $B$, $C$ and $D$ all lie on the same horizontal plane. (a) Calculate angle $BCD$.`,
    trig({ ways: [[across, cosStep, W[1]], [{ v, as: `cos⁻¹((${o.bc}²+${o.cd}²−${sq})÷(2×${o.bc}×${o.cd}))` }]], also: [{ v: bd, name: "$BD$", unit: "\\text{ m}" }, ...[0, 1].map(n => ({ v: near(n), name: "the $\\cos$ of the angle", unit: "" })), ...lone(o.ab, o.ad, o.bc, o.cd)], unit: "^\\circ", end: endAngle(v, "BCD"),
      slips: [{ v: Math.abs(o.ad * o.ad - o.ab * o.ab), say: "$BD$ is across from the right angle, so add the squares.", what: "adding or subtracting" }, ...cosAngleSlips(q)] }), hallFig(o))
}

// ── the check ────────────────────────────────────────────────────────────

const TRI = "In triangle $ABC$, "
/** Triangle ABC from two sides at A and the angle between them. */
const at = (b: number, c: number, A: number): Record<string, Vec> => ({ A: [0, 0], B: [c, 0], C: go([0, 0], b, A) })
const sideC = (id: string, b: number, c: number, A: number) => {
  const q: CosQ = { a: c, b, C: A, x: "BC" }
  return ownWork(id, `${TRI}$AB = ${c}$ cm, $AC = ${b}$ cm and angle $BAC = ${deg(A)}$. Work out the length of $BC$.`, trig({ ways: sideWays(q), also: lone(b, c), tag: "BC", unit: "\\text{ cm}", end: endSide(cosLine(q).v, "$BC$"), slips: cosSlips(q) }),
    { at: at(b, c, A), segs: [{ a: "A", b: "B", tex: String(c) }, { a: "B", b: "C", tex: "?", col: PINK }, { a: "C", b: "A", tex: String(b) }], angs: [{ id: "BAC", tex: deg(A) }] })
}
const angC = (id: string, a: number, b: number, c: number) => {
  const q: CosAngleQ = { a: c, b, c: a, x: "BAC" }, v = inv("cos", cosOf(q))
  return ownWork(id, `${TRI}$AB = ${c}$ cm, $AC = ${b}$ cm and $BC = ${a}$ cm. Work out angle $BAC$.`, trig({ ways: angWays(q), also: lone(a, b, c), unit: "^\\circ", end: endAngle(v, "BAC"), slips: cosAngleSlips(q) }),
    { at: at(b, c, v), segs: [{ a: "A", b: "B", tex: String(c) }, { a: "B", b: "C", tex: String(a) }, { a: "C", b: "A", tex: String(b) }], angs: [{ id: "BAC", tex: "?", col: PINK }] })
}
/** A full pair, so it is the sine rule: the student has to see it. */
const which = (id: string, bc: number, A: number, B: number) => {
  const q: SineQ = { k: bc, K: A, X: B, x: "AC" }, s = sineStep(q), ac = s.v, c = (bc * fn("sin", 180 - A - B)) / fn("sin", A)
  return ownWork(id, `${TRI}$BC = ${bc}$ cm, angle $BAC = ${deg(A)}$ and angle $ABC = ${deg(B)}$. Work out the length of $AC$.`, trig({ ways: [[s]], also: sineAlso(q), tag: "AC", unit: "\\text{ cm}", end: endSide(ac, "$AC$"), slips: sineSlips(q) }),
    { at: at(ac, c, A), segs: [{ a: "A", b: "B" }, { a: "B", b: "C", tex: String(bc) }, { a: "C", b: "A", tex: "?", col: PINK }], angs: [{ id: "BAC", tex: deg(A) }, { id: "ABC", tex: deg(B) }] })
}
const CHECK: CheckQ[] = [
  { ...sideC("c-side", 9, 12, 48), what: "A side", like: sideC("c-side-2", 8, 13, 56) },
  { ...angC("c-angle", 9, 8, 11), what: "An angle", like: angC("c-angle-2", 10, 9, 13) },
  { ...sideC("c-wide", 7, 10, 118), what: "A side across from an obtuse angle", like: sideC("c-wide-2", 6, 11, 126) },
  { ...which("c-which", 14, 67, 51), what: "Which rule to use", like: which("c-which-2", 12, 58, 73) },
  { ...angC("c-obtuse", 15, 8, 10), what: "An obtuse angle", like: angC("c-obtuse-2", 14, 7, 9) },
]

const F1: Field = { ab: 130, bc: 164, B: 115 }, F2: Field = { ab: 120, bc: 150, B: 108 }
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(FIELD("ex-field", "This one is yours.", F1), FIELD("ex-field-2", "Now one like it.", F2)),
    ...practise(PATH("ex-path", "Now an angle.", { dc: 620, bd: 495, bc: 580 }), PATH("ex-path-2", "Now one like it.", { dc: 590, bd: 520, bc: 610 })),
    ...led(HALL("ex-plan", "", { ab: 95, ad: 160, bc: 107, cd: 165 }), HALL("ex-plan-2", "", { ab: 80, ad: 140, bc: 100, cd: 150 }), "We'll do this one together."),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
