/**
 * Length and midpoint (3.4), on the number board's coordinate plane.
 *
 * The step from A to B (run across, rise up or down) meets at a right
 * angle, so AB is the hypotenuse: AB² = run² + rise², and the length is
 * its square root. A negative run or rise still squares to a positive
 * number (on a calculator in brackets). The midpoint is half the step from
 * A, which is the same as the mean of the x values and the mean of the y
 * values. Knowing one end and the midpoint, the same step again reaches the
 * other end.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w17_11 Q16(b) P (0, 7), Q (10, −1): N = 164 [2] (M1 (0 − 10)² + (7 − (−1))²);
 * s24_11 Q23 (a) B midpoint of AC, A (−2, 5), B (1, 3): C (4, 1) [1], (b)
 * √t: t = 13 [2] (M1 (−2 − 1)² + (5 − 3)²); w13_12 Q19(c) P (−1, 3),
 * Q (5, −1): 2√n, n = 13 [2] (C1 √52); s22_21 Q11(a) P (3, −3), Q (1, 5):
 * 8.25 [2] (M1 (3 − 1)² + (−3 − 5)²); w24_11 Q11(a) (3.5, 1) [1]; w22_12
 * Q16(a) (2, 7) [1]; w25_21 Q11(a)(ii) (−1, −2) [2] (B1 each); w17_12 Q20(c)
 * P (−3, 10), M (0, 4): Q (3, −2) [2] (C1 one coordinate); s16_12 Q14
 * midpoint (1, 2), length 10: (a) gradient 0: (−4, 2), (6, 2) [1], (b)
 * gradient 3/4: (−3, −1), (5, 5) [2].
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, type Verdict, BLUE, YELLOW, PINK } from "./scene"
import { type Beat, type Walk, look, watch, ask, askBoxes, tapGraph, dragPt, inQuestion, qIntro, withSay, stack, pw } from "./kit"
import { X, Y, nm, br, coord, named, plane, keys, open, thru, glowEq, dot, grab, lattice, along, seg, stepPts, stepAB, askCoord, coordForm, typedNum, type Pt, type Line, type Tri } from "./coord-kit"

const W = (t: string) => `\\text{${t}}`
const saved = (S: Scene, k: string, d: Vec): Vec => (S.saved[k] as Vec | undefined) ?? d
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const sq = (id: string, v: string | number, col: string) => pw(id, v, 2, { col })

// ── 1. How long is a line? ───────────────────────────────────────────────

const L = plane(-1, 9, -1, 7)
const A11 = (): Pt => dot("A", 1, 1, { tex: "A", side: "nw" })
const B54 = (): Pt => dot("B", 5, 4, { tex: "B", side: "nw" })
const ab = (o: { glow?: boolean; at?: number } = {}): Line => seg("ab", [1, 1], [5, 4], { at: o.at ?? -9, glow: o.glow, w: 3.4 })
const st = (o: Partial<Tri> = {}): Tri => stepPts("t", "A", "B", { auto: true, at: -9, ...o })
/** AB² = 4² + 3², then what it makes */
const pyth = (run: string | number, rise: string | number, more?: ENode[]): ENode =>
  row([pw("ab", "AB", 2), op("e", "="), sq("r", run, BLUE), op("p", "+"), sq("u", rise, PINK), ...(more ?? [])])
const lenRule = (): ENode => row([atom("ll", W("length")), op("le", "="), atom("lv", `\\sqrt{${X("\\text{run}")}^2 + ${Y("\\text{rise}")}^2}`)])

const LEN: Beat[] = [
  watch("l-intro", "How long is the line from $A$ to $B$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab({ at: 0.4 })] })(S) }, 3.8),
  ask("l-guess", "Make a guess. How long is $AB$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()] })(S) }, {
    answer: 5, guess: true, dec: true, typed: "6",
    form: (_S, box) => row([atom("gl", "AB"), op("ge", "\\approx"), box]),
    walk: [{ say: "Any guess is fine. Each square is $1$ across." }, { say: "Compare $AB$ with the grid squares." }],
  }),
  watch("l-step", "Under $AB$ is the step from $A$ to $B$.", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ at: 0.3 })] })(S) }, 4.4),
  watch("l-right", "The run and the rise meet at a right angle.", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S) }, 4),
  watch("l-hyp", "So $AB$ is the longest side of a right-angled triangle.", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab({ glow: true })], tris: [st({ square: true })] })(S) }, 4.4),
  watch("l-pyth", "Pythagoras' theorem gives its square.", S => {
    keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S); show(() => pyth(4, 3))(S)
  }, 4.4),
  ask("l-ab2", "So what is $AB^2$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S) }, {
    answer: 25, calc: true,
    above: () => pyth(4, 3),
    form: (_S, box) => row([pw("ab2", "AB", 2), op("e2", "="), box]),
    slips: [{ v: "7", say: "Square each one first. $4^2 = 4 \\times 4$." }, { v: "14", say: "$4^2$ is $4 \\times 4$, not $4 \\times 2$." }],
    walk: [{ say: `$${X(4)}^2 = 4 \\times 4$.`, show: glowEq("rb") }, { say: `$${Y(3)}^2 = 3 \\times 3$.`, show: glowEq("ub") }, { say: "Add the two squares." }],
  }),
  ask("l-ab", "And so how long is $AB$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S) }, {
    answer: 5, calc: true, sq: true, dec: true,
    above: () => row([pw("ab2", "AB", 2), op("e2", "="), atom("v2", "25")]),
    form: (_S, box) => row([atom("ab1", "AB"), op("e3", "="), box]),
    slips: [{ v: "25", say: "That is $AB^2$. Take its square root." }, { v: "12.5", say: "Halving is not the square root. Which number times itself makes $25$?" }],
    walk: [{ say: "$AB$ is the square root of $25$.", show: glowEq("v2") }, { say: "Which number times itself makes $25$?" }],
  }),
  watch("l-rule", "So the length is the square root of run squared plus rise squared.", S => {
    keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S); show(lenRule)(S)
  }, 5),
  dragPt("l-drag", "Now drag $B$ to a new place.", S => {
    keys(S); L({ pts: [A11(), grab("B", 5, 4, lattice(-1, 9, -1, 7, [[1, 1]]), { tex: "B", side: "nw" })], lines: [thru("ab", "A", "B", { ext: false, at: -9, w: 3.4 })], tris: [st({ square: true })], dragWant: { B: "7,3" } })(S); show(lenRule)(S)
  }, {
    check: (S, x, y, done) => {
      if (!done) return null
      if (x === 5 && y === 4) return "Move it somewhere new."
      if (x === 1 || y === 1) return "Keep it off $A$'s row and column, so it makes a step."
      S.saved.lB = [x, y]; return true
    },
    walk: [{ say: "Drag the yellow point anywhere off $A$'s row and column." }],
  }),
  {
    id: "l-yours", say: "Work out the length of your $AB$. Two decimal places is fine.",
    enter: S => {
      const [bx, by] = saved(S, "lB", [7, 3])
      const run = bx - 1, rise = by - 1, len = Math.sqrt(run * run + rise * rise)
      ask("l-yours", "", S2 => { keys(S2); L({ pts: [A11(), dot("B", bx, by, { tex: "B", side: "nw" })], lines: [{ id: "ab", pts: [[1, 1], [bx, by]], col: "#e8e6e0", at: -9, w: 3.4 }], tris: [st({ square: true })] })(S2) }, {
        answer: len, calc: true, sq: true, dec: true, typed: `√${run * run + rise * rise}`,
        accept: v => Math.abs(v - len) < 0.0051,
        above: lenRule,
        form: (_S, box) => row([atom("ab1", "AB"), op("e3", "="), box]),
        slips: [{ v: String(run * run + rise * rise), say: "That is $AB^2$. Take its square root." }],
        walk: [],
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3200,
    walk: [
      { say: "Read the run and the rise of your step.", show: S => { const [bx, by] = saved(S, "lB", [7, 3]); L({ pts: [A11(), dot("B", bx, by, { tex: "B", side: "nw" })], lines: [{ id: "ab", pts: [[1, 1], [bx, by]], col: "#e8e6e0", at: -9, w: 3.4 }], tris: [st({ square: true, lit: "both" })] })(S) } },
      { say: "Square each one and add them.", show: glowEq("lv") },
      { say: "Then take the square root of that." },
    ],
  },
]

// ── 2. Negative steps ────────────────────────────────────────────────────

const N = plane(-4, 6, -6, 5)
const An = (): Pt => dot("A", -2, 3, { tex: named("A", -2, 3), side: "ne" })
const Bn = (): Pt => dot("B", 4, -5, { tex: named("B", 4, -5), side: "e" })
const abn = (glow = false): Line => seg("ab", [-2, 3], [4, -5], { at: -9, glow, w: 3.4 })
const stn = (o: Partial<Tri> = {}): Tri => stepPts("t", "A", "B", { auto: true, at: -9, square: true, ...o })

const NEG: Beat[] = [
  watch("n-down", "This step goes down, so its rise is negative.", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn({ at: 0.3, lit: "rise" })] })(S) }, 4.6),
  watch("n-sq", `Squaring makes it positive. $(${Y(-8)})^2 = ${Y(-8)} \\times ${Y(-8)} = 64$.`, S => {
    keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn({ lit: "rise" })] })(S); show(() => pyth(6, "(-8)"))(S)
  }, 5.4),
  ask("n-ab2", "So what is $AB^2$?", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn()] })(S) }, {
    answer: 100, calc: true, neg: true,
    above: () => pyth(6, "(-8)"),
    form: (_S, box) => row([pw("ab2", "AB", 2), op("e2", "="), box]),
    slips: [{ v: "−28", say: "$(-8)^2$ is $64$, not $-64$. A negative times a negative is positive." }, { v: "28", say: "$(-8)^2$ is $64$. Add it to $36$." }],
    walk: [{ say: `$${X(6)}^2 = 36$.`, show: glowEq("rb") }, { say: `$(${Y(-8)})^2 = 64$.`, show: glowEq("ub") }, { say: "Add the two squares." }],
  }),
  ask("n-ab", "And how long is $AB$?", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn()] })(S) }, {
    answer: 10, calc: true, sq: true, dec: true,
    above: () => row([pw("ab2", "AB", 2), op("e2", "="), atom("v2", "100")]),
    form: (_S, box) => row([atom("ab1", "AB"), op("e3", "="), box]),
    slips: [{ v: "100", say: "That is $AB^2$. Take its square root." }, { v: "50", say: "Halving is not the square root. Which number times itself makes $100$?" }],
    walk: [{ say: "Take the square root of $100$.", show: glowEq("v2") }, { say: "Which number times itself makes $100$?" }],
  }),
  watch("n-calc", "On a calculator, type $(-8)^2$ with the brackets. Without them it gives $-64$.", S => {
    keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn({ lit: "rise" })] })(S); show(() => row([atom("c1", "(-8)^2 = 64"), atom("sp", "\\qquad"), atom("c2", "-8^2 = -64")]))(S)
  }, 5.4),
]

// w17_11 Q16(b): P (0, 7), Q (10, −1)
const P16 = plane(-1, 11, -2, 8)
const p16Pts = (): Pt[] => [dot("P", 0, 7, { tex: named("P", 0, 7), side: "ne" }), dot("Q", 10, -1, { tex: named("Q", 10, -1), side: "sw" })]
const p16 = (more: { tris?: Tri[] } = {}) => P16({ pts: p16Pts(), lines: [seg("pq", [0, 7], [10, -1], { at: -9 })], tris: more.tris })
const Q16B = "The coordinates of $P$ and $Q$ are $(0, 7)$ and $(10, -1)$.\n(b) The length of $PQ$ is $\\sqrt{N}$ units, where $N$ is an integer.\nFind $N$."
// s24_11 Q23(b): A (−2, 5), B (1, 3)
const S23 = plane(-4, 6, -1, 7)
const s23Pts = (more: Pt[] = []): Pt[] => [dot("A", -2, 5, { tex: named("A", -2, 5), side: "nw" }), dot("B", 1, 3, { tex: named("B", 1, 3), side: "ne" }), ...more]
const s23 = (more: { tris?: Tri[]; pts?: Pt[]; lines?: Line[]; tap?: "grid"; want?: string[] } = {}) => S23({ pts: s23Pts(more.pts), lines: [seg("ab", [-2, 5], [1, 3], { at: -9 }), ...(more.lines ?? [])], tris: more.tris, tap: more.tap, want: more.want })
const S23B = "$AB$ is a line segment joining $A (-2, 5)$ and $B (1, 3)$.\n(b) The length $AB$ is $\\sqrt{t}$.\nFind the value of $t$."
// w13_12 Q19(c): P (−1, 3), Q (5, −1)
const W19 = plane(-2, 6, -2, 4)
const w19Pts = (): Pt[] => [dot("P", -1, 3, { tex: named("P", -1, 3), side: "ne" }), dot("Q", 5, -1, { tex: named("Q", 5, -1), side: "ne" })]
const w19 = (more: { tris?: Tri[] } = {}) => W19({ pts: w19Pts(), lines: [seg("pq", [-1, 3], [5, -1], { at: -9 })], tris: more.tris })
const W19C = "$P$ is $(-1, 3)$ and $Q$ is $(5, -1)$.\n(c) Given that the length of $PQ = 2\\sqrt{n}$ units, where $n$ is an integer, find the value of $n$."
// s22_21 Q11(a): P (3, −3), Q (1, 5)
const S22 = plane(-1, 5, -4, 6)
const s22Pts = (): Pt[] => [dot("P", 3, -3, { tex: named("P", 3, -3), side: "e" }), dot("Q", 1, 5, { tex: named("Q", 1, 5), side: "ne" })]
const s22 = (more: { tris?: Tri[] } = {}) => S22({ pts: s22Pts(), lines: [seg("pq", [3, -3], [1, 5], { at: -9 })], tris: more.tris })
const S22A = "$P$ is the point $(3, -3)$ and $Q$ is the point $(1, 5)$.\n(a) Calculate the length of $PQ$."

const sqStep = (pts: () => Pt[], plane0: (x: { pts?: Pt[]; lines?: Line[]; tris?: Tri[] }) => (S: Scene) => void, line: Line, a: string, b: string, lit?: "run" | "rise" | "both"): ((S: Scene) => void) =>
  S => plane0({ pts: pts(), lines: [line], tris: [stepPts("t", a, b, { auto: true, at: -9, square: true, lit })] })(S)

const LEN_Q: Beat[] = [
  ...inQuestion(Q16B, [
    qIntro("x1-intro", S => { keys(S); p16()(S) }),
    ask("x1-n", "So what is $N$?", S => { keys(S); p16({ tris: [stepPts("t", "P", "Q", { auto: true, at: 0.3, square: true })] })(S) }, {
      answer: 164, calc: true,
      form: (_S, box) => row([atom("nl", "N"), op("ne", "="), box]),
      slips: [{ v: "36", say: "Square each one first, then add them. That is $10^2 + 8^2$." }, { v: "12.8", say: "That is the length. $N$ is the number under the square root." }, { v: "18", say: "Square each one first, then add the squares." }],
      walk: [
        { say: `The run from $P$ to $Q$ is $${X(10)}$ and the rise is $${Y(-8)}$.`, show: sqStep(p16Pts, P16, seg("pq", [0, 7], [10, -1], { at: -9 }), "P", "Q", "both") },
        { say: "$PQ^2$ is the run squared plus the rise squared.", tex: `PQ^2 = ${X(10)}^2 + (${Y(-8)})^2` },
        { say: "$N$ is that number, because $PQ = \\sqrt{N}$." },
      ],
    }),
    watch("x1-mark", "Writing $10^2 + 8^2$ earns one mark, and $164$ the other.", S => {
      keys(S); p16({ tris: [stepPts("t", "P", "Q", { auto: true, at: -9, square: true })] })(S)
      show(() => row([pw("pq", "PQ", 2), op("e", "="), sq("r", 10, BLUE), op("p", "+"), sq("u", "(-8)", PINK), op("e2", "="), atom("v", "164")]))(S)
    }, 5),
  ]),
  ...inQuestion(S23B, [
    qIntro("x2-intro", S => { keys(S); s23()(S) }),
    ask("x2-t", "Work out the value of $t$.", S => { keys(S); s23({ tris: [stepPts("t", "A", "B", { auto: true, at: 0.3, square: true })] })(S) }, {
      answer: 13, calc: true,
      form: (_S, box) => row([atom("tl", "t"), op("te", "="), box]),
      slips: [{ v: "5", say: "Square each one first, then add them." }, { v: "3.61", say: "That is the length. $t$ is the number under the square root." }, { v: "−5", say: "Square each one first. A negative squared is positive." }],
      walk: [
        { say: `The run is $${X(3)}$ and the rise is $${Y(-2)}$.`, show: sqStep(() => s23Pts(), S23, seg("ab", [-2, 5], [1, 3], { at: -9 }), "A", "B", "both") },
        { say: "Square each one and add them.", tex: `AB^2 = ${X(3)}^2 + (${Y(-2)})^2` },
      ],
    }),
  ]),
  ...inQuestion(W19C, [
    qIntro("x3-intro", S => { keys(S); w19()(S) }),
    ask("x3-sq", "First work out $PQ^2$.", S => { keys(S); w19({ tris: [stepPts("t", "P", "Q", { auto: true, at: 0.3, square: true })] })(S) }, {
      answer: 52, calc: true,
      form: (_S, box) => row([pw("pq", "PQ", 2), op("e", "="), box]),
      slips: [{ v: "20", say: "$(-4)^2$ is $16$, not $-16$." }, { v: "10", say: "Square each one first, then add them." }],
      walk: [{ say: `The run is $${X(6)}$ and the rise is $${Y(-4)}$.`, show: sqStep(w19Pts, W19, seg("pq", [-1, 3], [5, -1], { at: -9 }), "P", "Q", "both") }, { say: "Square each one and add them.", tex: `PQ^2 = ${X(6)}^2 + (${Y(-4)})^2` }],
    }),
    watch("x3-split", "So $PQ = \\sqrt{52}$. $52$ is $4 \\times 13$, and $4$ is a square.", S => {
      keys(S); w19({ tris: [stepPts("t", "P", "Q", { auto: true, at: -9, square: true })] })(S)
      show(() => stack("w", row([atom("a", "PQ"), op("e", "="), atom("b", "\\sqrt{52}")]), row([op("e2", "="), atom("c", "\\sqrt{4 \\times 13}"), op("e3", "="), atom("d", "\\sqrt{4} \\times \\sqrt{13}")])))(S)
    }, 5.6),
    ask("x3-n", "So $PQ = 2\\sqrt{n}$. What is $n$?", S => { keys(S); w19({ tris: [stepPts("t", "P", "Q", { auto: true, at: -9, square: true })] })(S) }, {
      answer: 13, calc: true,
      above: () => row([atom("a", "PQ"), op("e", "="), atom("b", "\\sqrt{4} \\times \\sqrt{13}"), op("e2", "="), atom("c", "2\\sqrt{13}")]),
      form: (_S, box) => row([atom("nl", "n"), op("ne", "="), box]),
      slips: [{ v: "52", say: "That is $PQ^2$. Take the square $4$ out first, so $\\sqrt{52} = 2\\sqrt{13}$." }, { v: "26", say: "$\\sqrt{4}$ is $2$, so the $4$ comes out as $2$. What is left inside?" }],
      walk: [{ say: "$\\sqrt{4} = 2$ comes out in front.", show: glowEq("c") }, { say: "$n$ is the number left inside the square root." }],
    }),
    watch("x3-mark", "$\\sqrt{52}$ on its own earns one mark. $n = 13$ earns both.", S => { keys(S); w19({ tris: [stepPts("t", "P", "Q", { auto: true, at: -9, square: true })] })(S); show(() => row([atom("a", "PQ"), op("e", "="), atom("b", "\\sqrt{52}"), op("e2", "="), atom("c", "2\\sqrt{13}")]))(S) }, 4.6),
  ]),
  ...inQuestion(S22A, [
    qIntro("x4-intro", S => { keys(S); s22()(S) }),
    ask("x4-len", "Calculate the length of $PQ$. Give it to $3$ significant figures.", S => { keys(S); s22({ tris: [stepPts("t", "P", "Q", { auto: true, at: 0.3, square: true })] })(S) }, {
      answer: Math.sqrt(68), calc: true, sq: true, dec: true, typed: "√68",
      check: (_S, v): Verdict => (Math.abs(v - Math.sqrt(68)) < 0.0051 ? { v: "right" } : Math.abs(v - 68) < 1e-6 ? { v: "wrong", say: "That is $PQ^2$. Take its square root." } : Math.abs(v - 8.2) < 1e-6 ? { v: "notyet", say: "Nearly. Give it to $3$ significant figures." } : { v: "wrong" }),
      form: (_S, box) => row([atom("pl", "PQ"), op("pe", "="), box]),
      walk: [
        { say: `The run is $${X(-2)}$ and the rise is $${Y(8)}$.`, show: sqStep(s22Pts, S22, seg("pq", [3, -3], [1, 5], { at: -9 }), "P", "Q", "both") },
        { say: "Square each, add them, then take the square root.", tex: `PQ = \\sqrt{(${X(-2)})^2 + ${Y(8)}^2}` },
      ],
    }),
  ]),
]

// ── 3. The midpoint ──────────────────────────────────────────────────────

const M = plane(-1, 9, -1, 7)
const Am = (): Pt => dot("A", 1, 1, { tex: named("A", 1, 1), side: "nw" })
const Bm = (): Pt => dot("B", 7, 5, { tex: named("B", 7, 5), side: "nw" })
const abm = (glow = false): Line => seg("ab", [1, 1], [7, 5], { at: -9, glow, w: 3.4 })
const Mpt = (o: { tex?: string; col?: string; ring?: string } = {}): Pt => dot("M", 4, 3, { tex: o.tex ?? "M", side: "nw", col: o.col ?? YELLOW, ring: o.ring })
const mid = (id: string, a: string, b: string, v: string, col: string) => row([atom(`${id}a`, c2(col, `\\dfrac{${a} + ${b}}{2}`)), op(`${id}e`, "="), atom(`${id}v`, c2(col, v))])
const c2 = (col: string, t: string) => (col === BLUE ? X(t) : Y(t))

const MID: Beat[] = [
  watch("m-name", "The *midpoint* of a line is the point exactly halfway along it.", S => { keys(S); M({ pts: [Am(), Bm()], lines: [abm(true)] })(S) }, 4.4),
  dragPt("m-drag", "Drag $M$ to the middle of $AB$.", S => {
    keys(S); M({ pts: [Am(), Bm(), grab("M", 2.5, 2, along([1, 1], [0.75, 0.5], 0, 8), { tex: "M", side: "nw" })], lines: [abm()], dragWant: { M: "4,3" } })(S)
  }, {
    check: (_S, x, _y, done) => (x === 4 ? true : !done ? null : x < 4 ? "That is nearer to $A$. Slide it a little towards $B$." : "That is nearer to $B$. Slide it a little towards $A$."),
    walk: [{ say: "Look for the place with the same length on each side." }],
  }),
  watch("m-full", `The step from $A$ to $B$ is $${X(6)}$ across and $${Y(4)}$ up.`, S => { keys(S); M({ pts: [Am(), Bm(), Mpt()], lines: [abm()], tris: [stepPts("t", "A", "B", { auto: true, at: 0.3 })] })(S) }, 4.6),
  watch("m-half", `Half of it is $${X(3)}$ across and $${Y(2)}$ up. That lands on $M$.`, S => { keys(S); M({ pts: [Am(), Bm(), Mpt({ ring: YELLOW })], lines: [abm()], tris: [stepPts("h", "A", "M", { auto: true, at: 0.3 })] })(S) }, 5),
  watch("m-x", `So $M$ is at $x = ${X(4)}$, halfway between $${X(1)}$ and $${X(7)}$.`, S => {
    keys(S); M({ pts: [Am(), Bm(), Mpt()], lines: [abm(), seg("dm", [4, 3], [4, 0], { col: BLUE, dash: true, at: 0.3, w: 2 })], tris: [stepPts("h", "A", "M", { auto: true, at: -9 })] })(S)
  }, 4.6),
  watch("m-mean", "Halfway between two numbers, add them and halve.", S => {
    keys(S); M({ pts: [Am(), Bm(), Mpt()], lines: [abm(), seg("dm", [4, 3], [4, 0], { col: BLUE, dash: true, at: -9, w: 2 })] })(S); show(() => row([atom("xl", "x"), op("xe", "="), mid("mx", "1", "7", "4", BLUE)]))(S)
  }, 5),
  ask("m-y", "Now its $y$. What is halfway between $1$ and $5$?", S => { keys(S); M({ pts: [Am(), Bm(), Mpt()], lines: [abm(), seg("dy", [4, 3], [0, 3], { col: PINK, dash: true, at: 0.3, w: 2 })] })(S) }, {
    answer: 3, calc: true,
    above: () => row([atom("xl", "x"), op("xe", "="), mid("mx", "1", "7", "4", BLUE)]),
    form: (_S, box) => row([atom("yl", "y"), op("ye", "="), atom("ya", Y("\\dfrac{1 + 5}{2}")), op("ye2", "="), box]),
    slips: [{ v: "2", say: "That is half the gap, $(5 - 1) \\div 2$. Add the two, then halve." }, { v: "6", say: "That is the total. Now halve it." }],
    walk: [{ say: "Add $1$ and $5$.", show: glowEq("ya") }, { say: "Then halve it." }],
  }),
  watch("m-rule", "So the midpoint is the middle $x$ and the middle $y$.", S => {
    keys(S); M({ pts: [Am(), Bm(), Mpt({ tex: named("M", 4, 3) })], lines: [abm()] })(S)
    show(() => row([atom("ml", "M"), op("me", "="), atom("mv", `\\left(${X("\\dfrac{1 + 7}{2}")}, ${Y("\\dfrac{1 + 5}{2}")}\\right)`), op("me2", "="), atom("mr", coord(4, 3))]))(S)
  }, 5.4),
  dragPt("m-drag2", "Drag $B$ to a new place.", S => {
    keys(S); M({ pts: [Am(), grab("B", 7, 5, lattice(-1, 9, -1, 7, [[1, 1]]), { tex: "B", side: "nw" })], lines: [thru("ab", "A", "B", { ext: false, at: -9, w: 3.4 })], dragWant: { B: "6,6" } })(S)
  }, {
    check: (S, x, y, done) => {
      if (!done) return null
      if (x === 7 && y === 5) return "Move it somewhere new."
      S.saved.mB = [x, y]; return true
    },
    walk: [{ say: "Drag the yellow point anywhere on the grid." }],
  }),
  {
    id: "m-yours", say: "Work out the midpoint of your $AB$.",
    enter: S => {
      const [bx, by] = saved(S, "mB", [6, 6])
      const mx = (1 + bx) / 2, my = (1 + by) / 2
      askCoord("m-yours", "", S2 => { keys(S2); M({ pts: [Am(), dot("B", bx, by, { tex: named("B", bx, by), side: "nw" })], lines: [{ id: "ab", pts: [[1, 1], [bx, by]], col: "#e8e6e0", at: -9, w: 3.4 }] })(S2) }, {
        x: mx, y: my, lead: "M", dec: true,
        slip: (a, b) => (Math.abs(a - (bx - 1) / 2) < 1e-9 && Math.abs(b - (by - 1) / 2) < 1e-9 ? "That is half the step. Add the two $x$ values and halve, then the same for $y$." : Math.abs(a - (1 + bx)) < 1e-9 && Math.abs(b - (1 + by)) < 1e-9 ? "Those are the totals. Now halve each one." : undefined),
        walk: [],
      }).enter(S)
    },
    done: S => S.input?.state === "right",
    advanceAfter: 3200,
    walk: [{ say: "Add the two $x$ values and halve." }, { say: "Then add the two $y$ values and halve." }],
  },
]

// w24_11 Q11(a): A (2, 4), B (5, −2)
const Q11 = plane(-1, 6, -3, 5)
const q11 = (more: Line[] = []) => Q11({ pts: [dot("A", 2, 4, { tex: named("A", 2, 4), side: "ne" }), dot("B", 5, -2, { tex: named("B", 5, -2), side: "e" })], lines: [seg("ab", [2, 4], [5, -2], { at: -9 }), ...more] })
const Q11A = "Point $A (2, 4)$ is joined to point $B (5, -2)$ by a straight line.\n(a) Find the coordinates of the midpoint of $AB$."
// w22_12 Q16(a): P (−2, 1), Q (6, 13)
const Q16 = plane(-3, 7, -1, 14)
const q16 = (more: Line[] = []) => Q16({ pts: [dot("P", -2, 1, { tex: named("P", -2, 1), side: "nw" }), dot("Q", 6, 13, { tex: named("Q", 6, 13), side: "w" })], lines: [seg("pq", [-2, 1], [6, 13], { at: -9 }), ...more] })
const Q16A = "$P$ is the point $(-2, 1)$ and $Q$ is the point $(6, 13)$.\n$M$ is the midpoint of the line $PQ$.\n(a) Find the coordinates of $M$."
// w25_21 Q11(a)(ii): A (−4, 3), B (2, −7)
const W11 = plane(-5, 3, -8, 4)
const w11 = (more: Line[] = []) => W11({ pts: [dot("A", -4, 3, { tex: named("A", -4, 3), side: "ne" }), dot("B", 2, -7, { tex: named("B", 2, -7), side: "e" })], lines: [seg("ab", [-4, 3], [2, -7], { at: -9 }), ...more] })
const W11A = "(a) $A$ is the point $(-4, 3)$ and $B$ is the point $(2, -7)$.\n(ii) Find the coordinates of the midpoint of the line $AB$."

const midWalk = (x1: number, x2: number, y1: number, y2: number, board: (lines: Line[]) => (S: Scene) => void): Walk => [
  { say: `Add the $x$ values, $${X(br(x1))} + ${X(br(x2))}$, and halve.`, tex: `x = ${X(`\\dfrac{${nm(x1)} + ${br(x2)}}{2}`)}`, show: board([seg("dxa", [x1, y1], [x1, 0], { col: BLUE, dash: true, at: 0, w: 2 }), seg("dxb", [x2, y2], [x2, 0], { col: BLUE, dash: true, at: 0.2, w: 2 })]) },
  { say: `Then add the $y$ values, $${Y(br(y1))} + ${Y(br(y2))}$, and halve.`, tex: `y = ${Y(`\\dfrac{${nm(y1)} + ${br(y2)}}{2}`)}`, show: board([seg("dya", [x1, y1], [0, y1], { col: PINK, dash: true, at: 0, w: 2 }), seg("dyb", [x2, y2], [0, y2], { col: PINK, dash: true, at: 0.2, w: 2 })]) },
]
const halfGap = (x1: number, x2: number, y1: number, y2: number) => (a: number, b: number) =>
  (Math.abs(a - (x2 - x1) / 2) < 1e-9 && Math.abs(b - (y2 - y1) / 2) < 1e-9) || (Math.abs(a - (x1 - x2) / 2) < 1e-9 && Math.abs(b - (y1 - y2) / 2) < 1e-9)
    ? "That is half the step. Add the two $x$ values and halve, then the same for $y$." : Math.abs(a - (x1 + x2)) < 1e-9 && Math.abs(b - (y1 + y2)) < 1e-9 ? "Those are the totals. Now halve each one." : undefined

const MID_Q: Beat[] = [
  ...inQuestion(Q11A, [
    qIntro("x5-intro", S => { keys(S); q11()(S) }),
    askCoord("x5-m", "Find the midpoint of $AB$.", S => { keys(S); q11()(S) }, { x: 3.5, y: 1, dec: true, slip: halfGap(2, 5, 4, -2), walk: midWalk(2, 5, 4, -2, l => q11(l)) }),
  ]),
  ...inQuestion(Q16A, [
    qIntro("x6-intro", S => { keys(S); q16()(S) }),
    askCoord("x6-m", "Find the coordinates of $M$.", S => { keys(S); q16()(S) }, { x: 2, y: 7, lead: "M", dec: true, slip: halfGap(-2, 6, 1, 13), walk: midWalk(-2, 6, 1, 13, l => q16(l)) }),
  ]),
  ...inQuestion(W11A, [
    qIntro("x7-intro", S => { keys(S); w11()(S) }),
    askCoord("x7-m", "Find the coordinates of the midpoint of $AB$.", S => { keys(S); w11()(S) }, { x: -1, y: -2, dec: true, slip: halfGap(-4, 2, 3, -7), walk: midWalk(-4, 2, 3, -7, l => w11(l)) }),
    watch("x7-mark", "Each coordinate earns one mark.", S => { keys(S); W11({ pts: [dot("A", -4, 3, { tex: named("A", -4, 3), side: "ne" }), dot("B", 2, -7, { tex: named("B", 2, -7), side: "e" }), dot("M", -1, -2, { tex: named("M", -1, -2), side: "e", col: YELLOW })], lines: [seg("ab", [-4, 3], [2, -7], { at: -9 })] })(S) }, 3.8),
  ]),
]

// ── 4. The other end ─────────────────────────────────────────────────────

// w17_12 Q20(c): P (−3, 10), M (0, 4), Q unknown
const W20 = plane(-4, 4, -3, 11)
const w20Pts = (more: Pt[] = []): Pt[] => [dot("P", -3, 10, { tex: named("P", -3, 10), side: "nw" }), dot("M", 0, 4, { tex: named("M", 0, 4), side: "sw" }), ...more]
const W20C = "The coordinates of $P$ and $M$ are $(-3, 10)$ and $(0, 4)$.\n(c) $M$ is the midpoint of $PQ$.\nFind the coordinates of $Q$."
// s24_11 Q23(a): A (−2, 5), B (1, 3), B the midpoint of AC
const S23A = "$AB$ is a line segment joining $A (-2, 5)$ and $B (1, 3)$.\n(a) $B$ is the midpoint of the line segment $AC$.\nFind the coordinates of $C$."
// s16_12 Q14: midpoint (1, 2), length 10
const S16 = plane(-5, 7, -2, 6)
const S16A = "The coordinates of the midpoint of the line $AB$ are $(1, 2)$.\nThe length of the line $AB$ is $10$ units.\n(a) If the gradient of $AB$ is $0$, find the coordinates of $A$ and $B$."
const S16B = "The coordinates of the midpoint of the line $AB$ are $(1, 2)$.\nThe length of the line $AB$ is $10$ units.\n(b) If the gradient of $AB$ is $\\dfrac{3}{4}$, find the coordinates of $A$ and $B$."
const m12 = (o: { ring?: string } = {}): Pt => dot("M", 1, 2, { tex: "M", side: "nw", col: YELLOW, ring: o.ring })
/** the first end typed may be either end; the second must be the other one */
const endAsk = (id: string, text: string, board0: (S: Scene) => void, ends: [Vec, Vec], first: boolean, walk: Walk): Beat => askBoxes(id, text, board0, {
  n: 2, shape: "split", typed: `${typedNum(ends[first ? 0 : 1][0])}\n${typedNum(ends[first ? 0 : 1][1])}`, answer: ends[first ? 0 : 1][0], boxNeg: [true, true],
  check: (S, [a, b]): Verdict => {
    const i = ends.findIndex(e => e[0] === a && e[1] === b)
    if (i < 0) return { v: "wrong", say: "That is not one of the ends. Each end is the same step from $M$, one each way." }
    if (first) { S.saved.end1 = i; return { v: "right" } }
    return i === ((S.saved.end1 as number | undefined) ?? 0) ? { v: "wrong", say: "You have found that end already. Go the same step the other way from $M$." } : { v: "right" }
  },
  form: S => coordForm(S, first ? "A" : "B"), walk,
})

const END_Q: Beat[] = [
  watch("b-intro", "Sometimes we know one end and the midpoint. Where is the other end?", S => { keys(S); W20({ pts: w20Pts([dot("Q", 3, -2, { tex: "?", col: PINK, ring: PINK })]), lines: [seg("pm", [-3, 10], [0, 4], { at: 0.3 })] })(S) }, 5),
  ...inQuestion(W20C, [
    qIntro("x8-intro", S => { keys(S); W20({ pts: w20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })] })(S) }),
    watch("x8-step", `From $P$ to $M$ is $${X(3)}$ across and $${Y(6)}$ down.`, S => { keys(S); W20({ pts: w20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepPts("t", "P", "M", { auto: true, at: 0.3 })] })(S) }, 5),
    tapGraph("x8-tap", "$M$ is halfway, so the same step again reaches $Q$. Tap where it lands.", S => { keys(S); W20({ pts: w20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepPts("t", "P", "M", { auto: true, at: -9 })], tap: "grid", want: ["3,-2"] })(S) }, {
      check: (_S, h) => (h.x === 3 && h.y === -2 ? true : h.x === -6 && h.y === 16 ? "That goes back the other way. Carry on past $M$." : `From $M$, go $${X(3)}$ across and $${Y(6)}$ down.`),
      then: S => { W20({ pts: w20Pts([dot("Q", 3, -2, { tex: "Q", side: "e", col: YELLOW })]), lines: [seg("pq", [-3, 10], [3, -2], { at: -9 })], tris: [stepPts("t", "P", "M", { auto: true, at: -9 }), stepPts("t2", "M", "Q", { auto: true, at: 0 })] })(S) },
      walk: [{ say: `From $M$, go $${X(3)}$ across.` }, { say: `Then $${Y(6)}$ down.` }],
    }),
    askCoord("x8-q", "So what are the coordinates of $Q$?", S => { keys(S); W20({ pts: w20Pts([dot("Q", 3, -2, { tex: "Q", side: "e", col: YELLOW, ring: YELLOW })]), lines: [seg("pq", [-3, 10], [3, -2], { at: -9 })], tris: [stepPts("t", "P", "M", { auto: true, at: -9 }), stepPts("t2", "M", "Q", { auto: true, at: -9 })] })(S) }, {
      x: 3, y: -2, lead: "Q",
      slip: (a, b) => (a === -1.5 && b === 7 ? "That is the middle of $PM$. $Q$ is past $M$." : undefined),
      walk: [{ say: `$M$ is at $(0, 4)$. Add the same step, $${X(3)}$ across.`, show: S => { W20({ pts: w20Pts([dot("Q", 3, -2, { tex: "Q", side: "e", col: YELLOW })]), lines: [seg("pq", [-3, 10], [3, -2], { at: -9 })], tris: [stepPts("t2", "M", "Q", { auto: true, at: -9, lit: "run" })] })(S) } }, { say: `And $${Y(6)}$ down from $4$.`, show: S => { W20({ pts: w20Pts([dot("Q", 3, -2, { tex: "Q", side: "e", col: YELLOW })]), lines: [seg("pq", [-3, 10], [3, -2], { at: -9 })], tris: [stepPts("t2", "M", "Q", { auto: true, at: -9, lit: "rise" })] })(S) } }],
    }),
    watch("x8-mark", "One right coordinate earns one mark. Both earn two.", S => { keys(S); W20({ pts: w20Pts([dot("Q", 3, -2, { tex: named("Q", 3, -2), side: "e", col: YELLOW })]), lines: [seg("pq", [-3, 10], [3, -2], { at: -9 })] })(S) }, 3.8),
  ]),
  ...inQuestion(S23A, [
    qIntro("x9-intro", S => { keys(S); s23()(S) }),
    askCoord("x9-c", "Find the coordinates of $C$.", S => { keys(S); s23({ tris: [stepPts("t", "A", "B", { auto: true, at: 0.3 })] })(S) }, {
      x: 4, y: 1, lead: "C",
      slip: (a, b) => (a === -0.5 && b === 4 ? "That is the midpoint of $AB$. Here $B$ is the midpoint, so $C$ is past $B$." : undefined),
      walk: [{ say: `From $A$ to $B$ is $${X(3)}$ across and $${Y(2)}$ down.`, show: S => { s23({ tris: [stepPts("t", "A", "B", { auto: true, at: -9, lit: "both" })] })(S) } }, { say: "Do the same step again from $B$.", show: S => { s23({ tris: [stepPts("t", "A", "B", { auto: true, at: -9 }), stepAB("t2", [1, 3], [4, 1], { at: 0, lit: "both" })] })(S) } }],
      then: S => { s23({ pts: [dot("C", 4, 1, { tex: "C", side: "e", col: YELLOW })], lines: [seg("bc", [1, 3], [4, 1], { at: 0 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) },
    }),
  ]),
  ...inQuestion(S16A, [
    qIntro("x10-intro", S => { keys(S); S16({ pts: [m12()] })(S) }),
    watch("x10-half", "The line is $10$ long, so each end is $5$ from $M$.", S => { keys(S); S16({ pts: [m12({ ring: YELLOW })], lines: [seg("h", [-4, 2], [6, 2], { at: 0.4, col: "#7a7875", dash: true })] })(S) }, 4.6),
    endAsk("x10-a", "A gradient of $0$ means flat. Find one end.", S => { keys(S); S16({ pts: [m12()], lines: [seg("h", [-4, 2], [6, 2], { at: -9, col: "#7a7875", dash: true })] })(S) }, [[-4, 2], [6, 2]], true,
      [{ say: "Flat means the $y$ stays at $2$." }, { say: "Go $5$ across from $M$, either way." }]),
    endAsk("x10-b", "And the other end?", S => { keys(S); S16({ pts: [m12()], lines: [seg("h", [-4, 2], [6, 2], { at: -9, col: "#7a7875", dash: true })] })(S) }, [[-4, 2], [6, 2]], false,
      [{ say: "Go $5$ from $M$ the other way." }]),
  ]),
  ...inQuestion(S16B, [
    qIntro("x11-intro", S => { keys(S); S16({ pts: [m12()] })(S) }),
    watch("x11-mean", `A gradient of $\\frac{3}{4}$ is $${Y(3)}$ up for every $${X(4)}$ across.`, S => { keys(S); S16({ pts: [m12()], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: 0.3 })] })(S) }, 4.8),
    ask("x11-len", "How long is a step of $4$ across and $3$ up?", S => { keys(S); S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: 0.2, w: 3.2 })], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: -9, square: true })] })(S) }, {
      answer: 5, calc: true, sq: true, dec: true,
      form: (_S, box) => row([atom("ll", W("length")), op("le", "="), box]),
      slips: [{ v: "25", say: "That is the length squared. Take its square root." }, { v: "7", say: "Square each one first, then add them." }],
      walk: [{ say: "Square the run and the rise, and add them.", tex: `${X(4)}^2 + ${Y(3)}^2 = 25` }, { say: "Then take the square root." }],
    }),
    watch("x11-five", "That is exactly $5$, the distance from $M$ to each end.", S => { keys(S); S16({ pts: [m12({ ring: YELLOW })], lines: [seg("sl", [1, 2], [5, 5], { at: -9, w: 3.2, glow: true })], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: -9 })] })(S) }, 4.6),
    endAsk("x11-a", "So find one end of the line.", S => { keys(S); S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: -9, w: 3.2 })], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: -9 })] })(S) }, [[5, 5], [-3, -1]], true,
      [{ say: `From $M$, $${X(4)}$ across and $${Y(3)}$ up.` }, { say: "Add them to $M$'s coordinates." }]),
    endAsk("x11-b", "And the other end?", S => { keys(S); S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: -9, w: 3.2 }), seg("sl2", [1, 2], [-3, -1], { at: 0.2, w: 3.2, dash: true })] })(S) }, [[5, 5], [-3, -1]], false,
      [{ say: `Go the other way from $M$, $${X(4)}$ back and $${Y(3)}$ down.` }, { say: "Take them from $M$'s coordinates." }]),
    watch("x11-done", "Both ends are $5$ from $M$, so $AB$ is $10$ long.", S => { keys(S); S16({ pts: [m12(), dot("A", -3, -1, { tex: named("A", -3, -1), side: "s" }), dot("B", 5, 5, { tex: named("B", 5, 5), side: "nw" })], lines: [seg("ab", [-3, -1], [5, 5], { at: 0.2, w: 3.2, glow: true })] })(S) }, 4.6),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the length comes from Pythagoras, and the midpoint is half the step.",
    enter: S => {
      open(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          `The length of a line is $\\sqrt{${X("\\text{run}")}^2 + ${Y("\\text{rise}")}^2}$.`,
          "A negative run or rise still makes a positive square.",
          "The midpoint is the middle $x$ and the middle $y$. Add the two values and halve.",
          "From one end to the midpoint is half the line. The same step again reaches the other end.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...LEN, ...NEG, ...LEN_Q, ...MID, ...MID_Q, ...END_Q, ...END]

const PARTS: [string, string][] = [
  ["l-intro", "The length of a line"],
  ["n-down", "Negative steps"],
  ["m-name", "The midpoint"],
  ["b-intro", "The other end"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
