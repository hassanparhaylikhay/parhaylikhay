/**
 * Solids on the number board, drawn flat as an exam paper draws them, with
 * the steps to their volumes and surfaces and the words for what goes wrong.
 */

import type { Vec } from "../geometry"
import { type GeoSpec, geoLit, geoSeg } from "./geo"
import { CM, CM2, circleSlips } from "./mens-kit"
import type { Step, Work } from "./openwork"
import { addSlips, addUp, root, takeOff } from "./pyth-kit"
import { BLUE, CHALK, YELLOW } from "./scene"
import { along, coneTip, touching } from "./solid-figs"
import { type V3, solid, tipped } from "./turn"

export const CM3 = "\\text{ cm}^3"
export type Slips = NonNullable<Work["slips"]>
/** The keys for a volume: a square, a cube, a square root, π (and a cube root). */
export const VOL = ["x²", "x³", "π"], SLANT = ["x²", "sqrt", "π"], CUBE = ["x³", "cbrt", "π"]

// ── figures ──────────────────────────────────────────────────────────────

const fillOf = (id: string, pts: string[], col = BLUE) => ({ id, pts, col, op: 0 })

/** A cone, its height and its radius marked beside it, and its slant height on the edge (`up` false: a cup, point down). */
export const cone = (r: number, h: number, o: { rad?: string; high?: string; slant?: string; dia?: string; cup?: boolean } = {}): GeoSpec => tipped(({ flat: FLAT, tall }) => {
  const H = h * tall, s = o.cup ? -1 : 1, low = o.cup ? FLAT * r : -FLAT * r, k = touching(r, H, FLAT), at: GeoSpec["at"] = {}
  const side = ["t", ...along(at, "e", 0, r, 180 + s * -k.t, 360 + s * k.t, FLAT)]
  return {
    at: { ...at, a: [-r, 0], b: [r, 0], u: [-k.x, s * k.y], v: [k.x, s * k.y], t: [0, s * H], o: [0, 0], p: [0, low], q: [r, low], l: [-r, low], g: [r, s * H] }, names: {}, dots: ["o"],
    segs: [
      { a: "u", b: "t", tex: o.slant, left: s > 0, id: "slant" }, { a: "t", b: "v" },
      ...(o.rad ? [{ a: "p", b: "q", tex: o.rad, dim: 11, left: o.cup, id: "rad" }] : []),
      ...(o.dia ? [{ a: "l", b: "q", tex: o.dia, dim: 11, left: o.cup, id: "dia" }] : []),
      ...(o.high ? [{ a: s > 0 ? "g" : "b", b: s > 0 ? "b" : "g", tex: o.high, dim: 14, left: true, id: "high" }] : []),
    ],
    arcs: o.cup ? [{ id: "front", c: "o", r, flat: FLAT }] : [{ id: "front", c: "o", r, from: 180 - k.t, to: 360 + k.t, flat: FLAT }, { id: "back", c: "o", r, from: k.t, to: 180 - k.t, flat: FLAT, dash: true }],
    fills: [fillOf("side", side), { id: "lip", sector: { c: "o", r, from: 180, to: 360, flat: FLAT }, col: BLUE, op: 0 }, { id: "base", sector: { c: "o", r, from: 0, to: 360, flat: FLAT }, col: YELLOW, op: 0 }],
  }
}, coneTip(r, h))
/** The triangle inside a cone: its height, its radius and its slant height. */
export const coneInside = (s: Parameters<NonNullable<Step["show"]>>[0]) => { geoSeg(s, { a: "o", b: "t", dash: true, id: "ot" }); geoSeg(s, { a: "o", b: "a", dash: true, id: "oa" }); geoLit(s, [], [["o", "t", "a"]], true) }

/** A ball with its radius drawn, up to the right so that its length is clear of the circle round the middle, or its diameter marked under it. */
export const ball = (r: number, o: { rad?: string; dia?: string } = {}): GeoSpec => tipped(({ flat: FLAT }) => ({
  at: { o: [0, 0], a: [-r, -r], b: [r, -r], e: [r * Math.cos(0.9), r * Math.sin(0.9)] }, names: {}, dots: ["o"],
  segs: o.dia ? [{ a: "a", b: "b", tex: o.dia, dim: 12 }] : [{ a: "o", b: "e", tex: o.rad, left: true }],
  arcs: [{ id: "rim", c: "o", r }, { id: "front", c: "o", r, from: 180, to: 360, flat: FLAT }, { id: "back", c: "o", r, from: 0, to: 180, flat: FLAT, dash: true }],
  fills: [{ id: "all", sector: { c: "o", r, from: 0, to: 360 }, col: BLUE, op: 0 }],
}), 78)
/** Half a ball, its flat face on top. */
export const bowl = (r: number, o: { rad?: string; dia?: string } = {}): GeoSpec => tipped(({ flat: FLAT }) => {
  const at: GeoSpec["at"] = {}, curved = [...along(at, "w", 0, r, 180, 360, 1), ...along(at, "e", 0, r, 360, 180, FLAT)]
  return {
    at: { ...at, o: [0, 0], a: [-r, 0], b: [r, 0], p: [0, FLAT * r], q: [r, FLAT * r], l: [-r, FLAT * r] }, names: {}, dots: ["o"],
    segs: [o.dia ? { a: "l", b: "q", tex: o.dia, dim: 12, left: true, id: "dia" } : { a: "p", b: "q", tex: o.rad, dim: 12, left: true, id: "rad" }],
    arcs: [{ id: "top", c: "o", r, flat: FLAT }, { id: "under", c: "o", r, from: 180, to: 360 }],
    fills: [fillOf("curved", curved), { id: "flat", sector: { c: "o", r, from: 0, to: 360, flat: FLAT }, col: YELLOW, op: 0 }],
  }
}, 78)
/** A pyramid ABCD with its point F over the middle E of its base, that can be turned (a tall one is drawn lower than it is). `h`: its height, written on the line up its middle. */
export const pyramid = (l: number, w: number, h: number, o: { l?: string; w?: string; h?: string; edge?: string; names?: Record<string, string>; segs?: GeoSpec["segs"]; more?: Record<string, V3> } = {}): GeoSpec =>
  solid({ A: [0, 0, 0], B: [l, 0, 0], C: [l, w, 0], D: [0, w, 0], E: [l / 2, w / 2, 0], F: [l / 2, w / 2, Math.min(h, 1.15 * Math.max(l, w))], ...o.more }, [["A", "B", "C", "D"], ["A", "B", "F"], ["B", "C", "F"], ["C", "D", "F"], ["D", "A", "F"]], {
    names: o.names ?? { A: "A", B: "B", C: "C", D: "D", E: "E", F: "F" },
    segs: [
      { a: "A", b: "B", tex: o.l }, { a: "B", b: "C", tex: o.w }, { a: "C", b: "D" }, { a: "D", b: "A" },
      { a: "A", b: "F" }, { a: "B", b: "F" }, { a: "F", b: "C", tex: o.edge, left: true }, { a: "D", b: "F" }, { a: "E", b: "F", dash: true, tex: o.h },
      { a: "A", b: "C", dash: true, w: 1.4 }, { a: "B", b: "D", dash: true, w: 1.4 }, ...o.segs ?? [],
    ],
    fills: [fillOf("base", ["A", "B", "C", "D"])],
  })

// ── steps ────────────────────────────────────────────────────────────────

const THIRD = "the third"
/** A cone's volume, with the height it is worked out from. */
export const coneVol = (r: number, h: number, o: Partial<Step> = {}, high = String(h)): Step => ({
  v: (Math.PI * r * r * h) / 3, as: `1÷3×π×${r}²×${high}`, start: "1÷3×π×",
  ask: { say: "Which formula gives the volume of a cone?", right: "$\\tfrac{1}{3}\\pi r^2 h$", wrong: [{ t: "$\\pi r^2 h$", say: "That's a cylinder. A cone holds a third of it." }, { t: "$\\pi r l$", say: "That's its curved surface." }], yes: "Yes, a third of the cylinder round it." }, ...o,
})
/** What goes wrong with it: `slant` too, where the question gives it. */
export const coneVolSlips = (r: number, h: number, slant?: number): Slips => {
  const V = (Math.PI * r * r * h) / 3
  return [
    { v: 3 * V, say: "That's a whole cylinder. A cone is a third of it.", what: THIRD }, { v: 1.5 * V, say: "A cone is a third of its cylinder, not half.", what: THIRD },
    ...(slant ? [{ v: (Math.PI * r * r * slant) / 3, say: `$${slant}$ goes down the side. The volume needs the height.`, what: "the height and the slant height" }, { v: Math.PI * r * r * slant, say: `$${slant}$ goes down the side. The volume needs the height.`, what: "the height and the slant height" }] : []),
    { v: V / r, say: `Square the radius. $${r}^2$ is $${r} \\times ${r}$.`, what: "squaring the radius" }, { v: (2 * V) / r, say: `$${r}^2$ means $${r} \\times ${r}$, not $${r} \\times 2$.`, what: "squaring the radius" },
    { v: 4 * V, say: `$${r}$ is the radius already.`, what: "the radius" }, { v: V / Math.PI, say: "Multiply by $\\pi$ too.", what: "the π" }, { v: Math.PI * r * h, say: "That isn't the volume. Use $\\tfrac{1}{3}\\pi r^2 h$.", what: "which formula" },
  ]
}
/** A cone's curved surface, from its slant height. */
export const coneSide = (r: number, l: number, o: Partial<Step> = {}, slant = String(l)): Step => ({
  v: Math.PI * r * l, unit: CM2, name: "the curved surface", as: `π×${r}×${slant}`, start: `π×${r}×`, show: s => geoLit(s, ["side", "lip"]),
  ask: { say: "Now the curved surface. Which formula is it?", right: "$\\pi r l$", wrong: [{ t: "$\\pi r^2$", say: "That's the flat base." }, { t: "$\\tfrac{1}{3}\\pi r^2 h$", say: "That's the volume." }], yes: "Yes, with the slant height for $l$.", show: s => geoLit(s, ["side", "lip"]) }, ...o,
})
/** The slant height from the height and the radius: two steps of Pythagoras. */
export const slantOf = (r: number, h: number): Step[] => [
  addUp(h, r, { ask: { say: "First the slant height. Which side of this triangle is it?", right: "The longest side", wrong: [{ t: "A short side", say: "It's opposite the right angle, so it's the longest." }], yes: "Yes, so add the squares of the other two.", show: coneInside } }),
  root(h * h + r * r, { name: "the slant height", unit: CM, show: s => geoSeg(s, { a: "u", b: "t", tex: Number(Math.sqrt(h * h + r * r).toFixed(1)).toString(), left: true, col: CHALK, id: "slant" }) }),
]
/** The height from the slant height and the radius. */
export const heightOf = (r: number, l: number): Step[] => [
  takeOff(l, r, { ask: { say: "You need the height. Which side of this triangle is it?", right: "A short side", wrong: [{ t: "The longest side", say: "The slant height is the longest. It's opposite the right angle." }], yes: "Yes, so take the squares away.", show: coneInside } }),
  root(l * l - r * r, { name: "the height", unit: CM }),
]
/** What goes wrong when the slant height has to be found first, and the ways round it. */
export const slantSlips = (r: number, h: number): Slips => addSlips(h, r).map(s => (s.what === "adding or subtracting" ? { ...s, say: "The slant height is the longest side, so add the squares." } : s))
export const baseSlips = (r: number, plus = 0): Slips => circleSlips("area", r, 1, plus)
