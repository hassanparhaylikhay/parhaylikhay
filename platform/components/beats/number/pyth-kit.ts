/** Right-angled triangles worked out line by line: the steps of Pythagoras, and the words for what goes wrong. */

import type { Step, Work } from "./openwork"
import type { Part } from "./openwords"
import { type GeoSpec, geo } from "./geo"
import { roomCol } from "./kit"
import type { Q } from "./open-kit"
import { workKind } from "./openwork"
import type { Scene } from "./scene"

export const CM = "\\text{ cm}"
/** The calculation pad with a square and a square root. */
const OPS = ["x²", "sqrt"]

const ADD: Part = { say: "It's the longest side. What do you do with the squares?", right: "Add them", wrong: [{ t: "Subtract them", say: "That's for a short side. This one is opposite the right angle." }], yes: "Yes, the two small ones make the big one." }
const TAKE: Part = { say: "It's a short side. What do you do with the squares?", right: "Subtract them", wrong: [{ t: "Add them", say: "That's for the longest side. You have that one already." }], yes: "Yes, take the small one from the big one." }
const ROOT: Part = { say: "That's the square of the side. How do you get the side?", right: "Take the square root", wrong: [{ t: "Halve it", say: "Halving doesn't undo a square. What times itself makes it?" }], yes: "Yes, the square root undoes the square." }

/** The two short sides squared and added. */
export const addUp = (a: number, b: number, o: Partial<Step> = {}): Step => ({ v: a * a + b * b, unit: "", name: "the big square", as: `${a}²+${b}²`, ask: ADD, start: `${a}²+`, ...o })
/** A short side's square taken from the longest side's. */
export const takeOff = (c: number, a: number, o: Partial<Step> = {}): Step => ({ v: c * c - a * a, unit: "", name: "the other square", as: `${c}²−${a}²`, ask: TAKE, start: `${c}²−`, ...o })
/** The side, from its square. */
export const root = (sq: number, o: Partial<Step> = {}): Step => ({ v: Math.sqrt(sq), as: `√(${sq})`, ask: ROOT, start: "√(|)", ...o })

type Slips = NonNullable<Work["slips"]>
/** What goes wrong when the longest side is wanted. */
export const addSlips = (a: number, b: number): Slips => {
  const d = Math.abs(a * a - b * b), what = "the squares", add = "This is the longest side, so add the squares."
  return [{ v: a + b, say: "Square the two sides first, then add.", what }, { v: (a + b) ** 2, say: "Square each side by itself, then add.", what }, { v: d, say: add, what: "adding or subtracting" }, { v: Math.sqrt(d), say: add, what: "adding or subtracting" }, { v: (a * a + b * b) / 2, say: "Don't halve it. Take the square root.", what: "the square root" }, { v: 2 * a + 2 * b, say: `$${a}^2$ means $${a} \\times ${a}$, not $${a} \\times 2$.`, what }]
}
/** What goes wrong when a short side is wanted. */
export const takeSlips = (c: number, a: number): Slips => {
  const s = c * c + a * a, what = "the squares", take = `$${c}$ is the longest side, so subtract the squares.`
  return [{ v: c - a, say: "Square them first, then subtract.", what }, { v: (c - a) ** 2, say: "Square each one by itself, then subtract.", what }, { v: s, say: take, what: "adding or subtracting" }, { v: Math.sqrt(s), say: take, what: "adding or subtracting" }, { v: (c * c - a * a) / 2, say: "Don't halve it. Take the square root.", what: "the square root" }, { v: c + a, say: "Square them first, then subtract.", what }]
}
export const lone = (...ns: number[]) => ns.map(n => ({ v: n * n, unit: "", name: "one of the squares" }))

/** A question's working, with every wrong value that is really a good one, or said already, left out. */
export function pyth(W: Work): Work {
  const good = [...W.ways.flat(), ...W.also ?? []].map(s => s.v), slips: Slips = []
  for (const s of W.slips ?? []) if (Number.isFinite(s.v) && s.v > 0 && !good.some(v => Math.abs(v - s.v) < Math.abs(v) * 0.003) && !slips.some(x => Math.abs(x.v - s.v) < s.v * 0.003)) slips.push(s)
  return { ops: OPS, unit: CM, half: [6.4, 5.6], ...W, slips }
}
const three = (v: number) => (Math.abs(v - Math.round(v * 10) / 10) < 1e-9 ? String(Math.round(v * 10) / 10) : v.toPrecision(3))
const ending = (v: number, name: string, unit: string) => `Yes${name.length > 19 ? ". It" : `, ${name}`} is $${three(v)}$${unit}${Math.abs(v - Number(three(v))) < 1e-9 ? "" : " to $3$ significant figures"}.`

/** The longest side from the other two. */
export const longest = (a: number, b: number, tag: string, name = `$${tag}$`, unit = "cm"): Work => {
  const sq = a * a + b * b, v = Math.sqrt(sq)
  return pyth({ ways: [[addUp(a, b), root(sq)], [{ v, as: `√(${a}²+${b}²)` }]], also: lone(a, b), tag, unit: `\\text{ ${unit}}`, end: ending(v, name, ` ${unit}`), slips: addSlips(a, b) })
}
/** A short side from the longest one and the other. */
export const shorter = (c: number, a: number, tag: string, name = `$${tag}$`, unit = "cm"): Work => {
  const sq = c * c - a * a, v = Math.sqrt(sq)
  return pyth({ ways: [[takeOff(c, a), root(sq)], [{ v, as: `√(${c}²−${a}²)` }]], also: lone(c, a), tag, unit: `\\text{ ${unit}}`, end: ending(v, name, ` ${unit}`), slips: takeSlips(c, a) })
}

/** A question with its figure beside the lines, as it is printed. */
export const worked = (id: string, say: string, card: string, W: Work, spec?: GeoSpec, o: Partial<Q> = {}): Q => ({ id, say, card, kind: workKind(W), ...(spec ? { scene: fig(spec) } : {}), ...o })
/** One of ours, in the check. */
export const ownWork = (id: string, card: string, W: Work, spec?: GeoSpec): Q => worked(id, "Write your working, then I'll mark it.", card, W, spec, { made: true })
export const fig = (spec: GeoSpec) => (S: Scene) => { roomCol(S); geo(S, spec) }
