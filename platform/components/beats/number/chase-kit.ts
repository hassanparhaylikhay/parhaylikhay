/** Figures that angle questions are often about, drawn to size. */

import { type Vec, RAD } from "../geometry"
import { type AngleFig, meetOf, polar } from "./chase"
import type { Q } from "./open-kit"
import { type ChaseQ, chase } from "./openchase"

/** A letter the paper does not print: ours, so that every angle has a name. */
export const OUR = (p: string) => `\\textcolor{#888780}{${p}}`

/** An angle question of ours, on its card. */
export const made = (id: string, C: ChaseQ, card: string, say = "Find $x$."): Q => chase({ id, say, card, made: true }, C)
export const X = "Work out the value of $x$."
export const XY = "Work out the value of $x$ and the value of $y$."

/** Lines from one point P to A, B, C ... : each is so many degrees round from the right. */
export const rays = (P: string, o: Record<string, number>, lines: string[], angles: string[], r = 1): AngleFig => ({
  at: { [P]: [0, 0], ...Object.fromEntries(Object.entries(o).map(([k, t]) => [k, polar([0, 0], r, t)])) }, lines, angles,
})

/** Two parallel lines A-E-B and C-F-D, and a line G-E-F-H across them that goes up to the right at `t` degrees; `tilt`: how far the pair leans. */
export function acrossTwo(t: number, angles: string[], o: { tilt?: number; gap?: number; w?: number } = {}): AngleFig {
  const k = o.tilt ?? 0, gap = o.gap ?? 1, w = o.w ?? 1.5, d = polar([0, 0], 1, k), n: Vec = [-d[1], d[0]], across = polar([0, 0], 1, t)
  // (from the line below to the one above, along the crossing line)
  const step = gap / Math.sin((t - k) * RAD), F: Vec = [0, 0], E: Vec = [across[0] * step, across[1] * step], mid = ((E[0] * d[0] + E[1] * d[1])) / 2
  const on = (h: number, x: number): Vec => [d[0] * x + n[0] * h, d[1] * x + n[1] * h]
  return {
    at: { E, F, A: on(gap, mid - w), B: on(gap, mid + w), C: on(0, mid - w), D: on(0, mid + w), G: [E[0] + across[0] * 0.55, E[1] + across[1] * 0.55], H: [F[0] - across[0] * 0.55, F[1] - across[1] * 0.55] },
    lines: ["AEB", "CFD", "GEFH"], par: [["AB", "CD"]], angles,
  }
}
/** Every angle where a line crosses two parallel ones, by the names above. */
export const EIGHT = ["AEG", "GEB", "AEF", "BEF", "CFE", "DFE", "CFH", "DFH"]

/** A triangle A B C on the base A → B, with these angles at A and at B. */
export function tri(A: number, B: number, names = "ABC", o: { more?: Record<string, Vec>; lines?: string[]; eq?: string[][]; angles?: string[] } = {}): AngleFig {
  const [a, b, c] = names, p: Vec = [0, 0], q: Vec = [2, 0]
  const C = meetOf(p, polar(p, 1, A), q, polar(q, 1, 180 - B))
  return { at: { [a]: p, [b]: q, [c]: C, ...o.more }, lines: o.lines ?? [a + b, b + c, c + a], eq: o.eq, angles: o.angles ?? [c + a + b, a + b + c, b + c + a] }
}
