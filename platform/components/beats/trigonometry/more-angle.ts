/**
 * Trigonometry, finding an angle: what the student works out for themselves
 * where the lesson used to say it, and exam questions and the check on the
 * number board, line by line. The lesson's own five exam questions, one step
 * at a time on its triangle, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { type GeoSpec, geo, geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { type Scene, BLUE, PINK, YELLOW } from "../number/scene"
import { type AngleQ, type SideQ, angleSlips, angleStep, angleWork, endAngle, fn, inv, found, sideSlips, sideStep, trig } from "../number/trig-kit"
import { BEATS } from "./beats-angle"

export const OWN = rework(BEATS, {
  asks: {
    "undo-11": { say: "What undoes the $\\sin$?", options: ["$\\sin^{-1}$", "Dividing by $\\sin$"], no: "$\\sin$ isn't a number, so you can't divide by it.", then: "why-11" },
    "zero-11": { say: "Can you write this angle as just $27^\\circ$?", options: ["No, write $27.0^\\circ$", "Yes, it's the same"], no: "Angles need $1$ decimal place, even when it's a $0$.", yes: "Write $27.0^\\circ$, not $27^\\circ$. The $0$ counts." },
    "why-error": { say: "Can the opposite be $11$ if the hypotenuse is $5$?", options: ["No", "Yes"], no: "The hypotenuse is always the longest side.", hide: S => { S.reach = null; S.tick = null; S.timers = [] }, after: 5600 },
    "too-small": { say: "This angle is tiny. What went wrong?", options: ["They pressed $\\sin$, not $\\sin^{-1}$", "The fraction is upside down"], no: "Upside down gives an error. Read what they typed.", hide: S => { S.calcScreen = [{ q: "\\sin(5 \\div 11)", a: "0.00793" }] } },
    "same-size": { say: "Look at the two angles. Are they the same size?", options: ["Yes", "No"], no: "Look at how far each line has tilted.", yes: "Yes, they are. Let's see why." },
    alternate: { say: "So what kind of angles are they?", options: ["Alternate angles", "Corresponding angles", "Co-interior angles"], no: ["Corresponding angles are on the same side of the line.", "Co-interior angles add up to $180^\\circ$. These are equal."], yes: "They're *alternate angles*, so they're equal.", hide: S => { S.zpath = null } },
    "ex2-alt": { say: "Which angle in the triangle is the same size?", options: ["Angle $ACB$", "Angle $BAC$"], no: "Use the two horizontal lines. Which angle is alternate to it?", hide: S => { S.zpath = null; S.timers = [] } },
    "ex3-units": { say: "Can you divide these two lengths as they are?", options: ["No, the units are different", "Yes"], no: "One is in metres and the other is in kilometres." },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2012 November, Paper 22, question 1(a). */
const acb = (up: number, along: number): AngleQ => ({ f: "tan", n: up, d: along, x: "ACB", on: ["AB", "BC"] })
const ACB = (id: string, say: string, up: number, along: number) => worked(id, say, `In triangle $ABC$, $AB = ${up}$ m, $BC = ${along}$ m and $A\\hat{B}C = 90^\\circ$. (a) Find $A\\hat{C}B$.`, angleWork(acb(up, along)),
  { at: { A: [0, up], B: [0, 0], C: [along, 0] }, segs: [{ a: "A", b: "B", tex: String(up) }, { a: "B", b: "C", tex: String(along) }, { a: "C", b: "A" }], angs: [{ id: "ABC", right: true }, { id: "ACB", tex: "?", col: PINK }] })

/** 2012 November, Paper 21, question 1(b)(i). */
const ABC = (id: string, say: string, h: number, up: number) => worked(id, say, `In triangle $ABC$, $AB = ${h}$ m, $AC = ${up}$ m and $A\\hat{C}B = 90^\\circ$. (i) Find $A\\hat{B}C$.`, angleWork({ f: "sin", n: up, d: h, x: "ABC", on: ["CA", "AB"] }), (() => {
  const b = Math.sqrt(h * h - up * up)
  return { at: { A: [b, up], B: [0, 0], C: [b, 0] }, segs: [{ a: "A", b: "B", tex: String(h), left: false }, { a: "B", b: "C" }, { a: "C", b: "A", tex: String(up) }], angs: [{ id: "ACB", right: true }, { id: "ABC", tex: "?", col: PINK }] } as GeoSpec
})())

/** 2011 November, Paper 22, question 3(c)(ii): looking down at a boat. (The paper prints no figure for it: this is the sketch to make.) */
const seaFig = (up: number, along: number): GeoSpec => ({
  at: { T: [0, 38], A: [0, 0], B: [100, 0], h: [70, 38] }, names: { T: "\\text{top}", A: "A", B: "\\text{boat}" },
  segs: [{ a: "T", b: "A", tex: String(up), w: 3 }, { a: "A", b: "B", tex: String(along), col: BLUE }, { a: "T", b: "B" }, { a: "T", b: "h", dash: true }], angs: [{ id: "TAB", right: true }, { id: "hTB", tex: "?", col: PINK }],
})
const SEA = (id: string, say: string, up: number, along: number): Q => {
  const q: AngleQ = { f: "tan", n: up, d: along, x: "\\theta", from: "that angle", on: ["TA", "AB"] }, W = angleWork(q), first = W.ways[0][0]
  const same = { say: "Which angle here equals the angle of depression?", right: "The one at the boat", wrong: [{ t: "The one at the top", say: "That one is from the vertical, not the horizontal." }], yes: "Yes, they're alternate angles.", show: (S: Parameters<typeof geoLit>[0]) => geoLit(S, ["ABT"]) }
  return worked(id, say, `A lighthouse is situated at $A$. The top of the lighthouse is $${up}$ m above sea level. Calculate the angle of depression of the boat from the top of the lighthouse when the boat is $${along}$ m from $A$.`,
    { ...W, tag: "", end: `Yes, the angle of depression is $${inv("tan", up / along).toFixed(1)}^\\circ$.`, ways: [[{ ...first, ask: [same, ...[first.ask!].flat()] }]], slips: [{ v: inv("tan", along / up), say: "That's measured from the vertical. Measure from the horizontal.", what: "where the angle is measured from" }, ...W.slips!] }, seaFig(up, along))
}

/**
 * 2012 November, Paper 21, question 9(d): the steepest look up at a tree. It
 * is from the point of the line nearest to it, so that distance comes first.
 */
interface Tree { ad: number; cd: number; A: number; D: number; up: number }
const groundOf = ({ ad, cd, A, D }: Tree): Record<string, Vec> => ({ C: [-cd, 0], D: [0, 0], B: [(ad * fn("sin", A)) / fn("sin", 180 - A - D), 0], A: [ad * fn("cos", D), ad * fn("sin", D)] })
const groundFig = (o: Tree, near = false, found?: string): GeoSpec => {
  const at = groundOf(o)
  return {
    key: "ground", at: { ...at, P: [at.A[0], 0] }, names: { A: "A", B: "B", C: "C", D: "D", ...(near ? { P: "P" } : {}) },
    segs: [{ a: "C", b: "D", tex: String(o.cd) }, { a: "D", b: "B" }, { a: "C", b: "A" }, { a: "D", b: "A", tex: String(o.ad), left: true }, { a: "A", b: "B" }, ...(near ? [{ a: "A", b: "P", tex: found, col: YELLOW }] : [])],
    angs: [{ id: "ADB", tex: `${o.D}^\\circ` }, { id: "DAB", tex: `${o.A}^\\circ` }, ...(near ? [{ id: "APB", right: true }] : [])],
  }
}
/** The tree TA from the side, and P on the ground. */
const treeFig = (o: Tree, near: number): GeoSpec => ({
  key: "tree", at: { T: [0, o.up], A: [0, 0], P: [near, 0] }, names: { T: "\\text{top}", A: "A", P: "P" },
  segs: [{ a: "T", b: "A", tex: String(o.up), w: 3 }, { a: "A", b: "P", tex: near.toFixed(2), col: BLUE }, { a: "T", b: "P" }], angs: [{ id: "TAP", right: true }, { id: "APT", tex: "?", col: PINK }],
})
const TREE = (id: string, say: string, o: Tree): Q => {
  const sq: SideQ = { f: "sin", th: o.D, k: o.ad, x: "AP", over: true, on: ["AP", "DA"] }, d = o.ad * fn("sin", o.D), aq: AngleQ = { f: "tan", n: o.up, d: Number(d.toFixed(2)), x: "\\theta", from: "$P$", on: ["TA", "AP"] }
  const side = (S: Scene) => S.geo?.key === "tree"
  // (AP goes on the ground once it is found, then the tree is seen from the side)
  const close = sideStep(sq, { unit: "\\text{ m}", name: "$AP$", show: S => { if (!side(S)) geo(S, groundFig(o, true, d.toFixed(2))) } }), turn: Step = { ...angleStep(aq), v: inv("tan", o.up / d), show: S => { if (!side(S)) geo(S, treeFig(o, d)) } }, ab = d / fn("sin", 180 - o.A - o.D), nearer = "Another point on $BC$ is nearer to the tree."
  return worked(id, say, `$A$, $B$, $C$ and $D$ are four points on horizontal ground. $CDB$ is a straight line. $AD = ${o.ad}$ m and $CD = ${o.cd}$ m. $D\\hat{A}B = ${o.A}^\\circ$ and $A\\hat{D}B = ${o.D}^\\circ$. (d) A vertical tree of height $${o.up}$ m stands at $A$. $P$ is the point on the line $BC$ such that the angle of elevation from the line $BC$ to the top of the tree is greatest. Calculate this angle of elevation.`, trig({
    ways: [[
      { ...close, ask: [
        { say: "Walk along $BC$. Where do you look up the most?", right: "At the point nearest to the tree", wrong: [{ t: "At the point furthest from it", say: "From far away, a tall tree looks low. Come closer." }], yes: "Yes, the closer you are, the more you look up." },
        { say: "So how does $AP$ meet the line $BC$?", right: "At a right angle", wrong: [{ t: "At $D$", say: `$D$ is $${o.ad}$ m away. Can you get closer than that?` }], yes: "Yes, the shortest way to a line meets it at $90^\\circ$.", show: S => geo(S, groundFig(o, true)) },
        ...[close.ask!].flat(),
      ] },
      { ...turn, ask: [{ say: "From the side, the tree stands on $A$. Where is the right angle?", right: "At $A$", wrong: [{ t: "At $P$", say: "The tree is straight up from the ground at $A$." }], yes: "Yes, and the angle you want is at $P$.", show: S => geo(S, treeFig(o, d)) }, ...[turn.ask!].flat()] },
    ], [{ ...turn, as: `tan⁻¹(${o.up}÷(${o.ad}×sin(${o.D})))` }]],
    also: [{ v: fn("sin", o.D), name: `$\\sin ${o.D}^\\circ$`, unit: "" }, { v: o.up / d, name: "the $\\tan$ of the angle", unit: "" }, { v: o.ad * fn("cos", o.D), name: "$DP$", unit: "\\text{ m}" }, { v: groundOf(o).B[0], name: "$DB$", unit: "\\text{ m}" }, { v: ab, name: "$AB$", unit: "\\text{ m}" }, { v: 180 - o.A - o.D, name: "angle $ABD$" }],
    unit: "^\\circ", end: `Yes, the greatest angle of elevation is $${turn.v.toFixed(1)}^\\circ$.`,
    slips: [{ v: inv("tan", o.up / o.ad), say: `That's from $D$. ${nearer}`, what: "the nearest point" }, { v: inv("tan", o.up / ab), say: `That's from $B$. ${nearer}`, what: "the nearest point" }, ...angleSlips(aq), ...sideSlips(sq)],
  }), groundFig(o), { read: "Read the question first.", short: `A tree of height $${o.up}$ m stands at $A$. Find the greatest angle of elevation of its top from the line $BC$.` })
}

// ── the check ────────────────────────────────────────────────────────────

const ANG = "The diagram shows a right-angled triangle with lengths in centimetres. Work out the value of $\\theta$."
const theta = (id: string, f: AngleQ["f"], n: number, d: number) => {
  const long = f === "tan" ? Math.hypot(n, d) : d, up = f === "cos" ? Math.sqrt(d * d - n * n) : n, along = f === "sin" ? Math.sqrt(d * d - n * n) : f === "cos" ? n : d
  const t = (v: number) => (f === "tan" ? v !== long : f === "sin" ? v !== along : v !== up) ? String(v) : undefined
  return ownWork(id, ANG, angleWork({ f, n, d, x: "\\theta" }, { end: `Yes, $\\theta = ${inv(f, n / d).toFixed(1)}^\\circ$.` }), { at: { A: [0, up], B: [0, 0], C: [along, 0] }, names: {}, segs: [{ a: "A", b: "B", tex: t(up) }, { a: "B", b: "C", tex: t(along) }, { a: "C", b: "A", tex: t(long) }], angs: [{ id: "ABC", right: true }, { id: "BCA", tex: "\\theta", col: PINK }] })
}
const cliff = (id: string, up: number, along: number) => { const q = SEA(id, "", up, along); return { ...ownWork(id, `A boat is $${along}$ m from the foot of a vertical cliff. The cliff is $${up}$ m high. Work out the angle of depression of the boat from the top of the cliff.`, { ...(q.kind as Q["kind"] & { work: Parameters<typeof trig>[0] }).work }) } }
const isos = (id: string, s: number, b: number) => {
  const q: AngleQ = { f: "cos", n: b / 2, d: s, x: "ABC" }, v = Math.sqrt(s * s - (b * b) / 4)
  return ownWork(id, `Triangle $ABC$ is isosceles. $AB = AC = ${s}$ cm and $BC = ${b}$ cm. $M$ is the midpoint of $BC$. Work out angle $ABC$.`, trig({
    ways: [[{ v: b / 2, unit: "\\text{ cm}", name: "$BM$", as: `${b}÷2`, start: `${b}÷`, ask: { say: "$M$ is the midpoint. So how long is $BM$?", right: `Half of $${b}$`, wrong: [{ t: `$${b}$`, say: "That's all of $BC$. $BM$ is only half of it." }], yes: "Yes, and triangle $ABM$ has a right angle." }, show: found("B", "M", b / 2) }, angleStep(q)]],
    also: [{ v: b / 2 / s, name: "the $\\cos$ of the angle", unit: "" }], unit: "^\\circ", end: endAngle(inv("cos", b / 2 / s), "ABC"),
    slips: [...[b / s, s / b].filter(x => x < 1).map(x => ({ v: inv("cos", x), say: `$${b}$ is all of $BC$. The right-angled triangle only has half of it.`, what: "half of the base" })), ...angleSlips(q)],
  }), { at: { A: [0, v], B: [-b / 2, 0], C: [b / 2, 0], M: [0, 0] }, segs: [{ a: "B", b: "A", tex: String(s), left: true }, { a: "A", b: "C", tex: String(s), left: true }, { a: "B", b: "M" }, { a: "M", b: "C" }, { a: "A", b: "M", dash: true }], angs: [{ id: "ABC", tex: "?", col: PINK }, { id: "AMC", right: true }] })
}
const CHECK: CheckQ[] = [
  { ...theta("c-sin", "sin", 7, 12), what: "From the opposite and the hypotenuse", like: theta("c-sin-2", "sin", 9, 14) },
  { ...theta("c-tan", "tan", 8, 11), what: "From the opposite and the adjacent", like: theta("c-tan-2", "tan", 7, 12) },
  { ...theta("c-cos", "cos", 9, 13), what: "From the adjacent and the hypotenuse", like: theta("c-cos-2", "cos", 8, 11) },
  { ...cliff("c-cliff", 65, 240), what: "An angle of depression", like: cliff("c-cliff-2", 48, 150) },
  { ...isos("c-isos", 10, 12), what: "An angle in an isosceles triangle", like: isos("c-isos-2", 15, 18) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(ACB("ex-acb", "This one is yours.", 10, 6.5), ACB("ex-acb-2", "Now one like it.", 9, 7.5)),
    ...practise(ABC("ex-abc", "Now try this one.", 10.2, 6), ABC("ex-abc-2", "Now one like it.", 9.4, 5)),
    ...practise(SEA("ex-sea", "Now a boat and a lighthouse.", 30, 100), SEA("ex-sea-2", "Now one like it.", 45, 120)),
    ...led(TREE("ex-tree", "", { ad: 65, cd: 84, A: 48, D: 60, up: 35 }), TREE("ex-tree-2", "", { ad: 54, cd: 72, A: 43, D: 65, up: 28 }), "We'll do this one together."),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
