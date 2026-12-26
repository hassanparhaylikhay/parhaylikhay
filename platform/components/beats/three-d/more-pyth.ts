/**
 * Pythagoras in 3D: what the student works out for themselves where the
 * lesson used to say it, and exam questions and the check on the number
 * board, line by line. The lesson's own four exam questions, one step at a
 * time on its solids, come first.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type GeoSpec, geoLit, geoSeg } from "../number/geo"
import type { Beat as NumberBeat } from "../number/kit"
import { type CheckQ, type Q, checkUp, led, practise } from "../number/open-kit"
import type { Part } from "../number/openwords"
import type { Step, Work } from "../number/openwork"
import { ending, three } from "../number/mens-kit"
import { CM, addSlips, longest, lone, ownWork, pyth, root, worked } from "../number/pyth-kit"
import { type Scene, PINK, YELLOW } from "../number/scene"
import { crate } from "../number/solid-figs"
import { pyramid } from "../number/solid-kit"
import { BEATS } from "./beats-pyth"

export const OWN = rework(BEATS, {
  asks: {
    "dashed-why": { say: "Why are some edges dashed?", options: ["They're hidden behind the box", "They're shorter"], no: "Look at where the dashed ones are. Could you see them on a real box?", yes: "A *dashed* edge is at the back, hidden behind the box." },
    upright: { say: "How does $CG$ stand on the floor?", options: ["Straight up", "Leaning over"], no: "It's an edge of the box. Does it lean?" },
    two: { say: "How many times did we use Pythagoras?", options: ["Twice", "Once"], no: "First we found $EG$. Then we found $EC$.", hide: S => { S.eqFn = null } },
    "all-three": { say: "Which lengths of the box are in this line?", options: ["All three of them", "The length and the width"], no: "Watch which edge lights up with each number." },
    "x2-long": { say: "What is $19$ in this triangle?", options: ["The longest side", "A short side"], no: "Find the right angle. Which side is across from it?" },
    "x3-long": { say: "What is $9.5$ in this triangle?", options: ["The longest side", "A short side"], no: "Find the right angle. Which side is across from it?" },
  },
})

type Slips = NonNullable<Work["slips"]>
const what = "the squares"
/** A figure with something written on one of its lines. */
export const mark = (s: GeoSpec, id: string, o: { tex?: string; col?: string; left?: boolean; dash?: boolean }): GeoSpec => ({ ...s, segs: s.segs!.map(x => ((x.id ?? x.a + x.b) === id ? { ...x, ...o } : x)) })
const line = (a: string, b: string, o: { tex?: string; col?: string; left?: boolean } = {}) => ({ a, b, dash: true, ...o })

// ── right across a cuboid ────────────────────────────────────────────────

/** The names of the three points: where the line starts, the corner under its end, and its end. */
interface Box { l: number; w: number; h: number; from: string; under: string; to: string }
const acrossWork = ({ l, w, h, from, under, to }: Box, o: { proof?: string } = {}): Work => {
  const floor = l * l + w * w, sq = floor + h * h, v = Math.sqrt(sq), name = `$${from}${to}$`, flat = `$${from}${under}$`
  const lit = (S: Scene) => { geoSeg(S, { a: from, b: under, dash: true, col: YELLOW }); geoLit(S, [], [[from, under, to]], true) }
  const inside: Part = { say: `Which right-angled triangle has ${name} in it?`, right: `$${from}${under}${to}$`, wrong: [{ t: "One on the front face", say: `${name} goes through the inside, not along a face.` }], yes: `Yes. It stands up on ${flat}, the line across the floor.`, show: lit }
  const all: Part = { say: `So which lengths go into ${name}?`, right: "The length, the width and the height", wrong: [{ t: "The length and the height", say: `You need ${flat} for that, and the width is in it too.` }], yes: "Yes, square all three and add them." }
  return pyth({
    ways: [
      [{ v: sq, unit: "", name: `$${from}${to}^2$`, as: `${l}²+${w}²+${h}²`, start: `${l}²+`, ask: [inside, all] }, root(sq)],
      [{ v: floor, unit: "", name: `$${from}${under}^2$`, as: `${l}²+${w}²`, show: S => geoSeg(S, { a: from, b: under, dash: true }) }, { v: sq, unit: "", name: `$${from}${to}^2$`, as: `${floor}+${h}²`, start: `${floor}+`, ask: { say: `That's across the floor. What goes with it to make ${name}?`, right: `The height, $${h}$`, wrong: [{ t: `The width, $${w}$`, say: "The width is in it already." }], yes: "Yes, square it and add it on.", show: lit } }, root(sq)],
      [{ v, as: `√(${l}²+${w}²+${h}²)` }],
    ],
    also: [...lone(l, w, h), { v: Math.sqrt(floor), name: flat }], tag: `${from}${to}`, unit: CM, ...(o.proof ? { proof: 2 } : {}),
    end: o.proof ? `Yes, $${v.toFixed(2)}$ is $${o.proof}$ to $1$ decimal place.` : ending(v, name, " cm"),
    slips: [
      { v: l + w + h, say: "Square them first, then add.", what }, { v: (l + w + h) ** 2, say: "Square each one by itself, then add.", what },
      ...[[l * l + h * h, "the width"], [w * w + h * h, "the length"]].flatMap(([s, x]) => [s as number, Math.sqrt(s as number)].map(n => ({ v: n, say: `That's only across one face. You left out ${x}.`, what: "which lengths to use" }))),
      { v: l * w * h, say: "That's the volume. A length needs Pythagoras.", what: "which rule to use" },
    ],
  })
}
/** The height of a cuboid from its long diagonal. */
const upWork = ({ l, w, from, under, to }: Omit<Box, "h">, d: number): Work => {
  const floor = l * l + w * w, sq = d * d - floor, v = Math.sqrt(sq), side = [under, to].sort().join(""), name = `$${side}$`, flat = `$${from}${under}$`
  const lit = (S: Scene) => { geoSeg(S, { a: from, b: under, dash: true, col: YELLOW }); geoLit(S, [], [[from, under, to]], true) }
  const inside: Part = { say: `Which triangle has ${name} and the $${d}$ in it?`, right: `$${from}${under}${to}$`, wrong: [{ t: "One on the floor", say: `${name} stands straight up. It isn't on the floor.` }], yes: `Yes, and it has a right angle at $${under}$.`, show: lit }
  return pyth({
    ways: [
      [{ v: sq, unit: "", name: `$${side}^2$`, as: `${d}²−${l}²−${w}²`, start: `${d}²−`, ask: [inside, { say: `$${d}$ is the longest side. What do you do with the squares?`, right: "Take them away", wrong: [{ t: "Add them on", say: "They're part of the longest side's square already." }], yes: `Yes, take $${l}^2$ and $${w}^2$ away.` }] }, root(sq)],
      [{ v: floor, unit: "", name: `$${from}${under}^2$`, as: `${l}²+${w}²`, show: S => geoSeg(S, { a: from, b: under, dash: true }) }, { v: sq, unit: "", name: `$${side}^2$`, as: `${d}²−${floor}`, start: `${d}²−`, ask: { say: `That's ${flat} squared, a short side. What do you do with it?`, right: `Take it from $${d}^2$`, wrong: [{ t: `Add it to $${d}^2$`, say: `$${d}$ is the longest side, so subtract.` }], yes: "Yes, that leaves the other short side.", show: lit } }, root(sq)],
      [{ v, as: `√(${d}²−${l}²−${w}²)` }],
    ],
    also: [...lone(l, w, d), { v: Math.sqrt(floor), name: flat }], tag: side, unit: CM, end: ending(v, name, " cm"),
    slips: [
      ...[d * d + floor, d * d - l * l + w * w].flatMap(s => [s, Math.sqrt(s)].map(n => ({ v: n, say: `$${d}$ is the longest side, so take both squares away.`, what: "adding or subtracting" }))),
      ...[[d * d - l * l, w], [d * d - w * w, l]].flatMap(([s, x]) => [s, Math.sqrt(s)].map(n => ({ v: n, say: `Take $${x}^2$ away as well.`, what: "which lengths to use" }))),
      { v: Math.abs(d - l - w), say: "Square them first, then subtract.", what },
    ],
  })
}

/** 2021 June, Paper 21, part (b)(i) of a question on a cuboid. */
export interface Tr { l: number; w: number; h: number }
export const trText = (o: Tr) => `The diagram shows a cuboid. $TW = ${o.l}$ cm, $WV = ${o.w}$ cm and $RV = ${o.h}$ cm.`
export const trFig = (o: Tr, more: Parameters<typeof crate>[4] = {}): GeoSpec => crate(o.l, o.w, o.h, "TWVUPSRQ", { l: String(o.l), w: String(o.w), h: String(o.h), ...more, segs: [line("T", "R"), ...more.segs ?? []] })
const TR = (id: string, say: string, o: Tr) => { const v = Math.hypot(o.l, o.w, o.h).toFixed(1); return worked(id, say, `${trText(o)} (i) Show that $TR = ${v}$ cm, correct to $1$ decimal place.`, acrossWork({ ...o, from: "T", under: "V", to: "R" }, { proof: v }), trFig(o)) }

/** 2024 November, Paper 11, question 25. */
const CG = (id: string, say: string, l: number, w: number, d: number) => worked(id, say, `The diagram shows a cuboid. $EH = ${l}$ cm, $HG = ${w}$ cm and $EC = ${d}$ cm. Calculate $CG$.`, upWork({ l, w, from: "E", under: "G", to: "C" }, d),
  crate(l, w * 1.25, l * 0.45, "EHGFADCB", { l: String(l), w: String(w), h: "?", segs: [line("E", "C", { tex: String(d), left: true })] }))

/** 2023 November, Paper 21: a cuboid on a square, from its volume. */
const VOL = (id: string, say: string, h: number, vol: number): Q => {
  const base = vol / h, s = Math.sqrt(base), sq = 2 * base + h * h, v = Math.sqrt(sq), side = Number(s.toFixed(2))
  return worked(id, say, `The diagram shows a cuboid with a square base. The height of the cuboid is $${h}$ cm. The volume of the cuboid is $${vol}$ cm$^3$. Calculate $PQ$.`, pyth({
    ways: [[
      { v: base, unit: "\\text{ cm}^{2}", name: "the area of the base", as: `${vol}÷${h}`, start: `${vol}÷`, ask: [{ say: "$PQ$ needs the base's sides. What gives you those?", right: "The volume and the height", wrong: [{ t: "Only the height", say: "The height says nothing about the base. What else is given?" }], yes: "Yes. The volume is the area of the base times the height." }, { say: "So how do you get the area of the base?", right: "Divide the volume by the height", wrong: [{ t: "Multiply them", say: "The height is multiplying the area already. Do the opposite." }], yes: "Yes, that undoes it." }] },
      { v: s, name: "a side of the base", as: `√(${base})`, start: "√(|)", ask: { say: "That's the area of a square. How do you get its side?", right: "Take the square root", wrong: [{ t: "Divide by $4$", say: "That's a perimeter. A square's area is side times side." }], yes: "Yes, the square root undoes the square." } },
      { v: sq, unit: "", name: "$PQ^2$", as: `${side}²+${side}²+${h}²`, start: `${side}²+`, ask: { say: "$PQ$ goes right through the box. Which lengths go into it?", right: "Both sides of the base and the height", wrong: [{ t: "One side of the base and the height", say: "That only goes across one face." }], yes: "Yes, square all three and add them." } },
      root(Number(sq.toFixed(2))),
    ], [{ v: base, unit: "\\text{ cm}^{2}", name: "the area of the base", as: `${vol}÷${h}` }, { v: sq, unit: "", name: "$PQ^2$", as: `${base}+${base}+${h}²` }, root(Number(sq.toFixed(2)))]],
    also: [{ v: 2 * base, unit: "", name: "the square of the line across the base" }, { v: Math.sqrt(2 * base), name: "the line across the base" }, ...lone(h)], tag: "PQ", unit: CM, end: ending(v, "$PQ$", " cm"),
    slips: [{ v: vol * h, say: "The height is multiplying the area already, so divide by it.", what: "the area of the base" }, { v: base / 2, say: "Halving doesn't undo a square. Take the square root.", what: "the side of a square" }, { v: base / 4, say: "That's a perimeter. A square's area is side times side.", what: "the side of a square" }, ...[base + h * h, Math.sqrt(base + h * h)].map(n => ({ v: n, say: "That only goes across one face. You need both sides of the base.", what: "which lengths to use" })), { v: 2 * s + h, say: "Square them first, then add.", what }],
  }), crate(4.2, 4.2, 8, "PbcdefQh", { h: String(h), segs: [line("P", "Q", { col: PINK })] }))
}

// ── pyramids ─────────────────────────────────────────────────────────────

const LET = { A: "A", B: "D", C: "C", D: "B", E: "F", F: "E" }
/** 2020 June, Paper 22, question 10: ABCDE on a rectangle, its top E over F. */
export interface Tent { ad: number; dc: number; ec: number }
export const tentText = (o: Tent) => `$ABCDE$ is a rectangular-based pyramid. $AC$ and $BD$ intersect at $F$. $EF$ is perpendicular to $FC$. $AD = ${o.ad}$ cm, $DC = ${o.dc}$ cm and $EC = ${o.ec}$ cm.`
export const tentFig = (o: Tent): GeoSpec => pyramid(o.ad, o.dc, Math.sqrt(o.ec ** 2 - (o.ad ** 2 + o.dc ** 2) / 4), { l: String(o.ad), w: String(o.dc), edge: String(o.ec), names: LET })
/** The height of a pyramid from its sloping edge: across the base, half of that, and up. */
const highWork = (a: number, b: number, e: number, n: { across: string; half: string; high: string; tri: string[] }, o: { proof?: string } = {}): Work => {
  const ac = a * a + b * b, fc = Math.sqrt(ac) / 2, sq = e * e - ac / 4, v = Math.sqrt(sq), r = Number(fc.toFixed(2)), lit = (S: Scene) => geoLit(S, [], [n.tri], true)
  const first: Part[] = [
    { say: `Which triangle has the height and the $${e}$ in it?`, right: `The one standing up on $${n.half}$`, wrong: [{ t: "A sloping face", say: "The height is inside the pyramid, not on a face." }], yes: `Yes. So you need $${n.half}$, half of $${n.across}$.`, show: lit },
    { say: `$${n.across}$ goes across the base. How do you find it?`, right: "Pythagoras on the base", wrong: [{ t: "Add the two sides", say: "The line straight across is shorter than that." }], yes: "Yes, the base has a right angle at each corner." },
  ]
  const last: Step[] = [{ v: sq, unit: "", name: `$${n.high}^2$`, as: `${e}²−${r}²`, start: `${e}²−`, ask: { say: `$${e}$ is the longest side. What do you do with the squares?`, right: "Subtract them", wrong: [{ t: "Add them", say: "That's for the longest side. You have that one already." }], yes: `Yes, take $${n.half}^2$ away.`, show: lit } }, root(Number(sq.toFixed(2)))]
  return pyth({
    ways: [
      [{ v: ac, unit: "", name: `$${n.across}^2$`, as: `${a}²+${b}²`, start: `${a}²+`, ask: first }, { v: fc, name: `$${n.half}$`, as: `√(${ac})÷2`, start: `√(${ac})÷`, ask: { say: `That's $${n.across}^2$. How do you get $${n.half}$?`, right: "Take the root, then halve it", wrong: [{ t: "Just take the root", say: `That's all of $${n.across}$. You want half of it.` }], yes: "Yes, the top is over the middle." } }, ...last],
      [{ v: ac, unit: "", name: `$${n.across}^2$`, as: `${a}²+${b}²` }, { v: ac / 4, unit: "", name: `$${n.half}^2$`, as: `${ac}÷4` }, { ...last[0], as: `${e}²−${ac / 4}` }, last[1]],
    ],
    also: [{ v: Math.sqrt(ac), name: `$${n.across}$` }, ...lone(a, b, e)], tag: n.high, unit: CM, ...(o.proof ? { proof: 2 } : {}), end: o.proof ? `Yes, $${v.toFixed(2)}$ is $${o.proof}$ to $1$ decimal place.` : ending(v, `$${n.high}$`, " cm"),
    slips: [
      ...[e * e - ac].filter(x => x > 0).flatMap(s => [s, Math.sqrt(s)].map(x => ({ v: x, say: `That takes all of $${n.across}$ away. $${n.half}$ is only half of it.`, what: "half of the diagonal" }))), { v: ac / 2, say: `Take the root before you halve, or divide by $4$.`, what: "half of the diagonal" },
      ...[e * e + ac / 4, Math.sqrt(e * e + ac / 4)].map(x => ({ v: x, say: `$${e}$ is the longest side, so subtract.`, what: "adding or subtracting" })), ...addSlips(a, b),
    ],
  })
}
const HIGH = (id: string, say: string, o: Tent) => { const v = Math.sqrt(o.ec ** 2 - (o.ad ** 2 + o.dc ** 2) / 4).toFixed(1); return worked(id, say, `${tentText(o)} (a) Show that $EF = ${v}$ cm, correct to $1$ decimal place.`, highWork(o.ad, o.dc, o.ec, { across: "AC", half: "FC", high: "EF", tri: ["E", "F", "C"] }, { proof: v }), tentFig(o)) }

// ── the check ────────────────────────────────────────────────────────────

const boxQ = (id: string, l: number, w: number, h: number) => ownWork(id, `The diagram shows a cuboid. $AB = ${l}$ cm, $BC = ${w}$ cm and $CG = ${h}$ cm. Work out the length of $AG$.`, acrossWork({ l, w, h, from: "A", under: "C", to: "G" }), crate(l, w, h, "ABCDEFGH", { l: String(l), w: String(w), h: String(h), segs: [line("A", "G", { col: PINK })] }))
const tallQ = (id: string, l: number, w: number, d: number) => ownWork(id, `The diagram shows a cuboid. $AB = ${l}$ cm, $BC = ${w}$ cm and $AG = ${d}$ cm. Work out the height, $CG$.`, upWork({ l, w, from: "A", under: "C", to: "G" }, d), crate(l, w, Math.sqrt(d * d - l * l - w * w), "ABCDEFGH", { l: String(l), w: String(w), h: "?", segs: [line("A", "G", { tex: String(d), left: true })] }))
const PYR = (s: number) => `A pyramid has a square base, $ABCD$, with sides of $${s}$ cm. Its top, $F$, is vertically above $E$, the centre of the base.`
/** Its sloping edge from its height. */
const edgeQ = (id: string, s: number, h: number) => {
  const ac = 2 * s * s, sq = ac / 4 + h * h, r = Number((Math.sqrt(ac) / 2).toFixed(2)), v = Math.sqrt(sq), lit = (S: Scene) => geoLit(S, [], [["F", "E", "C"]], true)
  const last: Step[] = [{ v: sq, unit: "", name: "$FC^2$", as: `${r}²+${h}²`, start: `${r}²+`, ask: { say: "$FC$ is the longest side. What do you do with the squares?", right: "Add them", wrong: [{ t: "Subtract them", say: "That's for a short side. $FC$ is across from the right angle." }], yes: "Yes, $EC^2$ and the height squared.", show: lit } }, root(Number(sq.toFixed(2)))]
  return ownWork(id, `${PYR(s)} $EF = ${h}$ cm. Work out the length of the sloping edge $FC$.`, pyth({
    ways: [
      [{ v: ac, unit: "", name: "$AC^2$", as: `${s}²+${s}²`, start: `${s}²+`, ask: [{ say: "Which right-angled triangle has $FC$ in it?", right: "$FEC$, standing up inside", wrong: [{ t: "$FBC$, a sloping face", say: "That one has no right angle." }], yes: "Yes. So you need $EC$, half of $AC$.", show: lit }, { say: "How do you find $AC$?", right: "Pythagoras on the base", wrong: [{ t: "Add the two sides", say: "The line straight across is shorter than that." }], yes: "Yes, the base has a right angle at $B$." }] }, { v: Math.sqrt(ac) / 2, name: "$EC$", as: `√(${ac})÷2`, start: `√(${ac})÷`, ask: { say: "That's $AC^2$. How do you get $EC$?", right: "Take the root, then halve it", wrong: [{ t: "Just take the root", say: "That's all of $AC$. You want half of it." }], yes: "Yes, $E$ is in the middle." } }, ...last],
      [{ v: ac, unit: "", name: "$AC^2$", as: `${s}²+${s}²` }, { v: ac / 4, unit: "", name: "$EC^2$", as: `${ac}÷4` }, { ...last[0], as: `${ac / 4}+${h}²` }, last[1]],
    ],
    also: [{ v: Math.sqrt(ac), name: "$AC$" }, ...lone(s, h)], tag: "FC", unit: CM, end: ending(v, "$FC$", " cm"),
    slips: [...[ac + h * h].flatMap(x => [x, Math.sqrt(x)].map(n => ({ v: n, say: "That uses all of $AC$. $EC$ is only half of it.", what: "half of the diagonal" }))), ...[(s * s) / 4 + h * h].flatMap(x => [x, Math.sqrt(x)].map(n => ({ v: n, say: "That goes to the middle of a side. $C$ is a corner.", what: "which triangle to use" }))), ...[Math.abs(h * h - ac / 4)].flatMap(x => [x, Math.sqrt(x)].map(n => ({ v: n, say: "$FC$ is the longest side, so add the squares.", what: "adding or subtracting" })))] as Slips,
  }), mark(pyramid(s, s, h, { l: String(s), w: String(s), h: String(h), edge: "?" }), "FC", { col: PINK }))
}
/** The height of a sloping face. */
const faceQ = (id: string, s: number, h: number) => {
  const W = longest(s / 2, h, "FM"), base = pyramid(s, s, h, { l: String(s), h: String(h), more: { M: [s, s / 2, 0] }, segs: [{ a: "F", b: "M", col: PINK }] }), lit = (S: Scene) => { geoSeg(S, { a: "E", b: "M", dash: true, col: YELLOW }); geoLit(S, [], [["F", "E", "M"]], true) }
  const half: Step = { v: s / 2, name: "$EM$", as: `${s}÷2`, start: `${s}÷`, show: S => geoSeg(S, { a: "E", b: "M", dash: true }), ask: [{ say: "Which right-angled triangle has $FM$ and the height in it?", right: "$FEM$, standing up inside", wrong: [{ t: "$FBC$, the sloping face", say: "The height isn't in that one." }], yes: "Yes. So you need $EM$.", show: lit }, { say: "$E$ is the centre. How long is $EM$?", right: `Half of $${s}$`, wrong: [{ t: `$${s}$`, say: "That's all the way across the base." }], yes: "Yes, it goes from the centre to the side." }] }
  return ownWork(id, `${PYR(s)} $EF = ${h}$ cm and $M$ is the midpoint of $BC$. Work out the length of $FM$.`, { ...W, ways: [[half, { ...W.ways[0][0], name: "$FM^2$" }, W.ways[0][1]], W.ways[1]], slips: [...[s * s + h * h].flatMap(x => [x, Math.sqrt(x)].map(n => ({ v: n, say: `$EM$ is only half of $${s}$.`, what: "half of the base" }))), ...W.slips!] },
    { ...base, names: { ...base.names as Record<string, string>, M: "M" } })
}
const rodQ = (id: string, l: number, w: number, h: number) => {
  const W = acrossWork({ l, w, h, from: "A", under: "C", to: "G" }), draw = (S: Scene) => geoLit(S, [])
  const own: Part = { say: "Which way does the longest stick lie?", right: "From a corner to the one furthest away", wrong: [{ t: "Along the longest edge", say: "It can be longer if it slants." }, { t: "Across the bottom", say: "It can be longer if it slants up too." }], yes: "Yes, right through the inside of the box.", show: draw }
  return ownWork(id, `A box is a cuboid, $${l}$ cm long, $${w}$ cm wide and $${h}$ cm high. Work out the length of the longest straight stick that fits inside it.`, { ...W, tag: "", end: `Yes, the longest stick is $${three(Math.hypot(l, w, h))}$ cm to $3$ significant figures.`, ways: [[{ ...W.ways[0][0], name: "its square", ask: [own, { say: "So which lengths go into it?", right: "The length, the width and the height", wrong: [{ t: "The length and the width", say: "That only goes across the bottom." }], yes: "Yes, square all three and add them." }] }, W.ways[0][1]], W.ways[2]], also: [...lone(l, w, h), { v: l * l + w * w, unit: "", name: "the square across the bottom" }, { v: Math.hypot(l, w), name: "the line across the bottom" }] })
}
const CHECK: CheckQ[] = [
  { ...boxQ("c-box", 9, 5, 6), what: "Right across a cuboid", like: boxQ("c-box-2", 8, 6, 5) },
  { ...tallQ("c-tall", 10, 7, 14), what: "A height from the long diagonal", like: tallQ("c-tall-2", 11, 6, 15) },
  { ...edgeQ("c-edge", 10, 12), what: "The sloping edge of a pyramid", like: edgeQ("c-edge-2", 8, 11) },
  { ...faceQ("c-face", 8, 9), what: "The height of a sloping face", like: faceQ("c-face-2", 12, 10) },
  { ...rodQ("c-rod", 40, 30, 20), what: "The longest stick in a box", like: rodQ("c-rod-2", 50, 35, 25) },
]

export const PAGE: NumberBeat[] = [
  ...titled("Exam questions on your own", [
    ...practise(TR("ex-tr", "This one is yours. Drag the box to turn it.", { l: 15, w: 10, h: 8 }), TR("ex-tr-2", "Now one like it.", { l: 14, w: 9, h: 7 })),
    ...practise(CG("ex-cg", "Now this one.", 6, 2, 7), CG("ex-cg-2", "Now one like it.", 12, 4, 13)),
    ...led(VOL("ex-vol", "", 8, 98), VOL("ex-vol-2", "", 9, 182.25), "We'll do this one together."),
    ...practise(HIGH("ex-high", "Now a pyramid, on your own.", { ad: 10, dc: 6, ec: 12 }), HIGH("ex-high-2", "Now one like it.", { ad: 9, dc: 7, ec: 13 })),
  ]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
