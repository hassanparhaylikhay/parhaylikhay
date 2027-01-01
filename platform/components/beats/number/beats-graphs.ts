/**
 * Graphs of functions (2.10), on the number board with the graph piece.
 *
 * A rule gives a y for every x. The student works out a table of values
 * (squares and cubes of negatives kept in brackets), plots each column as a
 * cross (the points fly down from the table), sees why the points are
 * joined by one smooth curve (the true point at x = 1.5 is off the ruler
 * line) and draws it by dragging along it. Then the graph is used: a
 * minimum point, "= 0" is where it crosses the x-axis, "= k" is where it
 * meets the line y = k, an equation turned into the curve's rule by adding
 * to both sides (the suitable straight line), and the gradient at a point
 * from a ruler turned until it only touches (the tangent).
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s25_22 Q19 (a) −8 [1], (b) curve [4] (B3FT 6 points), (c) ruled y = 7 M1,
 * −1.95 to −1.7, −0.8 to −0.5, 2.3 to 2.6 A2 (A1 two); w22_21 Q3 (a) 6.5
 * [1], (b) curve [3], (c) minimum of their curve [2], (d) readings at y = 0
 * [2] (B1 two); w23_22 Q6(a) (i) 0.1 [1], (ii) curve [3], (iii) reading at
 * y = 5 [1], (iv) tangent at (2, 1.6) B1, 1.7 to 2.5 B1; w20_22 Q3 (done
 * alone) (a) 2.04 [1], (b) curve [3], (c) tangent at (1, 2.25) B1, -2 to
 * -1.1 B1, (d)(i) ruled line through (0, 3) and (6, 0) [2], (ii) readings
 * [2], (iii) A = -12, B = 8 [3].
 *
 * Colours: x blue, y pink, the curve blue, crosses chalk (the one asked
 * yellow), lines y = k pink, crossings yellow, the tangent's triangle blue
 * run and pink rise, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, type Verdict, BLUE, YELLOW, PINK, GREEN, CHALK, resetBeat, c } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, pickBeat, tapGraph, dragGraph, inQuestion, qIntro, withSay, stack, askBoxes, multiBox } from "./kit"
import { graph, curveLines, type GraphSpec, type GLine, type GPt, type GRead, type GTri, type GHit } from "./graph"
import { asked, checkUp, lookBack, pictured } from "./open-kit"
import { solveKind } from "./opensolve"
import { joinUp } from "./sketchpad"

// ── helpers ──────────────────────────────────────────────────────────────

// the keypad's room is kept all through, beside the working on a wide screen, so the graph never jumps
const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const X = (t: string | number) => c(BLUE, String(t))
const Y = (t: string | number) => c(PINK, String(t))

type Line = Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number }
type Pt = Omit<GPt, "t0"> & { at?: number }
interface Extra {
  ys?: (string | null)[]; lit?: number[]; ok?: number[]
  pts?: Pt[]; lines?: Line[]; reads?: (Omit<GRead, "t0"> & { at?: number })[]; tris?: (Omit<GTri, "t0"> & { at?: number })[]
  trace?: string; ruler?: GraphSpec["ruler"]
  tap?: GraphSpec["tap"]; snap?: Vec; want?: string[]
}
/** A graph with its table of values (the x row fixed, the y row as given). */
const board = (base: GraphSpec, xs: number[] | null) => (x: Extra = {}) => (S: Scene) => {
  graph(S, {
    ...base,
    table: xs && x.ys ? { xs: xs.map(v => String(v)), ys: x.ys, lit: x.lit, ok: x.ok } : undefined,
    lines: x.lines, pts: x.pts, reads: x.reads, tris: x.tris, trace: x.trace, ruler: x.ruler,
    tap: x.tap, snap: x.snap, want: x.want,
  })
}
const cross = (id: string, x: number, y: number, o: { from?: number; at?: number; col?: string; pulse?: boolean } = {}): Pt => ({ id, x, y, col: o.col ?? CHALK, cross: true, from: o.from, at: o.at ?? 0, pulse: o.pulse })
const dot = (id: string, x: number, y: number, col = YELLOW, at = 0.2, pulse = false): Pt => ({ id, x, y, col, at, pulse })
const hline = (id: string, y: number, x0: number, x1: number, col = PINK, at = 0.3, dur = 1.1): Line => ({ id, pts: [[x0, y], [x1, y]], col, at, dur })
const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(Number(v.toFixed(2))))
const tapWalk = (a: string, b: string): Walk => [{ say: a }, { say: b }]

// ── 1. A rule makes a curve: y = x² ──────────────────────────────────────

const SQX = [-3, -2, -1, 0, 1, 2, 3]
const sqF = (x: number) => x * x
const SQ = board({ x0: -3, x1: 3, y0: 0, y1: 10, xs: 1, ys: 2, xm: 0.5, ym: 1, xName: "x", yName: "y", mid: true, snap: [1, 1] }, SQX)
const sqYs = (k: number[]): (string | null)[] => SQX.map((x, i) => (k.includes(i) ? String(sqF(x)) : null))
const ALL = [0, 1, 2, 3, 4, 5, 6]
const sqPts = (idx: number[], o: { fly?: number[]; at?: number; step?: number } = {}): Pt[] =>
  idx.map((i, k) => cross(`s${i}`, SQX[i], sqF(SQX[i]), { from: o.fly?.includes(i) ? i : undefined, at: o.fly?.includes(i) ? (o.at ?? 0.4) + k * (o.step ?? 0) : 0 }))
const sqCurve = (at = 0.3, dur = 2.2): Line[] => curveLines("q", sqF, { x0: -3, x1: 3, y0: 0, y1: 10, col: BLUE, at, dur })
// every quarter between the whole numbers
const HALF = Array.from({ length: 25 }, (_, i) => -3 + i * 0.25).filter(x => Math.abs(x - Math.round(x)) > 1e-9)
const sqBoard = (x: Extra = {}) => SQ({ ys: sqYs(ALL), pts: sqPts(ALL), lines: sqCurve(-99), ...x })

const RULE: Beat[] = [
  watch("r-rule", "Here is a rule, $y = x^2$. Put in any $x$, and it gives you a $y$.", S => {
    keys(S); SQ({ ys: sqYs([]) })(S); show(() => row([atom("a", Y("y")), op("e", "="), atom("b", `${X("x")}^2`)]))(S)
  }, 5),
  ask("r-3", "When $x = 3$, what is $y$?", S => { keys(S); SQ({ ys: sqYs([]), lit: [6] })(S) }, {
    answer: 9,
    form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), atom("qa", `${X(3)}^2`), op("qe2", "="), box]),
    slips: [{ v: "6", say: "$3^2$ means $3 \\times 3$, not $3 \\times 2$." }],
    then: S => { SQ({ ys: sqYs([6]) })(S) },
    walk: [{ say: "$x^2$ means $x \\times x$.", show: lit("qa") }, { say: "So $3^2$ is $3 \\times 3$." }],
  }),
  ask("r-2", "When $x = 2$, what is $y$?", S => { keys(S); SQ({ ys: sqYs([6]), lit: [5] })(S) }, {
    answer: 4,
    form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), atom("qa", `${X(2)}^2`), op("qe2", "="), box]),
    slips: [{ v: "2", say: "$2^2$ means $2 \\times 2$." }],
    then: S => { SQ({ ys: sqYs([5, 6]) })(S) },
    walk: [{ say: "$2^2$ means $2 \\times 2$.", show: lit("qa") }, { say: "Two lots of $2$." }],
  }),
  watch("r-10", "$1^2 = 1$, and $0^2 = 0$.", S => { keys(S); SQ({ ys: sqYs([3, 4, 5, 6]), ok: [3, 4] })(S) }, 4),
  ask("r-neg", "Now a negative. When $x = -2$, what is $y$?", S => { keys(S); SQ({ ys: sqYs([3, 4, 5, 6]), lit: [1] })(S) }, {
    answer: 4, neg: true,
    form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), atom("qa", `${X("(-2)")}^2`), op("qe2", "="), box]),
    slips: [{ v: "−4", say: "$(-2)^2$ is $-2 \\times -2$. A negative times a negative is positive." }],
    then: S => { SQ({ ys: sqYs([1, 3, 4, 5, 6]) })(S) },
    walk: [{ say: "$(-2)^2$ means $-2 \\times -2$.", show: lit("qa") }, { say: "A negative times a negative is positive." }],
  }),
  watch("r-full", "So $-1$ gives $1$, and $-3$ gives $9$. The table is full.", S => { keys(S); SQ({ ys: sqYs(ALL), ok: [0, 2] })(S) }, 4.6),
  watch("r-p1", "Each column is a point. For $x = 3$, go along $3$, then up $9$.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts([6], { fly: [6], at: 1 }) })(S) }, 5.4),
  tapGraph("r-p2", "Tap where the point for $x = 2$ goes.", S => { keys(S); SQ({ ys: sqYs(ALL), lit: [5], pts: sqPts([6]), tap: "grid", want: ["2,4"] })(S) }, {
    check: (_S, h) => (h.x === 2 && h.y === 4 ? true : h.x === 4 && h.y === 2 ? "That is along $4$ and up $2$. Go along by $x$ first." : h.x === 2 ? `That is up $${h.y}$. For $x = 2$, $y$ is $4$.` : `That is along $${h.x}$. Find $2$ on the bottom first.`),
    then: S => { SQ({ ys: sqYs(ALL), pts: [...sqPts([6]), cross("s5", 2, 4, { at: 0 })] })(S) },
    walk: tapWalk("Go along to $2$ on the $x$-axis.", "Then go up to $4$."),
  }),
  tapGraph("r-p3", "Now tap where the point for $x = -2$ goes.", S => { keys(S); SQ({ ys: sqYs(ALL), lit: [1], pts: sqPts([5, 6]), tap: "grid", want: ["-2,4"] })(S) }, {
    check: (_S, h) => (h.x === -2 && h.y === 4 ? true : h.x === 2 ? "That is $x = 2$. Negative $x$ is left of the $y$-axis." : h.x === -2 ? `For $x = -2$, $y$ is $4$, not $${h.y}$.` : `That is along $${h.x}$. Go left to $-2$.`),
    then: S => { SQ({ ys: sqYs(ALL), pts: [...sqPts([5, 6]), cross("s1", -2, 4, { at: 0 })] })(S) },
    walk: tapWalk("Negative $x$ is to the left.", "Go left to $-2$, then up to $4$."),
  }),
  watch("r-rest", "Here are the other four points.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts([1, 5, 6]), ...sqPts([0, 2, 3, 4], { fly: [0, 2, 3, 4], at: 0.4, step: 0.55 })] })(S) }, 5),
  pickBeat("r-join", "How should we join the points?", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL) })(S) }, {
    options: ["Straight lines, point to point", "One smooth curve"], answer: 1, guess: true,
  }),
  watch("r-mid", "The rule works for any $x$, not just whole numbers. $1.5^2 = 2.25$, so $(1.5, 2.25)$ is on the graph too.", S => {
    keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), dot("m15", 1.5, 2.25, YELLOW, 0.8, true)] })(S)
  }, 6.4),
  watch("r-more", "Put in more values of $x$, and their points fill the gaps.", S => {
    keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), ...HALF.map((x, k) => ({ ...dot(`m${k}`, x, sqF(x), YELLOW, 0.3 + k * 0.12), pulse: false }))] })(S)
  }, 6.4),
  watch("r-miss", "So the points are joined by one smooth curve, never by straight lines.", S => {
    keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), ...HALF.map((x, k) => dot(`m${k}`, x, sqF(x), YELLOW, 0))], lines: sqCurve(0.6, 2.4) })(S)
  }, 5.6),
  joinUp("r-trace", "Now you draw it, through all the crosses.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL) })(S) }, { f: sqF, win: [-3, 3, 0, 10], xs: SQX }),
  watch("r-name", "This U shape is the graph of $y = x^2$. Every graph of a rule like this is one smooth curve.", S => { keys(S); sqBoard()(S) }, 5.4),
]

// ── 2. Working out the table: y = x³ − 5x + 4 ────────────────────────────

const CUX = [-3, -2, -1, 0, 1, 2, 3]
const cuF = (x: number) => x ** 3 - 5 * x + 4
const CU = board({ x0: -3, x1: 3, y0: -20, y1: 20, xs: 1, ys: 10, xm: 0.5, ym: 2, xName: "x", yName: "y", mid: true, snap: [1, 1] }, CUX)
const cuYs = (got: boolean) => CUX.map((x, i) => (i === 0 && !got ? null : String(cuF(x))))
const cuPts = (idx: number[], fly: number[] = [], at = 0.4, step = 0.45): Pt[] => idx.map((i, k) => cross(`c${i}`, CUX[i], cuF(CUX[i]), { from: fly.includes(i) ? i : undefined, at: fly.includes(i) ? at + k * step : 0 }))
const cuCurve = (at = -99): Line[] => curveLines("cc", cuF, { x0: -3, x1: 3, y0: -20, y1: 20, col: BLUE, at, dur: 2.4 })
const cuRule = () => row([atom("ra", Y("y")), op("re", "="), atom("rb", `${X("x")}^3 - 5${X("x")} + 4`)])

const TABLE: Beat[] = [
  watch("t-new", "Here is a longer rule, $y = x^3 - 5x + 4$. We work it out one piece at a time.", S => { keys(S); CU({ ys: cuYs(false) })(S); show(cuRule)(S) }, 5.4),
  watch("t-2sub", "Let's check one the table already has. Take $x = 2$, and put $2$ in place of each $x$.", S => {
    keys(S); CU({ ys: cuYs(false), lit: [5] })(S)
    show(() => row([atom("ra", Y("y")), op("re", "="), atom("rb", `${X(2)}^3 - 5 \\times ${X(2)} + 4`)]))(S)
  }, 5),
  ask("t-2a", "What is $2^3$?", S => { keys(S); CU({ ys: cuYs(false), lit: [5] })(S) }, {
    answer: 8,
    above: () => row([atom("wa", Y("y")), op("we", "="), atom("wb", `${X(2)}^3 - 5 \\times ${X(2)} + 4`)]),
    form: (_S, box) => row([atom("ql", `${X(2)}^3`), op("qe", "="), box]),
    slips: [{ v: "6", say: "$2^3$ is $2 \\times 2 \\times 2$, not $2 \\times 3$." }, { v: "4", say: "$2^3$ has three $2$s, $2 \\times 2 \\times 2$." }],
    walk: [{ say: "$2^3$ means three $2$s multiplied.", show: lit("ql") }, { say: "$2 \\times 2 \\times 2$." }],
  }),
  ask("t-2c", "$5 \\times 2 = 10$, so $y = 8 - 10 + 4$. What is $y$?", S => { keys(S); CU({ ys: cuYs(false), lit: [5] })(S) }, {
    answer: 2, neg: true,
    form: (_S, box) => row([atom("ql", `${Y("y")} = 8 - 10 + 4`), op("qe", "="), box]),
    slips: [{ v: "−6", say: "It is $+4$ at the end, so add the $4$." }, { v: "22", say: "$8 - 10$ is $-2$. Then add $4$." }, { v: "−2", say: "That is $8 - 10$. Now add the $4$." }],
    walk: [{ say: "$8 - 10$ is $-2$.", show: lit("ql") }, { say: "Then add the $4$." }],
  }),
  watch("t-2ok", "That matches the $2$ the table already has.", S => { keys(S); CU({ ys: cuYs(false), ok: [5] })(S) }, 4),
  watch("t-n2sub", "Now check $x = -2$. Keep the $-2$ in brackets each time.", S => {
    keys(S); CU({ ys: cuYs(false), lit: [1] })(S)
    show(() => row([atom("ra", Y("y")), op("re", "="), atom("rb", `${X("(-2)")}^3 - 5 \\times ${X("(-2)")} + 4`)]))(S)
  }, 5),
  ask("t-n2a", "What is $(-2)^3$?", S => { keys(S); CU({ ys: cuYs(false), lit: [1] })(S) }, {
    answer: -8, neg: true, typed: "−8",
    above: () => row([atom("wa", Y("y")), op("we", "="), atom("wb", `${X("(-2)")}^3 - 5 \\times ${X("(-2)")} + 4`)]),
    form: (_S, box) => row([atom("ql", `${X("(-2)")}^3`), op("qe", "="), box]),
    slips: [{ v: "8", say: "$(-2)^3$ is $-2 \\times -2 \\times -2$. Three negatives multiply to a negative." }, { v: "−6", say: "$(-2)^3$ is $-2 \\times -2 \\times -2$, not $-2 \\times 3$." }],
    walk: [{ say: "$-2 \\times -2 = 4$ first.", show: lit("ql") }, { say: "Then $4 \\times -2$." }],
  }),
  ask("t-n2b", "What is $-5 \\times (-2)$?", S => { keys(S); CU({ ys: cuYs(false), lit: [1] })(S) }, {
    answer: 10, neg: true,
    above: () => row([atom("wa", Y("y")), op("we", "="), atom("wb", `-8 - 5 \\times ${X("(-2)")} + 4`)]),
    form: (_S, box) => row([atom("ql", `-5 \\times ${X("(-2)")}`), op("qe", "="), box]),
    slips: [{ v: "−10", say: "A negative times a negative is positive." }],
    walk: [{ say: "Both numbers are negative.", show: lit("ql") }, { say: "A negative times a negative is positive." }],
  }),
  ask("t-n2c", "So $y = -8 + 10 + 4$. What is $y$?", S => { keys(S); CU({ ys: cuYs(false), lit: [1] })(S) }, {
    answer: 6, neg: true,
    form: (_S, box) => row([atom("ql", `${Y("y")} = -8 + 10 + 4`), op("qe", "="), box]),
    slips: [{ v: "−2", say: "Add the $4$ as well." }, { v: "22", say: "Start at $-8$, then add $10$ and $4$." }],
    walk: [{ say: "$-8 + 10$ is $2$.", show: lit("ql") }, { say: "Then add the $4$." }],
  }),
  watch("t-n2ok", "That is the $6$ in the table. On a calculator, keep the brackets too.", S => { keys(S); CU({ ys: cuYs(false), ok: [1] })(S) }, 4.6),
  // s25_22 Q19(a)(b)
  ...inQuestion("19 (a) Complete the table of values for $y = x^3 - 5x + 4$.", [
    qIntro("x1-intro", S => { keys(S); CU({ ys: cuYs(false) })(S) }),
    ask("x1-a", "What is $y$ when $x = -3$?", S => { keys(S); CU({ ys: cuYs(false), lit: [0] })(S) }, {
      answer: -8, neg: true, calc: true, typed: "−8",
      above: () => row([atom("wa", Y("y")), op("we", "="), atom("wb", `${X("(-3)")}^3 - 5 \\times ${X("(-3)")} + 4`)]),
      form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]),
      slips: [
        { v: "46", say: "$(-3)^3$ is $-27$. Three negatives make a negative." },
        { v: "−38", say: "$-5 \\times (-3)$ is $+15$, a negative times a negative." },
        { v: "16", say: "$(-3)^3$ is $-27$, and $-5 \\times (-3)$ is $+15$." },
        { v: "−16", say: "It is $+4$ at the end, so add the $4$." },
      ],
      then: S => { CU({ ys: cuYs(true) })(S) },
      walk: [{ say: "Put $-3$ in place of each $x$, in brackets.", show: lit("wb") }, { say: "$(-3)^3 = -27$, and $-5 \\times (-3) = 15$." }, { say: "So work out $-27 + 15 + 4$." }],
    }),
  ]),
  ...inQuestion("(b) Draw the graph of $y = x^3 - 5x + 4$ for $-3 \\leqslant x \\leqslant 3$.", [
    tapGraph("x2-p", "Each column is a point. Tap the point for $x = -3$.", S => { keys(S); CU({ ys: cuYs(true), lit: [0], tap: "grid", want: ["-3,-8"] })(S) }, {
      check: (_S, h) => (h.x === -3 && h.y === -8 ? true : h.x === -3 ? `For $x = -3$, $y$ is $-8$, below the $x$-axis.` : `That is along $${h.x}$. Go left to $-3$ first.`),
      then: S => { CU({ ys: cuYs(true), pts: [cross("c0", -3, -8)] })(S) },
      walk: tapWalk("Go left to $-3$.", "Then down to $-8$, a little under the $-10$ line."),
    }),
    watch("x2-rest", "Here are the other six points.", S => { keys(S); CU({ ys: cuYs(true), pts: [cross("c0", -3, -8), ...cuPts([1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6])] })(S) }, 5.4),
    joinUp("x2-draw", "Join them with one smooth curve.", S => { keys(S); CU({ ys: cuYs(true), pts: cuPts(CUX.map((_, i) => i)) })(S) }, { f: cuF, win: [-3, 3, -20, 20], xs: CUX }),
    watch("x2-mark", "A smooth curve through all seven points earns the $4$ marks. Six points plotted right still earn $3$.", S => { keys(S); CU({ ys: cuYs(true), pts: cuPts(CUX.map((_, i) => i)), lines: cuCurve() })(S) }, 6),
  ]),
]

// ── 3. Reading the graph: y = x³/2 − 3x + 2 ──────────────────────────────

const HX = [-3, -2, -1, 0, 1, 2, 3]
const hF = (x: number) => x ** 3 / 2 - 3 * x + 2
const HB = board({ x0: -3, x1: 3, y0: -4, y1: 8, xs: 1, ys: 1, xm: 0.2, ym: 0.2, xName: "x", yName: "y", mid: true, snap: [0.1, 0.1] }, HX)
const hYs = (got: boolean) => HX.map((x, i) => (i === 6 && !got ? null : fmt(hF(x))))
const hPts = (fly: boolean): Pt[] => HX.map((x, i) => cross(`h${i}`, x, hF(x), { from: fly ? i : undefined, at: fly ? 0.4 + i * 0.4 : 0 }))
const hCurve = (at = -99): Line[] => curveLines("hc", hF, { x0: -3, x1: 3, y0: -4, y1: 8, col: BLUE, at, dur: 2.4 })
const MINX = Math.SQRT2, MINY = hF(Math.SQRT2)
const R1 = -1 - Math.sqrt(3), R2 = -1 + Math.sqrt(3)
const hFull = (x: Extra = {}) => HB({ ys: hYs(true), pts: hPts(false), ...x, lines: [...hCurve(), ...(x.lines ?? [])] })
const rootKey = (h: GHit) => ((h.x ?? 0) < -1.5 ? "L" : (h.x ?? 0) < 1.4 ? "M" : "R")
const ROOTS: Record<string, number> = { L: R1, M: R2, R: 2 }

const READ: Beat[] = [
  // w22_21 Q3
  ...inQuestion("3 (a) Complete the table for $y = \\dfrac{x^3}{2} - 3x + 2$.", [
    qIntro("x3-intro", S => { keys(S); HB({ ys: hYs(false) })(S) }),
    ask("x3-a", "What is $y$ when $x = 3$?", S => { keys(S); HB({ ys: hYs(false), lit: [6] })(S) }, {
      answer: 6.5, dec: true, calc: true, neg: true,
      above: () => row([atom("wa", Y("y")), op("we", "="), atom("wb", `${X(3)}^3 \\div 2 - 3 \\times ${X(3)} + 2`)]),
      form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]),
      slips: [
        { v: "20", say: "Divide $3^3$ by $2$ first. $27 \\div 2 = 13.5$." },
        { v: "−2.5", say: "$3^3$ is $3 \\times 3 \\times 3 = 27$, not $9$." },
        { v: "24.5", say: "It is $-3x$, so take away $9$." },
        { v: "2.5", say: "It is $+2$ at the end, so add the $2$." },
      ],
      then: S => { HB({ ys: hYs(true) })(S) },
      walk: [{ say: "Put $3$ in place of each $x$.", show: lit("wb") }, { say: "$3^3 = 27$, and half of $27$ is $13.5$." }, { say: "So work out $13.5 - 9 + 2$." }],
    }),
  ]),
  ...inQuestion("(b) On the grid, draw the graph of $y = \\dfrac{x^3}{2} - 3x + 2$ for $-3 \\leqslant x \\leqslant 3$.", [
    watch("x3-pts", "Each column of the table becomes a cross.", S => { keys(S); HB({ ys: hYs(true), pts: hPts(true) })(S) }, 5.4),
    joinUp("x3-draw", "Join them with one smooth curve.", S => { keys(S); HB({ ys: hYs(true), pts: hPts(false) })(S) }, { f: hF, win: [-3, 3, -4, 8], xs: HX }),
  ]),
  ...inQuestion("(c) Write down the coordinates of the minimum point of your graph for $x > 0$.", [
    watch("x3-what", "A *minimum point* is the bottom of a dip, where the curve stops going down and turns up.", S => { keys(S); hFull()(S) }, 6),
    tapGraph("x3-tap", "Tap the minimum point for $x > 0$.", S => { keys(S); hFull({ tap: "grid", want: [`${MINX.toFixed(1)},${MINY.toFixed(1)}`] })(S) }, {
      check: (_S, h) => ((h.x ?? 0) <= 0 ? "That side is $x$ less than $0$. Look right of the $y$-axis." : Math.abs((h.x ?? 0) - MINX) < 0.35 && Math.abs((h.y ?? 0) - MINY) < 0.6 ? true : "Find the lowest point of the dip on the right."),
      then: S => { hFull({ pts: [...hPts(false), dot("mn", MINX, MINY, YELLOW, 0, true)] })(S) },
      walk: tapWalk("Follow the curve to the right of the $y$-axis.", "It goes down, turns, and comes up. Tap where it turns."),
    }),
    ask("x3-mx", "Read its $x$-coordinate, to $1$ decimal place.", S => { keys(S); hFull({ pts: [...hPts(false), dot("mn", MINX, MINY, YELLOW, 0)], reads: [{ id: "r", x: MINX, y: MINY, col: YELLOW, from: "y", at: 0 }] })(S) }, {
      answer: 1.4, dec: true, tol: 0.1,
      form: (_S, box) => row([atom("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−0.8", say: "That is how far down it is. The $x$-coordinate is how far along." }],
      walk: [{ say: "Follow the dashed line down to the $x$-axis.", show: S => { hFull({ pts: [...hPts(false), dot("mn", MINX, MINY, YELLOW, 0)], reads: [{ id: "r", x: MINX, y: MINY, col: YELLOW, from: "y", at: 0 }] })(S) } }, { say: "It is a little less than halfway from $1$ to $2$." }],
    }),
    ask("x3-my", "Read its $y$-coordinate, to $1$ decimal place.", S => { keys(S); hFull({ pts: [...hPts(false), dot("mn", MINX, MINY, YELLOW, 0)], reads: [{ id: "r", x: MINX, y: MINY, col: YELLOW, from: "x", at: 0 }] })(S) }, {
      answer: -0.8, dec: true, neg: true, tol: 0.1, typed: "−0.8",
      form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]),
      slips: [{ v: "0.8", say: "It is below the $x$-axis, so it is negative." }],
      walk: [{ say: "Follow the dashed line across to the $y$-axis.", show: S => { hFull({ pts: [...hPts(false), dot("mn", MINX, MINY, YELLOW, 0)], reads: [{ id: "r", x: MINX, y: MINY, col: YELLOW, from: "x", at: 0 }] })(S) } }, { say: "It is below $0$, a little less than $-1$." }],
    }),
    watch("x3-cmark", "So the minimum point is $(1.4, -0.8)$. Readings close to these, from your own curve, earn the $2$ marks.", S => {
      keys(S); hFull({ pts: [...hPts(false), dot("mn", MINX, MINY, GREEN, 0)] })(S); show(() => row([atom("a", `(${X("1.4")}, ${Y("-0.8")})`)]))(S)
    }, 6),
  ]),
  ...inQuestion("(d) Use your graph to solve the equation $\\dfrac{x^3}{2} - 3x + 2 = 0$.", [
    watch("x3-zero", "The curve is $y = \\frac{x^3}{2} - 3x + 2$. So this asks where $y = 0$.", S => { keys(S); hFull()(S) }, 5.4),
    watch("x3-axis", "$y$ is $0$ all along the $x$-axis. So look where the curve crosses it.", S => { keys(S); hFull({ lines: [hline("ax", 0, -3, 3, YELLOW, 0.3, 1.2)] })(S) }, 5.4),
    tapGraph("x3-cross", "Tap each place where the curve crosses the $x$-axis.", S => { keys(S); hFull({ lines: [hline("ax", 0, -3, 3, YELLOW, 0, 0.01)], tap: "grid", want: [`${R1.toFixed(1)},0`, `${R2.toFixed(1)},0`, "2,0"] })(S) }, {
      need: 3, key: rootKey,
      check: (_S, h) => (Math.abs(h.y ?? 0) > 0.5 ? "Tap on the $x$-axis, where the curve crosses it." : Math.abs((h.x ?? 0) - ROOTS[rootKey(h)]) < 0.3 ? true : "The curve does not cross there. Follow it to the axis."),
      each: (S, found) => { hFull({ lines: [hline("ax", 0, -3, 3, YELLOW, 0, 0.01)], pts: [...hPts(false), ...found.map(k => dot(`r${k}`, ROOTS[k], 0, YELLOW, 0))], tap: "grid", want: [`${R1.toFixed(1)},0`, `${R2.toFixed(1)},0`, "2,0"] })(S) },
      walk: tapWalk("Follow the curve from the left.", "It crosses the $x$-axis three times."),
    }),
    ...(["L", "M", "R"] as const).map((k, i) => ask(`x3-r${k}`, i === 0 ? "Read the crossing on the left, to $1$ decimal place." : i === 1 ? "Read the crossing in the middle, to $1$ decimal place." : "Read the crossing on the right, to $1$ decimal place.", S => {
      keys(S); hFull({ lines: [hline("ax", 0, -3, 3, YELLOW, 0, 0.01)], pts: [...hPts(false), ...["L", "M", "R"].map(q => dot(`r${q}`, ROOTS[q], 0, q === k ? YELLOW : GREEN, 0, q === k))] })(S)
    }, {
      answer: Number(ROOTS[k].toFixed(1)), dec: true, neg: k === "L", tol: 0.1, typed: k === "L" ? "−2.7" : String(Number(ROOTS[k].toFixed(1))),
      form: (_S, box) => row([atom("ql", X("x")), op("qe", "="), box]),
      slips: k === "L" ? [{ v: "2.7", say: "It is left of $0$, so it is negative." }] : [],
      walk: [{ say: "Look where the yellow point is on the $x$-axis.", show: S => { hFull({ lines: [hline("ax", 0, -3, 3, YELLOW, 0, 0.01)], pts: [...hPts(false), dot(`r${k}`, ROOTS[k], 0, YELLOW, 0, true)] })(S) } }, { say: "Count the small squares from the whole number before it." }],
    })),
    watch("x3-dmark", "So $x = -2.7$, $x = 0.7$ or $x = 2$. Two right readings earn one mark, and all three earn both.", S => {
      keys(S); hFull({ pts: [...hPts(false), ...["L", "M", "R"].map(q => dot(`r${q}`, ROOTS[q], 0, GREEN, 0))] })(S)
    }, 6.4),
  ]),
]

// ── 4. Solving with a line ───────────────────────────────────────────────

const R6 = Math.sqrt(6)
const sqLine = (k: number, at = 0.3, dur = 1.2) => [...sqCurve(-99), hline("k", k, -3, 3, PINK, at, dur)]
const c7: Record<string, number> = {}
{
  // the three roots of x³ − 5x − 3 = 0, by bisection
  const f = (x: number) => x ** 3 - 5 * x - 3
  const root = (a: number, b: number) => { for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (Math.sign(f(m)) === Math.sign(f(a))) a = m; else b = m } return (a + b) / 2 }
  c7.L = root(-2.5, -1.5); c7.M = root(-1, 0); c7.R = root(2, 3)
}
const cuKey = (h: GHit) => ((h.x ?? 0) < -1.2 ? "L" : (h.x ?? 0) < 1 ? "M" : "R")
const cuFull = (x: Extra = {}) => CU({ ys: cuYs(true), pts: cuPts(CUX.map((_, i) => i)), ...x, lines: [...cuCurve(), ...(x.lines ?? [])] })

const LINE: Beat[] = [
  watch("l-ask", "Graphs solve equations too. Use the curve to solve $x^2 = 4$.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL), lines: sqCurve(-99) })(S) }, 4.6),
  watch("l-y", "The curve is $y = x^2$. So $x^2 = 4$ means $y = 4$.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL), lines: sqCurve(-99) })(S); show(() => row([atom("a", `${X("x")}^2 = 4`), op("e", "\\Rightarrow"), atom("b", `${Y("y")} = 4`)]))(S) }, 5.4),
  watch("l-line", "Draw the line $y = 4$ across the graph.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL), lines: sqLine(4) })(S) }, 4),
  tapGraph("l-tap", "Tap both places where the line meets the curve.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL), lines: sqLine(4, 0, 0.01), tap: "grid", want: ["-2,4", "2,4"] })(S) }, {
    need: 2, key: h => ((h.x ?? 0) < 0 ? "L" : "R"),
    check: (_S, h) => (Math.abs((h.y ?? 0) - 4) > 0.6 ? "Tap on the pink line, where it meets the curve." : Math.abs(Math.abs(h.x ?? 0) - 2) < 0.4 ? true : "The curve is not there. Follow the pink line to the curve."),
    each: (S, found) => { SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), ...found.map(k => dot(`k${k}`, k === "L" ? -2 : 2, 4, YELLOW, 0))], lines: sqLine(4, 0, 0.01), tap: "grid", want: ["-2,4", "2,4"] })(S) },
    walk: tapWalk("Follow the pink line.", "It meets the curve once on each side."),
  }),
  watch("l-two", "So $x = 2$ or $x = -2$. Both are right, as $(-2)^2 = 4$ too.", S => {
    keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), dot("kL", -2, 4, GREEN, 0), dot("kR", 2, 4, GREEN, 0)], lines: sqLine(4, 0, 0.01), reads: [{ id: "a", x: -2, y: 4, col: YELLOW, from: "y", xTex: X(-2) }, { id: "b", x: 2, y: 4, col: YELLOW, from: "y", xTex: X(2), at: 0.8 }] })(S)
  }, 6),
  watch("l-6", "Now solve $x^2 = 6$. Draw the line $y = 6$.", S => { keys(S); SQ({ ys: sqYs(ALL), pts: sqPts(ALL), lines: sqLine(6) })(S) }, 4.6),
  ask("l-6r", "Read where the line meets the curve on the right. What is $x$?", S => { keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), dot("kR", R6, 6, YELLOW, 0.3, true)], lines: sqLine(6, 0, 0.01), reads: [{ id: "b", x: R6, y: 6, col: YELLOW, from: "y", at: 0.3 }] })(S) }, {
    answer: 2.4, dec: true, tol: 0.15,
    form: (_S, box) => row([atom("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "6", say: "$6$ is the height of the line. Read along the $x$-axis." }, { v: "3", say: "Check the small squares. It is not as far as $3$." }],
    walk: [{ say: "Follow the dashed line down to the $x$-axis." }, { say: "It is just under halfway from $2$ to $3$." }],
  }),
  ask("l-6l", "Read where the line meets the curve on the left. What is $x$?", S => { keys(S); SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), dot("kR", R6, 6, GREEN, 0), dot("kL", -R6, 6, YELLOW, 0.3, true)], lines: sqLine(6, 0, 0.01), reads: [{ id: "a", x: -R6, y: 6, col: YELLOW, from: "y", at: 0.3 }] })(S) }, {
    answer: -2.4, dec: true, neg: true, tol: 0.15, typed: "−2.4",
    form: (_S, box) => row([atom("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "2.4", say: "It is left of the $y$-axis, so it is negative." }],
    walk: [{ say: "The curve is the same on both sides.", show: S => { SQ({ ys: sqYs(ALL), pts: [...sqPts(ALL), dot("kR", R6, 6, GREEN, 0), dot("kL", -R6, 6, YELLOW, 0, true)], lines: sqLine(6, 0, 0.01) })(S) } }, { say: "So it is the same distance, the other side of $0$." }],
  }),
  // s25_22 Q19(c)
  ...inQuestion("(c) By drawing a suitable straight line on the grid, find the solutions of the equation $x^3 - 5x - 3 = 0$.", [
    qIntro("x4-intro", S => { keys(S); cuFull()(S) }, { say: "Here is part (c) of the same question." }),
    watch("x4-why", "Our curve is $y = x^3 - 5x + 4$. This equation has $-3$, not $+4$.", S => {
      keys(S); cuFull()(S)
      show(() => stack("w", row([atom("a", `${Y("y")} = x^3 - 5x \\mathbin{${c(YELLOW, "+")}} ${c(YELLOW, "4")}`)]), row([atom("b", `x^3 - 5x \\mathbin{${c(PINK, "-")}} ${c(PINK, "3")} = 0`)])))(S)
    }, 6),
    ask("x4-add", "What do we add to $-3$ to make $+4$?", S => { keys(S); cuFull()(S) }, {
      answer: 7, neg: true,
      above: () => row([atom("wb", `x^3 - 5x \\mathbin{${c(PINK, "-")}} ${c(PINK, "3")} = 0`)]),
      form: (_S, box) => row([atom("ql", "-3 +"), box, op("qe", "="), atom("qr", "4")]),
      slips: [{ v: "1", say: "$-3 + 1$ is $-2$. Keep going up to $4$." }, { v: "4", say: "$-3 + 4$ is $1$. You need to reach $4$." }, { v: "−7", say: "Adding $-7$ goes further down. Go up from $-3$ to $4$." }],
      walk: [{ say: "From $-3$ up to $0$ is $3$.", show: lit("wb") }, { say: "Then from $0$ up to $4$." }],
    }),
    watch("x4-both", "Add $7$ to both sides. Now the left side is the curve's rule.", S => {
      keys(S); cuFull()(S)
      show(() => stack("w", row([atom("b", "x^3 - 5x - 3 = 0")]), row([atom("c", `x^3 - 5x \\mathbin{${c(YELLOW, "+")}} ${c(YELLOW, "4")} = ${c(PINK, "7")}`)])))(S)
    }, 5.4),
    watch("x4-line", "So the curve meets the line $y = 7$. Draw it with a ruler.", S => { keys(S); cuFull({ lines: [hline("k", 7, -3, 3, PINK, 0.4, 1.2)] })(S) }, 4.6),
    tapGraph("x4-tap", "Tap each place where the line meets the curve.", S => { keys(S); cuFull({ lines: [hline("k", 7, -3, 3, PINK, 0, 0.01)], tap: "grid", snap: [0.1, 0.5], want: [`${c7.L.toFixed(1)},7`, `${c7.M.toFixed(1)},7`, `${c7.R.toFixed(1)},7`] })(S) }, {
      need: 3, key: cuKey,
      check: (_S, h) => (Math.abs((h.y ?? 0) - 7) > 2 ? "Tap on the pink line, where it meets the curve." : Math.abs((h.x ?? 0) - c7[cuKey(h)]) < 0.3 ? true : "The curve is not there. Follow the pink line to the curve."),
      each: (S, found) => { cuFull({ lines: [hline("k", 7, -3, 3, PINK, 0, 0.01)], pts: [...cuPts(CUX.map((_, i) => i)), ...found.map(k => dot(`k${k}`, c7[k], 7, YELLOW, 0))], tap: "grid", snap: [0.1, 0.5], want: [`${c7.L.toFixed(1)},7`, `${c7.M.toFixed(1)},7`, `${c7.R.toFixed(1)},7`] })(S) },
      walk: tapWalk("Follow the pink line from the left.", "It meets the curve three times."),
    }),
    ...(["L", "M", "R"] as const).map((k, i) => ask(`x4-r${k}`, i === 0 ? "Read the $x$-value of the left one, to $1$ decimal place." : i === 1 ? "Read the $x$-value of the middle one, to $1$ decimal place." : "Read the $x$-value of the right one, to $1$ decimal place.", S => {
      keys(S); cuFull({ lines: [hline("k", 7, -3, 3, PINK, 0, 0.01)], pts: [...cuPts(CUX.map((_, j) => j)), ...["L", "M", "R"].map(q => dot(`k${q}`, c7[q], 7, q === k ? YELLOW : GREEN, 0, q === k))], reads: [{ id: "r", x: c7[k], y: 7, col: YELLOW, from: "y", at: 0.2 }] })(S)
    }, {
      answer: Number(c7[k].toFixed(1)), dec: true, neg: k !== "R",
      accept: v => (k === "L" ? v >= -1.95 && v <= -1.7 : k === "M" ? v >= -0.8 && v <= -0.5 : v >= 2.3 && v <= 2.6),
      typed: k === "R" ? String(Number(c7[k].toFixed(1))) : `−${Math.abs(Number(c7[k].toFixed(1)))}`,
      form: (_S, box) => row([atom("ql", X("x")), op("qe", "="), box]),
      slips: k !== "R" ? [{ v: String(Math.abs(Number(c7[k].toFixed(1)))), say: "It is left of $0$, so it is negative." }] : [{ v: "7", say: "$7$ is the height of the line. Read along the $x$-axis." }],
      walk: [{ say: "Follow the dashed line down to the $x$-axis." }, { say: "Count the small squares from the whole number before it." }],
    })),
    watch("x4-mark", "The line $y = 7$ earns the method mark. The three readings earn the other two.", S => {
      keys(S); cuFull({ lines: [hline("k", 7, -3, 3, PINK, 0, 0.01)], pts: [...cuPts(CUX.map((_, j) => j)), ...["L", "M", "R"].map(q => dot(`k${q}`, c7[q], 7, GREEN, 0))] })(S)
    }, 6),
  ]),
]

// ── 5. The gradient of a curve ───────────────────────────────────────────

const tanSq = (x: number) => ({ at: [x, x * x] as Vec, m: 2 * x, want: 2 * x, len: 1.1, f: sqF, turn: false })
const EX = [0, 0.5, 1, 1.5, 2, 2.5, 3]
const eF = (x: number) => 4 ** x / 10
const EB = board({ x0: 0, x1: 3, y0: 0, y1: 7, xs: 0.5, ys: 1, xm: 0.1, ym: 0.2, xName: "x", yName: "y", mid: true, snap: [0.1, 0.1] }, EX)
const eYs = (got: boolean) => EX.map((x, i) => (i === 0 && !got ? null : fmt(eF(x))))
const ePts = (fly: boolean): Pt[] => EX.map((x, i) => cross(`e${i}`, x, eF(x), { from: fly ? i : undefined, at: fly ? 0.4 + i * 0.4 : 0 }))
const eCurve = (at = -99): Line[] => curveLines("ec", eF, { x0: 0, x1: 3, y0: 0, y1: 7, col: BLUE, at, dur: 2.2 })
const eFull = (x: Extra = {}) => EB({ ys: eYs(true), pts: ePts(false), ...x, lines: [...eCurve(), ...(x.lines ?? [])] })
const X5 = Math.log(50) / Math.log(4)
const ET = Math.log(4) * 1.6
const eTri = { id: "t", a: [1.5, 1.6 - 0.5 * ET] as Vec, b: [3, 1.6 + 1.0 * ET] as Vec, runCol: BLUE, riseCol: PINK, runTex: X("1.5"), riseTex: Y("3.3") }

const GRAD: Beat[] = [
  watch("g-steep", "A straight line has the same gradient everywhere. A curve's gradient changes as you move along it.", S => {
    keys(S); sqBoard({ ruler: tanSq(-2) })(S)
    const t0 = S.time
    S.tick = S2 => {
      const R = S2.graph?.ruler
      if (!R) return
      const x = -2.2 + 4.4 * (0.5 - 0.5 * Math.cos(((S2.time - t0) / 7) * Math.PI * 2))
      R.at = [x, x * x]; R.m = 2 * x; R.want = 2 * x
    }
  }, 7.4),
  watch("g-tan", "The gradient at a point is the gradient of the *tangent* there. A tangent is a straight line that just touches the curve.", S => {
    keys(S); sqBoard({ ruler: tanSq(2), pts: [...sqPts(ALL), dot("p", 2, 4, YELLOW, 0.2, true)] })(S)
  }, 6.4),
  dragGraph("g-turn", "Turn the ruler by its ends until it only touches the curve at the point.", S => {
    keys(S); sqBoard({ ruler: { at: [2, 4], m: 1.5, want: 4, len: 1.1, f: sqF } })(S)
  }, {
    check: (S, _v, done) => (S.graph?.ruler && S.graph.ruler.m === S.graph.ruler.want ? (done ? true : null) : done ? "It still cuts through the curve. Turn it until it only touches at the point." : null),
    walk: [{ say: "Turn it so it runs along the curve at the point." }, { say: "Make it steeper, until the pink ring goes." }],
  }),
  watch("g-tri", "A big triangle under the tangent has a run of $2$ and a rise of $8$.", S => {
    keys(S); sqBoard({ ruler: { at: [2, 4], m: 4, want: 4, len: 1.1, f: sqF, turn: false }, tris: [{ id: "t", a: [1, 0], b: [3, 8], runCol: BLUE, riseCol: PINK, runTex: X(2), riseTex: Y(8) }] })(S)
  }, 5.4),
  ask("g-grad", "The gradient is the rise $\\div$ the run. What is it?", S => { keys(S); sqBoard({ ruler: { at: [2, 4], m: 4, want: 4, len: 1.1, f: sqF, turn: false }, tris: [{ id: "t", a: [1, 0], b: [3, 8], runCol: BLUE, riseCol: PINK, runTex: X(2), riseTex: Y(8), at: 0 }] })(S) }, {
    answer: 4, calc: true, dec: true,
    form: (_S, box) => row([atom("ql", words("gradient")), op("qe", "="), box]),
    slips: [{ v: "0.25", say: "Rise $\\div$ run, so $8 \\div 2$, not $2 \\div 8$." }, { v: "16", say: "Rise $\\div$ run. Divide, do not multiply." }],
    walk: [{ say: "The rise is $8$.", show: lit("ql") }, { say: "The run is $2$. Divide the rise by the run." }],
  }),
  // w23_22 Q6(a)
  ...inQuestion("6 (a)(i) Complete the table for $y = \\dfrac{4^x}{10}$.", [
    qIntro("x5-intro", S => { keys(S); EB({ ys: eYs(false) })(S) }),
    ask("x5-a", "What is $y$ when $x = 0$?", S => { keys(S); EB({ ys: eYs(false), lit: [0] })(S) }, {
      answer: 0.1, dec: true, calc: true,
      above: () => row([atom("wa", Y("y")), op("we", "="), atom("wb", `4^{${X(0)}} \\div 10`)]),
      form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]),
      slips: [{ v: "0", say: "Any number to the power $0$ is $1$, so $4^0 = 1$." }, { v: "0.4", say: "$4^0$ is $1$, not $4$." }, { v: "10", say: "It is $1 \\div 10$, not $10 \\div 1$." }],
      then: S => { EB({ ys: eYs(true) })(S) },
      walk: [{ say: "Any number to the power $0$ is $1$.", show: lit("wb") }, { say: "So $y = 1 \\div 10$." }],
    }),
  ]),
  ...inQuestion("(ii) Draw the graph of $y = \\dfrac{4^x}{10}$ for $0 \\leqslant x \\leqslant 3$.", [
    watch("x5-pts", "Each column becomes a cross.", S => { keys(S); EB({ ys: eYs(true), pts: ePts(true) })(S) }, 5.4),
    joinUp("x5-draw", "Join them with one smooth curve.", S => { keys(S); EB({ ys: eYs(true), pts: ePts(false) })(S) }, { f: eF, win: [0, 3, 0, 7], xs: EX }),
  ]),
  ...inQuestion("(iii) Use your graph to solve the equation $\\dfrac{4^x}{10} = 5$.", [
    watch("x5-line", "The curve is $y = \\frac{4^x}{10}$, so this asks where $y = 5$. Draw the line $y = 5$.", S => { keys(S); eFull({ lines: [hline("k", 5, 0, 3, PINK, 0.4, 1.2)] })(S) }, 5.6),
    tapGraph("x5-tap", "Tap where the line meets the curve.", S => { keys(S); eFull({ lines: [hline("k", 5, 0, 3, PINK, 0, 0.01)], tap: "grid", want: [`${X5.toFixed(1)},5`] })(S) }, {
      check: (_S, h) => (Math.abs((h.y ?? 0) - 5) > 0.5 ? "Tap on the pink line, where it meets the curve." : Math.abs((h.x ?? 0) - X5) < 0.15 ? true : "The curve is not there. Follow the pink line to the curve."),
      then: S => { eFull({ lines: [hline("k", 5, 0, 3, PINK, 0, 0.01)], pts: [...ePts(false), dot("k", X5, 5, YELLOW, 0)] })(S) },
      walk: tapWalk("Follow the pink line to the right.", "Stop where it meets the curve."),
    }),
    ask("x5-read", "Read the $x$-value where they meet.", S => { keys(S); eFull({ lines: [hline("k", 5, 0, 3, PINK, 0, 0.01)], pts: [...ePts(false), dot("k", X5, 5, YELLOW, 0)], reads: [{ id: "r", x: X5, y: 5, col: YELLOW, from: "y", at: 0.2 }] })(S) }, {
      answer: 2.8, dec: true, accept: v => v >= 2.75 && v <= 2.9,
      form: (_S, box) => row([atom("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "5", say: "$5$ is the height of the line. Read along the $x$-axis." }],
      walk: [{ say: "Follow the dashed line down to the $x$-axis." }, { say: "It is between $2.5$ and $3$. Count the small squares." }],
    }),
  ]),
  ...inQuestion("(iv) By drawing a tangent, estimate the gradient of $y = \\dfrac{4^x}{10}$ when $x = 2$.", [
    watch("x5-pt", "At $x = 2$ the curve is at $1.6$. The tangent touches it there.", S => { keys(S); eFull({ pts: [...ePts(false), dot("p", 2, 1.6, YELLOW, 0.3, true)] })(S) }, 5),
    dragGraph("x5-turn", "Turn the ruler until it only touches the curve at the point.", S => { keys(S); eFull({ ruler: { at: [2, 1.6], m: 0.8, want: ET, len: 0.9, f: eF } })(S) }, {
      check: (S, _v, done) => (S.graph?.ruler && S.graph.ruler.m === S.graph.ruler.want ? (done ? true : null) : done ? "It still cuts through the curve. Turn it until it only touches at the point." : null),
      walk: [{ say: "Turn it so it runs along the curve at the point." }, { say: "Make it steeper, until the pink ring goes." }],
    }),
    watch("x5-tri", "A big triangle under it, from $x = 1.5$ to $x = 3$, goes up from about $0.5$ to about $3.8$.", S => {
      keys(S); eFull({ ruler: { at: [2, 1.6], m: ET, want: ET, len: 1.0, f: eF, turn: false }, tris: [eTri] })(S)
    }, 6.4),
    ask("x5-grad", "So the rise is $3.3$ and the run is $1.5$. What is the gradient?", S => { keys(S); eFull({ ruler: { at: [2, 1.6], m: ET, want: ET, len: 1.0, f: eF, turn: false }, tris: [{ ...eTri, at: 0 }] })(S) }, {
      answer: 2.2, calc: true, dec: true, tol: 0.0051, typed: "3.3÷1.5",
      form: (_S, box) => row([atom("ql", words("gradient")), op("qe", "="), box]),
      slips: [{ v: "0.454545455", say: "That is the run over the rise. The rise goes on top.", tol: 0.0051 }, { v: "4.95", say: "That multiplies them. Divide the rise by the run." }, { v: "1.8", say: "That is $3.3 - 1.5$. Divide the rise by the run." }],
      walk: [{ say: "The rise is $3.3$.", show: lit("ql") }, { say: "The run is $1.5$. Divide the rise by the run." }],
    }),
    watch("x5-mark", "A tangent drawn at $(2, 1.6)$ earns one mark. A gradient from $1.7$ to $2.5$ earns the other.", S => { keys(S); eFull({ ruler: { at: [2, 1.6], m: ET, want: ET, len: 1.0, f: eF, turn: false } })(S) }, 6),
  ]),
]
function words(t: string) { return `\\text{${t}}` }

// ── 6. A rule with x underneath ──────────────────────────────────────────

const TX = [0.5, 1, 2, 4], tF = (x: number) => 2 / x
const TB = board({ x0: 0, x1: 4, y0: 0, y1: 6, xs: 1, ys: 1, xm: 0.5, ym: 0.5, xName: "x", yName: "y", mid: true, snap: [0.5, 0.5] }, TX)
const tYs = (got: boolean) => TX.map((x, i) => (i === 0 && !got ? null : fmt(tF(x))))
const tPts = (fly: boolean): Pt[] => TX.map((x, i) => cross(`t${i}`, x, tF(x), { from: fly ? i : undefined, at: fly ? 0.4 + i * 0.45 : 0 }))
const UX = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 7], uF = (x: number) => x / 4 + 2 / x
const UB = board({ x0: 0, x1: 7, y0: 0, y1: 6, xs: 1, ys: 1, xm: 0.2, ym: 0.2, xName: "x", yName: "y", mid: true, snap: [0.1, 0.1] }, UX)
const U0 = ["4.13", "2.25", "1.71", "1.5", "1.42", "1.5", "1.65", "1.83"]
const uYs = (got: boolean): (string | null)[] => [...U0, got ? "2.04" : null]
const uPts = (fly = false): Pt[] => UX.map((x, i) => cross(`u${i}`, x, uF(x), { from: fly ? i : undefined, at: fly ? 0.4 + i * 0.3 : 0 }))
const uCurve = (): Line[] => curveLines("uc", uF, { x0: 0.5, x1: 7, y0: 0, y1: 6, col: BLUE, at: -99, dur: 0.01 })
/** The curve drawn; its table has done its work, so the graph gets the room. */
const uFull = (x: Extra = {}) => UB({ pts: uPts(), ...x, lines: [...uCurve(), ...(x.lines ?? [])] })
const RULE_U = "y = \\dfrac{x}{4} + \\dfrac{2}{x}"
const UA = 2 - Math.sqrt(48) / 6, UZ = 2 + Math.sqrt(48) / 6
const uLine = (at = -99, dur = 0.01): Line => ({ id: "ln", pts: [[0, 3], [6, 0]], col: PINK, at, dur })
const uRuler = { at: [1, 2.25] as Vec, m: -1.75, want: -1.75, len: 1, f: uF, turn: false }

const UNDER: Beat[] = [
  watch("u-rule", "Some rules have $x$ on the bottom, like $y = \\frac{2}{x}$.", S => { keys(S); TB({ ys: tYs(false) })(S) }, 4.6),
  ask("u-half", "When $x = 0.5$, what is $y$?", S => { keys(S); TB({ ys: tYs(false), lit: [0] })(S) }, {
    answer: 4, calc: true, dec: true,
    form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), atom("qa", `2 \\div ${X("0.5")}`), op("qe2", "="), box]),
    slips: [{ v: "1", say: "That is half of $2$. How many halves make $2$?" }, { v: "0.25", say: "That is $0.5 \\div 2$. It's the other way round." }, { v: "2.5", say: "$\\frac{2}{x}$ means $2 \\div x$, not $2 + x$." }],
    then: S => { TB({ ys: tYs(true) })(S) },
    walk: [{ say: "$\\frac{2}{x}$ means $2 \\div x$.", show: lit("qa") }, { say: "How many halves make $2$?" }],
  }),
  pickBeat("u-zero", "When $x = 0$, what is $y$?", S => { keys(S); TB({ ys: tYs(true), pts: tPts(true) })(S) }, {
    options: ["$y = 0$", "$y = 2$", "There is no $y$"], answer: 2,
    notes: { 0: "$2 \\div 0$ isn't $0$. Nothing times $0$ makes $2$.", 1: "That is $2 \\div 1$, when $x$ is $1$." },
  }),
  watch("u-up", "You can't divide by $0$, so the curve never reaches $x = 0$.", S => {
    keys(S); TB({ ys: tYs(true), pts: tPts(false), lines: curveLines("tc", tF, { x0: 0.05, x1: 4, y0: 0, y1: 6, col: BLUE, at: 0.4, dur: 2.4 }) })(S)
  }, 6),
  // w20_22 Q3, on their own
  ...inQuestion(`3 (a) Complete the table for $${RULE_U}$.\nThe values of $y$ are given correct to $2$ decimal places where appropriate.`, [
    qIntro("x6-intro", S => { keys(S); UB({ ys: uYs(false) })(S) }),
    ask("x6-a", "This one on your own. What is $y$ when $x = 7$?", S => { keys(S); UB({ ys: uYs(false), lit: [8] })(S) }, {
      answer: 2.04, calc: true, dec: true, accept: v => Math.abs(v - 2.04) < 1e-9 || (v >= 2.035 && v <= 2.0361),
      form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]),
      slips: [
        { v: "1.75", say: "That is $7 \\div 4$. Now add $2 \\div 7$." }, { v: "0.29", tol: 0.006, say: "That is $2 \\div 7$. Add $7 \\div 4$ too." },
        { v: "5.25", say: "$\\frac{2}{x}$ is $2 \\div 7$, not $7 \\div 2$." }, { v: "15.75", say: "$\\frac{2}{x}$ is $2 \\div 7$, not $2 \\times 7$." },
        { v: "2.03", say: "It is $2.0357\\ldots$, so it rounds up to $2.04$." }, { v: "2", say: "Give it to $2$ decimal places, like the others." }, { v: "2.0", say: "Give it to $2$ decimal places, like the others." },
      ],
      then: S => { UB({ ys: uYs(true) })(S) },
      walk: [{ say: "Put $7$ in place of each $x$." }, { say: "So work out $7 \\div 4 + 2 \\div 7$." }, { say: "Round it to $2$ decimal places." }],
    }),
  ]),
  ...inQuestion(`(b) On the grid, draw the graph of $${RULE_U}$ for $0.5 \\leqslant x \\leqslant 7$.`, [
    watch("x6-pts", "Each column becomes a cross.", S => { keys(S); UB({ ys: uYs(true), pts: uPts(true) })(S) }, 5),
    joinUp("x6-draw", "Now draw the graph.", S => { keys(S); UB({ ys: uYs(true), pts: uPts() })(S) }, { f: uF, win: [0, 7, 0, 6], xs: UX }),
  ]),
  ...inQuestion(`(c) By drawing a tangent, estimate the gradient of $${RULE_U}$ when $x = 1$.`, [
    dragGraph("x6-turn", "Turn the ruler into the tangent at $x = 1$.", S => { keys(S); uFull({ ruler: { at: [1, 2.25], m: -0.5, want: -1.75, len: 1, f: uF } })(S) }, {
      check: (S, _v, done) => (S.graph?.ruler && S.graph.ruler.m === S.graph.ruler.want ? (done ? true : null) : done ? "It still cuts through the curve. Turn it until it only touches at the point." : null),
      walk: [{ say: "Turn it so it runs along the curve at the point." }, { say: "Make it steeper, until the pink ring goes." }],
    }),
    ask("x6-grad", "What is the gradient of your tangent?", S => { keys(S); uFull({ ruler: uRuler })(S) }, {
      answer: -1.75, neg: true, calc: true, dec: true, accept: v => v >= -2 && v <= -1.1, typed: "−3.5÷2",
      form: (_S, box) => row([atom("ql", words("gradient")), op("qe", "="), box]),
      slips: [{ v: "1.75", say: "It goes down from left to right, so its gradient is negative." }, { v: "−0.5714285714285714", tol: 0.03, say: "That is the run over the rise. The rise goes on top." }, { v: "−7", say: "Divide the rise by the run. Don't multiply." }],
      walk: [
        { say: "Pick two places on the ruler, like $(0, 4)$ and $(2, 0.5)$.", show: S => { uFull({ ruler: uRuler, pts: [...uPts(), dot("ga", 0, 4, YELLOW, 0), dot("gb", 2, 0.5, YELLOW, 0)] })(S) } },
        { say: "It goes down $3.5$ while it goes along $2$.", show: S => { uFull({ ruler: uRuler, tris: [{ id: "t", a: [2, 0.5], b: [0, 4], runCol: BLUE, riseCol: PINK, runTex: X(2), riseTex: Y("-3.5") }] })(S) } },
        { say: "Rise $\\div$ run, and down means negative." },
      ],
      then: S => { uFull({ ruler: uRuler, tris: [{ id: "t", a: [2, 0.5], b: [0, 4], runCol: BLUE, riseCol: PINK, runTex: X(2), riseTex: Y("-3.5") }] })(S) },
    }),
  ]),
  ...inQuestion("(d) (i) On the grid, draw the graph of $2y + x = 6$.", [
    tapGraph("x6-line", "Tap two points where $2y + x = 6$.", S => { keys(S); uFull({ tap: "grid", snap: [1, 0.5], want: ["0,3", "6,0"] })(S) }, {
      need: 2, key: h => String(h.x),
      check: (_S, h) => { const v = 2 * (h.y ?? 0) + (h.x ?? 0); return Math.abs(v - 6) < 1e-6 ? true : `At $(${h.x}, ${h.y})$, $2y + x$ makes $${fmt(v)}$. It has to make $6$.` },
      each: (S, found) => { uFull({ pts: [...uPts(), ...found.map(k => dot(`l${k}`, Number(k), 3 - Number(k) / 2, YELLOW, 0))], tap: "grid", snap: [1, 0.5], want: ["0,3", "6,0"] })(S) },
      then: S => { uFull({ pts: [...uPts(), ...(S.graph?.pts ?? []).filter(p => p.id.startsWith("l")).map(p => dot(p.id, p.x, p.y, YELLOW, 0))], lines: [uLine(0.3, 1.6)] })(S) },
      walk: tapWalk("Put in $x = 0$. Then $2y = 6$.", "Put in $y = 0$. Then $x = 6$."),
      wait: 3800,
    }),
  ]),
  ...inQuestion(`(ii) Write down the $x$-coordinates of the points of intersection of the graphs of $2y + x = 6$ and $${RULE_U}$.`, [
    tapGraph("x6-cross", "Tap both places where the graphs cross.", S => { keys(S); uFull({ lines: [uLine()], tap: "grid", want: [`${UA.toFixed(1)},2.6`, `${UZ.toFixed(1)},1.4`] })(S) }, {
      need: 2, key: h => ((h.x ?? 0) < 2 ? "A" : "Z"),
      check: (_S, h) => { const x = (h.x ?? 0) < 2 ? UA : UZ; return Math.abs((h.x ?? 0) - x) < 0.35 && Math.abs((h.y ?? 0) - (3 - x / 2)) < 0.5 ? true : "They don't cross there. Follow the pink line to the blue curve." },
      each: (S, found) => { uFull({ lines: [uLine()], pts: [...uPts(), ...found.map(k => (k === "A" ? dot("ca", UA, 3 - UA / 2, YELLOW, 0) : dot("cz", UZ, 3 - UZ / 2, YELLOW, 0)))], tap: "grid", want: [`${UA.toFixed(1)},2.6`, `${UZ.toFixed(1)},1.4`] })(S) },
      walk: tapWalk("Follow the pink line from the left.", "It meets the blue curve twice."),
    }),
    askBoxes("x6-xs", "Read both $x$-values, to $1$ decimal place.", S => { keys(S); uFull({ lines: [uLine()], pts: [...uPts(), dot("ca", UA, 3 - UA / 2, YELLOW, 0), dot("cz", UZ, 3 - UZ / 2, YELLOW, 0)] })(S) }, {
      n: 2, shape: "split", typed: "0.8\n3.2", answer: 0.8, boxDec: [true, true],
      check: (_S, [a, b]): Verdict => {
        const A = (v: number) => Math.abs(v - UA) <= 0.11, Z = (v: number) => Math.abs(v - UZ) <= 0.11
        if ((A(a) && Z(b)) || (Z(a) && A(b))) return { v: "right" }
        if ((A(a) && A(b)) || (Z(a) && Z(b))) return { v: "wrong", say: "They cross in two different places." }
        if ([a, b].some(v => Math.abs(v - 2.6) < 0.11 || Math.abs(v - 1.4) < 0.11)) return { v: "wrong", say: "That is how high they cross. Read along the $x$-axis." }
        return { v: "wrong", say: "Go straight down from each yellow point, and read the $x$-axis." }
      },
      form: S => row([atom("ql", X("x")), op("qe", "="), multiBox(S, 0), atom("or", "\\;\\text{and}\\;"), multiBox(S, 1)]),
      walk: [{ say: "Go straight down from each one to the $x$-axis.", show: S => { uFull({ lines: [uLine()], pts: [...uPts(), dot("ca", UA, 3 - UA / 2, YELLOW, 0, true), dot("cz", UZ, 3 - UZ / 2, YELLOW, 0, true)], reads: [{ id: "ra", x: UA, y: 3 - UA / 2, col: YELLOW, from: "y" }, { id: "rz", x: UZ, y: 3 - UZ / 2, col: YELLOW, from: "y", at: 0.8 }] })(S) } }, { say: "Each small square along is $0.2$." }],
      then: S => { uFull({ lines: [uLine()], pts: [...uPts(), dot("ca", UA, 3 - UA / 2, GREEN, 0), dot("cz", UZ, 3 - UZ / 2, GREEN, 0)] })(S) },
    }),
  ]),
  ...asked({
    id: "x6-eq", say: "Put the curve's $y$ into $2y + x = 6$, then tidy it up.",
    card: `(iii) These $x$-coordinates are the solutions of the equation $3x^2 + Ax + B = 0$.\nUse $2y + x = 6$ and $${RULE_U}$ to find the value of $A$ and the value of $B$.`,
    kind: solveKind({ eq: "2(x÷4+2÷x)+x=6", u: "x", goal: "3x²−12x+8=0", ops: ["x²"], model: ["x÷2+4÷x+x=[6]", "x²+8+2x²=[12x]", "3x²−12x+8=0"] }),
  }),
  ...inQuestion("(iii) These $x$-coordinates are the solutions of the equation $3x^2 + Ax + B = 0$.", [
    askBoxes("x6-ab", "So what are $A$ and $B$?", S => { resetBeat(S); room(S, true, 4.6, 3, true) }, {
      n: 2, shape: undefined, typed: "−12\n8", answer: -12, boxNeg: [true, true],
      check: (_S, [a, b]): Verdict => (a === -12 && b === 8 ? { v: "right" } : a === 8 && b === -12 ? { v: "wrong", say: "They're the other way round. $A$ is with the $x$." } : a === 12 ? { v: "wrong", say: "It is $-12x$, so $A$ takes the minus." } : { v: "wrong", say: "Compare the two equations, one under the other." }),
      form: S => stack("w", stack("w0", atom("fm", "3x^2 + Ax + B = 0"), atom("mine", "3x^2 - 12x + 8 = 0")), row([atom("al", "A"), op("ae", "="), multiBox(S, 0), atom("gap", "\\quad"), atom("bl", "B"), op("be", "="), multiBox(S, 1)])),
      walk: [{ say: "$A$ is the number with the $x$.", show: S => { S.eqLit = ["fm", "mine"] } }, { say: "$B$ is the number on its own.", show: S => { S.eqLit = ["mine"] } }],
    }),
  ]),
]

// ── check yourself ───────────────────────────────────────────────────────

const small = (f: (x: number) => number, [x0, x1, y0, y1]: [number, number, number, number], ys = 1) => {
  const b = board({ x0, x1, y0, y1, xs: 1, ys, xm: 0.2, ym: ys / 5, xName: "x", yName: "y", mid: true, snap: [0.1, 0.1] }, null)
  return (x: Extra = {}) => b({ ...x, lines: [...curveLines("s", f, { x0, x1, y0, y1, col: BLUE, at: 0.3, dur: 1.6 }), ...(x.lines ?? [])] })
}
const put = (id: string, text: string, answer: number, l: string, slips: { v: string; say: string }[], walk: Walk): Beat => ask(id, text, S => { keys(S) }, {
  answer, neg: true, calc: true, dec: !Number.isInteger(answer), typed: String(answer).replace("-", "−"), form: (_S, box) => row([atom("ql", Y(l)), op("qe", "="), box]), slips, walk,
})
const zeros = (id: string, text: string, g: ReturnType<typeof small>, [a, z]: [number, number]): Beat => askBoxes(id, text, S => { keys(S); g()(S) }, {
  n: 2, shape: "split", typed: `${fmt(Math.round(a * 10) / 10).replace("-", "−")}\n${fmt(Math.round(z * 10) / 10)}`, answer: Math.round(a * 10) / 10, boxNeg: [true, true], boxDec: [true, true],
  check: (_S, [p, q]): Verdict => {
    const A = (v: number) => Math.abs(v - a) <= 0.11, Z = (v: number) => Math.abs(v - z) <= 0.11
    if ((A(p) && Z(q)) || (Z(p) && A(q))) return { v: "right" }
    if ([p, q].some(v => A(-v) && !Z(v))) return { v: "wrong", say: "One of them is left of $0$, so it is negative." }
    return { v: "wrong", say: "$= 0$ means $y$ is $0$. Look where the curve crosses the $x$-axis." }
  },
  form: S => row([atom("ql", X("x")), op("qe", "="), multiBox(S, 0), atom("or", "\\;\\text{or}\\;"), multiBox(S, 1)]),
  walk: [{ say: "$y$ is $0$ all along the $x$-axis.", show: S => { g({ pts: [dot("a", a, 0, YELLOW, 0, true), dot("z", z, 0, YELLOW, 0, true)] })(S) } }, { say: "Read each crossing. Each small square is $0.2$." }],
})
const which = (id: string, text: string, answer: number, slips: { v: string; say: string }[], plus: string): Beat => ask(id, text, S => { keys(S) }, {
  answer, neg: true, typed: String(answer).replace("-", "−"), form: (_S, box) => row([atom("ql", Y("y")), op("qe", "="), box]), slips,
  walk: [{ say: "Change the equation until its left side is the curve's rule." }, { say: `What do you add to both sides? ${plus}` }],
})
const touch = (id: string, text: string, f: (x: number) => number, win: [number, number, number, number], at: number, m: number, a: Vec, b: Vec): Beat => {
  const ys = 1, g = small(f, win, ys), R = { at: [at, f(at)] as Vec, m, want: m, len: Math.max(at - a[0], b[0] - at), f, turn: false }
  return ask(id, text, S => { keys(S); g({ ruler: R })(S) }, {
    answer: m, neg: true, calc: true, dec: true, tol: 0.2, form: (_S, box) => row([atom("ql", words("gradient")), op("qe", "="), box]), typed: String(m).replace("-", "−"),
    slips: [{ v: String(-m).replace("-", "−"), tol: 0.2, say: m < 0 ? "It goes down from left to right, so it is negative." : "It goes up from left to right, so it is positive." }, { v: String(Number((1 / m).toFixed(3))).replace("-", "−"), tol: 0.02, say: "That is the run over the rise. The rise goes on top." }],
    walk: [{ say: "Pick two places on the ruler that are easy to read.", show: S => { g({ ruler: R, pts: [dot("a", a[0], a[1], YELLOW, 0), dot("b", b[0], b[1], YELLOW, 0)] })(S) } }, { say: "The gradient is the rise $\\div$ the run." }],
  })
}
const CHECK = checkUp("c", [
  pictured("a value for the table",
    ["Complete the table for $y = x^3 - 2x + 1$.\nFind the value of $y$ when $x = -2$.", put("c1", "What is $y$?", -3, "y", [{ v: "13", say: "$(-2)^3$ is $-8$. Three negatives make a negative." }, { v: "−11", say: "$-2 \\times (-2)$ is $+4$, a negative times a negative." }, { v: "−4", say: "It is $+1$ at the end, so add the $1$." }, { v: "5", say: "$(-2)^3$ is $-8$, and $-2 \\times (-2)$ is $+4$." }], [{ say: "Put $-2$ in brackets in place of each $x$." }, { say: "$(-2)^3$ is $-8$, and $-2 \\times (-2)$ is $+4$." }])],
    ["Complete the table for $y = x^3 - 4x + 2$.\nFind the value of $y$ when $x = -3$.", put("c1-like", "One more. What is $y$?", -13, "y", [{ v: "41", say: "$(-3)^3$ is $-27$. Three negatives make a negative." }, { v: "−37", say: "$-4 \\times (-3)$ is $+12$, a negative times a negative." }, { v: "−15", say: "It is $+2$ at the end, so add the $2$." }], [{ say: "Put $-3$ in brackets in place of each $x$." }, { say: "$(-3)^3$ is $-27$, and $-4 \\times (-3)$ is $+12$." }])]),
  pictured("a value with $x$ underneath",
    ["Complete the table for $y = x + \\dfrac{2}{x}$.\nFind the value of $y$ when $x = 0.5$.", put("c2", "What is $y$?", 4.5, "y", [{ v: "1.5", say: "$2 \\div 0.5$ is $4$, not $1$. How many halves make $2$?" }, { v: "4", say: "That is $2 \\div 0.5$. Add the $0.5$ too." }, { v: "2.5", say: "$\\frac{2}{x}$ means $2 \\div x$." }], [{ say: "Put $0.5$ in place of each $x$." }, { say: "$2 \\div 0.5$ asks how many halves make $2$." }])],
    ["Complete the table for $y = 2x + \\dfrac{3}{x}$.\nFind the value of $y$ when $x = 0.5$.", put("c2-like", "One more. What is $y$?", 7, "y", [{ v: "2.5", say: "$3 \\div 0.5$ is $6$, not $1.5$. How many halves make $3$?" }, { v: "6", say: "That is $3 \\div 0.5$. Add $2 \\times 0.5$ too." }, { v: "6.5", say: "It is $2x$, so $2 \\times 0.5$ is $1$." }], [{ say: "Put $0.5$ in place of each $x$." }, { say: "$3 \\div 0.5$ asks how many halves make $3$." }])]),
  pictured("solving from a graph",
    ["The graph of $y = x^2 - 2x - 4$ is drawn.\nUse it to solve $x^2 - 2x - 4 = 0$.", zeros("c3", "Read both, to $1$ decimal place.", small(x => x * x - 2 * x - 4, [-3, 5, -6, 6]), [1 - Math.sqrt(5), 1 + Math.sqrt(5)])],
    ["The graph of $y = x^2 + x - 3$ is drawn.\nUse it to solve $x^2 + x - 3 = 0$.", zeros("c3-like", "One more. Read both, to $1$ decimal place.", small(x => x * x + x - 3, [-4, 3, -4, 6]), [(-1 - Math.sqrt(13)) / 2, (-1 + Math.sqrt(13)) / 2])]),
  pictured("the line to draw",
    ["The graph of $y = x^2 - 3x + 1$ is drawn.\nBy drawing a suitable line, solve $x^2 - 3x - 2 = 0$.", which("c4", "Which line do you draw?", 3, [{ v: "−2", say: "Its $-2$ has to become the curve's $+1$. What do you add to both sides?" }, { v: "2", say: "Its $-2$ has to become the curve's $+1$. What do you add to both sides?" }, { v: "−3", say: "Add $3$ to both sides. Then the right side is $3$, not $-3$." }, { v: "0", say: "The curve ends in $+1$, but this equation ends in $-2$." }, { v: "1", say: "$-2 + 1$ is $-1$. You need to reach $+1$." }], "From $-2$ to $+1$.")],
    ["The graph of $y = x^2 + 2x - 4$ is drawn.\nBy drawing a suitable line, solve $x^2 + 2x - 1 = 0$.", which("c4-like", "One more. Which line do you draw?", -3, [{ v: "3", say: "From $-1$ to $-4$ you take away $3$. So the right side is $-3$." }, { v: "−1", say: "Its $-1$ has to become the curve's $-4$." }, { v: "−4", say: "Its $-1$ has to become the curve's $-4$. How far is that?" }, { v: "0", say: "The curve ends in $-4$, but this equation ends in $-1$." }], "From $-1$ to $-4$.")]),
  pictured("the gradient at a point",
    ["The tangent to the curve at $x = 2$ is drawn.\nEstimate the gradient of the curve when $x = 2$.", touch("c5", "What is the gradient?", x => 6 / x, [0, 6, 0, 7], 2, -1.5, [0, 6], [4, 0])],
    ["The tangent to the curve at $x = 2$ is drawn.\nEstimate the gradient of the curve when $x = 2$.", touch("c5-like", "One more. What is the gradient?", x => (x * x) / 2, [0, 4, -1, 6], 2, 2, [1, 0], [3, 4])]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a graph shows every $(x, y)$ that fits its rule.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Work out each $y$ from the rule, with negatives in brackets.",
          "Plot each point as a cross, and join them with one smooth curve.",
          "To solve with the graph, find where the curve meets a line. For $= 0$ it is the $x$-axis, and for $= k$ it is the line $y = k$.",
          "The gradient at a point is the gradient of the tangent there, rise $\\div$ run.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...RULE, ...TABLE, ...READ, ...LINE, ...GRAD, ...UNDER, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["r-rule", "A rule makes a curve"],
  ["t-new", "Working out the table"],
  ["x3-intro", "Reading the graph"],
  ["l-ask", "Solving with a line"],
  ["g-steep", "The gradient of a curve"],
  ["u-rule", "With $x$ underneath"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
