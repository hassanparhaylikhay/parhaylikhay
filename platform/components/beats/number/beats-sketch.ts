/**
 * Sketching curves (2.11), on the number board with the graph piece as a
 * sketch: no grid, O at the origin, and only the values that matter.
 *
 * A plotted graph turns into a sketch (its grid fades, only the crossings
 * keep their numbers). The shapes come from the number in front: the
 * student drags a point and watches y = ax + 2 tilt, y = ax² flip from a U
 * to upside down, y = ax³ rise or fall on the right, y = a/x split into two
 * pieces. Then where a curve crosses the axes (x = 0 for the y-axis, each
 * bracket = 0 for the x-axis), the turning point from the completed square
 * ((x + 2)² is never below 0), asymptotes (1/x never reaches the axes;
 * 1/x + 2 sits on y = 2; 2^x − 3 sits on y = −3), and an equation found
 * back from a sketch.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s21_22 Q6(b) x² − 3x, 2 − x², x³ − 2 [3] B1 each; w25_22 Q17 (a) with −3
 * [2], (b) with 1 [2]; s25_13 Q23(b) −2.5, −2, 3 and −30 [4]; s25_12 Q22 (a)
 * (x + 2)² − 16 [2], (b) (−2, −16) [1], (c) −6, 2, −12 [4]; w25_21 Q22 (a)
 * ruled, negative gradient, positive intercept [1], (b)(i) 2(x − 1)² − 5
 * [3], (ii) −3 and (1, −5) [3]; w23_22 Q6(b) a = −7, b = 10 [3] (B2
 * x² − 7x + 10, M1 (x − 2)(x − 5)).
 *
 * Colours: the curve blue, crossings yellow then green, asymptotes pink and
 * dashed, the handle yellow, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, PINK, GREEN, resetBeat, c } from "./scene"
import { type Beat, look, lit, watch, room, ask, askAlg, pickBeat, dragGraph, inQuestion, qIntro, withSay, stack } from "./kit"
import { graph, curveLines, type GraphSpec, type GLine, type GPt, type GTick } from "./graph"
import { twoBracketMistakes } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const A = (id: string, tex: string) => atom(id, tex)
const X = (t: string | number) => c(BLUE, String(t))
const G = (t: string | number) => c(GREEN, String(t))
const tk = (v: number, tex?: string): GTick => ({ v, tex: tex ?? String(v) })
type Line = Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number }
type Pt = Omit<GPt, "t0"> & { at?: number }
const dot = (id: string, x: number, y: number, col = YELLOW, at = 0.2, o: { tex?: string; side?: GPt["side"]; pulse?: boolean } = {}): Pt => ({ id, x, y, col, at, ...o })
const dash = (id: string, a: Vec, b: Vec, col = PINK, at = 0.3): Line => ({ id, pts: [a, b], col, dash: true, at, dur: 0.9 })

/** A sketch: no grid, O at the origin, the given values written on the axes. */
const sk = (o: { x0: number; x1: number; y0: number; y1: number; xt?: GTick[]; yt?: GTick[]; lines?: Line[]; pts?: Pt[]; handle?: GraphSpec["handle"] }) => (S: Scene) => {
  graph(S, { x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, xs: 1, ys: 1, xTicks: o.xt ?? [], yTicks: o.yt ?? [], xName: "x", yName: "y", sketch: true, mid: true, lines: o.lines, pts: o.pts, handle: o.handle })
}
const curve = (id: string, f: (x: number) => number, x0: number, x1: number, y0: number, y1: number, at = 0.3, dur = 1.8): Line[] => curveLines(id, f, { x0, x1, y0, y1, col: BLUE, at, dur })

// ── 1. A sketch, not a plot ──────────────────────────────────────────────

const q4 = (x: number) => x * x - 4
const SKETCH: Beat[] = [
  watch("k-plot", "Here is $y = x^2 - 4$ plotted on a grid, with every value.", S => {
    keys(S); graph(S, { x0: -3, x1: 3, y0: -5, y1: 6, xs: 1, ys: 1, xm: 0.5, ym: 0.5, xName: "x", yName: "y", mid: true, lines: curve("q", q4, -3, 3, -5, 6) })
  }, 5),
  watch("k-to", "A *sketch* shows only the shape and the places that matter, like where it crosses the axes.", S => {
    keys(S); graph(S, { x0: -3, x1: 3, y0: -5, y1: 6, xs: 1, ys: 1, xm: 0.5, ym: 0.5, xTicks: [tk(-2), tk(2)], yTicks: [tk(-4)], xName: "x", yName: "y", mid: true, sketch: true, lines: curve("q", q4, -3, 3, -5, 6, -99), pts: [dot("a", -2, 0, YELLOW, 1.2), dot("b", 2, 0, YELLOW, 1.4), dot("c", 0, -4, YELLOW, 1.6)] })
  }, 6.4),
  watch("k-label", "On a sketch, label those values. The marks are for the right shape and these values.", S => {
    keys(S); graph(S, { x0: -3, x1: 3, y0: -5, y1: 6, xs: 1, ys: 1, xm: 0.5, ym: 0.5, xTicks: [tk(-2), tk(2)], yTicks: [tk(-4)], xName: "x", yName: "y", mid: true, sketch: true, lines: curve("q", q4, -3, 3, -5, 6, -99), pts: [dot("a", -2, 0, GREEN, 0), dot("b", 2, 0, GREEN, 0), dot("c", 0, -4, GREEN, 0)] })
  }, 5.4),
]

// ── 2. The shapes ────────────────────────────────────────────────────────

/** A shape the student bends: a handle at x = 1 sets the number in front. */
function bend(id: string, text: string, o: { f: (x: number, a: number) => number; a0: number; lo: number; hi: number; want: number; x0?: number; x1?: number; y0?: number; y1?: number; eq: (a: string) => string; minPlay?: number }) {
  const x0 = o.x0 ?? -3, x1 = o.x1 ?? 3, y0 = o.y0 ?? -6, y1 = o.y1 ?? 6
  const draw = (a: number, first: boolean) => (S: Scene) => {
    const hy = o.f(1, a)
    sk({ x0, x1, y0, y1, lines: curveLines("b", x => o.f(x, a), { x0, x1, y0, y1, col: BLUE, at: first ? 0.3 : -99, dur: 1.4 }), handle: { x: 1, y: hy, lo: o.f(1, o.lo), hi: o.f(1, o.hi), snap: 0.1 } })(S)
    const n = Number(a.toFixed(1))
    S.eqFn = () => row([A("ba", `y = ${o.eq(c(YELLOW, String(n)))}`)])
  }
  return dragGraph(id, text, S => { keys(S); draw(o.a0, true)(S); look(S, ["eq"]); S.vals.handleWant = o.f(1, o.want) }, {
    // the handle's height is the curve's value at x = 1: the number in front, for these rules
    live: (S, v) => { const m = o.f(1, 0), k = o.f(1, 1) - m; draw((v - m) / k, false)(S); S.vals.handleWant = o.f(1, o.want) },
    free: true, minPlay: o.minPlay ?? 6,
  })
}

// s21_22 Q6(b): five equations, three sketches
const FIVE = ["$y = 2 - x^2$", "$y = x^3 - 2$", "$y = x^2 + 2x - 8$", "$y = x^3 - 3x$", "$y = x^2 - 3x$"]
const s21 = (k: 0 | 1 | 2) => (S: Scene) => {
  if (k === 0) sk({ x0: -1.5, x1: 4.5, y0: -3.5, y1: 6, lines: curve("p", x => x * x - 3 * x, -1.5, 4.5, -3.5, 6) })(S)
  else if (k === 1) sk({ x0: -3, x1: 3, y0: -6, y1: 4, lines: curve("p", x => 2 - x * x, -3, 3, -6, 4) })(S)
  else sk({ x0: -2.6, x1: 2.6, y0: -8, y1: 8, lines: curve("p", x => x ** 3 - 2, -2.6, 2.6, -8, 8) })(S)
}

const SHAPES: Beat[] = [
  bend("s-line", "A rule with $x$ and no powers makes a straight line. Drag the point and watch it tilt.", { f: (x, a) => a * x + 2, a0: 2, lo: -3, hi: 3, want: -2, eq: a => `${a}x + 2`, y0: -6, y1: 8 }),
  watch("s-line2", "A minus in front of the $x$ makes it go down to the right. It crosses the $y$-axis at the number on its own.", S => {
    keys(S); sk({ x0: -3, x1: 3, y0: -6, y1: 8, yt: [tk(2)], lines: curveLines("b", x => 2 - 2 * x, { x0: -3, x1: 3, y0: -6, y1: 8, col: BLUE, at: -99 }), pts: [dot("c", 0, 2, YELLOW, 0.4)] })(S)
    show(() => row([A("ba", `y = ${c(YELLOW, "-2")}x + ${c(GREEN, "2")}`)]))(S)
  }, 6.4),
  bend("s-quad", "Now $x^2$. Drag the point to change the number in front of $x^2$.", { f: (x, a) => a * x * x, a0: 1, lo: -3, hi: 3, want: -1, eq: a => `${a}x^2` }),
  watch("s-quad2", "A positive $x^2$ makes a U shape. A negative $x^2$ turns it upside down.", S => {
    keys(S); sk({ x0: -3, x1: 3, y0: -6, y1: 6, lines: [...curveLines("u", x => x * x, { x0: -3, x1: 3, y0: -6, y1: 6, col: BLUE, at: 0.2 }), ...curveLines("n", x => -x * x, { x0: -3, x1: 3, y0: -6, y1: 6, col: PINK, at: 1.4 })] })(S)
    show(() => row([A("a", `${c(BLUE, "y = x^2")} \\qquad ${c(PINK, "y = -x^2")}`)]))(S)
  }, 6),
  bend("s-cube", "Now $x^3$. Drag the point and watch both ends.", { f: (x, a) => a * x ** 3, a0: 0.5, lo: -2, hi: 2, want: -0.5, eq: a => `${a}x^3` }),
  watch("s-cube2", "A positive $x^3$ comes up from the bottom left and goes up on the right. A negative one does the opposite.", S => {
    keys(S); sk({ x0: -3, x1: 3, y0: -6, y1: 6, lines: [...curveLines("u", x => 0.5 * x ** 3 - 1.5 * x, { x0: -3, x1: 3, y0: -6, y1: 6, col: BLUE, at: 0.2 }), ...curveLines("n", x => -0.5 * x ** 3 + 1.5 * x, { x0: -3, x1: 3, y0: -6, y1: 6, col: PINK, at: 1.6 })] })(S)
    show(() => row([A("a", `${c(BLUE, "y = x^3 - 3x")} \\qquad ${c(PINK, "y = -x^3 + 3x")}`)]))(S)
  }, 6.4),
  bend("s-rec", "Now $\\frac{a}{x}$, with $x$ on the bottom. Drag the point.", { f: (x, a) => a / x, a0: 2, lo: -4, hi: 4, want: -2, eq: a => `\\frac{${a}}{x}` }),
  watch("s-rec2", "It comes in two pieces, one each side of the $y$-axis. It never touches either axis.", S => {
    keys(S); sk({ x0: -3, x1: 3, y0: -6, y1: 6, lines: curveLines("r", x => 2 / x, { x0: -3, x1: 3, y0: -6, y1: 6, col: BLUE, at: 0.2, dur: 2 }) })(S)
  }, 5.6),
  watch("s-exp", "$y = 2^x$ goes through $1$ on the $y$-axis. It is nearly flat on the left, and shoots up on the right.", S => {
    keys(S); sk({ x0: -4, x1: 3, y0: -1, y1: 8, yt: [tk(1)], lines: curve("e", x => 2 ** x, -4, 3, -1, 8, 0.2, 2), pts: [dot("c", 0, 1, YELLOW, 1)] })(S)
    show(() => row([A("a", `2^{${X(0)}} = 1`)]))(S)
  }, 6.4),
  // s21_22 Q6(b)
  ...inQuestion("6 (b) Here are the equations of five curves.\n$y = 2 - x^2 \\quad y = x^3 - 2 \\quad y = x^2 + 2x - 8 \\quad y = x^3 - 3x \\quad y = x^2 - 3x$\nSketches of three of these curves are drawn below.\nWrite the correct equation underneath each sketch.", [
    qIntro("x1-intro", S => { keys(S); s21(0)(S) }),
    pickBeat("x1-a", "This is the first sketch. It goes through $O$. Which equation is it?", S => { keys(S); s21(0)(S) }, {
      options: FIVE, answer: 4,
      notes: { 0: "That one is upside down, with $-x^2$.", 1: "That is a cubic. This is a U shape.", 2: "That crosses the $y$-axis at $-8$, not at $O$.", 3: "That is a cubic. This is a U shape." },
    }),
    pickBeat("x1-b", "The second sketch is upside down. Which equation is it?", S => { keys(S); s21(1)(S) }, {
      options: FIVE, answer: 0,
      notes: { 1: "That is a cubic.", 2: "That has a positive $x^2$, a U shape.", 3: "That is a cubic.", 4: "That has a positive $x^2$, a U shape." },
    }),
    pickBeat("x1-c", "The third sketch crosses the $y$-axis below $O$. Which equation is it?", S => { keys(S); s21(2)(S) }, {
      options: FIVE, answer: 1,
      notes: { 0: "That is a quadratic, a U or upside down U.", 2: "That is a quadratic.", 3: "That one goes through $O$, as $0^3 - 3 \\times 0 = 0$.", 4: "That is a quadratic." },
    }),
    watch("x1-mark", "Each right equation earns a mark. Check the shape first, then where it crosses the $y$-axis.", S => { keys(S); s21(2)(S) }, 5),
  ], { short: "Write the correct equation underneath each sketch." }),
  // w25_22 Q17
  ...inQuestion("17 Sketch the graph of each function.\nShow the value where each graph intersects the $y$-axis.\n(a) $y = x^3 - 3$", [
    pickBeat("x2-shape", "Which way does $y = x^3 - 3$ go on the right?", S => { keys(S); sk({ x0: -2.6, x1: 2.6, y0: -8, y1: 6 })(S) }, {
      options: ["Up", "Down"], answer: 0,
      notes: { 1: "The $x^3$ is positive, so it goes up on the right." },
    }),
    ask("x2-y", "Where does it cross the $y$-axis?", S => { keys(S); sk({ x0: -2.6, x1: 2.6, y0: -8, y1: 6 })(S) }, {
      answer: -3, neg: true, typed: "−3",
      above: () => row([A("wa", `y = ${X(0)}^3 - 3`)]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "3", say: "$0^3 - 3$ is $-3$, below $O$." }],
      then: S => { sk({ x0: -2.6, x1: 2.6, y0: -8, y1: 6, yt: [tk(-3)], lines: curve("c", x => x ** 3 - 3, -2.6, 2.6, -8, 6, 0.4), pts: [dot("c", 0, -3, GREEN, 0.4)] })(S) },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "So work out $0^3 - 3$." }],
    }),
  ]),
  ...inQuestion("(b) $y = 3^x$", [
    ask("x3-y", "Where does $y = 3^x$ cross the $y$-axis?", S => { keys(S); sk({ x0: -3, x1: 2.4, y0: -1, y1: 9 })(S) }, {
      answer: 1,
      above: () => row([A("wa", `y = 3^{${X(0)}}`)]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "0", say: "Any number to the power $0$ is $1$." }, { v: "3", say: "$3^0$ is $1$, not $3$." }],
      then: S => { sk({ x0: -3, x1: 2.4, y0: -1, y1: 9, yt: [tk(1)], lines: curve("e", x => 3 ** x, -3, 2.4, -1, 9, 0.4), pts: [dot("c", 0, 1, GREEN, 0.4)] })(S) },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "Any number to the power $0$ is $1$." }],
    }),
    watch("x3-mark", "The right shape earns one mark, and the $1$ on the $y$-axis earns the other.", S => { keys(S); sk({ x0: -3, x1: 2.4, y0: -1, y1: 9, yt: [tk(1)], lines: curve("e", x => 3 ** x, -3, 2.4, -1, 9, -99), pts: [dot("c", 0, 1, GREEN, 0)] })(S) }, 5),
  ]),
]

// ── 3. Where it crosses the axes ─────────────────────────────────────────

const pq = (x: number) => (x - 1) * (x + 3)
const pqB = (o: { yt?: GTick[]; xt?: GTick[]; pts?: Pt[]; curve?: number | null } = {}) => sk({ x0: -5, x1: 3, y0: -5, y1: 6, yt: o.yt, xt: o.xt, pts: o.pts, lines: o.curve === null || o.curve === undefined ? [] : curve("q", pq, -5, 3, -5, 6, o.curve) })
// the sketch of (x − 3)(2x + 5)(x + 2), not to scale: crossings spread out so the hump shows
const cub = (x: number) => 0.6 * (x + 2.8) * (x + 1.2) * (x - 2.4)
const CYI = cub(0)
const cubB = (o: { xt?: GTick[]; yt?: GTick[]; pts?: Pt[]; curve?: number | null } = {}) => sk({ x0: -3.6, x1: 3.2, y0: -8, y1: 6, xt: o.xt, yt: o.yt, pts: o.pts, lines: o.curve === null || o.curve === undefined ? [] : curve("c", cub, -3.6, 3.2, -8, 6, o.curve, 2) })

const CROSS: Beat[] = [
  watch("a-y", "Every point on the $y$-axis has $x = 0$. So put $x = 0$ to find where a curve crosses it.", S => { keys(S); pqB({ curve: 0.3 })(S); show(() => row([A("a", `y = (${X("x")} - 1)(${X("x")} + 3)`)]))(S) }, 6),
  ask("a-yask", "Put $x = 0$ in $y = (x - 1)(x + 3)$. What is $y$?", S => { keys(S); pqB({ curve: -99 })(S) }, {
    answer: -3, neg: true, typed: "−3",
    above: () => row([A("wa", `y = (${X(0)} - 1)(${X(0)} + 3)`)]),
    form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
    slips: [{ v: "3", say: "$(0 - 1)$ is $-1$, so it is $-1 \\times 3$." }, { v: "2", say: "Multiply the brackets, $-1 \\times 3$." }],
    then: S => { pqB({ curve: -99, yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0)] })(S) },
    walk: [{ say: "$0 - 1 = -1$ and $0 + 3 = 3$.", show: lit("wa") }, { say: "Multiply them." }],
  }),
  watch("a-x", "On the $x$-axis, $y = 0$. So $(x - 1)(x + 3) = 0$, and one of the brackets must be $0$.", S => { keys(S); pqB({ curve: -99, yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0)] })(S); show(() => row([A("a", `(${X("x")} - 1)(${X("x")} + 3) = 0`)]))(S) }, 6.4),
  ask("a-x1", "What value of $x$ makes $x - 1 = 0$?", S => { keys(S); pqB({ curve: -99, yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0)] })(S) }, {
    answer: 1, neg: true,
    form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "−1", say: "$-1 - 1$ is $-2$. Which number take away $1$ makes $0$?" }],
    then: S => { pqB({ curve: -99, yt: [tk(-3)], xt: [tk(1)], pts: [dot("c", 0, -3, GREEN, 0), dot("r1", 1, 0, GREEN, 0)] })(S) },
    walk: [{ say: "Which number take away $1$ makes $0$?" }, { say: "Move the $1$ across." }],
  }),
  ask("a-x2", "And what makes $x + 3 = 0$?", S => { keys(S); pqB({ curve: -99, yt: [tk(-3)], xt: [tk(1)], pts: [dot("c", 0, -3, GREEN, 0), dot("r1", 1, 0, GREEN, 0)] })(S) }, {
    answer: -3, neg: true, typed: "−3",
    form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "3", say: "$3 + 3$ is $6$. You need a number that adds to $3$ to make $0$." }],
    then: S => { pqB({ curve: -99, yt: [tk(-3)], xt: [tk(-3), tk(1)], pts: [dot("c", 0, -3, GREEN, 0), dot("r1", 1, 0, GREEN, 0), dot("r2", -3, 0, GREEN, 0)] })(S) },
    walk: [{ say: "Which number plus $3$ makes $0$?" }, { say: "Move the $3$ across, so it becomes $-3$." }],
  }),
  watch("a-draw", "It is a U shape, so the curve comes down through $-3$, turns, and goes up through $1$.", S => {
    keys(S); sk({ x0: -5, x1: 3, y0: -5, y1: 6, yt: [tk(-3)], xt: [tk(-3), tk(1)], pts: [dot("c", 0, -3, GREEN, 0), dot("r1", 1, 0, GREEN, 0), dot("r2", -3, 0, GREEN, 0)], lines: curve("q2", pq, -5, 3, -5, 6, 0.4, 2) })(S)
  }, 6),
  // s25_13 Q23(b)
  ...inQuestion("23 (b) Sketch the graph of $y = (x - 3)(2x + 5)(x + 2)$.\nOn the sketch, label the values where the graph crosses the axes.", [
    qIntro("x4-intro", S => { keys(S); cubB()(S) }),
    ask("x4-y", "Where does it cross the $y$-axis?", S => { keys(S); cubB()(S) }, {
      answer: -30, neg: true, typed: "−30",
      above: () => row([A("wa", `y = (${X(0)} - 3)(2 \\times ${X(0)} + 5)(${X(0)} + 2)`)]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "30", say: "$-3 \\times 5 \\times 2$ is negative." }, { v: "4", say: "Multiply the brackets, $-3 \\times 5 \\times 2$." }],
      then: S => { cubB({ yt: [tk(CYI, "-30")], pts: [dot("c", 0, CYI, GREEN, 0)] })(S) },
      walk: [{ say: "Put $x = 0$ in each bracket.", show: lit("wa") }, { say: "That is $-3 \\times 5 \\times 2$." }],
    }),
    ask("x4-a", "Now the $x$-axis. What makes $x - 3 = 0$?", S => { keys(S); cubB({ yt: [tk(CYI, "-30")], pts: [dot("c", 0, CYI, GREEN, 0)] })(S) }, {
      answer: 3, neg: true,
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−3", say: "$-3 - 3$ is $-6$. Which number take away $3$ makes $0$?" }],
      walk: [{ say: "Which number take away $3$ makes $0$?" }, { say: "Move the $3$ across." }],
    }),
    ask("x4-b", "What makes $2x + 5 = 0$?", S => { keys(S); cubB({ yt: [tk(CYI, "-30")], xt: [tk(2.4, "3")], pts: [dot("c", 0, CYI, GREEN, 0), dot("r3", 2.4, 0, GREEN, 0)] })(S) }, {
      answer: -2.5, neg: true, dec: true, typed: "−2.5",
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−5", say: "$2x = -5$, so divide by $2$ as well." }, { v: "2.5", say: "$2x = -5$, a negative." }],
      walk: [{ say: "Move the $5$ across. $2x = -5$." }, { say: "Then divide by $2$." }],
    }),
    ask("x4-c", "And what makes $x + 2 = 0$?", S => { keys(S); cubB({ yt: [tk(CYI, "-30")], xt: [tk(-2.8, "-2.5"), tk(2.4, "3")], pts: [dot("c", 0, CYI, GREEN, 0), dot("r1", -2.8, 0, GREEN, 0), dot("r3", 2.4, 0, GREEN, 0)] })(S) }, {
      answer: -2, neg: true, typed: "−2",
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "2", say: "$2 + 2$ is $4$. Which number plus $2$ makes $0$?" }],
      walk: [{ say: "Which number plus $2$ makes $0$?" }, { say: "Move the $2$ across." }],
    }),
    pickBeat("x4-dir", "Multiplying the $x$ terms gives $2x^3$, a positive $x^3$. Which way does it go on the right?", S => { keys(S); cubB({ yt: [tk(CYI, "-30")], xt: [tk(-2.8, "-2.5"), tk(-1.2, "-2"), tk(2.4, "3")], pts: [dot("c", 0, CYI, GREEN, 0), dot("r1", -2.8, 0, GREEN, 0), dot("r2", -1.2, 0, GREEN, 0), dot("r3", 2.4, 0, GREEN, 0)] })(S) }, {
      options: ["Up", "Down"], answer: 0,
      notes: { 1: "A positive $x^3$ goes up on the right." },
    }),
    watch("x4-draw", "So it comes up from the bottom left, through $-2.5$, back down through $-2$ and $-30$, and up through $3$.", S => {
      keys(S); cubB({ curve: 0.4, yt: [tk(CYI, "-30")], xt: [tk(-2.8, "-2.5"), tk(-1.2, "-2"), tk(2.4, "3")], pts: [dot("c", 0, CYI, GREEN, 0), dot("r1", -2.8, 0, GREEN, 0), dot("r2", -1.2, 0, GREEN, 0), dot("r3", 2.4, 0, GREEN, 0)] })(S)
    }, 6.4),
    watch("x4-mark", "The cubic shape earns one mark, the three crossings two more, and $-30$ the last.", S => {
      keys(S); cubB({ curve: -99, yt: [tk(CYI, "-30")], xt: [tk(-2.8, "-2.5"), tk(-1.2, "-2"), tk(2.4, "3")], pts: [dot("c", 0, CYI, GREEN, 0), dot("r1", -2.8, 0, GREEN, 0), dot("r2", -1.2, 0, GREEN, 0), dot("r3", 2.4, 0, GREEN, 0)] })(S)
    }, 5.4),
  ]),
]

// ── 4. The turning point ─────────────────────────────────────────────────

const t16 = (x: number) => (x + 2) ** 2 - 16
const tpB = (o: { xt?: GTick[]; yt?: GTick[]; pts?: Pt[]; curve?: number | null; lines?: Line[] } = {}) => sk({ x0: -8, x1: 4, y0: -20, y1: 12, xt: o.xt, yt: o.yt, pts: o.pts, lines: [...(o.curve === null || o.curve === undefined ? [] : curve("t", t16, -8, 4, -20, 12, o.curve, 2)), ...(o.lines ?? [])] })
const TP = (col = GREEN, at = 0) => dot("tp", -2, -16, col, at, { tex: "(-2, -16)", side: "s" })
const w25 = (x: number) => 2 * (x - 1) ** 2 - 5
const wB = (o: { xt?: GTick[]; yt?: GTick[]; pts?: Pt[]; curve?: number | null } = {}) => sk({ x0: -1.6, x1: 3.6, y0: -7, y1: 9, xt: o.xt, yt: o.yt, pts: o.pts, lines: o.curve === null || o.curve === undefined ? [] : curve("w", w25, -1.6, 3.6, -7, 9, o.curve, 2) })

const TURN: Beat[] = [
  watch("p-what", "The lowest point of a U, where it turns, is its *turning point*.", S => { keys(S); tpB({ curve: 0.3, pts: [dot("tp", -2, -16, YELLOW, 1.8, { pulse: true })] })(S) }, 5.4),
  watch("p-form", "Written as $(x + 2)^2 - 16$, the turning point can be read straight off. Here is why.", S => {
    keys(S); tpB({ curve: -99 })(S); show(() => row([A("a", `y = (${X("x")} + 2)^2 - 16`)]))(S)
  }, 5.6),
  pickBeat("p-neg", "Can a number squared ever be negative?", S => { keys(S); tpB({ curve: -99 })(S); show(() => row([A("a", `y = ${c(YELLOW, `(${X("x")} + 2)^2`)} - 16`)]))(S) }, {
    options: ["Yes", "No"], answer: 1,
    notes: { 0: "$(-3)^2 = 9$ and $3^2 = 9$. A square is never negative." },
  }),
  ask("p-zero", "So the smallest $(x + 2)^2$ can be is $0$. Which $x$ makes it $0$?", S => { keys(S); tpB({ curve: -99 })(S) }, {
    answer: -2, neg: true, typed: "−2",
    form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "2", say: "$2 + 2$ is $4$. You need $x + 2 = 0$." }],
    walk: [{ say: "You need $x + 2 = 0$." }, { say: "Which number plus $2$ makes $0$?" }],
  }),
  watch("p-low", "Then $y = 0 - 16 = -16$. So the turning point is $(-2, -16)$.", S => {
    keys(S); tpB({ curve: -99, pts: [TP(YELLOW, 0.4)] })(S); show(() => row([A("a", `y = 0 - 16 = ${G(-16)}`)]))(S)
  }, 6),
  watch("p-rule", "For $(x + a)^2 + b$, the turning point is $(-a, b)$. Mind the sign of the $a$.", S => {
    keys(S); tpB({ curve: -99, pts: [TP()] })(S); show(() => row([A("a", `(x + ${c(YELLOW, "2")})^2 - ${c(PINK, "16")}`), op("e", "\\rightarrow"), A("b", `(${c(YELLOW, "-2")}, ${c(PINK, "-16")})`)]))(S)
  }, 6),
  // s25_12 Q22
  ...inQuestion("22 (a) Write $x^2 + 4x - 12$ in the form $(x + a)^2 + b$.", [
    ask("x5-half", "Halve the number in front of $x$. What is half of $4$?", S => { keys(S) }, {
      answer: 2,
      above: () => row([A("wa", `x^2 + ${c(YELLOW, "4")}x - 12`)]),
      form: (_S, box) => row([A("ql", "\\tfrac{1}{2} \\times 4"), op("qe", "="), box]),
      slips: [{ v: "4", say: "Halve it. Half of $4$." }, { v: "8", say: "Halve it, do not double it." }],
      walk: [{ say: "The number in front of $x$ is $4$.", show: lit("wa") }, { say: "Halve it." }],
    }),
    watch("x5-sq", "$(x + 2)^2 = x^2 + 4x + 4$. That has $+4$, so take the $4$ back away.", S => {
      keys(S); show(() => lines("w", row([A("a", "(x + 2)^2 = x^2 + 4x + 4")]), row([A("b", `x^2 + 4x - 12 = (x + 2)^2 \\mathbin{${c(YELLOW, "-")}} ${c(YELLOW, "4")} - 12`)])))(S)
    }, 6.4),
    ask("x5-b", "What is $-4 - 12$?", S => { keys(S) }, {
      answer: -16, neg: true, typed: "−16",
      above: () => row([A("wa", `(x + 2)^2 \\mathbin{${c(YELLOW, "-")}} ${c(YELLOW, "4")} - 12`)]),
      form: (_S, box) => row([A("ql", "-4 - 12"), op("qe", "="), box]),
      slips: [{ v: "−8", say: "Both are taken away, so it goes further down. $-4 - 12$." }, { v: "16", say: "$-4 - 12$ is negative." }],
      walk: [{ say: "Start at $-4$.", show: lit("wa") }, { say: "Go down $12$ more." }],
    }),
    watch("x5-mark", "That gives $(x + 2)^2 - 16$. Writing $(x + 2)^2$ earns the first mark.", S => { keys(S); show(() => row([A("a", `x^2 + 4x - 12 = ${G("(x + 2)^2 - 16")}`)]))(S) }, 5.6),
  ]),
  ...inQuestion("(b) Use your answer to part (a) to find the coordinates of the turning point of the graph of $y = x^2 + 4x - 12$.", [
    ask("x6-x", "$(x + 2)^2$ is smallest, $0$, when $x$ is what?", S => { keys(S); tpB({ curve: 0.3 })(S) }, {
      answer: -2, neg: true, typed: "−2",
      above: () => row([A("wa", "y = (x + 2)^2 - 16")]),
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "2", say: "Mind the sign. $x + 2 = 0$ when $x = -2$." }],
      walk: [{ say: "The bracket is $0$ when $x + 2 = 0$.", show: lit("wa") }, { say: "Which number plus $2$ makes $0$?" }],
    }),
    ask("x6-y", "And then $y$ is what?", S => { keys(S); tpB({ curve: -99, pts: [dot("tp", -2, -16, YELLOW, 0.2, { pulse: true })] })(S) }, {
      answer: -16, neg: true, typed: "−16",
      above: () => row([A("wa", "y = 0 - 16")]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "16", say: "$0 - 16$ is $-16$." }],
      then: S => { tpB({ curve: -99, pts: [TP()] })(S) },
      walk: [{ say: "The bracket is $0$.", show: lit("wa") }, { say: "So $y = 0 - 16$." }],
    }),
  ]),
  ...inQuestion("(c) Sketch the graph of $y = x^2 + 4x - 12$ indicating the values where the graph crosses the axes.", [
    ask("x7-y", "Where does it cross the $y$-axis?", S => { keys(S); tpB({ pts: [TP()] })(S) }, {
      answer: -12, neg: true, typed: "−12",
      above: () => row([A("wa", `y = ${X(0)}^2 + 4 \\times ${X(0)} - 12`)]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "−16", say: "That is the turning point. Put $x = 0$ in the rule." }, { v: "12", say: "$0 + 0 - 12$ is $-12$." }],
      then: S => { tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0)], yt: [tk(-12)] })(S) },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "Everything with an $x$ becomes $0$." }],
    }),
    watch("x7-roots", "On the $x$-axis, $(x + 2)^2 - 16 = 0$, so $(x + 2)^2 = 16$. Then $x + 2 = 4$ or $x + 2 = -4$.", S => {
      keys(S); tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0)], yt: [tk(-12)] })(S); show(() => lines("w", row([A("a", "(x + 2)^2 = 16")]), row([A("b", `x + 2 = ${c(YELLOW, "4")} \\;\\text{ or }\\; x + 2 = ${c(PINK, "-4")}`)])))(S)
    }, 7),
    ask("x7-r1", "$x + 2 = 4$ gives what?", S => { keys(S); tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0)], yt: [tk(-12)] })(S) }, {
      answer: 2, neg: true,
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "6", say: "Take $2$ away from both sides. $4 - 2$." }],
      then: S => { tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(2)] })(S) },
      walk: [{ say: "Move the $2$ across." }, { say: "So $x = 4 - 2$." }],
    }),
    ask("x7-r2", "And $x + 2 = -4$?", S => { keys(S); tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(2)] })(S) }, {
      answer: -6, neg: true, typed: "−6",
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−2", say: "$-4 - 2$ goes further down, to $-6$." }, { v: "6", say: "$-4 - 2$ is negative." }],
      then: S => { tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0), dot("r2", -6, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(-6), tk(2)] })(S) },
      walk: [{ say: "Move the $2$ across." }, { say: "So $x = -4 - 2$." }],
    }),
    watch("x7-draw", "Now join them with a U shape, through $-6$, down to $(-2, -16)$, up through $-12$ and $2$.", S => {
      keys(S); tpB({ curve: 0.4, pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0), dot("r2", -6, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(-6), tk(2)] })(S)
    }, 6.4),
    watch("x7-mark", "The U shape earns one mark, $-12$ one, and $-6$ and $2$ two more.", S => {
      keys(S); tpB({ curve: -99, pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0), dot("r2", -6, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(-6), tk(2)] })(S)
    }, 5.4),
  ]),
  // w25_21 Q22
  ...inQuestion("22 (a) Sketch the graph of $y = 2 - 3x$.", [
    ask("x8-y", "Where does $y = 2 - 3x$ cross the $y$-axis?", S => { keys(S); sk({ x0: -2, x1: 2.4, y0: -5, y1: 7 })(S) }, {
      answer: 2, neg: true,
      above: () => row([A("wa", `y = 2 - 3 \\times ${X(0)}`)]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "−3", say: "Put $x = 0$. $2 - 3 \\times 0$ is $2$." }],
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "So $y = 2 - 0$." }],
    }),
    pickBeat("x8-dir", "With $-3x$, does the line go up or down to the right?", S => { keys(S); sk({ x0: -2, x1: 2.4, y0: -5, y1: 7, yt: [tk(2)], pts: [dot("c", 0, 2, GREEN, 0)] })(S) }, {
      options: ["Up", "Down"], answer: 1,
      notes: { 0: "A minus in front of the $x$ makes it go down to the right." },
    }),
    watch("x8-mark", "A ruled line going down, crossing above $O$, earns the mark.", S => {
      keys(S); sk({ x0: -2, x1: 2.4, y0: -5, y1: 7, yt: [tk(2)], pts: [dot("c", 0, 2, GREEN, 0)], lines: [{ id: "l", pts: [[-1.6, 2 + 4.8], [2.33, 2 - 7]], col: BLUE, at: 0.3, dur: 1.4 }] })(S)
    }, 5.4),
  ]),
  ...inQuestion("(b) (i) Write $2x^2 - 4x - 3$ in the form $a(x - b)^2 + c$.", [
    watch("x9-take", "There is a $2$ in front of $x^2$. Take it out of the first two terms. $2x^2 - 4x = 2(x^2 - 2x)$.", S => {
      keys(S); show(() => row([A("a", `2x^2 - 4x - 3 = ${c(YELLOW, "2(x^2 - 2x)")} - 3`)]))(S)
    }, 6.4),
    ask("x9-in", "Complete the square inside. $x^2 - 2x = (x - 1)^2 - \\square$. What goes in the box?", S => { keys(S) }, {
      answer: 1, neg: true,
      above: () => row([A("wa", "(x - 1)^2 = x^2 - 2x + 1")]),
      form: (_S, box) => row([A("ql", "x^2 - 2x = (x - 1)^2 -"), box]),
      slips: [{ v: "2", say: "$(x - 1)^2$ has $+1$ at the end, so take $1$ away." }, { v: "4", say: "$(x - 1)^2$ has $+1$ at the end, not $+4$." }],
      walk: [{ say: "Multiply out $(x - 1)^2$.", show: lit("wa") }, { say: "It has $+1$ too many." }],
    }),
    watch("x9-back", "So $2\\big((x - 1)^2 - 1\\big) - 3$. The $2$ multiplies the $-1$ too, giving $2(x - 1)^2 - 2 - 3$.", S => {
      keys(S); show(() => lines("w", row([A("a", "2\\big((x - 1)^2 - 1\\big) - 3")]), row([A("b", `2(x - 1)^2 \\mathbin{${c(YELLOW, "-")}} ${c(YELLOW, "2")} - 3`)])))(S)
    }, 7),
    ask("x9-c", "What is $-2 - 3$?", S => { keys(S) }, {
      answer: -5, neg: true, typed: "−5",
      above: () => row([A("wa", `2(x - 1)^2 \\mathbin{${c(YELLOW, "-")}} ${c(YELLOW, "2")} - 3`)]),
      form: (_S, box) => row([A("ql", "-2 - 3"), op("qe", "="), box]),
      slips: [{ v: "−1", say: "Both are taken away. $-2 - 3$ goes further down." }, { v: "−4", say: "The $2$ multiplies the $-1$, making $-2$. Then $-2 - 3$." }],
      walk: [{ say: "Start at $-2$.", show: lit("wa") }, { say: "Go down $3$ more." }],
    }),
    watch("x9-mark", "So it is $2(x - 1)^2 - 5$. Getting $2(x - 1)^2$ with any number after it earns two of the three marks.", S => { keys(S); show(() => row([A("a", G("2(x - 1)^2 - 5"))]))(S) }, 6),
  ]),
  ...inQuestion("(ii) Sketch the graph of $y = 2x^2 - 4x - 3$.\nOn your sketch, label the $y$-intercept and the coordinates of the turning point.", [
    ask("x10-tx", "Using $2(x - 1)^2 - 5$, the turning point has $x =$ what?", S => { keys(S); wB()(S) }, {
      answer: 1, neg: true,
      above: () => row([A("wa", "y = 2(x - 1)^2 - 5")]),
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−1", say: "Mind the sign. $x - 1 = 0$ when $x = 1$." }, { v: "2", say: "The bracket is $0$ when $x - 1 = 0$." }],
      walk: [{ say: "The bracket is $0$ at the turning point.", show: lit("wa") }, { say: "$x - 1 = 0$." }],
    }),
    ask("x10-ty", "And $y = 2 \\times 0 - 5$, which is what?", S => { keys(S); wB()(S) }, {
      answer: -5, neg: true, typed: "−5",
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "−3", say: "The turning point uses the bracket form. $2 \\times 0 - 5$." }],
      then: S => { wB({ pts: [dot("tp", 1, -5, GREEN, 0, { tex: "(1, -5)", side: "s" })] })(S) },
      walk: [{ say: "The bracket is $0$." }, { say: "So $y = 0 - 5$." }],
    }),
    ask("x10-yi", "Where does it cross the $y$-axis?", S => { keys(S); wB({ pts: [dot("tp", 1, -5, GREEN, 0, { tex: "(1, -5)", side: "s" })] })(S) }, {
      answer: -3, neg: true, typed: "−3",
      above: () => row([A("wa", `y = 2 \\times ${X(0)}^2 - 4 \\times ${X(0)} - 3`)]),
      form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "−5", say: "That is the turning point. Put $x = 0$ in the rule." }],
      then: S => { wB({ pts: [dot("tp", 1, -5, GREEN, 0, { tex: "(1, -5)", side: "s" }), dot("c", 0, -3, GREEN, 0)], yt: [tk(-3)] })(S) },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "Everything with an $x$ becomes $0$." }],
    }),
    watch("x10-draw", "A positive $x^2$ makes a U. It comes down through $-3$, turns at $(1, -5)$, and goes back up.", S => {
      keys(S); wB({ curve: 0.4, pts: [dot("tp", 1, -5, GREEN, 0, { tex: "(1, -5)", side: "s" }), dot("c", 0, -3, GREEN, 0)], yt: [tk(-3)] })(S)
    }, 6.4),
    watch("x10-mark", "The U earns one mark, $-3$ one, and $(1, -5)$ the third.", S => {
      keys(S); wB({ curve: -99, pts: [dot("tp", 1, -5, GREEN, 0, { tex: "(1, -5)", side: "s" }), dot("c", 0, -3, GREEN, 0)], yt: [tk(-3)] })(S)
    }, 5),
  ]),
]

// ── 5. Asymptotes ────────────────────────────────────────────────────────

const recB = (b: number, o: { first?: boolean; handle?: boolean; label?: boolean } = {}) => (S: Scene) => {
  sk({
    x0: -4, x1: 4, y0: -6, y1: 7, yt: o.label ? [tk(b)] : [],
    lines: [
      ...curveLines("r", x => 1 / x + b, { x0: -4, x1: 4, y0: -6, y1: 7, col: BLUE, at: o.first ? 0.3 : -99, dur: 1.8 }),
      dash("asy", [-4, b], [4, b], PINK, o.first ? 0.6 : -99),
    ],
    handle: o.handle ? { x: 1, y: 1 + b, lo: -2, hi: 4, snap: 1 } : undefined,
  })(S)
}
const expB = (b: number, o: { first?: boolean; yt?: GTick[]; pts?: Pt[] } = {}) => (S: Scene) => {
  sk({ x0: -4, x1: 3, y0: -5, y1: 7, yt: o.yt, pts: o.pts, lines: [...curveLines("e", x => 2 ** x + b, { x0: -4, x1: 3, y0: -5, y1: 7, col: BLUE, at: o.first ? 0.3 : -99, dur: 1.8 }), dash("asy", [-4, b], [3, b], PINK, o.first ? 0.6 : -99)] })(S)
}

const ASYM: Beat[] = [
  watch("y-rec", "$y = \\frac{1}{x}$ never touches the $y$-axis, as you cannot divide by $0$. It never touches the $x$-axis either.", S => {
    keys(S); sk({ x0: -4, x1: 4, y0: -6, y1: 7, lines: curveLines("r", x => 1 / x, { x0: -4, x1: 4, y0: -6, y1: 7, col: BLUE, at: 0.3, dur: 1.8 }) })(S)
  }, 6.4),
  watch("y-name", "A line a curve gets closer and closer to, but never reaches, is an *asymptote*.", S => { keys(S); recB(0, { first: true })(S) }, 5.4),
  dragGraph("y-move", "Drag the point to move the curve up and down. Watch the asymptote move with it.", S => { keys(S); recB(0, { handle: true })(S); S.vals.handleWant = 4 }, {
    live: (S, v) => { const b = Math.round(v - 1); recB(b, { handle: true })(S); S.eqFn = () => row([A("a", `y = \\tfrac{1}{x} ${b < 0 ? "-" : "+"} ${c(PINK, String(Math.abs(b)))}`)]); look(S, ["eq"]); S.vals.handleWant = 4 },
    free: true, minPlay: 6,
  }),
  ask("y-ask", "So where is the asymptote of $y = \\frac{1}{x} + 2$?", S => { keys(S); recB(2)(S) }, {
    answer: 2, neg: true,
    form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
    slips: [{ v: "0", say: "The $+2$ moves the whole curve up $2$, asymptote too." }, { v: "1", say: "The $+2$ moves the whole curve up $2$." }],
    then: S => { recB(2, { label: true })(S) },
    walk: [{ say: "$\\frac{1}{x}$ alone has its asymptote at $y = 0$." }, { say: "The $+2$ moves everything up $2$." }],
  }),
  watch("y-exp", "$y = 2^x$ gets closer and closer to $0$ on the left. Its asymptote is $y = 0$, the $x$-axis.", S => { keys(S); expB(0, { first: true, yt: [tk(1)], pts: [dot("c", 0, 1, YELLOW, 1)] })(S) }, 6),
  ask("y-exp2", "$y = 2^x - 3$ is $2^x$ moved down $3$. Where is its asymptote?", S => { keys(S); expB(-3, { first: true })(S) }, {
    answer: -3, neg: true, typed: "−3",
    form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
    slips: [{ v: "3", say: "It is moved down, so it is below $O$." }, { v: "0", say: "The $-3$ moves the asymptote down $3$ as well." }],
    walk: [{ say: "$2^x$ has its asymptote at $y = 0$." }, { say: "The $-3$ moves everything down $3$." }],
  }),
  ask("y-exp3", "Where does $y = 2^x - 3$ cross the $y$-axis?", S => { keys(S); expB(-3, { yt: [tk(-3)] })(S) }, {
    answer: -2, neg: true, typed: "−2",
    above: () => row([A("wa", `y = 2^{${X(0)}} - 3`)]),
    form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
    slips: [{ v: "−3", say: "$2^0$ is $1$, so $y = 1 - 3$." }, { v: "−1", say: "$2^0$ is $1$, not $2$." }],
    then: S => { expB(-3, { yt: [tk(-3), tk(-2)], pts: [dot("c", 0, -2, GREEN, 0)] })(S) },
    walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "Any number to the power $0$ is $1$." }],
  }),
]

// ── 6. Back to the equation ──────────────────────────────────────────────

const w23 = (x: number) => (x - 2) * (x - 5)
const w23B = (o: { at?: number } = {}) => sk({ x0: -1, x1: 7, y0: -4, y1: 12, xt: [tk(2), tk(5)], lines: curve("w", w23, -1, 7, -4, 12, o.at ?? 0.3, 1.8), pts: [dot("a", 2, 0, GREEN, 0), dot("b", 5, 0, GREEN, 0)] })

const BACK: Beat[] = [
  // w23_22 Q6(b)
  ...inQuestion("6 (b) This is a sketch of the graph of $y = x^2 + ax + b$.\nFind the value of $a$ and the value of $b$.", [
    qIntro("x11-intro", S => { keys(S); w23B()(S) }),
    watch("x11-why", "It crosses at $2$, so a bracket must be $0$ when $x = 2$. That is $(x - 2)$.", S => { keys(S); w23B({ at: -99 })(S); show(() => row([A("a", `(${X(2)} - 2) = 0`)]))(S) }, 6),
    askAlg("x11-br", "It also crosses at $5$. Write $y$ as two brackets.", S => { keys(S); w23B({ at: -99 })(S) }, {
      target: "(x−2)(x−5)", vars: ["x"], form: "factorised",
      form2: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      slips: [{ v: "(x+2)(x+5)", say: "$(x + 2)$ is $0$ when $x = -2$. You need $0$ when $x = 2$." }],
      walk: [{ say: "At $2$, the bracket $(x - 2)$ is $0$." }, { say: "At $5$, the bracket $(x - 5)$ is $0$." }],
    }),
    askAlg("x11-ex", "Multiply out the brackets.", S => { keys(S); w23B({ at: -99 })(S) }, {
      target: "x²−7x+10", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "−2"], ["x", "−5"]),
      above: () => row([A("wa", "y = (x - 2)(x - 5)")]),
      form2: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
      walk: [{ say: "Multiply each part of the first bracket by each part of the second.", show: lit("wa") }, { say: "$-2 \\times -5 = +10$, and $-2x - 5x = -7x$." }],
    }),
    ask("x11-a", "Match it with $x^2 + ax + b$. What is $a$?", S => { keys(S) }, {
      answer: -7, neg: true, typed: "−7",
      above: () => row([A("wa", `x^2 \\mathbin{${c(YELLOW, "-")}} ${c(YELLOW, "7")}x + 10`)]),
      form: (_S, box) => row([A("ql", "a"), op("qe", "="), box]),
      slips: [{ v: "7", say: "It is $-7x$, so $a$ is $-7$." }, { v: "10", say: "$a$ is the number in front of $x$." }],
      walk: [{ say: "$a$ is the number in front of $x$.", show: lit("wa") }, { say: "Keep its sign." }],
    }),
    ask("x11-b", "And $b$?", S => { keys(S) }, {
      answer: 10, neg: true,
      above: () => row([A("wa", `x^2 - 7x \\mathbin{${c(YELLOW, "+")}} ${c(YELLOW, "10")}`)]),
      form: (_S, box) => row([A("ql", "b"), op("qe", "="), box]),
      slips: [{ v: "−7", say: "$b$ is the number on its own." }],
      walk: [{ say: "$b$ is the number on its own.", show: lit("wa") }, { say: "It is $+10$." }],
    }),
    watch("x11-mark", "Writing $(x - 2)(x - 5)$ earns one mark, and $x^2 - 7x + 10$ earns two.", S => { keys(S); w23B({ at: -99 })(S); show(() => row([A("a", `a = ${G(-7)}, \\; b = ${G(10)}`)]))(S) }, 5.4),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a sketch shows the shape and the values that matter.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The shape comes from the highest power and its sign.",
          "Put $x = 0$ for the $y$-axis. Put $y = 0$ for the $x$-axis, so each bracket $= 0$.",
          "$(x + a)^2 + b$ turns at $(-a, b)$.",
          "An asymptote is a line the curve gets closer to but never reaches.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SKETCH, ...SHAPES, ...CROSS, ...TURN, ...ASYM, ...BACK, ...END]

const PARTS: [string, string][] = [
  ["k-plot", "A sketch, not a plot"],
  ["s-line", "The shapes"],
  ["a-y", "Where it crosses the axes"],
  ["p-what", "The turning point"],
  ["y-rec", "Asymptotes"],
  ["x11-intro", "Back to the equation"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
