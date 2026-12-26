/**
 * Constructing triangles: what the student works out for themselves where the
 * lesson used to say it, then exam questions and the check done alone, with
 * the compasses (or the protractor) free from the start.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import type { Vec } from "../geometry"
import type { ToolQ } from "../join"
import { angleAlone } from "./alone"
import { fig } from "./angle-kit"
import { BEATS } from "./beats-construct"
import { type ArcSpec, arcsAlone, circlesCross, keepArcs, tapCrossBeat } from "./compass-kit"
import { type Scene, BLUE, PINK, YELLOW, addSeg, along, brgOf, choose, say } from "./scene"
import { type Beat, type MapSpec, askNum, look, mapBoard, watch } from "./scale-kit"

const noSegs = (S: Scene) => { S.segs = S.segs.filter(sg => sg.a !== "X" && sg.a !== "Y") }

export const OWN = rework(BEATS, {
  asks: {
    "all-3": { say: "How far is this point from $A$ as it goes round?", options: ["Always $3$ cm", "It keeps changing"], no: "The compasses stay open at $3$ cm the whole way.", hide: S => { S.segs = S.segs.map(sg => (sg.a === "A" && sg.b === "X" ? { ...sg, lab: { tex: "?", col: PINK } } : sg)) } },
    "no-cross": { say: "Do these two arcs cross?", options: ["No", "Yes"], no: "Look between them. Is there a point on both?" },
    "no-why": { say: "Why don't they cross?", options: ["$3$ and $4$ are too short to meet", "The compasses slipped"], no: "Lay the $3$ cm and the $4$ cm along the $10$ cm. Do they reach each other?", hide: noSegs },
  },
})

// ── exam questions, alone ────────────────────────────────────────────────

/** A triangle to construct on a side that has been drawn: the names of its ends, where they are, and the two other sides. */
interface Tri { M: MapSpec; a: string; b: string; c: string; ra: number; rb: number; at: Vec[] }
function tri([a, b, c]: [string, string, string], pa: Vec, pb: Vec, ra: number, rb: number, ruler: { zero: Vec; len: number }): Tri {
  const at = circlesCross(pa, ra, pb, rb)
  return { a, b, c, ra, rb, at, M: fig({ pts: { [a]: pa, [b]: pb }, segs: [[a, b]], prot: [0, -9], noProt: true, ruler, room: at.map(q => [q[0], q[1] + 0.6] as Vec) }) }
}
const arcsOf = (T: Tri): ArcSpec[] => [{ at: T.a, r: T.ra, through: T.at.map(q => brgOf(T.M.pts[T.a], q)) }, { at: T.b, r: T.rb, through: T.at.map(q => brgOf(T.M.pts[T.b], q)) }]
const givenOf = (T: Tri) => `${T.a}${T.c} = ${T.ra}\\text{ cm} \\qquad ${T.b}${T.c} = ${T.rb}\\text{ cm}`
/** The third corner where the student put it, joined up. */
function madeUp(S: Scene, T: Tri, key: string, grow = false) {
  mapBoard(S, T.M)
  keepArcs(S, arcsOf(T))
  S.P[T.c] = [...T.at[S.keep[`cross-${key}`] ?? 0]] as Vec
  S.names = { ...S.names, [T.c]: T.c }
  addSeg(S, T.a, T.c, { col: BLUE, grown: !grow })
  addSeg(S, T.b, T.c, { col: BLUE, grown: !grow })
}
/** Both arcs and the corner, with nothing said about how. */
const make = (id: string, T: Tri, say0: string): Beat[] => [
  arcsAlone(`${id}-arcs`, say0, T.M, [
    { at: T.a, r: T.ra, side: `${T.a}${T.c}`, through: T.at.map(q => brgOf(T.M.pts[T.a], q)) },
    { at: T.b, r: T.rb, side: `${T.b}${T.c}`, through: T.at.map(q => brgOf(T.M.pts[T.b], q)) },
  ], { given: givenOf(T) }),
  tapCrossBeat(`${id}-tap`, `Now mark $${T.c}$.`, S => { mapBoard(S, T.M); keepArcs(S, arcsOf(T)) }, T.at, T.c, { arcs: [[T.a, T.ra], [T.b, T.rb]] }),
]
const NOW = "Now one like it. "

/** 4024/11/O/N/21 Q6: AB 6 cm drawn, AC 5 cm, BC 7 cm. */
const W21 = tri(["A", "B", "C"], [0, 0], [6, 0], 5, 7, { zero: [-1, -6.4], len: 9 })
/** 4024/21/M/J/18 Q6: AB 8 cm drawn upright, A at the top; AC 6 cm, BC 9 cm. */
const S18 = tri(["A", "B", "C"], [0, 8], [0, 0], 6, 9, { zero: [1, -1.8], len: 10 })
/** 4024/11/O/N/17 Q20: AB and BC drawn; D on the other side of AC from B, AD 5 cm, CD 6.5 cm. */
const W17A: Vec = [-8.7, 2.2], W17C: Vec = [0, 6]
const side = (p: Vec, q: Vec, r: Vec) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
/** A quadrilateral to finish: A, B and C are there, D goes on the other side of AC from B. */
interface Quad { M: MapSpec; ra: number; rc: number; D: Vec[]; ok: number }
function quad(A: Vec, B: Vec, C: Vec, ra: number, rc: number, ruler: { zero: Vec; len: number }): Quad {
  const D = circlesCross(A, ra, C, rc)
  return { ra, rc, D, ok: D.findIndex(q => side(A, C, q) !== side(A, C, B)), M: fig({ pts: { A, B, C }, segs: [["A", "B"], ["B", "C"]], prot: [0, -9], noProt: true, ruler, room: [...D] }) }
}
const quadArcs = (Q: Quad): ArcSpec[] => [{ at: "A", r: Q.ra, through: Q.D.map(q => brgOf(Q.M.pts.A, q)) }, { at: "C", r: Q.rc, through: Q.D.map(q => brgOf(Q.M.pts.C, q)) }]
const finish = (id: string, Q: Quad, say0: string): Beat[] => [
  arcsAlone(`${id}-arcs`, say0, Q.M, [
    { at: "A", r: Q.ra, side: "AD", through: [brgOf(Q.M.pts.A, Q.D[Q.ok])] },
    { at: "C", r: Q.rc, side: "CD", through: [brgOf(Q.M.pts.C, Q.D[Q.ok])] },
  ], { given: `AD = ${Q.ra}\\text{ cm} \\qquad CD = ${Q.rc}\\text{ cm}` }),
  tapCrossBeat(`${id}-tap`, "Now mark $D$.", S => { mapBoard(S, Q.M); keepArcs(S, quadArcs(Q)) }, Q.D, "D", { ok: [Q.ok], wrongSay: "That one is on the same side of $AC$ as $B$. $D$ is on the other side.", arcs: [["A", Q.ra], ["C", Q.rc]] }),
]
const W17 = quad(W17A, [0, 0], W17C, 5, 6.5, { zero: [-8.6, -1.6], len: 8 })

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "constructing a triangle",
    beats: titled("On your own", [
      watch("a1", "This one is yours. $ABC$ is a triangle with $AC = 5$ cm and $BC = 7$ cm.", S => { mapBoard(S, W21.M); look(S) }, 3),
      ...make("a1", W21, "Construct triangle $ABC$. Side $AB$ has been drawn for you."),
      watch("a1-join", "Join $C$ to $A$ and to $B$.", S => { madeUp(S, W21, "a1-tap", true); look(S) }, 2.4),
    ]),
    like: make("a1b", tri(["P", "Q", "R"], [0, 0], [7, 0], 6, 4, { zero: [-1, -5.6], len: 9 }), `${NOW}Construct triangle $PQR$. Side $PQ$ has been drawn.`),
  },
  {
    what: "constructing a triangle and measuring it",
    beats: [
      watch("a2", "$ABC$ is a triangle with $AC = 6$ cm and $BC = 9$ cm. $AB$ has been drawn below.", S => { mapBoard(S, S18.M); look(S) }, 3),
      ...make("a2", S18, "Construct triangle $ABC$."),
      // the triangle as the student made it, on whichever side of AB, its arcs left on
      angleAlone("a2-ang", "Measure angle $BAC$.", S => {
        const C = S18.at[S.keep["cross-a2-tap"] ?? 0]
        return fig({ pts: { A: [0, 8], B: [0, 0], C }, segs: [["A", "B"], ["A", "C"], ["C", "B"]], prot: [C[0] > 0 ? 7.7 : -7.7, 0.5], noProt: true, rest: 90 })
      }, "A", "B", "C", "BAC", 79, { more: S => keepArcs(S, arcsOf(S18)) }),
    ],
    like: [],
  },
  {
    what: "finishing a quadrilateral",
    beats: [
      watch("a3", "$D$ is on the opposite side of $AC$ to $B$. $AD = 5$ cm and $CD = 6.5$ cm.", S => { mapBoard(S, W17.M); look(S) }, 3.2),
      ...finish("a3", W17, "Construct quadrilateral $ABCD$."),
      watch("a3-join", "Join $D$ to $A$ and to $C$.", S => {
        mapBoard(S, W17.M)
        keepArcs(S, quadArcs(W17))
        S.P.D = [...W17.D[W17.ok]] as Vec
        S.names = { ...S.names, D: "D" }
        addSeg(S, "A", "D", { col: BLUE, grown: false })
        addSeg(S, "C", "D", { col: BLUE, grown: false })
        look(S)
      }, 2.4),
    ],
    like: [],
  },
]

// ── the check ────────────────────────────────────────────────────────────

/** One of a few answers, on a figure. */
const chooseAlone = (id: string, say0: string, board: (S: Scene) => void, options: string[], answer: number, no: string, yes: string): Beat => ({
  id, say: say0,
  enter: S => { board(S); choose(S, options, answer, false, (S2, _k, right) => { if (right) S2.note = null; else say(S2, no, "wrong", 4.5) }); look(S, ["chips"]) },
  done: S => S.choice?.state === "right",
  after: { say: yes },
})
/** One side drawn, and the two that go with it lying along it. */
const longSide = (n: number) => (S: Scene) => {
  mapBoard(S, fig({ pts: { A: [0, 0], B: [n, 0] }, segs: [], prot: [0, -9], noProt: true, room: [[0, 3], [n, -2]] }))
  addSeg(S, "A", "B", { lab: { tex: `${n}\\text{ cm}` } })
}
/** A place to find on a map with a scale: how wide the compasses open. */
const wide = (id: string, say0: string, per: number, m: number): Beat => askNum(id, say0, S => {
  mapBoard(S, { ...fig({ pts: { A: [0, 0], B: [7, 0] }, segs: [["A", "B"]], prot: [0, -9], noProt: true, room: [along([0, 0], 40, m / per + 0.7), [7, -2]] }), scale: `\\text{Scale: }1\\text{ cm to }${per}\\text{ m}` })
  S.P.Dx = along([0, 0], 40, m / per)
  S.names = { ...S.names, Dx: "D" }
  S.dots = [...(S.dots ?? []), "Dx"]
  addSeg(S, "A", "Dx", { col: YELLOW, dash: true, lab: { tex: `${m}\\text{ m}`, col: YELLOW } })
}, {
  name: "\\text{Open them to}", answer: m / per, unit: "cm", dec: true,
  slips: [{ v: m * per, say: `Each cm stands for $${per}$ m. How many lots of $${per}$ m are in $${m}$ m?` }, { v: per, say: `That's what $1$ cm stands for. How many lots of it are in $${m}$ m?` }],
  walk: [{ say: `Each cm on the drawing stands for $${per}$ m.`, tex: `1\\text{ cm} \\to ${per}\\text{ m}` }, { say: `So how many lots of $${per}$ m are in $${m}$ m?`, tex: `${m} \\div ${per}` }],
})
const done = (names: [string, string, string], ab: number, ra: number, rb: number) => { const T = tri(names, [0, 0], [ab, 0], ra, rb, { zero: [0, -6], len: 9 }); return fig({ pts: { [T.a]: [0, 0], [T.b]: [ab, 0], [T.c]: T.at[0] }, segs: [[T.a, T.b], [T.a, T.c], [T.c, T.b]], prot: [ab / 2, -1.2], noProt: true, rest: 90 }) }
const angAt = (ab: number, ra: number, rb: number) => Math.round((Math.acos((ab * ab + ra * ra - rb * rb) / (2 * ab * ra)) * 180) / Math.PI)

const Q1 = quad([-3.6, 1.4], [0, -1.6], [3.8, 2.2], 5, 6, { zero: [-3.4, -4], len: 8 }), Q2 = quad([-3.4, 2], [0.4, -1.4], [3.6, 1.2], 6, 4.5, { zero: [-3.4, -4], len: 8 })
export const CHECK: ToolQ<Scene>[] = [
  { what: "Constructing a triangle", beats: make("k1", tri(["A", "B", "C"], [0, 0], [7, 0], 4.5, 6, { zero: [-1, -5.6], len: 9 }), "Construct triangle $ABC$."), like: make("k1b", tri(["A", "B", "C"], [0, 0], [6, 0], 5.5, 4, { zero: [-1, -5.4], len: 9 }), `${NOW}Construct triangle $ABC$.`) },
  { what: "Whether it can be made", beats: [chooseAlone("k2", "$AB$ is $9$ cm. Which two sides can't go with it?", longSide(9), ["$3$ cm and $5$ cm", "$4$ cm and $6$ cm", "$5$ cm and $8$ cm"], 0, "Those two add up to more than $9$ cm, so their arcs do cross.", "$3 + 5$ is only $8$, so their arcs never meet.")], like: [chooseAlone("k2b", `${NOW}$AB$ is $12$ cm. Which two can't go with it?`, longSide(12), ["$6$ cm and $7$ cm", "$5$ cm and $6$ cm", "$8$ cm and $9$ cm"], 1, "Those two add up to more than $12$ cm, so their arcs do cross.", "$5 + 6$ is only $11$, so their arcs never meet.")] },
  { what: "Opening the compasses to scale", beats: [wide("k3", "$AD$ is $350$ m. How wide do the compasses open?", 50, 350)], like: [wide("k3b", `${NOW}$AD$ is $180$ m. How wide do they open?`, 40, 180)] },
  { what: "Measuring an angle of a triangle", beats: [angleAlone("k4", "Measure angle $ABC$.", done(["A", "B", "C"], 7, 5, 6), "B", "A", "C", "ABC", angAt(7, 6, 5))], like: [angleAlone("k4b", `${NOW}Measure angle $BAC$.`, done(["A", "B", "C"], 7, 4, 8.5), "A", "B", "C", "BAC", angAt(7, 4, 8.5))] },
  { what: "Finishing a quadrilateral", beats: finish("k5", Q1, "$D$ is on the other side of $AC$ from $B$. Construct $ABCD$."), like: finish("k5b", Q2, `${NOW}Construct $ABCD$, with $D$ on the other side of $AC$ from $B$.`) },
]
