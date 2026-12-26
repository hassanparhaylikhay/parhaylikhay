/**
 * Circles: what the student works out for themselves where the lesson used
 * to say it, and exam questions and the check on the number board, line by
 * line, with π on the keypad.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, M2, areaOf, circleSlips, ending, mens, roundOf } from "../number/mens-kit"
import { type CheckQ, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE, ORANGE, YELLOW } from "../number/scene"
import { BEATS } from "./beats-circles"

const again = (id: string) => BEATS.find(b => b.id === id)!.enter

export const OWN = rework(BEATS, {
  joins: { roll: "unrolled" },
  asks: {
    r: { say: "How many radii make the diameter?", options: ["$2$", "$4$", "$1$"], no: "Each pink part is one radius. Count them.", yes: "Two of them, so $d = 2r$." },
    "three-d": { say: "How many diameters fit along the yellow line?", options: ["Just over $3$", "Exactly $2$", "About $5$"], no: "Look how wide the circle is, next to the line.", yes: "Three fit, with a little left over.", hide: again("unrolled"), after: 6400 },
    "c-pid": { say: "So how do you get the circumference from the diameter?", options: ["$\\pi \\times d$", "$\\pi + d$", "$d \\div \\pi$"], no: "$\\pi$ diameters fit along it. So how long is it?", yes: "Circumference $= \\pi \\times$ diameter.", hide: S => { S.eqFn = null } },
    "c-2pir": { say: "The diameter is two radii. What is $\\pi d$ in terms of $r$?", options: ["$2\\pi r$", "$\\pi r$", "$\\pi r^2$"], no: "Put $2r$ in place of $d$.", yes: "The circumference is also $2\\pi r$.", hide: S => { S.eqFn = null } },
    "track-join": { say: "Put the two curved ends together. What do they make?", options: ["A whole circle", "Half a circle"], no: "Each end is half a circle. There are two of them.", yes: "Together they make a whole circle.", hide: again("track"), after: 4200 },
    more: { say: "Now with more slices. What shape is it getting closer to?", options: ["A rectangle", "A triangle", "A circle"], no: "Look at its top and bottom. Are they getting straighter?", yes: "With more slices, it gets closer to a *rectangle*." },
    "strip-h": { say: "How high is this rectangle?", options: ["A radius, $r$", "A diameter, $d$"], no: "Each slice goes from the centre to the edge.", yes: "Its height is a radius, $r$.", hide: S => { S.freeLabs = S.freeLabs.map(f => ({ ...f, tex: "?" })) } },
    "strip-l": { say: "How long is the bottom edge?", options: ["Half the circumference", "All of the circumference"], no: "Half of the slices have their curved edge along the top.", yes: "Half the circumference, which is $\\pi r$.", hide: S => { S.freeLabs = S.freeLabs.map(f => ({ ...f, tex: "?" })) } },
    "strip-a": { say: "So what is its area?", options: ["$\\pi r^2$", "$2\\pi r$", "$\\pi + r^2$"], no: "Multiply how long it is by how high it is.", yes: "The area is $\\pi r \\times r$, which is $\\pi r^2$.", hide: S => { S.eqFn = null } },
    "in-pi": { say: "The radius is $5$. What is $\\pi r^2$?", options: ["$25\\pi$", "$10\\pi$", "$5\\pi$"], no: "Square the radius. $5^2$ is $5 \\times 5$.", yes: "$25\\pi$. That's the area *in terms of* $\\pi$.", hide: S => { S.eqFn = null } },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const sum = (say = "You have both parts. How do you finish?") => ({ say, right: "Add them", wrong: [{ t: "Multiply them", say: "They sit side by side, so put them together." }], yes: "Yes, add them." })

/** 2014 November, Paper 22, question 5(b): the area inside a running track (its d was found earlier in this lesson, as in part (a)). */
const track = (l: number, d: number): { spec: GeoSpec; W: Work } => {
  const r = d / 2, rect = l * d, round = Math.PI * r * r, all = rect + round
  return {
    spec: {
      at: { a: [0, 0], b: [l, 0], c: [l, d], e: [0, d], p: [0, r], q: [l, r] }, names: {},
      segs: [{ a: "e", b: "c", tex: String(l), left: true }, { a: "a", b: "b" }, { a: "e", b: "a", dash: true, tex: String(d), left: true }, { a: "b", b: "c", dash: true }],
      arcs: [{ id: "l", c: "p", r, from: 90, to: 270 }, { id: "rt", c: "q", r, from: -90, to: 90 }],
      fills: [{ id: "rect", pts: ["a", "b", "c", "e"], col: BLUE, op: 0 }, { id: "e1", sector: { c: "p", r, from: 90, to: 270 }, col: YELLOW, op: 0 }, { id: "e2", sector: { c: "q", r, from: -90, to: 90 }, col: YELLOW, op: 0 }],
    },
    W: mens({
      ways: [[
        { v: rect, name: "the rectangle", as: `${l}×${d}`, start: `${l}×`, ask: { say: "Which shapes make up the region?", right: "A rectangle and one circle", wrong: [{ t: "A rectangle and two circles", say: "Each end is only half a circle." }], yes: "Yes. Let's do the rectangle first.", show: S => geoLit(S, ["rect"]) } },
        { v: r, unit: "\\text{ m}", name: "the radius", as: `${d}÷2`, start: `${d}÷`, ask: { say: `Now the two ends. $${d}$ m is right across. So the radius is?`, right: `Half of $${d}$`, wrong: [{ t: `$${d}$`, say: "That's the diameter. The radius goes half way." }], yes: "Yes, halve it.", show: S => geoLit(S, ["e1", "e2"]) } },
        { ...areaOf(r), name: "the two ends" },
        { v: all, as: `${rect}+${(round).toFixed(1)}`, start: `${rect}+`, ask: { ...sum(), show: S => geoLit(S, ["rect", "e1", "e2"]) } },
      ], [{ v: all, as: `${l}×${d}+π×${r}²` }]],
      also: [{ v: round / 2, name: "one of the ends" }], unit: M2, end: ending(all, "the area", " m$^2$"),
      slips: [{ v: rect + 2 * round, say: "Two halves make one circle, not two.", what: "the two ends" }, { v: 2 * round, say: "Two halves make one circle, not two.", what: "the two ends" }, { v: rect / 2, say: "That's half of the rectangle. You need all of it.", what: "the rectangle" }, { v: 2 * l + 2 * d, say: "That's a way round. The area is length times width.", what: "area or perimeter" }, { v: 4 * l, say: "That's the way round the track. You want the area inside.", what: "area or perimeter" }, ...circleSlips("area", r), ...circleSlips("area", r, 1, rect)],
    }),
  }
}
const N14 = track(100, 63.7)
const TRACK = worked("ex-track", "You found $d$ earlier. Now the area. We'll do it together.", "The diagram shows the perimeter of a $400$ m running track. It consists of a rectangle measuring $100$ m by $d$ metres and two semicircles of diameter $d$ metres. The length of each semicircular arc is $100$ m. (b) Calculate the total area of the region inside the running track.", N14.W, N14.spec, { guide: true })

/** Two parts of one area, the second half a circle, in the form a + bπ. */
const twoParts = (first: Step, r: number, half: Partial<Step>, slips: NonNullable<Work["slips"]>, name: string): Work => {
  const a = first.v, b = (r * r) / 2, all = a + b * Math.PI
  return mens({
    ways: [[first, { v: b * Math.PI, name: "the semicircle", as: `π×${r}²÷2`, start: `π×${r}²`, ...half }, { v: all, as: `${a}+${b}π`, start: `${a}+`, ask: { ...sum(), yes: `Yes. $${a}$ has no $\\pi$, so it stays as two terms.` } }], [{ v: all, as: `${first.as}+π×${r}²÷2` }]],
    also: [{ v: b * 2 * Math.PI, name: "a whole circle" }, { v: r, name: "the radius", unit: CM }], unit: CM2, pi: true, end: `Yes, ${name} is $${a} + ${b}\\pi$ cm$^2$.`,
    slips: [...slips, { v: a + 2 * b * Math.PI, say: "That's a whole circle. This is only half of one.", what: "the semicircle" }, { v: (a + b) * Math.PI, say: `$${a}$ has no $\\pi$ in it, so they can't go together.`, what: "keeping two terms" }, ...circleSlips("area", r, 0.5), ...circleSlips("area", r, 0.5, a)],
  })
}

/** 2011 June, Paper 12, question 6: a right-angled triangle with a semicircle on one side. */
const horn = (id: string, say: string, d: number, b: number) => {
  const t = (d * b) / 2, r = d / 2
  return worked(id, say, `$ABC$ is a right-angled triangle with $AB = ${d}$ cm and $BC = ${b}$ cm. A semicircle of diameter $${d}$ cm is joined to the triangle along $AB$. Find an expression, in the form $a + b\\pi$, for the total area of the shape.`,
    twoParts(
      { v: t, name: "the triangle", as: `${d}×${b}÷2`, start: `${d}×${b}`, ask: { say: "Start with the triangle. How do you find its area?", right: "Half the base times the height", wrong: [{ t: "The base times the height", say: "That's a whole rectangle. The triangle is half of it." }], yes: "Yes, half of it.", show: S => geoLit(S, ["tri"]) } }, r,
      { ask: { say: `The semicircle's diameter is $${d}$ cm. What is its radius?`, right: `$${r}$ cm`, wrong: [{ t: `$${d}$ cm`, say: "That goes right across. The radius is half of it." }], yes: "Yes. The semicircle is half of $\\pi r^2$.", show: S => geoLit(S, ["semi"]) } },
      [{ v: 2 * t, say: "That's a whole rectangle. The triangle is half of it.", what: "the triangle" }, { v: 2 * t + (Math.PI * r * r) / 2, say: "The triangle is only half of the base times the height.", what: "the triangle" }], "the total area"),
    { at: { A: [0, d], B: [0, 0], C: [b, 0], M: [0, r] }, names: "ABC", segs: [{ a: "A", b: "B", dash: true, tex: String(d), left: true }, { a: "B", b: "C", tex: String(b) }, { a: "A", b: "C" }], arcs: [{ id: "arc", c: "M", r, from: 90, to: 270 }], angs: [{ id: "ABC", right: true }], fills: [{ id: "tri", pts: ["A", "B", "C"], col: BLUE, op: 0 }, { id: "semi", sector: { c: "M", r, from: 90, to: 270 }, col: YELLOW, op: 0 }] })
}

/** 2011 June, Paper 11, question 22(a): a window of three squares with a semicircle over them. */
const pane = (id: string, say: string, s: number) => {
  const w = 3 * s, r = w / 2, at: GeoSpec["at"] = { a: [-r, 0], b: [r, 0], c: [r, s], d: [-r, s], m: [0, s], p: [-s / 2, 0], q: [s / 2, 0], g: [-s / 2, s], h: [s / 2, s] }
  for (const [i, t] of [45, 90, 135].entries()) { const u = [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)]; at[`i${i}`] = [(u[0] * s) / 2, s + (u[1] * s) / 2]; at[`o${i}`] = [u[0] * r, s + u[1] * r] }
  const mid = (t: number): [number, number] => [Math.cos((t * Math.PI) / 180) * s, s + Math.sin((t * Math.PI) / 180) * s]
  return worked(id, say, `The diagram shows a window made up of a large semicircle and a rectangle. The large semicircle has $4$ identical sections, $A$, $B$, $C$, $D$, and a small semicircle, $E$. The rectangle has three identical square sections, $F$, $G$ and $H$. The side of each square is $${s}$ cm. Find an expression, in the form $a + b\\pi$, for (a) the area of the whole window.`,
    twoParts(
      { v: w * s, name: "the rectangle", as: `${w}×${s}`, start: `${w}×`, ask: { say: "Three squares side by side. How wide is the window?", right: `$${w}$ cm`, wrong: [{ t: `$${s}$ cm`, say: "That's one square. There are three in a row." }], yes: `Yes, so the rectangle is $${w}$ by $${s}$.`, show: S => geoSeg(S, { a: "a", b: "b", tex: String(w), col: ORANGE }) } }, r,
      { ask: { say: `The big semicircle is $${w}$ cm across. What is its radius?`, right: `$${r}$ cm`, wrong: [{ t: `$${w}$ cm`, say: "That goes right across. The radius is half of it." }], yes: "Yes. The semicircle is half of $\\pi r^2$.", show: S => geoLit(S, ["semi"]) } },
      [{ v: s * s + (Math.PI * r * r) / 2, say: "That's only one of the three squares.", what: "the rectangle" }, { v: (Math.PI * s * s) / 8, say: "That's the small semicircle. Use the big one.", what: "the semicircle" }, { v: w * s + (Math.PI * s * s) / 8, say: "That's the small semicircle. Use the big one.", what: "the semicircle" }], "the area of the window"),
    { at, names: {}, segs: [{ a: "d", b: "a", tex: String(s) }, { a: "a", b: "b" }, { a: "b", b: "c" }, { a: "d", b: "c" }, { a: "p", b: "g" }, { a: "q", b: "h" }, ...[0, 1, 2].map(i => ({ a: `i${i}`, b: `o${i}` }))], arcs: [{ id: "big", c: "m", r, from: 0, to: 180 }, { id: "small", c: "m", r: s / 2, from: 0, to: 180 }], fills: [{ id: "semi", sector: { c: "m", r, from: 0, to: 180 }, col: YELLOW, op: 0 }], words: [...["A", "B", "C", "D"].map((t, i) => ({ id: t, at: mid(157.5 - 45 * i), tex: t })), { id: "E", at: [0, s * 1.22], tex: "E" }, ...["F", "G", "H"].map((t, i) => ({ id: t, at: [(i - 1) * s, s / 2] as [number, number], tex: t }))] },
    { short: `The window is a large semicircle on three squares of side $${s}$ cm. Find an expression, in the form $a + b\\pi$, for (a) the area of the whole window.` })
}

// ── the check ────────────────────────────────────────────────────────────

const ring = (r: number, o: { rad?: string; dia?: string }): GeoSpec => ({ at: { O: [0, 0], a: [-r, 0], b: [r, 0], c: [r * Math.cos(0.7), r * Math.sin(0.7)] }, names: {}, dots: ["O"], segs: o.dia ? [{ a: "a", b: "b", tex: o.dia }] : [{ a: "O", b: "c", tex: o.rad, left: true }], arcs: [{ id: "rim", c: "O", r }] })
const about = (id: string, r: number) => ownWork(id, `A circle has a radius of $${r}$ cm. Work out its circumference. Give your answer in terms of $\\pi$.`, mens({ ways: [[roundOf(r, { name: undefined })]], pi: true, end: `Yes, the circumference is $${2 * r}\\pi$ cm.`, slips: circleSlips("round", r) }), ring(r, { rad: String(r) }))
const back = (id: string, c: number) => ownWork(id, `The circumference of a circle is $${c}$ cm. Work out its diameter. Give your answer correct to $3$ significant figures.`, mens({
  ways: [[{ v: c / Math.PI, as: `${c}÷π`, start: `${c}÷`, ask: { say: `The circumference is $\\pi d$, so $\\pi d = ${c}$. How do you get $d$?`, right: `$${c} \\div \\pi$`, wrong: [{ t: `$${c} \\times \\pi$`, say: "Move the $\\pi$ across, and it divides." }], yes: "Yes, the $\\pi$ comes across dividing." } }]],
  end: ending(c / Math.PI, "the diameter", " cm"), slips: [{ v: c * Math.PI, say: "Move the $\\pi$ across, and it divides.", what: "moving π across" }, { v: c / 2 / Math.PI, say: "That's the radius. This asks for the diameter.", what: "the diameter or the radius" }, { v: (2 * c) / Math.PI, say: "The circumference is $\\pi d$, so just divide by $\\pi$.", what: "moving π across" }, { v: c / 2, say: "Divide by $\\pi$, not by $2$.", what: "moving π across" }, { v: Math.sqrt(c / Math.PI), say: "That's for an area. The circumference is $\\pi d$.", what: "the circumference or the area" }],
}))
const inside = (id: string, d: number) => ownWork(id, `A circle has a diameter of $${d}$ cm. Work out its area. Give your answer in terms of $\\pi$.`, mens({
  ways: [[{ v: d / 2, unit: CM, name: "the radius", as: `${d}÷2`, start: `${d}÷`, ask: { say: `$${d}$ cm is the diameter. What do you need for the area?`, right: "The radius", wrong: [{ t: "The diameter", say: "The area is $\\pi r^2$, and $r$ is the radius." }], yes: "Yes, half of the diameter." } }, areaOf(d / 2, { name: undefined })], [areaOf(d / 2, { name: undefined })]],
  unit: CM2, pi: true, end: `Yes, the area is $${(d / 2) ** 2}\\pi$ cm$^2$.`, slips: [{ v: Math.PI * d, say: "That's the circumference. The area is $\\pi r^2$.", what: "the circumference or the area" }, ...circleSlips("area", d / 2)],
}), ring(d / 2, { dia: String(d) }))
const semi = (id: string, d: number) => ownWork(id, `The diagram shows a semicircle with a diameter of $${d}$ cm. Work out its perimeter. Give your answer in the form $a + b\\pi$.`, mens({
  ways: [[{ v: (Math.PI * d) / 2, name: "the curved edge", as: `π×${d}÷2`, start: `π×${d}`, ask: { say: "The curved edge is half of what?", right: "The circumference", wrong: [{ t: "The area", say: "The perimeter is a length, so use the way round." }], yes: "Yes, half of $\\pi d$.", show: S => geoLit(S, ["arc"]) } }, { v: d + (Math.PI * d) / 2, as: `${d}+${d / 2}π`, start: `${d}+`, ask: { say: "That's the curved edge. What else is on the way round?", right: "The straight edge", wrong: [{ t: "Nothing", say: "Go all the way round the shape with your finger." }], yes: "Yes, add the diameter.", show: S => geoLit(S, ["ab"]) } }], [{ v: d + (Math.PI * d) / 2, as: `π×${d}÷2+${d}` }]],
  also: [{ v: Math.PI * d, name: "a whole circumference" }], pi: true, end: `Yes, the perimeter is $${d} + ${d / 2}\\pi$ cm.`,
  slips: [{ v: d + Math.PI * d, say: "That's a whole circumference. The curved edge is half of it.", what: "the curved edge" }, { v: d / 2 + (Math.PI * d) / 2, say: "The straight edge is all of the diameter.", what: "the straight edge" }, { v: 1.5 * d * Math.PI, say: `$${d}$ has no $\\pi$ in it, so they can't go together.`, what: "keeping two terms" }, { v: (Math.PI * d * d) / 8, say: "That's the area. The perimeter is the way round.", what: "the circumference or the area" }],
}), { at: { a: [-d / 2, 0], b: [d / 2, 0], m: [0, 0] }, names: {}, segs: [{ a: "a", b: "b", tex: String(d) }], arcs: [{ id: "arc", c: "m", r: d / 2, from: 0, to: 180 }] })
const shade = (id: string, s: number) => {
  const r = s / 2, sq = s * s, c = Math.PI * r * r, v = sq - c
  return ownWork(id, `The diagram shows a circle inside a square of side $${s}$ cm. Work out the shaded area. Give your answer correct to $3$ significant figures.`, mens({
    ways: [[{ v: sq, name: "the square", as: `${s}²`, start: `${s}`, ask: { say: "How do you get the shaded part?", right: "The square take away the circle", wrong: [{ t: "The square and the circle added", say: "The circle isn't shaded, so it has to come out." }], yes: "Yes. Find the square first." } }, { ...areaOf(r), name: "the circle", ask: { say: `The circle just fits in the square. What is its radius?`, right: `$${r}$ cm`, wrong: [{ t: `$${s}$ cm`, say: "That's all the way across. The radius is half of it." }], yes: "Yes. Now its area is $\\pi r^2$." } }, { v, as: `${sq}−${c.toFixed(1)}`, start: `${sq}−`, ask: { say: "You have the square and the circle. What now?", right: "Take the circle away", wrong: [{ t: "Add them", say: "The circle isn't shaded, so it comes out." }], yes: "Yes, take it away." } }], [{ v, as: `${s}²−π×${r}²` }]],
    also: [{ v: r, name: "the radius", unit: CM }], unit: CM2, end: ending(v, "the shaded area", " cm$^2$"), slips: [{ v: sq + c, say: "The circle isn't shaded, so take it away.", what: "taking the circle away" }, { v: 4 * s, say: "That's the way round the square. You want its area.", what: "area or perimeter" }, ...circleSlips("area", r), { v: sq - 2 * Math.PI * r, say: "That took away a length. The circle's area is $\\pi r^2$.", what: "the circumference or the area" }],
  }), { at: { a: [-r, -r], b: [r, -r], c: [r, r], d: [-r, r], O: [0, 0] }, names: {}, dots: [], segs: [{ a: "a", b: "b", tex: String(s) }, { a: "b", b: "c" }, { a: "c", b: "d" }, { a: "d", b: "a" }], arcs: [{ id: "rim", c: "O", r }], fills: [{ id: "sq", pts: ["a", "b", "c", "d"], col: BLUE, op: 0.3 }, { id: "hole", sector: { c: "O", r, from: 0, to: 360 }, col: "#0d1216", op: 1, at: 0 }] })
}
const CHECK: CheckQ[] = [
  { ...about("c-round", 7), what: "The circumference", like: about("c-round-2", 9) },
  { ...inside("c-area", 10), what: "The area", like: inside("c-area-2", 14) },
  { ...back("c-back", 50), what: "Working back to the diameter", like: back("c-back-2", 80) },
  { ...semi("c-semi", 10), what: "The perimeter of a semicircle", like: semi("c-semi-2", 14) },
  { ...shade("c-shade", 12), what: "A shaded area", like: shade("c-shade-2", 20) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(TRACK), ...led(horn("ex-horn", "", 6, 9), horn("ex-horn-2", "", 8, 10)), ...practise(pane("ex-window", "This one is from a past paper. It's yours.", 20), pane("ex-window-2", "Now one like it.", 40))]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
