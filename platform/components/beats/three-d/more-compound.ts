/**
 * Compound solids: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number
 * board, line by line.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { cylSide, cylVol, cylVolSlips } from "../number/cyl-kit"
import { type GeoSpec, geoLit } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM, CM2, ending, mens } from "../number/mens-kit"
import { type CheckQ, checkUp, led, practise } from "../number/open-kit"
import type { Step, Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE, YELLOW } from "../number/scene"
import { along, coneTip, standing, touching, tower } from "../number/solid-figs"
import { tipped } from "../number/turn"
import { CM3, type Slips, VOL, coneVol } from "../number/solid-kit"
import { BEATS } from "./beats-compound"
import type { Scene } from "./scene"

const quiet = (S: Scene) => { S.acts = []; S.timers = [] }

export const OWN = rework(BEATS, {
  asks: {
    "s25-parts": { say: "How do you get the volume of the whole solid?", options: ["Add the two volumes", "Multiply them", "Take one from the other"], no: ["They sit one on top of the other. Put them together.", "Nothing is cut out of it. Put the parts together."], yes: "Its volume is the cone's volume plus the hemisphere's.", hide: quiet, after: 5200 },
    "s25-join": { say: "Each part has a flat circle. Can you see them from outside?", options: ["No, they're inside", "Yes, both of them"], no: "That's where the two parts are joined.", yes: "The two flat circles meet inside the solid.", hide: quiet, after: 6400 },
    "s25-out": { say: "So what is on the outside of this solid?", options: ["Two curved surfaces", "Two curved surfaces and a circle"], no: "The circles are hidden inside, where the parts join.", yes: "The outside is just the two curved surfaces.", hide: quiet, after: 5200 },
    "w24c-out": { say: "Which flat circle is on the outside this time?", options: ["The base of the cylinder", "The base of the cone", "None of them"], no: ["The cone's base sits on the cylinder, so it's hidden.", "What does the solid stand on?"], yes: "The outside is two curved surfaces and the base.", hide: quiet, after: 5600 },
    "frus-xy": { say: "The small cone is the same shape. $XY = 3$ and $AC = 9$. How big is it?", options: ["It's a third of the size", "It's half the size"], no: "How many $3$s make $9$?", yes: "Every length on it is a third of the big cone's." },
  },
})

// ── exam questions ───────────────────────────────────────────────────────

const P = Math.PI
const n1 = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1))
const ADD: Step["ask"] = { say: "You have both parts. How do you finish?", right: "Add them", wrong: [{ t: "Take one from the other", say: "Nothing is cut out. They're joined together." }], yes: "Yes, put the two parts together." }
const HALF: Slips[number]["say"] = "That's a whole sphere. This is only half of one."

/** Half a ball's volume. */
const halfBall = (r: number, o: Partial<Step> = {}): Step => ({
  v: (2 / 3) * P * r ** 3, unit: CM3, name: "the hemisphere", as: `2÷3×π×${r}^{3}`, start: "2÷3×π×",
  ask: { say: "A sphere is $\\tfrac{4}{3}\\pi r^3$. So what is a hemisphere?", right: "$\\tfrac{2}{3}\\pi r^3$", wrong: [{ t: "$\\tfrac{4}{3}\\pi r^3$", say: "That's a whole sphere. A hemisphere is half of it." }], yes: "Yes, half of the sphere." }, ...o,
})
/** Two parts added, whatever they are. */
const joined = (a: Step, b: Step, slips: Slips, o: Partial<Work> = {}, last: Partial<Step> = {}): Work => {
  const all = a.v + b.v
  return mens({ ways: [[a, b, { v: all, as: `${n1(a.v)}+${n1(b.v)}`, start: `${n1(a.v)}+`, ask: ADD, ...last }], [{ v: all, as: `${a.as}+${b.as}` }]], ops: VOL, unit: CM3, end: ending(all, "the volume", " cm$^3$"), slips, ...o })
}

/** 2019 November, Paper 21, question 4(a): a gate post, a cone on a cylinder. */
const post = (d: number, h: number, c: number, name: string): Work => {
  const r = d / 2, V = P * r * r * h, K = (P * r * r * c) / 3
  return joined(
    { ...cylVol(r, h, { name: "the cylinder", show: s => geoLit(s, ["p0"]) }), ask: { say: `Start with the cylinder. It is $${d}$ cm across. What is its radius?`, right: `$${r}$ cm`, wrong: [{ t: `$${d}$ cm`, say: "That goes right across. The radius is half of it." }], yes: "Yes. Now its volume is $\\pi r^2 h$.", show: s => geoLit(s, ["p0"]) } },
    { ...coneVol(r, c, { name: "the cone", unit: CM3, show: s => geoLit(s, ["p1"]) }), ask: { say: "Now the cone on top. Which formula is it?", right: "$\\tfrac{1}{3}\\pi r^2 h$", wrong: [{ t: "$\\pi r^2 h$", say: "That's a cylinder. A cone is a third of it." }], yes: `Yes, with a height of $${c}$.`, show: s => geoLit(s, ["p1"]) } },
    [{ v: 4 * V, say: `$${d}$ is the diameter. The radius is $${r}$.`, what: "the radius" }, { v: 4 * K, say: `$${d}$ is the diameter. The radius is $${r}$.`, what: "the radius" }, { v: 4 * (V + K), say: `$${d}$ is the diameter. The radius is $${r}$.`, what: "the radius" }, { v: 3 * K, say: "That's a cylinder. A cone is a third of it.", what: "the third" }, { v: V + 3 * K, say: "The cone is a third of a cylinder.", what: "the third" }, { v: V - K, say: "The cone sits on top, so add it.", what: "adding the parts" }, ...cylVolSlips(r, h)],
    { also: [{ v: r, unit: CM, name: "the radius" }, { v: P * r * r, unit: CM2, name: "the circle" }], end: ending(V + K, name, " cm$^3$") }, { v: V + K, as: `${n1(V)}+${n1(K)}` })
}
const postFig = (d: number, h: number, c: number, t: [string, string, string], tall = 1): GeoSpec => tower([{ kind: "cylinder", r: d / 2, h: h * tall }, { kind: "cone", r: d / 2, h: c * tall }], { high: [[0, 1, t[1]], [1, 2, t[2]]], dia: [0, t[0]] })
const POST = worked("ex-post", "Let's do this one together. Drag the post to tip it.", "The diagram shows a gate post. It is made in the shape of a cylinder with a cone on top. The cylinder and the cone each have diameter $8$ cm. The height of the cylinder is $95$ cm and the height of the cone is $15$ cm. (a) Calculate the volume of the gate post.", post(8, 95, 15, "the volume"), tower([{ kind: "cylinder", r: 4, h: 19 }, { kind: "cone", r: 4, h: 7 }], { high: [[0, 1, "95"], [1, 2, "15"]], dia: [0, "8"] }), { guide: true, short: "The post is a cylinder with a cone on top, both $8$ cm across. (a) Calculate the volume of the gate post." })

/** 2018 November, Paper 21, question 9(a)(ii): a lamp, a hemisphere on a cylinder. */
const lamp = (r: number, H: number, name: string): Work => {
  const h = H - r, side = 2 * P * r * h, top = 2 * P * r * r, all = side + top
  return joined(
    { ...cylSide(r, h, { show: s => geoLit(s, ["p0"]) }), name: "the cylinder's curved face" },
    { v: top, unit: CM2, name: "the hemisphere", as: `2×π×${r}²`, start: "2×π×", show: s => geoLit(s, ["p1"]), ask: { say: "A sphere's surface is $4\\pi r^2$. How much of that is here?", right: "Half of it, $2\\pi r^2$", wrong: [{ t: "All of it, $4\\pi r^2$", say: "This is only half of a sphere." }], yes: "Yes, half of it.", show: s => geoLit(s, ["p1"]) } },
    [{ v: 2 * P * r * H, say: `$${H}$ is the whole height. Take off the hemisphere's height, $${r}$.`, what: "the cylinder's height" }, { v: 2 * P * r * H + top, say: `$${H}$ is the whole height. Take off the hemisphere's height, $${r}$.`, what: "the cylinder's height" }, { v: 2 * top, say: HALF, what: "half of the sphere" }, { v: side + 2 * top, say: HALF, what: "half of the sphere" }, { v: all + P * r * r, say: "This asks for the curved part only. Leave out the base.", what: "which faces to count" }, { v: P * r * r * h, say: "That's a volume. This asks for the surface.", what: "area or volume" }, { v: side / 2, say: "All the way round is $2\\pi r$.", what: "the circumference" }, { v: H - 2 * r, say: `The hemisphere is only $${r}$ cm high.`, what: "the cylinder's height" }],
    { also: [{ v: h, unit: CM, name: "the cylinder's height" }, { v: 2 * P * r, unit: CM, name: "all the way round" }], ops: ["x²", "π"], unit: CM2, end: ending(all, name, " cm$^2$") }, { v: all, as: `${n1(side)}+${n1(top)}` })
}
/** (the first step finds the cylinder's height, which the question does not give) */
const lampWork = (r: number, H: number, name: string): Work => {
  const W = lamp(r, H, name), h = H - r
  return { ...W, ways: [[{ v: h, unit: CM, name: "the cylinder's height", as: `${H}−${r}`, start: `${H}−`, ask: { say: `The whole height is $${H}$ cm. How high is the hemisphere?`, right: `$${r}$ cm, its radius`, wrong: [{ t: `$${2 * r}$ cm`, say: "That's a whole sphere. Only half of one is on top." }], yes: "Yes. The rest is the cylinder.", show: s => geoLit(s, ["p1"]) } }, ...W.ways[0]], ...W.ways], also: W.also?.slice(1) }
}
const lampFig = (r: number, H: number, t: [string, string], tall = 1) => tower([{ kind: "cylinder", r, h: (H - r) * tall }, { kind: "dome", r, h: r }], { high: [[0, 2, t[1]]], rad: [0, t[0]] })
const LAMP = worked("ex-lamp", "", "The diagram shows lamp $A$. It is made in the shape of a cylinder with a hemisphere on top. The radius of the hemisphere and the radius of the cylinder are both $3$ cm. The total height of the lamp is $24$ cm. (ii) Calculate the curved surface area of lamp $A$.", lampWork(3, 24, "the curved surface area"), lampFig(3, 24, ["3", "24"], 0.6), { short: "The lamp is a cylinder with a hemisphere on top, both of radius $3$ cm. (ii) Calculate the curved surface area of lamp $A$." })
const LAMP2 = worked("ex-lamp-2", "Now one like it.", "A bollard is a cylinder with a hemisphere on top, both of radius $6$ cm. The total height is $40$ cm. Calculate its curved surface area.", lampWork(6, 40, "the curved surface area"), lampFig(6, 40, ["6", "40"], 0.7))

/** 2016 June, Paper 11, question 14: a cone cut out of a hemisphere. */
const scooped = (r: number, h: number): Work => {
  const a = (2 / 3) * r ** 3, b = (r * r * h) / 3, k = a - b
  return mens({
    ways: [[halfBall(r, { show: s => geoLit(s, ["curved"]) }), { ...coneVol(r, h, { name: "the cone", unit: CM3, show: s => geoLit(s, ["hole"]) }), ask: { say: "Now the cone that was cut out. Which formula is it?", right: "$\\tfrac{1}{3}\\pi r^2 h$", wrong: [{ t: "$\\pi r^2 h$", say: "That's a cylinder. A cone is a third of it." }], yes: "Yes, a third of its cylinder.", show: s => geoLit(s, ["hole"]) } }, { v: k * P, as: `${a}π−${b}π`, start: `${a}π−`, ask: { say: "The cone is removed. What do you do with its volume?", right: "Take it away", wrong: [{ t: "Add it", say: "That wood is gone, so it has to come off." }], yes: "Yes, take the cone from the hemisphere." } }], [{ v: k * P, as: `2÷3×π×${r}^{3}−1÷3×π×${r}²×${h}` }]],
    ops: VOL, unit: CM3, pi: true, end: `Yes, the volume is $${k}\\pi$ cm$^3$, so $k = ${k}$.`,
    slips: [{ v: (a + b) * P, say: "The cone was cut out, so take it away.", what: "adding or taking away" }, { v: 2 * a * P, say: HALF, what: "half of the sphere" }, { v: (2 * a - b) * P, say: HALF, what: "half of the sphere" }, { v: 3 * b * P, say: "That's a cylinder. A cone is a third of it.", what: "the third" }, { v: (a - 3 * b) * P, say: "The cone is a third of a cylinder.", what: "the third" }, { v: k, say: "The question has $k\\pi$. Keep the $\\pi$ in your line.", what: "the π" }],
  })
}
const scoopFig = (r: number, deep: number): GeoSpec => tipped(({ flat: FLAT, tall }) => {
  const h = deep * tall
  const at: GeoSpec["at"] = {}, curved = [...along(at, "w", 0, r, 180, 360, 1), ...along(at, "e", 0, r, 360, 180, FLAT)]
  const k = touching(r, h, FLAT), hole = ["t", ...along(at, "k", 0, r, 180 + k.t, 360 - k.t, FLAT)]
  return {
    at: { ...at, o: [0, 0], a: [-k.x, -k.y], b: [k.x, -k.y], t: [0, -h], p: [0, FLAT * r], q: [r, FLAT * r], g: [-r, -h], w: [-r, 0] }, names: {}, dots: [],
    segs: [{ a: "p", b: "q", tex: String(r), dim: 12, left: true, id: "rad" }, { a: "a", b: "t", dash: true }, { a: "b", b: "t", dash: true }, { a: "w", b: "g", tex: String(deep), dim: 14, id: "high" }],
    arcs: [{ id: "top", c: "o", r, flat: FLAT }, { id: "under", c: "o", r, from: 180, to: 360 }],
    fills: [{ id: "curved", pts: curved, col: BLUE, op: 0 }, { id: "hole", pts: hole, col: YELLOW, op: 0.12 }],
  }
}, coneTip(r, deep))
const SCOOP = worked("ex-scoop", "", "A cone is removed from a solid wooden hemisphere of radius $3$ cm. The cone has radius $3$ cm and height $2$ cm. The volume of wood remaining is $k\\pi$ cm$^3$. Find $k$.", scooped(3, 2), scoopFig(3, 2))
const SCOOP2 = worked("ex-scoop-2", "Now one like it.", "A cone is removed from a solid hemisphere of radius $6$ cm. The cone has radius $6$ cm and height $4$ cm. The volume remaining is $k\\pi$ cm$^3$. Find $k$.", scooped(6, 4), scoopFig(6, 4))

/** 2023 November, Paper 22, question 10(a)(i): a small cone removed from a similar big one. */
const nested = (d: number, H: number, h: number): Work => {
  const R = d / 2, r = (R * h) / H, a = (R * R * H) / 3, b = (r * r * h) / 3
  return mens({
    ways: [[
      { ...coneVol(R, H, { name: "the large cone", unit: CM3 }), ask: { say: `The large cone first. It is $${d}$ cm across. What is its radius?`, right: `$${R}$ cm`, wrong: [{ t: `$${d}$ cm`, say: "That goes right across. The radius is half of it." }], yes: "Yes. Its volume is $\\tfrac{1}{3}\\pi r^2 h$." } },
      { v: r, unit: CM, name: "the small cone's radius", as: `${R}×${h}÷${H}`, start: `${R}×`, ask: { say: "The cones are similar. How do you get the smaller radius?", right: `Multiply $${R}$ by $\\tfrac{${h}}{${H}}$`, wrong: [{ t: `Take $${H - h}$ from $${R}$`, say: "Similar shapes are multiplied by a scale factor." }], yes: "Yes, by the same factor as the heights." } },
      { ...coneVol(r, h, { name: "the small cone", unit: CM3 }) },
      { v: (a - b) * P, as: `${a}π−${b}π`, start: `${a}π−`, ask: { say: "The small cone is removed. How do you finish?", right: "Take it away", wrong: [{ t: "Add it", say: "It isn't there any more." }], yes: "Yes, large take away small." } },
    ]],
    ops: VOL, unit: CM3, pi: true, end: `Yes, the volume of the solid is $${a - b}\\pi$ cm$^3$.`,
    slips: [{ v: 4 * a * P, say: `$${d}$ is the diameter. The radius is $${R}$.`, what: "the radius" }, { v: 3 * a * P, say: "That's a cylinder. A cone is a third of it.", what: "the third" }, { v: 3 * b * P, say: "That's a cylinder. A cone is a third of it.", what: "the third" }, { v: (a + b) * P, say: "The small cone was removed, so take it away.", what: "adding or taking away" }, { v: ((R * R * h) / 3) * P, say: "The small cone has a smaller radius. Find that first.", what: "the small radius" }, { v: a * P - ((R * R * h) / 3) * P, say: "The small cone has a smaller radius. Find that first.", what: "the small radius" }, { v: (d * h) / H, say: "That's the small cone's diameter. Halve it.", what: "the radius" }, { v: R - (H - h), say: "Similar shapes are multiplied, so use a scale factor.", what: "the small radius" }],
  })
}
const nestFig = (d: number, big: number, small: number): GeoSpec => tipped(({ flat: FLAT, tall }) => {
  const R = d / 2, H = big * tall, h = small * tall, r = (R * h) / H, k = touching(R, H, FLAT), m = touching(r, h, FLAT)
  return {
    at: { o: [0, 0], a: [-R, 0], b: [R, 0], t: [0, -H], c: [-m.x, -m.y], e: [m.x, -m.y], u: [0, -h], x: [-k.x, -k.y], z: [k.x, -k.y], l: [-R, FLAT * R], q: [R, FLAT * R], g: [R, -H] }, names: {},
    segs: [{ a: "l", b: "q", tex: String(d), dim: 12, left: true, id: "dia" }, { a: "x", b: "t" }, { a: "z", b: "t" }, { a: "c", b: "u", dash: true }, { a: "e", b: "u", dash: true }, { a: "b", b: "g", tex: String(big), dim: 14, left: true, id: "high" }],
    arcs: [{ id: "rim", c: "o", r: R, flat: FLAT }, { id: "hole", c: "o", r, flat: FLAT }],
  }
}, coneTip(d / 2, big))
const NEST = worked("ex-nest", "This one is from a past paper. It's yours.", "A solid is formed from a large cone with a small cone removed from the centre. The small cone is mathematically similar to the large cone. The height of the large cone is $21$ cm and the diameter of the top is $18$ cm. The height of the small cone is $14$ cm. (i) Show that the volume of the solid is $399\\pi$ cm$^3$.", nested(18, 21, 14), nestFig(18, 21, 14), { read: "Here's a longer one. Read it first.", short: "A small similar cone, $14$ cm high, is removed from the large cone. (i) Show that the volume of the solid is $399\\pi$ cm$^3$." })
const NEST2 = worked("ex-nest-2", "Now one like it.", "A small cone is removed from a similar large cone. The large cone is $15$ cm high and $20$ cm across the top. The small cone is $6$ cm high. Work out the volume of the solid in terms of $\\pi$.", nested(20, 15, 6), nestFig(20, 15, 6))

// ── the check ────────────────────────────────────────────────────────────

const bullet = (id: string, r: number, h: number) => ownWork(id, `A solid is a cylinder with a hemisphere on top. Both have a radius of $${r}$ cm, and the cylinder is $${h}$ cm high. Work out its volume. Give your answer in terms of $\\pi$.`, { ...joined(
  { ...cylVol(r, h, { name: "the cylinder", show: s => geoLit(s, ["p0"]) }) }, halfBall(r, { show: s => geoLit(s, ["p1"]) }),
  [{ v: (4 / 3) * P * r ** 3, say: HALF, what: "half of the sphere" }, { v: P * r * r * h + (4 / 3) * P * r ** 3, say: HALF, what: "half of the sphere" }, ...cylVolSlips(r, h)],
  { also: [{ v: P * r * r, unit: CM2, name: "the circle" }] }, { as: `${r * r * h}π+${(2 * r ** 3) / 3}π`, start: `${r * r * h}π+` }), pi: true, end: `Yes, the volume is $${r * r * h + (2 * r ** 3) / 3}\\pi$ cm$^3$.` }, tower([{ kind: "cylinder", r, h }, { kind: "dome", r, h: r }], { high: [[0, 1, String(h)]], rad: [0, String(r)] }))
const pencil = (id: string, d: number, h: number, c: number) => ownWork(id, `A solid is a cylinder with a cone on top. Both have a diameter of $${d}$ cm. Work out its volume. Give your answer correct to $3$ significant figures.`, post(d, h, c, "the volume"), postFig(d, h, c, [String(d), String(h), String(c)]))
/** A cone on a hemisphere: only the two curved surfaces are outside. */
const buoy = (id: string, r: number, l: number) => {
  const a = r * l, b = 2 * r * r, h = Math.sqrt(l * l - r * r)
  return ownWork(id, `A cone is joined to a hemisphere. Both have a radius of $${r}$ cm, and the cone's slant height is $${l}$ cm. Work out the total surface area of the solid. Give your answer in terms of $\\pi$.`, mens({
    ways: [[{ v: a * P, name: "the cone's curved surface", as: `π×${r}×${l}`, start: `π×${r}×`, show: s => geoLit(s, ["p1"]), ask: { say: "What is on the outside of this solid?", right: "Two curved surfaces", wrong: [{ t: "Two curved surfaces and a circle", say: "The circle is hidden where the parts join." }], yes: "Yes. The cone's is $\\pi r l$.", show: s => geoLit(s, ["p0", "p1"]) } }, { v: b * P, name: "the hemisphere's curved surface", as: `2×π×${r}²`, start: "2×π×", show: s => geoLit(s, ["p0"]), ask: { say: "Now the hemisphere. What is half of $4\\pi r^2$?", right: "$2\\pi r^2$", wrong: [{ t: "$4\\pi r^2$", say: "That's a whole sphere." }], yes: "Yes, half of it.", show: s => geoLit(s, ["p0"]) } }, { v: (a + b) * P, as: `${a}π+${b}π`, start: `${a}π+`, ask: ADD }], [{ v: (a + b) * P, as: `π×${r}×${l}+2×π×${r}²` }]],
    unit: CM2, pi: true, end: `Yes, the total surface area is $${a + b}\\pi$ cm$^2$.`,
    slips: [{ v: (a + b + r * r) * P, say: "The circle is hidden where the parts join. Leave it out.", what: "which faces to count" }, { v: (a + b + 2 * r * r) * P, say: "The circles are hidden where the parts join. Leave them out.", what: "which faces to count" }, { v: 2 * b * P, say: HALF, what: "half of the sphere" }, { v: (a + 2 * b) * P, say: HALF, what: "half of the sphere" }],
  }), tower([{ kind: "bowl", r, h: r }, { kind: "cone", r, h }], { slant: [1, String(l)], rad: [1, String(r)] }))
}
/** The top cut off a cone. */
const bucket = (id: string, R: number, H: number, r: number, h: number) => {
  const a = (R * R * H) / 3, b = (r * r * h) / 3
  return ownWork(id, `A cone has a radius of $${R}$ cm and a height of $${H}$ cm. A small cone of radius $${r}$ cm and height $${h}$ cm is cut off its top. Work out the volume that is left. Give your answer in terms of $\\pi$.`, mens({
    ways: [[{ ...coneVol(R, H, { name: "the whole cone", unit: CM3 }), ask: { say: "What do you start with?", right: "The whole cone", wrong: [{ t: "Only the bottom part", say: "That shape has no formula. Start from the whole cone." }], yes: "Yes. Its volume is $\\tfrac{1}{3}\\pi r^2 h$." } }, coneVol(r, h, { name: "the small cone", unit: CM3 }), { v: (a - b) * P, as: `${a}π−${b}π`, start: `${a}π−`, ask: { say: "The small cone is cut off. How do you finish?", right: "Take it away", wrong: [{ t: "Add it", say: "It isn't there any more." }], yes: "Yes, whole take away small." } }], [{ v: (a - b) * P, as: `1÷3×π×${R}²×${H}−1÷3×π×${r}²×${h}` }]],
    ops: VOL, unit: CM3, pi: true, end: `Yes, the volume left is $${a - b}\\pi$ cm$^3$.`,
    slips: [{ v: (a + b) * P, say: "The small cone was cut off, so take it away.", what: "adding or taking away" }, { v: 3 * a * P, say: "That's a cylinder. A cone is a third of it.", what: "the third" }, { v: 3 * b * P, say: "That's a cylinder. A cone is a third of it.", what: "the third" }, { v: 3 * (a - b) * P, say: "Cones are a third of a cylinder.", what: "the third" }, { v: ((R * R * (H - h)) / 3) * P, say: "What's left isn't a cone. Take the small cone from the whole one.", what: "what is left" }],
  }), tipped(({ flat: FLAT, tall }) => { const T = H * tall, M = (H - h) * tall, k = touching(R, T, FLAT), u = touching(r, T - M, FLAT); return { at: { o: [0, 0], a: [-k.x, k.y], b: [k.x, k.y], t: [0, T], m: [0, M], c: [-u.x, M + u.y], e: [u.x, M + u.y], p: [0, -FLAT * R], q: [R, -FLAT * R], g: [R, T], n: [R, 0] }, names: {}, segs: [{ a: "a", b: "c" }, { a: "b", b: "e" }, { a: "c", b: "t", dash: true }, { a: "e", b: "t", dash: true }, { a: "p", b: "q", tex: String(R), dim: 11, id: "rad" }, { a: "g", b: "n", tex: String(H), dim: 14, left: true, id: "high" }], arcs: [{ id: "f", c: "o", r: R, from: 180, to: 360, flat: FLAT }, { id: "k", c: "o", r: R, from: 0, to: 180, flat: FLAT, dash: true }, { id: "cut", c: "m", r, flat: FLAT }] } }, coneTip(R, H)))
}
/** A cylinder with a hole through it. */
const pipe = (id: string, R: number, r: number, h: number) => ownWork(id, `A cylinder of radius $${R}$ cm and height $${h}$ cm has a hole of radius $${r}$ cm through its middle. Work out the volume of the solid. Give your answer correct to $3$ significant figures.`, mens({
  ways: [[cylVol(R, h, { name: "the large cylinder" }), cylVol(r, h, { name: "the hole", ask: { say: "The hole goes all the way through. What shape is it?", right: "A cylinder too", wrong: [{ t: "A circle", say: "That's only its top. How deep is it?" }], yes: `Yes, with a radius of $${r}$.` } }), { v: P * (R * R - r * r) * h, as: `${n1(P * R * R * h)}−${n1(P * r * r * h)}`, start: `${n1(P * R * R * h)}−`, ask: { say: "How do you finish?", right: "Take the hole away", wrong: [{ t: "Add the hole", say: "There's nothing in the hole." }], yes: "Yes, take it away." } }], [{ v: P * R * R - P * r * r, unit: CM2, name: "the ring on top", as: `π×${R}²−π×${r}²` }, { v: P * (R * R - r * r) * h, as: `(π×${R}²−π×${r}²)×${h}` }]],
  unit: CM3, end: ending(P * (R * R - r * r) * h, "the volume", " cm$^3$"), slips: [{ v: P * (R * R + r * r) * h, say: "There's nothing in the hole, so take it away.", what: "adding or taking away" }, { v: P * (R - r) ** 2 * h, say: "Square each radius first, then subtract.", what: "squaring the radius" }, ...cylVolSlips(R, h)],
}), tipped(v => { const { flat: FLAT, tall } = v, f = standing([{ kind: "cylinder", r: R, h }], { high: [[0, 1, String(h)]], rad: [1, String(R)] }, v), T = h * tall; return { ...f, at: { ...f.at, i0: [-r, 0], i1: [-r, T], j0: [r, 0], j1: [r, T] }, segs: [...f.segs ?? [], { a: "i0", b: "i1", dash: true }, { a: "j0", b: "j1", dash: true }], arcs: [...f.arcs ?? [], { id: "in", c: "c1", r, flat: FLAT }, { id: "un", c: "c0", r, flat: FLAT, dash: true }] } as GeoSpec }, 78))
const CHECK: CheckQ[] = [
  { ...bullet("c-bullet", 3, 10), what: "A hemisphere on a cylinder", like: bullet("c-bullet-2", 6, 5) },
  { ...pencil("c-pencil", 10, 12, 9), what: "A cone on a cylinder", like: pencil("c-pencil-2", 6, 14, 5) },
  { ...buoy("c-buoy", 5, 13), what: "The surface of a joined solid", like: buoy("c-buoy-2", 6, 10) },
  { ...bucket("c-bucket", 6, 12, 3, 6), what: "A cone with its top cut off", like: bucket("c-bucket-2", 12, 9, 4, 3) },
  { ...pipe("c-pipe", 5, 3, 20), what: "A solid with a hole in it", like: pipe("c-pipe-2", 8, 6, 11) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [...practise(POST), ...led(LAMP, LAMP2), ...led(SCOOP, SCOOP2), ...practise(NEST, NEST2)]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
