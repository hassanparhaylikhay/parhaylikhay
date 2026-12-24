/**
 * Coordinates and gradient (3.1, 3.3), on the number board's coordinate plane.
 *
 * A point is x across and y up from the origin (negatives left and down);
 * the student drags points to coordinates and reads them. Two points make a
 * line; going from one to the other is a step: the run across (blue), then
 * the rise up or down (pink), each counted out square by square. The
 * gradient is the rise divided by the run: worked out, made by the student
 * (a steeper line, then a gradient of −2 built by dragging), the same
 * wherever the step sits on the line, negative for lines going down and 0
 * for flat ones. From coordinates alone the rise is the change in y and the
 * run the change in x, taken from the same point. A missing coordinate is
 * found by walking steps of the gradient from the known point.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s25_13 Q6(a) plot D (3, 6) [1]; w25_12 Q8 (a) A (−2, 1) [1], (b) p = 6
 * [2] (M1 a line of gradient −2 drawn through B, or C marked at (6, −1), or
 * (−1 − 3)/(p − 4) = −2); w22_11 Q16(a) gradient of L = 2 [1]; w24_11 Q11(b)
 * A (2, 4), B (5, −2): −2 [2] (M1 (4 − (−2))/(2 − 5)); w22_12 Q16(b)(i)
 * P (−2, 1), Q (6, 13): 3/2 [2] (M1 (13 − 1)/(6 − −2)); w17_12 Q20(a)
 * P (−3, 10), M (0, 4): −2 [1]; s17_12 Q16(b) B (1, 5), C (p, −1),
 * gradient −3/4: p = 9 [2] (M1 (5 − −1)/(1 − p) = −3/4).
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, PINK } from "./scene"
import { type Beat, look, watch, ask, tapGraph, dragPt, inQuestion, qIntro, withSay, stack, fr } from "./kit"
import {
  X, Y, nm, coord, named, plane, keys, open, glowEq, dot, grab, lattice, along, thru, lineAB, seg, stepPts, stepAB,
  askCoord, askGrad, gradRule, type Pt, type Line, type Tri,
} from "./coord-kit"

const W = (t: string) => `\\text{${t}}`
const saved = (S: Scene, k: string, d: Vec): Vec => (S.saved[k] as Vec | undefined) ?? d

// ── 1. Coordinates ───────────────────────────────────────────────────────

const C = plane(-6, 6, -5, 5)
const xAxis = (glow = true): Line => lineAB("xa", [-6, 0], [6, 0], { col: BLUE, glow, at: 0.1, dur: 1 })
const yAxis = (glow = true): Line => lineAB("ya", [0, -5], [0, 5], { col: PINK, glow, at: 0.1, dur: 1 })
/** the walk to a point: across from the origin (blue), then up or down (pink) */
const walkTo = (x: number, y: number, o: { up?: boolean; at?: number } = {}): Tri[] => [
  stepAB("wr", [0, 0], [x, 0], { runTex: nm(x), at: o.at ?? 0.3, arrows: true }),
  ...(o.up === false ? [] : [stepAB("wu", [x, 0], [x, y], { riseTex: nm(y), at: (o.at ?? 0.3) + 0.9, arrows: true })]),
]
const P0 = (x: number, y: number, o: { at?: number; tex?: boolean } = {}): Pt => dot("p", x, y, { tex: o.tex === false ? undefined : coord(x, y), side: x < 0 ? "nw" : "ne", at: o.at ?? 0 })
const CL = lattice(-6, 6, -5, 5, [[0, 0]])
/** the student's point, dragged; its label says where it is */
const live = (S: Scene, _id: string, x: number, y: number) => { const q = S.graph?.pts.find(p => p.id === "p"); if (q) { q.tex = coord(x, y); q.side = x < 0 ? "nw" : "ne" } }

const COORDS: Beat[] = [
  watch("c-grid", "This is a coordinate grid.", S => { open(S); C()(S) }, 4),
  watch("c-xax", "The line going across is the $x$-axis.", S => { open(S); C({ lines: [xAxis()] })(S) }, 3.8),
  watch("c-yax", "The line going up is the $y$-axis.", S => { open(S); C({ lines: [yAxis()] })(S) }, 3.8),
  watch("c-o", "They cross at a point called the *origin*.", S => { open(S); C({ pts: [dot("o", 0, 0, { ring: YELLOW })] })(S) }, 4),
  watch("c-pt", "This point is at $(3, 2)$.", S => { open(S); C({ pts: [P0(3, 2, { at: 0.3 })] })(S) }, 3.8),
  watch("c-along", `The first number tells you how far across. Here it is $${X(3)}$.`, S => { open(S); C({ pts: [P0(3, 2)], tris: walkTo(3, 2, { up: false }) })(S) }, 4.4),
  watch("c-up", `The second tells you how far up. Here it is $${Y(2)}$.`, S => { open(S); C({ pts: [P0(3, 2)], tris: walkTo(3, 2) })(S) }, 4.4),
  watch("c-order", "Across always comes first, then up.", S => { open(S); C({ pts: [P0(3, 2)], tris: walkTo(3, 2, { at: -9 }) })(S) }, 3.6),
  dragPt("c-drag", "Drag the point to $(5, 4)$.", S => { open(S); C({ pts: [grab("p", 3, 2, CL, { tex: coord(3, 2), side: "ne" })], dragWant: { p: "5,4" } })(S) }, {
    live,
    check: (_S, x, y, done) => (x === 5 && y === 4 ? true : !done ? null : x === 4 && y === 5 ? `That is $${coord(4, 5)}$. Go $${X(5)}$ across first, then $${Y(4)}$ up.` : `That is $${coord(x, y)}$. Look for $${coord(5, 4)}$.`),
    walk: [{ say: `Start at the origin and go $${X(5)}$ across.`, show: S => { C({ pts: S.graph?.pts.map(p => ({ ...p })) ?? [], tris: [stepAB("wr", [0, 0], [5, 0], { runTex: "5" })], dragWant: { p: "5,4" } })(S) } }, { say: `Then $${Y(4)}$ up.` }],
  }),
  watch("c-left", `Left of the $y$-axis, $x$ is negative. This is $${coord(-4, 1)}$.`, S => { open(S); C({ pts: [P0(-4, 1)], tris: walkTo(-4, 1, { at: 0.8 }) })(S) }, 5.4),
  watch("c-down", `Below the $x$-axis, $y$ is negative. This is $${coord(2, -3)}$.`, S => { open(S); C({ pts: [P0(2, -3)], tris: walkTo(2, -3, { at: 0.8 }) })(S) }, 5.4),
  dragPt("c-drag2", "Drag the point to $(-3, -2)$.", S => { open(S); C({ pts: [grab("p", 2, -3, CL, { tex: coord(2, -3), side: "ne" })], dragWant: { p: "-3,-2" } })(S) }, {
    live,
    check: (_S, x, y, done) => {
      if (x === -3 && y === -2) return true
      if (!done) return null
      if (x === 3 && y === -2) return `That is $${coord(3, -2)}$. For $${X(-3)}$, go left.`
      if (x === -3 && y === 2) return `That is $${coord(-3, 2)}$. For $${Y(-2)}$, go down.`
      if (x === -2 && y === -3) return `That is $${coord(-2, -3)}$. Across comes first, then down.`
      return `That is $${coord(x, y)}$. Look for $${coord(-3, -2)}$.`
    },
    walk: [{ say: `Go $3$ to the left, to $${X(-3)}$.`, show: S => { C({ pts: S.graph?.pts.map(p => ({ ...p })) ?? [], tris: [stepAB("wr", [0, 0], [-3, 0], { runTex: "-3" })], dragWant: { p: "-3,-2" } })(S) } }, { say: `Then $2$ down, to $${Y(-2)}$.` }],
  }),
]

// s25_13 Q6: the paper's grid, A (3, −3), B (0, 3), C (0, 5), AB drawn
const Q6 = plane(-4, 6, -4, 8)
const q6Pts = (more: Pt[] = []): Pt[] => [dot("A", 3, -3, { tex: "A", side: "se", cross: true }), dot("B", 0, 3, { tex: "B", side: "ne", cross: true }), dot("C", 0, 5, { tex: "C", side: "ne", cross: true }), ...more]
const q6Line = (): Line => seg("ab", [0, 3], [3, -3], { at: -9 })
const Q6A = "Point $A$, point $B$ and point $C$ are plotted on the grid.\n(a) On the grid, plot and label the point $D (3, 6)$."

// w25_12 Q8: the paper's grid, A (−2, 1), B (4, 3)
const Q8 = plane(-4, 8, -5, 5)
const q8Pts = (more: Pt[] = []): Pt[] => [dot("A", -2, 1, { tex: "A", side: "nw" }), dot("B", 4, 3, { tex: "B", side: "ne" }), ...more]
const Q8A = "Point $A$ and point $B$ are plotted on the grid.\n(a) Write down the coordinates of point $A$."

const COORD_Q: Beat[] = [
  ...inQuestion(Q6A, [
    qIntro("x1-intro", S => { open(S); Q6({ pts: q6Pts(), lines: [q6Line()] })(S) }),
    tapGraph("x1-plot", "Tap where $D (3, 6)$ goes.", S => { open(S); Q6({ pts: q6Pts(), lines: [q6Line()], tap: "grid", want: ["3,6"] })(S) }, {
      check: (_S, h) => (h.x === 3 && h.y === 6 ? true : h.x === 6 && h.y === 3 ? `That is $${coord(6, 3)}$. Go $${X(3)}$ across first, then $${Y(6)}$ up.` : `That is $${coord(h.x ?? 0, h.y ?? 0)}$. $D$ is $${X(3)}$ across and $${Y(6)}$ up.`),
      then: S => { Q6({ pts: q6Pts([dot("D", 3, 6, { tex: "D", side: "ne", cross: true, col: YELLOW })]), lines: [q6Line()] })(S) },
      walk: [{ say: `Go $${X(3)}$ across from the origin.`, show: S => { Q6({ pts: q6Pts(), lines: [q6Line()], tris: [stepAB("wr", [0, 0], [3, 0], { runTex: "3" })], tap: "grid", want: ["3,6"] })(S) } }, { say: `Then $${Y(6)}$ up.` }],
    }),
    watch("x1-mark", "A cross at $(3, 6)$, labelled $D$, earns the mark.", S => { open(S); Q6({ pts: q6Pts([dot("D", 3, 6, { tex: "D", side: "ne", cross: true, col: YELLOW, ring: YELLOW })]), lines: [q6Line()] })(S) }, 4.2),
  ]),
  ...inQuestion(Q8A, [
    qIntro("x2-intro", S => { keys(S); Q8({ pts: q8Pts() })(S) }),
    askCoord("x2-a", "What are the coordinates of $A$?", S => { keys(S); Q8({ pts: q8Pts([dot("ra", -2, 1, { ring: YELLOW })]) })(S) }, {
      x: -2, y: 1,
      walk: [
        { say: `$A$ is $2$ to the left of the origin, so its $${X("x")}$ is negative.`, show: S => { Q8({ pts: q8Pts(), tris: [stepAB("wr", [0, 0], [-2, 0], { runTex: "-2" })] })(S) } },
        { say: `Then it is $1$ up.`, show: S => { Q8({ pts: q8Pts(), tris: [stepAB("wr", [0, 0], [-2, 0], { runTex: "-2" }), stepAB("wu", [-2, 0], [-2, 1], { riseTex: "1" })] })(S) } },
      ],
      then: S => { Q8({ pts: q8Pts().map(p => (p.id === "A" ? { ...p, tex: named("A", -2, 1) } : p)) })(S) },
    }),
  ]),
]

// ── 2. Steepness ─────────────────────────────────────────────────────────

const B = plane(-1, 9, -1, 7)
const A11 = (o: { tex?: string } = {}): Pt => dot("A", 1, 1, { tex: o.tex ?? "A", side: "nw" })
const BL = lattice(-1, 9, -1, 7, [[1, 1]])
const ptB = (x: number, y: number, o: { tex?: string; drag?: boolean } = {}): Pt => (o.drag ? grab("B", x, y, BL, { tex: o.tex ?? "B", side: "ne" }) : dot("B", x, y, { tex: o.tex ?? "B", side: "ne" }))
/** the run and the rise written in the working as they are found */
const runRise = (run?: number, rise?: number) => (S: Scene) => {
  S.eqFn = () => {
    const r1 = row([atom("rl", W("run")), op("re", "="), atom("rv", X(run ?? ""))])
    const r2 = row([atom("ul", W("rise")), op("ue", "="), atom("uv", Y(rise ?? ""))])
    return rise === undefined ? r1 : stack("rr", r1, r2)
  }
  look(S, ["eq"])
}

const STEEP: Beat[] = [
  watch("s-two", "Two points make a straight line.", S => { keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: 0.9 })] })(S) }, 4.2),
  dragPt("s-play", "Drag $B$ around, and watch the line.", S => { keys(S); B({ pts: [A11(), ptB(5, 3, { drag: true })], lines: [thru("l", "A", "B", { at: -9 })] })(S) }, { free: true, minPlay: 6 }),
  watch("s-steep", "This line is steep.", S => { keys(S); B({ pts: [A11(), ptB(3, 6)], lines: [thru("l", "A", "B", { at: -9, glow: true })] })(S) }, 3.4),
  watch("s-gentle", "This one is gentle.", S => { keys(S); B({ pts: [A11(), ptB(8, 3)], lines: [thru("l", "A", "B", { at: -9, glow: true })] })(S) }, 3.4),
  tapGraph("s-which", "Which of these two lines is steeper? Tap it.", S => {
    keys(S); B({ pts: [A11()], lines: [lineAB("g", [1, 1], [8, 3], { at: 0.2 }), lineAB("s", [1, 1], [3, 6], { at: 0.5 })], tap: "line", want: ["s:0"] })(S)
  }, {
    check: (_S, h) => (h.line === "s" ? true : "That one is gentler. It rises less as it goes across."),
    then: S => { B({ pts: [A11()], lines: [lineAB("g", [1, 1], [8, 3]), lineAB("s", [1, 1], [3, 6], { glow: true })] })(S) },
    walk: [{ say: "Follow each line from $A$ to the right. Which one climbs faster?" }],
  }),
  watch("s-how", "To measure how steep a line is, we step from $A$ to $B$.", S => { keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })] })(S) }, 4.4),
  watch("s-run", "First we go across, under $B$. This is the *run*.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [5, 1], { count: 0.5, at: 0.6 })] })(S)
  }, 5),
  watch("s-run4", `The run is $${X(4)}$.`, S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9, lit: "run" })] })(S); runRise(4)(S)
  }, 3.4),
  watch("s-rise", "Then we go up to $B$. This is the *rise*.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9 }), stepAB("u", [5, 1], [5, 3], { count: 0.5, at: 0.6 })] })(S); runRise(4)(S)
  }, 4.6),
  watch("s-rise2", `The rise is $${Y(2)}$.`, S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [5, 1], { runTex: "4", at: -9 }), stepAB("u", [5, 1], [5, 3], { riseTex: "2", at: -9, lit: "rise" })] })(S); runRise(4, 2)(S)
  }, 3.4),
  watch("s-step", "The run and the rise make a step under the line.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, fill: true, at: -9 })] })(S); runRise(4, 2)(S)
  }, 4),
  dragPt("s-make", "Drag $B$ to $(7, 5)$, and watch the step.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3, { drag: true })], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, fill: true, at: -9 })], dragWant: { B: "7,5" } })(S)
  }, {
    check: (_S, x, y, done) => (x === 7 && y === 5 ? true : !done ? null : x === 5 && y === 7 ? `That is $${coord(5, 7)}$. Go $${X(7)}$ across first.` : `That is $${coord(x, y)}$. Look for $${coord(7, 5)}$.`),
    walk: [{ say: `$${X(7)}$ across from the origin, then $${Y(5)}$ up.` }],
  }),
  ask("s-arun", "How long is the run now?", S => {
    keys(S); B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { fill: true, at: -9, lit: "run" })] })(S)
  }, {
    answer: 6, calc: true,
    form: (_S, box) => row([atom("rl", W("run")), op("re", "="), box]),
    slips: [{ v: "7", say: `$${X(7)}$ is how far $B$ is from the origin. The run starts at $A$.` }, { v: "4", say: "That is the rise. The run goes across." }],
    walk: [
      { say: "Count the squares across, from $A$ to under $B$.", show: S => { B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [7, 1], { count: 0.45 })] })(S) } },
      { say: `Or take $A$'s $${X(1)}$ from $B$'s $${X(7)}$.` },
    ],
  }),
  ask("s-arise", "And the rise?", S => {
    keys(S); B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { fill: true, at: -9, lit: "rise", runTex: "6" })] })(S)
  }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
    above: () => row([atom("rl", W("run")), op("re", "="), atom("rv", X(6))]),
    slips: [{ v: "5", say: `$${Y(5)}$ is how high $B$ is. The rise starts level with $A$.` }, { v: "6", say: "That is the run. The rise goes up." }],
    walk: [
      { say: "Count the squares up, from the end of the run to $B$.", show: S => { B({ pts: [A11(), ptB(7, 5)], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepAB("r", [1, 1], [7, 1], { runTex: "6", at: -9 }), stepAB("u", [7, 1], [7, 5], { count: 0.45 })] })(S) } },
      { say: `Or take $A$'s $${Y(1)}$ from $B$'s $${Y(5)}$.` },
    ],
  }),
]

// ── 3. Gradient ──────────────────────────────────────────────────────────

const lineAB_ = (glow = false): Line => thru("l", "A", "B", { at: -9, glow })
/** gradient = rise/run, with lines under it (a worked value) */
const gradLine = (vals?: [string, string, string]) => (S: Scene) => {
  S.eqFn = S2 => {
    const r = gradRule()
    if (!vals) return r
    const v = row([atom("gv", W("gradient")), op("gve", "="), fr("gvf", vals[0], vals[1], { tcol: PINK, bcol: BLUE }), op("gve2", "="), atom("gvr", vals[2])])
    // a short phone has room for one line under the plane: the worked one
    return S2.h < 700 && S2.w < 500 ? v : stack("gw", r, v)
  }
  look(S, ["eq"])
}
const half = "\\tfrac{1}{2}"
/** unit steps along the line from A: 1 across and a half up, one after another */
const unitSteps = (from: Vec, m: number, n: number, at = 0.4, gap = 0.75): Tri[] =>
  Array.from({ length: n }, (_, k) => stepAB(`us${k}`, [from[0] + k, from[1] + m * k], [from[0] + k + 1, from[1] + m * (k + 1)], { at: at + k * gap, runTex: k === 0 ? "1" : undefined, riseTex: k === 0 ? (m === 0.5 ? half : nm(m)) : undefined }))

const GRAD: Beat[] = [
  watch("g-name", "The *gradient* of a line is a number that says how steep it is.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); runRise(4, 2)(S)
  }, 4.6),
  watch("g-rule", "To find it, divide the rise by the run.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); gradLine()(S)
  }, 4.2),
  askGrad("g-first", "Work out the gradient of this line.", S => { keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
    rise: 2, run: 4, above: () => gradRule(),
    walk: [
      { say: `The rise is $${Y(2)}$.`, show: S => { B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S) } },
      { say: `The run is $${X(4)}$.`, show: S => { B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "run" })] })(S) } },
      { say: "Divide the rise by the run." },
    ],
  }),
  watch("g-half", `$2 \\div 4 = ${half}$, so the gradient of this line is $${half}$.`, S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); gradLine([Y(2), X(4), half])(S)
  }, 4.6),
  watch("g-each", `For every $${X(1)}$ across, this line rises $${Y(half)}$.`, S => {
    keys(S); B({ pts: [A11(), ptB(5, 3)], lines: [lineAB_()], tris: unitSteps([1, 1], 0.5, 4) })(S); gradLine([Y(2), X(4), half])(S)
  }, 6),
  dragPt("g-steeper", "Drag $B$ to make the line steeper than this one.", S => {
    keys(S); B({ pts: [A11(), ptB(5, 3, { drag: true })], lines: [lineAB_(), lineAB("old", [1, 1], [5, 3], { col: "#7a7875", dash: true, at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })], dragWant: { B: "4,5" } })(S); gradLine()(S)
  }, {
    check: (S, x, y, done) => {
      if (!done) return null
      if (x <= 1) return "Keep $B$ to the right of $A$ for now."
      const m = (y - 1) / (x - 1)
      if (m > 0.5) { S.saved.gB = [x, y]; return true }
      if (Math.abs(m - 0.5) < 1e-9) return "That is just as steep. Make it rise more for the same run."
      return "That is less steep. Make it rise faster as it goes across."
    },
    walk: [{ say: "Drag $B$ higher up, above the dashed line." }],
  }),
  {
    id: "g-yours", say: "Work out the gradient of your line.",
    enter: S => {
      const [bx, by] = saved(S, "gB", [4, 5])
      const pts = [A11(), ptB(bx, by)]
      askGrad("g-yours", "", S2 => { keys(S2); B({ pts, lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S2) }, {
        rise: by - 1, run: bx - 1, above: () => gradRule(), walk: [],
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3200,
    walk: [
      { say: "Read the rise of your step, in pink.", show: S => { const [bx, by] = saved(S, "gB", [4, 5]); B({ pts: [A11(), ptB(bx, by)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S) } },
      { say: "Read its run, in blue.", show: S => { const [bx, by] = saved(S, "gB", [4, 5]); B({ pts: [A11(), ptB(bx, by)], lines: [lineAB_()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "run" })] })(S) } },
      { say: "Divide the rise by the run." },
    ],
  },
  watch("g-bigger", `Your line is steeper, and its gradient is bigger than $${half}$.`, S => {
    const [bx, by] = saved(S, "gB", [4, 5])
    keys(S); B({ pts: [A11(), ptB(bx, by)], lines: [lineAB_(true), lineAB("old", [1, 1], [5, 3], { col: "#7a7875", dash: true, at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); gradLine()(S)
  }, 4.6),
  watch("g-which", "Does it matter which two points on a line we use?", S => {
    keys(S); B({ pts: [A11(), dot("C", 5, 3, { tex: "C", side: "nw" })], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepPts("t", "A", "C", { auto: true, at: -9 })] })(S); gradLine([Y(2), X(4), half])(S)
  }, 4.4),
  dragPt("g-far", "Drag $C$ along the line, as far as it goes.", S => {
    keys(S); B({ pts: [A11(), grab("C", 5, 3, along([1, 1], [2, 1], 1, 4), { tex: "C", side: "nw" })], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepPts("t", "A", "C", { auto: true, at: -9 })], dragWant: { C: "9,5" } })(S); gradLine()(S)
  }, {
    check: (_S, x, _y, done) => (x === 9 ? true : done ? "Keep going, to the end of the line." : null),
    walk: [{ say: "Drag $C$ up the line, to the right." }],
  }),
  watch("g-still", `Now the run is $${X(8)}$ and the rise is $${Y(4)}$. $4 \\div 8$ is still $${half}$.`, S => {
    keys(S); B({ pts: [A11(), dot("C", 9, 5, { tex: "C", side: "nw" })], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepPts("t", "A", "C", { auto: true, at: -9 })] })(S); gradLine([Y(4), X(8), half])(S)
  }, 5.4),
  watch("g-any", `The step can go anywhere on the line. Its gradient is always $${half}$.`, S => {
    keys(S); B({ pts: [], lines: [lineAB("l", [1, 1], [5, 3], { at: -9 })], tris: [stepAB("a1", [-1, 0], [1, 1], { at: 0.3 }), stepAB("a2", [3, 2], [5, 3], { at: 1.2 }), stepAB("a3", [7, 4], [9, 5], { at: 2.1 })] })(S); gradLine()(S)
  }, 5.4),
  watch("g-same", "So a straight line has the same gradient all the way along.", S => {
    keys(S); B({ pts: [], lines: [lineAB("l", [1, 1], [5, 3], { at: -9, glow: true })] })(S); gradLine()(S)
  }, 4),
]

// w22_11 Q16(a): the paper's grid 0 to 4 across, 0 to 6 up; L through (0, 1) and (2.5, 6); x = 1, y = 5 and the shaded triangle
const Q16 = plane(0, 4, 0, 6)
const q16Base = (more: PlaneXLike = {}) => Q16({
  lines: [seg("L", [0, 1], [2.5, 6], { at: -9, name: "L" }), seg("v1", [1, 0], [1, 6], { at: -9, w: 1.6 }), seg("h5", [0, 5], [4, 5], { at: -9, w: 1.6 }), ...(more.lines ?? [])],
  areas: [{ id: "sh", pts: [[1, 3], [1, 5], [2, 5]], col: "#7a7875", at: -9 }],
  pts: more.pts, tris: more.tris, tap: more.tap, want: more.want,
})
type PlaneXLike = { lines?: Line[]; pts?: Pt[]; tris?: Tri[]; tap?: "grid"; want?: string[] }
const ON_L: Vec[] = [[0, 1], [1, 3], [2, 5]]
/** The two corners the student tapped, or the first pair when fewer than two were (they came here another way). */
const picked = (S: Scene): Vec[] => { const p = S.saved.x3 as Vec[] | undefined; return p && p.length > 1 ? p : [[0, 1], [2, 5]] }
const Q16A = "(a) Find the gradient of the line $L$."

const GRAD_Q: Beat[] = inQuestion(Q16A, [
  qIntro("x3-intro", S => { keys(S); q16Base()(S) }),
  tapGraph("x3-pick", "Find two points where $L$ goes exactly through a corner of the grid. Tap them.", S => {
    keys(S); S.saved.x3 = []; q16Base({ tap: "grid", want: ["0,1", "2,5"] })(S)
  }, {
    need: 2, key: h => `${h.x},${h.y}`,
    check: (_S, h) => (ON_L.some(p => p[0] === h.x && p[1] === h.y) ? true : "The line does not go exactly through that corner."),
    each: (S, found) => {
      const ps = found.map(f => f.split(",").map(Number) as Vec)
      S.saved.x3 = ps
      q16Base({ pts: ps.map((p, i) => dot(`k${i}`, p[0], p[1], { col: YELLOW })), tap: found.length < 2 ? "grid" : undefined, want: ON_L.filter(p => !found.includes(`${p[0]},${p[1]}`)).map(p => `${p[0]},${p[1]}`) })(S)
    },
    walk: [{ say: "Follow $L$ and look for where it crosses exactly where two grid lines meet." }, { say: "It goes through $(1, 3)$ exactly." }],
  }),
  {
    id: "x3-grad", say: "Work out the gradient of $L$.",
    enter: S => {
      const [p, q] = picked(S)
      const [a, b] = p[0] <= q[0] ? [p, q] : [q, p]
      askGrad("x3-grad", "", S2 => { keys(S2); q16Base({ pts: [dot("k0", a[0], a[1], { col: YELLOW }), dot("k1", b[0], b[1], { col: YELLOW })], tris: [stepPts("t", "k0", "k1", { auto: true, at: 0.2 })] })(S2) }, {
        rise: b[1] - a[1], run: b[0] - a[0], above: () => gradRule(), walk: [],
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3200,
    walk: [{ say: "Read the rise of the step, in pink." }, { say: "Read the run, in blue." }, { say: "Divide the rise by the run." }],
  },
])

// ── 4. Lines that go down ────────────────────────────────────────────────

const A15 = (): Pt => dot("A", 1, 5, { tex: "A", side: "ne" })
const B53 = (): Pt => dot("B", 5, 3, { tex: "B", side: "ne" })
const downLine = (glow = false): Line => thru("l", "A", "B", { at: -9, glow })

const DOWN: Beat[] = [
  watch("n-down", "This line goes down as it goes across.", S => { keys(S); B({ pts: [A15(), B53()], lines: [downLine(true)] })(S) }, 3.8),
  watch("n-run", `The run from $A$ is $${X(4)}$, across to the right.`, S => {
    keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepAB("r", [1, 5], [5, 5], { count: 0.5, at: 0.5 })] })(S); runRise(4)(S)
  }, 4.8),
  watch("n-rise", "Then we go down to $B$.", S => {
    keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepAB("r", [1, 5], [5, 5], { runTex: "4", at: -9 }), stepAB("u", [5, 5], [5, 3], { count: 0.55, at: 0.5 })] })(S); runRise(4)(S)
  }, 4),
  watch("n-neg", `Going down, the rise is negative. It is $${Y(-2)}$.`, S => {
    keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S); runRise(4, -2)(S)
  }, 4.4),
  askGrad("n-grad", "Work out the gradient of this line.", S => { keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
    rise: -2, run: 4, above: () => gradRule(),
    walk: [
      { say: `The rise is $${Y(-2)}$, because the line goes down.`, show: S => { B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "rise" })] })(S) } },
      { say: `The run is $${X(4)}$.`, show: S => { B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "run" })] })(S) } },
      { say: "Divide the rise by the run. Keep the minus sign." },
    ],
  }),
  watch("n-ans", `$-2 \\div 4 = -${half}$. The gradient is negative.`, S => {
    keys(S); B({ pts: [A15(), B53()], lines: [downLine()], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S); gradLine([Y(-2), X(4), `-${half}`])(S)
  }, 4.4),
  watch("n-ups", "Lines that go up, from left to right, have positive gradients.", S => {
    keys(S); B({ lines: [lineAB("u1", [0, 0], [3, 6], { at: 0.2, glow: true }), lineAB("u2", [0, 1], [8, 5], { at: 0.7, glow: true })] })(S); gradLine()(S)
  }, 4.4),
  watch("n-downs", "Lines that go down have negative gradients.", S => {
    keys(S); B({ lines: [lineAB("d1", [0, 6], [6, 0], { at: 0.2, glow: true }), lineAB("d2", [1, 7], [3, 1], { at: 0.7, glow: true })] })(S); gradLine()(S)
  }, 4.4),
  watch("n-flat", "A flat line does not rise at all, so its gradient is $0$.", S => {
    keys(S); B({ lines: [lineAB("f", [0, 4], [6, 4], { at: 0.2, glow: true })], tris: [stepAB("t", [2, 4], [6, 4], { runTex: "4", at: 0.9 })] })(S); gradLine([Y(0), X(4), "0"])(S)
  }, 4.6),
  tapGraph("n-tap", "Tap the line with a negative gradient.", S => {
    keys(S); B({ lines: [lineAB("up", [0, 1], [4, 7], { at: 0.2 }), lineAB("fl", [0, 3], [5, 3], { at: 0.5 }), lineAB("dn", [3, 7], [9, 1], { at: 0.8 })], tap: "line", want: ["dn:0"] })(S); gradLine()(S)
  }, {
    check: (_S, h) => (h.line === "dn" ? true : h.line === "up" ? "That line goes up, so its gradient is positive." : "That line is flat. Its gradient is $0$."),
    then: S => { B({ lines: [lineAB("up", [0, 1], [4, 7]), lineAB("fl", [0, 3], [5, 3]), lineAB("dn", [3, 7], [9, 1], { glow: true })] })(S) },
    walk: [{ say: "Follow each line from left to right. Which one goes down?" }],
  }),
  dragPt("n-build", "Drag $B$ to make a gradient of $-2$.", S => {
    keys(S); B({ pts: [dot("A", 2, 6, { tex: "A", side: "nw" }), grab("B", 6, 6, lattice(-1, 9, -1, 7, [[2, 6]]), { tex: "B", side: "ne" })], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })], dragWant: { B: "4,2" } })(S); gradLine()(S)
  }, {
    check: (S, x, y, done) => {
      if (!done) return null
      const run = x - 2, rise = y - 6
      if (run === 0) return "That is straight up and down. Move it across too."
      const m = rise / run
      if (Math.abs(m + 2) < 1e-9) { S.saved.nB = [x, y]; return true }
      if (Math.abs(m - 2) < 1e-9) return "That goes up, a gradient of $2$. A gradient of $-2$ goes down."
      if (Math.abs(m + 0.5) < 1e-9) return `That is $-${half}$, $1$ down for every $2$ across. We want $2$ down for every $1$ across.`
      return `That gradient is $${Y(nm(rise))} \\div ${X(nm(run))}$. We want $-2$.`
    },
    walk: [{ say: "$-2$ means $2$ down for every $1$ across." }, { say: "From $A$, go $1$ across and $2$ down." }],
  }),
  watch("n-many", "Any $B$ on this line gives $-2$, because the gradient is the same all along.", S => {
    const [bx, by] = saved(S, "nB", [3, 4])
    keys(S); B({ pts: [dot("A", 2, 6, { tex: "A", side: "nw" }), dot("B", bx, by, { tex: "B", side: "ne" }), ...[[3, 4], [4, 2], [5, 0], [1, 8]].filter(p => p[0] !== bx).filter(p => p[1] <= 7).map((p, i) => dot(`m${i}`, p[0], p[1], { col: YELLOW, at: 0.4 + i * 0.35 }))], lines: [thru("l", "A", "B", { at: -9 })] })(S); gradLine()(S)
  }, 5),
]

// ── 5. Gradient from two points ──────────────────────────────────────────

const E = plane(-1, 8, -1, 10)
const A21 = (): Pt => dot("A", 2, 1, { tex: named("A", 2, 1), side: "nw" })
const B69 = (side: Pt["side"] = "nw"): Pt => dot("B", 6, 9, { tex: named("B", 6, 9), side })
const drops = (o: { x?: boolean; y?: boolean } = {}): Line[] => [
  ...(o.x ? [seg("dxa", [2, 1], [2, 0], { col: BLUE, dash: true, at: 0.3, w: 2 }), seg("dxb", [6, 9], [6, 0], { col: BLUE, dash: true, at: 0.5, w: 2 })] : []),
  ...(o.y ? [seg("dya", [2, 1], [0, 1], { col: PINK, dash: true, at: 0.3, w: 2 }), seg("dyb", [6, 9], [0, 9], { col: PINK, dash: true, at: 0.5, w: 2 })] : []),
]
const ln = (id: string, name: string, a: string, b: string, v: string, col: string) => row([atom(`${id}l`, W(name)), op(`${id}e`, "="), atom(`${id}a`, c2(col, a)), op(`${id}m`, "-"), atom(`${id}b`, c2(col, b)), op(`${id}e2`, "="), atom(`${id}v`, c2(col, v))])
const c2 = (col: string, t: string) => (col === BLUE ? X(t) : Y(t))

const FROM: Beat[] = [
  watch("f-coords", "Often you are only given the coordinates, like $A(2, 1)$ and $B(6, 9)$.", S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: 0.6 })] })(S) }, 5),
  ask("f-run", `How far across is it from $x = ${X(2)}$ to $x = ${X(6)}$?`, S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ x: true })] })(S) }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("rl", W("run")), op("re", "="), box]),
    slips: [{ v: "6", say: `That is where $B$ is. The run starts at $A$, at $x = ${X(2)}$.` }, { v: "8", say: "That is the rise. The run goes across." }],
    walk: [{ say: `$A$ is at $x = ${X(2)}$ and $B$ is at $x = ${X(6)}$.`, show: S => { E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ x: true })], tris: [stepAB("r", [2, 1], [6, 1], { count: 0.4 })] })(S) } }, { say: "The run is the gap between them. Take $2$ from $6$.", tex: `${X("6 - 2")}` }],
  }),
  ask("f-rise", `And how far up is it from $y = ${Y(1)}$ to $y = ${Y(9)}$?`, S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ y: true })], tris: [stepAB("r", [2, 1], [6, 1], { runTex: "4", at: -9 })] })(S) }, {
    answer: 8, calc: true,
    form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
    above: () => ln("rr", "run", "6", "2", "4", BLUE),
    slips: [{ v: "9", say: `That is how high $B$ is. The rise starts level with $A$, at $y = ${Y(1)}$.` }, { v: "4", say: "That is the run. The rise goes up." }],
    walk: [{ say: `$A$ is at $y = ${Y(1)}$ and $B$ is at $y = ${Y(9)}$.`, show: S => { E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 }), ...drops({ y: true })], tris: [stepAB("r", [2, 1], [6, 1], { runTex: "4", at: -9 }), stepAB("u", [6, 1], [6, 9], { count: 0.3 })] })(S) } }, { say: "The rise is the gap between them. Take $1$ from $9$.", tex: `${Y("9 - 1")}` }],
  }),
  askGrad("f-grad", "So what is the gradient of $AB$?", S => { keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
    rise: 8, run: 4,
    above: () => stack("ab", ln("rr", "run", "6", "2", "4", BLUE), ln("uu", "rise", "9", "1", "8", PINK)),
    walk: [{ say: "The rise goes on top.", show: glowEq("uuv") }, { say: "Divide it by the run.", show: glowEq("rrv") }],
  }),
  watch("f-rule", "The rise is the change in $y$, and the run is the change in $x$.", S => {
    keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S)
    S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "9 - 1", "6 - 2", { tcol: PINK, bcol: BLUE }), op("ge2", "="), atom("gv", "2")]); look(S, ["eq"])
  }, 5),
  watch("f-same", "Take both from the same point. Here we took $A$ from $B$ both times.", S => {
    keys(S); E({ pts: [A21(), B69()], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S)
    S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "9 - 1", "6 - 2", { tcol: PINK, bcol: BLUE, pulse: true }), op("ge2", "="), atom("gv", "2")]); look(S, ["eq"])
  }, 5),
  watch("f-back", "Taking $B$ from $A$ both times gives the same answer.", S => {
    keys(S); E({ pts: [A21(), B69("e")], lines: [thru("l", "A", "B", { at: -9 })], tris: [stepPts("t", "B", "A", { auto: true, at: 0.3 })] })(S)
    S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "1 - 9", "2 - 6", { tcol: PINK, bcol: BLUE }), op("ge2", "="), fr("gg", "-8", "-4", { tcol: PINK, bcol: BLUE }), op("ge3", "="), atom("gv", "2")]); look(S, ["eq"])
  }, 5.4),
]

// w24_11 Q11(b): A (2, 4), B (5, −2)
const Q11 = plane(-1, 6, -3, 5)
const q11Pts = (): Pt[] => [dot("A", 2, 4, { tex: named("A", 2, 4), side: "ne" }), dot("B", 5, -2, { tex: named("B", 5, -2), side: "e" })]
const q11 = (more: { tris?: Tri[]; lines?: Line[] } = {}) => Q11({ pts: q11Pts(), lines: [seg("ab", [2, 4], [5, -2], { at: -9 }), ...(more.lines ?? [])], tris: more.tris })
const Q11B = "Point $A (2, 4)$ is joined to point $B (5, -2)$ by a straight line.\n(b) Find the gradient of the line $AB$."
// w22_12 Q16(b)(i): P (−2, 1), Q (6, 13)
const Q16b = plane(-3, 7, -1, 14)
const q16bPts = (): Pt[] => [dot("P", -2, 1, { tex: named("P", -2, 1), side: "nw" }), dot("Q", 6, 13, { tex: named("Q", 6, 13), side: "w" })]
const Q16B = "$P$ is the point $(-2, 1)$ and $Q$ is the point $(6, 13)$.\n$M$ is the midpoint of the line $PQ$.\n(b) (i) Find the gradient of the line $PQ$."
// w17_12 Q20(a): P (−3, 10), M (0, 4)
const Q20 = plane(-4, 4, -1, 11)
const q20Pts = (): Pt[] => [dot("P", -3, 10, { tex: named("P", -3, 10), side: "ne" }), dot("M", 0, 4, { tex: named("M", 0, 4), side: "e" })]
const Q20A = "The coordinates of $P$ and $M$ are $(-3, 10)$ and $(0, 4)$.\n(a) Find the gradient of the line $PM$."

const FROM_Q: Beat[] = [
  ...inQuestion(Q11B, [
    qIntro("x4-intro", S => { keys(S); q11()(S) }),
    ask("x4-rise", "Work out the rise from $A$ to $B$.", S => { keys(S); q11({ lines: [seg("da", [2, 4], [0, 4], { col: PINK, dash: true, at: 0.3, w: 2 }), seg("db", [5, -2], [0, -2], { col: PINK, dash: true, at: 0.5, w: 2 })] })(S) }, {
      answer: -6, calc: true, neg: true, dec: true,
      form: (_S, box) => row([atom("ul", W("rise")), op("ue", "="), box]),
      slips: [{ v: "6", say: `From $${Y(4)}$ down to $${Y(-2)}$ is going down, so the rise is negative.` }, { v: "2", say: "$-2 - 4$ is $-6$. Going from $4$ down to $-2$ passes $0$." }, { v: "−2", say: `That is $B$'s $y$. The rise starts level with $A$, at $${Y(4)}$.` }],
      walk: [{ say: `$B$ is at $y = ${Y(-2)}$ and $A$ is at $y = ${Y(4)}$.`, show: S => { q11({ tris: [stepAB("u", [5, 4], [5, -2], { count: 0.4, at: 0.2 })] })(S) } }, { say: "Take $A$'s $y$ from $B$'s, which is $-2 - 4$.", tex: `${Y("-2 - 4")}` }],
    }),
    ask("x4-run", "And the run from $A$ to $B$?", S => { keys(S); q11({ tris: [stepPts("t", "A", "B", { riseTex: "-6", at: -9 })] })(S) }, {
      answer: 3, calc: true, neg: true, dec: true,
      form: (_S, box) => row([atom("rl", W("run")), op("re", "="), box]),
      above: () => ln("uu", "rise", "-2", "4", "-6", PINK),
      slips: [{ v: "5", say: `That is $B$'s $x$. The run starts at $A$, at $x = ${X(2)}$.` }, { v: "−3", say: "That is $2 - 5$. Take $A$ from $B$, the same way as the rise." }],
      walk: [{ say: `$B$ is at $x = ${X(5)}$ and $A$ is at $x = ${X(2)}$.`, show: S => { q11({ lines: [seg("da", [2, 4], [2, 0], { col: BLUE, dash: true, at: 0, w: 2 }), seg("db", [5, -2], [5, 0], { col: BLUE, dash: true, at: 0.2, w: 2 })], tris: [stepPts("t", "A", "B", { riseTex: "-6", at: -9, lit: "run" })] })(S) } }, { say: "Take $A$'s $x$ from $B$'s, the same way as the rise.", tex: `${X("5 - 2")}` }],
    }),
    askGrad("x4-grad", "So what is the gradient of $AB$?", S => { keys(S); q11({ tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) }, {
      rise: -6, run: 3,
      above: () => stack("ab", ln("uu", "rise", "-2", "4", "-6", PINK), ln("rr", "run", "5", "2", "3", BLUE)),
      walk: [{ say: "Divide the rise by the run.", show: glowEq("uuv", "rrv") }, { say: "Keep the minus sign." }],
    }),
    watch("x4-mark", "On paper, this line of working earns one mark, and $-2$ earns the other.", S => {
      keys(S); q11({ tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S)
      S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "-2 - 4", "5 - 2", { tcol: PINK, bcol: BLUE }), op("ge2", "="), atom("gv", "-2")]); look(S, ["eq"])
    }, 5),
  ]),
  ...inQuestion(Q16B, [
    qIntro("x5-intro", S => { keys(S); Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: 0.4 })] })(S) }),
    askGrad("x5-grad", "Work out the gradient of $PQ$.", S => { keys(S); Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: 0.2 })] })(S) }, {
      rise: 12, run: 8,
      slips: [{ v: "3", say: "$6 - (-2)$ is $6 + 2 = 8$, not $4$." }],
      walk: [
        { say: `The rise is $${Y("13 - 1")}$.`, show: S => { Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: -9, lit: "rise" })] })(S) } },
        { say: `The run is $${X("6 - (-2)")}$, which is $6 + 2$.`, show: S => { Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: -9, lit: "run" })] })(S) } },
        { say: "Divide the rise by the run." },
      ],
    }),
    watch("x5-mark", `This line of working earns one mark, and $\\frac{3}{2}$ earns the other.`, S => {
      keys(S); Q16b({ pts: q16bPts(), lines: [seg("pq", [-2, 1], [6, 13], { at: -9 })], tris: [stepAB("t", [-2, 1], [6, 13], { at: -9, runTex: "8", riseTex: "12" })] })(S)
      S.eqFn = () => row([atom("gl", W("gradient")), op("ge", "="), fr("gf", "13 - 1", "6 - (-2)", { tcol: PINK, bcol: BLUE }), op("ge2", "="), fr("gv", "3", "2")]); look(S, ["eq"])
    }, 5),
  ]),
  ...inQuestion(Q20A, [
    qIntro("x6-intro", S => { keys(S); Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: 0.4 })] })(S) }),
    askGrad("x6-grad", "Work out the gradient of $PM$.", S => { keys(S); Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepAB("t", [-3, 10], [0, 4], { at: 0.2 })] })(S) }, {
      rise: -6, run: 3,
      walk: [
        { say: `From $P$ to $M$ the rise is $${Y("4 - 10")}$.`, show: S => { Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepAB("t", [-3, 10], [0, 4], { at: -9, lit: "rise" })] })(S) } },
        { say: `The run is $${X("0 - (-3)")}$.`, show: S => { Q20({ pts: q20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepAB("t", [-3, 10], [0, 4], { at: -9, lit: "run" })] })(S) } },
        { say: "Divide the rise by the run." },
      ],
    }),
  ]),
]

// ── 6. A missing coordinate ──────────────────────────────────────────────

const Q8B = "Point $A$ and point $B$ are plotted on the grid.\n(b) The coordinates of point $C$ are $(p, -1)$.\nThe gradient of the line $BC$ is $-2$.\nFind the value of $p$."
const yLine = (glow = true): Line => lineAB("ym1", [-4, -1], [8, -1], { col: PINK, dash: true, at: 0.2, glow })
const st1 = (o: Partial<Tri> = {}): Tri => stepAB("s1", [4, 3], [5, 1], { runTex: "1", riseTex: "-2", ...o })
// the second step is the same as the first: its sizes are not written again
const st2 = (o: Partial<Tri> = {}): Tri => stepAB("s2", [5, 1], [6, -1], { ...o })

// s17_12 Q16(b): A (0, 3), B (1, 5), C (p, −1), gradient −3/4
const Q17 = plane(-1, 10, -2, 6)
const q17Pts = (): Pt[] => [dot("A", 0, 3, { tex: named("A", 0, 3), side: "nw" }), dot("B", 1, 5, { tex: named("B", 1, 5), side: "ne" })]
const Q17B = "$A$ is the point $(0, 3)$, $B$ is the point $(1, 5)$ and $C$ is the point $(p, -1)$.\n(b) The gradient of the line $BC$ is $-\\dfrac{3}{4}$.\nFind the value of $p$."
const yLine17 = (): Line => lineAB("ym1", [-1, -1], [10, -1], { col: PINK, dash: true, at: -9 })
const big1 = (o: Partial<Tri> = {}): Tri => stepAB("b1", [1, 5], [5, 2], { runTex: "4", riseTex: "-3", ...o })
const big2 = (o: Partial<Tri> = {}): Tri => stepAB("b2", [5, 2], [9, -1], { runTex: "4", riseTex: "-3", ...o })

const MISSING: Beat[] = [
  ...inQuestion(Q8B, [
    qIntro("x7-intro", S => { keys(S); Q8({ pts: q8Pts() })(S) }),
    watch("x7-line", `$C$ has $y = ${Y(-1)}$, so it is somewhere on this line.`, S => { keys(S); Q8({ pts: q8Pts(), lines: [yLine()] })(S) }, 4.4),
    watch("x7-mean", "A gradient of $-2$ means $2$ down for every $1$ across.", S => { keys(S); Q8({ pts: q8Pts(), lines: [yLine(false)], tris: [st1({ at: 0.4 })] })(S) }, 4.8),
    tapGraph("x7-s1", "Tap where one step from $B$ lands.", S => { keys(S); Q8({ pts: q8Pts(), lines: [yLine(false)], tap: "grid", want: ["5,1"] })(S) }, {
      check: (_S, h) => (h.x === 5 && h.y === 1 ? true : h.x === 6 && h.y === 1 ? "That is $2$ across. One step is $1$ across and $2$ down." : h.x === 5 && h.y === 2 ? "That is only $1$ down. Each step goes $2$ down." : `From $B$, go $1$ across and $2$ down.`),
      then: S => { Q8({ pts: [...q8Pts(), dot("k1", 5, 1, { col: YELLOW })], lines: [yLine(false)], tris: [st1({ at: 0 })] })(S) },
      walk: [{ say: "From $B$, go $1$ across to the right." }, { say: "Then $2$ down." }],
    }),
    tapGraph("x7-s2", "And where does the next step land?", S => { keys(S); Q8({ pts: [...q8Pts(), dot("k1", 5, 1, { col: YELLOW })], lines: [yLine(false)], tris: [st1({ at: -9 })], tap: "grid", want: ["6,-1"] })(S) }, {
      check: (_S, h) => (h.x === 6 && h.y === -1 ? true : "From the last step, go $1$ across and $2$ down again."),
      then: S => { Q8({ pts: [...q8Pts(), dot("k1", 5, 1, { col: YELLOW }), dot("C", 6, -1, { tex: "C", side: "se", col: YELLOW })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: 0.3 })], tris: [st1({ at: -9 }), st2({ at: 0 })] })(S) },
      walk: [{ say: "From the yellow point, $1$ across and $2$ down." }],
    }),
    ask("x7-p", "$C$ is at $(p, -1)$. So what is $p$?", S => { keys(S); Q8({ pts: [...q8Pts(), dot("C", 6, -1, { tex: "C", side: "se", col: YELLOW, ring: YELLOW })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: -9 })], tris: [st1({ at: -9 }), st2({ at: -9 })] })(S) }, {
      answer: 6, calc: true,
      form: (_S, box) => row([atom("pl", "p"), op("pe", "="), box]),
      slips: [{ v: "2", say: "That is how far across from $B$. $B$ is at $x = 4$." }],
      walk: [{ say: "$p$ is $C$'s $x$.", show: S => { Q8({ pts: [...q8Pts(), dot("C", 6, -1, { tex: "C", side: "se", col: YELLOW, ring: YELLOW })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: -9 })], tris: [stepAB("w", [0, -1], [6, -1], { count: 0.35 })] })(S) } }, { say: "Read how far across $C$ is from the origin." }],
    }),
    watch("x7-mark", "Drawing this line through $B$, or marking $C$ at $(6, -1)$, earns the first mark.", S => {
      keys(S); Q8({ pts: [...q8Pts(), dot("C", 6, -1, { tex: named("C", 6, -1), side: "se" })], lines: [yLine(false), lineAB("bc", [4, 3], [6, -1], { at: -9, glow: true })] })(S)
    }, 5),
  ]),
  ...inQuestion(Q17B, [
    qIntro("x8-intro", S => { keys(S); Q17({ pts: q17Pts() })(S) }),
    watch("x8-mean", `$-\\frac{3}{4}$ means $${Y(3)}$ down for every $${X(4)}$ across.`, S => { keys(S); Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: 0.4 })] })(S) }, 5),
    ask("x8-down", "How far down is it from $B$ to the line $y = -1$?", S => { keys(S); Q17({ pts: q17Pts(), lines: [yLine17(), seg("dn", [1, 5], [1, -1], { col: PINK, dash: true, at: 0.3, w: 2 })] })(S) }, {
      answer: 6, calc: true,
      form: (_S, box) => row([atom("dl", W("down")), op("de", "="), box]),
      slips: [{ v: "4", say: "From $5$ down to $0$ is $5$, then $1$ more to $-1$." }, { v: "5", say: "That gets to $0$. It goes $1$ more, down to $-1$." }],
      walk: [{ say: "$B$ is at $y = 5$.", show: S => { Q17({ pts: q17Pts().map(p => (p.id === "B" ? { ...p, ring: YELLOW } : p)), lines: [yLine17()] })(S) } }, { say: "Count down from $5$ to $-1$.", show: S => { Q17({ pts: q17Pts(), lines: [yLine17()], tris: [stepAB("c", [1, 5], [1, -1], { count: 0.4 })] })(S) } }],
    }),
    ask("x8-steps", `Each step goes $${Y(3)}$ down. How many steps make $6$ down?`, S => { keys(S); Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: -9 })] })(S) }, {
      answer: 2, calc: true,
      form: (_S, box) => row([atom("sl", W("steps")), op("se", "="), box]),
      walk: [{ say: "How many $3$s make $6$?", show: S => { Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: -9, lit: "rise" }), big2({ at: 0.2, lit: "rise" })] })(S) } }, { say: "Divide $6$ by $3$." }],
    }),
    ask("x8-across", `Each step is $${X(4)}$ across. How far across is $C$ from $B$?`, S => { keys(S); Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: -9 }), big2({ at: 0.3 })] })(S) }, {
      answer: 8, calc: true,
      form: (_S, box) => row([atom("al", W("across")), op("ae", "="), box]),
      above: () => row([atom("sl", W("steps")), op("se", "="), atom("sv", "2")]),
      walk: [{ say: "Two steps of $4$ across.", show: S => { Q17({ pts: q17Pts(), lines: [yLine17()], tris: [big1({ at: -9, lit: "run" }), big2({ at: -9, lit: "run" })] })(S) } }, { say: "Multiply $2$ by $4$." }],
    }),
    ask("x8-p", "So what is $p$?", S => { keys(S); Q17({ pts: [...q17Pts(), dot("C", 9, -1, { tex: "C", side: "se", col: YELLOW })], lines: [yLine17()], tris: [big1({ at: -9 }), big2({ at: -9 })] })(S) }, {
      answer: 9, calc: true,
      form: (_S, box) => row([atom("pl", "p"), op("pe", "="), box]),
      above: () => row([atom("al", W("across")), op("ae", "="), atom("av", "8")]),
      slips: [{ v: "8", say: "That is how far across from $B$. $B$ is at $x = 1$, so add the $1$." }],
      walk: [{ say: "$B$ is at $x = 1$, and $C$ is $8$ further across.", show: S => { Q17({ pts: [...q17Pts().map(p => (p.id === "B" ? { ...p, ring: YELLOW } : p)), dot("C", 9, -1, { tex: "C", side: "se", col: YELLOW })], lines: [yLine17()], tris: [stepAB("w", [1, -1], [9, -1], { runTex: "8", at: 0 })] })(S) } }, { say: "Add $8$ to $1$." }],
    }),
    watch("x8-mark", "On paper, this equation earns the first mark, and $p = 9$ the second.", S => {
      keys(S); Q17({ pts: [...q17Pts(), dot("C", 9, -1, { tex: named("C", 9, -1), side: "se" })], lines: [yLine17(), lineAB("bc", [1, 5], [9, -1], { at: 0.2 })] })(S)
      S.eqFn = () => row([fr("ef", "-1 - 5", "p - 1", { tcol: PINK, bcol: BLUE }), op("ee", "="), atom("em", "-"), fr("eg", "3", "4")]); look(S, ["eq"])
    }, 5.4),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the gradient of a line is its rise divided by its run.",
    enter: S => {
      open(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          `A point $(${X("x")}, ${Y("y")})$ is $${X("x")}$ across and $${Y("y")}$ up from the origin. Negatives go left and down.`,
          `The gradient is $\\dfrac{${Y("\\text{rise}")}}{${X("\\text{run}")}}$, going from one point on the line to another.`,
          "A line going up has a positive gradient, a line going down a negative one, and a flat line has gradient $0$.",
          "A straight line has the same gradient all the way along.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...COORDS, ...COORD_Q, ...STEEP, ...GRAD, ...GRAD_Q, ...DOWN, ...FROM, ...FROM_Q, ...MISSING, ...END]

const PARTS: [string, string][] = [
  ["c-grid", "Coordinates"],
  ["s-two", "How steep is a line?"],
  ["g-name", "Gradient"],
  ["n-down", "Lines that go down"],
  ["f-coords", "Gradient from two points"],
  ["x7-intro", "A missing coordinate"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)

