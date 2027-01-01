/**
 * Quadratic equations (2.5), on the number board.
 *
 * By hand first, in every part. Two numbers that multiply to make 0: the
 * student finds pairs, and one number is always 0. Then a point slid along
 * y = (x − 2)(x − 5) until its height is 0, which happens in two places, one
 * for each bracket; and later until it is 10, where neither bracket says
 * anything. A number that makes x² and 4x the same, and the other one that
 * does, which dividing by x would have lost. A strip cut in half and carried
 * round a square until only a corner is missing. After each of these come
 * exam questions on the open board in the student's own lines: the first of a
 * sort together, the rest alone, with one like it for a student who slipped.
 * The formula is one key; its a, b and c wait for the numbers. Then equations
 * made from words and a figure. Last, five questions to check themselves.
 * Every question has the same keypad, so it gives nothing away.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): w25_11 Q24 (a) 30/x, (b), (c) 6, −5; w24_21 Q10(d) 12, −6;
 * w23_22 Q4(c) 7, −3; w19_11 Q11(b) 0, 3/5; s19_11 Q23 1.5, −6; w17_22 Q5(b)
 * 1.5, −4; w19_22 Q4(d) 3, −1.25; s21_12 Q21 (x + 5)² − 19, −5 ± √19; w22_11
 * Q22 a = −3, b = −16, then 7, −1; w25_12 Q22(a) (x + 2)² − 16; s19_21 Q4(c)
 * 0.59, −2.26; s20_22 Q5(b) 2.79, −4.29; s20_21 Q3(c) 0.24, −0.84; s19_22
 * Q5(c) y = 5, 10 cm by 8 cm. The check: s18_11 Q24(b) 6, −5/7; w23_12
 * Q22(b)(i) 0, 3; s19_12 Q14(a) (x − 3.5)² − 7.25; w18_22 Q3(c) 2.43, 1.23;
 * s21_21 Q3(e)(i) 6; for one more like each, w25_12 Q22(c) 8, 6/7, s25_22
 * 5.45, 0.55 and w23_22 Q8(a).
 *
 * Colours: x blue, the strip yellow, the missing corner pink; in the formula
 * a yellow, b orange and c pink; green only when right.
 */

import { applyParts } from "../chapter"
import { type ELine, type ENode, atom, eqSlow, frac, lines, op, row } from "../equation"
import { type Vec } from "../geometry"
import { type Scene, type Verdict, BLUE, ORANGE, PINK, YELLOW, c, later, resetBeat } from "./scene"
import { type Beat, ask, askAlg, askBoxes, crossBeat, ghost, inQuestion, lit, look, multiBox, pickBeat, qIntro, room, roomCol, stack, watch, withSay } from "./kit"
import { askRoots, bothBeat, carryBeat, formulaAsk, slideBeat, squareKeys, squareUp, zeroBeats } from "./quad-byhand"
import { twoBr } from "./algrow"
import { twoBracketMistakes } from "./poly"
import { fig, figLit } from "./fig"
import { type Q, asked, checkUp, lookBack, oneMore, practise, solve } from "./open-kit"
import { type Solve, solveKind } from "./opensolve"
import { exprKind } from "./openexpr"
import { type Words, wordsKind } from "./openwords"
import type { Hint } from "./openkind"
import { speak } from "./openboard"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const LIKE = "Here's one like it, with new numbers.", MORE = "Here's another past paper question like it."
const LINES = "Write each new line, as you would on paper."
const TOGETHER = "A past paper question. Let's do it together."
const keys = (S: Scene) => { resetBeat(S); room(S, true, 3, 3, true) }
/** The first frame of a question done together. */
const intro = (id: string, line: () => ENode, say = TOGETHER) => qIntro(id, S => { keys(S); S.eqFn = line }, { say })
/** Something on the left of = 0. */
const zero = (p: string, l: ENode) => row([l, op(`${p}e`, "="), atom(`${p}z`, "0")])
/** Two brackets, and what each has to make: what the student looks at for each answer. */
const EACH = (p: string) => [
  { say: "What makes the first bracket $0$?", show: lit(`${p}l1`, `${p}a0`, `${p}as1`, `${p}a1`, `${p}r1`) },
  { say: "And what makes the second one $0$?", show: lit(`${p}l2`, `${p}b0`, `${p}bs1`, `${p}b1`, `${p}r2`) },
]
/** One pad for them all. */
const PAD = ["x²", "±", "sqrt", "∨"]
const quad = (eq: string, model: string[], more: Partial<Solve> = {}) => solveKind({ eq, u: "x", model, ops: PAD, ...more })
const square = (from: string, ...model: string[]) => exprKind({ from, form: "square", model, ops: ["÷"] })
const words = (W: Words) => wordsKind({ ops: ["x²", "∨"], ...W })
const line = (l: ENode | null, id: string, r: ENode | null): ELine => ({ l, eq: op(id, "="), r })
const none = (id: string, room = "x"): ELine => ({ l: ghost(room, `${id}l`), eq: op(id, "\\phantom{=}"), r: null })
/** What part (a) made goes into the student's line for part (b): it is theirs already, so they don't write it again. */
const partA = (was: string, right: string, wrong: { t: string; say: string }[], start: string): Hint => ({ k: "pick", say: `What did you get for $${was}$ in part (a)?`, right: `$${right}$`, wrong, yes: "Yes, so use it here.", end: "It's in your line now. Press the arrow.", start })

// ── 1. Two answers ───────────────────────────────────────────────────────

const which = (x: number) => (x === 2 ? "first" : "second")
const TWO: Beat[] = [
  ...zeroBeats({ ids: ["tz-make", "tz-can"], make: "Type two numbers that multiply to make $0$.", again: "Yes. Now find a different pair.", end: "Each time, one of the numbers is $0$.", can: "Can you make $0$ if neither number is $0$?" }),
  slideBeat("tz-slide", "Slide the point until $(x - 2)(x - 5)$ is $0$.", {
    p: 2, q: 5, to: 0, from: 4, view: [-1, 8, -4, 12],
    first: x => `At $x = ${x}$, the ${which(x)} bracket is $0$. Find the other place.`,
    end: x => `At $x = ${x}$, the ${which(x)} bracket is $0$. So there are two answers.`,
  }),
  solve({ id: "tz-ask", say: "Now solve $(x - 3)(x + 4) = 0$ the same way.", guide: true, kind: quad("(x−3)(x+4)=0", ["x=3∨x=−4"]) }),
]

// ── 2. Solving by factorising ────────────────────────────────────────────

const X1Q = () => zero("q", atom("q", "x^2 - x - 30"))
const FACT: Beat[] = [
  ...inQuestion("(c) Solve the equation $x^2 - x - 30 = 0$.", [
    intro("x1-intro", X1Q),
    pickBeat("x1-pair", "Which two numbers multiply to $-30$ and add to $-1$?", S => { keys(S); S.eqFn = X1Q; look(S, ["eq"]) }, {
      options: ["$-6$ and $5$", "$6$ and $-5$", "$-30$ and $1$"], answer: 0,
      notes: { 1: "They multiply to $-30$, but they add to $1$.", 2: "They multiply to $-30$, but they add to $-29$." },
    }),
    askAlg("x1-fac", "So write it as two brackets.", S => { keys(S) }, {
      target: "(x−6)(x+5)", vars: ["x"], form: "factorised",
      form2: (_S, box) => stack("w", X1Q(), zero("b", box)),
      slips: [{ v: "(x+6)(x−5)", say: "Those add to $1$. Check the two signs." }],
      walk: [{ say: "The two numbers are $-6$ and $5$. Each goes in a bracket with $x$.", show: lit("q") }, { say: "Keep the sign of each one.", show: lit("be") }],
    }),
    askRoots("x1-roots", "So what are the two answers?", S => { keys(S) }, {
      roots: [6, -5], from: ["x - 6", "x + 5"], above: () => zero("b", row(twoBr("b", ["x", "−6"], ["x", "+5"]))), walk: EACH("b"),
    }),
  ]),
  ...practise(
    { id: "x2", say: "Now one on your own.", ask: LINES, card: "(d) Solve by factorisation $x^2 - 6x - 72 = 0$.", kind: quad("x²−6x−72=0", ["(x−12)(x+6)=0", "x=12∨x=−6"], { brackets: true }) },
    { id: "x2-like", say: MORE, card: "(c) Solve by factorisation.\n$x^2 - 4x - 21 = 0$", kind: quad("x²−4x−21=0", ["(x−7)(x+3)=0", "x=7∨x=−3"], { brackets: true }) },
  ),
]

// ── 3. No number on its own ──────────────────────────────────────────────

const X = (id: string, tex: string) => atom(id, tex, { col: BLUE })
/** A number of x's: the number in chalk, its x blue. */
const N = (id: string, n: string, x: string) => atom(id, `${n}${c(BLUE, x)}`)
const TAKE_OUT: Beat[] = [
  bothBeat("tw-find", "Find a number that makes $x^2$ and $4x$ the same.", { k: 4, again: v => `Yes, both are $${v * v}$. There's one more number.`, end: "So $x^2 = 4x$ has two answers, $0$ and $4$." }),
  pickBeat("tw-lost", "Divide both sides by $x$, and you get $x = 4$. Which answer is lost?", S => {
    alone(S)
    S.vals.on = 0
    S.eqFn = S2 => {
      const k = S2.vals.on ?? 0
      return lines([
        line(X("a1", "x^2"), "ae", N("a2", "4", "x")),
        k > 1 ? line(row([X("b1", "x^2"), op("b2", "-"), N("b3", "4", "x")]), "be", atom("b4", "0")) : k ? line(X("d1", "x"), "de", atom("d2", "4")) : none("g1"),
        // (as wide as the widest line to come, so the lines stay where they are)
        k > 2 ? line(row([X("c1", "x"), atom("c2", `(${c(BLUE, "x")} - 4)`)], 0.02), "ce", atom("c3", "0")) : none("g2", "x(x - 4)"),
      ], 0, 0)
    }
    later(S, 1.4, S2 => { S2.vals.on = Math.max(1, S2.vals.on) })
  }, {
    options: ["$x = 0$", "$x = 4$", "Neither"], answer: 0,
    notes: { 1: "That's the one you still have.", 2: "$0$ made both sides the same too." },
    then: S => { S.vals.on = 2; eqSlow(S.eq, 0.7, 0.1, true); later(S, 1.5, S2 => { S2.vals.on = 3 }) },
    rightNote: "So never divide by $x$. Take it out instead.", after: 5600,
  }),
  ...practise(
    { id: "x3", say: "Now a past paper question.", ask: LINES, card: "(b) Solve the equation $5x^2 - 3x = 0$.", kind: quad("5x²−3x=0", ["x(5x−3)=0", "x=0∨x=0.6"]) },
    { id: "x3-like", say: LIKE, card: "Solve $2x^2 + 7x = 0$.", kind: quad("2x²+7x=0", ["x(2x+7)=0", "x=0∨x=−3.5"]) },
  ),
]

// ── 4. When one side isn't 0 ─────────────────────────────────────────────

const X4Q = () => row([...twoBr("q", ["2x", "+1"], ["x", "+4"]), op("qe", "="), atom("q22", "22")])
const X4L = (k: number) => (k ? row([atom("r1", "2x^2 + 9x"), op("r4s", "+"), atom("r4", "4"), op("r22s", "-"), atom("r22", "22"), op("re", "="), atom("rz", "0")]) : row([atom("r1", "2x^2 + 9x"), op("r4s", "+"), atom("r4", "4"), op("re", "="), atom("r22", "22")]))
const X4S = () => zero("p", atom("p1", "2x^2 + 9x - 18"))
const ZERO: Beat[] = [
  slideBeat("tn-slide", "Now slide until $(x - 2)(x - 5)$ is $10$.", {
    p: 2, q: 5, to: 10, from: 4, view: [-1, 8, -4, 12],
    first: x => `Yes, $${x === 0 ? "-2 \\times (-5)" : "5 \\times 2"}$ is $10$. Find the other place.`,
    end: () => "Neither bracket is $10$. That only works with $0$.",
  }),
  ...inQuestion("Solve the equation $(2x + 1)(x + 4) = 22$.", [
    intro("x4-intro", X4Q),
    pickBeat("x4-why", "Can you solve it from these two brackets?", S => { keys(S); S.eqFn = X4Q; look(S, ["eq"]) }, {
      options: ["No, they don't make $0$", "Yes, put each one equal to $22$"], answer: 0,
      notes: { 1: "Then they would multiply to $484$, not $22$." }, rightNote: "Right. So first multiply them out.",
    }),
    askAlg("x4-exp", "Multiply out the brackets.", S => { keys(S) }, {
      target: "2x²+9x+4", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["2x", "1"], ["x", "4"]),
      form2: (_S, box) => stack("w", X4Q(), row([box, op("re", "="), atom("r22", "22")])),
      walk: [{ say: "The $2x$ times both terms, then the $1$ times both.", show: lit("qa0", "qas1", "qa1", "qb0", "qbs1", "qb1") }, { say: "Put the like terms together.", show: lit("re") }],
    }),
    crossBeat("x4-zero", "One side has to be $0$. Drag the $22$ across.", S => { keys(S); S.eqFn = () => X4L(0); look(S, ["eq"]) }, {
      ids: ["r22"], label: "22", options: ["$-22$", "$+22$", "$\\div 22$"], answer: 0, eqId: "re", notes: { 1: "Moving across does the opposite.", 2: "The $22$ is added, so it is taken away." },
      then: S => { S.eqFn = () => X4L(1) },
    }),
    ask("x4-sum", "Put the numbers together.", S => { keys(S) }, {
      answer: -18, neg: true, calc: true,
      form: (_S, box) => stack("w", X4L(1), row([atom("p1", "2x^2 + 9x"), box, op("pe", "="), atom("pz", "0")])),
      slips: [{ v: "18", say: "$4 - 22$ goes below zero." }, { v: "26", say: "The $22$ is taken away." }, { v: "−26", say: "It's $4$ and then take away $22$." }],
      walk: [{ say: "The numbers are $4$ and $-22$.", show: lit("r4", "r22s", "r22") }, { say: "Type what they make, with its sign.", show: lit("pe") }],
    }),
    pickBeat("x4-pair", "$2 \\times (-18)$ is $-36$. Which two multiply to that and add to $9$?", S => { keys(S); S.eqFn = X4S; look(S, ["eq"]) }, {
      options: ["$12$ and $-3$", "$-12$ and $3$", "$9$ and $-4$"], answer: 0,
      notes: { 1: "They multiply to $-36$, but they add to $-9$.", 2: "They multiply to $-36$, but they add to $5$." }, rightNote: "So the $9x$ splits into $12x$ and $-3x$.", after: 3800,
    }),
    askAlg("x4-fac", "Take out what each pair shares, then write two brackets.", S => { keys(S) }, {
      target: "(2x−3)(x+6)", vars: ["x"], form: "factorised",
      form2: (_S, box) => stack("w", zero("s", row([atom("s1", "2x^2 + 12x"), op("s2", "-"), atom("s3", "3x"), op("s4", "-"), atom("s5", "18")])), zero("b", box)),
      walk: [{ say: "The first pair is $2x(x + 6)$.", show: lit("s1") }, { say: "The second pair is $-3(x + 6)$.", show: lit("s2", "s3", "s4", "s5") }, { say: "Both have $x + 6$, so that's one bracket.", show: lit("be") }],
    }),
    askRoots("x4-roots", "So what are the two answers?", S => { keys(S) }, {
      roots: [1.5, -6], from: ["2x - 3", "x + 6"], above: () => zero("b", row(twoBr("b", ["2x", "−3"], ["x", "+6"]))), walk: EACH("b"),
    }),
  ]),
  ...practise(
    { id: "x5", say: "Now one on your own.", ask: LINES, card: "(b) Solve $2x(x + 1) = 3(4 - x)$.", kind: quad("2x(x+1)=3(4−x)", ["2x²+2x=[12−3x]", "2x²+5x−12=0", "(2x−3)(x+4)=0", "x=1.5∨x=−4"]) },
    { id: "x5-like", say: MORE, card: "(d) Solve $5(x + 3) = 2x(2x - 1)$.\nShow your working.", kind: quad("5(x+3)=2x(2x−1)", ["5x+15=[4x²−2x]", "0=4x²−7x−15", "(4x+5)(x−3)=0", "x=−1.25∨x=3"]) },
  ),
]

// ── 5. Completing the square ─────────────────────────────────────────────

const SQ7 = "(a) $x^2 - 6x - 7 = (x + a)^2 + b$\nFind the value of $a$ and the value of $b$."
const X6Q = () => row([X("q1", "x^2"), op("q1s", "+"), N("q2", "10", "x"), op("q3s", "+"), atom("q3", "6")])
/** (x + 5)² − 19 = 0, a step further each time. */
const X6L = (k: number) => {
  const sq = atom("u1", `(${c(BLUE, "x")} + 5)^2`), e = op("ue", "="), root = atom("ur", "\\pm\\sqrt{19}")
  return k === 0 ? row([sq, op("u19s", "-"), atom("u19", "19"), e, atom("uz", "0")]) : k === 1 ? row([sq, e, atom("u19", "19")])
    : k === 2 ? row([X("vx", "x"), op("v5s", "+"), atom("v5", "5"), e, root]) : row([X("vx", "x"), e, op("v5s", "-"), atom("v5", "5"), root])
}
const SQUARE: Beat[] = [
  watch("cs-pic", "Here is $x^2 + 6x$ as areas. The strip is $6$ wide.", S => { alone(S); squareUp(S, 6, "strip"); look(S, []) }, 5.4),
  ask("cs-half", "Cut the strip in half. How wide is each half?", squareKeys(6, "strip"), {
    answer: 3, calc: true, lead: "\\text{width}",
    slips: [{ v: "6", say: "That's the whole strip. Cut it in half." }, { v: "12", say: "That's double. Cut the $6$ in half." }],
    walk: [{ say: "The whole strip is $6$ wide.", show: S => figLit(S, "strip", ["tn"]) }, { say: "Two equal halves share it.", show: S => figLit(S, "strip") }],
    then: S => { figLit(S, null); squareUp(S, 6, "cut") },
  }),
  carryBeat("cs-move", "Drag the loose half under the square.", { n: 6, end: "Now it's nearly a square, $x + 3$ each way." }),
  ask("cs-corner", "Only a corner is missing. What is its area?", squareKeys(6, "under"), {
    answer: 9, calc: true, lead: "\\text{area}",
    slips: [{ v: "3", say: "That's one side of it. Find its area." }, { v: "6", say: "That's $3 + 3$. An area is length times width." }, { v: "12", say: "That's all the way round it. Find its area." }],
    walk: [{ say: "The corner is as wide as the yellow half.", show: S => figLit(S, "gone", ["ta"], PINK) }, { say: "It's as high as that too.", show: S => figLit(S, "gone", ["lh"], PINK) }],
    then: S => { figLit(S, null); squareUp(S, 6, "whole", true); speak(S, "Now it's a whole square, $(x + 3)^2$.") }, wait: 3800,
  }),
  ask("cs-take", "So $x^2 + 6x$ is $(x + 3)^2$ take away what?", squareKeys(6, "whole"), {
    answer: 9, calc: true,
    form: (_S, box) => row([X("q1", "x^2"), op("q2", "+"), N("q3", "6", "x"), op("qe", "="), atom("sq", `(${c(BLUE, "x")} + 3)^2`), op("qm", "-"), box]),
    slips: [{ v: "3", say: "That's one side of the corner. Take off its area." }, { v: "6", say: "Look at what is extra. It's the pink corner." }],
    walk: [{ say: "The blue and yellow parts make $x^2 + 6x$.", show: S => figLit(S, "sq") }, { say: "The pink corner is the extra part.", show: S => figLit(S, "corner", [], PINK) }],
    then: S => { figLit(S, null); speak(S, "That's called completing the square.") }, wait: 4200,
  }),
  ...inQuestion("(a) Write $x^2 + 10x + 6$ in the form $(x + a)^2 + b$.", [
    intro("x6a-intro", X6Q),
    ask("x6a-half", "Cut the $10x$ strip in half. What goes in the bracket?", S => { keys(S) }, {
      answer: 5, calc: true,
      form: (_S, box) => stack("w", X6Q(), row([atom("s1", `(${c(BLUE, "x")}`), op("s1p", "+"), box, atom("s2", ")^2")])),
      slips: [{ v: "10", say: "That's the whole strip. Cut it in half." }, { v: "25", say: "That's the corner. The bracket has half of $10$." }, { v: "20", say: "That's double. Cut the $10$ in half." }],
      walk: [{ say: "The strip is $10$ wide.", show: lit("q2") }, { say: "Half of it goes on each side of the square.", show: lit("s1") }],
    }),
    ask("x6a-corner", "That square has an extra corner. How much do you take away?", S => { keys(S) }, {
      answer: 25, calc: true,
      form: (_S, box) => stack("w", X6Q(), row([atom("s1", `(${c(BLUE, "x")} + 5)^2`), op("s3", "-"), box, op("s5", "+"), atom("s6", "6")])),
      slips: [{ v: "5", say: "That's one side of the corner. Take off its area." }, { v: "10", say: "That's $5 + 5$. The corner is $5$ by $5$." }],
      walk: [{ say: "The corner is $5$ wide and $5$ high.", show: lit("s1") }, { say: "Take off its area.", show: lit("s3") }],
    }),
    ask("x6a-b", "The $+6$ was there all along. Put the two numbers together.", S => { keys(S) }, {
      answer: -19, neg: true, calc: true,
      form: (_S, box) => stack("w", row([atom("s1", `(${c(BLUE, "x")} + 5)^2`), op("s3", "-"), atom("s4", "25"), op("s5", "+"), atom("s6", "6")]), row([atom("t1", `(${c(BLUE, "x")} + 5)^2`), box])),
      slips: [{ v: "19", say: "$-25 + 6$ is below zero." }, { v: "−31", say: "It's $-25$ and then add $6$." }, { v: "31", say: "The $25$ is taken away." }],
      walk: [{ say: "The numbers are $-25$ and $+6$.", show: lit("s3", "s4", "s5", "s6") }, { say: "Type what they make, with its sign.", show: lit("t1") }],
    }),
  ]),
  ...inQuestion("(b) Use your answer to part (a) to solve $x^2 + 10x + 6 = 0$.\nGive your answer in the form $p \\pm \\sqrt{q}$.", [
    intro("x6b-intro", () => X6L(0), "Now part (b). Put your answer to part (a) in."),
    crossBeat("x6b-a", "Drag the $-19$ across.", S => { keys(S); S.eqFn = () => X6L(0); look(S, ["eq"]) }, {
      ids: ["u19", "u19s"], label: "-19", options: ["$+19$", "$-19$", "$\\div 19$"], answer: 0, eqId: "ue", notes: { 1: "Moving across does the opposite.", 2: "The $19$ is taken away, so it is added." },
      then: S => { S.eqFn = () => X6L(1) },
    }),
    pickBeat("x6b-b", "Now undo the square. What comes next?", S => { keys(S); S.eqFn = () => X6L(1); look(S, ["eq"]) }, {
      options: ["$x + 5 = \\pm\\sqrt{19}$", "$x + 5 = \\sqrt{19}$", "$x + 5 = 9.5$"], answer: 0,
      notes: { 1: "$-\\sqrt{19}$ squared is $19$ as well, so there are two answers.", 2: "That's half of $19$. A square is undone by a square root." },
      then: S => { S.eqFn = () => X6L(2) },
    }),
    crossBeat("x6b-c", "Last, drag the $+5$ across.", S => { keys(S); S.eqFn = () => X6L(2); look(S, ["eq"]) }, {
      ids: ["v5", "v5s"], label: "+5", options: ["$-5$", "$+5$", "$\\div 5$"], answer: 0, eqId: "ue", notes: { 1: "Moving across does the opposite.", 2: "The $5$ is added, so it is taken away." },
      then: S => { S.eqFn = () => X6L(3); later(S, 2.2, S2 => speak(S2, "Those are the two answers, one with $+$ and one with $-$.")) }, wait: 5200,
    }),
  ]),
  solve({ id: "x7a", say: "Now one on your own.", ask: "Write it as a bracket squared, then a number.", card: SQ7, kind: square("x²−6x−7", "(x−3)²[−9−7]", "(x−3)²[−16]") }),
  ...inQuestion(SQ7, [askBoxes("x7-ab", "So what are $a$ and $b$?", S => { resetBeat(S); room(S, true, 4.6, 3, true) }, {
    n: 2, shape: undefined, typed: "−3\n−16", answer: -3, boxNeg: [true, true],
    check: (_S, [a, b]): Verdict => (a === -3 && b === -16 ? { v: "right" }
      : a === -16 && b === -3 ? { v: "wrong", say: "They're the other way round. $a$ is in the bracket." }
      : a === 3 ? { v: "wrong", say: "The bracket has $-3$ in it, so $a$ takes the minus." }
      : b === 16 ? { v: "wrong", say: "It's $-16$ after the bracket, so $b$ takes the minus." }
      : { v: "wrong", say: "Put your line under $(x + a)^2 + b$ and compare them." }),
    form: S => stack("w", stack("w0", atom("fm", `(${c(BLUE, "x")} + a)^2 + b`), atom("mine", `(${c(BLUE, "x")} - 3)^2 - 16`)), row([atom("al", "a"), op("ae", "="), multiBox(S, 0), atom("gap", "\\quad"), atom("bl", "b"), op("be", "="), multiBox(S, 1)])),
    walk: [{ say: "$a$ is the number with $x$ in the bracket.", show: S => { S.eqLit = ["fm", "mine"] } }, { say: "$b$ is the number after it. Both keep their signs.", show: S => { S.eqLit = ["mine"] } }],
  })]),
  solve({
    id: "x7b", say: "Now part (b). Solve $x^2 - 6x - 7 = 0$.", card: "(b) Hence solve the equation $x^2 - 6x - 7 = 0$.\nShow your working.",
    kind: quad("x²−6x−7=0", ["(x−3)²−16=0", "(x−3)²=16", "x−3=4∨x−3=−4", "x=7∨x=−1"], { hints: { "": partA("x^2 - 6x - 7", "(x - 3)^2 - 16", [{ t: "$(x + 3)^2 - 16$", say: "Look at the sign in your bracket." }], "(x−3)²−16=0") } }),
  }),
  oneMore({ id: "x7a-like", say: MORE, card: "(a) Write $x^2 + 4x - 12$ in the form $(x + a)^2 + b$.", kind: square("x²+4x−12", "(x+2)²[−4−12]", "(x+2)²[−16]") }, "x7a"),
  oneMore({
    id: "x7b-like", say: LIKE, card: "$x^2 + 8x + 7 = (x + 4)^2 - 9$\nUse this to solve $x^2 + 8x + 7 = 0$.",
    kind: quad("x²+8x+7=0", ["(x+4)²−9=0", "(x+4)²=9", "x+4=3∨x+4=−3", "x=−1∨x=−7"], { hints: { "": { ...partA("x^2 + 8x + 7", "(x + 4)^2 - 9", [{ t: "$(x + 4)^2 + 9$", say: "Look at the sign in front of the $9$." }], "(x+4)²−9=0"), say: "What does the question say $x^2 + 8x + 7$ is?" } as Hint } }),
  }, "x7b"),
]

// ── 6. The formula ───────────────────────────────────────────────────────

const A = (t: string) => c(YELLOW, t), B = (t: string) => c(ORANGE, t), C = (t: string) => c(PINK, t)
const FORMULA = `x = \\dfrac{-${B("b")} \\pm \\sqrt{${B("b")}^2 - 4${A("a")}${C("c")}}}{2${A("a")}}`
/** ax² + bx + c = 0 with its three numbers in the formula's colours. */
const abc = (id: string, a: string, b: string, cc: string, signs: [string, string] = ["+", "+"]) => row([atom(`${id}a`, `${A(a)}x^2`), op(`${id}s`, signs[0], { col: ORANGE }), atom(`${id}b`, `${B(b)}x`), op(`${id}t`, signs[1], { col: PINK }), atom(`${id}c`, C(cc)), op(`${id}e`, "="), atom(`${id}z`, "0")])
const DP2 = "\nShow all your working and give your answers correct to 2 decimal places."
const X8Q = () => row([atom("qa", `${A("3")}t^2`), op("qs", "+", { col: ORANGE }), atom("qb", `${B("5")}t`), op("qt", "-", { col: PINK }), atom("qc", C("4")), op("qe", "="), atom("qz", "0")])
const X8R = () => atom("s", "t = \\dfrac{-5 \\pm \\sqrt{73}}{6}")
const QF: Beat[] = [
  pickBeat("qf-none", "Which two numbers multiply to $3$ and add to $5$?", S => { alone(S); S.eqFn = () => row([X("q1", "x^2"), op("q2", "+"), N("q3", "5", "x"), op("q4", "+"), atom("q5", "3"), op("q6", "="), atom("q7", "0")]) }, {
    options: ["$1$ and $3$", "$2$ and $3$", "No whole numbers do"], answer: 2,
    notes: { 0: "They multiply to $3$, but they add to $4$.", 1: "They add to $5$, but they multiply to $6$." },
    rightNote: "Right, so this one doesn't factorise.", after: 3800,
  }),
  watch("qf-when", "This solves any quadratic. The exam paper gives it.", S => { alone(S); S.eqFn = () => stack("w", abc("g", "a", "b", "c"), atom("fm", FORMULA)); look(S, ["eq"]) }, 6),
  askBoxes("qf-abc", "What are $a$, $b$ and $c$ in this equation?", S => { resetBeat(S); room(S, true, 4.2, 3, true) }, {
    n: 3, shape: undefined, typed: "2\n−5\n−1", answer: 2, boxNeg: [true, true, true],
    check: (_S, [a, b, k]): Verdict => (a === 2 && b === -5 && k === -1 ? { v: "right" }
      : Math.abs(b) === 5 && Math.abs(k) === 1 && a === 2 ? { v: "wrong", say: "Each number keeps the sign in front of it." }
      : a === -5 && b === 2 ? { v: "wrong", say: "$a$ goes with $x^2$, and $b$ goes with $x$." }
      : { v: "wrong", say: "$a$ is with $x^2$, $b$ is with $x$, and $c$ is on its own." }),
    form: S => stack("w", abc("g", "2", "5", "1", ["-", "-"]), row([atom("al", A("a")), op("ae", "="), multiBox(S, 0), atom("g1", "\\;"), atom("bl", B("b")), op("be", "="), multiBox(S, 1), atom("g2", "\\;"), atom("cl", C("c")), op("ce", "="), multiBox(S, 2)])),
    walk: [{ say: "$a$ is the number with $x^2$.", show: S => { S.eqLit = ["ga"] } }, { say: "$b$ is with $x$. Take its sign too.", show: S => { S.eqLit = ["gs", "gb"] } }, { say: "$c$ is on its own, with its sign.", show: S => { S.eqLit = ["gt", "gc"] } }],
  }),
  ...inQuestion(`(c) Solve $3t^2 + 5t - 4 = 0$.${DP2}`, [
    intro("x8-intro", X8Q),
    pickBeat("x8-when", "It wants $2$ decimal places. What does that tell you?", S => { keys(S); S.eqFn = X8Q; look(S, ["eq"]) }, {
      options: ["It won't factorise", "The answers are whole"], answer: 0, notes: { 1: "Whole numbers wouldn't need decimal places." }, rightNote: "Yes, so go straight to the formula.",
    }),
    ask("x8-disc", "First the part under the root, $b^2 - 4ac$.", S => { keys(S) }, {
      answer: 73, neg: true, calc: true, br: true, max: 22,
      form: (_S, box) => stack("w", X8Q(), row([atom("d", `${B("5")}^2 - 4 \\times ${A("3")} \\times (${C("-4")})`), op("de", "="), box])),
      slips: [{ v: "−23", say: "$-4 \\times 3 \\times (-4)$ is positive." }, { v: "37", say: "Don't forget the $4$. It's $4 \\times 3 \\times 4$." }, { v: "−73", say: "$5^2$ is positive, and so is the rest." }],
      walk: [{ say: "$5^2$ is $25$.", show: lit("qb") }, { say: "$-4 \\times 3 \\times (-4)$ is positive, because two minuses are multiplied.", show: lit("qa", "qt", "qc") }],
    }),
    askBoxes("x8-in", "Now fill in $-b$ on the top and $2a$ on the bottom.", S => { keys(S) }, {
      n: 2, shape: "split", typed: "−5\n6", answer: -5, boxNeg: [true, false],
      check: (_S, [b, a]): Verdict => (b === -5 && a === 6 ? { v: "right" } : b === 5 ? { v: "wrong", say: "$b$ is $5$, so $-b$ is $-5$." } : a === 3 ? { v: "wrong", say: "The bottom is $2a$, and $a$ is $3$." } : { v: "wrong", say: "$b$ is $5$ and $a$ is $3$." }),
      form: S => stack("w", X8Q(), row([atom("ft", "t"), op("fe", "="), frac("ff", row([multiBox(S, 0), atom("fr", "\\pm\\sqrt{73}")]), multiBox(S, 1))])),
      walk: [{ say: "$b$ is the number with $t$. Change its sign.", show: lit("qb") }, { say: "$a$ is the number with $t^2$. Double it.", show: lit("qa") }],
    }),
    formulaAsk("x8-plus", "Work out the answer with the $+$, to $2$ decimal places.", S => { keys(S) }, {
      a: 3, b: 5, c: -4, sign: 1, form: (_S, box) => stack("w", X8R(), row([atom("xl", "t"), op("xe", "="), box])),
      walk: [{ say: "Type the whole top in brackets, with $+$ before the root.", show: lit("s") }, { say: "Then divide by $6$.", show: lit("xe") }],
    }),
    formulaAsk("x8-minus", "Now work out the answer with the $-$.", S => { keys(S) }, {
      a: 3, b: 5, c: -4, sign: -1, form: (_S, box) => stack("w", X8R(), row([atom("xl", "t"), op("xe", "="), box])),
      walk: [{ say: "The same again, with $-$ before the root.", show: lit("s") }, { say: "Then divide by $6$.", show: lit("xe") }],
    }),
  ]),
  ...practise(
    { id: "x9", say: "Now one on your own.", ask: "The formula is one of your keys.", card: `(b) Solve the equation $2x^2 = 3(8 - x)$.${DP2}`, kind: quad("2x²=3(8−x)", ["2x²=[24−3x]", "2x²+3x−24=0", "x=(−(3)±√((3)²−4×(2)×(−24)))÷(2×(2))", "x=(−3±√(201))÷4", "x=2.79∨x=−4.29"], { formula: true, dp: 2 }) },
    { id: "x9-like", say: MORE, card: `(c) Solve the equation $5x^2 + 3x - 1 = 0$.${DP2}`, kind: quad("5x²+3x−1=0", ["x=(−(3)±√((3)²−4×(5)×(−1)))÷(2×(5))", "x=(−3±√(29))÷10", "x=0.24∨x=−0.84"], { formula: true, dp: 2 }) },
  ),
]

// ── 7. From words ────────────────────────────────────────────────────────

const Y = c(BLUE, "y"), XX = c(BLUE, "x")
const box = (x0: number, x1: number, y0: number, y1: number): Vec[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
/** s19_22 Q5(c): the card with a square cut out of it. */
const cardFig = (S: Scene) => {
  roomCol(S)
  fig(S, {
    shapes: [{ id: "card", pts: box(0, 10, 0, 7.7), fill: BLUE }, { id: "hole", pts: box(1.05, 5.25, 2.7, 6.9), cut: true, at: 1 }],
    sides: [{ id: "w", a: [0, 0], b: [10, 0], tex: `2${Y}` }, { id: "h", a: [10, 0], b: [10, 7.7], tex: `${Y} + 3` }, { id: "s", a: [5.25, 4.4], b: [1.05, 4.4], tex: Y, arrow: true, at: 2.6 }],
  })
}
/** w25_11 Q24: the rectangle and the triangle; once part (a) is done, the rectangle's width is on it. */
const rectTri = (S: Scene, wide = false) => {
  roomCol(S)
  fig(S, {
    view: [0, 19.46, 0, 5.1],
    shapes: [{ id: "rect", pts: box(0, 6.4, 0, 5.1), fill: BLUE, tex: "30\\text{ cm}^2", texCol: BLUE }, { id: "tri", pts: [[10.54, 0.65], [19.46, 0.65], [13.08, 4.77]], at: 0.8 }],
    sides: [
      { id: "ra", a: [0, 0], b: [6.4, 0], tex: XX }, ...(wide ? [{ id: "rb", a: [6.4, 0] as Vec, b: [6.4, 5.1] as Vec, tex: `\\dfrac{30}{${XX}}`, col: YELLOW, at: 0.4 }] : []),
      { id: "ta", a: [13.08, 4.77], b: [10.54, 0.65], tex: `${XX} - 1`, at: 2.2 }, { id: "tb", a: [19.46, 0.65], b: [13.08, 4.77], tex: `${XX} + 2`, at: 2.2 }, { id: "tc", a: [10.54, 0.65], b: [19.46, 0.65], tex: `2${XX} - 3`, at: 2.2 },
    ],
  })
}
/** s21_21 Q3(e): the net of an open box, a square gone from each corner. */
const netFig = (S: Scene) => {
  roomCol(S)
  const k = 6.4, W = 30, H = 24
  fig(S, {
    shapes: [
      ...([["c1", 0, 0], ["c2", W - k, 0], ["c3", W - k, H - k], ["c4", 0, H - k]] as [string, number, number][]).map(([id, x, y]) => ({ id, pts: box(x, x + k, y, y + k), dash: true, at: 1.2 })),
      { id: "net", pts: [[k, 0], [W - k, 0], [W - k, k], [W, k], [W, H - k], [W - k, H - k], [W - k, H], [k, H], [k, H - k], [0, H - k], [0, k], [k, k]] as Vec[], fill: BLUE },
      // (the whole card as it was: only ever lit, its corners are drawn already)
      { id: "all", pts: box(0, W, 0, H), col: "transparent" },
    ],
    sides: [{ id: "x", a: [k, H + 1.1], b: [0, H + 1.1], tex: XX, arrow: true }, { id: "h", a: [W + 1.3, 0], b: [W + 1.3, H], tex: "24", arrow: true }, { id: "w", a: [0, -1.3], b: [W, -1.3], tex: "30", arrow: true }],
  })
}
/** w23_22 Q8: a border 3 wide round a smaller rectangle. */
const borderFig = (S: Scene) => {
  roomCol(S)
  const W = 30.3, H = 12.1, k = 3, m = 16.1
  fig(S, {
    shapes: [{ id: "big", pts: box(0, W, 0, H), fill: BLUE }, { id: "small", pts: box(k, W - k, k, H - k), cut: true, tex: "80\\text{ cm}^2", at: 1 }],
    sides: [
      { id: "x", a: [-1.2, H], b: [-1.2, 0], tex: XX, arrow: true },
      { id: "l", a: [k, 6.7], b: [0, 6.7], tex: "3", arrow: true, at: 2.4 }, { id: "r", a: [W, 6.7], b: [W - k, 6.7], tex: "3", arrow: true, at: 2.4 },
      { id: "t", a: [m, H - k], b: [m, H], tex: "3", arrow: true, at: 2.4 }, { id: "b", a: [m, 0], b: [m, k], tex: "3", arrow: true, at: 2.4 },
    ],
  })
}

const CARD = "(c) A rectangular card has dimensions $(2y)$ cm by $(y + 3)$ cm.\nA square of side $y$ cm is cut from this rectangle.\nThe card remaining, shown shaded in the diagram, has an area of $55\\text{ cm}^2$.\nForm an equation in $y$ and solve it to find the dimensions of the rectangular card.\nShow all your working."
const SHAPES = "The diagram shows a rectangle and a triangle.\nThe length of the rectangle is $x$ cm and the area of the rectangle is $30\\text{ cm}^2$.\nThe triangle has sides of length $(x - 1)$ cm, $(x + 2)$ cm and $(2x - 3)$ cm.\n"
const PART_A = "(a) Write down an expression, in terms of $x$, for the width of the rectangle."
const length = { ok: (x: number) => x > 0, say: "A length can't be negative." }
const WORDS: Beat[] = [
  ...asked({
    id: "x10", read: "Here you make the equation yourself. Read it first.", say: "Let's do it together.", guide: true, card: CARD, scene: cardFig,
    short: "(c) … has an area of $55\\text{ cm}^2$.\nForm an equation in $y$ and solve it to find the dimensions of the rectangular card.",
    kind: words({
      u: "y", only: length, model: ["2y(y+3)−y²=[55]", "2y²+6y−y²=55", "y²+6y−55=0", "(y+11)(y−5)=0", "y=−11∨y=5", "y=5"],
      parts: [
        { say: "What is the area of the whole card?", right: "$2y(y + 3)$", wrong: [{ t: "$2y + y + 3$", say: "That adds two sides. An area is length times width." }], yes: "Yes, length times width.", show: S => figLit(S, "card") },
        { say: "And the area of the square that's cut out?", right: "$y^2$", wrong: [{ t: "$4y$", say: "That's all the way round it. Its area is $y \\times y$." }], yes: "Yes, $y \\times y$.", show: S => figLit(S, "hole") },
        { say: "The card that's left is $55\\text{ cm}^2$. How do you get it?", right: "Take the square away", wrong: [{ t: "Add the square on", say: "The square was cut out, so its area comes off." }], yes: "Yes, the whole card take away the square.", show: S => figLit(S, "card-hole") },
      ],
      wrong: [{ v: "2y(y+3)+y²=55", say: "The square is cut out, so its area comes off." }, { v: "2y(y+3)=55", say: "$55$ is what's left once the square is cut out." }, { v: "2y+y+3−y²=55", say: "An area is length times width." }],
    }),
  }),
  ...inQuestion(CARD, [askBoxes("x10-dim", "So $y$ is $5$. How long and wide is the card?", S => { resetBeat(S); cardFig(S) }, {
    n: 2, shape: undefined, typed: "10\n8", answer: 10, boxNeg: [true, true],
    check: (_S, v): Verdict => ((v[0] === 10 && v[1] === 8) || (v[0] === 8 && v[1] === 10) ? { v: "right" }
      : v.some(x => x < 0) ? { v: "wrong", say: "A length can't be negative. Use $y = 5$." }
      : v.includes(5) ? { v: "wrong", say: "That's $y$. The sides are $2y$ and $y + 3$." }
      : { v: "wrong", say: "Put $5$ in place of $y$ in each side." }),
    form: S => row([multiBox(S, 0), atom("u1", "\\text{cm}"), op("by", "\\text{by}"), multiBox(S, 1), atom("u2", "\\text{cm}")]),
    walk: [{ say: "One side is $2y$, and $y$ is $5$.", show: S => figLit(S, null, ["w"]) }, { say: "The other side is $y + 3$.", show: S => figLit(S, null, ["h"]) }],
  })], { short: "(c) … find the dimensions of the rectangular card.", seen: true }),
  ...inQuestion(SHAPES + PART_A, [watch("x11-read", "Now one on your own. Read it first.", S => { resetBeat(S); rectTri(S); look(S) }, 5), askAlg("x11a", "How wide is the rectangle?", S => { resetBeat(S); rectTri(S) }, {
    target: "30÷x", vars: ["x"], form: "any", algOps: ["÷"], lead: "\\text{width}",
    slips: [{ v: "30−x", say: "The two sides multiply to make $30$. They don't add." }, { v: "x÷30", say: "It's the other way up. $x$ times the width is $30$." }, { v: "30x", say: "That's the area times $x$. The width times $x$ is $30$." }, { v: "30", say: "That's the area. The width times $x$ is $30$." }],
    walk: [{ say: "Its area is $30$, and that's length times width.", show: S => figLit(S, "rect") }, { say: "The length is $x$. What times $x$ makes $30$?", show: S => figLit(S, null, ["ra"]) }],
    then: S => figLit(S, null),
  })], { short: PART_A }),
  solve({
    id: "x11b", say: "Yes. Now part (b).", scene: S => rectTri(S, true),
    card: "(b) The perimeter of the rectangle is equal to the perimeter of the triangle.\nForm an equation in $x$ and show that it simplifies to $x^2 - x - 30 = 0$.",
    kind: words({
      u: "x", goal: "x²−x−30=0", model: ["2(x+30÷x)=[x−1+x+2+2x−3]", "2x+60÷x=[4x−2]", "2x²+60=[4x²−2x]", "0=2x²−2x−60", "x²−x−30=0"],
      parts: [
        { say: "What is the perimeter of the rectangle?", right: "$2\\left(x + \\tfrac{30}{x}\\right)$", wrong: [{ t: "$x + \\tfrac{30}{x}$", say: "That's two of its sides. It has four." }], yes: "Yes, all four sides.", show: S => figLit(S, null, ["ra", "rb"]) },
        { say: "How do you get the triangle's perimeter?", right: "Add its three sides", wrong: [{ t: "Multiply its sides", say: "The perimeter is the distance all the way round." }], yes: "Yes. The two perimeters are equal.", show: S => figLit(S, null, ["ta", "tb", "tc"]) },
      ],
      wrong: [{ v: "x+30÷x=x−1+x+2+2x−3", say: "That's only two sides of the rectangle. It has four." }, { v: "30=x−1+x+2+2x−3", say: "$30$ is the rectangle's area. Use its perimeter." }],
    }),
  }),
]

// ── the check ────────────────────────────────────────────────────────────

const like = (id: string, say: string, card: string, kind: Q["kind"], scene?: Q["scene"], read?: string): Q => ({ id, say, card, kind, scene, read, /* (the one with a picture is printed) */ ...(scene ? { made: false } : {}) })
const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "Factorising", say: "", card: "(b) Solve, by factorisation, $7x^2 - 37x - 30 = 0$.", kind: quad("7x²−37x−30=0", ["(7x+5)(x−6)=0", "x=−5÷7∨x=6"], { formula: true, brackets: true }),
    like: like("c1-like", "One more past paper question like that.", "(c) Solve by factorisation.\n$7x^2 - 62x + 48 = 0$", quad("7x²−62x+48=0", ["(7x−6)(x−8)=0", "x=6÷7∨x=8"], { formula: true, brackets: true })),
  },
  {
    id: "c2", what: "No number on its own", say: "", card: "(b) (i) Solve $x^2 - 3x = 0$.", kind: quad("x²−3x=0", ["x(x−3)=0", "x=0∨x=3"], { formula: true }),
    like: like("c2-like", "One more like that.", "Solve $4x^2 = 10x$.", quad("4x²=10x", ["4x²−10x=0", "2x(2x−5)=0", "x=0∨x=2.5"], { formula: true })),
  },
  {
    id: "c3", what: "Completing the square", say: "", card: "(a) Write $x^2 - 7x + 5$ in the form $(x - a)^2 - b$.", kind: square("x²−7x+5", "(x−3.5)²[−12.25+5]", "(x−3.5)²[−7.25]"),
    like: like("c3-like", "One more like that.", "Write $x^2 + 7x - 13$ in the form $(x + a)^2 + b$.", square("x²+7x−13", "(x+3.5)²[−12.25−13]", "(x+3.5)²[−25.25]")),
  },
  {
    id: "c4", what: "The formula", say: "", card: "(c) Solve $3(x^2 + 3) = 11x$.\nShow your working and give your answers correct to 3 significant figures.",
    kind: quad("3(x²+3)=11x", ["3x²+9=[11x]", "3x²−11x+9=0", "x=(−(−11)±√((−11)²−4×(3)×(9)))÷(2×(3))", "x=(11±√(13))÷6", "x=2.43∨x=1.23"], { formula: true, sf: 3 }),
    like: like("c4-like", "One more past paper question like that.", "(b) (i) Use the quadratic formula to solve the equation $x^2 - 6x + 3 = 0$.\nYou must show all your working and give your answers correct to 2 decimal places.", quad("x²−6x+3=0", ["x=(−(−6)±√((−6)²−4×(1)×(3)))÷(2×(1))", "x=(6±√(24))÷2", "x=5.45∨x=0.55"], { formula: true, dp: 2 })),
  },
  {
    id: "c5", what: "An equation from words", read: "Read it first.", say: "", scene: netFig,
    short: "(e) … The area of the net is $576\\text{ cm}^2$.\n(i) Form an equation in $x$ and solve it to find the value of $x$.",
    card: "(e) A rectangular piece of card measures $30$ cm by $24$ cm.\nThe net of an open box is made by removing a square from each corner of this piece of card.\nEach square that is removed has side $x$ cm.\nThe area of the net is $576\\text{ cm}^2$.\n(i) Form an equation in $x$ and solve it to find the value of $x$.",
    kind: words({
      u: "x", only: length, model: ["24×30−4x²=[576]", "720−4x²=576", "−4x²=[−144]", "x²=36", "x=6"],
      parts: [
        { say: "What is the area of the whole card, before it's cut?", right: "$24 \\times 30$", wrong: [{ t: "$24 + 30$", say: "That adds two sides. An area is length times width." }], yes: "Yes, that's $720$.", show: S => figLit(S, "all") },
        { say: "What do the four corners take away?", right: "$4x^2$", wrong: [{ t: "$4x$", say: "Each corner is a square, so its area is $x^2$." }, { t: "$x^2$", say: "That's one corner. There are four." }], yes: "Yes, four squares. What's left is $576$.", show: S => figLit(S, "net") },
      ],
      wrong: [{ v: "24×30−x²=576", say: "A square is gone from all four corners." }, { v: "24×30−4x=576", say: "Each corner is a square, so its area is $x^2$." }, { v: "24×30+4x²=576", say: "The corners are cut off, so their area comes off." }],
    }),
    like: like("c5-like", "Now write your working.", "The diagram shows a small rectangle inside a large rectangle.\nThe height of the large rectangle is $x$ cm.\nThe length of the large rectangle is $4$ times its height.\nThe width of the shaded border is $3$ cm.\nThe area of the small rectangle is $80\\text{ cm}^2$.\n(a) Form an equation in $x$ and show that it simplifies to $2x^2 - 15x - 22 = 0$.", words({
      u: "x", goal: "2x²−15x−22=0", model: ["(4x−6)(x−6)=[80]", "4x²−30x+36=80", "4x²−30x−44=0", "2x²−15x−22=0"],
      parts: [
        { say: "The big one is $4x$ long. How long is the small one?", right: "$4x - 6$", wrong: [{ t: "$4x - 3$", say: "There's a border at both ends." }], yes: "Yes, $3$ comes off at each end.", show: S => figLit(S, null, ["l", "r"]) },
        { say: "And how high is it?", right: "$x - 6$", wrong: [{ t: "$x - 3$", say: "There's a border at the top and at the bottom." }], yes: "Yes. Its area is $80$.", show: S => figLit(S, null, ["t", "b"]) },
      ],
      wrong: [{ v: "(4x−3)(x−3)=80", say: "The border is on both sides, so $6$ comes off each way." }, { v: "4x×x=80", say: "$80$ is the area of the small one, inside the border." }],
    }), borderFig, "One more from words. Read it first."),
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to solve a quadratic equation.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Make one side $0$ and factorise. Each bracket then gives an answer.",
          "With no number on its own, take out $x$. Then $x = 0$ is one answer.",
          "To complete the square, halve the number with $x$, then take away its square.",
          "If it doesn't factorise, use the formula. Take $a$, $b$ and $c$ with their signs.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TWO, ...FACT, ...TAKE_OUT, ...ZERO, ...SQUARE, ...QF, ...WORDS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["tz-make", "Two answers"],
  ["x1-intro", "Solving by factorising"],
  ["tw-find", "No number on its own"],
  ["tn-slide", "When one side isn't 0"],
  ["cs-pic", "Completing the square"],
  ["qf-none", "The formula"],
  ["x10", "From words"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
