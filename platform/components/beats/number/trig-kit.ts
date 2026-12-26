/**
 * Sides and angles of triangles worked out line by line on the open board:
 * sin, cos and tan in a right-angled triangle, and the sine rule, the cosine
 * rule and ½ab sin C in any other. Each step has the small questions asked
 * about it (which sides, which rule, how to get it on its own), and the words
 * for what goes wrong with it.
 */

import type { Vec } from "../geometry"
import type { Part } from "./openwords"
import { type Step, type Work, TRIG } from "./openwork"
import { CM, pyth } from "./pyth-kit"
import { three } from "./mens-kit"
import { type Scene, GREEN } from "./scene"
import { type GeoSpec, geoLit, geoSeg } from "./geo"

export type Fn = "sin" | "cos" | "tan"
type Slips = NonNullable<Work["slips"]>
type Show = (S: Scene) => void

const D = Math.PI / 180
export const fn = (f: Fn, th: number) => Math[f](th * D)
export const inv = (f: Fn, x: number) => (f === "sin" ? Math.asin(x) : f === "cos" ? Math.acos(x) : Math.atan(x)) / D
const FNS: Fn[] = ["sin", "cos", "tan"]
const PAIR: Record<Fn, [string, string]> = { sin: ["O", "H"], cos: ["A", "H"], tan: ["O", "A"] }
const both = (f: Fn) => `$${PAIR[f][0]}$ and $${PAIR[f][1]}$`
const WORDS: Record<Fn, string> = { sin: "the opposite and the hypotenuse", cos: "the adjacent and the hypotenuse", tan: "the opposite and the adjacent" }
const deg = (t: number) => `${t}^\\circ`
/** An angle named by three letters, with its corner marked, as papers write it after sin, cos or tan. */
const hat = (x: string) => (/^[A-Z]{3}$/.test(x) ? `${x[0]}\\hat{${x[1]}}${x[2]}` : x)
export const one = (v: number) => v.toFixed(1)

/** A question's working, with every wrong value that is really a good one left out. The pad has sin, cos and tan. */
export const trig = (W: Work): Work => pyth({ ops: TRIG, ...W })
export const endSide = (v: number, name: string, unit = " cm") => `Yes${name.length > 18 ? ". It" : `, ${name}`} is $${three(v)}$${unit}${Math.abs(v - Number(three(v))) < 1e-9 ? "" : " to $3$ significant figures"}.`
export const endAngle = (v: number, name: string) => `Yes, angle $${name}$ is $${one(v)}^\\circ$.`

// ── right-angled triangles ───────────────────────────────────────────────

const WHICH = "which rule to use", OP = "multiplying or dividing"

/** Which two sides are these, seen from the angle? */
const sides = (f: Fn, from: string, a: string, b: string, show?: Show): Part => ({
  say: `From ${from.replace("the angle with the ground", "that angle")}, which sides are $${a}$ and $${b}$?`, right: both(f),
  wrong: [f === "sin" ? { t: both("cos"), say: "One of them is across from the angle. That's the opposite." } : f === "cos" ? { t: both("sin"), say: "One of them touches the angle. That's the adjacent." } : { t: both("sin"), say: "The hypotenuse is across from the right angle, not these." }],
  yes: `Yes, ${WORDS[f]}.`, show,
})
const ruleOf = (f: Fn, then: string): Part => ({
  say: `Which rule uses ${both(f)}?`, right: `$\\${f}$`, wrong: FNS.filter(g => g !== f).map(g => ({ t: `$\\${g}$`, say: `$\\${g}$ uses ${both(g)}.` })), yes: `Yes. So ${then}.`,
})

/**
 * A side from an angle and another side. `over`: the side wanted is on top in
 * the rule (sin 38° = x/12), so it is a multiplication; else it is underneath.
 */
export interface SideQ { f: Fn; th: number; k: number; x: string; over: boolean; /** the angle, in words: "the $18^\\circ$ angle" */ from?: string; /** the names of its two sides on the figure, lit as they are asked about */ on?: string[] }
export function sideStep(q: SideQ, o: Partial<Step> = {}): Step {
  const { f, th, k, x, over } = q, from = q.from ?? `the $${deg(th)}$ angle`, F = `\\${f} ${deg(th)}`
  return {
    v: over ? k * fn(f, th) : k / fn(f, th), as: `${k}${over ? "×" : "÷"}${f}(${th})`, start: `${k}${over ? "×" : "÷"}`,
    ask: [
      sides(f, from, String(k), x, q.on && (S => geoLit(S, q.on))),
      ruleOf(f, `$${F} = \\frac{${over ? x : k}}{${over ? k : x}}$`),
      over
        ? { say: `How do you get $${x}$ on its own?`, right: `Multiply by $${k}$`, wrong: [{ t: `Divide by $${k}$`, say: `$${k}$ is dividing $${x}$ already. Do the opposite.` }], yes: "Yes, that undoes the division." }
        : { say: `$${x}$ is underneath. How do you get it on its own?`, right: `Swap it with $${F}$`, wrong: [{ t: `Multiply by $${F}$`, say: `$${x}$ would still be underneath. Swap the two.` }], yes: "Yes, they swap places." },
    ], ...o,
  }
}
/** What goes wrong with it. `plus`: what else is added in the same answer. */
export function sideSlips(q: SideQ, plus = 0): Slips {
  const { f, th, k, x, over } = q, from = q.from ?? `the $${deg(th)}$ angle`
  return [
    { v: (over ? k / fn(f, th) : k * fn(f, th)) + plus, say: over ? `$${x}$ is on top in the rule, so multiply by $${k}$.` : `$${x}$ is underneath in the rule, so divide $${k}$ by the $\\${f}$.`, what: OP },
    { v: fn(f, th) / k, say: "That's upside down. Write the rule first, then swap.", what: OP },
    ...FNS.filter(g => g !== f).flatMap(g => [k * fn(g, th), k / fn(g, th)].map(v => ({ v: v + plus, say: `$\\${g}$ uses ${both(g)}. Which sides are they from ${from}?`, what: WHICH }))),
  ]
}
/** All of a question that only wants one side. */
export const sideWork = (q: SideQ, o: { name?: string; unit?: string; tag?: string } = {}): Work => {
  const s = sideStep(q), unit = o.unit ?? "cm"
  return trig({ ways: [[s]], also: [{ v: fn(q.f, q.th), name: `$\\${q.f} ${deg(q.th)}$`, unit: "" }], tag: o.tag ?? q.x, unit: `\\text{ ${unit}}`, end: endSide(s.v, o.name ?? `$${o.tag ?? q.x}$`, ` ${unit}`), slips: sideSlips(q) })
}

/** An angle from two sides: `n` over `d` in the rule. */
export interface AngleQ { f: Fn; n: number; d: number; /** its name: "ACB", or θ as "\\theta" */ x: string; from?: string; on?: string[] }
export function angleStep(q: AngleQ, o: Partial<Step> = {}): Step {
  const { f, n, d, x } = q, name = x.startsWith("\\") ? `$${x}$` : `angle $${x}$`
  return {
    v: inv(f, n / d), unit: "^\\circ", as: `${f}⁻¹(${n}÷${d})`, start: `${f}⁻¹(|)`,
    ask: [
      sides(f, q.from ?? name, String(n), String(d), q.on && (S => geoLit(S, q.on))),
      ruleOf(f, `$\\${f} ${hat(x)} = \\frac{${n}}{${d}}$`),
      { say: `What undoes the $\\${f}$?`, right: `$\\${f}^{-1}$`, wrong: [{ t: `Dividing by $\\${f}$`, say: `$\\${f}$ isn't a number, so you can't divide by it.` }], yes: `Yes, so take $\\${f}^{-1}$ of the fraction.` },
    ], ...o,
  }
}
export function angleSlips(q: AngleQ): Slips {
  const { f, n, d } = q
  return [
    { v: inv(f, d / n), say: `That's upside down. $${n}$ goes on top.`, what: "which side goes on top" },
    { v: fn(f, n / d), say: `That's $\\${f}$. To get an angle, use $\\${f}^{-1}$.`, what: `using $\\${f}^{-1}$` },
    { v: d / n, say: `That's upside down. $${n}$ goes on top.`, what: "which side goes on top" },
    ...FNS.filter(g => g !== f).flatMap(g => [inv(g, n / d), inv(g, d / n)].map(v => ({ v, say: `$\\${g}$ uses ${both(g)}. Which sides do you have here?`, what: WHICH }))),
  ]
}
export const angleWork = (q: AngleQ, o: { end?: string } = {}): Work => {
  const s = angleStep(q)
  return trig({ ways: [[s]], also: [{ v: q.n / q.d, name: `the $\\${q.f}$ of the angle`, unit: "" }], tag: q.x.startsWith("\\") ? q.x : `\\text{angle } ${q.x}`, unit: "^\\circ", end: o.end ?? endAngle(s.v, q.x), slips: angleSlips(q) })
}

// ── any triangle ─────────────────────────────────────────────────────────

const PAIRS = "the full pair", TAKE = "what to take away"

/** The third angle of a triangle. */
export const thirdAngle = (a: number, b: number, name: string, o: Partial<Step> = {}): Step => ({
  v: 180 - a - b, unit: "^\\circ", name: `angle $${name}$`, as: `180−${a}−${b}`, start: "180−",
  ask: { say: "You need the angle across from a side. Which is missing?", right: `Angle $${name}$`, wrong: [{ t: "None of them", say: "Look across from the side you know. Is its angle there?" }], yes: "Yes. The three angles add up to $180^\\circ$." }, ...o,
})

/** A side by the sine rule: the side k and the angle K across from it, and the angle X across from the side wanted. */
export interface SineQ { k: number; K: number; X: number; x: string; /** what is said for a wrong pair: an angle that is not across from k */ }
export const sineStep = (q: SineQ, o: Partial<Step> = {}): Step => ({
  v: (q.k * fn("sin", q.X)) / fn("sin", q.K), as: `${q.k}×sin(${q.X})÷sin(${q.K})`, start: `${q.k}×`,
  ask: [
    { say: "Which side and angle make a full pair?", right: `$${q.k}$ and $${deg(q.K)}$`, wrong: [{ t: `$${q.k}$ and $${deg(q.X)}$`, say: `$${deg(q.X)}$ isn't across from $${q.k}$. A pair is across from each other.` }], yes: `Yes. So $\\frac{${q.x}}{\\sin ${deg(q.X)}} = \\frac{${q.k}}{\\sin ${deg(q.K)}}$.` },
    { say: `How do you get $${q.x}$ on its own?`, right: `Multiply by $\\sin ${deg(q.X)}$`, wrong: [{ t: `Divide by $\\sin ${deg(q.X)}$`, say: `It's dividing $${q.x}$ already. Do the opposite.` }], yes: "Yes, that undoes the division." },
  ], ...o,
})
export const sineSlips = (q: SineQ, plus = 0): Slips => {
  const s = (t: number) => fn("sin", t), at = (v: number, say: string, what: string) => ({ v: v + plus, say, what })
  return [
    at((q.k * s(q.K)) / s(q.X), `Each side goes over the sin of the angle across from it. $${q.k}$ goes over $\\sin ${deg(q.K)}$.`, PAIRS),
    at((q.k * q.X) / q.K, "Use the $\\sin$ of each angle, not the angle itself.", "using sin"),
    at(q.k * s(q.X), `Now divide by $\\sin ${deg(q.K)}$ too.`, PAIRS),
    at(q.k * s(q.K), `$${q.k}$ goes over $\\sin ${deg(q.K)}$, so divide by it.`, PAIRS),
    at(q.k / s(q.X) / s(q.K), `Multiply by $\\sin ${deg(q.X)}$. Don't divide by it.`, OP),
  ]
}
/** Good values on the way to it. */
export const sineAlso = (q: SineQ): NonNullable<Work["also"]> => [{ v: q.k / fn("sin", q.K), name: "the full pair", unit: "" }, { v: fn("sin", q.X), name: `$\\sin ${deg(q.X)}$`, unit: "" }, { v: fn("sin", q.K), name: `$\\sin ${deg(q.K)}$`, unit: "" }]

/** An angle by the sine rule: it is across from the side s, and the side k is across from the angle K. */
export interface SineAngleQ { s: number; k: number; K: number; x: string }
export const sineAngleSteps = (q: SineAngleQ): Step[] => {
  const r = (q.s * fn("sin", q.K)) / q.k, name = hat(q.x)
  return [
    { v: r, unit: "", name: "the $\\sin$ of the angle", as: `${q.s}×sin(${q.K})÷${q.k}`, start: `${q.s}×sin(${q.K})`, ask: [
      { say: "Which side and angle make a full pair?", right: `$${q.k}$ and $${deg(q.K)}$`, wrong: [{ t: `$${q.s}$ and $${deg(q.K)}$`, say: `$${deg(q.K)}$ isn't across from $${q.s}$. A pair is across from each other.` }], yes: `Yes. So $\\frac{\\sin ${name}}{${q.s}} = \\frac{\\sin ${deg(q.K)}}{${q.k}}$.` },
      { say: `How do you get $\\sin ${name}$ on its own?`, right: `Multiply by $${q.s}$`, wrong: [{ t: `Divide by $${q.s}$`, say: `$${q.s}$ is dividing it already. Do the opposite.` }], yes: "Yes, that undoes the division." },
    ] },
    { v: inv("sin", r), unit: "^\\circ", as: `sin⁻¹(${Number(r.toFixed(4))})`, start: "sin⁻¹(|)", ask: { say: "That's the $\\sin$ of the angle. How do you get the angle?", right: "Take $\\sin^{-1}$", wrong: [{ t: "Divide by $\\sin$", say: "$\\sin$ isn't a number, so you can't divide by it." }], yes: "Yes, $\\sin^{-1}$ undoes $\\sin$." } },
  ]
}
export const sineAngleSlips = (q: SineAngleQ): Slips => {
  const s = fn("sin", q.K), w = [(q.k * s) / q.s, q.s / q.k, (q.s * q.K) / q.k, q.s / (q.k * s)]
  return w.flatMap((v, i) => [v, ...(i < 2 ? [inv("sin", v)] : [])].map(x => ({ v: x, say: i === 0 ? `$${deg(q.K)}$ is across from $${q.k}$, so those two go together.` : i === 1 ? `Don't leave out the $\\sin ${deg(q.K)}$.` : i === 2 ? "Use the $\\sin$ of the angle, not the angle itself." : "That's upside down. The $\\sin$ goes on top this time.", what: i === 2 ? "using sin" : PAIRS })))
}

/** A side by the cosine rule: a and b with the angle C between them. */
export interface CosQ { a: number; b: number; C: number; x: string }
export const cosSquare = ({ a, b, C }: CosQ) => a * a + b * b - 2 * a * b * fn("cos", C)
export const cosSteps = (q: CosQ, last: Partial<Step> = {}): Step[] => {
  const { a, b, C, x } = q, sq = cosSquare(q)
  return [
    { v: sq, unit: "", name: `$${x}^2$`, as: `${a}²+${b}²−2×${a}×${b}×cos(${C})`, start: `${a}²+${b}²−`, ask: [
      { say: "You have two sides and the angle between. Which rule?", right: "The cosine rule", wrong: [{ t: "The sine rule", say: "That needs a side and the angle across from it." }], yes: `Yes. Square the two sides and add them.` },
      { say: "And what do you take away from that?", right: `$2 \\times ${a} \\times ${b} \\times \\cos ${deg(C)}$`, wrong: [{ t: `$2 \\times ${a} \\times ${b}$`, say: "That leaves out the angle. It needs the $\\cos$ too." }], yes: "Yes, the two sides, doubled, and the $\\cos$." },
    ] },
    { v: Math.sqrt(sq), as: `√(${Number(sq.toFixed(2))})`, start: "√(|)", ask: { say: `That's $${x}^2$. How do you get $${x}$?`, right: "Take the square root", wrong: [{ t: "Halve it", say: "Halving doesn't undo a square." }], yes: "Yes, the square root undoes the square." }, ...last },
  ]
}
/** The same in one line. */
export const cosLine = ({ a, b, C }: CosQ): Step => ({ v: Math.sqrt(cosSquare({ a, b, C, x: "" })), as: `√(${a}²+${b}²−2×${a}×${b}×cos(${C}))` })
export const cosSlips = ({ a, b, C }: CosQ): Slips => {
  const c = fn("cos", C), S = a * a + b * b, P = 2 * a * b, take = "Work out $2ab\\cos C$ first, then take it away."
  const w: [number, string, string][] = [
    [S, "That's Pythagoras, and there's no right angle here.", TAKE], [(S - P) * c, take, "the order of the cosine rule"], [S + P * c, "Take it away. Don't add it.", TAKE],
    [S - (P / 2) * c, "It's $2$ times the two sides. You left out the $2$.", TAKE], [S - P * fn("sin", C), "This rule has $\\cos$ in it, not $\\sin$.", "cos, not sin"], [S - P, "Multiply by the $\\cos$ of the angle too.", TAKE], [a + b - P * c, "Square the two sides first.", "the squares"],
  ]
  return w.flatMap(([v, say, what]) => [{ v, say, what }, { v: Math.sqrt(v), say, what }])
}

/** An angle by the cosine rule: across from the side c, between a and b. */
export interface CosAngleQ { a: number; b: number; c: number; x: string }
export const cosOf = ({ a, b, c }: CosAngleQ) => (a * a + b * b - c * c) / (2 * a * b)
export const cosAngleSteps = (q: CosAngleQ): Step[] => {
  const { a, b, c, x } = q, r = cosOf(q)
  return [
    { v: r, unit: "", name: "the $\\cos$ of the angle", as: `(${a}²+${b}²−${c}²)÷(2×${a}×${b})`, start: `(${a}²+${b}²−`, ask: [
      { say: "You have all three sides. Which rule finds an angle?", right: "The cosine rule", wrong: [{ t: "The sine rule", say: "That needs an angle to start with. You have none here." }], yes: "Yes, turned round to find the $\\cos$." },
      { say: `Which side is across from angle $${x}$?`, right: `$${c}$`, wrong: [{ t: `$${a}$`, say: "That one touches the angle. Look across from it." }], yes: `Yes, so $${c}^2$ is the one you take away.` },
      { say: "And what does it all go over?", right: `$2 \\times ${a} \\times ${b}$`, wrong: [{ t: `$2 \\times ${a} \\times ${c}$`, say: "Use the two sides that touch the angle." }], yes: "Yes, the two sides that touch the angle." },
    ] },
    { v: inv("cos", r), unit: "^\\circ", as: `cos⁻¹(${String(Number(r.toFixed(5))).replace("-", "−")})`, start: "cos⁻¹(|)", ask: { say: "That's the $\\cos$ of the angle. How do you get the angle?", right: "Take $\\cos^{-1}$", wrong: [{ t: "Divide by $\\cos$", say: "$\\cos$ isn't a number, so you can't divide by it." }], yes: "Yes, $\\cos^{-1}$ undoes $\\cos$." } },
  ]
}
export const cosAngleLine = (q: CosAngleQ): Step => ({ v: inv("cos", cosOf(q)), unit: "^\\circ", as: `cos⁻¹((${q.a}²+${q.b}²−${q.c}²)÷(2×${q.a}×${q.b}))` })
export const cosAngleSlips = ({ a, b, c, x }: CosAngleQ): Slips => {
  const up = a * a + b * b - c * c
  const w: [number, string, string][] = [
    [(a * a + c * c - b * b) / (2 * a * c), `That's a different angle. The side across from $${x}$ is $${c}$.`, "which side to take away"], [(b * b + c * c - a * a) / (2 * b * c), `That's a different angle. The side across from $${x}$ is $${c}$.`, "which side to take away"],
    [-up / (2 * a * b), `Take $${c}^2$ away from the other two.`, "which side to take away"], [up / (a * b), "Divide by $2$ as well.", "dividing by $2ab$"], [(a * a + b * b + c * c) / (2 * a * b), `Take $${c}^2$ away. Don't add it.`, "which side to take away"],
  ]
  return [...w.flatMap(([v, say, what]) => [{ v, say, what }, { v: inv("cos", v), say, what }]), { v: (up / 2) * a * b, say: "All of $2ab$ goes underneath. Put brackets round it.", what: "dividing by $2ab$" }, { v: up / 2, say: "Divide by the two sides as well.", what: "dividing by $2ab$" }]
}

/** The area from two sides and the angle between them. */
export interface HalfQ { a: number; b: number; C: number }
export const halfStep = ({ a, b, C }: HalfQ, o: Partial<Step> = {}): Step => ({
  v: 0.5 * a * b * fn("sin", C), as: `0.5×${a}×${b}×sin(${C})`, start: "0.5×",
  ask: [
    { say: "Two sides and the angle between. What's the area?", right: "$\\tfrac{1}{2}ab\\sin C$", wrong: [{ t: "$\\tfrac{1}{2}ab$", say: "That's only when the angle between them is $90^\\circ$." }], yes: "Yes. Now put the numbers in." },
  ], ...o,
})
export const halfSlips = ({ a, b, C }: HalfQ, k = 1): Slips => [
  { v: a * b * fn("sin", C) * k, say: "That's the whole parallelogram. A triangle is half of it.", what: "the half" },
  { v: 0.5 * a * b * k, say: `The angle isn't $90^\\circ$. Multiply by $\\sin ${deg(C)}$ too.`, what: "the sin" },
  { v: 0.5 * a * b * fn("cos", C) * k, say: "The area uses $\\sin$, not $\\cos$.", what: "sin, not cos" },
  { v: 0.5 * a * b * C * k, say: `Use $\\sin ${deg(C)}$, not $${C}$.`, what: "the sin" },
]

// ── figures ──────────────────────────────────────────────────────────────

/** Points turned about the first one (degrees, anticlockwise). */
export const turned = (pts: Record<string, Vec>, t: number): Record<string, Vec> => {
  const [o] = Object.values(pts), c = Math.cos(t * D), s = Math.sin(t * D)
  return Object.fromEntries(Object.entries(pts).map(([n, p]) => { const x = p[0] - o[0], y = p[1] - o[1]; return [n, [o[0] + x * c - y * s, o[1] + x * s + y * c] as Vec] }))
}
/** From a point, a length in a direction (degrees, anticlockwise from straight right). */
export const go = (p: Vec, r: number, t: number): Vec => [p[0] + r * Math.cos(t * D), p[1] + r * Math.sin(t * D)]
/** A side found on the way, written on the figure in green. */
export const found = (a: string, b: string, v: number, left?: boolean): Show => S => geoSeg(S, { a, b, tex: three(v), left, col: GREEN })
export const spec = (o: GeoSpec): GeoSpec => o
export { CM }
