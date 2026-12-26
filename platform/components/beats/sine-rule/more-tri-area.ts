/**
 * The area of a triangle: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number board,
 * line by line. The lesson's own five exam questions, one step at a time on
 * its triangle, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { prism } from "../number/solid-figs"
import { PINK, YELLOW } from "../number/scene"
import { type HalfQ, endSide, fn, go, halfSlips, halfStep, thirdAngle, trig } from "../number/trig-kit"
import { three } from "../number/mens-kit"
import { BEATS } from "./beats-area"
import { type Field, fieldFig, fieldText } from "./more-cos"

export const OWN = rework(BEATS, {
  asks: {
    between: { say: "Where is angle $C$?", options: ["Between $a$ and $b$", "Across from $a$"], no: "Look at the two lines that make angle $C$." },
    "at-90": { say: "Which angle gave the biggest area?", options: ["$90^\\circ$", "$45^\\circ$", "$180^\\circ$"], no: "Look at angle $C$ now. The area is at its biggest." },
    still: { say: "Does the rule still work with the height outside?", options: ["Yes", "No"], no: "Read the line under the triangle. It still gives the area." },
    same: { say: "What do you notice about the two areas?", options: ["They're the same", "This one is bigger"], no: "The first one was $12$. What is this one?" },
    "q1-units": { say: "Which units does an area have?", options: ["$\\text{cm}^2$", "$\\text{cm}$", "$\\text{cm}^3$"], no: "It's how many squares fit inside. So which units?", yes: "Area is in *square* units." },
    "right-angle": { say: "What angle does the shortest line make with $BC$?", options: ["$90^\\circ$", "$45^\\circ$"], no: "Look at the corner where they meet." },
  },
})

const deg = (t: number) => `${t}^\\circ`
const SQ = (u: string) => `\\text{ ${u}}^{2}`
const endArea = (v: number, name: string, u: string) => `Yes, ${name} is $${v >= 1000 ? Number(v.toPrecision(3)) : three(v)}$ ${u}$^2$ to $3$ significant figures.`
const sinOf = (C: number) => ({ v: fn("sin", C), name: `$\\sin ${deg(C)}$`, unit: "" })

// ── exam questions ───────────────────────────────────────────────────────

/** 2014 June, Paper 21, question 9(b): the area of the field from the cosine rule lesson. */
const FIELD = (id: string, say: string, o: Field): Q => {
  const q: HalfQ = { a: o.ab, b: o.bc, C: o.B }, s = halfStep(q)
  return worked(id, say, `${fieldText(o)} (b) Work out the area of the field.`, trig({ ways: [[s]], also: [sinOf(o.B)], tag: "\\text{Area}", unit: SQ("m"), end: endArea(s.v, "the area", "m"), slips: halfSlips(q) }), fieldFig(o))
}
/** Part (e) of it: how near the corner C is to the road. */
const NEAR = (id: string, say: string, o: Field): Q => {
  const out = 180 - o.B, v = o.bc * fn("sin", out), area = 0.5 * o.ab * o.bc * fn("sin", o.B), a2 = Number(area.toFixed(1))
  const foot = go([0, 0], o.bc * fn("cos", out), 17)
  const drop = (S: Parameters<typeof geoSeg>[0]) => { if (S.geo) { S.geo.at = { ...S.geo.at, f: foot }; S.geo.angs = [...S.geo.angs.filter(x => x.id !== "CfB"), { id: "CfB", right: true, t0: S.time + 0.9 }] } geoSeg(S, { a: "C", b: "f", col: PINK, tex: "?" }) }
  return worked(id, say, `${fieldText(o)} (e) Calculate the shortest distance from $C$ to the road $XY$.`, trig({
    ways: [
      [{ v: out, unit: "^\\circ", name: "the angle at $B$ on the other side", as: `180−${o.B}`, start: "180−", ask: [{ say: "How does the shortest line from $C$ meet the road?", right: "At a right angle", wrong: [{ t: "At $B$", say: "$BC$ slants. A line straight to the road is shorter." }], yes: "Yes. It makes a right-angled triangle with $BC$.", show: drop }, { say: "The road is straight. So what is the angle at $B$ in that triangle?", right: `$180^\\circ - ${deg(o.B)}$`, wrong: [{ t: deg(o.B).replace(/^/, "$") + "$", say: "That one is inside the field. This triangle is outside it." }], yes: "Yes, they're on a straight line." }], show: drop },
        { v, as: `${o.bc}×sin(${out})`, start: `${o.bc}×`, ask: { say: `It's opposite $B$, and $${o.bc}$ is the hypotenuse. Which rule?`, right: "$\\sin$", wrong: [{ t: "$\\cos$", say: "$\\cos$ uses the adjacent." }, { t: "$\\tan$", say: "$\\tan$ doesn't use the hypotenuse." }], yes: `Yes, so multiply $${o.bc}$ by the $\\sin$.`, show: drop } }],
      [{ v: area, unit: SQ("m"), name: "the area", as: `0.5×${o.ab}×${o.bc}×sin(${o.B})`, show: drop }, { v, as: `${a2}×2÷${o.ab}` }],
      [{ v, as: `${o.bc}×sin(${o.B})` }],
    ],
    also: [sinOf(out), { v: area * 2, unit: "", name: "twice the area" }], tag: "", unit: "\\text{ m}", end: `Yes, the shortest distance is $${three(v)}$ m to $3$ significant figures.`,
    slips: [{ v: o.bc * fn("cos", out), say: "That's along the road. The line you want is opposite the angle, so it's $\\sin$.", what: "which rule to use" }, { v: o.bc * fn("tan", out), say: "$\\tan$ doesn't use the hypotenuse. Which rule does?", what: "which rule to use" }, { v: o.bc / fn("sin", out), say: `$${o.bc}$ is the hypotenuse, so the answer has to be shorter than that.`, what: "multiplying or dividing" }, { v: area / o.ab, say: `The area is half of $${o.ab}$ times the height. Double it first.`, what: "the half" }],
  }), fieldFig(o))
}

/** 2020 November, Paper 22, question 9(a)(ii): the angle between the two sides comes first. */
interface Two { ac: number; bc: number; A: number }
const TWO = (id: string, say: string, o: Two): Q => {
  const B = Number(((Math.asin((o.ac * fn("sin", o.A)) / o.bc) * 180) / Math.PI).toFixed(1)), C = Number((180 - o.A - B).toFixed(1)), q: HalfQ = { a: o.ac, b: o.bc, C }, s = halfStep(q)
  const c = (o.bc * fn("sin", C)) / fn("sin", o.A), a: Vec = [0, 0], rot = -68
  const fig: GeoSpec = { at: { A: a, C: go(a, o.ac, rot), B: go(a, c, rot - o.A) }, segs: [{ a: "A", b: "B" }, { a: "B", b: "C", tex: String(o.bc) }, { a: "C", b: "A", tex: String(o.ac) }], angs: [{ id: "BAC", tex: deg(o.A) }, { id: "ABC", tex: deg(B) }] }
  return worked(id, say, `In triangle $ABC$, $AC = ${o.ac}$ cm, $BC = ${o.bc}$ cm and $B\\hat{A}C = ${deg(o.A)}$. From part (i), $A\\hat{B}C = ${deg(B)}$. (ii) Calculate the area of triangle $ABC$.`, trig({
    ways: [[thirdAngle(o.A, B, "ACB", { ask: [
      { say: `Which angle is between $AC$ and $BC$?`, right: "Angle $ACB$", wrong: [{ t: "Angle $ABC$", say: "$AC$ doesn't touch $B$. Where do the two sides meet?" }], yes: "Yes, and you don't have that one yet.", show: S => geoLit(S, ["CA", "BC"]) },
      { say: "How do you find it?", right: "Take the other two angles from $180^\\circ$", wrong: [{ t: "Add the other two angles", say: "All three make $180^\\circ$. You want what is left." }], yes: "Yes, the three add up to $180^\\circ$." },
    ], show: S => { const G = S.geo; if (G) G.angs = [...G.angs.filter(x => x.id !== "ACB"), { id: "ACB", tex: deg(C), t0: S.time }] } }), s]],
    also: [sinOf(C)], tag: "\\text{Area}", unit: SQ("cm"), end: endArea(s.v, "the area", "cm"),
    slips: [...[[o.A, "A"], [B, "B"]].map(([t, n]) => ({ v: 0.5 * o.ac * o.bc * fn("sin", t as number), say: `The angle at $${n}$ isn't between $${o.ac}$ and $${o.bc}$. Use the one that is.`, what: "the angle between the sides" })), ...halfSlips(q)],
  }), fig)
}

/** 2012 November, Paper 21, question 9(b): the angle between them is on a straight line with the one that is given. */
interface Four { ad: number; cd: number; A: number; D: number }
const FOUR = (id: string, say: string, o: Four): Q => {
  const D = 180 - o.D, q: HalfQ = { a: o.cd, b: o.ad, C: D }, s = halfStep(q), a: Vec = go([0, 0], o.ad, o.D)
  const fig: GeoSpec = { at: { A: a, B: [a[0] + a[1] / fn("tan", 180 - o.A - o.D), 0], C: [-o.cd, 0], D: [0, 0] }, fills: [{ id: "tri", pts: ["A", "C", "D"], col: YELLOW, op: 0.07 }], segs: [{ a: "C", b: "A" }, { a: "D", b: "A", tex: String(o.ad), left: true }, { a: "A", b: "B" }, { a: "C", b: "D", tex: String(o.cd) }, { a: "D", b: "B" }], angs: [{ id: "DAB", tex: deg(o.A) }, { id: "ADB", tex: deg(o.D) }] }
  const turn: Step = { v: D, unit: "^\\circ", name: "angle $ADC$", as: `180−${o.D}`, start: "180−", ask: { say: "The two sides meet at $D$. How do you get angle $ADC$?", right: `Take $${deg(o.D)}$ from $180^\\circ$`, wrong: [{ t: `It's $${deg(o.D)}$ too`, say: `The $${deg(o.D)}$ is in the other triangle.` }], yes: "Yes, $CDB$ is a straight line.", show: S => geoLit(S, ["DA", "CD"]) } }
  return worked(id, say, `$A$, $B$, $C$ and $D$ are four points on horizontal ground. $CDB$ is a straight line. $AD = ${o.ad}$ m and $CD = ${o.cd}$ m. $D\\hat{A}B = ${deg(o.A)}$ and $A\\hat{D}B = ${deg(o.D)}$. (b) Calculate the area of triangle $ACD$.`,
    trig({ ways: [[turn, s]], also: [sinOf(D)], tag: "\\text{Area}", unit: SQ("m"), end: endArea(s.v, "the area", "m"), slips: [{ v: 0.5 * o.ad * o.cd * fn("sin", o.A), say: `$${deg(o.A)}$ is in the other triangle. You want the angle between $${o.cd}$ and $${o.ad}$.`, what: "the angle between the sides" }, ...halfSlips(q)] }), fig)
}

/** 2019 June, Paper 22, question 9(b): a prism on a triangle. */
interface Prism { ac: number; bc: number; C: number; vol: number }
const PRISM = (id: string, say: string, o: Prism): Q => {
  const q: HalfQ = { a: o.ac, b: o.bc, C: o.C }, s = halfStep(q), p = o.vol / s.v, b = go([o.ac, 0], o.bc, 180 - o.C)
  const fig = prism([[0, 0], [o.ac, 0], b], 18, { names: "ACB", front: { 0: String(o.ac), 1: String(o.bc) }, segs: [] }), at = (id: string, x: object) => fig.segs!.map(q => (q.id === id ? { ...q, ...x } : q))
  fig.segs = at("d1", { tex: "p", col: PINK })
  fig.angs = [{ id: "abc", tex: deg(o.C) }]
  const end: Step = { v: p, as: `${o.vol}÷${Number(s.v.toFixed(2))}`, start: `${o.vol}÷`, ask: { say: "The volume is that area times the length. What now?", right: "Divide the volume by the area", wrong: [{ t: "Multiply the volume by the area", say: "The area is multiplying $p$ already. Do the opposite." }], yes: "Yes, that leaves $p$." } }
  return worked(id, say, `The diagram shows a triangular prism. $AC = ${o.ac}$ cm, $BC = ${o.bc}$ cm and angle $ACB = ${deg(o.C)}$. (b) The length of the prism is $p$ cm and the volume of the prism is $${o.vol}$ cm$^3$. Calculate $p$.`, trig({
    ways: [[{ ...s, unit: SQ("cm"), name: "the area of triangle $ABC$", ask: [{ say: "What do you need before the length of the prism?", right: "The area of the triangle", wrong: [{ t: "The length of $AB$", say: "It is the area of the end times the length, not $AB$." }], yes: "Yes, the volume is that area times $p$.", show: S => geoLit(S, ["f0", "f1", "f2"]) }, ...[s.ask!].flat()] }, end], [{ v: p, as: `${o.vol}÷(0.5×${o.ac}×${o.bc}×sin(${o.C}))` }]],
    also: [sinOf(o.C)], tag: "p", unit: "", bare: true, end: `Yes, $p = ${three(p)}$ to $3$ significant figures.`,
    slips: [{ v: s.v / o.vol, say: "That's upside down. Divide the volume by the area.", what: "multiplying or dividing" }, { v: o.vol * s.v, say: "The area is multiplying $p$ already, so divide by it.", what: "multiplying or dividing" }, { v: p / 2, say: "A triangle is only half of $ab\\sin C$.", what: "the half" }, ...halfSlips(q)],
  }), fig)
}

// ── the check ────────────────────────────────────────────────────────────

const TRI = "In triangle $ABC$, "
const at = (b: number, c: number, A: number): Record<string, Vec> => ({ A: [0, 0], B: [c, 0], C: go([0, 0], b, A) })
const areaQ = (id: string, b: number, c: number, A: number) => {
  const q: HalfQ = { a: c, b, C: A }, s = halfStep(q)
  return ownWork(id, `${TRI}$AB = ${c}$ cm, $AC = ${b}$ cm and angle $BAC = ${deg(A)}$. Work out the area of the triangle.`, trig({ ways: [[s]], also: [sinOf(A)], tag: "\\text{Area}", unit: SQ("cm"), end: endArea(s.v, "the area", "cm"), slips: halfSlips(q) }),
    { at: at(b, c, A), segs: [{ a: "A", b: "B", tex: String(c) }, { a: "B", b: "C" }, { a: "C", b: "A", tex: String(b) }], angs: [{ id: "BAC", tex: deg(A) }] })
}
/** The angles at B and C are given, and the two sides meet at A. */
const thirdQ = (id: string, b: number, B: number, C: number) => {
  const A = 180 - B - C, c = Number(((b * fn("sin", C)) / fn("sin", B)).toFixed(1)), q: HalfQ = { a: c, b, C: A }, s = halfStep(q)
  return ownWork(id, `${TRI}$AB = ${c}$ cm, $AC = ${b}$ cm, angle $ABC = ${deg(B)}$ and angle $ACB = ${deg(C)}$. Work out the area of the triangle.`, trig({ ways: [[thirdAngle(B, C, "BAC"), s]], also: [sinOf(A)], tag: "\\text{Area}", unit: SQ("cm"), end: endArea(s.v, "the area", "cm"), slips: [...[[B, "B"], [C, "C"]].map(([t, n]) => ({ v: 0.5 * b * c * fn("sin", t as number), say: `The angle at $${n}$ isn't between $${c}$ and $${b}$. Use the one that is.`, what: "the angle between the sides" })), ...halfSlips(q)] }),
    { at: at(b, c, A), segs: [{ a: "A", b: "B", tex: String(c) }, { a: "B", b: "C" }, { a: "C", b: "A", tex: String(b) }], angs: [{ id: "ABC", tex: deg(B) }, { id: "ACB", tex: deg(C) }] })
}
const backQ = (id: string, area: number, c: number, A: number) => {
  const low = 0.5 * c * fn("sin", A), b = area / low
  return ownWork(id, `The area of triangle $ABC$ is $${area}$ cm$^2$. $AB = ${c}$ cm and angle $BAC = ${deg(A)}$. Work out the length of $AC$.`, trig({
    ways: [[{ v: low, unit: "", name: "what multiplies $AC$", as: `0.5×${c}×sin(${A})`, start: "0.5×", ask: { say: `$\\tfrac{1}{2} \\times ${c} \\times AC \\times \\sin ${deg(A)} = ${area}$. What is multiplying $AC$?`, right: `$\\tfrac{1}{2} \\times ${c} \\times \\sin ${deg(A)}$`, wrong: [{ t: `Only $${c}$`, say: "The half and the $\\sin$ multiply it too." }], yes: "Yes, all of that." } }, { v: b, as: `${area}÷${Number(low.toFixed(3))}`, start: `${area}÷`, ask: { say: "That multiplies $AC$. How do you get $AC$ on its own?", right: "Divide the area by it", wrong: [{ t: "Multiply the area by it", say: "It's multiplying already. Do the opposite." }], yes: "Yes, that undoes it." } }], [{ v: b, as: `${area}÷(0.5×${c}×sin(${A}))` }]],
    also: [sinOf(A), { v: area * 2, unit: "", name: "twice the area" }, { v: c * fn("sin", A), unit: "" }], tag: "AC", unit: "\\text{ cm}", end: endSide(b, "$AC$"),
    slips: [{ v: b / 2, say: "Don't leave out the half. The area is $\\tfrac{1}{2}ab\\sin C$.", what: "the half" }, { v: b / 4, say: "Double the area. Don't halve it.", what: "the half" }, { v: area * low, say: "It's multiplying $AC$ already, so divide by it.", what: "multiplying or dividing" }, { v: low / area, say: "That's upside down. Divide the area by it.", what: "multiplying or dividing" }],
  }), { at: at(b, c, A), segs: [{ a: "A", b: "B", tex: String(c) }, { a: "B", b: "C" }, { a: "C", b: "A", tex: "?", col: PINK }], angs: [{ id: "BAC", tex: deg(A) }] })
}
const farQ = (id: string, c: number, a: number, B: number) => {
  const v = c * fn("sin", B), area = 0.5 * a * v, foot = c * fn("cos", B), show = (S: Parameters<typeof geoSeg>[0]) => geoSeg(S, { a: "A", b: "f", col: PINK, dash: true })
  return ownWork(id, `${TRI}$AB = ${c}$ cm, $BC = ${a}$ cm and angle $ABC = ${deg(B)}$. Work out the shortest distance from $A$ to $BC$.`, trig({
    ways: [[{ v, as: `${c}×sin(${B})`, start: `${c}×`, ask: [{ say: "How does the shortest line from $A$ meet $BC$?", right: "At a right angle", wrong: [{ t: "At its midpoint", say: "Slide along $BC$. The line is shortest when it's square to it." }], yes: `Yes, so it makes a right-angled triangle with $AB$.`, show }, { say: `It's opposite the $${deg(B)}$, and $${c}$ is the hypotenuse. Which rule?`, right: "$\\sin$", wrong: [{ t: "$\\cos$", say: "$\\cos$ uses the adjacent." }], yes: `Yes, so multiply $${c}$ by the $\\sin$.` }] }], [{ v: area, unit: SQ("cm"), name: "the area", as: `0.5×${c}×${a}×sin(${B})` }, { v, as: `${Number(area.toFixed(2))}×2÷${a}` }]],
    also: [sinOf(B), { v: area * 2, unit: "", name: "twice the area" }], tag: "", unit: "\\text{ cm}", end: `Yes. It is $${three(v)}$ cm to $3$ significant figures.`,
    slips: [{ v: foot, say: "That's along $BC$. The line you want is opposite the angle, so it's $\\sin$.", what: "which rule to use" }, { v: a * fn("sin", B), say: `$${a}$ is the line you're measuring to. The hypotenuse is $${c}$.`, what: "which side is the hypotenuse" }, { v: area / a, say: `The area is half of $${a}$ times the height. Double it first.`, what: "the half" }, { v: c * fn("tan", B), say: "$\\tan$ doesn't use the hypotenuse. Which rule does?", what: "which rule to use" }],
  }), { at: { B: [0, 0], C: [a, 0], A: go([0, 0], c, B), f: [foot, 0] }, segs: [{ a: "B", b: "C", tex: String(a) }, { a: "A", b: "B", tex: String(c), left: false }, { a: "C", b: "A" }], angs: [{ id: "ABC", tex: deg(B) }] })
}
const prismQ = (id: string, a: number, b: number, C: number, len: number) => {
  const q: HalfQ = { a, b, C }, s = halfStep(q), v = s.v * len, name = "the area of the triangle"
  return ownWork(id, `The end of a prism is a triangle with two sides of $${a}$ cm and $${b}$ cm. The angle between them is $${deg(C)}$. The prism is $${len}$ cm long. Work out its volume.`, trig({
    ways: [[{ ...s, unit: SQ("cm"), name }, { v, as: `${Number(s.v.toFixed(2))}×${len}`, start: `${Number(s.v.toFixed(2))}×`, ask: { say: "That's the area of its end. How do you get the volume?", right: `Multiply by $${len}$`, wrong: [{ t: `Divide by $${len}$`, say: "The end goes all the way along the prism. So multiply." }], yes: "Yes, the area of the end times the length." } }], [{ v, as: `0.5×${a}×${b}×sin(${C})×${len}` }]],
    also: [sinOf(C)], tag: "\\text{Volume}", unit: "\\text{ cm}^{3}", end: `Yes, the volume is $${v >= 1000 ? Number(v.toPrecision(3)) : three(v)}$ cm$^3$ to $3$ significant figures.`, slips: [...halfSlips(q), ...halfSlips(q, len)],
  }))
}
const CHECK: CheckQ[] = [
  { ...areaQ("c-area", 9, 12, 64), what: "The area from two sides and an angle", like: areaQ("c-area-2", 8, 13, 57) },
  { ...thirdQ("c-between", 10, 72, 47), what: "Finding the angle between the sides", like: thirdQ("c-between-2", 11, 66, 53) },
  { ...backQ("c-back", 40, 9, 52), what: "A side from the area", like: backQ("c-back-2", 54, 11, 63) },
  { ...farQ("c-far", 13, 17, 48), what: "The shortest distance", like: farQ("c-far-2", 11, 16, 54) },
  { ...prismQ("c-prism", 7, 9, 115, 20), what: "A prism on a triangle", like: prismQ("c-prism-2", 6, 11, 124, 15) },
]

const F1: Field = { ab: 130, bc: 164, B: 115 }, F2: Field = { ab: 120, bc: 150, B: 108 }
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(FIELD("ex-field", "This one is yours.", F1), FIELD("ex-field-2", "Now one like it.", F2)),
    ...led(TWO("ex-two", "", { ac: 6.4, bc: 9.5, A: 79 }), undefined, "We'll do this one together."),
    ...practise(FOUR("ex-four", "Now this one, on your own.", { ad: 65, cd: 84, A: 48, D: 60 }), FOUR("ex-four-2", "Now one like it.", { ad: 54, cd: 72, A: 43, D: 65 })),
    ...led(PRISM("ex-prism", "", { ac: 15, bc: 14, C: 27, vol: 1000 }), PRISM("ex-prism-2", "", { ac: 16, bc: 13, C: 32, vol: 1200 })),
    ...practise(NEAR("ex-near", "One more, with the field.", F1), NEAR("ex-near-2", "Now one like it.", F2)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
