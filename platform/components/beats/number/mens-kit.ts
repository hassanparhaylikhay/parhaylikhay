/** Circles and parts of circles worked out line by line: the steps, and the words for what goes wrong. */

import type { Step, Work } from "./openwork"
import type { Part } from "./openwords"
import type { GeoSpec } from "./geo"

export const CM = "\\text{ cm}", CM2 = "\\text{ cm}^2", M2 = "\\text{ m}^2"
type Slips = NonNullable<Work["slips"]>

/** What the slips are called when the lesson looks back. */
const WHICH = "the circumference or the area", RAD = "the radius", PART = "the part of the circle"

const AREA: Part = { say: "Which formula gives the area of a circle?", right: "$\\pi r^2$", wrong: [{ t: "$2\\pi r$", say: "That's all the way round it, the circumference." }], yes: "Yes, $\\pi$ times the radius squared." }
const ROUND: Part = { say: "Which formula gives the circumference?", right: "$2\\pi r$", wrong: [{ t: "$\\pi r^2$", say: "That's the area inside the circle." }], yes: "Yes, $2\\pi r$. That's all the way round." }

/** All of the area of a circle, or all the way round it. */
export const areaOf = (r: number, o: Partial<Step> = {}): Step => ({ v: Math.PI * r * r, name: "the whole circle", as: `π×${r}²`, ask: AREA, start: "π×", ...o })
export const roundOf = (r: number, o: Partial<Step> = {}): Step => ({ v: 2 * Math.PI * r, unit: CM, name: "all the way round", as: `2×π×${r}`, ask: ROUND, start: "2×π×", ...o })

/**
 * What goes wrong with a circle of radius r, or `k` of one (a half, 80 out of
 * 360), when its area or the way round it is wanted. `plus`: what else is
 * added in the same answer.
 */
export function circleSlips(want: "area" | "round", r: number, k = 1, plus = 0): Slips {
  const P = Math.PI, at = (v: number, say: string, what: string) => ({ v: k * v + plus, say, what })
  return want === "area"
    ? [at(4 * P * r * r, `That used the diameter. The radius is $${r}$.`, RAD), at(2 * P * r, "That's a length. The area is $\\pi r^2$.", WHICH), at(P * r, `Square the radius. $${r}^2$ is $${r} \\times ${r}$.`, "squaring the radius"), at(P * P * r * r, "Only the radius is squared, not the $\\pi$.", "squaring the radius"), at(r * r, "Multiply by $\\pi$ too.", "the π")]
    : [at(P * r * r, "That's an area. The way round is $2\\pi r$.", WHICH), at(P * r, "That's $\\pi r$. The whole way round is $2\\pi r$.", "the 2 in 2πr"), at(4 * P * r, `$${r}$ is the radius already. Don't double it twice.`, RAD), at(2 * r, "Multiply by $\\pi$ too.", "the π")]
}

/** A question's working, with every wrong value that is really a good one, or said already, left out. */
export function mens(W: Work): Work {
  const good = [...W.ways.flat(), ...W.also ?? []].map(s => s.v), slips: Slips = []
  for (const s of W.slips ?? []) if (Number.isFinite(s.v) && s.v > 0 && !good.some(v => Math.abs(v - s.v) < Math.abs(v) * 0.003) && !slips.some(x => Math.abs(x.v - s.v) < s.v * 0.003)) slips.push(s)
  return { ops: ["x²", "π"], unit: CM, parts: true, half: [6.4, 5.8], ...W, slips }
}
export const three = (v: number) => (Math.abs(v - Math.round(v * 10) / 10) < 1e-9 ? String(Math.round(v * 10) / 10) : v >= 1000 ? String(Number(v.toPrecision(3))) : v.toPrecision(3))
/** "Yes, the area is 9560 m² to 3 significant figures." */
export const ending = (v: number, name: string, unit: string) => `Yes${name.length > 19 ? ". It" : `, ${name}`} is $${three(v)}$${unit}${Math.abs(v - Number(three(v))) < 1e-9 ? "" : " to $3$ significant figures"}.`

// ── parts of a circle ────────────────────────────────────────────────────

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x)
/** How much of the circle an angle is: 80 ÷ 360. */
export const partOf = (th: number, o: Partial<Step> = {}): Step => ({
  v: th / 360, unit: "", name: "the fraction", as: `${th}÷360`, start: `${th}÷`,
  ask: { say: `The angle is $${th}^\\circ$. What part of the circle is that?`, right: `$\\tfrac{${th}}{360}$`, wrong: [{ t: `$\\tfrac{${th}}{180}$`, say: "That's out of a half turn. All the way round is $360^\\circ$." }], yes: "Yes, that much of a full turn." }, ...o,
})
/** The sector's area, or its arc: that part of the whole. */
export const sectorOf = (want: "area" | "arc", th: number, r: number, o: Partial<Step> = {}): Step => {
  const d = gcd(th, 360), a = th / d, b = 360 / d, W = want === "area"
  return {
    v: (th / 360) * (W ? Math.PI * r * r : 2 * Math.PI * r), as: `${a}÷${b}×${W ? `π×${r}²` : `2×π×${r}`}`, start: `${a}÷${b}×`,
    ask: { say: `Take that much of the whole ${W ? "area" : "way round"}. Which formula?`, right: W ? "$\\pi r^2$" : "$2\\pi r$", wrong: [{ t: W ? "$2\\pi r$" : "$\\pi r^2$", say: W ? "That's all the way round. You want the area." : "That's the area. An arc is part of the way round." }], yes: `Yes. Multiply it by $${W ? "\\pi r^2" : "2\\pi r"}$, with $r = ${r}$.` }, ...o,
  }
}
/** The good ways to a sector's area or its arc: how much of the circle first, the whole circle first, or one line. */
export const sectorWays = (want: "area" | "arc", th: number, r: number, o: Partial<Step> = {}): Step[][] => {
  const whole = want === "area" ? areaOf(r) : roundOf(r), last = sectorOf(want, th, r, o)
  return [[partOf(th), last], [whole, { ...last, as: `${th}÷360×${want === "area" ? `π×${r}²` : `2×π×${r}`}` }], [last]]
}
/** What goes wrong with them. */
export function sectorSlips(want: "area" | "arc", th: number, r: number, plus = 0): Slips {
  const whole = want === "area" ? Math.PI * r * r : 2 * Math.PI * r
  return [
    ...circleSlips(want === "area" ? "area" : "round", r, th / 360, plus),
    { v: (1 - th / 360) * whole + plus, say: `That's the other sector. This one's angle is $${th}^\\circ$.`, what: "which sector it is" },
    { v: 1 - th / 360, say: `That's the other sector. This one's angle is $${th}^\\circ$.`, what: "which sector it is" },
    { v: (th / 180) * whole + plus, say: "All the way round is $360^\\circ$, not $180^\\circ$.", what: PART },
    { v: th / 180, say: "All the way round is $360^\\circ$, not $180^\\circ$.", what: PART },
    { v: (th / 100) * whole + plus, say: "An angle is out of $360$, not out of $100$.", what: PART },
    { v: (360 / th) * whole + plus, say: "That's upside down. It's the angle out of $360$.", what: PART },
    { v: 360 / th, say: "That's upside down. It's the angle out of $360$.", what: PART },
  ]
}

// ── figures ──────────────────────────────────────────────────────────────

const D = Math.PI / 180
export const on = (r: number, t: number, c: [number, number] = [0, 0]): [number, number] => [c[0] + r * Math.cos(t * D), c[1] + r * Math.sin(t * D)]
/** A sector OAB of radius r, from one angle round to another (degrees, anticlockwise), with its angle and a radius written on. */
export const sector = (r: number, from: number, to: number, o: { ang?: string; rad?: string; arc?: string; col?: string; names?: string; fill?: string; left?: boolean; arcCol?: string } = {}): GeoSpec => {
  const [a, b] = o.names || "AB", id = `${a}O${b}${to - from > 180 ? "*" : ""}`
  return {
    at: { O: [0, 0], [a]: on(r, from), [b]: on(r, to) }, names: `O${o.names ?? ""}`,
    segs: [{ a: "O", b: a, ...(o.rad ? { tex: o.rad, left: o.left } : {}) }, { a: "O", b }],
    arcs: [{ id: "arc", c: "O", r, from, to, tex: o.arc, col: o.arcCol }],
    angs: [{ id, tex: o.ang, col: o.col }],
    fills: o.fill ? [{ id: "in", sector: { c: "O", r, from, to }, col: o.fill }] : [],
  }
}
