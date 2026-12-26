/**
 * Areas and volumes of similar shapes: what the student works out for
 * themselves where the lesson used to say it, and exam questions and the check
 * on the number board, line by line. The lesson's own exam questions, one step
 * at a time on its shapes, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import type { GeoSpec } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { CM2, ending } from "../number/mens-kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Part } from "../number/openwords"
import type { Work } from "../number/openwork"
import { ownWork, worked } from "../number/pyth-kit"
import { BLUE } from "../number/scene"
import { DIVIDE, POWERS, SF, back, grow, plain, raise, sim, undo } from "../number/sim-kit"
import { cone } from "../number/solid-kit"
import { cuboid } from "../number/solid-figs"
import { type V3, solid } from "../number/turn"
import { BEATS } from "./beats-vol"

/** The line under the picture says the answer, so it waits for it. */
const noLine = (S: { eqFn: unknown }) => { S.eqFn = null }

export const OWN = rework(BEATS, {
  asks: {
    "sq-x4": { say: "Scale factor $2$. What is the area multiplied by?", options: ["$4$", "$2$"], no: "Count the squares inside. There was only $1$ before.", hide: noLine },
    "sq-x9": { say: "Scale factor $3$. What is the area multiplied by?", options: ["$9$", "$6$", "$3$"], no: "Count the squares inside. There was only $1$ before.", hide: noLine },
    "w22-small": { say: "$DEC$ is smaller. So what do you do with the area factor?", options: ["Divide by it", "Multiply by it"], no: "Will the area of $DEC$ be more than $160$, or less?" },
    "cube-x8": { say: "Scale factor $2$. What is the volume multiplied by?", options: ["$8$", "$4$", "$2$"], no: "Count the cubes inside, the ones at the back too.", hide: noLine },
    "cube-x27": { say: "Scale factor $3$. What is the volume multiplied by?", options: ["$27$", "$9$", "$3$"], no: "There are $9$ cubes in one layer. How many layers?", hide: noLine },
  },
})

const matching = (right: string, wrong: string, no: string): Part[] => [{ say: "Which two matching lengths do you know?", right, wrong: [{ t: wrong, say: no }], yes: "Yes, they match, and you know them both." }, { ...DIVIDE, right: "Big length $\\div$ small length", wrong: [{ t: "Big length $-$ small length", say: "The lengths are multiplied, not added to. So divide." }] }]

// ── exam questions ───────────────────────────────────────────────────────

/** Two triangles, one after the other, `k` times as big, with some of their sides written. */
const twins = (n: [string, string], s: [ab: number, bc: number, ca: number], k: number, t: Record<string, string>): GeoSpec => {
  const [ab, bc, ca] = s, [[a, b, c], [p, q, r]] = n, x = (ab * ab + bc * bc - ca * ca) / (2 * bc), A: Vec = [x, Math.sqrt(ab * ab - x * x)], o = bc + 0.36 * bc * k, side = (u: string, v: string) => ({ a: u, b: v, tex: t[u + v] })
  return { at: { [a]: A, [b]: [0, 0], [c]: [bc, 0], [p]: [o + A[0] * k, A[1] * k], [q]: [o, 0], [r]: [o + bc * k, 0] }, segs: [side(a, b), side(b, c), side(c, a), side(p, q), side(q, r), side(r, p)] }
}
/** 2015 June, Paper 11, question 13(b). */
const triQ = (id: string, say: string, ab: number, bc: number, yz: number, zx: number, area: number): Q => {
  const k = yz / bc
  return worked(id, say, `In the diagram, triangle $ABC$ is similar to triangle $XYZ$. $AB = ${ab}$ cm, $BC = ${bc}$ cm, $YZ = ${yz}$ cm and $ZX = ${zx}$ cm. (b) Given that the area of triangle $ABC$ is $${area}$ cm$^2$, calculate the area of triangle $XYZ$.`,
    grow({ big: yz, small: bc, p: 2, x: area, up: true, sides: matching("$BC$ and $YZ$", "$AB$ and $YZ$", "Read the letters in order. $B$ and $C$ match $Y$ and $Z$."), name: "the area of $XYZ$" }),
    twins(["ABC", "XYZ"], [ab, bc, zx / k], k, { AB: String(ab), BC: String(bc), YZ: String(yz), ZX: String(zx) }))
}
/** 2018 June, Paper 11, question 20(c). */
const slabQ = (id: string, say: string, l: number, w: number, L: number, V: number): Q =>
  worked(id, say, `A paving slab is a cuboid with length $${l}$ cm, width $${w}$ cm and depth $h$ cm. Its volume is $${V}$ cm$^3$. (c) A mathematically similar slab has length $${L}$ cm. Calculate the volume of concrete, in cm$^3$, needed to make one of these larger slabs.`,
    grow({ big: L, small: l, p: 3, x: V, up: true, sides: matching(`$${l}$ and $${L}$`, `$${w}$ and $${L}$`, `$${w}$ cm is the width. $${L}$ cm is a length.`), name: "the volume" }),
    cuboid(l, w, Math.max(5, V / l / w), [String(l), String(w), "h"]), { short: `Similar slabs, $${l}$ cm and $${L}$ cm long. The small one has a volume of $${V}$ cm$^3$. Find the volume of the large one.` })
/** 2016 November, Paper 22, question (b)(ii): the areas are given as a ratio. */
const coneQ = (id: string, say: string, r: number, h: number, big: number, small: number): Q =>
  worked(id, say, `Cone A has radius $${r}$ cm and height $${h}$ cm. (ii) Cone B is geometrically similar to cone A. The ratio curved surface area of cone A : curved surface area of cone B is $${big} : ${small}$. Find the height of cone B.`,
    back({ big, small, p: 2, x: h, up: false, name: "the height of cone B" }), cone(r, h, { rad: String(r), high: String(h) }))
/** 2024 November, Paper 21, question 6(b). */
const solidQ = (id: string, say: string, V: number, h: number, U: number): Q =>
  worked(id, say, `Solid $A$ is mathematically similar to solid $B$. The volume of solid $A$ is $${V}$ cm$^3$ and its height is $${h}$ cm. The volume of solid $B$ is $${U}$ cm$^3$. Calculate the height of solid $B$.`,
    back({ big: U, small: V, p: 3, x: h, up: true, name: "the height of $B$" }))

/** 2020 November, Paper 21, question (b)(ii): from volumes to areas, through the scale factor. */
const thenWork = (vol: number, area: number): Work => {
  const k = Math.cbrt(vol), v = area / k ** 2
  return sim({
    ways: [[
      { ...undo(vol, 3), ask: [{ say: `Which factor is $${vol}$?`, right: "The volume factor", wrong: [{ t: "The scale factor", say: "That one is for lengths. This ratio is of volumes." }, { t: "The area factor", say: "This ratio is of volumes, not areas." }], yes: "Yes, because it compares two volumes." }, undo(vol, 3).ask as Part] },
      raise(k, 2),
      { v, as: `${area}÷${plain(k ** 2)}`, start: `${area}÷`, ask: { say: "Solid $B$ is smaller. So what do you do with the area factor?", right: "Divide by it", wrong: [{ t: "Multiply by it", say: "Will the area of $B$ be more, or less?" }], yes: "Yes, going down means dividing." } },
    ], [undo(vol, 3), { v, as: `${area}÷${plain(k)}²` }]],
    also: [{ v: vol, name: "the volume factor", unit: "" }], ops: POWERS, unit: CM2, dp: 3, end: ending(v, "the surface area of $B$", " cm$^2$"),
    slips: [
      { v: area / vol, say: `$${vol}$ is the volume factor. An area needs the area factor.`, what: "the area factor" }, { v: area / k, say: `$${plain(k)}$ is for lengths. An area needs it squared.`, what: "the area factor" }, { v: vol / 3, say: "Dividing by $3$ doesn't undo a cube. Take the cube root.", what: SF }, { v: Math.sqrt(vol), say: "A square root is for areas. This ratio is of volumes.", what: SF },
      { v: area / Math.sqrt(vol), say: "A square root is for areas. This ratio is of volumes.", what: SF }, { v: area * k * k, say: "Solid $B$ is the small one, so divide.", what: "multiplying or dividing" }, { v: k * 2, say: `$${plain(k)}^2$ is $${plain(k)} \\times ${plain(k)}$, not $${plain(k)} \\times 2$.`, what: "squaring" },
    ].filter(s => s.v !== k * k),
  })
}
/** A slice of a cylinder, standing up, with the point of the slice on the right as the paper has it. It can be turned. */
const sliceFig = (r: number, th: number, h: number): GeoSpec => {
  const n = 12, pts: Record<string, V3> = { O: [0, 0, h], o: [0, 0, 0] }, top: string[] = [], low: string[] = []
  for (let i = 0; i <= n; i++) {
    const t = ((174 - (th * i) / n) * Math.PI) / 180, k = i === 0 ? "L" : i === n ? "F" : `t${i}`
    pts[k] = [r * Math.cos(t), r * Math.sin(t), h]; pts[`${k}'`] = [r * Math.cos(t), r * Math.sin(t), 0]; top.push(k); low.push(`${k}'`)
  }
  const chain = (ps: string[]) => ps.slice(1).map((b, i) => ({ a: ps[i], b }))
  return solid(pts, [["O", ...top], ["o", ...low], ["O", "L", "L'", "o"], ["O", "F", "F'", "o"], ...top.slice(1).map((k, i) => [top[i], k, `${k}'`, `${top[i]}'`])], {
    names: {},
    segs: [...chain(top), { a: "O", b: "F" }, { a: "O", b: "L", tex: String(r), left: true }, { a: "O", b: "o" }, { a: "L", b: "L'", tex: String(h) }, { a: "L'", b: "o" }, ...chain(low), { a: "F", b: "F'" }, { a: "F'", b: "o" }],
    angs: [{ id: "FOL", tex: `${th}^\\circ` }], fills: [{ id: "top", pts: ["O", ...top], col: BLUE, op: 0.16 }],
  }, { yaw: 0, pitch: 34 })
}
const sliceQ = (id: string, r: number, th: number, h: number, area: number, vol: number): Q =>
  worked(id, "", `The cross-section of solid $A$ is the sector of a circle of radius $${r}$ cm and angle $${th}^\\circ$. The height of solid $A$ is $${h}$ cm. From part (i), the total surface area of solid $A$ is $${area}$ cm$^2$. (ii) Solid $B$ is mathematically similar to solid $A$. The ratio volume of solid $A$ : volume of solid $B$ $= ${vol} : 1$. Calculate the surface area of solid $B$.`, thenWork(vol, area), sliceFig(r, th, h), { short: `Solids $A$ and $B$ are similar. The surface area of $A$ is $${area}$ cm$^2$. Volume of $A$ : volume of $B$ $= ${vol} : 1$. Calculate the surface area of $B$.` })

// ── the check ────────────────────────────────────────────────────────────

const areaUp = (id: string, ab: number, pq: number, area: number): Q => ownWork(id, `Triangle $ABC$ is similar to triangle $PQR$. $AB = ${ab}$ cm and $PQ = ${pq}$ cm. The area of triangle $ABC$ is $${area}$ cm$^2$. Work out the area of triangle $PQR$.`,
  grow({ big: pq, small: ab, p: 2, x: area, up: true, sides: DIVIDE, name: "the area of $PQR$" }), twins(["ABC", "PQR"], [ab, ab * 1.5, ab * 1.3], pq / ab, { AB: String(ab), PQ: String(pq) }))
const areaDown = (id: string, big: number, small: number, area: number): Q => ownWork(id, `Two posters are mathematically similar. The large poster is $${big}$ cm wide and has an area of $${area}$ cm$^2$. The small poster is $${small}$ cm wide. Work out the area of the small poster.`,
  grow({ big, small, p: 2, x: area, up: false, sides: DIVIDE, name: "the area of the small one" }), box2(small, big))
/** Two rectangles, their widths written under them. */
function box2(small: number, big: number): GeoSpec {
  const h = 1.36, g = small * 0.7, o = big + g
  return { at: { a: [0, 0], b: [big, 0], c: [big, big * h], d: [0, big * h], e: [o, 0], f: [o + small, 0], g: [o + small, small * h], h: [o, small * h] }, names: {}, segs: [{ a: "a", b: "b", tex: String(big) }, { a: "b", b: "c" }, { a: "c", b: "d" }, { a: "d", b: "a" }, { a: "e", b: "f", tex: String(small) }, { a: "f", b: "g" }, { a: "g", b: "h" }, { a: "h", b: "e" }] }
}
const volUp = (id: string, h: number, H: number, V: number): Q => ownWork(id, `Two bottles are mathematically similar. Their heights are $${h}$ cm and $${H}$ cm. The small bottle has a volume of $${V}$ cm$^3$. Work out the volume of the large bottle.`,
  grow({ big: H, small: h, p: 3, x: V, up: true, sides: DIVIDE, name: "the volume of the large bottle" }))
const lenVol = (id: string, V: number, h: number, U: number): Q => ownWork(id, `Two cones are mathematically similar. The small cone has a height of $${h}$ cm and a volume of $${V}$ cm$^3$. The large cone has a volume of $${U}$ cm$^3$. Work out the height of the large cone.`,
  back({ big: U, small: V, p: 3, x: h, up: true, name: "the height of the large cone" }))
const lenArea = (id: string, A: number, h: number, B: number): Q => ownWork(id, `Two vases are mathematically similar. The large vase is $${h}$ cm tall and has a surface area of $${A}$ cm$^2$. The small vase has a surface area of $${B}$ cm$^2$. Work out the height of the small vase.`,
  back({ big: A, small: B, p: 2, x: h, up: false, name: "the height of the small vase" }))
const CHECK: CheckQ[] = [
  { ...areaUp("c-area", 4, 10, 12), what: "The area of the bigger shape", like: areaUp("c-area-2", 5, 8, 20) },
  { ...areaDown("c-down", 60, 40, 5400), what: "The area of the smaller shape", like: areaDown("c-down-2", 50, 20, 3500) },
  { ...volUp("c-vol", 10, 15, 240), what: "A volume from two lengths", like: volUp("c-vol-2", 20, 25, 320) },
  { ...lenVol("c-len", 32, 6, 108), what: "A length from two volumes", like: lenVol("c-len-2", 54, 9, 128) },
  { ...lenArea("c-root", 450, 24, 200), what: "A length from two areas", like: lenArea("c-root-2", 500, 30, 320) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(triQ("ex-tri", "This one is yours.", 3, 8, 12, 15, 10), triQ("ex-tri-2", "Now one like it.", 5, 6, 15, 17.5, 14)),
    ...practise(slabQ("ex-slab", "Now a volume. Drag the slab to turn it.", 40, 20, 60, 2400), slabQ("ex-slab-2", "Now one like it.", 40, 16, 50, 3200)),
    ...practise(coneQ("ex-cone", "Now a length, from two areas.", 7.5, 4, 64, 25), coneQ("ex-cone-2", "Now one like it.", 8, 6, 36, 25)),
    ...practise(solidQ("ex-solid", "Now a length, from two volumes.", 540, 15, 1280), solidQ("ex-solid-2", "Now one like it.", 250, 20, 432)),
    ...led(sliceQ("ex-slice", 6, 40, 5, 106.07, 27), sliceQ("ex-slice-2", 8, 60, 6, 213.29, 8)),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
