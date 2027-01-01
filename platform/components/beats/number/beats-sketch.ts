/**
 * Sketching curves (2.11): the student draws them.
 *
 * A sketch is a picture without a grid: the shape, and the values where it
 * crosses the axes. The student bends each family of curve first (a handle
 * changes the number in front), then draws one with a finger, and the board
 * reads the drawing (sketchpad.ts) and neatens it. In an exam question done
 * together the values are found first and the curve is drawn through them. On
 * their own, the student draws the shape on empty axes and then labels it, as
 * on paper. Completed squares are written on the open board.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w25_21 Q22 (a) ruled, negative gradient, positive intercept [1], (b)(i)
 * 2(x − 1)² − 5 [3], (ii) U shape, −3 and (1, −5) [3]; s21_22 Q6(b) x² − 3x,
 * 2 − x², x³ − 2 [3] B1 each; w25_22 Q17 (a) with −3 [2], (b) with 1 [2];
 * s25_13 Q23(b) −2.5, −2, 3 and −30 [4]; s25_12 Q22 (a) (x + 2)² − 16 [2],
 * (b) (−2, −16) [1], (c) −6, 2, −12 [4]; w23_22 Q6(b) a = −7, b = 10 [3];
 * s24_21 Q8(b) a = 7, b = 6 [3]; s20_22 Q7(b) p = 1, q = 9 [3]; w17_22 Q7(b)
 * 4, 3, 324 [3]; s20_21 Q6(b), its third sketch, y = x² − 2x.
 * The ones on empty axes with new numbers, and the check, are ours.
 *
 * Colours: the curve blue, places to go through yellow then green, values
 * still to find pink, asymptotes pink and dashed, the handle yellow.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, type Verdict, BLUE, YELLOW, PINK, GREEN, resetBeat, c } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, askAlg, askBoxes, multiBox, pickBeat, dragGraph, inQuestion, qIntro, withSay, stack } from "./kit"
import { graph, curveLines, type GraphSpec, type GLine, type GPt, type GTick } from "./graph"
import { type DrawBeat, drawCurve } from "./sketchpad"
import { asked, checkUp, lookBack, onlyAfter, ownQ, practise, tracked } from "./open-kit"
import { speak } from "./openboard"
import { exprKind } from "./openexpr"
import { twoBracketMistakes } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const A = (id: string, tex: string) => atom(id, tex)
const X = (t: string | number) => c(BLUE, String(t))
const tk = (v: number, tex?: string): GTick => ({ v, tex: tex ?? String(v) })
const Q = (v: number): GTick => ({ v, tex: c(PINK, "?") })
type Line = Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number }
type Pt = Omit<GPt, "t0"> & { at?: number }
type Win = [number, number, number, number]
const dot = (id: string, x: number, y: number, col = YELLOW, at = 0.2, o: { tex?: string; side?: GPt["side"]; pulse?: boolean } = {}): Pt => ({ id, x, y, col, at, ...o })
const dash = (id: string, a: Vec, b: Vec, col = PINK, at = 0.3): Line => ({ id, pts: [a, b], col, dash: true, at, dur: 0.9 })

/** A sketch: no grid, O at the origin, the given values written on the axes. */
const sk = (o: { x0: number; x1: number; y0: number; y1: number; xt?: GTick[]; yt?: GTick[]; lines?: Line[]; pts?: Pt[]; handle?: GraphSpec["handle"] }) => (S: Scene) => {
  graph(S, { x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, xs: 1, ys: 1, xTicks: o.xt ?? [], yTicks: o.yt ?? [], xName: "x", yName: "y", sketch: true, mid: true, lines: o.lines, pts: o.pts, handle: o.handle })
}
const curve = (id: string, f: (x: number) => number, x0: number, x1: number, y0: number, y1: number, at = 0.3, dur = 1.8): Line[] => curveLines(id, f, { x0, x1, y0, y1, col: BLUE, at, dur })
interface On { xt?: GTick[]; yt?: GTick[]; pts?: Pt[]; /** the curve is drawn from now, or (true) is there already */ curve?: number | true; lines?: Line[] }
/** A curve and its axes. */
const pic = (f: (x: number) => number, win: Win) => {
  const [x0, x1, y0, y1] = win
  const bd = (o: On = {}) => sk({ x0, x1, y0, y1, xt: o.xt, yt: o.yt, pts: o.pts, lines: [...(o.lines ?? []), ...(o.curve === undefined ? [] : curve("cv", f, x0, x1, y0, y1, o.curve === true ? -99 : o.curve, 2))] })
  return { f, win, bd }
}
type Pic = ReturnType<typeof pic>
/** The student draws it, on what is on the axes (`on`); once it is right, `then` is what stands there. */
const draw = (id: string, text: string, p: Pic, on: On, o: Omit<DrawBeat, "f" | "win" | "then"> & { then?: On }): Beat =>
  drawCurve(id, text, S => { alone(S); p.bd(on)(S) }, { ...o, f: p.f, win: p.win, then: o.then ? p.bd(o.then) : undefined })
/** One number read off, with the curve up. */
const value = (id: string, text: string, p: Pic, on: On, l: string, o: { answer: number; above?: () => ENode; slips?: { v: string; say: string }[]; then?: On; walk: Walk; wait?: number }): Beat => ask(id, text, S => { keys(S); p.bd(on)(S) }, {
  answer: o.answer, neg: true, typed: String(o.answer).replace("-", "−"), above: o.above, slips: o.slips,
  form: (_S, box) => row([A("ql", l), op("qe", "="), box]),
  then: o.then ? S => p.bd(o.then!)(S) : undefined, walk: o.walk, wait: o.wait,
})
const num = (v: number) => String(v).replace("-", "−")
/** Both places on the x-axis, in either order. */
const both = (id: string, text: string, p: Pic, on: On, o: { at: [number, number]; above?: () => ENode; walk: Walk; then?: On; flip: string }): Beat => askBoxes(id, text, S => { keys(S); p.bd(on)(S) }, {
  n: 2, shape: "split", typed: o.at.map(num).join("\n"), answer: o.at[0], boxNeg: [true, true],
  check: (_S, [a, b]): Verdict => {
    const w = o.at, ok = (v: number) => w.includes(v)
    if (ok(a) && ok(b) && a !== b) return { v: "right" }
    if (ok(a) && a === b) return { v: "wrong", say: "They're two different places." }
    if ([a, b].some(v => ok(-v) && !ok(v))) return { v: "wrong", say: o.flip }
    return { v: "wrong", say: "Each one makes a bracket $0$." }
  },
  above: o.above ? () => o.above!() : undefined,
  form: S => row([A("ql", X("x")), op("qe", "="), multiBox(S, 0), A("or", "\\;\\text{or}\\;"), multiBox(S, 1)]),
  then: o.then ? S => p.bd(o.then!)(S) : undefined,
  walk: o.walk,
})
/** The turning point, as coordinates. */
const turnAt = (id: string, text: string, board: (S: Scene) => void, o: { at: Vec; above?: () => ENode; walk: Walk; then?: (S: Scene) => void }): Beat => askBoxes(id, text, board, {
  n: 2, shape: "split", typed: o.at.map(num).join("\n"), answer: o.at[0], boxNeg: [true, true],
  check: (_S, [a, b]): Verdict => (a === o.at[0] && b === o.at[1] ? { v: "right" }
    : a === o.at[1] && b === o.at[0] ? { v: "wrong", say: "They're the other way round. $x$ comes first." }
    : a === -o.at[0] && a !== 0 ? { v: "wrong", say: "Check the sign of $x$. The bracket has to be $0$ there." }
    : a === o.at[0] ? { v: "wrong", say: "$x$ is right. $y$ is the number after the bracket." }
    : { v: "wrong", say: "Which $x$ makes the bracket $0$? Start there." }),
  above: o.above ? () => o.above!() : undefined,
  form: S => row([A("pl", "("), multiBox(S, 0), A("pc", ",\\;"), multiBox(S, 1), A("pr", ")")], 0.08),
  then: o.then, walk: o.walk,
})
const square = (from: string, ...model: string[]) => exprKind({ from, form: "square", model, ops: ["÷"] })
const LINES = "Write each line, as you would on paper."

// ── 1. A sketch, not a plot ──────────────────────────────────────────────

const Q4 = pic(x => x * x - 4, [-3, 3, -5, 6])
const q4pts = (col: string, at = 0): Pt[] => [dot("a", -2, 0, col, at), dot("b", 2, 0, col, at && at + 0.2), dot("c", 0, -4, col, at && at + 0.4)]
const SKETCH: Beat[] = [
  watch("k-plot", "Here is $y = x^2 - 4$ plotted on a grid, with every value.", S => {
    keys(S); graph(S, { x0: -3, x1: 3, y0: -5, y1: 6, xs: 1, ys: 1, xm: 0.5, ym: 0.5, xName: "x", yName: "y", mid: true, lines: curve("cv", Q4.f, -3, 3, -5, 6) })
  }, 5),
  watch("k-to", "A *sketch* shows only the shape, and the values where it crosses the axes.", S => {
    keys(S); graph(S, { x0: -3, x1: 3, y0: -5, y1: 6, xs: 1, ys: 1, xm: 0.5, ym: 0.5, xTicks: [tk(-2), tk(2)], yTicks: [tk(-4)], xName: "x", yName: "y", mid: true, sketch: true, lines: curve("cv", Q4.f, -3, 3, -5, 6, -99), pts: q4pts(YELLOW, 1.2) })
  }, 6.4),
  draw("k-draw", "Now you draw it. Drag through the three dots.", Q4, { xt: [tk(-2), tk(2)], yt: [tk(-4)], pts: q4pts(YELLOW) }, {
    thru: [{ p: [-2, 0], say: "$-2$" }, { p: [0, -4], say: "$-4$" }, { p: [2, 0], say: "$2$" }],
    notes: { few: "Turn at $-4$ and come back up.", flip: "Start at the top left and come down first." },
    hints: ["Start at the top left and come down through $-2$.", "Turn at $-4$, then go up through $2$."],
    yes: "That's a sketch. The shape and the three values are what earn the marks.",
    then: { xt: [tk(-2), tk(2)], yt: [tk(-4)], pts: q4pts(GREEN) }, wait: 5200,
  }),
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

const LN = pic(x => 2 - 3 * x, [-2, 2.4, -5, 7])
const NEG2 = pic(x => -x * x, [-3, 3, -6, 6]), NEG3 = pic(x => -0.5 * x ** 3, [-3, 3, -6, 6]), REC = pic(x => 2 / x, [-4, 4, -6, 6])
const C3 = pic(x => x ** 3 - 3, [-2.6, 2.6, -8, 6]), E3 = pic(x => 3 ** x, [-3, 2.4, -1, 9])
const SHAPES: Beat[] = [
  bend("s-line", "A rule with $x$ and no powers makes a straight line. Drag the point and watch it tilt.", { f: (x, a) => a * x + 2, a0: 2, lo: -3, hi: 3, want: -2, eq: a => `${a}x + 2`, y0: -6, y1: 8 }),
  watch("s-line2", "A minus in front of the $x$ makes it go down to the right. It crosses the $y$-axis at the number on its own.", S => {
    keys(S); sk({ x0: -3, x1: 3, y0: -6, y1: 8, yt: [tk(2)], lines: curveLines("b", x => 2 - 2 * x, { x0: -3, x1: 3, y0: -6, y1: 8, col: BLUE, at: -99 }), pts: [dot("c", 0, 2, YELLOW, 0.4)] })(S)
    show(() => row([A("ba", `y = ${c(YELLOW, "-2")}x + ${c(GREEN, "2")}`)]))(S)
  }, 6.4),
  // w25_21 Q22(a)
  ...inQuestion("22 (a) Sketch the graph of $y = 2 - 3x$.", [
    value("x8-y", "Where does $y = 2 - 3x$ cross the $y$-axis?", LN, {}, "y", {
      answer: 2, above: () => row([A("wa", `y = 2 - 3 \\times ${X(0)}`)]),
      slips: [{ v: "−3", say: "When $x = 0$, it is $2 - 3 \\times 0$." }, { v: "−1", say: "$3 \\times 0$ is $0$, so nothing is taken away." }],
      then: { yt: [tk(2)], pts: [dot("c", 0, 2, GREEN, 0)] },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "So $y = 2 - 0$." }],
    }),
    draw("x8-draw", "Now draw the line. Which way does it slope?", LN, { yt: [tk(2)], pts: [dot("c", 0, 2)] }, {
      line: true, thru: [{ p: [0, 2], say: "$2$" }],
      notes: { flip: "It's $-3x$, so it goes down to the right.", straight: "This one is a straight line. On paper, use a ruler." },
      hints: ["The number in front of $x$ is $-3$.", "A minus there makes the line go down to the right."],
      yes: "It goes down to the right and crosses above $O$. That earns the mark.",
      then: { yt: [tk(2)], pts: [dot("c", 0, 2, GREEN, 0)] }, wait: 5200,
    }),
  ]),
  bend("s-quad", "Now $x^2$. Drag the point to change the number in front of $x^2$.", { f: (x, a) => a * x * x, a0: 1, lo: -3, hi: 3, want: -1, eq: a => `${a}x^2` }),
  draw("s-quad-d", "Now draw $y = -x^2$ yourself.", NEG2, { pts: [dot("o", 0, 0)] }, {
    thru: [{ p: [0, 0], say: "$O$" }],
    notes: { flip: "That's $y = x^2$. The minus turns it upside down.", yint: "When $x = 0$, $y = 0$. It goes through $O$." },
    hints: ["$x^2$ makes a U shape.", "The minus turns the U upside down."],
    yes: "A positive $x^2$ is a U. A minus turns it upside down.", then: { pts: [dot("o", 0, 0, GREEN, 0)] }, wait: 5000,
  }),
  bend("s-cube", "Now $x^3$. Drag the point and watch both ends.", { f: (x, a) => a * x ** 3, a0: 0.5, lo: -2, hi: 2, want: -0.5, eq: a => `${a}x^3` }),
  draw("s-cube-d", "Now draw $y = -x^3$ yourself.", NEG3, { pts: [dot("o", 0, 0)] }, {
    thru: [{ p: [0, 0], say: "$O$" }],
    notes: { flip: "That's $y = x^3$. The minus makes it go down on the right.", many: "$x^3$ on its own doesn't turn back. It keeps going down.", bent: "It isn't straight. It's steep, then flatter near $O$, then steep." },
    hints: ["$x^3$ comes up from the bottom left and goes up on the right.", "The minus turns that round, so start at the top left."],
    yes: "A positive $x^3$ goes up on the right. A negative one goes down.", then: { pts: [dot("o", 0, 0, GREEN, 0)] }, wait: 5000,
  }),
  bend("s-rec", "Now $\\frac{a}{x}$, with $x$ on the bottom. Drag the point.", { f: (x, a) => a / x, a0: 2, lo: -4, hi: 4, want: -2, eq: a => `\\frac{${a}}{x}` }),
  draw("s-rec-d", "Now draw $y = \\frac{2}{x}$. It comes in two pieces.", REC, {}, {
    asy: 0, blank: true,
    notes: { short: "Draw more of that piece. It runs along both axes.", cross: "It never touches the axes. Draw one side, then the other.", flip: "When $x$ is positive, so is $y$. Go top left to bottom right.", far: "It gets closer and closer to both axes.", side: "It never touches the axes." },
    hints: ["When $x$ is positive, $y$ is positive too.", "Start high beside the $y$-axis, and flatten out along the $x$-axis."],
    yes: "Two pieces, and neither of them ever touches an axis.", wait: 4600,
  }),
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
  ], { short: "Write the correct equation underneath each sketch." }),
  // w25_22 Q17
  ...inQuestion("17 Sketch the graph of each function.\nShow the value where each graph intersects the $y$-axis.\n(a) $y = x^3 - 3$", [
    value("x2-y", "Where does it cross the $y$-axis?", C3, {}, "y", {
      answer: -3, above: () => row([A("wa", `y = ${X(0)}^3 - 3`)]),
      slips: [{ v: "3", say: "$0^3 - 3$ is $-3$, below $O$." }],
      then: { yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0)] },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "So work out $0^3 - 3$." }],
    }),
    draw("x2-draw", "Now draw the curve through $-3$.", C3, { yt: [tk(-3)], pts: [dot("c", 0, -3)] }, {
      thru: [{ p: [0, -3], say: "$-3$" }],
      notes: { flip: "The $x^3$ is positive, so it goes up on the right.", many: "$x^3 - 3$ doesn't turn back. It keeps going up.", bent: "It isn't straight. It's steep, then flatter near $-3$, then steep." },
      hints: ["It's $x^3$ moved down $3$.", "Start at the bottom left, go through $-3$, and up on the right."],
      yes: "The shape earns one mark, and $-3$ earns the other.", then: { yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0)] },
    }),
  ]),
  ...inQuestion("17 Sketch the graph of each function.\nShow the value where each graph intersects the $y$-axis.\n(b) $y = 3^x$", [
    value("x3-y", "Where does $y = 3^x$ cross the $y$-axis?", E3, {}, "y", {
      answer: 1, above: () => row([A("wa", `y = 3^{${X(0)}}`)]),
      slips: [{ v: "0", say: "Any number to the power $0$ is $1$." }, { v: "3", say: "$3^0$ is $1$, not $3$." }],
      then: { yt: [tk(1)], pts: [dot("c", 0, 1, GREEN, 0)] },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "Any number to the power $0$ is $1$." }],
    }),
    draw("x3-draw", "Now draw the curve through $1$.", E3, { yt: [tk(1)], pts: [dot("c", 0, 1)] }, {
      asy: 0, thru: [{ p: [0, 1], say: "$1$" }],
      notes: { cross: "$3^x$ is never $0$, so it stays above the $x$-axis.", far: "On the left it's nearly flat, just above the $x$-axis.", bent: "It starts nearly flat, then shoots up.", flip: "$3^x$ grows as $x$ grows, so it goes up on the right.", many: "It never turns back. It keeps going up." },
      hints: ["On the left it's nearly flat, just above the $x$-axis.", "Go through $1$, then shoot up on the right."],
      yes: "The shape earns one mark, and $1$ earns the other.", then: { yt: [tk(1)], pts: [dot("c", 0, 1, GREEN, 0)] },
    }),
  ], { seen: true }),
]

// ── 3. Where it crosses the axes ─────────────────────────────────────────

const PQ = pic(x => (x - 1) * (x + 3), [-5, 3, -5, 6])
const pqB = (o: { yt?: GTick[]; xt?: GTick[]; pts?: Pt[]; curve?: number | null } = {}) => PQ.bd({ yt: o.yt, xt: o.xt, pts: o.pts, curve: o.curve === null || o.curve === undefined ? undefined : o.curve })
const pqPts = (col: string): Pt[] => [dot("c", 0, -3, col, 0), dot("r1", 1, 0, col, 0), dot("r2", -3, 0, col, 0)]
// the sketch of (x − 3)(2x + 5)(x + 2), not to scale: crossings spread out so the hump shows
const cub = (x: number) => 0.6 * (x + 2.8) * (x + 1.2) * (x - 2.4)
const CYI = cub(0)
const CUB = pic(cub, [-3.6, 3.2, -8, 6])
const cubB = (o: { xt?: GTick[]; yt?: GTick[]; pts?: Pt[] } = {}) => CUB.bd(o)
const CX = [tk(-2.8, "-2.5"), tk(-1.2, "-2"), tk(2.4, "3")]
const cubPts = (col: string): Pt[] => [dot("c", 0, CYI, col, 0), dot("r1", -2.8, 0, col, 0), dot("r2", -1.2, 0, col, 0), dot("r3", 2.4, 0, col, 0)]
const O1 = pic(x => 0.9 * (x + 1) * (x - 4), [-3, 6, -7, 8]), O2 = pic(x => 0.5 * (x + 5) * (x - 2), [-7, 4, -8, 7])

/** A curve from its two brackets, done alone: the shape on empty axes, then the values on it. */
const bracketsAlone = (id: string, hello: string, p: Pic, o: { eq: string; y: number; yAt: number; ySay: string; yHint: string; at: [number, number]; at0: string; ySlip?: { v: string; say: string }[]; flip: string; done: string }): Beat[] => ownQ(`Sketch the graph of $y = ${o.eq}$.\nOn the sketch, label the values where the graph crosses the axes.`, ...[
  draw(`${id}-draw`, hello, p, {}, {
    blank: true,
    notes: { flip: "$x \\times x$ is a positive $x^2$, so it's a U shape.", side: `Check the signs. ${o.flip}`, yint: o.ySay, few: "$x \\times x$ makes $x^2$, so it's a U shape.", many: "$x \\times x$ makes $x^2$, so it turns only once." },
    hints: ["Multiply the $x$s. $x \\times x$ is $x^2$, so what shape is it?", o.flip, o.yHint],
    yes: "That's the right shape. Now label it.",
  }),
  value(`${id}-y`, "What value goes on the $y$-axis?", p, { curve: true, yt: [Q(o.yAt)], pts: [dot("c", 0, o.yAt, PINK, 0)] }, "y", {
    answer: o.y, slips: [...(o.ySlip ?? []), { v: num(-o.y), say: "Check the sign when you multiply." }],
    then: { curve: true, yt: [tk(o.yAt, String(o.y))], pts: [dot("c", 0, o.yAt, GREEN, 0)] },
    walk: [{ say: "On the $y$-axis, $x = 0$." }, { say: "Put $0$ in place of each $x$, then multiply the brackets." }],
  }),
  both(`${id}-x`, "What values go on the $x$-axis?", p, { curve: true, yt: [tk(o.yAt, String(o.y))], xt: o.at.map(v => Q(v)), pts: [dot("c", 0, o.yAt, GREEN, 0), ...o.at.map((v, i) => dot(`r${i}`, v, 0, PINK, 0))] }, {
    at: o.at, flip: o.at0,
    walk: [{ say: "On the $x$-axis, $y = 0$, so one of the brackets is $0$." }, { say: "What makes the first bracket $0$? Then the second?" }],
    then: { curve: true, yt: [tk(o.yAt, String(o.y))], xt: o.at.map(v => tk(v)), pts: [dot("c", 0, o.yAt, GREEN, 0), ...o.at.map((v, i) => dot(`r${i}`, v, 0, GREEN, 0))] },
  }),
])
const CROSS: Beat[] = [
  ask("a-yask", "On the $y$-axis, $x = 0$. So where does this cross it?", S => { keys(S); pqB({ curve: 0.3 })(S) }, {
    answer: -3, neg: true, typed: "−3",
    above: () => row([A("wa", `y = (${X(0)} - 1)(${X(0)} + 3)`)]),
    form: (_S, box) => row([A("ql", "y"), op("qe", "="), box]),
    slips: [{ v: "3", say: "$(0 - 1)$ is $-1$, so it's $-1 \\times 3$." }, { v: "2", say: "Multiply the brackets, $-1 \\times 3$." }],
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
  ask("a-x2", "What value of $x$ makes $x + 3 = 0$?", S => { keys(S); pqB({ curve: -99, yt: [tk(-3)], xt: [tk(1)], pts: [dot("c", 0, -3, GREEN, 0), dot("r1", 1, 0, GREEN, 0)] })(S) }, {
    answer: -3, neg: true, typed: "−3",
    form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "3", say: "$3 + 3$ is $6$. You need a number that adds to $3$ to make $0$." }],
    then: S => { pqB({ curve: -99, yt: [tk(-3)], xt: [tk(-3), tk(1)], pts: [dot("c", 0, -3, GREEN, 0), dot("r1", 1, 0, GREEN, 0), dot("r2", -3, 0, GREEN, 0)] })(S) },
    walk: [{ say: "Which number plus $3$ makes $0$?" }, { say: "Move the $3$ across, so it becomes $-3$." }],
  }),
  draw("a-draw", "Now draw $y = (x - 1)(x + 3)$ through these dots.", PQ, { yt: [tk(-3)], xt: [tk(-3), tk(1)], pts: pqPts(YELLOW) }, {
    thru: [{ p: [-3, 0], say: "$-3$ on the $x$-axis" }, { p: [0, -3], say: "$-3$ on the $y$-axis" }, { p: [1, 0], say: "$1$" }],
    notes: { flip: "$x \\times x$ is a positive $x^2$, so it's a U shape." },
    hints: ["$x \\times x$ is a positive $x^2$, so it's a U shape.", "Come down through $-3$, turn, and go up through $1$."],
    yes: "It turns a little to the left of the $y$-axis, halfway between $-3$ and $1$.",
    then: { yt: [tk(-3)], xt: [tk(-3), tk(1)], pts: pqPts(GREEN) }, wait: 5400,
  }),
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
    ask("x4-c", "What makes $x + 2 = 0$?", S => { keys(S); cubB({ yt: [tk(CYI, "-30")], xt: [tk(-2.8, "-2.5"), tk(2.4, "3")], pts: [dot("c", 0, CYI, GREEN, 0), dot("r1", -2.8, 0, GREEN, 0), dot("r3", 2.4, 0, GREEN, 0)] })(S) }, {
      answer: -2, neg: true, typed: "−2",
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "2", say: "$2 + 2$ is $4$. Which number plus $2$ makes $0$?" }],
      walk: [{ say: "Which number plus $2$ makes $0$?" }, { say: "Move the $2$ across." }],
    }),
    draw("x4-draw", "Now draw it. Which way does it go on the right?", CUB, { yt: [tk(CYI, "-30")], xt: CX, pts: cubPts(YELLOW) }, {
      thru: [{ p: [-2.8, 0], say: "$-2.5$" }, { p: [-1.2, 0], say: "$-2$" }, { p: [0, CYI], say: "$-30$" }, { p: [2.4, 0], say: "$3$" }],
      notes: { flip: "$x \\times 2x \\times x$ is a positive $x^3$, so it goes up on the right.", few: "It has to go through all four dots, so it turns twice.", many: "A cubic turns twice at most." },
      hints: ["$x \\times 2x \\times x = 2x^3$, a positive $x^3$.", "Start at the bottom left. Go up through $-2.5$ and down through $-2$.", "Carry on down through $-30$, then turn and go up through $3$."],
      yes: "The shape earns one mark, the three crossings two, and $-30$ the last.",
      then: { yt: [tk(CYI, "-30")], xt: CX, pts: cubPts(GREEN) }, wait: 5200,
    }),
  ]),
  ...tracked("a sketch from its brackets", bracketsAlone("x12", "Now one on your own. Draw its shape first.", O1, {
    eq: "(x + 1)(x - 4)", y: -4, yAt: O1.f(0), ySay: "When $x = 0$, $y$ is $1 \\times (-4)$, below $O$.", yHint: "When $x = 0$, $y = 1 \\times (-4)$. Is that above or below $O$?", at: [-1, 4],
    at0: "$x + 1$ is $0$ when $x = -1$.", flip: "$x + 1 = 0$ on the left of $O$, and $x - 4 = 0$ on the right.", ySlip: [{ v: "−3", say: "Multiply the brackets, $1 \\times (-4)$." }], done: "",
  })),
  ...onlyAfter(["x12-draw", "x12-y", "x12-x"], bracketsAlone("x12-like", "Here's one like it. Draw its shape first.", O2, {
    eq: "(x + 5)(x - 2)", y: -10, yAt: O2.f(0), ySay: "When $x = 0$, $y$ is $5 \\times (-2)$, below $O$.", yHint: "When $x = 0$, $y = 5 \\times (-2)$. Is that above or below $O$?", at: [-5, 2],
    at0: "$x + 5$ is $0$ when $x = -5$.", flip: "$x + 5 = 0$ on the left of $O$, and $x - 2 = 0$ on the right.", ySlip: [{ v: "3", say: "Multiply the brackets, $5 \\times (-2)$." }], done: "",
  })),
]

// ── 4. The turning point ─────────────────────────────────────────────────

const T16 = pic(x => (x + 2) ** 2 - 16, [-8, 4, -20, 12])
const tpB = (o: { xt?: GTick[]; yt?: GTick[]; pts?: Pt[]; curve?: number | null } = {}) => T16.bd({ xt: o.xt, yt: o.yt, pts: o.pts, curve: o.curve === null || o.curve === undefined ? undefined : o.curve })
const TP = (col = GREEN, at = 0) => dot("tp", -2, -16, col, at, { tex: "(-2, -16)", side: "s" })
const W25 = pic(x => 2 * (x - 1) ** 2 - 5, [-1.6, 3.6, -7, 9]), W2 = pic(x => 2 * (x + 2) ** 2 - 3, [-5, 2, -6, 10])
const x7pts = (col: string): Pt[] => [TP(col), dot("c", 0, -12, col, 0), dot("r1", 2, 0, col, 0), dot("r2", -6, 0, col, 0)]

/** (x − p)² + q, with p yellow and q pink, written as it would be on paper. */
const moved = (p: number, q: number) => `y = ${p === 0 ? `${X("x")}^2` : `(${X("x")} ${p > 0 ? "-" : "+"} ${c(YELLOW, String(Math.abs(p)))})^2`}${q === 0 ? "" : ` ${q > 0 ? "+" : "-"} ${c(PINK, String(Math.abs(q)))}`}`
const DR: Win = [-5, 5, -5, 9]
const at0 = (p: number, q: number): Omit<GLine, "t0" | "dur">[] => curveLines("mv", x => (x - p) ** 2 + q, { x0: DR[0], x1: DR[1], y0: DR[2], y1: DR[3], col: BLUE, at: -99 })
/** The student drags the turning point about, and the equation follows. */
const dragTurn: Beat = {
  id: "p-drag", say: "Drag the point where it turns. Watch the equation.",
  enter: S => {
    keys(S)
    const name = (p: number, q: number) => `(${c(YELLOW, String(p))}, ${c(PINK, String(q))})`
    const to = (p: number, q: number) => { S.vals.tp = p; S.vals.tq = q; S.eqFn = S2 => row([A("mveq", moved(S2.vals.tp, S2.vals.tq))]) }
    sk({ x0: DR[0], x1: DR[1], y0: DR[2], y1: DR[3], lines: at0(0, 0).map(l => ({ ...l, at: 0.3, dur: 1.4 })), pts: [{ ...dot("tp", 0, 0, YELLOW, 0.4, { tex: name(0, 0), side: "se" }), drag: { snap: (x, y) => [Math.max(-3, Math.min(3, Math.round(x))), Math.max(-3, Math.min(3, Math.round(y)))] } }] })(S)
    to(0, 0)
    const seen = new Set<string>()
    S.onPtDrag = (S2, _id, x, y) => {
      const G = S2.graph!, l = G.lines.find(v => v.id === "mv"), t = G.pts.find(v => v.id === "tp")
      if (l) { l.pts = at0(x, y)[0].pts; l.t0 = -99 }
      if (t) t.tex = name(x, y)
      to(x, y)
      seen.add(`${x},${y}`)
      if (seen.size >= 3) S2.got.add("played")
    }
    look(S, ["eq"])
  },
  done: S => S.got.has("played"),
  free: true, minPlay: 7, cta: "",
}
const TURN: Beat[] = [
  dragTurn,
  pickBeat("p-neg", "This turns at $(-2, -16)$. Why? Can a square ever be negative?", S => { keys(S); tpB({ curve: 0.3 })(S); show(() => row([A("a", `y = ${c(YELLOW, `(${X("x")} + 2)^2`)} - 16`)]))(S) }, {
    options: ["Yes", "No"], answer: 1,
    notes: { 0: "$(-3)^2 = 9$ and $3^2 = 9$. A square is never negative." },
  }),
  ask("p-zero", "So the smallest $(x + 2)^2$ can be is $0$. Which $x$ makes it $0$?", S => { keys(S); tpB({ curve: -99 })(S) }, {
    answer: -2, neg: true, typed: "−2",
    form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
    slips: [{ v: "2", say: "$2 + 2$ is $4$. You need $x + 2 = 0$." }],
    then: S => { tpB({ curve: -99, pts: [TP(GREEN, 0.4)] })(S); speak(S, "Then $y = 0 - 16$, so the lowest point is $(-2, -16)$.") }, wait: 5400,
    walk: [{ say: "You need $x + 2 = 0$." }, { say: "Which number plus $2$ makes $0$?" }],
  }),
  watch("p-rule", "$y = (x + a)^2 + b$ turns at $(-a, b)$. That's its *turning point*.", S => {
    keys(S); tpB({ curve: -99, pts: [TP()] })(S); show(() => row([A("a", `(x + ${c(YELLOW, "2")})^2 - ${c(PINK, "16")}`), op("e", "\\rightarrow"), A("b", `(${c(YELLOW, "-2")}, ${c(PINK, "-16")})`)]))(S)
  }, 6),
  // s25_12 Q22
  ...asked({ id: "x5", say: "A past paper question. Let's do it together.", guide: true, card: "22 (a) Write $x^2 + 4x - 12$ in the form $(x + a)^2 + b$.", kind: square("x²+4x−12", "(x+2)²[−4−12]", "(x+2)²[−16]") }),
  ...inQuestion("(b) Use your answer to part (a) to find the coordinates of the turning point of the graph of $y = x^2 + 4x - 12$.", [
    turnAt("x6", "So where does it turn?", S => { keys(S); tpB({ curve: 0.3 })(S) }, {
      at: [-2, -16], above: () => row([A("wa", "y = (x + 2)^2 - 16")]),
      walk: [{ say: "The bracket is $0$ when $x + 2 = 0$.", show: lit("wa") }, { say: "Then $y$ is the number after the bracket." }],
      then: S => { tpB({ curve: -99, pts: [TP()] })(S) },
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
    ask("x7-r1", "When $x + 2 = 4$, what is $x$?", S => { keys(S); tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0)], yt: [tk(-12)] })(S) }, {
      answer: 2, neg: true,
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "6", say: "Take $2$ away from both sides. $4 - 2$." }],
      then: S => { tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(2)] })(S) },
      walk: [{ say: "Move the $2$ across." }, { say: "So $x = 4 - 2$." }],
    }),
    ask("x7-r2", "When $x + 2 = -4$, what is $x$?", S => { keys(S); tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(2)] })(S) }, {
      answer: -6, neg: true, typed: "−6",
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−2", say: "$-4 - 2$ goes further down, to $-6$." }, { v: "6", say: "$-4 - 2$ is negative." }],
      then: S => { tpB({ pts: [TP(), dot("c", 0, -12, GREEN, 0), dot("r1", 2, 0, GREEN, 0), dot("r2", -6, 0, GREEN, 0)], yt: [tk(-12)], xt: [tk(-6), tk(2)] })(S) },
      walk: [{ say: "Move the $2$ across." }, { say: "So $x = -4 - 2$." }],
    }),
    draw("x7-draw", "Now draw the curve through all four dots.", T16, { pts: x7pts(YELLOW), yt: [tk(-12)], xt: [tk(-6), tk(2)] }, {
      thru: [{ p: [-6, 0], say: "$-6$" }, { p: [-2, -16], say: "the turning point" }, { p: [0, -12], say: "$-12$" }, { p: [2, 0], say: "$2$" }],
      notes: { flip: "$x^2$ is positive, so it's a U shape." },
      hints: ["$x^2$ is positive, so it's a U shape.", "Come down through $-6$ and turn at $(-2, -16)$.", "Go up through $-12$, then $2$."],
      yes: "The U shape earns one mark, $-12$ one, and $-6$ and $2$ two more.",
      then: { pts: x7pts(GREEN), yt: [tk(-12)], xt: [tk(-6), tk(2)] }, wait: 5200,
    }),
  ]),
  // w25_21 Q22(b)
  ...practise(
    { id: "x9", say: "Now one on your own.", ask: LINES, card: "22 (b) (i) Write $2x^2 - 4x - 3$ in the form $a(x - b)^2 + c$.", kind: square("2x²−4x−3", "2(x²−2x)−3", "2((x−1)²−1)−3", "2(x−1)²−2−3", "2(x−1)²−5") },
    { id: "x9-like", say: "Here's one like it, with new numbers.", card: "Write $3x^2 + 6x + 1$ in the form $a(x + b)^2 + c$.", kind: square("3x²+6x+1", "3(x²+2x)+1", "3((x+1)²−1)+1", "3(x+1)²−3+1", "3(x+1)²−2") },
  ),
  ...tracked("a sketch with its turning point", inQuestion("(ii) Sketch the graph of $y = 2x^2 - 4x - 3$.\nOn your sketch, label the $y$-intercept and the coordinates of the turning point.", [
    draw("x10-draw", "You found $2(x - 1)^2 - 5$. Draw its shape first.", W25, {}, {
      blank: true,
      notes: { flip: "The $2x^2$ is positive, so it's a U shape.", yint: "Put $x = 0$ in $2x^2 - 4x - 3$. That's below $O$.", turn: "$x - 1 = 0$ when $x = 1$, so it turns on the right.", roots: "It turns below the $x$-axis, so it crosses it twice.", side: "It turns at $x = 1$, with a crossing each side of $O$." },
      hints: ["The $2x^2$ is positive. What shape is that?", "$2(x - 1)^2 - 5$ turns at $(1, -5)$. Which side of $O$ is that?", "When $x = 0$, $y = -3$, so it crosses the $y$-axis below $O$."],
      yes: "The U shape earns a mark. Now label it.",
    }),
    value("x10-yi", "What is the $y$-intercept?", W25, { curve: true, yt: [Q(-3)], pts: [dot("c", 0, -3, PINK, 0)] }, "y", {
      answer: -3, slips: [{ v: "−5", say: "That's where it turns. Put $x = 0$ in the rule." }, { v: "3", say: "$0 - 0 - 3$ is $-3$." }],
      then: { curve: true, yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0)] },
      walk: [{ say: "On the $y$-axis, $x = 0$." }, { say: "In $2x^2 - 4x - 3$, everything with an $x$ becomes $0$." }],
    }),
    turnAt("x10-tp", "What is the turning point?", S => { keys(S); W25.bd({ curve: true, yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0), dot("tp", 1, -5, PINK, 0, { tex: c(PINK, "(?, ?)"), side: "s" })] })(S) }, {
      at: [1, -5], above: () => row([A("wa", "y = 2(x - 1)^2 - 5")]),
      walk: [{ say: "The bracket is $0$ when $x - 1 = 0$.", show: lit("wa") }, { say: "Then $y$ is the number after it." }],
      then: S => { W25.bd({ curve: true, yt: [tk(-3)], pts: [dot("c", 0, -3, GREEN, 0), dot("tp", 1, -5, GREEN, 0, { tex: "(1, -5)", side: "s" })] })(S); speak(S, "One mark for the shape, one for $-3$, and one for $(1, -5)$.") },
    }),
  ])),
  ...onlyAfter(["x10-draw", "x10-yi", "x10-tp"], ownQ("Sketch the graph of $y = 2(x + 2)^2 - 3$.\nOn your sketch, label the $y$-intercept and the coordinates of the turning point.", ...[
    draw("x10l-draw", "Here's one like it. Draw its shape first.", W2, {}, {
      blank: true,
      notes: { flip: "The $2$ in front is positive, so it's a U shape.", yint: "When $x = 0$, $y$ is $2 \\times 4 - 3$, above $O$.", turn: "$x + 2 = 0$ when $x = -2$, so it turns on the left.", roots: "It turns below the $x$-axis, so it crosses it twice.", side: "Both crossings are on the left of $O$." },
      hints: ["The $2$ in front is positive. What shape is that?", "It turns at $(-2, -3)$. Which side of $O$ is that?", "When $x = 0$, $y = 2 \\times 4 - 3$. Is that above $O$?"],
      yes: "That's the right shape. Now label it.",
    }),
    value("x10l-y", "What is the $y$-intercept?", W2, { curve: true, yt: [Q(5)], pts: [dot("c", 0, 5, PINK, 0)] }, "y", {
      answer: 5, above: () => row([A("wa", `y = 2(${X(0)} + 2)^2 - 3`)]), slips: [{ v: "−3", say: "That's where it turns. Put $x = 0$ in the bracket too." }, { v: "1", say: "Square the $2$ first, then double it. $2 \\times 4 - 3$." }, { v: "13", say: "Square first, then multiply by $2$. It is $2 \\times 4 - 3$." }],
      then: { curve: true, yt: [tk(5)], pts: [dot("c", 0, 5, GREEN, 0)] },
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "Square the $2$, times it by $2$, then take away $3$." }],
    }),
    turnAt("x10l-tp", "What is the turning point?", S => { keys(S); W2.bd({ curve: true, yt: [tk(5)], pts: [dot("c", 0, 5, GREEN, 0), dot("tp", -2, -3, PINK, 0, { tex: c(PINK, "(?, ?)"), side: "s" })] })(S) }, {
      at: [-2, -3], above: () => row([A("wa", "y = 2(x + 2)^2 - 3")]),
      walk: [{ say: "The bracket is $0$ when $x + 2 = 0$.", show: lit("wa") }, { say: "Then $y$ is the number after it." }],
      then: S => { W2.bd({ curve: true, yt: [tk(5)], pts: [dot("c", 0, 5, GREEN, 0), dot("tp", -2, -3, GREEN, 0, { tex: "(-2, -3)", side: "s" })] })(S) },
    }),
  ])),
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

const R2 = pic(x => 1 / x + 2, [-4, 4, -6, 7]), E23 = pic(x => 2 ** x - 3, [-4, 3, -5, 7])
const ASYM: Beat[] = [
  watch("y-name", "A line a curve gets closer and closer to, but never reaches, is an *asymptote*.", S => { keys(S); recB(0, { first: true })(S) }, 5.6),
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
  draw("y-rec-d", "Now draw $y = \\frac{1}{x} + 2$, in two pieces.", R2, { yt: [tk(2)], lines: [dash("asy", [-4, 2], [4, 2], PINK, -99)] }, {
    asy: 2, blank: true,
    notes: { short: "Draw more of that piece. It runs along both lines.", cross: "It never crosses the dashed line or the $y$-axis.", flip: "It's $\\frac{1}{x}$ moved up. On the right, start high and come down.", far: "It gets closer and closer to the dashed line." },
    hints: ["It's $\\frac{1}{x}$ moved up $2$.", "On the right, start high by the $y$-axis and flatten out above the line.", "The left piece is below the dashed line."],
    yes: "It's $\\frac{1}{x}$ moved up $2$, with its asymptote at $y = 2$.", wait: 4600,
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
  draw("y-exp-d", "Now draw $y = 2^x - 3$ through $-2$.", E23, { yt: [tk(-3), tk(-2)], pts: [dot("c", 0, -2)], lines: [dash("asy", [-4, -3], [3, -3], PINK, -99)] }, {
    asy: -3, thru: [{ p: [0, -2], say: "$-2$" }],
    notes: { cross: "It never goes below its asymptote.", far: "On the left it's nearly flat, just above the dashed line.", bent: "It starts nearly flat, then shoots up.", flip: "$2^x$ grows as $x$ grows, so it goes up on the right.", many: "It never turns back. It keeps going up." },
    hints: ["On the left it's nearly flat, just above the dashed line.", "Go through $-2$, then shoot up on the right."],
    yes: "The same shape as $2^x$, sitting on the line $y = -3$.",
    then: { yt: [tk(-3), tk(-2)], pts: [dot("c", 0, -2, GREEN, 0)], lines: [dash("asy", [-4, -3], [3, -3], PINK, -99)] }, wait: 4600,
  }),
]

// ── 6. Back to the equation ──────────────────────────────────────────────

const W23 = pic(x => (x - 2) * (x - 5), [-1, 7, -4, 12])
const w23B = (o: { at?: number } = {}) => W23.bd({ xt: [tk(2), tk(5)], pts: [dot("a", 2, 0, GREEN, 0), dot("b", 5, 0, GREEN, 0)], curve: o.at ?? 0.3 })
const S24 = pic(x => 7 + 6 * x - x * x, [-3, 9, -10, 18]), S20 = pic(x => (4 - x) * (x + 2), [-4, 6, -6, 13]), P4 = pic(x => 4 * 3 ** x, [-2, 2.6, -8, 52])
const w17 = (o: { q?: boolean } = {}) => P4.bd({ curve: 0.3, pts: [dot("p0", 0, 4, GREEN, 0, { tex: "(0, 4)", side: "nw" }), dot("p2", 2, 36, GREEN, 0, { tex: "(2, 36)", side: "w", pulse: o.q })] })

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
    askBoxes("x11-ab", "Match it with $x^2 + ax + b$. What are $a$ and $b$?", S => { keys(S); w23B({ at: -99 })(S) }, {
      n: 2, shape: "split", typed: "−7\n10", answer: -7, boxNeg: [true, true],
      check: (_S, [a, b]): Verdict => (a === -7 && b === 10 ? { v: "right" }
        : a === 10 && b === -7 ? { v: "wrong", say: "They're the other way round. $a$ is in front of $x$." }
        : a === 7 ? { v: "wrong", say: "It's $-7x$, so $a$ keeps the minus." }
        : { v: "wrong", say: "$a$ is in front of $x$, and $b$ is the number on its own." }),
      above: () => row([A("wa", `y = x^2 - 7x + 10`)]),
      form: S => row([A("al", "a"), op("ae", "="), multiBox(S, 0), A("gap", "\\;\\;"), A("bl", "b"), op("be", "="), multiBox(S, 1)]),
      walk: [{ say: "$a$ is the number in front of $x$, with its sign.", show: lit("wa") }, { say: "$b$ is the number on its own.", show: lit("wa") }],
      then: S => speak(S, "$(x - 2)(x - 5)$ earns the first mark, and the answers the other two."), wait: 4800,
    }),
  ]),
  // s24_21 Q8(b)
  ...inQuestion("8 (b) This is a sketch of the graph $y = a + bx - x^2$.\nThe graph crosses the $x$-axis at integer values of $x$.\nFind the value of $a$ and the value of $b$.", [
    ask("x14-a", "The sketch crosses the $y$-axis at $7$. So what is $a$?", S => { keys(S); S24.bd({ curve: 0.3, yt: [tk(7)] })(S) }, {
      answer: 7, neg: true, above: () => row([A("wa", `7 = a + b \\times ${X(0)} - ${X(0)}^2`)]),
      form: (_S, box) => row([A("ql", "a"), op("qe", "="), box]),
      slips: [{ v: "−7", say: "It crosses at $7$, above $O$." }],
      walk: [{ say: "On the $y$-axis, $x = 0$.", show: lit("wa") }, { say: "So only $a$ is left on the right." }],
    }),
    askBoxes("x14-x", "Which two integers does it cross at? They multiply to $-7$.", S => { keys(S); S24.bd({ curve: true, yt: [tk(7)], xt: [Q(-1), Q(7)], pts: [dot("r1", -1, 0, PINK, 0), dot("r2", 7, 0, PINK, 0)] })(S) }, {
      n: 2, shape: "split", typed: "−1\n7", answer: -1, boxNeg: [true, true],
      check: (_S, [a, b]): Verdict => ([a, b].sort((p, q) => p - q).join() === "-1,7" ? { v: "right" }
        : [a, b].sort((p, q) => p - q).join() === "-7,1" ? { v: "wrong", say: "They multiply to $-7$, but the right one is further from $O$." }
        : a * b === 7 ? { v: "wrong", say: "Those make $+7$. One of them is on the left of $O$." }
        : { v: "wrong", say: "They have to multiply to $-7$." }),
      above: () => row([A("wa", "x^2 - bx - 7 = 0")]),
      form: S => row([A("ql", X("x")), op("qe", "="), multiBox(S, 0), A("or", "\\;\\text{or}\\;"), multiBox(S, 1)]),
      walk: [{ say: "On the $x$-axis, $7 + bx - x^2 = 0$. Turn all its signs round.", show: lit("wa") }, { say: "Only $1$ and $7$ make $7$. One of them is negative." }, { say: "The crossing on the right is further from $O$." }],
      then: S => { S24.bd({ curve: true, yt: [tk(7)], xt: [tk(-1), tk(7)], pts: [dot("r1", -1, 0, GREEN, 0), dot("r2", 7, 0, GREEN, 0)] })(S) },
    }),
    ask("x14-b", "The two crossings add up to $b$. What is $b$?", S => { keys(S); S24.bd({ curve: true, yt: [tk(7)], xt: [tk(-1), tk(7)], pts: [dot("r1", -1, 0, GREEN, 0), dot("r2", 7, 0, GREEN, 0)] })(S) }, {
      answer: 6, neg: true, above: () => row([A("wa", "(x + 1)(x - 7) = x^2 - 6x - 7")]),
      form: (_S, box) => row([A("ql", "b"), op("qe", "="), box]),
      slips: [{ v: "−6", say: "$-bx$ is $-6x$, so $b$ is $6$." }, { v: "8", say: "One of them is negative. $-1 + 7$." }],
      walk: [{ say: "Match it with $x^2 - bx - 7$.", show: lit("wa") }, { say: "Add $-1$ and $7$." }],
    }),
  ]),
  // s20_22 Q7(b)
  ...tracked("reading a sketch", inQuestion("7 (b) Here is a sketch of the graph of a quadratic function.\nThe curve has a maximum point $(p, q)$.\nFind the value of $p$ and the value of $q$.", [
    askBoxes("x15", "Now one on your own. What are $p$ and $q$?", S => { keys(S); S20.bd({ curve: 0.3, yt: [tk(8)], xt: [tk(-2), tk(4)], pts: [dot("tp", 1, 9, YELLOW, 0.2, { tex: "(p, q)", side: "ne" })] })(S) }, {
      n: 2, shape: "split", typed: "1\n9", answer: 1, boxNeg: [true, true],
      check: (_S, [p, q]): Verdict => (p === 1 && q === 9 ? { v: "right" }
        : p === 9 && q === 1 ? { v: "wrong", say: "They're the other way round. $p$ is along the $x$-axis." }
        : p === 1 && q === 8 ? { v: "wrong", say: "$8$ is where $x = 0$. The top is higher than that." }
        : p === 1 && q === -9 ? { v: "wrong", say: "It turns above the $x$-axis, so $q$ is positive." }
        : p === 1 ? { v: "wrong", say: "$p$ is right. Put $x = 1$ in $(4 - x)(x + 2)$." }
        : p === 3 ? { v: "wrong", say: "Halfway between $-2$ and $4$. Half of $-2 + 4$." }
        : { v: "wrong", say: "It's the same both sides, so $p$ is halfway between $-2$ and $4$." }),
      form: S => row([A("al", "p"), op("ae", "="), multiBox(S, 0), A("gap", "\\;\\;"), A("bl", "q"), op("be", "="), multiBox(S, 1)]),
      walk: [{ say: "The curve is the same both sides, so $p$ is halfway between $-2$ and $4$." }, { say: "It crosses at $-2$ and $4$, so it's $y = (4 - x)(x + 2)$." }, { say: "Put your $p$ in place of $x$ to find $q$." }],
      then: S => { S20.bd({ curve: true, yt: [tk(8)], xt: [tk(-2), tk(4)], pts: [dot("tp", 1, 9, GREEN, 0, { tex: "(1, 9)", side: "ne" })] })(S) },
    }),
  ])),
  // w17_22 Q7(b)
  ...inQuestion("7 (b) This is a sketch of the graph of $y = pa^x$, where $a > 0$.\nThe graph passes through the points $(0, 4)$ and $(2, 36)$.\n(i) Write down the value of $p$.", [
    ask("x16-p", "At $(0, 4)$, $x = 0$. So what is $p$?", S => { keys(S); w17()(S) }, {
      answer: 4, above: () => row([A("wa", `4 = p \\times a^{${X(0)}}`)]),
      form: (_S, box) => row([A("ql", "p"), op("qe", "="), box]),
      slips: [{ v: "0", say: "$a^0$ is $1$, so $4 = p \\times 1$." }],
      walk: [{ say: "Anything to the power $0$ is $1$.", show: lit("wa") }, { say: "So $4 = p \\times 1$." }],
    }),
  ]),
  ...inQuestion("7 (b) This is a sketch of the graph of $y = pa^x$, where $a > 0$.\nThe graph passes through the points $(0, 4)$ and $(2, 36)$.\n(ii) Find the value of $a$.", [
    ask("x16-a", "Now use the other point, $(2, 36)$. What is $a$?", S => { keys(S); w17()(S) }, {
      answer: 3, neg: true, above: () => row([A("wa", `36 = 4 \\times a^{${X(2)}}`)]),
      form: (_S, box) => row([A("ql", "a"), op("qe", "="), box]),
      slips: [{ v: "9", say: "That's $a^2$. Now find $a$." }, { v: "−3", say: "The question says $a$ is more than $0$." }, { v: "4.5", say: "$a^2 = 9$. Square root it, don't halve it." }],
      walk: [{ say: "Move the $4$ across. $a^2 = 36 \\div 4$.", show: lit("wa") }, { say: "Then take the square root." }],
    }),
  ], { seen: true }),
  ...inQuestion("7 (b) This is a sketch of the graph of $y = pa^x$, where $a > 0$.\nThe graph passes through the points $(0, 4)$ and $(2, 36)$.\n(iii) The graph passes through the point $(4, q)$. Find the value of $q$.", [
    ask("x16-q", "So $y = 4 \\times 3^x$. What is $q$?", S => { keys(S); w17()(S) }, {
      answer: 324, calc: true, above: () => row([A("wa", `q = 4 \\times 3^{${X(4)}}`)]),
      form: (_S, box) => row([A("ql", "q"), op("qe", "="), box]),
      slips: [{ v: "48", say: "$3^4$ is $3 \\times 3 \\times 3 \\times 3$, not $3 \\times 4$." }, { v: "20736", say: "Work out $3^4$ first, then times it by $4$." }, { v: "81", say: "That's $3^4$. Now times it by $4$." }],
      walk: [{ say: "Put $x = 4$ in.", show: lit("wa") }, { say: "$3^4$ is $3 \\times 3 \\times 3 \\times 3$. Then times it by $4$." }],
    }),
  ], { seen: true }),
]

// ── check yourself ───────────────────────────────────────────────────────

const N3 = pic(x => 3 - x * x, [-3, 3, -5, 5]), N1 = pic(x => 1 - x * x, [-3, 3, -7, 3])
const K1 = pic(x => 0.8 * (x + 2) * (x - 1) * (x - 3), [-3, 4, -6, 8]), K2 = pic(x => 0.8 * (x + 3) * (x + 1) * (x - 2), [-4, 3, -7, 6])
const M1 = pic(x => x * x - 2 * x, [-2, 4, -3, 6]), M2 = pic(x => x * x + 2 * x, [-4, 2, -3, 6])
const FOUR = ["$y = x^2 - 2x$", "$y = 2x^2 - 2$", "$y = x^2 + 2x$", "$y = 2x^2$"]
const mark = (b: Beat, text?: string): Beat => (text ? ownQ(text, b)[0] : b)
const CHECK = checkUp("c", [
  { what: "naming a sketch",
    beat: pickBeat("c1", "Which equation is this?", S => { keys(S); M1.bd({ curve: 0.3 })(S) }, { options: FOUR, answer: 0, notes: { 1: "That crosses the $y$-axis at $-2$. This goes through $O$.", 2: "That is $0$ when $x = -2$, on the left.", 3: "That only touches the $x$-axis, at $O$." } }),
    like: pickBeat("c1-like", "One more. Which equation is this?", S => { keys(S); M2.bd({ curve: 0.3 })(S) }, { options: FOUR, answer: 2, notes: { 0: "That is $0$ when $x = 2$, on the right.", 1: "That crosses the $y$-axis at $-2$. This goes through $O$.", 3: "That only touches the $x$-axis, at $O$." } }) },
  { what: "drawing a quadratic",
    beat: mark(draw("c2", "Draw the shape.", N3, {}, { blank: true, notes: { flip: "It's $-x^2$, so it's upside down.", yint: "When $x = 0$, $y = 3$, above $O$." }, hints: ["It's $-x^2$, so which way up is it?", "When $x = 0$, $y = 3$."], yes: "Upside down, crossing at $3$." }), "Sketch the graph of $y = 3 - x^2$."),
    like: mark(draw("c2-like", "One more. Draw the shape.", N1, {}, { blank: true, notes: { flip: "It's $-x^2$, so it's upside down.", yint: "When $x = 0$, $y = 1$, above $O$." }, hints: ["It's $-x^2$, so which way up is it?", "When $x = 0$, $y = 1$."], yes: "Upside down, crossing at $1$." }), "Sketch the graph of $y = 1 - x^2$.") },
  { what: "where it crosses the $x$-axis",
    beat: mark(both("c3", "Where does it cross the $x$-axis?", pic(x => 0.7 * (x + 4) * (x - 1), [-6, 3, -6, 7]), { curve: 0.3, xt: [Q(-4), Q(1)] }, { at: [-4, 1], flip: "$x + 4$ is $0$ when $x = -4$.", walk: [{ say: "On the $x$-axis, one of the brackets is $0$." }, { say: "What makes each bracket $0$?" }] }), "This is a sketch of the graph of $y = (x + 4)(x - 1)$."),
    like: mark(both("c3-like", "One more. Where does it cross the $x$-axis?", pic(x => 0.7 * (x + 2) * (x - 5), [-4, 7, -10, 7]), { curve: 0.3, xt: [Q(-2), Q(5)] }, { at: [-2, 5], flip: "$x + 2$ is $0$ when $x = -2$.", walk: [{ say: "On the $x$-axis, one of the brackets is $0$." }, { say: "What makes each bracket $0$?" }] }), "This is a sketch of the graph of $y = (x + 2)(x - 5)$.") },
  { what: "the turning point",
    beat: mark(turnAt("c4", "Where does it turn?", S => { keys(S); pic(x => (x - 3) ** 2 + 2, [-1, 7, -2, 12]).bd({ curve: 0.3, pts: [dot("tp", 3, 2, PINK, 1.6, { tex: c(PINK, "(?, ?)"), side: "s" })] })(S) }, { at: [3, 2], walk: [{ say: "Which $x$ makes the bracket $0$?" }, { say: "Then $y$ is the number after the bracket." }] }), "This is a sketch of the graph of $y = (x - 3)^2 + 2$."),
    like: mark(turnAt("c4-like", "One more. Where does it turn?", S => { keys(S); pic(x => (x + 4) ** 2 + 1, [-8, 2, -2, 12]).bd({ curve: 0.3, pts: [dot("tp", -4, 1, PINK, 1.6, { tex: c(PINK, "(?, ?)"), side: "s" })] })(S) }, { at: [-4, 1], walk: [{ say: "Which $x$ makes the bracket $0$?" }, { say: "Then $y$ is the number after the bracket." }] }), "This is a sketch of the graph of $y = (x + 4)^2 + 1$.") },
  { what: "drawing a cubic",
    beat: mark(draw("c5", "Draw the shape.", K1, {}, { blank: true, notes: { flip: "$x \\times x \\times x$ is a positive $x^3$, so it goes up on the right.", few: "Three brackets, so it crosses the $x$-axis three times.", yint: "When $x = 0$, $2 \\times (-1) \\times (-3)$ is positive.", side: "Only $x + 2 = 0$ is on the left of $O$.", roots: "Three brackets, so it crosses the $x$-axis three times." }, hints: ["Which way does a positive $x^3$ go on the right?", "Each bracket is $0$ once. Which of those are left of $O$?"], yes: "One crossing on the left of $O$, and two on the right." }), "Sketch the graph of $y = (x + 2)(x - 1)(x - 3)$."),
    like: mark(draw("c5-like", "One more. Draw the shape.", K2, {}, { blank: true, notes: { flip: "$x \\times x \\times x$ is a positive $x^3$, so it goes up on the right.", few: "Three brackets, so it crosses the $x$-axis three times.", yint: "When $x = 0$, $3 \\times 1 \\times (-2)$ is negative.", side: "Only $x - 2 = 0$ is on the right of $O$.", roots: "Three brackets, so it crosses the $x$-axis three times." }, hints: ["Which way does a positive $x^3$ go on the right?", "Each bracket is $0$ once. Which of those are left of $O$?"], yes: "Two crossings on the left of $O$, and one on the right." }), "Sketch the graph of $y = (x + 3)(x + 1)(x - 2)$.") },
])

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
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SKETCH, ...SHAPES, ...CROSS, ...TURN, ...ASYM, ...BACK, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["k-plot", "A sketch, not a plot"],
  ["s-line", "The shapes"],
  ["a-yask", "Where it crosses the axes"],
  ["p-drag", "The turning point"],
  ["y-name", "Asymptotes"],
  ["x11-intro", "Back to the equation"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
