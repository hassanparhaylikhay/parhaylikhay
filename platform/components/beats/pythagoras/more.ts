/**
 * Pythagoras' theorem: what the student works out for themselves where the
 * lesson used to say it, words for the wrong answers, and exam questions and
 * the check on the number board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import { type GeoSpec, geoAng, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, checkUp, practise } from "../number/open-kit"
import type { Work } from "../number/openwork"
import { addSlips, addUp, lone, longest, ownWork, pyth, root, shorter, takeOff, takeSlips, worked } from "../number/pyth-kit"
import { CHALK, GREEN, ORANGE, PINK } from "../number/scene"
import { BEATS } from "./beats"

const slip = (v: number, say: string) => ({ v, say })
/** Wrong answers for the longest side of a triangle, and for a short side. */
const longWrong = (a: number, b: number, name = "hypotenuse") => {
  const c = Math.sqrt(a * a + b * b)
  return [slip(a + b, "Square them first, then add. Then take the square root."), slip(c * c, `That's the big square. Its side is the ${name}.`), slip(Math.abs(a * a - b * b), "You've subtracted. The hypotenuse is the longest, so add."), slip(Number(Math.sqrt(Math.abs(a * a - b * b)).toFixed(1)), "You've subtracted. The hypotenuse is the longest, so add."), slip((c * c) / 2, `Don't halve $${c * c}$. Take its square root.`), slip(c + 1, `Nearly. What times itself makes $${c * c}$?`), slip(c - 1, `Nearly. What times itself makes $${c * c}$?`)]
}
const shortWrong = (h: number, p: number) => {
  const d = h * h - p * p, r = Math.sqrt(d)
  return [slip(h - p, "Square the sides first, then subtract."), slip(h + p, "Square the sides first, then subtract."), slip(d, "That's its square. Now take the square root."), slip(h * h + p * p, `$${h}$ is the longest side already, so subtract.`), slip(Number(Math.sqrt(h * h + p * p).toFixed(1)), `$${h}$ is the longest side already, so subtract.`), slip(d / 2, `Don't halve $${d}$. Take its square root.`), slip(r + 1, `Nearly. What times itself makes $${d}$?`), slip(r - 1, `Nearly. What times itself makes $${d}$?`)]
}

export const OWN = rework(BEATS, {
  drop: ["same", "root", "grid-points", "must"],
  joins: { join: "rt-name", guess: "add", again: "always", bigger: "too-big", smaller: "too-small" },
  words: { guess: "They add up to $25$, the same as the big one." },
  asks: {
    longest: { say: "Where is the longest side?", options: ["Opposite the right angle", "Next to the right angle"], no: "Read the three lengths.", yes: "The longest side is always opposite the right angle.", hide: S => { S.pulseSegs = new Set(); S.pulse = new Set() } },
    "big-square": { say: "How long is each side of the big square?", options: ["$a + b$", "$a \\times b$", "$c$"], no: "Go along one side from corner to corner.", yes: "Each side of the big square is $a + b$." },
    "gap-c": { say: "The gap in the middle is a square. What is its area?", options: ["$c^2$", "$a^2$", "$4c$"], no: "What is the length of its side?", yes: "Its side is the hypotenuse $c$, so its area is $c^2$." },
    "gaps-ab": { say: "What are the areas of the gaps now?", options: ["$a^2$ and $b^2$", "$c^2$ and $c^2$"], no: "Look at the side of each one.", yes: "Now the gaps are two squares, $a^2$ and $b^2$." },
    "so-equal": { say: "Same big square, same four triangles. What about the gaps?", options: ["They're equal", "The first is bigger"], no: "Take the same four triangles out of the same square.", hide: S => { S.lineTex = null } },
    "only-right": { say: "When do the two small squares make the big one?", options: ["Only at $90^\\circ$", "At any angle"], no: "You've just moved $C$. Did they always match?", yes: "Pythagoras only works in right-angled triangles." },
    "add-squares": { say: "What is the area of the big square?", options: ["$100$", "$14$", "$28$"], no: "Add the two small areas, $36$ and $64$.", yes: "$36 + 64 = 100$. That's the big square.", hide: S => { S.sumVals = null; S.sumFly = null; S.areaText = { AB: () => "?" } } },
    "root-10": { say: "Its area is $100$. So how long is its side?", options: ["$10$", "$50$", "$25$"], no: "What times itself makes $100$?", yes: "It's the *square root* of $100$, because $10 \\times 10 = 100$.", hide: S => { S.segText.AB = () => "?"; S.lineTex = null; S.note = null }, lit: S => { S.note = null } },
    "take-away": { say: "How do you find the area of the missing square?", options: ["Take $36$ from $100$", "Add $36$ and $100$"], no: "The big square is the two small ones together.", yes: "Take the small square from the big one. $100 - 36 = 64$.", hide: S => { S.lineTex = null; S.areaText = { CB: () => "?" } } },
    "root-8": { say: "Its area is $64$. So how long is the missing side?", options: ["$8$", "$32$", "$16$"], no: "What times itself makes $64$?", yes: "It's $\\sqrt{64}$, which is $8$.", hide: S => { S.lineTex = null; S.segText.CB = () => "?" } },
    "grid-legs": { say: "How far across and how far up is it from $A$ to $B$?", options: ["$6$ across, $8$ up", "$7$ across, $10$ up"], no: "Start counting the squares at $A$.", yes: "$6$ across and $8$ up. That makes a right-angled triangle.", hide: S => { S.segs = S.segs.filter(s => s.id === "AB"); S.showPts = ["A", "B"]; S.angles = []; S.segText = {} } },
    "why-not": { say: "Why couldn't you do it?", options: ["$2^2 + 3^2$ isn't $4^2$", "The grid is too small"], no: "There's plenty of room. Square the three sides.", then: "not-equal", yes: "$2^2 + 3^2 = 13$, but $4^2 = 16$." },
  },
  slips: {
    "q-13": longWrong(5, 12), "q-17": longWrong(8, 15), "q-PQR": longWrong(9, 12), "q-AB": longWrong(6, 8),
    "q-12": shortWrong(13, 5), "q-7": shortWrong(25, 24), "q-15": shortWrong(17, 8),
    "q-PT": [slip(16, "That's $PT^2$. Now take the square root."), slip(8, "Don't halve $16$. Take its square root."), slip(84, "$PS$ is the longest side, so subtract."), slip(9.2, "$PS$ is the longest side, so subtract."), slip(49.7, "The area is $PS^2$ already. Don't square it again.")],
    "q-pentagon": [slip(85, "That's the square. Add the triangle too."), slip(21, "That's the triangle. Add the square too."), slip(127, "The triangle is half of $6 \\times 7$."), slip(42, "The triangle is half of $6 \\times 7$. Then add the square."), slip(190, "Square each side by itself, then add."), slip(34, "The square's area is $6^2 + 7^2$, not $6 + 7$.")],
    "q-BC2": [slip(20, "Square them first, then add."), slip(400, "Square each one by itself, then add."), slip(80, "$BC$ is the longest side, so add the squares."), slip(14.4, "That's $BC$. This asks for $BC^2$."), slip(40, "$12^2$ means $12 \\times 12$, not $12 \\times 2$.")],
  },
})

// ── exam questions ───────────────────────────────────────────────────────

/** 2021 June, Paper 22, question 7(a)(ii): a rectangle's diagonal. (The paper prints no figure: this is the sketch to make.) */
const field = (w: number, h: number): GeoSpec => ({ at: { a: [0, 0], b: [w, 0], c: [w, h], d: [0, h] }, segs: [{ a: "a", b: "b", tex: String(w) }, { a: "b", b: "c", tex: String(h) }, { a: "c", b: "d" }, { a: "d", b: "a" }], names: {} })
const across = (w: number, h: number): Work => {
  const W = longest(w, h, "", "the diagonal", "m"), first = W.ways[0]
  first[0] = { ...first[0], ask: { say: "The diagonal cuts it into two triangles. Which side is it?", right: "The longest side", wrong: [{ t: "A short side", say: "It's opposite the right angle at the corner." }], yes: "Yes, so add the squares of the other two.", show: S => { geoSeg(S, { a: "a", b: "c", tex: "?", left: true, col: PINK }); geoAng(S, { id: "abc", right: true }) } } }
  return { ...W, tag: undefined }
}
const J21 = worked("ex-field", "This one is from a past paper. We'll do it together.", "A rectangular field measures $30$ m by $45$ m. Calculate the length of a diagonal.", across(45, 30), field(45, 30), { guide: true })

/** 2025 June, Paper 13, question 13(b): the perimeter of a trapezium. */
const trap = (top: number, base: number, h: number): { spec: GeoSpec; W: Work } => {
  const e = base - top, s = Math.sqrt(e * e + h * h), all = top + base + h + s
  return {
    spec: { at: { a: [0, 0], b: [base, 0], c: [top, h], d: [0, h], f: [top, 0] }, segs: [{ a: "d", b: "a", tex: String(h) }, { a: "d", b: "c", tex: String(top), left: true, par: 1 }, { a: "a", b: "b", tex: String(base), par: 1 }, { a: "c", b: "b" }], angs: [{ id: "bad", right: true }], names: {} },
    W: pyth({
      ways: [[
        { v: e, name: "the triangle's base", as: `${base}−${top}`, start: `${base}−`, ask: { say: "Drop a line from the top. How long is the triangle's base?", right: `$${base} - ${top}$`, wrong: [{ t: `$${base}$`, say: `That's the whole side. $${top}$ of it is under the top.` }], yes: `Yes, what's left past the $${top}$.`, show: S => { geoSeg(S, { a: "c", b: "f", dash: true, tex: String(h), left: true, col: ORANGE }); geoAng(S, { id: "cfb", right: true }) } } },
        addUp(h, e, { ask: { say: "Which side of that triangle is missing?", right: "The longest one", wrong: [{ t: "A short one", say: "The sloping side is opposite the right angle." }], yes: "Yes, so add the squares." } }),
        root(h * h + e * e, { name: "the sloping side", show: S => geoSeg(S, { a: "c", b: "b", tex: String(s), left: true, col: GREEN }) }),
        { v: all, as: `${top}+${h}+${base}+${s}`, start: `${top}+${h}+`, ask: { say: "You have every side now. What is the perimeter?", right: "All four sides added", wrong: [{ t: "The four sides multiplied", say: "The perimeter is how far it is all the way round." }], yes: "Yes, go all the way round." } },
      ], [{ v: e, as: `${base}−${top}` }, { v: s, as: `√(${h}²+${e}²)` }, { v: all, as: `${top}+${h}+${base}+${s}` }]],
      also: lone(h, e), end: `Yes, the perimeter is $${all}$ cm.`,
      slips: [{ v: top + base + h, say: "You've left out the sloping side. Find that first.", what: "the sloping side" }, { v: ((top + base) * h) / 2, say: "That's the area. The perimeter is all the way round.", what: "area or perimeter" }, { v: base * base + h * h, say: `The triangle's base isn't all of $${base}$. Take away $${top}$ first.`, what: "the triangle's base" }, { v: Math.sqrt(base * base + h * h), say: `The triangle's base isn't all of $${base}$. Take away $${top}$ first.`, what: "the triangle's base" }, { v: top + base + h + h + e, say: "The sloping side isn't those two added. Use the squares.", what: "the sloping side" }, ...addSlips(h, e)],
    }),
  }
}
const TRAP = "The diagram shows a trapezium with lengths in centimetres. Work out the perimeter of the trapezium."
const P1 = trap(6, 9, 4), P2 = trap(7, 12, 12)
const J25 = [worked("ex-trapezium", "This one is yours.", TRAP, P1.W, P1.spec), worked("ex-trapezium-2", "Now one like it.", TRAP, P2.W, P2.spec)]

/** 2014 June, Paper 12, question 22: two squares and a right-angled triangle. */
const shape = (c: number, a: number, found: boolean): GeoSpec => {
  const b = Math.sqrt(c * c - a * a)
  return { at: { A: [-b, 0], B: [0, a], C: [a, a], D: [a, 0], E: [0, 0], F: [0, -b], G: [-b, -b] }, segs: [{ a: "A", b: "B", tex: String(c), left: true }, { a: "B", b: "C", tex: String(a), left: true }, { a: "C", b: "D" }, { a: "D", b: "E" }, { a: "E", b: "F" }, { a: "F", b: "G" }, { a: "A", b: "G", ...(found ? { tex: String(b) } : { tex: "?", col: PINK }) }, { a: "A", b: "E", dash: true }, { a: "B", b: "E", dash: true }], angs: [{ id: "AEB", right: true }] }
}
const SHAPE = (c: number, a: number) => `Shape $ABCDEFG$ is made from two squares and a right-angled triangle. $AB = ${c}$ cm and $BC = ${a}$ cm.`
const sideAG = (c: number, a: number): Work => {
  const W = shorter(c, a, "AG"), first = W.ways[0]
  first[0] = { ...first[0], ask: { say: "$BE$ is a side of the big square. So how long is $BE$?", right: `$${a}$ cm`, wrong: [{ t: `$${c}$ cm`, say: `That's $AB$, the longest side of the triangle.` }], yes: `Yes. You have the longest side, so subtract the squares.`, show: S => geoSeg(S, { a: "B", b: "E", dash: true, tex: String(a), left: true, col: ORANGE }) } }
  return W
}
const areaOf = (c: number, a: number): Work => {
  const b = Math.sqrt(c * c - a * a), t = (a * b) / 2, all = a * a + b * b + t, sq = "\\text{ cm}^2"
  return pyth({
    ways: [[
      { v: b * b, unit: sq, name: "the small square", as: `${b}²`, start: `${b}`, ask: { say: "There are three parts. How do you find a square's area?", right: "Its side squared", wrong: [{ t: "Four of its sides", say: "That's its perimeter." }], yes: "Yes. There's a small square and a big one." } },
      { v: a * a, unit: sq, name: "the big square", as: `${a}²`, start: `${a}`, ask: { say: "That's one square. What is the side of the other one?", right: `$${a}$ cm`, wrong: [{ t: `$${c}$ cm`, say: "$AB$ isn't on a square. Look at $BC$." }], yes: "Yes, square that too." } },
      { v: t, unit: sq, name: "the triangle", as: `${b}×${a}÷2`, start: `${b}×${a}`, ask: { say: "Now the triangle. What is its area?", right: "Half the base times the height", wrong: [{ t: "The base times the height", say: "That's a whole rectangle. The triangle is half of it." }], yes: "Yes, half of it." } },
      { v: all, as: `${b * b}+${a * a}+${t}`, start: `${b * b}+`, ask: { say: "You have all three parts. What now?", right: "Add them", wrong: [{ t: "Multiply them", say: "They sit side by side, so put them together." }], yes: "Yes, add all three." } },
    ], [{ v: all, as: `${b}²+${a}²+${b}×${a}÷2` }]],
    also: [{ v: a * a + b * b, unit: sq, name: "the two squares" }], unit: sq, end: `Yes, the total area is $${all}$ cm$^2$.`,
    slips: [{ v: a * a + b * b + a * b, say: "The triangle is only half of that rectangle.", what: "the area of a triangle" }, { v: a * b, say: "That's a whole rectangle. The triangle is half of it.", what: "the area of a triangle" }, { v: a * a + t, say: "You've left out the small square.", what: "all three parts" }, { v: b * b + t, say: "You've left out the big square.", what: "all three parts" }, { v: 4 * a, say: "That's a square's perimeter. Its area is the side squared.", what: "area or perimeter" }, { v: 4 * b, say: "That's a square's perimeter. Square the side for its area.", what: "area or perimeter" }, { v: (a * c) / 2, say: `The triangle's base and height meet at $90^\\circ$. They're $${b}$ and $${a}$.`, what: "the area of a triangle" }],
  })
}
const S14 = [worked("ex-shape", "Now this one, in two parts.", `${SHAPE(15, 12)} (a) Find the length $AG$.`, sideAG(15, 12), shape(15, 12, false)), worked("ex-shape-2", "Now one like it.", `${SHAPE(13, 12)} (a) Find the length $AG$.`, sideAG(13, 12), shape(13, 12, false))]
const S14b = [worked("ex-area", "And the second part.", `${SHAPE(15, 12)} (b) Find the total area of the shape.`, areaOf(15, 12), shape(15, 12, true)), worked("ex-area-2", "Now one like it.", `${SHAPE(13, 12)} (b) Find the total area of the shape.`, areaOf(13, 12), shape(13, 12, true))]

// ── the check ────────────────────────────────────────────────────────────

/** A right-angled triangle with its sides written on: p up, q across. */
const rt = (p: number, q: number, tex: { up?: string; along?: string; far?: string }): GeoSpec => {
  const s = (a: string, b: string, t?: string, left?: boolean) => ({ a, b, tex: t, left, col: t === "x" ? PINK : undefined })
  return { at: { a: [0, p], b: [0, 0], c: [q, 0] }, segs: [s("a", "b", tex.up), s("b", "c", tex.along), s("c", "a", tex.far)], angs: [{ id: "abc", right: true }], names: {} }
}
const LEN = "The diagram shows a right-angled triangle with lengths in centimetres. Work out the value of $x$."
const hyp = (id: string, p: number, q: number, round = false) => ownWork(id, `${LEN}${round ? " Give your answer correct to $3$ significant figures." : ""}`, { ...longest(p, q, "x", "$x$"), unit: "", end: endX(Math.sqrt(p * p + q * q)) }, rt(p, q, { up: String(p), along: String(q), far: "x" }))
const leg = (id: string, h: number, p: number) => ownWork(id, LEN, { ...shorter(h, p, "x", "$x$"), unit: "", end: endX(Math.sqrt(h * h - p * p)) }, rt(p, Math.sqrt(h * h - p * p), { up: String(p), along: "x", far: String(h) }))
const endX = (v: number) => `Yes, $x = ${Number.isInteger(v) ? v : v.toPrecision(3)}$.`
/** Two points, with no figure: how far across, how far up, and then the line between them. */
const points = (id: string, A: Vec, B: Vec) => {
  const w = B[0] - A[0], h = B[1] - A[1], d = Math.sqrt(w * w + h * h), at = (p: Vec) => `(${p[0]}, ${p[1]})`
  return ownWork(id, `$A$ is the point $${at(A)}$ and $B$ is the point $${at(B)}$. Work out the length of $AB$.`, pyth({
    ways: [[{ v: w, name: "how far across", as: `${B[0]}−${A[0]}`, start: `${B[0]}−`, ask: { say: "Make a right-angled triangle. What are its short sides?", right: "How far across, and how far up", wrong: [{ t: "The four coordinates", say: "Those are places. You need how far apart they are." }], yes: "Yes. Take one $x$ from the other, then the same with $y$." } }, { v: h, name: "how far up", as: `${B[1]}−${A[1]}`, start: `${B[1]}−`, ask: { say: "That's how far across. What else do you need?", right: "How far up", wrong: [{ t: "The midpoint", say: "You want the length. The triangle needs its other side." }], yes: "Yes, from the two $y$ values." } }, addUp(w, h), root(w * w + h * h)], [{ v: d, as: `√((${B[0]}−${A[0]})²+(${B[1]}−${A[1]})²)` }], [{ v: w * w, name: "across, squared", as: `(${B[0]}−${A[0]})²` }, { v: d, as: `√((${B[0]}−${A[0]})²+(${B[1]}−${A[1]})²)` }]],
    also: lone(w, h), tag: "AB", unit: "", end: `Yes, $AB$ is $${d}$ units long.`, slips: addSlips(w, h),
  }))
}
/** The height of an isosceles triangle, from its three sides. */
const isos = (id: string, s: number, b: number) => {
  const h = b / 2, v = Math.sqrt(s * s - h * h)
  return ownWork(id, `Triangle $ABC$ is isosceles. $AB = AC = ${s}$ cm and $BC = ${b}$ cm. Work out the height of the triangle.`, pyth({
    ways: [[{ v: h, name: "half of the base", as: `${b}÷2`, start: `${b}÷`, ask: { say: "The height cuts the triangle in two. What does it do to $BC$?", right: "Cuts it in half", wrong: [{ t: "Nothing", say: "The two halves match, so $BC$ is split evenly." }], yes: "Yes, so each half has half of the base.", show: S => geoSeg(S, { a: "M", b: "C", tex: String(h), col: ORANGE }) } }, takeOff(s, h), root(s * s - h * h)], [{ v: h, as: `${b}÷2` }, { v, as: `√(${s}²−${h}²)` }]],
    also: lone(s, h), end: `Yes, the height is $${v}$ cm.`,
    slips: [...[s * s + b * b, Math.abs(s * s - b * b)].flatMap(x => [x, Math.sqrt(x)]).map(x => ({ v: x, say: `$${b}$ is the whole base. The right-angled triangle has half of it.`, what: "half of the base" })), ...takeSlips(s, h)],
  }), { at: { A: [0, v], B: [-h, 0], C: [h, 0], M: [0, 0] }, names: "ABC", segs: [{ a: "A", b: "B", tex: String(s) }, { a: "A", b: "C", tex: String(s), left: true, col: CHALK }, { a: "B", b: "C" }, { a: "A", b: "M", dash: true, tex: "?", col: PINK }], angs: [{ id: "AMC", right: true }] })
}
const CHECK: CheckQ[] = [
  { ...hyp("c-hyp", 10, 24), what: "The longest side", like: hyp("c-hyp-2", 7, 24) },
  { ...leg("c-leg", 29, 20), what: "A short side", like: leg("c-leg-2", 41, 9) },
  { ...hyp("c-round", 6, 11, true), what: "An answer that needs rounding", like: hyp("c-round-2", 5, 8, true) },
  { ...points("c-points", [2, 1], [7, 13]), what: "The length between two points", like: points("c-points-2", [3, 4], [11, 19]) },
  { ...isos("c-height", 17, 16), what: "The height of a triangle", like: isos("c-height-2", 25, 14) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(J21), ...practise(J25[0], J25[1]), ...practise(S14[0], S14[1]), ...practise(S14b[0], S14b[1])]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
