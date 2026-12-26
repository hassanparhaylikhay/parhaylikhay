/**
 * Pyramids, cones and spheres: what the student works out for themselves
 * where the lesson used to say it, and exam questions and the check on the
 * number board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, areaOf, ending, mens } from "../number/mens-kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { lone, ownWork, takeSlips, worked } from "../number/pyth-kit"
import { CM3, CUBE, SLANT, VOL, ball, baseSlips, bowl, cone, coneSide, coneVol, coneVolSlips, heightOf, pyramid, slantOf, slantSlips } from "../number/solid-kit"
import { atom, op, row } from "../equation"
import { BEATS } from "./beats-cones"
import { type Scene, BLUE, PINK, YELLOW, segKey } from "./scene"

const noEq = (S: Scene) => { S.eqFn = null }
const plain = (S: Scene) => { S.eqFn = null; S.acts = []; S.timers = []; S.note = null }
/** The equation of the hemisphere and the cylinder as it stands, with nothing in it lit. */
const both = (S: Scene) => { S.acts = []; S.timers = []; S.eqFn = () => row([atom("l1", "\\pi r^2", { col: BLUE }), op("x", "\\times"), atom("l2", "6", { col: YELLOW }), op("eq", "="), atom("r1", "\\tfrac{2}{3}", { col: PINK }), op("x2", "\\times"), atom("r2", "\\pi r^2", { col: BLUE }), op("x3", "\\times"), atom("r3", "r", { col: BLUE })]) }

export const OWN = rework(BEATS, {
  joins: { "w25-r": "w25-9" },
  asks: {
    "cone-cyl": { say: "Here is a cylinder beside it. What do they share?", options: ["The base and the height", "Only the base"], no: "Look how tall each one is.", yes: "They have the same base and the same height." },
    "cone-third": { say: "So how much of the cylinder does one cone hold?", options: ["A third", "Half", "A quarter"], no: "Three cones filled it exactly.", yes: "A cone holds a *third* of the cylinder.", hide: noEq },
    "cone-formula": { say: "The cylinder is $\\pi r^2 h$. So what is the cone?", options: ["$\\frac{1}{3}\\pi r^2 h$", "$3\\pi r^2 h$", "$\\pi r^2 h$"], no: "The cone holds a third of the cylinder.", yes: "The volume of a cone is $\\frac{1}{3}\\pi r^2 h$.", hide: noEq },
    "pyr-third": { say: "A pyramid sits in a box. How much of the box does it fill?", options: ["A third", "Half"], no: "It works like the cone in its cylinder.", yes: "A third again. $\\frac{1}{3} \\times$ base area $\\times$ height.", hide: noEq },
    rhl: { say: "What kind of triangle do $r$, $h$ and $l$ make?", options: ["Right-angled", "Isosceles"], no: "$h$ goes straight up from the base. What angle does it make?", yes: "It's right-angled, so $l^2 = r^2 + h^2$.", hide: S => { S.eqFn = null; S.rights = [] } },
    pirl: { say: "The curved surface is $\\pi r l$. Which length is $l$?", options: ["The slant height", "The height"], no: "That's $h$. It isn't on the curved surface at all.", yes: "The curved surface is $\\pi r l$, with the *slant height*.", hide: S => { delete S.lens[segKey("T", "R")] } },
    base: { say: "Its base is a circle. What is the area of the base?", options: ["$\\pi r^2$", "$2\\pi r$", "$\\pi r l$"], no: ["That's all the way round it.", "That's the curved surface."], yes: "The base's area is $\\pi r^2$.", hide: noEq },
    "sph-vol": { say: "One of these is its volume. Which one?", options: ["$\\frac{4}{3}\\pi r^3$", "$4\\pi r^2$"], no: "That has $r^2$, so it's an area. A volume has $r^3$.", yes: "Its volume is $\\frac{4}{3}\\pi r^3$.", hide: plain },
    "sph-area": { say: "And which one is its surface area?", options: ["$4\\pi r^2$", "$\\pi r^2$", "$\\frac{4}{3}\\pi r^3$"], no: ["That's one flat circle. A ball has more skin than that.", "That has $r^3$, so it's a volume."], yes: "Its surface area is $4\\pi r^2$.", hide: noEq },
    "hemi-curved": { say: "Its curved part is half of $4\\pi r^2$. What is that?", options: ["$2\\pi r^2$", "$\\pi r^2$", "$8\\pi r^2$"], no: "Halve the $4$.", yes: "The curved part of a hemisphere is $2\\pi r^2$.", hide: noEq },
    "hemi-flat": { say: "It has a flat face too. What is that face's area?", options: ["$\\pi r^2$", "$2\\pi r$", "$2\\pi r^2$"], no: ["That's the way round it. You want its area.", "That's the curved part. The flat face is a circle."], yes: "The flat face is $\\pi r^2$. So in all it has $3\\pi r^2$.", hide: noEq },
    "w24-touch": { say: "The sphere touches the bottom and the top. How far apart are they?", options: ["$7$ cm", "$3.5$ cm", "$343$ cm"], no: "It's the same as the side of the cube.", yes: "They are $7$ cm apart, like the side of the cube." },
    "w25-split": { say: "$\\pi r^3$ is $\\pi r^2$ times what?", options: ["$r$", "$r^2$", "$3$"], no: "$r^3$ is $r \\times r \\times r$. You have two of them already.", yes: "$\\pi r^3$ is $\\pi r^2 \\times r$.", hide: S => { S.acts = [] }, after: 4200 },
    "w25-div": { say: "What is on both sides, so that it can go?", options: ["$\\pi r^2$", "$6$"], no: "$6$ is only on the left.", yes: "Divide both sides by $\\pi r^2$, and it goes.", hide: both, after: 5200 },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2014 June, Paper 22, question 9(b) and (c): a cone 15 cm high with a base radius of 6 cm. */
const whole = (r: number, h: number): Work => {
  const l = Math.sqrt(r * r + h * h), side = Math.PI * r * l, base = Math.PI * r * r, all = side + base, l1 = Number(l.toFixed(1)), s2 = l.toFixed(2)
  const last: Step = { v: all, as: `${side.toFixed(1)}+${base.toFixed(1)}`, start: `${side.toFixed(1)}+`, ask: { say: "You have both parts. How do you finish?", right: "Add them", wrong: [{ t: "Multiply them", say: "They're two parts of the same surface." }], yes: "Yes, the curved surface and the base.", show: s => geoLit(s, ["side", "lip", "base"]) } }
  return mens({
    ways: [[...slantOf(r, h), coneSide(r, l, {}, s2), { ...areaOf(r), name: "the base", unit: CM2, show: s => geoLit(s, ["base"]), ask: { say: "A solid cone has one more face. What is its area?", right: "$\\pi r^2$", wrong: [{ t: "$2\\pi r$", say: "That's all the way round it. You want its area." }], yes: "Yes, the base is a circle.", show: s => geoLit(s, ["base"]) } }, last], [{ v: all, as: `π×${r}×${s2}+π×${r}²` }]],
    also: [...lone(r, h), { v: Math.PI * r * l1, name: "the curved surface", unit: CM2 }], ops: SLANT, unit: CM2, end: ending(all, "the total surface area", " cm$^2$"),
    slips: [
      ...slantSlips(r, h), { v: Math.PI * r * h, say: `$${h}$ is the height. The curved surface needs the slant height.`, what: "the height and the slant height" }, { v: Math.PI * r * h + base, say: `$${h}$ is the height. The curved surface needs the slant height.`, what: "the height and the slant height" },
      { v: (Math.PI * r * r * h) / 3, say: "That's the volume. This asks for the surface.", what: "which formula" }, { v: 2 * side, say: "The curved surface is $\\pi r l$, with no $2$.", what: "which formula" }, { v: 2 * side + base, say: "The curved surface is $\\pi r l$, with no $2$.", what: "which formula" }, ...baseSlips(r), ...baseSlips(r, side),
    ],
  })
}
const N14 = "The diagram shows a solid cone of height $15$ cm and base radius $6$ cm.", C14 = cone(6, 15, { rad: "6", high: "15" })
const CONE_ALL = worked("ex-cone", "Now the whole surface of a solid cone. Let's do it together.", `${N14} (b) Calculate the *total* surface area of the cone.`, whole(6, 15), C14, { guide: true })
const volume = (r: number, h: number, name = "the volume"): Work => mens({ ways: [[coneVol(r, h)], [{ v: Math.PI * r * r, name: "the base", unit: CM2, as: `π×${r}²` }, coneVol(r, h, { as: `${(Math.PI * r * r).toFixed(2)}×${h}÷3` })]], also: [{ v: Math.PI * r * r * h, name: "the cylinder round it" }], ops: VOL, unit: CM3, end: ending((Math.PI * r * r * h) / 3, name, " cm$^3$"), slips: coneVolSlips(r, h) })
const CONE_VOL = worked("ex-cone-vol", "Part (c) of the same question is yours.", `${N14} (c) Calculate the volume of the cone.`, volume(6, 15), C14)
const CONE_VOL2 = worked("ex-cone-vol-2", "Now one like it.", "A solid cone has height $18$ cm and base radius $5$ cm. Calculate the volume of the cone.", volume(5, 18), cone(5, 18, { rad: "5", high: "18" }))

/** 2021 June, Paper 22, question 9(b): the volume from the slant height. */
const fromSlant = (r: number, l: number): Work => {
  const h = Math.sqrt(l * l - r * r), V = (Math.PI * r * r * h) / 3, s = String(Number(h.toFixed(2)))
  return mens({
    ways: [[...heightOf(r, l), coneVol(r, h, {}, s)], [{ v: V, as: `1÷3×π×${r}²×√(${l}²−${r}²)` }]],
    also: [...lone(r, l), { v: Math.PI * r * r, name: "the base", unit: CM2 }, { v: Math.PI * r * r * h, name: "the cylinder round it" }], ops: ["x²", "sqrt", "π"], unit: CM3, end: ending(V, "the volume", " cm$^3$"),
    slips: [...coneVolSlips(r, h, l).map(x => (x.v === (Math.PI * r * r * l) / 3 || x.v === Math.PI * r * r * l ? { ...x, say: `$${l}$ is the slant height. Find the height first.` } : x)), ...takeSlips(l, r).map(x => (x.what === "adding or subtracting" ? { ...x, say: "The slant height is the longest side, so take away." } : x))],
  })
}
const SLANTED = worked("ex-slant", "", "A cone has radius $6$ cm and slant height $l$ cm. The *total* surface area of the cone is $84\\pi$ cm$^2$. (a) Show that $l = 8$. (b) Calculate the volume of the cone.", fromSlant(6, 8), cone(6, Math.sqrt(28), { rad: "6", slant: "l" }), { short: "A cone has radius $6$ cm and slant height $l$ cm. In (a), $l = 8$. (b) Calculate the volume of the cone." })
const SLANTED2 = worked("ex-slant-2", "Now one like it.", "A cone has radius $5$ cm and slant height $13$ cm. Calculate the volume of the cone.", fromSlant(5, 13), cone(5, 12, { rad: "5", slant: "13" }))

/** 2018 November, Paper 22, question 9(b): a pyramid on a rectangle. */
const pyrWork = (l: number, w: number, h: number, edge?: number): Work => {
  const V = (l * w * h) / 3
  return mens({
    ways: [[{ v: l * w, name: "the base", unit: CM2, as: `${l}×${w}`, start: `${l}×`, show: s => geoLit(s, ["base"]), ask: { say: "What do you need before the volume?", right: "The area of the base", wrong: [{ t: "The way round the base", say: "The formula is $\\tfrac{1}{3} \\times$ base area $\\times$ height." }], yes: "Yes, it's a rectangle.", show: s => geoLit(s, ["base"]) } }, { v: V, as: `1÷3×${Number((l * w).toFixed(2))}×${h}`, start: `1÷3×${Number((l * w).toFixed(2))}×`, ask: { say: "How much of its box does a pyramid fill?", right: "A third", wrong: [{ t: "Half", say: "Three of them fill the box, as with the cone." }], yes: "Yes, a third of the base times the height." } }], [{ v: V, as: `1÷3×${l}×${w}×${h}` }]],
    also: [{ v: l * w * h, name: "the whole box" }], ops: ["x²"], unit: CM3, end: ending(V, "the volume", " cm$^3$"),
    slips: [{ v: 1.5 * V, say: "A pyramid is a third of its box, not half.", what: "the third" }, ...(edge ? [{ v: (l * w * edge) / 3, say: `$${edge}$ is a sloping edge. The volume needs the height, $${h}$.`, what: "the height and the sloping edge" }, { v: l * w * edge, say: `$${edge}$ is a sloping edge. The volume needs the height, $${h}$.`, what: "the height and the sloping edge" }] : []), { v: ((l + w) * h) / 3, say: "The base is an area, so multiply its two sides.", what: "the base" }, { v: l + w, say: "The base is an area, so multiply its two sides.", what: "the base" }, { v: (2 * (l + w) * h) / 3, say: "That's the way round the base. You want its area.", what: "the base" }],
  })
}
const TENT: Q = worked("ex-pyr", "Now a pyramid, on your own.", "The diagram shows a pyramid with a rectangular, horizontal base. Vertex $F$ of the pyramid is vertically above the centre of the base, $E$. $AB = 6.2$ cm and $BC = 4.3$ cm. The length of each sloping edge of the pyramid is $9.5$ cm. (a) Show that the height, $EF$, of the pyramid is $8.72$ cm, correct to $3$ significant figures. (b) Calculate the volume of the pyramid.", pyrWork(6.2, 4.3, 8.72, 9.5), pyramid(6.2, 4.3, 8.72, { l: "6.2", w: "4.3", edge: "9.5" }),
  { read: "Here's a pyramid. Read the question first.", short: "$AB = 6.2$ cm, $BC = 4.3$ cm and, from (a), the height $EF = 8.72$ cm. (b) Calculate the volume of the pyramid." })
const TENT2 = worked("ex-pyr-2", "Now one like it.", "A pyramid has a rectangular base, $8$ cm by $5$ cm. Its height is $10.5$ cm. Calculate the volume of the pyramid.", pyrWork(8, 5, 10.5), pyramid(8, 5, 10.5, { l: "8", w: "5", h: "10.5", names: {} }))

/** 2022 June, Paper 22, question 4(b): the radius of a sphere, from its volume. */
const sphereBack = (V: number): Work => {
  const c = (V * 3) / (4 * Math.PI), r = Math.cbrt(c), s = c.toFixed(1)
  return mens({
    ways: [[{ v: c, unit: "", name: "$r^3$", as: `${V}÷(4÷3×π)`, start: `${V}÷(`, ask: { say: "$\\tfrac{4}{3}\\pi r^3$ is the volume. How do you get $r^3$?", right: "Divide by $\\tfrac{4}{3}\\pi$", wrong: [{ t: "Multiply by $\\tfrac{4}{3}\\pi$", say: "It multiplies $r^3$, so it comes across dividing." }], yes: "Yes, it comes across dividing." } }, { v: r, as: `∛(${s})`, start: "∛(|)", ask: { say: "That's $r^3$. How do you get $r$?", right: "Take the cube root", wrong: [{ t: "Divide by $3$", say: "$r^3$ is $r \\times r \\times r$, not $3 \\times r$." }, { t: "Take the square root", say: "That undoes a square. This is a cube." }], yes: "Yes, the cube root undoes a cube." } }], [{ v: r, as: `∛(${V}÷(4÷3×π))` }]],
    also: [{ v: 3 * V, unit: "", name: "$4\\pi r^3$" }, { v: (3 * V) / 4, unit: "", name: "$\\pi r^3$" }, { v: (3 * V) / Math.PI, unit: "", name: "$4r^3$" }, { v: V / Math.PI, unit: "", name: "$\\tfrac{4}{3}r^3$" }, { v: (4 / 3) * Math.PI, unit: "", name: "$\\tfrac{4}{3}\\pi$" }], tag: "r", ops: CUBE, end: ending(r, "the radius", " cm"),
    slips: [{ v: Math.sqrt(c), say: "That's a square root. $r$ is cubed, so take the cube root.", what: "the cube root" }, { v: c / 3, say: "Divide by all of $\\tfrac{4}{3}\\pi$, then take the cube root.", what: "working back" }, { v: V * (4 / 3) * Math.PI, say: "$\\tfrac{4}{3}\\pi$ multiplies $r^3$, so it comes across dividing.", what: "working back" }, { v: (V * 4) / (3 * Math.PI), say: "Divide by $\\tfrac{4}{3}$. That's $\\times 3$ and $\\div 4$.", what: "dividing by a fraction" }, { v: ((V * 4) / 3) * Math.PI, say: "$\\tfrac{4}{3}\\pi$ comes across dividing.", what: "working back" }, { v: Math.cbrt(V), say: "First get $r^3$ by itself. Then take the cube root.", what: "working back" }, { v: 2 * r, say: "That's the diameter. This asks for the radius.", what: "the radius" }, { v: Math.sqrt(V / (4 * Math.PI)), say: "That's for a surface area. The volume is $\\tfrac{4}{3}\\pi r^3$.", what: "which formula" }],
  })
}
const BALL = worked("ex-sphere", "", "A sphere has a volume of $2572$ cm$^3$. Find the radius of the sphere.", sphereBack(2572), ball(8.5, { rad: "r" }))
const BALL2 = worked("ex-sphere-2", "Now one like it.", "A sphere has a volume of $1500$ cm$^3$. Find the radius of the sphere.", sphereBack(1500), ball(7.1, { rad: "r" }))

// ── the check ────────────────────────────────────────────────────────────

const inPi = (id: string, r: number, h: number) => { const k = (r * r * h) / 3; return ownWork(id, `A cone has a radius of $${r}$ cm and a height of $${h}$ cm. Work out its volume. Give your answer in terms of $\\pi$.`, { ...volume(r, h), pi: true, end: `Yes, the volume is $${k}\\pi$ cm$^3$.` }, cone(r, h, { rad: String(r), high: String(h) })) }
const square = (id: string, a: number, h: number) => ownWork(id, `A pyramid has a square base of side $${a}$ cm. Its height is $${h}$ cm. Work out its volume.`, pyrWork(a, a, h), pyramid(a, a, h, { l: String(a), w: String(a), h: String(h), names: {} }))
const curved = (id: string, r: number, h: number) => {
  const l = Math.sqrt(r * r + h * h), v = Math.PI * r * l
  return ownWork(id, `A cone has a radius of $${r}$ cm and a height of $${h}$ cm. Work out its curved surface area. Give your answer in terms of $\\pi$.`, mens({
    ways: [[...slantOf(r, h), coneSide(r, l, { name: undefined })], [{ v, as: `π×${r}×√(${r}²+${h}²)` }]], also: lone(r, h), ops: SLANT, unit: CM2, pi: true, end: `Yes, the curved surface is $${r * l}\\pi$ cm$^2$.`,
    slips: [...slantSlips(r, h), { v: Math.PI * r * h, say: `$${h}$ is the height. The curved surface needs the slant height.`, what: "the height and the slant height" }, { v: v + Math.PI * r * r, say: "This asks for the curved surface only. Leave out the base.", what: "leaving out the base" }, { v: (Math.PI * r * r * h) / 3, say: "That's the volume. The curved surface is $\\pi r l$.", what: "which formula" }],
  }), cone(r, h, { rad: String(r), high: String(h) }))
}
const half = (id: string, r: number) => {
  const c = 2 * Math.PI * r * r, f = Math.PI * r * r
  return ownWork(id, `The diagram shows a solid hemisphere with a radius of $${r}$ cm. Work out its total surface area. Give your answer in terms of $\\pi$.`, mens({
    ways: [[{ v: c, name: "the curved part", as: `2×π×${r}²`, start: "2×π×", show: s => geoLit(s, ["curved"]), ask: { say: "A sphere's surface is $4\\pi r^2$. What is the curved part here?", right: "Half of it, $2\\pi r^2$", wrong: [{ t: "All of it, $4\\pi r^2$", say: "This is only half of a sphere." }], yes: "Yes, half of it.", show: s => geoLit(s, ["curved"]) } }, { ...areaOf(r), name: "the flat face", show: s => geoLit(s, ["flat"]), ask: { say: "The hemisphere is solid. What else is on its surface?", right: "A flat circle", wrong: [{ t: "Nothing else", say: "Look at the top of it." }], yes: "Yes, and its area is $\\pi r^2$.", show: s => geoLit(s, ["flat"]) } }, { v: c + f, as: `${2 * r * r}π+${r * r}π`, start: `${2 * r * r}π+`, ask: { say: "How do you finish?", right: "Add the two parts", wrong: [{ t: "Take one from the other", say: "They're both on the outside." }], yes: "Yes, add them." } }], [{ v: c + f, as: `3×π×${r}²` }]],
    also: [{ v: 2 * c, name: "a whole sphere" }], unit: CM2, pi: true, end: `Yes, the total surface area is $${3 * r * r}\\pi$ cm$^2$.`,
    slips: [{ v: 2 * c + f, say: "That's a whole sphere and a circle. The curved part is half.", what: "half of the sphere" }, { v: (2 / 3) * Math.PI * r ** 3, say: "That's the volume. This asks for the surface.", what: "which formula" }, { v: 3 * Math.PI * r, say: `Square the radius. $${r}^2$ is $${r} \\times ${r}$.`, what: "squaring the radius" }, { v: 2 * Math.PI * r, say: `Square the radius. $${r}^2$ is $${r} \\times ${r}$.`, what: "squaring the radius" }],
  }), bowl(r, { rad: String(r) }))
}
const inside = (id: string, d: number) => {
  const r = d / 2, V = (4 / 3) * Math.PI * r ** 3
  return ownWork(id, `A sphere has a diameter of $${d}$ cm. Work out its volume. Give your answer correct to $3$ significant figures.`, mens({
    ways: [[{ v: r, unit: CM, name: "the radius", as: `${d}÷2`, start: `${d}÷`, ask: { say: `$${d}$ cm goes right across. What does the formula need?`, right: "The radius", wrong: [{ t: "The diameter", say: "The $r$ in $\\tfrac{4}{3}\\pi r^3$ is the radius." }], yes: "Yes, half of it." } }, { v: V, as: `4÷3×π×${r}^{3}`, start: "4÷3×π×", ask: { say: "Which formula gives the volume of a sphere?", right: "$\\tfrac{4}{3}\\pi r^3$", wrong: [{ t: "$4\\pi r^2$", say: "That's its surface area. A volume has $r^3$." }], yes: "Yes. Cube the radius." } }], [{ v: V, as: `4÷3×π×${r}^{3}` }]],
    also: [{ v: r ** 3, unit: "", name: "$r^3$" }], ops: VOL, unit: CM3, end: ending(V, "the volume", " cm$^3$"),
    slips: [{ v: 8 * V, say: `$${d}$ is the diameter. Use the radius, $${r}$.`, what: "the radius" }, { v: 4 * Math.PI * r * r, say: "That's the surface area. The volume is $\\tfrac{4}{3}\\pi r^3$.", what: "which formula" }, { v: (4 / 3) * Math.PI * r * r, say: `Cube the radius. $${r}^3$ is $${r} \\times ${r} \\times ${r}$.`, what: "cubing the radius" }, { v: 4 * Math.PI * r, say: `$${r}^3$ is $${r} \\times ${r} \\times ${r}$, not $${r} \\times 3$.`, what: "cubing the radius" }, { v: V / 2, say: "That's half a sphere. This one is whole.", what: "which formula" }, { v: 0.75 * 0.75 * V, say: "It's $\\tfrac{4}{3}$, with the $4$ on top.", what: "the four thirds" }],
  }), ball(r, { dia: String(d) }))
}
const CHECK: CheckQ[] = [
  { ...inPi("c-cone", 6, 10), what: "The volume of a cone", like: inPi("c-cone-2", 9, 4) },
  { ...square("c-pyr", 5, 9), what: "The volume of a pyramid", like: square("c-pyr-2", 6, 7) },
  { ...curved("c-side", 8, 15), what: "A curved surface", like: curved("c-side-2", 5, 12) },
  { ...inside("c-ball", 12), what: "The volume of a sphere", like: inside("c-ball-2", 9) },
  { ...half("c-half", 5), what: "The surface of a hemisphere", like: half("c-half-2", 4) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(CONE_ALL), ...practise(CONE_VOL, CONE_VOL2), ...led(SLANTED, SLANTED2), ...practise(TENT, TENT2), ...led(BALL, BALL2)]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
