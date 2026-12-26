/**
 * Naming shapes: what the student works out for themselves where the lesson
 * used to say it, then exam questions and the check done alone.
 */

import { rework } from "../beat"
import { titled } from "../chapter"
import { type Vec, dist, sub, add, mul, unit } from "../geometry"
import type { ToolQ } from "../join"
import { type Beat, QN, BEATS, circBoard, hintAfter, look, quadBoard, quadNow, tapBeat, watch } from "./beats"
import { edgeLab, segTaps } from "./kit"
import { type Scene, BLUE, CHALK, GREEN, YELLOW, choose, onCircle, place, resetBeat, say } from "./scene"

export const OWN = rework(BEATS, {
  asks: {
    "tri-equi-name": { say: "What do the little marks on the sides show?", options: ["These sides are equal", "The middle of each side"], no: "Look at the three lengths. What do they have in common?", hide: S => { S.note = null } },
    "q-sq-rect": { say: "Is a square a rectangle too?", options: ["Yes", "No"], no: "A rectangle has four right angles. How many does a square have?" },
    "q-sq-rhom": { say: "Is a square a rhombus too?", options: ["Yes", "No"], no: "A rhombus has four equal sides. Does a square?" },
    "poly-irr": { say: "Is it still regular?", options: ["No", "Yes"], no: "In a regular shape all the sides are equal. Look at the marks." },
    "dia-name": { say: "This line goes through $O$. How many radii long is it?", options: ["Two", "One", "Three"], no: "From the edge to $O$ is one radius. Then the line carries on.", hide: S => { S.note = null } },
    "tan-name": { say: "At how many points does this line touch the circle?", options: ["One", "Two"], no: "A line that meets it at two points goes through the circle.", hide: S => { S.dots = S.dots.filter(d => d.pt !== "Tt") } },
  },
})

// ── done alone ───────────────────────────────────────────────────────────

/** One of a few words, on a figure. Once it is right, why it is takes the phrase's place. */
export const chooseAlone = (id: string, say0: string, board: (S: Scene) => void, options: string[], answer: number, no: string | Record<number, string>, yes: string, show?: (S: Scene) => void): Beat => ({
  id, say: say0,
  enter: S => {
    board(S)
    choose(S, options, answer, (S2, k, right) => { if (right) { S2.note = null; S2.got.add("done") } else say(S2, typeof no === "string" ? no : no[k], "wrong", 4.5) })
    look(S, ["chips"])
  },
  done: S => S.got.has("done"),
  after: { say: yes, show },
})
/** Something tapped on the figure, and then why it is the right one. */
export const tapAlone = (id: string, say0: string, board: (S: Scene) => void, want: string, notes: Record<string, string>, wrong: string, yes: string, show?: (S: Scene) => void): Beat =>
  ({ ...tapBeat(id, say0, board, { want, notes, wrong }), advanceAfter: undefined, after: { say: yes, show } })
const NOW = "Now one like it. "

/** 4024/22/O/N/13 Q4(b): circles centre P and Q crossing at R and S; PQ and RS cross at T. */
function twoCircles(S: Scene, why = false) {
  resetBeat(S)
  const Pc: Vec = [0, 0], Qc: Vec = [4.57, -0.34], r1 = 1.6, r2 = 3.74, d = dist(Pc, Qc)
  const x = (d * d + r1 * r1 - r2 * r2) / (2 * d), h = Math.sqrt(r1 * r1 - x * x), e = unit(sub(Qc, Pc)), n: Vec = [-e[1], e[0]], T = add(Pc, mul(e, x))
  place(S, { Pc, Qc, Rc: add(T, mul(n, h)), Sc: sub(T, mul(n, h)), Tc: T })
  S.frame = { x0: -2, y0: -4.5, x1: 8.7, y1: 3.8 }
  S.circle = { c: "Qc", r: r2 }
  S.arcs = [{ id: "small", a1: 0, a2: 359.99, c: "Pc", r: r1, col: CHALK, w: 2.4 }]
  const pair = (id: string, a: string, b: string, col: string, ticks: number) => ({ id, a, b, w: why ? 3.2 : 2.2, col: why ? col : undefined, ticks: why ? ticks : 0 })
  S.segs = [{ id: "pq", a: "Pc", b: "Qc", w: 2.2 }, { id: "rs", a: "Rc", b: "Sc", w: 2.2 }, pair("pr", "Pc", "Rc", BLUE, 1), pair("ps", "Pc", "Sc", BLUE, 1), pair("qr", "Qc", "Rc", YELLOW, 2), pair("qs", "Qc", "Sc", YELLOW, 2)]
  S.names = { Pc: "P", Qc: "Q", Rc: "R", Sc: "S", Tc: "T" }
  S.nameFrom = { Pc: "Qc", Qc: "Pc", Rc: "Sc", Sc: "Rc", Tc: add(T, [-1, -1]) }
}
/** A and B on a circle, joined to its centre and to each other. */
function radiiTri(S: Scene, why = false) {
  circBoard(S)
  place(S, { Ra: onCircle(S, 205), Rb: onCircle(S, 312) })
  S.segs = [{ id: "oa", a: "O", b: "Ra", w: why ? 3.2 : 2.4, col: why ? BLUE : undefined, ticks: why ? 1 : 0 }, { id: "ob", a: "O", b: "Rb", w: why ? 3.2 : 2.4, col: why ? BLUE : undefined, ticks: why ? 1 : 0 }, { id: "ab", a: "Ra", b: "Rb", w: 2.4 }]
  S.names = { O: "O", Ra: "A", Rb: "B" }
  S.nameFrom = { O: [0, -1], Ra: "O", Rb: "O" }
}

/** The number on each side of a shape, counted round. */
function countSides(S: Scene, id: string) {
  const pl = S.polys.find(p => p.id === id) ?? { pts: S.shades.find(h => h.id === id)?.pts ?? [] }
  const Q = pl.pts.map(n => S.pts[n].p), cen: Vec = mul(Q.reduce((s, q) => add(s, q), [0, 0] as Vec), 1 / Q.length)
  // (nudged to the side of the line away from the middle of the shape, or for a dent, still beside its line)
  S.freeLabs = [...S.freeLabs.filter(f => !/^n\d/.test(f.key)), ...Q.map((a, i) => { const b = Q[(i + 1) % Q.length]; return edgeLab(`n${i}`, a, b, String(i + 1), BLUE, cen, 13) })]
}
/** 4024/22/M/J/12 Q1(a): the region R, grey, between the axes and three lines. */
function region(S: Scene) {
  resetBeat(S)
  place(S, { r0: [0, 0], r1: [5, 0], r2: [5, 1], r3: [2, 4], r4: [0, 2], l1: [0, 2], l2: [6, 8], m1: [0, 6], m2: [6, 0], v1: [5, 0], v2: [5, 8] })
  S.grid = { x0: 0, x1: 8, y0: 0, y1: 8, axes: true, dotted: true }
  S.frame = { x0: -0.6, y0: -0.6, x1: 8.6, y1: 8.6 }
  S.shades = [{ id: "R", kind: "poly", pts: ["r0", "r1", "r2", "r3", "r4"], col: CHALK, op: 0.26 }]
  S.segs = [{ id: "l", a: "l1", b: "l2", w: 2.4 }, { id: "m", a: "m1", b: "m2", w: 2.4 }, { id: "v", a: "v1", b: "v2", w: 2.4 }]
  S.freeLabs = [{ key: "R", at: [2.5, 1.4], tex: "R", size: 20 }]
}
/** A polygon by its corners. */
const shape = (Q: Vec[], ticks = false) => (S: Scene) => {
  resetBeat(S)
  place(S, Object.fromEntries(Q.map((p, i) => [`c${i}`, p])))
  S.polys = [{ id: "shape", pts: Q.map((_, i) => `c${i}`), marks: ticks ? "ticks" : undefined }]
  const xs = Q.map(p => p[0]), ys = Q.map(p => p[1])
  S.frame = { x0: Math.min(...xs) - 1.2, y0: Math.min(...ys) - 1.2, x1: Math.max(...xs) + 1.2, y1: Math.max(...ys) + 1.2 }
}
const TEE: Vec[] = [[-3, 3], [3, 3], [3, 1], [1, 1], [1, -3], [-1, -3], [-1, 1], [-3, 1]]
const ELL: Vec[] = [[-3, 3], [-0.6, 3], [-0.6, -0.4], [3, -0.4], [3, -3], [-3, -3]]
const FIVE: Vec[] = Array.from({ length: 5 }, (_, i) => { const a = ((90 + 72 * i) * Math.PI) / 180; return [3 * Math.cos(a), 3 * Math.sin(a)] as Vec })

export const ALONE: ToolQ<Scene>[] = [
  {
    what: "naming a quadrilateral",
    beats: titled("On your own", [
      watch("a1", "A circle centre $P$ and a circle centre $Q$ intersect at $R$ and $S$.", S => { twoCircles(S); look(S) }, 3.4),
      watch("a1-t", "$RS$ and $PQ$ intersect at $T$.", S => { twoCircles(S); S.dots = [{ pt: "Tc", col: BLUE, pulse: true }]; look(S) }, 2.2),
      chooseAlone("a1-name", "State the name of the special quadrilateral $PRQS$.", twoCircles, ["Rhombus", "Kite", "Parallelogram", "Trapezium"], 1, {
        0: "A rhombus has four equal sides. Is $PR$ as long as $QR$?",
        2: "A parallelogram has two pairs of parallel sides. Is $PR$ parallel to $SQ$?",
        3: "A trapezium has a pair of parallel sides. Can you see one here?",
      }, "$PR = PS$ and $QR = QS$, because they are radii.", S => twoCircles(S, true)),
    ]),
    like: [chooseAlone("a1b", `${NOW}$A$ and $B$ are on the circle, centre $O$. What type of triangle is $OAB$?`, radiiTri, ["Equilateral", "Scalene", "Isosceles"], 2, {
      0: "Is $AB$ as long as the other two sides?",
      1: "Look at $OA$ and $OB$. What are they in this circle?",
    }, "$OA = OB$, because they are radii. So it is isosceles.", S => radiiTri(S, true))],
  },
  {
    what: "naming a polygon",
    beats: [
      watch("a2", "The diagram shows a shaded region R.", S => { region(S); look(S) }, 2.4),
      chooseAlone("a2-name", "Write down the name of the shaded polygon.", region, ["Quadrilateral", "Hexagon", "Pentagon", "Octagon"], 2, "Count the straight sides, all the way round the shaded part.", "It has $5$ sides, so it is a pentagon.", S => countSides(S, "R")),
    ],
    like: [chooseAlone("a2b", `${NOW}What is the name of this polygon?`, shape(TEE), ["Hexagon", "Octagon", "Decagon"], 1, "Count its sides, all the way round.", "It has $8$ sides, so it is an octagon.", S => countSides(S, "shape"))],
  },
]

// ── the check ────────────────────────────────────────────────────────────

/** A blue line, and three others across it to tap: each at its own angle to the blue one. */
const fan = (tilt: number, others: Record<string, { turn: number; at: Vec }>) => (S: Scene) => {
  resetBeat(S)
  const d = (deg: number): Vec => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  const line = (id: string, at: Vec, deg: number, L: number) => { place(S, { [`${id}1`]: sub(at, mul(d(deg), L)), [`${id}2`]: add(at, mul(d(deg), L)) }); return { id, a: `${id}1`, b: `${id}2` } }
  S.segs = [{ ...line("blue", [0, 0], tilt, 5), col: BLUE, w: 3 }, ...Object.entries(others).map(([id, o]) => ({ ...line(id, o.at, tilt + o.turn, 2.3), w: 2.6 }))]
  S.frame = { x0: -5, y0: -4, x1: 5, y1: 4 }
  S.taps = segTaps(Object.keys(others).map(id => [id, `${id}1`, `${id}2`] as [string, string, string]))
}
const along = (tilt: number, t: number, up = 0): Vec => { const a = (tilt * Math.PI) / 180; return [t * Math.cos(a) - up * Math.sin(a), t * Math.sin(a) + up * Math.cos(a)] }
const PERP = fan(24, { slant: { turn: 66, at: along(24, -2.9) }, perp: { turn: 90, at: along(24, 0.2) }, par: { turn: 0, at: along(24, 2.6, 2.2) } })
const PAR = fan(-18, { near: { turn: 14, at: along(-18, -1.4, 2) }, perp: { turn: 90, at: along(-18, 2.8) }, par: { turn: 0, at: along(-18, -0.8, -1.9) } })
const green = (S: Scene, id: string) => { S.segs = S.segs.map(g => (g.id === id ? { ...g, col: GREEN, w: 3.4 } : g)) }

/** A triangle with the lengths of its sides on it. */
const sides = (Q: [Vec, Vec, Vec], L: [string, string, string]) => (S: Scene) => {
  shape(Q)(S)
  const cen: Vec = mul(Q.reduce((s, q) => add(s, q), [0, 0] as Vec), 1 / 3)
  S.freeLabs = Q.map((a, i) => edgeLab(`s${i}`, a, Q[(i + 1) % 3], `${L[i]}\\text{ cm}`, CHALK, cen, 26))
}

/** A quadrilateral made by dragging its corners, from a shape that is not it; a dashed one comes only after a long while, and counts as help. */
const makeAlone = (id: string, say0: string, want: string, from: Record<string, Vec>, hint: Vec[], yes: string): Beat => ({
  id, say: say0,
  enter: S => {
    quadBoard(S, { drag: true, to: from })
    S.tick = S2 => {
      if (S2.got.has("done") || S2.drag || S2.moved < 20 || quadNow(S2) !== want) return
      S2.got.add("done"); S2.flashGood = 1; S2.touched = "quad"
      for (const h of S2.handles) S2.locked.add(h.id)
    }
    S.timers.push({ at: S.time + 45, fn: S2 => { if (!S2.got.has("done")) S2.got.add("slipped") } })
    hintAfter(S, 45, hint)
    look(S)
  },
  done: S => S.got.has("done"),
  after: { say: yes },
})
const quad = (...Q: Vec[]) => Object.fromEntries(Q.map((p, i) => [QN[i], p]))

/** A circle with a radius, a chord and a tangent on it. */
const lines = (rad: number, c1: number, c2: number, tan: number) => (S: Scene) => {
  circBoard(S, { frame: { x0: -4.8, y0: -4.2, x1: 4.8, y1: 4.2 } })
  const t = onCircle(S, tan), a = ((tan + 90) * Math.PI) / 180, e: Vec = [Math.cos(a), Math.sin(a)]
  place(S, { ra: onCircle(S, rad), ca: onCircle(S, c1), cb: onCircle(S, c2), ta: sub(t, mul(e, 2.4)), tb: add(t, mul(e, 2.4)) })
  S.segs = [{ id: "radius", a: "O", b: "ra", w: 2.6 }, { id: "chord", a: "ca", b: "cb", w: 2.6 }, { id: "tangent", a: "ta", b: "tb", w: 2.6 }]
  S.taps = segTaps([["radius", "O", "ra"], ["chord", "ca", "cb"], ["tangent", "ta", "tb"]])
}
const LINE_NOTES = { radius: "That goes from the centre to the edge. It is a radius.", chord: "That joins two points on the edge. It is a chord.", tangent: "That only touches the circle. It is a tangent." }

export const CHECK: ToolQ<Scene>[] = [
  {
    what: "Parallel and perpendicular",
    beats: [tapAlone("k1", "Tap the line that is perpendicular to the blue one.", PERP, "perp", { slant: "Does it meet the blue line at a right angle?", par: "That one never meets the blue line. It is parallel to it." }, "Tap one of the white lines.", "They meet at a right angle, so they are perpendicular.",
      S => { green(S, "perp"); const X = along(24, 0.2); place(S, { kx: X }); S.squares = [{ at: "kx", a: "blue2", b: "perp2", col: GREEN }] })],
    like: [tapAlone("k1b", `${NOW}Tap the line that is parallel to the blue one.`, PAR, "par", { near: "That one would meet the blue line if they both went on.", perp: "That one meets the blue line at a right angle. It is perpendicular." }, "Tap one of the white lines.", "They never meet, so they are parallel.",
      S => { green(S, "par"); S.segs = S.segs.map(g => (g.id === "par" || g.id === "blue" ? { ...g, arrows: 1 } : g)) })],
  },
  {
    what: "Naming a triangle",
    beats: [chooseAlone("k2", "What type of triangle is this?", sides([[-3.6, -2.2], [3.7, 1], [-1.3, 1.4]], ["8", "5", "5"]), ["Equilateral", "Isosceles", "Scalene"], 1, { 0: "Are all three sides equal?", 2: "A scalene triangle has no equal sides. Look at the three lengths." }, "Two of its sides are equal, so it is isosceles.")],
    like: [chooseAlone("k2b", `${NOW}What type of triangle is this?`, sides([[-3, -2], [4, -2], [-1.07, 1.5]], ["7", "6", "4"]), ["Isosceles", "Equilateral", "Scalene"], 2, "Look at the three lengths. Are any of them the same?", "None of its sides are equal, so it is scalene.")],
  },
  {
    what: "Making a quadrilateral",
    beats: [makeAlone("k3", "Move the corners to make a kite.", "kite", quad([-2, -2], [2, -2], [2, 2], [-2, 2]), [[0, -3], [2, 1], [0, 3], [-2, 1]], "It has two pairs of equal sides, next to each other.")],
    like: [makeAlone("k3b", `${NOW}Move the corners to make a trapezium.`, "trapezium", quad([-2, -2], [2, -2], [2, 2], [-2, 2]), [[-3, -2], [3, -2], [1, 2], [-1, 2]], "It has one pair of parallel sides.")],
  },
  {
    what: "Naming a polygon",
    beats: [chooseAlone("k4", "What is this polygon called?", shape(ELL), ["Irregular pentagon", "Regular hexagon", "Irregular hexagon"], 2, { 0: "Count its sides again, all the way round.", 1: "In a regular shape all the sides are equal. Are these?" }, "It has $6$ sides, and they are not all equal.", S => countSides(S, "shape"))],
    like: [chooseAlone("k4b", `${NOW}What is this polygon called?`, shape(FIVE, true), ["Regular pentagon", "Irregular pentagon", "Regular hexagon"], 0, { 1: "The marks show which sides are equal. Look at them again.", 2: "Count its sides again." }, "It has $5$ sides, and they are all equal.")],
  },
  {
    what: "The parts of a circle",
    beats: [tapAlone("k5", "Tap the chord.", lines(200, 20, 118, 285), "chord", LINE_NOTES, "Tap one of the lines.", "It joins two points on the edge, so it is a chord.", S => green(S, "chord"))],
    like: [tapAlone("k5b", `${NOW}Tap the tangent.`, lines(70, 170, 262, 10), "tangent", LINE_NOTES, "Tap one of the lines.", "It touches the circle at one point, so it is a tangent.", S => green(S, "tangent"))],
  },
]
