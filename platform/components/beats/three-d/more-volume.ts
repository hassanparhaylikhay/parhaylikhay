/**
 * Volume of prisms and cylinders: what the student works out for themselves
 * where the lesson used to say it, and exam questions and the check on the
 * number board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { cylVol, cylVolSlips, throughout } from "../number/cyl-kit"
import { geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, areaOf, ending, mens } from "../number/mens-kit"
import { type CheckQ, checkUp, led, practise } from "../number/open-kit"
import type { Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { cuboid, cylinder, prism } from "../number/solid-figs"
import { CM3 } from "../number/solid-kit"
import { BEATS } from "./beats-volume"
import type { Scene } from "./scene"

/** Nothing worked out yet, and nothing moving that would give it away. */
const still = (S: Scene) => { S.eqFn = null; S.acts = []; S.timers = [] }

export const OWN = rework(BEATS, {
  asks: {
    layer: { say: "How many cubes cover the floor of the box?", options: ["$12$", "$7$", "$24$"], no: ["That adds. It's $3$ rows of $4$.", "That's the whole box. Count only the floor."], yes: "One layer is $4 \\times 3 = 12$ cubes.", hide: still },
    layers: { say: "The box is $2$ layers high. So what is its volume?", options: ["$24$ cm$^3$", "$14$ cm$^3$"], no: "Each layer has $12$ cubes, and there are $2$ of them.", yes: "$12 \\times 2 = 24$, so the volume is $24$ cm$^3$.", hide: still, after: 3600 },
    cuboid: { say: "So what do you multiply for any cuboid?", options: ["Length, width and height", "Length and width"], no: "That's only one layer. How many layers are there?", yes: "Volume of a cuboid $=$ length $\\times$ width $\\times$ height.", hide: still, after: 4800 },
    s22: { say: "This box is $x$ by $x$ by $10$. Which equation fits?", options: ["$x^2 \\times 10 = 62.5$", "$2x \\times 10 = 62.5$"], no: "$x$ times $x$ is $x^2$, not $2x$.", yes: "Its volume is $62.5$ cm$^3$, so $x^2 \\times 10 = 62.5$.", hide: still },
    "p-formula": { say: "How do you get the prism's volume from the blue face?", options: ["Its area times the length", "Its area plus the length"], no: "It slides all the way along, so it's like layers of cubes.", yes: "Volume of a prism $=$ area of the cross-section $\\times$ length.", hide: still, after: 3600 },
    "cuboid-prism": { say: "A cuboid is a prism too. What is its cross-section?", options: ["A rectangle", "A triangle", "A circle"], no: "Look at the blue face.", yes: "Its cross-section is a rectangle." },
    cyl: { say: "A *cylinder* is a prism too. What is its cross-section?", options: ["A circle", "A rectangle"], no: "Cut straight across it. Which shape do you get?", yes: "Its cross-section is a circle, all the way through." },
    "cyl-formula": { say: "The circle's area is $\\pi r^2$. So what is the volume?", options: ["$\\pi r^2 h$", "$2\\pi r h$", "$\\pi r^2$"], no: ["That starts with the way round. Start with the area.", "That's only the circle. How far does it slide?"], yes: "The volume of a cylinder is $\\pi r^2 \\times h$.", hide: still, after: 3600 },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const three = (v: number) => Number(v.toFixed(4))
/** 2020 November, Paper 21, question 5(a): a garden shed whose cross-section is a trapezium. */
const shedWork = (w: number, a: number, b: number, len: number, unit: "m" | "cm"): Work => {
  const area = ((a + b) / 2) * w, V = area * len, u2 = `\\text{ ${unit}}^2`, u3 = `\\text{ ${unit}}^3`
  const trap = { v: area, unit: u2, as: `(${a}+${b})×${w}÷2`, start: `(${a}+${b})`, ask: { say: "The end is a trapezium. How do you find its area?", right: "$\\tfrac{1}{2}(a + b)h$", wrong: [{ t: "$abh$", say: "Add the two parallel sides, then halve." }, { t: "$\\tfrac{1}{2}abh$", say: "Add the two parallel sides, don't multiply them." }], yes: "Yes. $a$ and $b$ are the two parallel sides.", show: (s: Parameters<typeof geoLit>[0]) => geoLit(s, ["front"]) } }
  return mens({
    ways: [throughout(trap, len, { unit: u3 }), [{ v: V, as: `(${a}+${b})×${w}÷2×${len}` }]], also: [{ v: a + b, unit: `\\text{ ${unit}}`, name: "the two parallel sides added" }], ops: ["x²"], unit: u3, dp: 4, end: ending(V, "the volume", ` ${unit}$^3$`),
    slips: [
      { v: 2 * area, say: "Halve it. A trapezium is half of that.", what: "the half" }, { v: 2 * V, say: "The trapezium needs a half in it.", what: "the half" }, { v: a * b * w, say: "Add the two parallel sides, don't multiply them.", what: "the trapezium" }, { v: (a * b * w) / 2, say: "Add the two parallel sides, don't multiply them.", what: "the trapezium" },
      { v: a * w * len, say: "That's a box as tall as the back. The roof slopes.", what: "the trapezium" }, { v: b * w * len, say: "That's a box as tall as the front. The roof slopes.", what: "the trapezium" }, { v: a * w, say: "That's a rectangle. The top of this one slopes.", what: "the trapezium" }, { v: area + len, say: "Multiply the area by the length.", what: "area times length" },
    ],
  })
}
const shedFig = (w: number, a: number, b: number, len: number, names: string) => prism([[0, 0], [w, 0], [w, b], [0, a]], len, { front: { 0: String(w), 1: String(b), 3: String(a) }, deep: [1, String(len)], names, sq: 0 })
const SHED = worked("ex-shed", "Let's do this one together. Drag the shed to turn it.", "The diagram shows a garden shed positioned on horizontal ground. It is in the shape of a prism with trapezium $ABCD$ as its cross-section. The base of the shed, $ABFE$, is a rectangle. $AB = 1.55$ m, $AD = 2.25$ m, $BC = 1.85$ m and $BF = 2.10$ m. (a) Calculate the volume of the shed.",
  shedWork(1.55, 2.25, 1.85, 2.1, "m"), shedFig(1.55, 2.25, 1.85, 2.1, "ABCD"), { guide: true, short: "The shed is a prism with trapezium $ABCD$ as its cross-section. (a) Calculate the volume of the shed." })
const SHED2 = worked("ex-shed-2", "Now one like it.", "A prism has a trapezium as its cross-section. Its parallel sides are $9$ cm and $5$ cm, and they are $6$ cm apart. The prism is $12$ cm long. Calculate its volume.", shedWork(6, 9, 5, 12, "cm"), shedFig(6, 9, 5, 12, ""))

/** 2014 June, Paper 21, question 6(a)(i): a candle. */
const cylWork = (r: number, h: number, name = "the volume"): Work => mens({ ways: [[cylVol(r, h)], [{ ...areaOf(r), name: "the circle", unit: CM2 }, cylVol(r, h, { as: `${three(Math.PI * r * r)}×${h}` })]], unit: CM3, end: ending(Math.PI * r * r * h, name, " cm$^3$"), slips: cylVolSlips(r, h) })
const CANDLE = worked("ex-candle", "This one is yours.", "A candle is in the shape of a cylinder of radius $1.6$ cm and height $7.5$ cm. (i) Calculate the volume of the candle.", cylWork(1.6, 7.5, "the volume of the candle"), cylinder(1.6, 7.5, { rad: "1.6", high: "7.5" }))
const CANDLE2 = worked("ex-candle-2", "Now one like it.", "A can is in the shape of a cylinder of radius $3.2$ cm and height $12$ cm. Calculate the volume of the can.", cylWork(3.2, 12, "the volume of the can"), cylinder(3.2, 12, { rad: "3.2", high: "12" }))

/** 2024 June, Paper 21, question 7(a): a side of a cuboid from its volume. */
const sideBack = (a: number, b: number, V: number): Work => mens({
  ways: [[{ v: a * b, unit: CM2, name: "the base", as: `${a}×${b}`, start: `${a}×`, ask: { say: `Length times width times height. So $${a} \\times ${b} \\times h$ is what?`, right: `$${V}$`, wrong: [{ t: `$${a} + ${b}$`, say: "That adds the sides. The question gives the volume." }], yes: `Yes. Work out $${a} \\times ${b}$ first.` } }, { v: V / (a * b), as: `${V}÷${a * b}`, start: `${V}÷`, ask: { say: `So $${a * b} \\times h = ${V}$. How do you get $h$?`, right: `Divide $${V}$ by $${a * b}$`, wrong: [{ t: `Take $${a * b}$ from $${V}$`, say: "It's multiplying the $h$, so it comes across dividing." }], yes: "Yes, it comes across dividing." } }], [{ v: V / (a * b), as: `${V}÷${a}÷${b}` }]],
  also: [{ v: V / a, unit: CM2, name: `$${b}h$` }, { v: V / b, unit: CM2, name: `$${a}h$` }], ops: ["x²"], tag: "h", unit: CM, end: `Yes, $h$ is $${V / (a * b)}$.`,
  slips: [{ v: V - a * b, say: "It's multiplying the $h$, so it comes across dividing.", what: "moving it across" }, { v: V / (a + b), say: `Multiply $${a}$ and $${b}$, don't add them.`, what: "the base" }, { v: V - a - b, say: "They multiply $h$, so they come across dividing.", what: "moving it across" }, { v: a + b, say: "The base is an area, so multiply its sides.", what: "the base" }, { v: V * a * b, say: "It's multiplying the $h$, so it comes across dividing.", what: "moving it across" }, { v: (3 * V) / (a * b), say: "That's for a pyramid. A cuboid has no third in it.", what: "which formula" }],
})
const BOX = worked("ex-box", "Now a side is missing.", "A cuboid has dimensions $5$ cm by $12$ cm by $h$ cm. The volume of the cuboid is $480$ cm$^3$. Calculate the value of $h$.", sideBack(5, 12, 480), cuboid(12, 5, 8, ["12", "5", "h"]))
const BOX2 = worked("ex-box-2", "Now one like it.", "A cuboid has dimensions $4$ cm by $15$ cm by $h$ cm. The volume of the cuboid is $390$ cm$^3$. Calculate the value of $h$.", sideBack(4, 15, 390), cuboid(15, 4, 6.5, ["15", "4", "h"]))

/** 2015 November, Paper 21, question 9(b): a cylinder's radius from its volume, in other units. */
const radiusBack = (h: number, m3: number): Work => {
  const V = m3 * 1e6, sq = V / (Math.PI * h), r = Math.sqrt(sq)
  return mens({
    ways: [[
      { v: V, unit: CM3, name: "the volume in cm$^3$", as: `${m3}×100×100×100`, start: `${m3}×`, ask: { say: "One is in cm, one in m$^3$. How many cm$^3$ make $1$ m$^3$?", right: "$1\\,000\\,000$", wrong: [{ t: "$100$", say: "That's how many cm make $1$ m. A cube is $100$ each way." }, { t: "$10\\,000$", say: "That's for an area. A volume has three $100$s." }], yes: "Yes, $100 \\times 100 \\times 100$." } },
      { v: sq, unit: "", name: "$r^2$", as: `${V}÷(π×${h})`, start: `${V}÷(`, ask: { say: `The volume is $\\pi r^2 \\times ${h}$. How do you get $r^2$?`, right: `Divide by $\\pi$ and by $${h}$`, wrong: [{ t: `Multiply by $\\pi$ and by $${h}$`, say: "They multiply $r^2$, so they come across dividing." }], yes: "Yes, both come across dividing." } },
      { v: r, as: `√(${sq.toFixed(1)})`, start: "√(|)", ask: { say: "That's $r^2$. How do you get $r$?", right: "Take the square root", wrong: [{ t: "Halve it", say: "Halving doesn't undo a square." }], yes: "Yes, the square root undoes the square." } },
    ], [{ v: r, as: `√(${V}÷(π×${h}))` }]],
    also: [{ v: V / h, unit: "", name: "$\\pi r^2$" }, { v: V / Math.PI, unit: "", name: `$${h}r^2$` }, { v: Math.PI * h, unit: "", name: `$${h}\\pi$` }], tag: "r", ops: ["x²", "sqrt", "π"], unit: CM, end: ending(r, "the radius", " cm"),
    slips: [
      { v: m3 * 100, say: "That's only one $100$. A cubic metre is $100 \\times 100 \\times 100$.", what: "changing m³ to cm³" }, { v: m3 * 1000, say: "That's litres. A cubic metre is $1\\,000\\,000$ cm$^3$.", what: "changing m³ to cm³" }, { v: m3 * 10000, say: "That's for an area. A volume has three $100$s.", what: "changing m³ to cm³" },
      { v: m3 / (Math.PI * h), say: `The volume is in m$^3$ and $${h}$ is in cm. Change the volume first.`, what: "changing m³ to cm³" }, { v: Math.sqrt(m3 / (Math.PI * h)), say: `The volume is in m$^3$ and $${h}$ is in cm. Change the volume first.`, what: "changing m³ to cm³" },
      { v: sq / 2, say: "Don't halve it. Take the square root.", what: "the square root" }, { v: 2 * r, say: "That's the diameter. This asks for the radius.", what: "the radius" }, { v: Math.sqrt(V / h), say: "Divide by $\\pi$ too, before the square root.", what: "the π" }, { v: V * Math.PI * h, say: "They multiply $r^2$, so they come across dividing.", what: "moving it across" }, { v: Math.cbrt(sq), say: "It's $r^2$, so take the square root.", what: "the square root" },
    ],
  })
}
const DRUM = worked("ex-drum", "", "A cylinder has a height of $70$ cm and a volume of $0.1$ m$^3$. Calculate the radius of the cylinder, giving your answer in centimetres.", radiusBack(70, 0.1), cylinder(21, 70, { high: "70", rad: "r" }))
const DRUM2 = worked("ex-drum-2", "Now one like it.", "A cylinder has a height of $50$ cm and a volume of $0.2$ m$^3$. Calculate the radius of the cylinder, giving your answer in centimetres.", radiusBack(50, 0.2), cylinder(35.7, 50, { high: "50", rad: "r" }))

// ── the check ────────────────────────────────────────────────────────────

const wedge = (id: string, b: number, h: number, len: number) => {
  const a = (b * h) / 2
  return ownWork(id, `The cross-section of a prism is a right-angled triangle. Work out the volume of the prism.`, mens({
    ways: [throughout({ v: a, as: `${b}×${h}÷2`, start: `${b}×${h}`, ask: { say: "How do you find the area of the triangle?", right: "Half the base times the height", wrong: [{ t: "The base times the height", say: "That's a rectangle. The triangle is half of it." }], yes: "Yes, half of it." } }, len), [{ v: a * len, as: `${b}×${h}÷2×${len}` }]], ops: ["x²"], unit: CM3, end: `Yes, the volume is $${a * len}$ cm$^3$.`,
    slips: [{ v: 2 * a, say: "That's a rectangle. The triangle is half of it.", what: "the half" }, { v: 2 * a * len, say: "That's a whole box. The triangle is half of the rectangle.", what: "the half" }, { v: a + len, say: "Multiply the area by the length.", what: "area times length" }, { v: b + h + len, say: "Multiply, don't add. A volume counts cubes.", what: "area times length" }],
  }), prism([[0, 0], [b, 0], [0, h]] as Vec[], len, { front: { 0: String(b), 2: String(h) }, deep: [1, String(len)], sq: 0 }))
}
const inPi = (id: string, r: number, h: number) => ownWork(id, `A cylinder has a radius of $${r}$ cm and a height of $${h}$ cm. Work out its volume. Give your answer in terms of $\\pi$.`, { ...cylWork(r, h), pi: true, end: `Yes, the volume is $${r * r * h}\\pi$ cm$^3$.` }, cylinder(r, h, { rad: String(r), high: String(h) }))
const wide = (id: string, d: number, h: number) => {
  const r = d / 2
  return ownWork(id, `A cylinder has a diameter of $${d}$ cm and a height of $${h}$ cm. Work out its volume. Give your answer correct to $3$ significant figures.`, mens({
    ways: [[{ v: r, unit: CM, name: "the radius", as: `${d}÷2`, start: `${d}÷`, ask: { say: `$${d}$ cm goes right across. What does the formula need?`, right: "The radius", wrong: [{ t: "The diameter", say: "The $r$ in $\\pi r^2 h$ is the radius." }], yes: "Yes, half of it." } }, cylVol(r, h)], [cylVol(r, h)]], unit: CM3, end: ending(Math.PI * r * r * h, "the volume", " cm$^3$"), slips: cylVolSlips(r, h).map(x => (x.what === "the radius" ? { ...x, say: `$${d}$ is the diameter. The radius is $${r}$.` } : x)),
  }), cylinder(r, h, { dia: String(d), high: String(h) }))
}
const high = (id: string, r: number, h: number) => {
  const V = r * r * h
  return ownWork(id, `A cylinder has a radius of $${r}$ cm. Its volume is $${V}\\pi$ cm$^3$. Work out its height.`, mens({
    ways: [[{ v: Math.PI * r * r, unit: CM2, name: "the circle", as: `π×${r}²`, start: `π×${r}²`, ask: { say: "It is the circle's area times the height. What's that area?", right: `$${r * r}\\pi$`, wrong: [{ t: `$${2 * r}\\pi$`, say: "That's the way round it. The area is $\\pi r^2$." }], yes: "Yes. Now divide the volume by it." } }, { v: h, as: `${V}π÷(${r * r}π)`, start: `${V}π÷(|)`, ask: { say: `So $${r * r}\\pi \\times h = ${V}\\pi$. How do you get $h$?`, right: `Divide by $${r * r}\\pi$`, wrong: [{ t: `Take $${r * r}\\pi$ away`, say: "It multiplies $h$, so it comes across dividing." }], yes: "Yes, it comes across dividing." } }], [{ v: h, as: `${V}÷${r * r}` }]],
    also: [{ v: r * r, unit: "", name: "$r^2$" }], pi: true, unit: CM, end: `Yes, the height is $${h}$ cm.`,
    slips: [{ v: V / r, say: `Divide by the circle's area. That's $${r}^2$, not $${r}$.`, what: "squaring the radius" }, { v: V / (2 * r), say: "That used the way round. Use the circle's area, $\\pi r^2$.", what: "which formula" }, { v: V - r * r, say: "It multiplies $h$, so it comes across dividing.", what: "moving it across" }, { v: 3 * h, say: "That's for a cone. A cylinder has no third in it.", what: "which formula" }],
  }), cylinder(r, h, { rad: String(r), high: "?" }))
}
const CHECK: CheckQ[] = [
  { ...wedge("c-wedge", 6, 5, 10), what: "A triangular prism", like: wedge("c-wedge-2", 8, 3, 9) },
  { ...inPi("c-pi", 5, 8), what: "A cylinder", like: inPi("c-pi-2", 4, 10) },
  { ...worked("c-back", "Write your working, then I'll mark it.", "A cuboid has dimensions $6$ cm by $7$ cm by $h$ cm. Its volume is $210$ cm$^3$. Work out the value of $h$.", sideBack(6, 7, 210), cuboid(7, 6, 5, ["7", "6", "h"]), { made: true }), what: "A side from the volume", like: worked("c-back-2", "Now one like it.", "A cuboid has dimensions $8$ cm by $3$ cm by $h$ cm. Its volume is $108$ cm$^3$. Work out the value of $h$.", sideBack(8, 3, 108), cuboid(8, 3, 4.5, ["8", "3", "h"]), { made: true }) },
  { ...wide("c-wide", 9, 14), what: "A cylinder from its diameter", like: wide("c-wide-2", 11, 6) },
  { ...high("c-high", 3, 12), what: "The height of a cylinder", like: high("c-high-2", 5, 6) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(SHED, SHED2), ...practise(CANDLE, CANDLE2), ...practise(BOX, BOX2), ...led(DRUM, DRUM2)]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
