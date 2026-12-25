/**
 * Angles in polygons: what the student works out for themselves where the
 * lesson used to say it, words for the wrong answers, and the exam questions
 * and the check on the number board. A calculation can go by the exterior
 * angles or by the sum of the angles inside, in any order.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import type { Beat as NumberBeat } from "../number/kit"
import { roomCol } from "../number/kit"
import { meetOf, polar } from "../number/chase"
import { X, made } from "../number/chase-kit"
import { type GeoSpec, geo, geoAng } from "../number/geo"
import { type ChaseQ } from "../number/openchase"
import { type Step, type Work, workKind } from "../number/openwork"
import type { Part } from "../number/openwords"
import { type CheckQ, type Q, checkUp, practise } from "../number/open-kit"
import { type Scene, GREEN, PINK } from "../number/scene"
import { BEATS } from "./beats"

const D = "^\\circ"
const slip = (v: number, say: string) => ({ v, say })

export const OWN = rework(BEATS, {
  drop: ["angles", "sizes", "add", "check-540", "equal-sides", "any-pentagon", "interior", "all-five", "cannot-exist"],
  joins: { draw: "quad-name", diagonal: "two-triangles", "add-5": "pentagon", "add-6": "hexagon", stretch: "exterior", "walk-round": "once-round" },
  words: { draw: "Four straight sides make a *quadrilateral*.", "add-5": "It has five sides, so it's a *pentagon*.", "add-6": "It has six sides, so it's a *hexagon*." },
  says: { again: "Move the corners again. Watch the total.", end: `In summary, in any polygon the turns add up to $360${D}$.` },
  asks: {
    "always-360": {
      say: "What was the total every time?", options: [`$360${D}$`, `$180${D}$`, `$540${D}$`], no: "Add the four angles you see.",
      hide: S => { S.vis.sum.t = 0 },
    },
    "each-180": {
      say: "What do the angles of one triangle add up to?", options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "Think of the three corners torn off. They make a straight line.",
      then: "two-180", yes: `$180${D}$ each, so two triangles make $360${D}$.`, hide: S => { S.vis.triLabels.t = 0 },
    },
    "three-triangles": {
      say: "How many triangles does that make?", options: ["$3$", "$2$", "$5$"], no: "Count the pieces you've cut it into.",
      then: "sum-540", yes: `Three triangles make $3 \\times 180${D} = 540${D}$.`,
    },
    "sum-720": {
      say: "So what do a hexagon's angles add up to?", options: [`$720${D}$`, `$540${D}$`, `$1080${D}$`], no: `Four triangles, and $180${D}$ in each one.`,
      hide: S => { S.lineTex = null; S.vis.triLabels.t = 0 },
    },
    table: {
      say: "How many triangles are there, next to the sides?", options: ["Two fewer", "One fewer", "The same"], no: "Take one shape. How far is it from its sides to its triangles?",
      then: "minus-two",
    },
    "sum-1440": {
      say: "So what do its angles add up to?", options: [`$1440${D}$`, `$1800${D}$`, `$720${D}$`], no: `Eight triangles, and $180${D}$ in each one.`,
      hide: S => { S.lineTex = null },
    },
    rule: {
      say: "A polygon has $n$ sides. How many triangles?", options: ["$n - 2$", "$n$", "$n + 2$"], no: "Ten sides made eight triangles.",
      hide: S => { S.lineTex = null },
    },
    "equal-angles": {
      say: "Its six sides are equal now. What about its angles?", options: ["They're equal too", "They're all different"], no: "Look at the corners. Can you tell two of them apart?",
      yes: "*Regular* means equal sides and equal angles.", hide: S => { S.vis.arcs.t = 0 },
    },
    "share-720": {
      say: "How much do the six angles share?", options: [`$720${D}$`, `$360${D}$`, `$540${D}$`], no: `Six sides make four triangles, and $180${D}$ in each.`,
      hide: S => { S.lineTex = null },
    },
    "straight-line": {
      say: "The *interior* angle is inside. What do the two make?", options: [`$180${D}$`, `$360${D}$`, `$90${D}$`], no: "They sit side by side on a straight line.",
      hide: S => { S.lineTex = null },
    },
    "outside-rule": {
      say: "You know the inside one. How do you find the outside one?", options: [`Take it from $180${D}$`, `Take it from $360${D}$`], no: "The two make a straight line, not a full turn.",
      yes: `The exterior angle is $180${D}$ minus the interior angle.`, hide: S => { S.lineWords = null },
    },
    "full-turn": {
      say: "How big is one full turn?", options: [`$360${D}$`, `$180${D}$`, `$540${D}$`], no: "Half a turn is a straight line. This is all the way round.",
      then: "ext-360", yes: `$360${D}$. So the exterior angles always add up to $360${D}$.`,
    },
    "equal-turns": {
      say: "This hexagon is regular. What about its turns?", options: ["They're all the same", "They're all different"], no: "Its angles are all equal, so look at the turns again.",
      yes: `Every turn is the same, so they share $360${D}$ equally.`, hide: S => { S.vis.extValues.t = 0 },
    },
    "round-point": {
      say: "What do the angles round a point add up to?", options: [`$360${D}$`, `$180${D}$`, `$540${D}$`], no: "They go all the way round. That's a full turn.",
    },
    "why-not": {
      say: `Why not? With $100${D}$ inside, how big is each turn?`, options: [`$80${D}$`, `$100${D}$`, `$260${D}$`], no: "Inside and outside make a straight line.",
      then: "turn-80",
    },
    "too-few-many": {
      say: `Can turns of $80${D}$ add up to $360${D}$?`, options: ["No", "Yes"], no: `Four of them make $320${D}$. What do five make?`, after: 5200,
    },
  },
  slips: {
    "ten-sides": [slip(10, "That's the number of sides. There are fewer triangles."), slip(12, "There are fewer triangles than sides, not more."), slip(9, "Nearly. Look at the table again."), slip(7, "Nearly. That's how many lines there are.")],
    "each-120": [slip(720, "That's all six together. Share it."), slip(12, "You're ten times too small. Divide again."), slip(180, "That's $720 \\div 4$. There are six angles."), slip(130, "Nearly. Divide again."), slip(110, "Nearly. Divide again.")],
    "each-108": [slip(540, "That's all five together. Share it."), slip(135, "That's $540 \\div 4$. There are five angles."), slip(90, "That's $540 \\div 6$. There are five angles."), slip(18, "You're about ten times too small. Divide again."), slip(118, "Nearly. Divide again."), slip(180, "That's $540 \\div 3$. There are five angles.")],
    "turn-60": [slip(360, "That's all six turns. Share it."), slip(120, "That's the angle inside. This is the turn outside."), slip(6, "You're ten times too small. Divide again.")],
    "inside-120": [slip(60, "That's the turn. Take it away from the straight line."), slip(240, "You've added. Take the turn away."), slip(130, "Nearly. Take away again."), slip(110, "Nearly. Take away again.")],
    "decagon-ext": [slip(360, "That's all ten turns. Share it."), slip(144, "That's the angle inside. This is the turn outside."), slip(3.6, "You're ten times too small. Divide again.")],
    "decagon-int": [slip(36, "That's the turn. Take it away from the straight line."), slip(216, "You've added. Take the turn away."), slip(154, "Nearly. Take away again."), slip(134, "Nearly. Take away again."), slip(146, "Nearly. Take away again.")],
    "sides-12": [slip(30, "That's the size of one turn. How many make a full turn?"), slip(6, `That's half a turn. They must make $360${D}$.`), slip(120, "You're ten times too big. Divide again.")],
    "turn-40": [slip(140, "That's the angle inside. Find the turn outside."), slip(220, `A straight line is $180${D}$, not $360${D}$.`), slip(320, "You've added. Take it away."), slip(50, "Nearly. Take away again."), slip(60, "Nearly. Take away again.")],
    "sides-9": [slip(40, "That's the size of one turn. How many make a full turn?"), slip(8, "Nearly. Divide again."), slip(10, "Nearly. Divide again."), slip(90, "You're ten times too big. Divide again.")],
    "missing-quad": [slip(255, `That's the three you know. Now take it from $360${D}$.`), slip(115, "Nearly. Add the three you know again."), slip(95, "Nearly. Add the three you know again."), slip(285, `A quadrilateral makes $360${D}$, not $540${D}$.`)],
    "pent-sum": [slip(900, `It makes $3$ triangles, not $5$.`), slip(360, "That's for a shape with four sides."), slip(720, "That's for a shape with six sides."), slip(54, "You're ten times too small. Multiply again.")],
    "missing-pent": [slip(425, `That's the four you know. Now take it from $540${D}$.`), slip(125, "Nearly. Add the four you know again."), slip(105, "Nearly. Add the four you know again."), slip(295, `A pentagon makes $540${D}$, not $720${D}$.`)],
    "pent-108": [slip(72, "That's the turn outside. This one is inside."), slip(540, "That's all five together. Share it."), slip(120, "That's for a hexagon. This one has five sides.")],
    "hex-120": [slip(60, "That's the turn outside. This one is inside."), slip(720, "That's all six together. Share it."), slip(108, "That's the pentagon. This one has six sides.")],
    "find-x": [slip(228, `That's the two you know. Now take it from $360${D}$.`), slip(252, `Take away the $120${D}$ too.`), slip(240, `Take away the $108${D}$ too.`), slip(142, "Nearly. Take away again."), slip(122, "Nearly. Take away again.")],
  },
})

// ── the ways to an answer ────────────────────────────────────────────────

const near = (v: number) => String(Number(v.toFixed(2)))
const TURNS: Part = { say: "What do all the exterior angles add up to?", right: `$360${D}$`, wrong: [{ t: `$180${D}$`, say: "You walk all the way round. That's a full turn." }], yes: `Yes, $360${D}$, for any polygon.` }
const LINE: Part = { say: "The two make a straight line. What do they add up to?", right: `$180${D}$`, wrong: [{ t: `$360${D}$`, say: "That's all the way round. A line is half of it." }], yes: `Yes, $180${D}$.` }
const TRIS = (n: number): Part => ({ say: `How many triangles does a shape with $${n}$ sides make?`, right: `$${n - 2}$`, wrong: [{ t: `$${n}$`, say: "Always two fewer than the sides." }], yes: `Yes, and each one is $180${D}$.` })
const SHARE = (n: number): Part => ({ say: "The angles are all equal. How do you find one?", right: `Divide by $${n}$`, wrong: [{ t: `Divide by $${n - 2}$`, say: `That's the triangles. There are $${n}$ angles.` }], yes: "Yes, share it equally." })
const turn = (n: number): Step => ({ v: 360 / n, name: "one exterior angle", as: `360÷${n}`, ask: TURNS, start: "360÷" })
const sum = (n: number): Step => ({ v: (n - 2) * 180, name: "all the angles", as: `(${n}−2)×180`, ask: TRIS(n), start: `(${n}−` })
const tris = (n: number): Step => ({ v: n - 2, name: "the triangles", as: `${n}−2` })

/** One angle inside a regular polygon. */
const inside = (n: number): Work => {
  const v = 180 - 360 / n
  return {
    ways: [[turn(n), { v, as: `180−${near(360 / n)}`, ask: LINE, start: "180−" }], [tris(n), sum(n), { v, as: `${(n - 2) * 180}÷${n}`, ask: SHARE(n), start: `${(n - 2) * 180}÷` }]],
    unit: D, end: `Yes, each interior angle is $${near(v)}${D}$.`,
    slips: [{ v: n * 180, say: `It makes $${n - 2}$ triangles, not $${n}$.`, what: "the number of triangles" }, { v: 180 / n, say: `The turns add up to $360${D}$, not $180${D}$.`, what: "what the turns add up to" }, { v: (n - 1) * 180, say: "Two fewer triangles than sides, not one.", what: "the number of triangles" }, { v: 360 - 360 / n, say: `Inside and outside make $180${D}$, not $360${D}$.`, what: "the straight line" }, { v: 180 + 360 / n, say: "You've added. Take it away.", what: "the straight line" }],
  }
}
/** How many sides, from an angle outside, or from one inside. */
const sides = (ext: number, given: "inside" | "outside"): Work => {
  const n = 360 / ext, last: Step = { v: n, as: `360÷${ext}`, ask: { say: "How many of these turns make a full turn?", right: `$360 \\div ${ext}$`, wrong: [{ t: `$180 \\div ${ext}$`, say: "You walk all the way round, not half way." }], yes: "Yes, one turn at each corner." }, start: "360÷" }
  const first: Step = { v: ext, name: "one exterior angle", as: `180−${180 - ext}`, ask: LINE, start: "180−" }
  return {
    ways: [given === "inside" ? [first, last] : [last]], unit: D, bare: true, end: `Yes, it has $${n}$ sides.`,
    slips: [...(given === "inside" ? [{ v: 360 / (180 - ext), say: `That's the angle inside. Only the turns add up to $360${D}$.`, what: "inside or outside" }, { v: 180 + ext, say: `Inside and outside make $180${D}$, not $360${D}$.`, what: "the straight line" }] : []), { v: 180 / ext, say: `The turns add up to $360${D}$, not $180${D}$.`, what: "what the turns add up to" }],
  }
}
/** The last exterior angle, from all the others. */
const lastTurn = (known: number[]): Work => {
  const all = known.reduce((a, b) => a + b, 0), n = known.length + 1
  return {
    ways: [[{ v: 360 - all, as: `360−${known.join("−")}`, ask: TURNS, start: "360−" }], [{ v: all, name: "the ones you know", as: known.join("+") }, { v: 360 - all, as: `360−${all}`, ask: TURNS, start: "360−" }]],
    unit: D, end: `Yes, it's $${360 - all}${D}$.`,
    slips: [{ v: (n - 2) * 180 - all, say: `That's for the angles inside. These are outside, so $360${D}$.`, what: "inside or outside" }, { v: 180 - all, say: `Exterior angles add up to $360${D}$, not $180${D}$.`, what: "what the turns add up to" }],
  }
}
/** Some angles inside are known, and the rest are equal. */
const equalRest = (known: number[], rest: number): Work => {
  const n = known.length + rest, all = (n - 2) * 180, k = known.reduce((a, b) => a + b, 0), left = all - k, v = left / rest
  return {
    ways: [[sum(n), { v: k, name: "the ones you know", as: known.join("+"), ask: { say: `You know $${known.length}$ of the angles. What do you do with them?`, right: "Add them", wrong: [{ t: "Share them", say: `They're all different. Put them together first.` }], yes: "Yes, add them up." } }, { v: left, name: rest === 2 ? "the last two together" : "the equal ones together", as: `${all}−${k}`, ask: { say: "How do you find what's left?", right: `Take $${k}$ from $${all}$`, wrong: [{ t: `Take $${k}$ from $360$`, say: `That's for a shape with four sides.` }], yes: "Yes." }, start: `${all}−` }, { v, as: `${left}÷${rest}`, ask: { say: "The angles left are equal. What now?", right: `Divide by $${rest}$`, wrong: [{ t: `Divide by $${n}$`, say: `Only $${rest}$ of them are left.` }], yes: "Yes." }, start: `${left}÷` }]],
    unit: D, end: `Yes, each one is $${v}${D}$.`,
    slips: [{ v: n * 180, say: `It makes $${n - 2}$ triangles, not $${n}$.`, what: "the number of triangles" }, { v: 360 - k, say: "That's for a shape with four sides.", what: "the sum of the angles" }, { v: all / n, say: "That's when all of them are equal. Here only some are.", what: "which angles are equal" }],
  }
}

// ── exam questions ───────────────────────────────────────────────────────

const q = (id: string, say: string, card: string, W: Work, o: Partial<Q> = {}): Q => ({ id, say, card, kind: workKind(W), ...o })
/** Side by side with the lines: a figure as it is printed. */
const fig = (spec: GeoSpec) => (S: Scene) => { roomCol(S); geo(S, spec) }

// 2023 November, Paper 11, question 10
const N23 = [
  q("ex-last", "This one is from a past paper. We'll do it together.", `Four exterior angles of a pentagon are $150${D}$, $100${D}$, $45${D}$ and $35${D}$. Calculate the size of the remaining exterior angle.`, lastTurn([150, 100, 45, 35]), { guide: true }),
  q("ex-last-2", "Now one like it.", `Four exterior angles of a pentagon are $120${D}$, $85${D}$, $60${D}$ and $42${D}$. Calculate the size of the remaining exterior angle.`, lastTurn([120, 85, 60, 42])),
]
// 2025 June, Paper 22, question 8
const J25 = [q("ex-octagon", "This one is yours.", "Calculate the interior angle of a regular octagon.", inside(8)), q("ex-octagon-2", "Now one like it.", "Calculate the interior angle of a regular polygon with $9$ sides.", inside(9))]
// 2024 November, Paper 12, question 15
const N24 = [q("ex-sides", "Now this one.", `Each interior angle of a regular polygon is $160${D}$. Find the number of sides of the polygon.`, sides(20, "inside")), q("ex-sides-2", "Now one like it.", `Each interior angle of a regular polygon is $156${D}$. Find the number of sides of the polygon.`, sides(24, "inside"))]
// 2018 November, Paper 11, question 18
const N18 = [
  q("ex-hexagon", "Now this one. It takes a few lines.", `Four interior angles of a hexagon are $100${D}$, $110${D}$, $120${D}$ and $140${D}$. The remaining two interior angles are equal to each other. Calculate the size of one of these interior angles.`, equalRest([100, 110, 120, 140], 2)),
  q("ex-hexagon-2", "Now one like it.", `Three interior angles of a pentagon are $90${D}$, $105${D}$ and $135${D}$. The remaining two interior angles are equal to each other. Calculate the size of one of these interior angles.`, equalRest([90, 105, 135], 2)),
]

/** A square and a regular polygon with n sides on the same edge, the angle between them marked. */
function joined(n: number, square: boolean, lean: number): GeoSpec {
  const V: Vec = [0, 0], W = polar(V, 1, lean), at: Record<string, Vec> = { v: V, w: W }, segs: GeoSpec["segs"] = [{ a: "v", b: "w" }]
  const run = (m: number, by: number, names: string) => { let p = W, t = lean, was = "w"; for (let i = 0; i < m - 2; i++) { t += by * (360 / m); p = polar(p, 1, t); at[names[i]] = p; segs.push({ a: was, b: names[i] }); was = names[i] } segs.push({ a: was, b: "v" }); return was }
  const s = run(square ? 4 : 3, 1, "abc"), e = run(n, -1, "pqrsxyzk")
  return { at, segs, names: "", angs: [{ id: `${s}v${e}`, tex: `x${D}`, col: PINK }] }
}
/** Two regular polygons on one edge: the angle that is left at the corner. */
const betweenThem = (n: number, m: 4 | 3, lean: number): { W: Work; spec: GeoSpec } => {
  const spec = joined(n, m === 4, lean), a = 180 - 360 / n, b = 180 - 360 / m, x = 360 - a - b, name = n === 5 ? "pentagon" : n === 6 ? "hexagon" : n === 8 ? "octagon" : "decagon", e = "pqrsxyzk"[n - 3], s = m === 4 ? "b" : "a"
  const found: Step = { v: a, name: `the ${name}'s angle`, as: n === 5 ? "540÷5" : `180−${360 / n}`, ask: { say: `What do all ${n} angles of the ${name} make?`, right: `$${(n - 2) * 180}${D}$`, wrong: [{ t: `$360${D}$`, say: `That's four sides. This one has $${n}$.` }], yes: `Yes. Now share it between $${n}$ angles.` }, start: `${(n - 2) * 180}÷`, show: S => geoAng(S, { id: `wv${e}`, tex: `${near(a)}${D}`, col: GREEN }) }
  const end: Step = { v: x, as: `360−${near(a)}−${b}`, ask: { say: "Three angles meet at that corner. What do they make?", right: `$360${D}$`, wrong: [{ t: `$180${D}$`, say: "They go all the way round the point." }], yes: `Yes, $360${D}$. The ${m === 4 ? "square's is $90" : "triangle's is $60"}${D}$.`, show: S => geoAng(S, { id: `wv${s}`, tex: `${b}${D}`, col: GREEN }) }, start: "360−" }
  return {
    spec, W: {
      ways: [[found, end], [tris(n), sum(n), found, end], [turn(n), found, end], [found, { v: a + b, name: "the two you know", as: `${near(a)}+${b}` }, end]], unit: D, tag: "x", end: `Yes, $x = ${near(x)}$.`,
      slips: [{ v: 360 - a, say: `Take away the ${m === 4 ? "square's" : "triangle's"} angle too.`, what: "all three angles at a point" }, { v: 360 - b, say: `Take away the ${name}'s angle too.`, what: "all three angles at a point" }, { v: n * 180, say: `It makes $${n - 2}$ triangles, not $${n}$.`, what: "the number of triangles" }],
    },
  }
}
// 2024 June, Paper 11, question 7
const J24a = betweenThem(5, 4, 35), J24b = betweenThem(6, 4, 50)
const J24 = [
  q("ex-joined", "Now this one.", "A square and a regular pentagon are joined along one edge as shown in the diagram. Calculate the value of $x$.", J24a.W, { scene: fig(J24a.spec) }),
  q("ex-joined-2", "Now one like it.", "A square and a regular hexagon are joined along one edge as shown in the diagram. Calculate the value of $x$.", J24b.W, { scene: fig(J24b.spec) }),
]

// 2023 June, Paper 22, question 3(a): a triangle against part of a polygon
const against = (inner: number): GeoSpec => {
  const t = 270 - inner, up = polar([0, 1], 0.95, t), down = polar([0, 0], 0.95, -t)
  return {
    at: { t: [0, 1], b: [0, 0], u: up, d: down, c: [0.866, 0.5], A: [-0.36, 0.42], B: [0.26, 0.42], e: [up[0] - 0.12, 1.35], f: [up[0] - 0.02, 0.9], g: [up[0] - 0.14, 0.4], h: [up[0] - 0.03, -0.1], i: [up[0] - 0.1, -0.5] },
    segs: [{ a: "t", b: "b" }, { a: "t", b: "c" }, { a: "b", b: "c" }, { a: "t", b: "u" }, { a: "b", b: "d" }],
    fills: [{ id: "A", pts: ["t", "u", "e", "f", "g", "h", "i", "d", "b"], col: "#888780", op: 0.14 }, { id: "B", pts: ["t", "b", "c"], col: "#888780", op: 0.3 }],
    names: "AB", angs: [{ id: "dbc", tex: `y${D}`, col: PINK }],
  }
}
const AB = (v: number) => `The diagram shows the equilateral triangle $B$ and part of the regular polygon $A$ which have a common side. The interior angle of polygon $A$ is $${v}${D}$.`
const outer = (v: number): Work => ({
  ways: [[{ v: 300 - v, as: `360−${v}−60`, ask: { say: "What is each angle of an equilateral triangle?", right: `$60${D}$`, wrong: [{ t: `$90${D}$`, say: `Three equal angles share $180${D}$.` }], yes: "Yes. Now go all the way round that corner.", show: S => { geoAng(S, { id: "tbc", tex: `60${D}`, col: GREEN }); geoAng(S, { id: "dbt", tex: `${v}${D}`, col: GREEN }) } }, start: "360−" }], [{ v: v + 60, name: "the two you know", as: `${v}+60` }, { v: 300 - v, as: `360−${v + 60}`, start: "360−" }]],
  unit: D, tag: "y", end: `Yes, $y = ${300 - v}$.`,
  slips: [{ v: 360 - v, say: `Take away the triangle's angle too. It's $60${D}$.`, what: "all three angles at a point" }, { v: 180 - v, say: "That's the turn. Here you go all the way round the corner.", what: "all three angles at a point" }, { v: 270 - v, say: `Each angle of the triangle is $60${D}$, not $90${D}$.`, what: "the equilateral triangle" }],
})
const J23 = [
  q("ex-against", "Now this one, in two parts.", `${AB(165)} (i) Find the value of $y$.`, outer(165), { scene: fig(against(165)), short: `Triangle $B$ is equilateral. The interior angle of polygon $A$ is $165${D}$. Find $y$.` }),
  q("ex-against-2", "Now one like it.", `${AB(156)} (i) Find the value of $y$.`, outer(156), { scene: fig(against(156)), short: `Triangle $B$ is equilateral. The interior angle of polygon $A$ is $156${D}$. Find $y$.` }),
]
const J23ii = [
  q("ex-against-n", "And the second part.", `${AB(165)} (ii) Calculate the number of sides of polygon $A$.`, sides(15, "inside"), { scene: fig(against(165)), short: `The interior angle of the regular polygon $A$ is $165${D}$. Calculate its number of sides.` }),
  q("ex-against-n2", "Now one like it.", `${AB(156)} (ii) Calculate the number of sides of polygon $A$.`, sides(24, "inside"), { scene: fig(against(156)), short: `The interior angle of the regular polygon $A$ is $156${D}$. Calculate its number of sides.` }),
]

// ── the check ────────────────────────────────────────────────────────────

/** A quadrilateral with three angles known. */
const quad = (a: number, b: number, c: number): ChaseQ => {
  const A: Vec = [0, 0], B: Vec = [2, 0], Dp = polar(A, 1.35, a), C = meetOf(B, polar(B, 1, 180 - b), Dp, polar(Dp, 1, a + 180 + (360 - a - b - c)))
  return { fig: { at: { A, B, C, D: Dp }, lines: ["AB", "BC", "CD", "AD"], poly: ["ABCD"], angles: ["BAD", "ABC", "BCD", "ADC"] }, given: { BAD: a, ABC: b, BCD: c }, find: "ADC", call: { ADC: "x" }, like: ["poly"] }
}

const own = (id: string, card: string, W: Work, spec?: GeoSpec): Q => q(id, "Write your working, then I'll mark it.", card, W, { made: true, ...(spec ? { scene: fig(spec) } : {}) })
const C5 = betweenThem(8, 3, 20), C5b = betweenThem(10, 4, 40)
const CHECK: CheckQ[] = [
  { ...made("c-quad", quad(75, 82, 118), X), what: "Angles in a quadrilateral", like: made("c-quad-2", quad(98, 64, 87), X) },
  { ...own("c-inside", "Calculate the interior angle of a regular polygon with $12$ sides.", inside(12)), what: "An interior angle", like: own("c-inside-2", "Calculate the interior angle of a regular polygon with $15$ sides.", inside(15)) },
  { ...own("c-sides", `Each exterior angle of a regular polygon is $18${D}$. Find the number of sides of the polygon.`, sides(18, "outside")), what: "The number of sides", like: own("c-sides-2", `Each exterior angle of a regular polygon is $24${D}$. Find the number of sides of the polygon.`, sides(24, "outside")) },
  { ...own("c-rest", `Three interior angles of a pentagon are $98${D}$, $115${D}$ and $127${D}$. The other two are equal. Find the size of one of them.`, equalRest([98, 115, 127], 2)), what: "The angles that are left", like: own("c-rest-2", `Three interior angles of a hexagon are $130${D}$, $125${D}$ and $117${D}$. The other three are equal. Find the size of one of them.`, equalRest([130, 125, 117], 3)) },
  { ...own("c-two", "An equilateral triangle and a regular octagon are joined along one edge. Work out the value of $x$.", C5.W, C5.spec), what: "Two polygons at a point", like: own("c-two-2", "A square and a regular decagon are joined along one edge. Work out the value of $x$.", C5b.W, C5b.spec) },
]
export const PAGE: NumberBeat[] = [
  ...titled("Exam questions", [...practise(N23[0], N23[1]), ...practise(J25[0], J25[1]), ...practise(N24[0], N24[1]), ...practise(N18[0], N18[1]), ...practise(J24[0], J24[1]), ...practise(J23[0], J23[1]), ...practise(J23ii[0], J23ii[1])]),
  ...titled("Check yourself", checkUp("c", CHECK)),
]
