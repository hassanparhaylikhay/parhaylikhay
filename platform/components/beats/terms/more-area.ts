/**
 * Perimeter and area: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number
 * board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, ending, mens } from "../number/mens-kit"
import { type CheckQ, asked, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE, PINK, YELLOW } from "../number/scene"
import { BEATS } from "./beats-area"

export const OWN = rework(BEATS, {
  joins: { count: "rows" },
  asks: {
    "rect-formula": { say: "So how do you get the area of a rectangle?", options: ["length $\\times$ width", "length $+$ width"], no: "$5 + 3$ isn't $15$. What gives $15$?", hide: S => { S.eqFn = null } },
    any: { say: "How much of the rectangle does this triangle fill?", options: ["Half", "A third", "Two thirds"], no: "Turn a copy of each part round. Would they fill the rest?", yes: "Its two parts fill the rest, so it's *half*.", hide: S => { S.acts = []; S.polys = S.polys.filter(p => p.id !== "lc" && p.id !== "rc") }, after: 7200 },
    "tri-formula": { say: "So how do you get the area of a triangle?", options: ["$\\tfrac{1}{2} \\times$ base $\\times$ height", "base $\\times$ height"], no: "That's the whole rectangle. The triangle is half of it.", hide: S => { S.eqFn = null } },
    same: { say: "What happened to the area as you moved it?", options: ["It stayed the same", "It got bigger", "It got smaller"], no: "Did the base change? Did the height?", hide: S => { S.acts = [] }, after: 7000 },
    "pg-rect": { say: "What shape is it now?", options: ["A rectangle", "A trapezium", "A parallelogram"], no: ["It has two pairs of parallel sides.", "Look at its corners. They're all right angles now."], hide: S => { S.eqFn = null; S.freeLabs = [] } },
    "pg-formula": { say: "So how do you get a parallelogram's area?", options: ["base $\\times$ height", "base $\\times$ sloping side"], no: "The rectangle was as high as the dashed line.", hide: S => { S.eqFn = null } },
    "tz-para": { say: "What do the two of them make together?", options: ["A parallelogram", "A rectangle", "A bigger trapezium"], no: ["Its corners aren't right angles.", "Look at its two ends. They're parallel too."], hide: S => { S.polys = S.polys.filter(p => p.id !== "big"); S.flashGood = 0; S.touched = null } },
    "tz-base": { say: "How long is the parallelogram's base?", options: ["$b + a$", "$b$", "$2b$"], no: "It has two parts. Read them both.", hide: S => { S.eqFn = null } },
    "tz-formula": { say: "So what is the area of one trapezium?", options: ["$\\tfrac{1}{2}(a + b) \\times h$", "$(a + b) \\times h$"], no: "That's both of them. One is half of that.", hide: S => { S.eqFn = null } },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const LETTERS = Object.fromEntries([..."ABCDEFGPQRSTUV"].map(c => [c, c]))
const named = (s: string) => Object.fromEntries([...s].map(c => [c, LETTERS[c]]))
const AREA: NonNullable<Work["slips"]>[number]["what"] = "area or perimeter"

/** An L: `w` along the bottom and `h` up the left, its arm `a` wide on top and the step `s` down. */
const ellFig = (w: number, h: number, a: number, s: number, t: { arm?: boolean; step?: boolean; low?: boolean; ledge?: boolean }): GeoSpec => ({
  at: { a: [0, 0], b: [w, 0], c: [w, h - s], d: [a, h - s], e: [a, h], f: [0, h] }, names: {},
  segs: [{ a: "a", b: "b", tex: String(w), id: "ab" }, { a: "b", b: "c", id: "bc", ...(t.low ? { tex: String(h - s) } : {}) }, { a: "c", b: "d", id: "cd", ...(t.ledge ? { tex: String(w - a) } : {}) }, { a: "d", b: "e", id: "de", ...(t.step ? { tex: String(s) } : {}) }, { a: "e", b: "f", id: "ef", ...(t.arm ? { tex: String(a) } : {}) }, { a: "f", b: "a", tex: String(h), id: "fa" }],
})

/** 2012 November, Paper 12, question 3(a): the way round an L-shaped piece of card. */
const roundEll = (w: number, h: number, a: number, s: number): Work => {
  const ledge = w - a, low = h - s, all = 2 * (w + h)
  return mens({
    ways: [[
      { v: ledge, name: "the side across the middle", as: `${w}−${a}`, start: `${w}−`, ask: { say: "Two sides have no number. How long is the middle one?", right: `$${w} - ${a}$`, wrong: [{ t: `$${a}$`, say: `The top is $${a}$, and this side goes on from there to $${w}$.` }], yes: "Yes. With the top, it's as long as the bottom.", show: S => geoSeg(S, { a: "c", b: "d", col: YELLOW, id: "cd" }) }, show: S => geoSeg(S, { a: "c", b: "d", tex: String(ledge), col: PINK, id: "cd" }) },
      { v: low, name: "the side on the right", as: `${h}−${s}`, start: `${h}−`, ask: { say: "Now the side on the right. How long is that?", right: `$${h} - ${s}$`, wrong: [{ t: `$${h}$`, say: "It doesn't go all the way to the top." }], yes: "Yes. With the step, it's as long as the left side.", show: S => geoSeg(S, { a: "b", b: "c", col: YELLOW, id: "bc" }) }, show: S => geoSeg(S, { a: "b", b: "c", tex: String(low), col: PINK, id: "bc" }) },
      { v: all, as: `${w}+${low}+${ledge}+${s}+${a}+${h}`, start: `${w}+`, ask: { say: "You have all six sides. What do you do with them?", right: "Add them all", wrong: [{ t: "Multiply two of them", say: "That's for an area. A perimeter goes all the way round." }], yes: "Yes, go all the way round." } },
    ], [{ v: all, as: `2×(${w}+${h})` }]],
    also: [{ v: w + h, name: "half way round" }], end: `Yes, the perimeter is $${all}$ cm.`,
    slips: [{ v: w + h + a + s, say: "Two sides have no number on them. Find those first.", what: "the missing sides" }, { v: all - ledge, say: "One side is still missing. Go all the way round.", what: "the missing sides" }, { v: all - low, say: "One side is still missing. Go all the way round.", what: "the missing sides" }, { v: w * h, say: "That's an area. The perimeter goes all the way round.", what: AREA }, { v: w * h - ledge * s, say: "That's the area. The perimeter goes all the way round.", what: AREA }],
  })
}
const CARD = worked("ex-card", "Let's do this one together.", "The diagram shows an $L$-shaped piece of card. The measurements are in centimetres and all the angles are right-angles. (a) Calculate the perimeter of this card.", roundEll(9, 8, 3, 4), ellFig(9, 8, 3, 4, { arm: true, step: true }), { guide: true })

/** 2017 June, Paper 11, question 2(a): a shape with a gap cut into its top. */
const gapWork = (w: number, h: number, g: number): Work => {
  const all = 2 * (w + h) + 2 * g
  return mens({
    ways: [[
      { v: 2 * w, name: "all the sides going across", as: `${w}+${w}`, start: `${w}+`, ask: { say: "Add the pieces along the top. What do they make?", right: `$${w}$`, wrong: [{ t: `Less than $${w}$`, say: "The gap's bottom is as wide as the missing piece." }], yes: `Yes, $${w}$. The bottom edges make $${w}$ too.`, show: S => geoSeg(S, { a: "c", b: "d", col: YELLOW, id: "cd" }) } },
      { v: 2 * h + 2 * g, name: "all the sides going up and down", as: `${h}+${h}+${g}+${g}`, start: `${h}+${h}+`, ask: { say: `Now up and down. The left ones make $${h}$ too. What else?`, right: "Both sides of the gap", wrong: [{ t: "Nothing else", say: "Look at the gap. You go down into it and up again." }], yes: `Yes, and each of them is $${g}$.`, show: S => { geoSeg(S, { a: "b", b: "c", col: YELLOW, id: "bc" }); geoSeg(S, { a: "d", b: "e", col: YELLOW, id: "de" }) } } },
      { v: all, as: `${2 * w}+${2 * h + 2 * g}`, start: `${2 * w}+`, ask: { say: "You have both. How do you finish?", right: "Add them", wrong: [{ t: "Multiply them", say: "That's for an area. This is the way round." }], yes: "Yes, that's all the way round." } },
    ], [{ v: all, as: `${w}+${w}+${h}+${h}+${g}+${g}` }]],
    also: [{ v: 2 * (w + h), name: "without the sides of the gap" }, { v: 2 * h }, { v: 2 * g }, { v: w + h }], end: `Yes, the perimeter is $${all}$ cm.`,
    slips: [{ v: 2 * (w + h) + g, say: "The gap has two sides. Add both.", what: "the sides of the gap" }, { v: w + h + g, say: "Those are only the numbers on it. Go round every side.", what: "the missing sides" }, { v: w * h, say: "That's an area. The perimeter goes all the way round.", what: AREA }, { v: 2 * (w + h) - 2 * g, say: "The gap makes the way round longer. Add its sides.", what: "the sides of the gap" }],
  })
}
const gapFig = (w: number, h: number, g: number): GeoSpec => {
  const x = w * 0.25, y = w * 0.49, d = h * 0.2
  return {
    at: { a: [0, h], b: [x, h], c: [x, h - g], d: [y, h - g], e: [y, h], f: [w, h], g: [w, 0], i: [y, 0], j: [y, d], k: [0, d], n: [y + w * 0.05, h], m: [y + w * 0.05, h - g] }, names: {},
    segs: [{ a: "a", b: "b" }, { a: "b", b: "c", id: "bc" }, { a: "c", b: "d", id: "cd" }, { a: "d", b: "e", id: "de" }, { a: "e", b: "f" }, { a: "f", b: "g" }, { a: "g", b: "i" }, { a: "i", b: "j" }, { a: "j", b: "k" }, { a: "k", b: "a" }, { a: "a", b: "f", tex: String(w), dim: 14, left: true, only: true, id: "wide" }, { a: "f", b: "g", tex: String(h), dim: 14, left: true, only: true, id: "high" }, { a: "e", b: "d", tex: String(g), dim: 12, left: true, only: true, id: "gap" }],
  }
}
const GAP = worked("ex-gap", "Now a perimeter.", "Find the perimeter of the shape below. All the angles are right angles. All the lengths are in centimetres.", gapWork(6, 4, 1), gapFig(6, 4, 1))
const GAP2 = worked("ex-gap-2", "Now one like it.", "Find the perimeter of this shape. All the angles are right angles. All the lengths are in centimetres.", gapWork(9, 6, 2), gapFig(9, 6, 2))

/** 2021 June, Paper 11, question 7: the height of a trapezium from its area. */
const trapBack = (a: number, b: number, A: number): Work => {
  const h = (2 * A) / (a + b), half = (a + b) / 2
  return mens({
    ways: [[
      { v: half, unit: "", name: "half of $a + b$", as: `(${a}+${b})÷2`, start: `(${a}+${b})`, ask: { say: "What is the area of a trapezium?", right: "$\\tfrac{1}{2}(a + b) \\times h$", wrong: [{ t: "$(a + b) \\times h$", say: "That's the parallelogram that two of them make." }], yes: "Yes. Work out the $\\tfrac{1}{2}(a + b)$ part first." } },
      { v: h, as: `${A}÷${half}`, start: `${A}÷`, ask: { say: `So $${half} \\times h = ${A}$. Move the $${half}$ across. What does it do?`, right: `It divides $${A}$`, wrong: [{ t: `It multiplies $${A}$`, say: "It multiplies $h$ now, so across the $=$ it does the opposite." }], yes: "Yes, it was multiplying, so now it divides." }, show: S => geoSeg(S, { a: "m", b: "n", tex: String(h), col: PINK, dash: true, id: "h", left: true }) },
    ], [{ v: a + b, unit: "", name: "$a + b$", as: `${a}+${b}` }, { v: 2 * A, unit: CM2, name: "twice the area", as: `${A}×2` }, { v: h, as: `${2 * A}÷${a + b}` }]],
    tag: "h", end: `Yes, $h$ is $${h}$.`,
    slips: [{ v: A / (a + b), say: "Don't forget the $\\tfrac{1}{2}$ in the formula.", what: "the half" }, { v: A / (2 * (a + b)), say: "The $\\tfrac{1}{2}$ is on the other side. Moved across, it doubles.", what: "the half" }, { v: A * half, say: "The $h$ is what you're after. Divide the area.", what: "working backwards" }, { v: A * (a + b), say: "The $h$ is what you're after. Divide the area.", what: "working backwards" }, { v: A / (a * b), say: "The formula adds the parallel sides.", what: "the formula" }, { v: (2 * A) / (a * b), say: "The formula adds the parallel sides.", what: "the formula" }],
  })
}
const trapFig = (a: number, b: number, h: number, t: string, names = ""): GeoSpec => {
  const x = (b - a) * 0.3, m = x + a * 0.24
  return {
    at: { A: [x, h], B: [x + a, h], C: [b, 0], D: [0, 0], m: [m, h], n: [m, 0] }, names: named(names),
    segs: [{ a: "A", b: "B", tex: String(a), left: true, par: 1 }, { a: "B", b: "C" }, { a: "D", b: "C", tex: String(b), par: 1 }, { a: "D", b: "A" }, { a: "m", b: "n", tex: t, dash: true, id: "h", left: true }],
    angs: [{ id: "mnC", right: true }],
  }
}
const HIGH = worked("ex-high", "Here the area is given.", "The diagram shows trapezium $ABCD$. $AB = 7$ cm and $DC = 10$ cm. The area of $ABCD$ is $85$ cm$^2$. The perpendicular height of the trapezium is $h$ cm. Find the value of $h$.", trapBack(7, 10, 85), trapFig(7, 10, 4.6, "h", "ABCD"))
const HIGH2 = worked("ex-high-2", "Now one like it.", "The diagram shows a trapezium with an area of $90$ cm$^2$. Its height is $h$ cm. All the lengths are in centimetres. Find the value of $h$.", trapBack(6, 14, 90), trapFig(6, 14, 6, "h"))

/** 2020 June, Paper 11, question 8: a square and a rectangle with the same area, side by side. */
const twin = (q: number, w: number): Work => {
  const A = q * q, l = A / w, tail = l - q, all = 2 * (q + w) + 2 * l
  return mens({
    ways: [[
      { v: A, unit: CM2, name: "the square's area", as: `${q}×${q}`, start: `${q}×`, ask: { say: "The two areas are equal. Which one can you work out?", right: "The square's", wrong: [{ t: "The rectangle's", say: "You only know its width so far." }], yes: `Yes, its sides are all $${q}$.`, show: S => geoLit(S, ["sq"]) } },
      { v: l, name: "$RS$", as: `${A}÷${w}`, start: `${A}÷`, ask: { say: `The rectangle's area is $${A}$ too, and it is $${w}$ wide. How long is it?`, right: `$${A} \\div ${w}$`, wrong: [{ t: `$${A} \\times ${w}$`, say: "Length times width makes the area. Go backwards from it." }], yes: "Yes, divide the area by the width.", show: S => geoLit(S, ["rec"]) }, show: S => geoSeg(S, { a: "S", b: "R", tex: String(l), col: PINK, id: "rs" }) },
      { v: tail, name: "$TU$", as: `${l}−${q}`, start: `${l}−`, ask: { say: "$TU$ is the part below the square. How long is it?", right: `$${l} - ${q}$`, wrong: [{ t: `$${q}$`, say: "That's $QU$, the part beside the square." }], yes: "Yes, take off the part beside the square.", show: S => geoSeg(S, { a: "U", b: "T", col: YELLOW, id: "tu" }) }, show: S => geoSeg(S, { a: "U", b: "T", tex: String(tail), col: PINK, id: "tu" }) },
      { v: all, as: `${q + w}+${l}+${w}+${tail}+${q}+${q}`, start: `${q + w}+`, ask: { say: "Start at $P$ and go round. Is $QU$ part of the perimeter?", right: "No, it's inside", wrong: [{ t: "Yes", say: "It's where the two shapes meet, inside the shape." }], yes: "Right. $PR$ comes first, all along the top." } },
    ], [{ v: all, as: `2×(${q + w}+${l})` }]],
    also: [{ v: q + w, name: "$PR$" }], end: `Yes, the perimeter is $${all}$ cm.`,
    slips: [{ v: 4 * q + 2 * (l + w), say: "$QU$ is inside the shape. Only go round the outside.", what: "the outside only" }, { v: all + q, say: "$QU$ is inside the shape. Leave it out.", what: "the outside only" }, { v: all - tail, say: "One side is missing. How long is $TU$?", what: "the missing sides" }, { v: 2 * A, say: "That's the area of the whole shape. This asks for the perimeter.", what: AREA }, { v: 2 * (l + w), say: "That goes round the rectangle only.", what: "the outside only" }, { v: 4 * q, say: "That's round the square. First find how long the rectangle is.", what: "what to find first" }],
  })
}
const twinFig = (q: number, w: number, tall = (q * q) / w): GeoSpec => ({
  at: { V: [0, tall - q], U: [q, tall - q], P: [0, tall], Q: [q, tall], R: [q + w, tall], T: [q, 0], S: [q + w, 0] }, names: named("PQRSTUV"),
  segs: [{ a: "P", b: "Q" }, { a: "Q", b: "R" }, { a: "V", b: "U" }, { a: "P", b: "V", tex: String(q) }, { a: "Q", b: "U" }, { a: "U", b: "T", id: "tu" }, { a: "S", b: "R", id: "rs" }, { a: "T", b: "S", tex: String(w) }],
  fills: [{ id: "sq", pts: ["V", "U", "Q", "P"], col: BLUE, op: 0 }, { id: "rec", pts: ["T", "S", "R", "Q"], col: YELLOW, op: 0 }],
})
const TWIN = worked("ex-twin", "", "$PQUV$ is a square with side $6$ cm. $QRST$ is a rectangle with width $4$ cm. The area of the square is equal to the area of the rectangle. Work out the perimeter of the shape $PRSTUV$.", twin(6, 4), twinFig(6, 4))
const TWIN2 = worked("ex-twin-2", "Now one like it.", "$PQUV$ is a square with side $6$ cm. $QRST$ is a rectangle with width $3$ cm. Their areas are equal. Work out the perimeter of the shape $PRSTUV$.", twin(6, 3), twinFig(6, 3, 10.4))

/** 2014 June, Paper 12, question 22(b): two squares and a right-angled triangle between them. */
const patch = (a: number, b: number, c: number): Work => {
  const A = b * b, B = a * a, T = (a * b) / 2, all = A + B + T, slant = `$${c}$ is the sloping side. Use the two at right angles.`
  return mens({
    ways: [[
      { v: A, name: "the big square", as: `${b}×${b}`, start: `${b}×`, ask: { say: "What will you do with a shape like this?", right: "Find each part's area, then add", wrong: [{ t: "Multiply two of its lengths", say: "That works for a rectangle, and this isn't one." }], yes: "Yes. Let's start with the big square.", show: S => geoLit(S, ["big"]) } },
      { v: B, name: "the small square", as: `${a}×${a}`, start: `${a}×`, ask: { say: "Now the small square. How long is its side?", right: `$${a}$ cm`, wrong: [{ t: `$${b}$ cm`, say: "That's the big square's side." }], yes: "Yes, that's $AG$.", show: S => geoLit(S, ["small"]) } },
      { v: T, name: "the triangle", as: `${a}×${b}÷2`, start: `${a}×`, ask: { say: "Now the triangle. How long are its base and its height?", right: `$${a}$ cm and $${b}$ cm`, wrong: [{ t: `$${c}$ cm and $${b}$ cm`, say: "The height is at right angles to the base, not sloping." }], yes: "Yes. They're sides of the two squares. Then take half.", show: S => geoLit(S, ["tri"]) } },
      { v: all, as: `${A}+${B}+${T}`, start: `${A}+`, ask: { say: "You have all three parts. How do you finish?", right: "Add them", wrong: [{ t: "Multiply them", say: "They sit side by side, so put them together." }], yes: "Yes, add them." } },
    ], [{ v: all, as: `${b}²+${a}²+${a}×${b}÷2` }]],
    also: [{ v: A + B, name: "the two squares" }], unit: CM2, end: `Yes, the total area is $${all}$ cm$^2$.`,
    slips: [{ v: a * b, say: "That's a whole rectangle. The triangle is half of it.", what: "the half" }, { v: A + B + a * b, say: "The triangle is half of $" + `${a} \\times ${b}` + "$.", what: "the half" }, { v: (c * b) / 2, say: slant, what: "the triangle's height" }, { v: A + B + (c * b) / 2, say: slant, what: "the triangle's height" }, { v: (c * a) / 2, say: slant, what: "the triangle's height" }, { v: A + B + (c * a) / 2, say: slant, what: "the triangle's height" }, { v: 4 * b, say: "That's the way round. The area is side times side.", what: AREA }, { v: 4 * a, say: "That's the way round. The area is side times side.", what: AREA }],
  })
}
const patchFig = (a: number, b: number, c: number): GeoSpec => ({
  at: { A: [0, a], B: [a, a + b], C: [a + b, a + b], D: [a + b, a], E: [a, a], F: [a, 0], G: [0, 0] }, names: named("ABCDEFG"),
  segs: [{ a: "A", b: "B", tex: String(c), left: true }, { a: "B", b: "C", tex: String(b), left: true }, { a: "C", b: "D" }, { a: "D", b: "E" }, { a: "E", b: "F" }, { a: "F", b: "G" }, { a: "A", b: "G", tex: String(a), id: "ag" }, { a: "A", b: "E", dash: true }, { a: "B", b: "E", dash: true }],
  fills: [{ id: "big", pts: ["E", "D", "C", "B"], col: BLUE, op: 0 }, { id: "small", pts: ["G", "F", "E", "A"], col: YELLOW, op: 0 }, { id: "tri", pts: ["A", "E", "B"], col: PINK, op: 0 }],
})
const PATCH = worked("ex-patch", "", "Shape $ABCDEFG$ is made from two squares and a right-angled triangle. $AB = 15$ cm and $BC = 12$ cm. (b) Find the total area of the shape.", patch(9, 12, 15), patchFig(9, 12, 15))
const PATCH2 = worked("ex-patch-2", "Now one like it.", "Shape $ABCDEFG$ is made from two squares and a right-angled triangle. $AB = 10$ cm, $BC = 8$ cm and $AG = 6$ cm. Find the total area of the shape.", patch(6, 8, 10), patchFig(6, 8, 10))

// ── the check ────────────────────────────────────────────────────────────

const HALVE = "A triangle is half of that. Divide by $2$."
const triangle = (id: string, b: number, h: number, x: number, side: string) => {
  const s = Number(side), up = `$${side}$ is a sloping side. Use the height, $${h}$.`
  return ownWork(id, "All the lengths are in centimetres. Work out the area of the triangle.", mens({
    ways: [[{ v: (b * h) / 2, as: `${b}×${h}÷2`, start: `${b}×`, ask: { say: "Which length is the height?", right: `$${h}$`, wrong: [{ t: `$${side}$`, say: "That's sloping. The height is at right angles to the base." }], yes: "Yes. Then it's $\\tfrac{1}{2} \\times$ base $\\times$ height." } }]],
    also: [{ v: b / 2, name: "half the base", unit: CM }, { v: h / 2, name: "half the height", unit: CM }], unit: CM2, end: ending((b * h) / 2, "the area", " cm$^2$"),
    slips: [{ v: b * h, say: HALVE, what: "the half" }, { v: (b * s) / 2, say: up, what: "the triangle's height" }, { v: b * s, say: up, what: "the triangle's height" }, { v: (b + h) / 2, say: "Multiply the base and the height. Don't add them.", what: "the formula" }],
  }), { at: { a: [0, 0], b: [b, 0], t: [x, h], f: [x, 0] }, names: {}, segs: [{ a: "a", b: "b", tex: String(b) }, { a: "b", b: "t", tex: side }, { a: "a", b: "t" }, { a: "t", b: "f", tex: String(h), dash: true, left: true }], angs: [{ id: "bft", right: true }] })
}
const leaning = (id: string, b: number, h: number, x: number, side: number) => ownWork(id, "All the lengths are in centimetres. Work out the area of the parallelogram.", mens({
  ways: [[{ v: b * h, as: `${b}×${h}`, start: `${b}×`, ask: { say: "What do you multiply the base by?", right: "The height", wrong: [{ t: "The sloping side", say: "Slide the end across. It becomes a rectangle." }], yes: "Yes, base times height." } }]],
  unit: CM2, end: `Yes, the area is $${b * h}$ cm$^2$.`,
  slips: [{ v: b * side, say: `$${side}$ is the sloping side. Use the height, $${h}$.`, what: "the parallelogram's height" }, { v: (b * h) / 2, say: "Half is for a triangle. This is the whole of base times height.", what: "the half" }, { v: 2 * (b + side), say: "That's the perimeter. The area is base times height.", what: AREA }],
}), { at: { a: [0, 0], b: [b, 0], c: [b + x, h], d: [x, h], f: [x, 0] }, names: {}, segs: [{ a: "a", b: "b", tex: String(b) }, { a: "b", b: "c", tex: String(side) }, { a: "d", b: "c" }, { a: "a", b: "d" }, { a: "d", b: "f", tex: String(h), dash: true, left: true }], angs: [{ id: "bfd", right: true }] })
const trap = (id: string, a: number, b: number, h: number) => {
  const A = ((a + b) * h) / 2
  return ownWork(id, "All the lengths are in centimetres. Work out the area of the trapezium.", mens({
    ways: [[{ v: A, as: `(${a}+${b})×${h}÷2`, start: `(${a}+${b})×`, ask: { say: "What is the area of a trapezium?", right: "$\\tfrac{1}{2}(a + b) \\times h$", wrong: [{ t: "$\\tfrac{1}{2} \\times a \\times b \\times h$", say: "The two parallel sides are added." }], yes: "Yes, half of the two sides added, times the height." } }]],
    also: [{ v: a + b, name: "$a + b$", unit: "" }, { v: (a + b) / 2, name: "half of $a + b$", unit: "" }, { v: a * h }, { v: ((b - a) * h) / 2 }], unit: CM2, end: `Yes, the area is $${A}$ cm$^2$.`,
    slips: [{ v: 2 * A, say: "That's two of them, a whole parallelogram. Halve it.", what: "the half" }, { v: a * b * h, say: "The parallel sides are added, not multiplied.", what: "the formula" }, { v: (a * b * h) / 2, say: "The parallel sides are added, not multiplied.", what: "the formula" }, { v: a + (b * h) / 2, say: "Add the two parallel sides first, in brackets.", what: "the formula" }, { v: b * h, say: "That's a rectangle on the long side. It's too big.", what: "the formula" }],
  }), trapFig(a, b, h, String(h)))
}
const triBack = (id: string, A: number, b: number) => {
  const h = (2 * A) / b
  return ownWork(id, `The area of the triangle is $${A}$ cm$^2$, and its base is $${b}$ cm. Work out its height, $h$ cm.`, mens({
    ways: [[{ v: 2 * A, unit: CM2, name: "twice the area", as: `${A}×2`, start: `${A}×`, ask: { say: "It is half of a rectangle. What is the rectangle's area?", right: `$${A} \\times 2$`, wrong: [{ t: `$${A} \\div 2$`, say: "The rectangle is bigger than the triangle." }], yes: "Yes, twice the triangle's." } }, { v: h, as: `${2 * A}÷${b}`, start: `${2 * A}÷`, ask: { say: `So $${b} \\times h = ${2 * A}$. What do you do now?`, right: `Divide by $${b}$`, wrong: [{ t: `Take away $${b}$`, say: `The $${b}$ multiplies $h$, so it divides on the other side.` }], yes: "Yes, that leaves the height." } }], [{ v: b / 2, name: "half the base", as: `${b}÷2` }, { v: h, as: `${A}÷${b / 2}` }]],
    tag: "h", end: `Yes, the height is $${h}$ cm.`,
    slips: [{ v: A / b, say: "Don't forget the $\\tfrac{1}{2}$ in the formula.", what: "the half" }, { v: A / (2 * b), say: "The $\\tfrac{1}{2}$ is on the other side. Moved across, it doubles.", what: "the half" }, { v: A * b, say: "You know the area already. Go backwards from it.", what: "working backwards" }, { v: (A * b) / 2, say: "You know the area already. Go backwards from it.", what: "working backwards" }],
  }), { at: { a: [0, 0], b: [b, 0], t: [b * 0.36, h], f: [b * 0.36, 0] }, names: {}, segs: [{ a: "a", b: "b", tex: String(b) }, { a: "b", b: "t" }, { a: "a", b: "t" }, { a: "t", b: "f", tex: "h", dash: true, left: true }], angs: [{ id: "bft", right: true }] })
}
const ell = (id: string, w: number, h: number, a: number, s: number) => {
  const low = h - s, ledge = w - a, A = w * low, B = a * s, all = A + B, side = (v: number, name: string, as: string): Step => ({ v, unit: CM, name, as })
  return ownWork(id, "All the lengths are in centimetres and all the angles are right angles. Work out the area of the shape.", mens({
    ways: [[
      { v: A, name: "the bottom part", as: `${w}×${low}`, start: `${w}×`, ask: { say: "How will you split the shape?", right: "Into two rectangles", wrong: [{ t: "It doesn't need splitting", say: "Length times width only works for one rectangle." }], yes: "Yes. Start with the long one along the bottom." } },
      side(s, "how high the top part is", `${h}−${low}`), { v: B, name: "the top part", as: `${a}×${s}`, start: `${a}×`, ask: { say: "Now the part on top. How high is it?", right: `$${h} - ${low}$`, wrong: [{ t: `$${h}$`, say: "That's the whole height. The bottom part is done already." }], yes: `Yes, $${s}$ high and $${a}$ wide.` } },
      { v: all, as: `${A}+${B}`, start: `${A}+`, ask: { say: "How do you finish?", right: "Add the two parts", wrong: [{ t: "Multiply them", say: "They sit together, so add them." }], yes: "Yes, add them." } },
    ], [{ v: a * h, name: "the tall part", as: `${a}×${h}` }, { v: ledge * low, name: "the rest", as: `${ledge}×${low}` }, { v: all, as: `${a * h}+${ledge * low}` }], [{ v: w * h, name: "the whole rectangle round it", as: `${w}×${h}` }, { v: ledge * s, name: "the piece that is missing", as: `${ledge}×${s}` }, { v: all, as: `${w * h}−${ledge * s}` }]],
    also: [{ v: ledge, unit: CM, name: "the side across the middle" }], unit: CM2, end: `Yes, the area is $${all}$ cm$^2$.`,
    slips: [{ v: a * h + w * low, say: "The corner is counted twice. Split it so the parts don't overlap.", what: "splitting the shape" }, { v: a * low, say: "That's only the corner where the two parts would overlap.", what: "splitting the shape" }, { v: 2 * (w + h), say: "That's the perimeter. This asks for the area.", what: AREA }],
  }), ellFig(w, h, a, s, { arm: true, low: true }))
}
const CHECK: CheckQ[] = [
  { ...triangle("c-tri", 10, 6, 3, "9.2"), what: "The area of a triangle", like: triangle("c-tri-2", 12, 5, 4, "9.4") },
  { ...leaning("c-lean", 9, 4, 3, 5), what: "The area of a parallelogram", like: leaning("c-lean-2", 7, 8, 6, 10) },
  { ...trap("c-trap", 5, 11, 6), what: "The area of a trapezium", like: trap("c-trap-2", 4, 9, 6) },
  { ...triBack("c-back", 42, 12), what: "A height from the area", like: triBack("c-back-2", 40, 16) },
  { ...ell("c-ell", 10, 7, 4, 4), what: "A shape made of rectangles", like: ell("c-ell-2", 12, 9, 5, 6) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...asked(CARD), ...practise(GAP, GAP2), ...practise(HIGH, HIGH2), ...led(TWIN, TWIN2), ...led(PATCH, PATCH2, "$AG$ is $9$ cm, from part (a). We'll do (b) together.")]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
