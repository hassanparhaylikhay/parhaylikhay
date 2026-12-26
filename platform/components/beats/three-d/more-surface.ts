/**
 * Surface area: what the student works out for themselves where the lesson
 * used to say it, and exam questions and the check on the number board, line
 * by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { cylSide } from "../number/cyl-kit"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, areaOf, circleSlips, ending, mens } from "../number/mens-kit"
import { type CheckQ, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { lone, ownWork, root, takeOff, worked } from "../number/pyth-kit"
import { cuboid, cylinder, prism } from "../number/solid-figs"
import { BEATS } from "./beats-surface"
import type { Scene } from "./scene"

const again = (id: string) => BEATS.find(b => b.id === id)!.enter
const still = (S: Scene) => { S.eqFn = null; S.acts = []; S.timers = [] }

export const OWN = rework(BEATS, {
  asks: {
    pairs: { say: "Every face has a twin. How many pairs are there?", options: ["$3$", "$6$", "$2$"], no: ["That's how many faces there are. Count the pairs.", "Look at the colours. The ends are a pair too."], yes: "$3$ pairs. Top and bottom, front and back, and two ends." },
    "w11-strip": { say: "The strip goes once round the trapezium. How wide is it?", options: ["$16$ cm", "$20$ cm", "$8$ cm"], no: ["That's how long the prism is.", "Add all four sides of the trapezium."], yes: "$6 + 5 + 2 + 3 = 16$, so the strip is $16$ cm wide.", hide: still, after: 7000 },
    "peel-w": { say: "The curved face is a rectangle. How wide is it?", options: ["$2\\pi r$", "$2r$", "$\\pi r^2$"], no: ["It was wrapped round the circle, so it's longer than that.", "That's the circle's area. You want a length."], yes: "It's as wide as the circumference, $2\\pi r$.", hide: S => { S.acts = [] }, after: 3400 },
    curved: { say: "So what is the area of the curved face?", options: ["$2\\pi r \\times h$", "$2\\pi r + h$", "$\\pi r^2 \\times h$"], no: ["It's a rectangle. Multiply its two sides.", "That's the volume."], yes: "The curved face is $2\\pi r \\times h$.", hide: again("peel-w") },
    "cyl-total": { say: "Each circle is $\\pi r^2$. What is the total surface area?", options: ["$2\\pi rh + 2\\pi r^2$", "$2\\pi rh + \\pi r^2$"], no: "How many circles are there?", yes: "Two circles and the curved face make $2\\pi rh + 2\\pi r^2$.", hide: S => { S.eqFn = null } },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2022 June, Paper 22, question 4(c)(i): a cuboid. */
const boxWork = (l: number, w: number, h: number): Work => {
  const a = l * w, b = l * h, c = w * h, all = 2 * (a + b + c), n = (v: number) => Number(v.toFixed(3))
  const face = (v: number, name: string, x: number, y: number, fill: string, ask: Step["ask"]): Step => ({ v, name, as: `${x}×${y}`, start: `${x}×`, show: s => geoLit(s, [fill]), ask: ask && { ...ask, show: s => geoLit(s, [fill]) } })
  return mens({
    ways: [[
      face(a, "the top", l, w, "s2", { say: "Start with the top. Which two lengths make it?", right: `$${l}$ and $${w}$`, wrong: [{ t: `$${l}$ and $${h}$`, say: "That's the front. Look at the lit face." }], yes: "Yes. Multiply them." }),
      face(b, "the front", l, h, "front", { say: "Now the front. Which two lengths make it?", right: `$${l}$ and $${h}$`, wrong: [{ t: `$${l}$ and $${w}$`, say: "That's the top. Look at the lit face." }], yes: "Yes. Multiply them." }),
      face(c, "the end", w, h, "s1", { say: "Now the end. Which two lengths make it?", right: `$${w}$ and $${h}$`, wrong: [{ t: `$${l}$ and $${w}$`, say: "That's the top. Look at the lit face." }], yes: "Yes. Multiply them." }),
      { v: all, as: `2×(${n(a)}+${n(b)}+${n(c)})`, start: `2×(${n(a)}+|)`, ask: { say: "You have three faces. How many has a cuboid?", right: "$6$, so each one twice", wrong: [{ t: "$3$, so just add them", say: "What about the bottom, the back and the other end?" }], yes: "Yes, each face has a twin.", show: s => geoLit(s, ["front", "s1", "s2"]) } },
    ], [{ v: all, as: `2×${l}×${w}+2×${l}×${h}+2×${w}×${h}` }]],
    also: [{ v: 2 * a, name: "the top and the bottom" }, { v: 2 * b, name: "the front and the back" }, { v: 2 * c, name: "the two ends" }, { v: 2 * (a + b), name: "four of the faces" }, { v: 2 * (a + c), name: "four of the faces" }, { v: 2 * (b + c), name: "four of the faces" }],
    ops: ["x²"], unit: CM2, end: `Yes, the surface area is $${n(all)}$ cm$^2$.`,
    slips: [{ v: a + b + c, say: "That's three faces. Each one has a twin on the other side.", what: "the faces you can't see" }, { v: l * w * h, say: "That's the volume. This asks for the area of the faces.", what: "area or volume" }, { v: 2 * (a + b) + c, say: "There are two ends. Count both.", what: "the faces you can't see" }, { v: 2 * a + b + c, say: "The front and the end have a twin each too.", what: "the faces you can't see" }, { v: 4 * (l + w + h), say: "That's all the edges. You want the faces.", what: "area or length" }],
  })
}
const SLAB = worked("ex-slab", "Let's do this one together. Drag the box to turn it.", "A cuboid has dimensions $2$ cm by $6$ cm by $22.5$ cm. (i) Calculate the surface area of the cuboid.", boxWork(22.5, 6, 2), cuboid(16, 8, 4, ["22.5", "6", "2"]), { guide: true })
/** Part (ii) of it: a cube with the same surface area. */
const cubeBack = (A: number): Work => ({
  ...mens({
    ways: [[{ v: A / 6, unit: CM2, name: "one face", as: `${A}÷6`, start: `${A}÷`, ask: { say: "All the faces of a cube are the same. How many are there?", right: "$6$", wrong: [{ t: "$4$", say: "Don't forget the top and the bottom." }, { t: "$8$", say: "That's how many corners it has." }], yes: `Yes, so $6x^2 = ${A}$.` } }, { v: Math.sqrt(A / 6), as: `√(${A / 6})`, start: "√(|)", ask: { say: "One face is $x$ by $x$. How do you get $x$?", right: "Take the square root", wrong: [{ t: "Divide by $4$", say: "That's for a perimeter. This is the area of a square." }], yes: "Yes, $x^2$ is one face." } }], [{ v: Math.sqrt(A / 6), as: `√(${A}÷6)` }]],
    tag: "x", ops: ["x²", "sqrt"], end: `Yes, the edge of the cube is $${Math.sqrt(A / 6)}$ cm.`,
    slips: [{ v: Math.cbrt(A), say: `$${A}$ is an area. The cube root is for a volume.`, what: "area or volume" }, { v: Math.sqrt(A), say: "That's all six faces in one square. Divide by $6$ first.", what: "the six faces" }, { v: A / 12, say: "Don't halve it. Take the square root.", what: "the square root" }, { v: A / 4, say: "A cube has $6$ faces.", what: "the six faces" }, { v: Math.sqrt(A / 4), say: "A cube has $6$ faces, not $4$.", what: "the six faces" }, { v: A / 24, say: "That's for a perimeter. One face is a square, so take its square root.", what: "the square root" }],
  }), dp: 2,
})
const cubeFig = (x: number) => cuboid(x, x, x, ["x", "x", "x"])
const CUBE = worked("ex-cube", "Part (ii) of the same question is yours.", "The surface area of the cuboid is $384$ cm$^2$. (ii) A cube of edge $x$ cm has the same surface area as the cuboid. Form an equation in $x$ and solve it to find the length of the edge of the cube.", cubeBack(384), cubeFig(8))
const CUBE2 = worked("ex-cube-2", "Now one like it.", "A cube of edge $x$ cm has a surface area of $294$ cm$^2$. Find the length of the edge of the cube.", cubeBack(294), cubeFig(7))

/** 2016 June, Paper 22, question 11(b): a prism whose ends are equilateral triangles. */
const equi = (a: number, len: number): Work => {
  const h = Math.sqrt(a * a - (a * a) / 4), t = (a * h) / 2, side = a * len, all = 2 * t + 3 * side, sh = h.toFixed(2), st = t.toFixed(2)
  const up = (s: Parameters<typeof geoLit>[0]) => { geoSeg(s, { a: "c", b: "m", dash: true, id: "up" }); geoLit(s, [], [["a", "m", "c"]], true) }
  return mens({
    ways: [[
      takeOff(a, a / 2, { ask: { say: `First its height. It cuts the $${a}$ in half. Which side is it?`, right: "A short side", wrong: [{ t: "The longest side", say: `The sloping $${a}$ is the longest side of the small triangle.` }], yes: "Yes, so take the squares away.", show: up } }),
      root(a * a - (a * a) / 4, { name: "the height of the triangle", unit: CM }),
      { v: t, name: "one end", as: `${a}×${sh}÷2`, start: `${a}×`, show: s => geoLit(s, ["front"]), ask: { say: "Now the area of the triangle. What is it?", right: "Half the base times the height", wrong: [{ t: "The base times the height", say: "That's a rectangle. The triangle is half of it." }], yes: `Yes, with $${a}$ for the base.`, show: s => geoLit(s, ["front"]) } },
      { v: side, name: "one long face", as: `${a}×${len}`, start: `${a}×`, show: s => geoLit(s, ["s1"]), ask: { say: "What shape are the other faces?", right: `Rectangles, $${a}$ by $${len}$`, wrong: [{ t: "Triangles", say: "Only the two ends are triangles." }], yes: "Yes, and they are all the same.", show: s => geoLit(s, ["s0", "s1"]) } },
      { v: all, as: `2×${st}+3×${side}`, start: `2×${st}+`, ask: { say: "Now count the faces. How many of each are there?", right: "$2$ triangles and $3$ rectangles", wrong: [{ t: "$2$ triangles and $4$ rectangles", say: "One rectangle for each side of the triangle." }], yes: "Yes, five faces in all.", show: s => geoLit(s, ["front", "s0", "s1", "s2"]) } },
    ]],
    also: [...lone(a, a / 2), { v: 2 * t, name: "the two ends" }, { v: 3 * side, name: "the three long faces" }, { v: 2 * side, name: "two of the long faces" }], ops: ["x²", "sqrt", "sin"], unit: CM2, end: ending(all, "the total surface area", " cm$^2$"),
    slips: [
      { v: t + 3 * side, say: "There are two ends. Count both.", what: "the faces you can't see" }, { v: 2 * t + 2 * side, say: "The prism stands on a face too. That makes three rectangles.", what: "the faces you can't see" }, { v: 4 * t + 3 * side, say: "A triangle is half of the base times the height.", what: "the half" }, { v: t * len, say: "That's the volume. This asks for the area of the faces.", what: "area or volume" },
      { v: (a * a) / 2, say: `The height isn't $${a}$. That's the sloping side.`, what: "the triangle's height" }, { v: a * a + 3 * side, say: `The height isn't $${a}$. That's the sloping side.`, what: "the triangle's height" }, { v: Math.sqrt(a * a + (a * a) / 4), say: `The sloping $${a}$ is the longest side, so take away.`, what: "adding or subtracting" }, { v: a * a + (a * a) / 4, say: `The sloping $${a}$ is the longest side, so take away.`, what: "adding or subtracting" },
    ],
  })
}
const tent = (a: number, len: number): GeoSpec => prism([[0, 0], [a, 0], [a / 2, (a * Math.sqrt(3)) / 2]], len, { front: { 0: String(a) }, deep: [1, String(len)], more: { m: [a / 2, 0, 0] } })
const TENT = worked("ex-tent", "", "The diagram shows a triangular prism of length $24$ cm. Its cross-section is an equilateral triangle with sides $8$ cm. Calculate the *total* surface area of the prism.", equi(8, 24), tent(8, 24))
const TENT2 = worked("ex-tent-2", "Now one like it.", "A triangular prism has length $15$ cm. Its cross-section is an equilateral triangle with sides $6$ cm. Calculate its total surface area.", equi(6, 15), tent(6, 15))

/** One circle and the curved face: 2012 November, Paper 22, question 7(a)(i), and 2020 June, Paper 22, question 8(b). */
const open = (r: number, h: number, whole: string, circle: string, given: string, bothSay: string): Work => {
  const side = 2 * Math.PI * r * h, base = Math.PI * r * r, all = side + base
  return mens({
    ways: [[cylSide(r, h, { show: s => geoLit(s, ["p0"]) }), { ...areaOf(r), name: circle, unit: CM2, ask: { say: "What else is there, besides the curved face?", right: "One circle", wrong: [{ t: "Two circles", say: bothSay }], yes: "Yes, and its area is $\\pi r^2$." } }, { v: all, as: `${side.toFixed(1)}+${base.toFixed(1)}`, start: `${side.toFixed(1)}+`, ask: { say: "You have both parts. How do you finish?", right: "Add them", wrong: [{ t: "Multiply them", say: "They're two parts of one surface." }], yes: "Yes, add them." } }], [{ v: all, as: `2×π×${r}×${h}+π×${r}²` }]],
    also: [{ v: r, unit: CM, name: "the radius" }, { v: 2 * Math.PI * r, unit: CM, name: "all the way round" }], unit: CM2, end: ending(all, whole, " cm$^2$"),
    slips: [{ v: all + base, say: bothSay, what: "counting the circles" }, { v: 2 * base, say: bothSay, what: "counting the circles" }, { v: base * h, say: "That's the volume. This asks for the area of the outside.", what: "area or volume" }, { v: 2 * side, say: `${given}`, what: "the radius" }, { v: 2 * side + 4 * base, say: `${given}`, what: "the radius" }, { v: side / 2, say: "All the way round is $2\\pi r$.", what: "the circumference" }, ...circleSlips("area", r), ...circleSlips("area", r, 1, side)],
  })
}
const TUB = worked("ex-tub", "", "A cylindrical, open container has a diameter of $21$ cm and height of $8$ cm. (i) Calculate the total external surface area of this container.", open(10.5, 8, "the external surface area", "the base", "The diameter is $21$. The radius is half of it, $10.5$.", "The container is open, so it has no top."), cylinder(10.5, 8, { dia: "21", high: "8" }))
const CAKE = worked("ex-cake", "This one is yours.", "A birthday cake is in the shape of a cylinder with radius $10$ cm and height $7.2$ cm. Its top and its curved surface are covered with chocolate. Calculate the area that is covered with chocolate.", open(10, 7.2, "the area covered with chocolate", "the top", "The radius is $10$ already.", "The bottom has no chocolate on it."), cylinder(10, 7.2, { rad: "10", high: "7.2" }), { made: true })

// ── the check ────────────────────────────────────────────────────────────

const box = (id: string, l: number, w: number, h: number) => ownWork(id, "The diagram shows a cuboid. All the lengths are in centimetres. Work out its surface area.", boxWork(l, w, h), cuboid(l, w, h, [String(l), String(w), String(h)]))
const edge = (id: string, x: number) => ownWork(id, `A cube has a surface area of $${6 * x * x}$ cm$^2$. Work out the length of one edge.`, cubeBack(6 * x * x), cubeFig(x))
const wedge = (id: string, a: number, b: number, len: number) => {
  const c = Math.hypot(a, b), t = (a * b) / 2, round = (a + b + c) * len, all = 2 * t + round
  return ownWork(id, "The cross-section of a prism is a right-angled triangle. All the lengths are in centimetres. Work out its total surface area.", mens({
    ways: [[{ v: t, name: "one end", as: `${a}×${b}÷2`, start: `${a}×`, show: s => geoLit(s, ["front"]), ask: { say: "Start with an end. How do you find the triangle's area?", right: "Half the base times the height", wrong: [{ t: "The base times the height", say: "That's a rectangle. The triangle is half of it." }], yes: "Yes, half of it.", show: s => geoLit(s, ["front"]) } }, { v: round, name: "the three long faces", as: `(${a}+${b}+${c})×${len}`, start: `(${a}+${b}+`, show: s => geoLit(s, ["s0", "s1", "s2"]), ask: { say: "Open the three rectangles into one strip. How wide is it?", right: `$${a} + ${b} + ${c}$`, wrong: [{ t: `$${a} + ${b}$`, say: "There's a sloping face too." }], yes: `Yes, all the way round. It's $${len}$ long.`, show: s => geoLit(s, ["s0", "s1", "s2"]) } }, { v: all, as: `2×${t}+${round}`, start: `2×${t}+`, ask: { say: "How many ends are there?", right: "$2$", wrong: [{ t: "$1$", say: "There's one at the back too." }], yes: "Yes, so two triangles and the strip." } }], [{ v: all, as: `${a}×${b}+(${a}+${b}+${c})×${len}` }]],
    also: [{ v: 2 * t, name: "the two ends" }, { v: a * len, name: "one long face" }, { v: b * len, name: "one long face" }, { v: c * len, name: "one long face" }, { v: a + b + c, unit: CM, name: "all the way round the triangle" }], ops: ["x²"], unit: CM2, end: `Yes, the total surface area is $${all}$ cm$^2$.`,
    slips: [{ v: t + round, say: "There are two ends. Count both.", what: "the faces you can't see" }, { v: 4 * t + round, say: "A triangle is half of the base times the height.", what: "the half" }, { v: t * len, say: "That's the volume. This asks for the area of the faces.", what: "area or volume" }, { v: 2 * t + (a + b) * len, say: "There's a sloping face too.", what: "the faces you can't see" }, { v: 2 * t + (b + c) * len, say: "The prism stands on a face too.", what: "the faces you can't see" }],
  }), prism([[0, 0], [a, 0], [0, b]], len, { front: { 0: String(a), 1: String(c), 2: String(b) }, deep: [1, String(len)], sq: 0 }))
}
const closed = (id: string, r: number, h: number) => {
  const side = 2 * r * h, two = 2 * r * r, P = Math.PI
  return ownWork(id, `A closed cylinder has a radius of $${r}$ cm and a height of $${h}$ cm. Work out its total surface area. Give your answer in terms of $\\pi$.`, mens({
    ways: [[cylSide(r, h, { show: s => geoLit(s, ["p0"]) }), { v: two * P, name: "the two circles", as: `2×π×${r}²`, start: "2×π×", ask: { say: "The cylinder is closed. How many circles does it have?", right: "$2$", wrong: [{ t: "$1$", say: "There's one at the top and one at the bottom." }], yes: "Yes, and each one is $\\pi r^2$." } }, { v: (side + two) * P, as: `${side}π+${two}π`, start: `${side}π+`, ask: { say: "You have all the parts. How do you finish?", right: "Add them", wrong: [{ t: "Multiply them", say: "They're parts of one surface." }], yes: "Yes, add them." } }], [{ v: (side + two) * P, as: `2×π×${r}×${h}+2×π×${r}²` }]],
    also: [{ v: r * r * P, name: "one circle" }], unit: CM2, pi: true, end: `Yes, the total surface area is $${side + two}\\pi$ cm$^2$.`,
    slips: [{ v: (side + r * r) * P, say: "It's closed, so there are two circles.", what: "counting the circles" }, { v: r * r * h * P, say: "That's the volume. This asks for the surface area.", what: "area or volume" }, { v: (side / 2 + two) * P, say: "All the way round is $2\\pi r$.", what: "the circumference" }, { v: (side / 2) * P, say: "All the way round is $2\\pi r$.", what: "the circumference" }],
  }), cylinder(r, h, { rad: String(r), high: String(h) }))
}
const pot = (id: string, d: number, h: number) => ownWork(id, `A cylindrical pot is open at the top. Its diameter is $${d}$ cm and its height is $${h}$ cm. Work out the total area of its outside. Give your answer correct to $3$ significant figures.`, open(d / 2, h, "the area of the outside", "the base", `The diameter is $${d}$. The radius is $${d / 2}$.`, "The pot is open, so it has no top."), cylinder(d / 2, h, { dia: String(d), high: String(h) }))
const CHECK: CheckQ[] = [
  { ...box("c-box", 9, 5, 4), what: "A cuboid", like: box("c-box-2", 8, 6, 3) },
  { ...edge("c-edge", 5), what: "The edge of a cube", like: edge("c-edge-2", 9) },
  { ...wedge("c-wedge", 4, 3, 10), what: "A triangular prism", like: wedge("c-wedge-2", 8, 6, 5) },
  { ...closed("c-closed", 3, 7), what: "A closed cylinder", like: closed("c-closed-2", 5, 4) },
  { ...pot("c-pot", 12, 9), what: "An open cylinder", like: pot("c-pot-2", 18, 10) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(SLAB), ...practise(CUBE, CUBE2), ...led(TENT, TENT2), ...practise({ ...TUB, say: "The next one is yours." }, CAKE)]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
