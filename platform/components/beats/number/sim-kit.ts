/**
 * Similar shapes worked out line by line on the open board: the scale factor
 * from two matching sides, a side from it, and areas and volumes from its
 * square and its cube, there and back.
 */

import type { Part } from "./openwords"
import type { Step, Work } from "./openwork"
import { CM, CM2, ending } from "./mens-kit"
import { pyth } from "./pyth-kit"
import type { Scene } from "./scene"
import { geoLit } from "./geo"
import { CM3 } from "./solid-kit"

export type Slips = NonNullable<Work["slips"]>
type Show = (S: Scene) => void
export const SF = "the scale factor", ADDED = "multiplying, not adding", WAY = "multiplying or dividing"
const FACTOR = ["", SF, "the area factor", "the volume factor"], UNIT = ["", CM, CM2, CM3], POWER = ["", "", "²", "³"], ROOT = ["", "", "√", "∛"], THING = ["", "length", "area", "volume"]
/** A number as it is typed. */
export const plain = (v: number, dp = 6) => String(Number(v.toFixed(dp)))
/** A triangle lit, or two of them one after the other. */
export const lit = (...tri: string[]): Show => S => geoLit(S, [], tri.map(t => [...t]), true)
export const DIVIDE: Part = { say: "How do you get the scale factor from them?", right: "Big side $\\div$ small side", wrong: [{ t: "Big side $-$ small side", say: "The sides are multiplied, not added to. So divide." }], yes: "Yes. It says how many times bigger the big one is." }

/** The scale factor from two matching sides. `both`: the pair the question gives, in words; `not`: a pair that does not match, and `no` what is said to it. */
export const factor = (big: number, small: number, both: string, not: string, no: string, show?: Show): Step => ({
  v: big / small, unit: "", name: SF, as: `${big}÷${small}`, start: `${big}÷`,
  ask: [{ say: "Which two matching sides do you know?", right: both, wrong: [{ t: not, say: no }], yes: "Yes, they match, and you know them both.", show }, DIVIDE],
})
/** Up to the big one, or down to the small one? `name` and what it matches, in words. */
const upDown = (up: boolean, name: string, match: string): Part => ({
  say: `${name} matches ${match}. Is ${name} on the big one or the small one?`, right: up ? "The big one, so multiply" : "The small one, so divide", wrong: [{ t: up ? "The small one, so divide" : "The big one, so multiply", say: `Compare it with ${match}.` }],
  yes: up ? "Yes, going up means multiplying." : "Yes, going down means dividing.",
})
/** Then a side of the other shape: `up` to the big one. */
export const other = (x: number, k: number, up: boolean, name: string, match: string, o: Partial<Step> = {}): Step => ({ v: up ? x * k : x / k, name, as: `${plain(x)}${up ? "×" : "÷"}${plain(k)}`, start: `${plain(x)}${up ? "×" : "÷"}`, ask: upDown(up, name, match), ...o })
const wrongWay = (v: number, up: boolean): Slips[number] => ({ v, say: up ? "It's on the big one, so multiply." : "It's on the small one, so divide.", what: WAY })
export const sideSlips = (big: number, small: number, x: number, up: boolean): Slips => {
  const k = big / small
  return [
    wrongWay(up ? x / k : x * k, up), { v: up ? x + big - small : x - big + small, say: "The sides are multiplied by the scale factor. Nothing is added.", what: ADDED },
    { v: big - small, say: "That's how much longer it is. Divide to get the scale factor.", what: SF }, { v: small / big, say: "Put the big side on top, so the scale factor is more than $1$.", what: SF },
  ]
}
export const sim = (W: Work): Work => pyth({ ops: [], ...W })

// ── areas and volumes ────────────────────────────────────────────────────

export const POWERS = ["x²", "x³", "sqrt", "cbrt"]
const RAISE: Record<2 | 3, Part> = {
  2: { say: "That's for lengths. What is an area multiplied by?", right: "The scale factor squared", wrong: [{ t: "The scale factor", say: "Twice as big held four squares, not two." }, { t: "The scale factor cubed", say: "That's for volumes. An area is squared." }], yes: "Yes, that's the area factor." },
  3: { say: "That's for lengths. What is a volume multiplied by?", right: "The scale factor cubed", wrong: [{ t: "The scale factor squared", say: "That's for areas. A volume is cubed." }, { t: "The scale factor", say: "Twice as big held eight cubes, not two. So one more step." }], yes: "Yes, that's the volume factor." },
}
const UNDO: Record<2 | 3, Part> = {
  2: { say: "It is the scale factor squared. How do you undo a square?", right: "Take the square root", wrong: [{ t: "Halve it", say: "$3^2$ is $9$, and half of $9$ isn't $3$." }], yes: "Yes, that gives the scale factor." },
  3: { say: "It is the scale factor cubed. How do you undo a cube?", right: "Take the cube root", wrong: [{ t: "Divide by $3$", say: "$2^3$ is $8$, and $8 \\div 3$ isn't $2$." }, { t: "Take the square root", say: "That undoes a square. This one is cubed." }], yes: "Yes, that gives the scale factor." },
}
const rootOf = (f: number, p: 2 | 3) => (p === 2 ? Math.sqrt(f) : Math.cbrt(f))
/** The scale factor again, from an area factor or a volume factor. */
export const undo = (f: number, p: 2 | 3): Step => ({ v: rootOf(f, p), unit: "", name: SF, as: `${ROOT[p]}(${plain(f, 4)})`, start: `${ROOT[p]}(|)`, ask: UNDO[p] })
export const raise = (k: number, p: 2 | 3): Step => ({ v: k ** p, unit: "", name: FACTOR[p], as: `${plain(k)}${POWER[p]}`, start: plain(k), ask: RAISE[p] })
const UP: Part = { say: "Are you going up to the big one, or down to the small one?", right: "Up, so multiply", wrong: [{ t: "Down, so divide", say: "You know the small one's. You want the big one's." }], yes: "Yes, going up means multiplying." }
const DOWN: Part = { say: "Are you going up to the big one, or down to the small one?", right: "Down, so divide", wrong: [{ t: "Up, so multiply", say: "You know the big one's. You want the small one's." }], yes: "Yes, going down means dividing." }
/** Up to the big one by a factor, or down to the small one. */
const reach = (x: number, f: number, up: boolean): Step => ({ v: up ? x * f : x / f, as: `${plain(x)}${up ? "×" : "÷"}${plain(f, 3)}`, start: `${plain(x)}${up ? "×" : "÷"}`, ask: up ? UP : DOWN })

/** An area (`p` 2) or a volume (3) from two matching lengths and the other one's. `sides`: which lengths match, asked first. `name`: what is asked for, in words ("the area of $XYZ$"). */
export const grow = (o: { big: number; small: number; p: 2 | 3; x: number; up: boolean; sides: Step["ask"]; name: string }): Work => {
  const { big, small, p, x, up } = o, k = big / small, f = k ** p, by = (n: number) => (up ? x * n : x / n), sign = up ? "×" : "÷"
  const one: Step = { v: k, unit: "", name: SF, as: `${big}÷${small}`, start: `${big}÷`, ask: o.sides }
  return sim({
    ways: [[one, raise(k, p), reach(x, f, up)], [one, { v: by(f), as: `${x}${sign}${plain(k)}${POWER[p]}` }], [{ v: by(f), as: `${x}${sign}(${big}÷${small})${POWER[p]}` }]],
    ops: POWERS, unit: UNIT[p], dp: 3, end: ending(by(f), o.name, UNIT[p].replace(/\\text\{ cm\}\^(\d)/, " cm$^$1$")),
    slips: [
      { v: by(k), say: `That's what a length does. ${p === 2 ? "An area needs the scale factor squared." : "A volume needs the scale factor cubed."}`, what: FACTOR[p] },
      { v: by(k ** (5 - p)), say: p === 2 ? "Cubed is for volumes. An area needs the scale factor squared." : "Squared is for areas. A volume needs the scale factor cubed.", what: FACTOR[p] }, { v: k ** (5 - p), say: p === 2 ? "Cubed is for volumes. An area needs the scale factor squared." : "Squared is for areas. A volume needs the scale factor cubed.", what: FACTOR[p] },
      { v: k * p, say: `$${plain(k)}^${p}$ is $${Array(p).fill(plain(k)).join(" \\times ")}$, not $${plain(k)} \\times ${p}$.`, what: p === 2 ? "squaring" : "cubing" }, { v: by(k * p), say: `$${plain(k)}^${p}$ is $${Array(p).fill(plain(k)).join(" \\times ")}$, not $${plain(k)} \\times ${p}$.`, what: p === 2 ? "squaring" : "cubing" },
      wrongWay(up ? x / f : x * f, up), wrongWay(up ? x / k : x * k, up), { v: big - small, say: "That's how much longer it is. Divide to get the scale factor.", what: SF }, { v: small / big, say: "Put the big one on top, so the scale factor is more than $1$.", what: SF },
    ],
  })
}
/** A length from two areas or two volumes and the other one's length. */
export const back = (o: { big: number; small: number; p: 2 | 3; x: number; up: boolean; name: string }): Work => {
  const { big, small, p, x, up } = o, f = big / small, k = rootOf(f, p), by = (n: number) => (up ? x * n : x / n), sign = up ? "×" : "÷", whole = [big, small].map(n => rootOf(n, p)).every(n => Math.abs(n - Math.round(n)) < 1e-9)
  const one: Step = { v: f, unit: "", name: FACTOR[p], as: `${big}÷${small}`, start: `${big}÷`, ask: { say: `You know both ${THING[p]}s. What does big $\\div$ small give you?`, right: `${FACTOR[p][0].toUpperCase()}${FACTOR[p].slice(1)}`, wrong: [{ t: "The scale factor", say: `That one is for lengths. These are ${THING[p]}s.` }], yes: `Yes, because these are ${THING[p]}s.` } }
  const last = reach(x, k, up), a = Math.round(rootOf(big, p)), b = Math.round(rootOf(small, p)), roots = whole ? [{ v: a, unit: "", name: SF }, { v: b, unit: "", name: SF }].map((s, i) => ({ ...s, name: i ? "the small length in the ratio" : "the big length in the ratio" })) : []
  return sim({
    ways: [[one, undo(f, p), last], [{ ...undo(f, p), as: `${ROOT[p]}(${big}÷${small})` }, last], [{ v: by(k), as: `${x}${sign}${ROOT[p]}(${big}÷${small})` }], ...(whole ? [[{ v: by(k), as: up ? `${x}×${a}÷${b}` : `${x}×${b}÷${a}` }]] : [])],
    also: roots, ops: POWERS, unit: CM, dp: 3, end: ending(by(k), o.name, " cm"),
    slips: [
      { v: by(f), say: `That's the ${THING[p]} factor. A length needs its ${p === 2 ? "square" : "cube"} root.`, what: SF },
      { v: rootOf(f, p === 2 ? 3 : 2), say: p === 2 ? "A cube root is for volumes. These are areas." : "A square root is for areas. These are volumes.", what: SF }, { v: by(rootOf(f, p === 2 ? 3 : 2)), say: p === 2 ? "A cube root is for volumes. These are areas." : "A square root is for areas. These are volumes.", what: SF },
      { v: f / p, say: p === 2 ? "Halving doesn't undo a square. Take the square root." : "Dividing by $3$ doesn't undo a cube. Take the cube root.", what: SF }, { v: by(f / p), say: p === 2 ? "Halving doesn't undo a square. Take the square root." : "Dividing by $3$ doesn't undo a cube. Take the cube root.", what: SF },
      wrongWay(up ? x / k : x * k, up), wrongWay(up ? x / f : x * f, up), { v: small / big, say: "Put the big one on top, so the factor is more than $1$.", what: FACTOR[p] }, { v: big - small, say: "That's how much bigger it is. Divide instead.", what: FACTOR[p] },
    ],
  })
}
