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
import { type Beat, type Walk, look, watch, ask, askBoxes, tapGraph, dragPt, inQuestion, qIntro, pickBeat, withSay, pw } from "./kit"
import { asked, checkUp, lookBack, pictured } from "./open-kit"
import { speak } from "./openboard"
import { lengthKind } from "./openlen"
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
  ask("l-guess", "How long is the line $AB$? Make a guess.", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab({ at: 0.4 })] })(S) }, {
    answer: 5, guess: true, dec: true, typed: "6",
    form: (_S, box) => row([atom("gl", "AB"), op("ge", "\\approx"), box]),
    walk: [{ say: "Any guess is fine. Each square is $1$ across." }, { say: "Compare $AB$ with the grid squares." }],
  }),
  tapGraph("l-step", "Go across from $A$ until you are under $B$. Tap that place.", S => { open(S); L({ pts: [A11(), B54()], lines: [ab()], tap: "grid", want: ["5,1"] })(S) }, {
    check: (_S, h) => (h.x === 5 && h.y === 1 ? true : h.x === 5 ? "That is under $B$, but it isn't level with $A$." : h.y === 1 ? "You are level with $A$. Go on until $B$ is straight above." : "Start at $A$ and go straight across."),
    then: S => { L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ at: 0.1, square: true })] })(S); speak(S, "There is a right angle here. So $AB$ is the *longest* side of a right-angled triangle.") },
    walk: [{ say: "$A$ is at height $1$, so stay at height $1$." }, { say: "$B$ is $5$ across, so stop at $5$." }],
    wait: 5200,
  }),
  pickBeat("l-pyth", "Which of these gives $AB^2$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab({ glow: true })], tris: [st({ square: true })] })(S) }, {
    options: ["$4^2 + 3^2$", "$(4 + 3)^2$", "$4 + 3$"], answer: 0,
    notes: { 1: "Square each side on its own, then add.", 2: "That is the way round by the corner. $AB$ is shorter." },
    then: S => { L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S); show(() => pyth(4, 3))(S) },
    rightNote: "Yes, by *Pythagoras*. The longest side squared is the other two squared and added.", after: 4800,
  }),
  ask("l-ab2", "So what is $AB^2$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S) }, {
    answer: 25, calc: true,
    above: () => pyth(4, 3),
    form: (_S, box) => row([pw("ab2", "AB", 2), op("e2", "="), box]),
    slips: [{ v: "7", say: "Square each one first. $4^2 = 4 \\times 4$." }, { v: "14", say: "$4^2$ is $4 \\times 4$, not $4 \\times 2$." }],
    walk: [{ say: `$${X(4)}^2 = 4 \\times 4$.`, show: glowEq("rb") }, { say: `$${Y(3)}^2 = 3 \\times 3$.`, show: glowEq("ub") }, { say: "Add the two squares." }],
  }),
  ask("l-ab", "So how long is $AB$?", S => { keys(S); L({ pts: [A11(), B54()], lines: [ab()], tris: [st({ square: true })] })(S) }, {
    answer: 5, calc: true, sq: true, dec: true,
    above: () => row([pw("ab2", "AB", 2), op("e2", "="), atom("v2", "25")]),
    form: (_S, box) => row([atom("ab1", "AB"), op("e3", "="), box]),
    slips: [{ v: "25", say: "That is $AB^2$. Take its square root." }, { v: "12.5", say: "Halving is not the square root. Which number times itself makes $25$?" }],
    walk: [{ say: "$AB$ is the square root of $25$.", show: glowEq("v2") }, { say: "Which number times itself makes $25$?" }],
  }),
  dragPt("l-drag", "This works for any line. Drag $B$ to a new place.", S => {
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
  ask("n-down", "This line goes down. What is its rise?", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn({ at: 0.3, lit: "rise", auto: false })] })(S) }, {
    answer: -8, neg: true, calc: true,
    form: (_S, box) => row([atom("ru", Y("\\text{rise}")), op("re", "="), box]),
    slips: [{ v: "8", say: "It goes down, so the rise is negative." }, { v: "−2", say: "$A$ is at $3$ and $B$ is at $-5$. How far down is that?" }, { v: "−5", say: "That is where $B$ is. How far down is it from $A$?" }],
    walk: [{ say: `Start at $A$, at height $${Y(3)}$.` }, { say: `Count down to $B$, at height $${Y(-5)}$.` }],
    then: S => N({ pts: [An(), Bn()], lines: [abn()], tris: [stn({ lit: "rise" })] })(S),
  }),
  ask("n-sq", "What is $(-8)^2$?", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn({ lit: "rise" })] })(S) }, {
    answer: 64, neg: true, calc: true,
    above: () => pyth(6, "(-8)"),
    form: (_S, box) => row([atom("sq", `(${Y(-8)})^2`), op("se", "="), box]),
    slips: [{ v: "−64", say: "It is $-8 \\times -8$. Two negatives multiply to a positive." }, { v: "16", say: "That is $8 \\times 2$. Squaring is $-8 \\times -8$." }, { v: "−16", say: "That is $-8 \\times 2$. Squaring is $-8 \\times -8$." }],
    walk: [{ say: `It means $${Y(-8)} \\times ${Y(-8)}$.` }],
    then: S => speak(S, "A negative step still has a *positive* square."), wait: 3600,
  }),
  ask("n-ab2", "So what is $AB^2$?", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn()] })(S) }, {
    answer: 100, calc: true, neg: true,
    above: () => pyth(6, "(-8)"),
    form: (_S, box) => row([pw("ab2", "AB", 2), op("e2", "="), box]),
    slips: [{ v: "−28", say: "$(-8)^2$ is $64$, not $-64$. A negative times a negative is positive." }, { v: "28", say: "$(-8)^2$ is $64$. Add it to $36$." }],
    walk: [{ say: `$${X(6)}^2 = 36$.`, show: glowEq("rb") }, { say: `$(${Y(-8)})^2 = 64$.`, show: glowEq("ub") }, { say: "Add the two squares." }],
  }),
  ask("n-ab", "So how long is $AB$?", S => { keys(S); N({ pts: [An(), Bn()], lines: [abn()], tris: [stn()] })(S) }, {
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
    ask("x1-n", "The step is drawn for you. What is $N$?", S => { keys(S); p16({ tris: [stepPts("t", "P", "Q", { auto: true, at: 0.3, square: true })] })(S) }, {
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
    qIntro("x2-intro", S => { keys(S); s23()(S) }, { say: "This one on your own. Read it first." }),
    ask("x2-t", "Work out the value of $t$.", S => { keys(S); s23()(S) }, {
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
    ask("x3-sq", "First work out $PQ^2$.", S => { keys(S); w19()(S) }, {
      answer: 52, calc: true,
      form: (_S, box) => row([pw("pq", "PQ", 2), op("e", "="), box]),
      slips: [{ v: "20", say: "$(-4)^2$ is $16$, not $-16$." }, { v: "10", say: "Square each one first, then add them." }],
      walk: [{ say: `The run is $${X(6)}$ and the rise is $${Y(-4)}$.`, show: sqStep(w19Pts, W19, seg("pq", [-1, 3], [5, -1], { at: -9 }), "P", "Q", "both") }, { say: "Square each one and add them.", tex: `PQ^2 = ${X(6)}^2 + (${Y(-4)})^2` }],
    }),
    pickBeat("x3-split", "So $PQ = \\sqrt{52}$. Which way of splitting $52$ has a square number in it?", S => { keys(S); w19()(S); show(() => row([atom("a", "PQ"), op("e", "="), atom("b", "\\sqrt{52}")]))(S) }, {
      options: ["$4 \\times 13$", "$2 \\times 26$"], answer: 0, notes: { 1: "Neither $2$ nor $26$ is a square number." },
      then: S => show(() => row([atom("a", "PQ"), op("e2", "="), atom("c", "\\sqrt{4 \\times 13}"), op("e3", "="), atom("d", "\\sqrt{4} \\times \\sqrt{13}")]))(S),
      rightNote: "Yes, $4$ is a square, so its root comes out as a whole number.", after: 4200,
    }),
    ask("x3-n", "So $PQ = 2\\sqrt{n}$. What is $n$?", S => { keys(S); w19({ tris: [stepPts("t", "P", "Q", { auto: true, at: -9, square: true })] })(S) }, {
      answer: 13, calc: true,
      above: () => row([atom("a", "PQ"), op("e", "="), atom("b", "\\sqrt{4} \\times \\sqrt{13}"), op("e2", "="), atom("c", "2\\sqrt{13}")]),
      form: (_S, box) => row([atom("nl", "n"), op("ne", "="), box]),
      slips: [{ v: "52", say: "That is $PQ^2$. Take the square $4$ out first, so $\\sqrt{52} = 2\\sqrt{13}$." }, { v: "26", say: "$\\sqrt{4}$ is $2$, so the $4$ comes out as $2$. What is left inside?" }],
      walk: [{ say: "$\\sqrt{4} = 2$ comes out in front.", show: glowEq("c") }, { say: "$n$ is the number left inside the square root." }],
    }),
    watch("x3-mark", "$\\sqrt{52}$ on its own earns one mark. $n = 13$ earns both.", S => { keys(S); w19({ tris: [stepPts("t", "P", "Q", { auto: true, at: -9, square: true })] })(S); show(() => row([atom("a", "PQ"), op("e", "="), atom("b", "\\sqrt{52}"), op("e2", "="), atom("c", "2\\sqrt{13}")]))(S) }, 4.6),
  ]),
  ...asked({
    id: "x4", read: "This one on your own. Read it first.", say: "Write your working.", ask: "Give it to $3$ significant figures.", card: S22A, scene: S => s22()(S),
    kind: lengthKind({ a: ["P", [3, -3]], b: ["Q", [1, 5]] }),
  }),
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
  dragPt("m-drag", "The *midpoint* of $AB$ is halfway along it. Drag $M$ there.", S => {
    keys(S); M({ pts: [Am(), Bm(), grab("M", 2.5, 2, along([1, 1], [0.75, 0.5], 0, 8), { tex: "M", side: "nw" })], lines: [abm()], dragWant: { M: "4,3" } })(S)
  }, {
    check: (_S, x, _y, done) => (x === 4 ? true : !done ? null : x < 4 ? "That is nearer to $A$. Slide it a little towards $B$." : "That is nearer to $B$. Slide it a little towards $A$."),
    walk: [{ say: "Look for the place with the same length on each side." }],
  }),
  ask("m-x", "What number is halfway between $1$ and $7$?", S => {
    keys(S); M({ pts: [Am(), Bm(), Mpt()], lines: [abm(), seg("dm", [4, 3], [4, 0], { col: BLUE, dash: true, at: 0.3, w: 2 })] })(S)
  }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("xl", "x"), op("xe", "="), box]),
    slips: [{ v: "3", say: "It is $3$ from each of them. Start at $1$ and add that on." }, { v: "8", say: "That is the total. Now halve it." }, { v: "3.5", say: "That is half of $7$. Halfway starts from $1$, not from $0$." }],
    walk: [{ say: "Look where the dashed line from $M$ meets the $x$-axis." }],
    then: S => { show(() => row([atom("xl", "x"), op("xe", "="), mid("mx", "1", "7", "4", BLUE)]))(S); speak(S, "To get halfway, *add* the two numbers and *halve*.") },
    wait: 4600,
  }),
  ask("m-y", "Now its $y$. What is halfway between $1$ and $5$?", S => { keys(S); M({ pts: [Am(), Bm(), Mpt()], lines: [abm(), seg("dy", [4, 3], [0, 3], { col: PINK, dash: true, at: 0.3, w: 2 })] })(S) }, {
    answer: 3, calc: true,
    above: () => row([atom("xl", "x"), op("xe", "="), mid("mx", "1", "7", "4", BLUE)]),
    form: (_S, box) => row([atom("yl", "y"), op("ye", "="), atom("ya", Y("\\dfrac{1 + 5}{2}")), op("ye2", "="), box]),
    slips: [{ v: "2", say: "That is half the gap, $(5 - 1) \\div 2$. Add the two, then halve." }, { v: "6", say: "That is the total. Now halve it." }],
    walk: [{ say: "Add $1$ and $5$.", show: glowEq("ya") }, { say: "Then halve it." }],
    then: S => {
      M({ pts: [Am(), Bm(), Mpt({ tex: named("M", 4, 3) })], lines: [abm()] })(S)
      show(() => row([atom("ml", "M"), op("me", "="), atom("mv", `\\left(${X("\\dfrac{1 + 7}{2}")}, ${Y("\\dfrac{1 + 5}{2}")}\\right)`), op("me2", "="), atom("mr", coord(4, 3))]))(S)
      speak(S, "So the midpoint is the middle $x$ and the middle $y$.")
    },
    wait: 4800,
  }),
  dragPt("m-drag2", "Now drag $B$ to a new place.", S => {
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
    qIntro("x6-intro", S => { keys(S); q16()(S) }, { say: "Here is another. Read it first." }),
    askCoord("x6-m", "Find the coordinates of $M$.", S => { keys(S); q16()(S) }, { x: 2, y: 7, lead: "M", dec: true, slip: halfGap(-2, 6, 1, 13), walk: midWalk(-2, 6, 1, 13, l => q16(l)) }),
  ]),
  ...inQuestion(W11A, [
    qIntro("x7-intro", S => { keys(S); w11()(S) }, { say: "One more. Watch the negatives." }),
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
  ...inQuestion(W20C, [
    qIntro("x8-intro", S => { keys(S); W20({ pts: w20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })] })(S) }),
    tapGraph("x8-tap", "$M$ is halfway along $PQ$. Tap where $Q$ is.", S => { keys(S); W20({ pts: w20Pts(), lines: [seg("pm", [-3, 10], [0, 4], { at: -9 })], tris: [stepPts("t", "P", "M", { auto: true, at: 0.3 })], tap: "grid", want: ["3,-2"] })(S) }, {
      check: (_S, h) => (h.x === 3 && h.y === -2 ? true : h.x === -6 && h.y === 16 ? "That goes back the other way. Carry on past $M$." : "$Q$ is as far from $M$ as $P$ is, on the other side."),
      then: S => { W20({ pts: w20Pts([dot("Q", 3, -2, { tex: "Q", side: "e", col: YELLOW })]), lines: [seg("pq", [-3, 10], [3, -2], { at: -9 })], tris: [stepPts("t", "P", "M", { auto: true, at: -9 }), stepPts("t2", "M", "Q", { auto: true, at: 0 })] })(S); speak(S, "From $M$, the *same step* again reaches the other end.") },
      wait: 4600,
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
    qIntro("x9-intro", S => { keys(S); s23()(S) }, { say: "This one on your own. Read it first." }),
    askCoord("x9-c", "Find the coordinates of $C$.", S => { keys(S); s23()(S) }, {
      x: 4, y: 1, lead: "C",
      slip: (a, b) => (a === -0.5 && b === 4 ? "That is the midpoint of $AB$. Here $B$ is the midpoint, so $C$ is past $B$." : undefined),
      walk: [{ say: `From $A$ to $B$ is $${X(3)}$ across and $${Y(2)}$ down.`, show: S => { s23({ tris: [stepPts("t", "A", "B", { auto: true, at: 0, lit: "both" })] })(S) } }, { say: "Do the same step again from $B$.", show: S => { s23({ tris: [stepPts("t", "A", "B", { auto: true, at: -9 }), stepAB("t2", [1, 3], [4, 1], { at: 0, lit: "both" })] })(S) } }],
      then: S => { s23({ pts: [dot("C", 4, 1, { tex: "C", side: "e", col: YELLOW })], lines: [seg("bc", [1, 3], [4, 1], { at: 0 })], tris: [stepPts("t", "A", "B", { auto: true, at: -9 })] })(S) },
    }),
  ]),
  ...inQuestion(S16A, [
    qIntro("x10-intro", S => { keys(S); S16({ pts: [m12()] })(S) }),
    ask("x10-half", "The line is $10$ long. How far is each end from $M$?", S => { keys(S); S16({ pts: [m12({ ring: YELLOW })] })(S) }, {
      answer: 5, calc: true,
      form: (_S, box) => row([atom("ma", "MA"), op("me", "="), box]),
      slips: [{ v: "10", say: "That is the whole line. $M$ is halfway along it." }],
      walk: [{ say: "$M$ is the midpoint, so it is halfway." }],
    }),
    endAsk("x10-a", "A gradient of $0$ means flat. Find one end.", S => { keys(S); S16({ pts: [m12()], lines: [seg("h", [-4, 2], [6, 2], { at: -9, col: "#7a7875", dash: true })] })(S) }, [[-4, 2], [6, 2]], true,
      [{ say: "Flat means the $y$ stays at $2$." }, { say: "Go $5$ across from $M$, either way." }]),
    endAsk("x10-b", "Now find the other end of the line.", S => { keys(S); S16({ pts: [m12()], lines: [seg("h", [-4, 2], [6, 2], { at: -9, col: "#7a7875", dash: true })] })(S) }, [[-4, 2], [6, 2]], false,
      [{ say: "Go $5$ from $M$ the other way." }]),
  ]),
  ...inQuestion(S16B, [
    qIntro("x11-intro", S => { keys(S); S16({ pts: [m12()] })(S) }, { say: "Now part (b) of the same question. Read it first." }),
    tapGraph("x11-mean", "The gradient is $\\frac{3}{4}$. Move $4$ right from $M$. Tap where the line is.", S => { open(S); S16({ pts: [m12()], tap: "grid", want: ["5,5"] })(S) }, {
      check: (_S, h) => (h.x === 5 && h.y === 5 ? true : h.x === 4 && h.y === 6 ? "That is $3$ across and $4$ up. The rise goes on top." : h.x === 5 ? `From $M$, go $${Y(3)}$ up for those $${X(4)}$ across.` : "Go $4$ across from $M$ first. It is at $x = 1$."),
      then: S => S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: 0.6, w: 3.2 })], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: 0.1 })] })(S),
      walk: [{ say: "The gradient is the rise over the run." }, { say: `So it goes $${Y(3)}$ up for $${X(4)}$ across.` }],
    }),
    ask("x11-len", "How long is this step from $M$?", S => { keys(S); S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: -9, w: 3.2 })], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: -9, square: true })] })(S) }, {
      answer: 5, calc: true, sq: true, dec: true,
      form: (_S, box) => row([atom("ll", W("length")), op("le", "="), box]),
      slips: [{ v: "25", say: "That is the length squared. Take its square root." }, { v: "7", say: "Square each one first, then add them." }],
      walk: [{ say: "Square the run and the rise, and add them.", tex: `${X(4)}^2 + ${Y(3)}^2 = 25` }, { say: "Then take the square root." }],
      then: S => speak(S, "That is exactly $5$, so this step ends at one end of the line."), wait: 4200,
    }),
    endAsk("x11-a", "So find one end of the line.", S => { keys(S); S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: -9, w: 3.2 })], tris: [stepAB("s", [1, 2], [5, 5], { runTex: "4", riseTex: "3", at: -9 })] })(S) }, [[5, 5], [-3, -1]], true,
      [{ say: `From $M$, $${X(4)}$ across and $${Y(3)}$ up.` }, { say: "Add them to $M$'s coordinates." }]),
    endAsk("x11-b", "Now find the other end of the line.", S => { keys(S); S16({ pts: [m12()], lines: [seg("sl", [1, 2], [5, 5], { at: -9, w: 3.2 }), seg("sl2", [1, 2], [-3, -1], { at: 0.2, w: 3.2, dash: true })] })(S) }, [[5, 5], [-3, -1]], false,
      [{ say: `Go the other way from $M$, $${X(4)}$ back and $${Y(3)}$ down.` }, { say: "Take them from $M$'s coordinates." }]),
    watch("x11-done", "Both ends are $5$ from $M$, so $AB$ is $10$ long.", S => { keys(S); S16({ pts: [m12(), dot("A", -3, -1, { tex: named("A", -3, -1), side: "s" }), dot("B", 5, 5, { tex: named("B", 5, 5), side: "nw" })], lines: [seg("ab", [-3, -1], [5, 5], { at: 0.2, w: 3.2, glow: true })] })(S) }, 4.6),
  ]),
]

// ── the check ────────────────────────────────────────────────────────────

type End = [string, number, number]
const ends2 = (P: ReturnType<typeof plane>, [a, ax, ay]: End, [b, bx, by]: End, tris: Tri[] = []) => P({
  pts: [dot(a, ax, ay, { tex: named(a, ax, ay), side: ay > by ? "ne" : "nw" }), dot(b, bx, by, { tex: named(b, bx, by), side: "e" })], lines: [seg("l", [ax, ay], [bx, by], { at: 0.3 })], tris,
})
const words = ([a, ax, ay]: End, [b, bx, by]: End) => `$${a}$ is the point $(${ax}, ${ay})$ and $${b}$ is the point $(${bx}, ${by})$.`
/** The number under the square root of a length. */
const under = (id: string, P: ReturnType<typeof plane>, a: End, b: End): Beat => {
  const w = b[1] - a[1], h = b[2] - a[2]
  return ask(id, "What is $N$?", S => { keys(S); ends2(P, a, b)(S) }, {
    answer: w * w + h * h, calc: true,
    form: (_S, box) => row([atom("nl", "N"), op("ne", "="), box]),
    slips: [{ v: String(Math.abs(w) + Math.abs(h)), say: "Square each one first, then add them." }, { v: Math.hypot(w, h).toFixed(2), say: "That is the length. $N$ is the number under the square root." }, { v: String(Math.abs(w * w - h * h)), say: "Add the two squares." }],
    walk: [
      { say: `The run is $${X(w)}$ and the rise is $${Y(h)}$.`, show: ends2(P, a, b, [stepPts("t", a[0], b[0], { auto: true, at: 0, square: true, lit: "both" })]) },
      { say: "Square each one and add them.", tex: `${a[0]}${b[0]}^2 = ${X(br(w))}^2 + ${Y(br(h))}^2` },
    ],
  })
}
const midOf = (id: string, P: ReturnType<typeof plane>, a: End, b: End): Beat =>
  askCoord(id, `Find the midpoint of $${a[0]}${b[0]}$.`, S => { keys(S); ends2(P, a, b)(S) }, {
    x: (a[1] + b[1]) / 2, y: (a[2] + b[2]) / 2, dec: true, slip: halfGap(a[1], b[1], a[2], b[2]),
    walk: [{ say: `Add the $x$ values, $${X(br(a[1]))} + ${X(br(b[1]))}$, and halve.` }, { say: `Then add the $y$ values, $${Y(br(a[2]))} + ${Y(br(b[2]))}$, and halve.` }],
  })
/** One end and the midpoint are given. */
const endOf = (id: string, P: ReturnType<typeof plane>, a: End, m: End): Beat => {
  const w = m[1] - a[1], h = m[2] - a[2]
  return askCoord(id, "Find the coordinates of $B$.", S => { keys(S); ends2(P, a, m)(S) }, {
    x: m[1] + w, y: m[2] + h, lead: "B", dec: true,
    slip: (x, y) => (x === (a[1] + m[1]) / 2 && y === (a[2] + m[2]) / 2 ? "That is the middle of $AM$. $B$ is past $M$." : x === w && y === h ? "That is the step from $A$ to $M$. Add it on to $M$." : undefined),
    walk: [
      { say: `From $A$ to $M$ is $${X(w)}$ across and $${Y(Math.abs(h))}$ ${h < 0 ? "down" : "up"}.`, show: ends2(P, a, m, [stepPts("t", a[0], m[0], { auto: true, at: 0, lit: "both" })]) },
      { say: "Do the same step again from $M$." },
    ],
  })
}

const CHECK = checkUp("c", [
  {
    id: "c1", what: "the length of a line", say: "", made: true, card: `${words(["A", -1, 2], ["B", 7, 8])}\nCalculate the length of $AB$.`, scene: ends2(plane(-2, 9, -1, 9), ["A", -1, 2], ["B", 7, 8]),
    kind: lengthKind({ a: ["A", [-1, 2]], b: ["B", [7, 8]] }),
    like: { id: "c1-like", say: "One more like it.", card: `${words(["A", -3, 6], ["B", 9, 1])}\nCalculate the length of $AB$.`, scene: ends2(plane(-4, 10, -1, 8), ["A", -3, 6], ["B", 9, 1]), kind: lengthKind({ a: ["A", [-3, 6]], b: ["B", [9, 1]] }) },
  },
  pictured("the number under the root",
    [`${words(["P", 2, -1], ["Q", 5, 6])}\nThe length of $PQ$ is $\\sqrt{N}$.`, under("c2", plane(-1, 8, -2, 7), ["P", 2, -1], ["Q", 5, 6])],
    [`${words(["P", -3, 4], ["Q", 1, -1])}\nThe length of $PQ$ is $\\sqrt{N}$.`, under("c2-like", plane(-4, 5, -2, 6), ["P", -3, 4], ["Q", 1, -1])]),
  pictured("the midpoint",
    [words(["A", -3, 8], ["B", 5, 2]), midOf("c3", plane(-4, 8, -1, 10), ["A", -3, 8], ["B", 5, 2])],
    [words(["A", 4, -1], ["B", -2, -6]), midOf("c3-like", plane(-3, 8, -7, 1), ["A", 4, -1], ["B", -2, -6])]),
  pictured("the other end of a line",
    ["$A$ is the point $(1, 5)$.\n$M(4, 3)$ is the midpoint of $AB$.", endOf("c4", plane(-1, 9, -1, 7), ["A", 1, 5], ["M", 4, 3])],
    ["$A$ is the point $(-2, -1)$.\n$M(1, 3)$ is the midpoint of $AB$.", endOf("c4-like", plane(-3, 6, -2, 8), ["A", -2, -1], ["M", 1, 3])]),
  {
    id: "c5", what: "a length to 3 significant figures", say: "", made: true, card: `${words(["P", 0, 3], ["Q", 6, -2])}\nCalculate the length of $PQ$.\nGive your answer to $3$ significant figures.`, scene: ends2(plane(-1, 8, -3, 5), ["P", 0, 3], ["Q", 6, -2]),
    kind: lengthKind({ a: ["P", [0, 3]], b: ["Q", [6, -2]] }),
    like: { id: "c5-like", say: "One more like it.", card: `${words(["P", -4, 1], ["Q", 3, 5])}\nCalculate the length of $PQ$.\nGive your answer to $3$ significant figures.`, scene: ends2(plane(-5, 5, -1, 7), ["P", -4, 1], ["Q", 3, 5]), kind: lengthKind({ a: ["P", [-4, 1]], b: ["Q", [3, 5]] }) },
  },
])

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
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...LEN, ...NEG, ...LEN_Q, ...MID, ...MID_Q, ...END_Q, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["l-guess", "The length of a line"],
  ["n-down", "Negative steps"],
  ["m-drag", "The midpoint"],
  ["x8-intro", "The other end"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
