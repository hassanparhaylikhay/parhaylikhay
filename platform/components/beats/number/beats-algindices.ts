/**
 * Indices in algebra (2.4) on the open board.
 *
 * By hand first: the student taps x² and x³ and each writes itself out in
 * full, so the five x's are there to count before any rule is said. They
 * strike out what is on the top and the bottom of x⁵ over x², and of x² over
 * x³, where only 1 is left on the top. They drag the small power on a bracket
 * onto each part inside it, tap the minus that turns a fraction over, and
 * multiply by 2 until they reach 32. The first exam question of each kind is
 * guided, a step at a time; the rest are done on the open board.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s25_13 Q14(c) 18a⁻²; w19_11 Q12(c) 4y^¾; s25_22 Q10 7y³/x; s16_12 Q11(a)
 * x⁴/(3y³); w19_12 Q13 (a) 1, (b) 9x⁶, (c) x/2; w17_11 Q15(b) 4x²/(3y);
 * s22_12 Q21(b) x³/4, like it w21_12 (b) x²/2; s20_12 Q21 x⁹/8; s24_12
 * Q18(b) a³/8, like it s23_12 Q20(b) x⁸/4; s19_12 Q20 y⁴/(3x); s25_13
 * Q14(b) x = 5; s21_21 Q3(d) m = 9; s21_12 Q16(a) k = −5/2; w21_12 Q22(a)
 * k = 2/3; w18_12 Q21(b) n = −1. The check is ours.
 *
 * Colours: the first power blue and the second pink, a power being moved
 * yellow, what cancels pink and struck; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, resetBeat, ladder, say, c } from "./scene"
import { type Beat, type Walk, look, lit, room, ask, askAlg, askBoxes, askFrac, inQuestion, multiBox, pickBeat, pw, pwAsk, qIntro, stack, withSay } from "./kit"
import { speak } from "./openboard"
import { lineOf } from "./algrow"
import { mulSlips, type Slip } from "./mono"
import { type Factored, strikeBeat, struck } from "./cancel-byhand"
import { type Bracket, type Power, bracketed, climbBeat, outIds, powersOf, shared, spreadBeat, turnBeat, unfoldBeat, unfolded } from "./power-byhand"
import { type Expr, exprKind } from "./openexpr"
import { type Solve, solveKind } from "./opensolve"
import { checkUp, lookBack, practise } from "./open-kit"

const TOGETHER = "A past paper question. Let's do it together.", OWN = "Now one on your own.", LINES = "Write each line, as you would on paper.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."
/** One term with powers, simplified. */
const power = (from: string, model: string[], more: Partial<Expr> = {}) => exprKind({ from, form: "index", model, ...more })
/** An equation with its letter in a power. */
const unknown = (eq: string, u: string, model: string[], more: Partial<Solve> = {}) => solveKind({ eq, u, model, ops: ["xⁿ"], ...more })

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const F = (id: string, t: string | ENode, b: string | ENode, o: { tcol?: string; bcol?: string } = {}): ENode =>
  frac(id, typeof t === "string" ? atom(`${id}t`, t, { col: o.tcol }) : t, typeof b === "string" ? atom(`${id}b`, b, { col: o.bcol }) : b)
const PAD_NOTE = "Press $\\square^n$ to go up into a power, and press it again to come back down."
/** Said when the answer is in: the rule the student has just used. */
const rule = (text: string) => (S: Scene) => speak(S, text)
/** To what power? One box in the index's place. */
function indexAsk(id: string, text: string, form: (S: Scene, box: ENode) => ENode, base: string, answer: number, o: { slips?: { v: string; say: string }[]; walk: Walk; neg?: boolean; then?: (S: Scene) => void; wait?: number }): Beat {
  return ask(id, text, S => { keys(S) }, { answer, neg: o.neg, slips: o.slips, form: S => form(S, pwAsk(S, "r", base)), walk: o.walk, then: o.then, wait: o.wait })
}
const is = (left: () => ENode) => (_S: Scene, box: ENode) => row([left(), op("e", "="), box])

// ── 1. Multiplying ───────────────────────────────────────────────────────

const X23: Power[] = [{ base: "x", n: 2, col: BLUE }, { base: "x", n: 3, col: PINK }]
const Q1 = () => row([atom("qa", `${c(BLUE, "3")}a^{${c(YELLOW, "-3")}}`), op("qm", "\\times"), atom("qb", `${c(BLUE, "6")}a`)])

const MUL: Beat[] = [
  unfoldBeat("mu-open", "Tap each power to write it out in full.", X23, "Now you can count the $x$s."),
  indexAsk("mu-count", "So that is $x$ to what power?", is(() => unfolded(X23)), "x", 5, {
    slips: [{ v: "6", say: "There are two $x$s, then three more. Count them." }],
    walk: [{ say: "Count all the $x$s.", show: lit(...outIds(X23)) }],
    then: rule("Multiplying adds the indices, $2 + 3$."), wait: 4200,
  }),
  indexAsk("mu-a1", "Now $y^4 \\times y^6$. What power of $y$ is it?", is(() => row([pw("a", "y", 4, { ecol: BLUE }), op("m", "\\times"), pw("b", "y", 6, { ecol: PINK })])), "y", 10, {
    slips: [{ v: "24", say: "Multiplying adds the indices. Don't multiply them." }, { v: "2", say: "Multiplying adds the indices. Don't take them away." }],
    walk: [{ say: "Four $y$s, then six more.", show: lit("ae", "be") }],
  }),
  askAlg("mu-a2", "The numbers in front multiply as usual.", S => { keys(S); say(S, PAD_NOTE, "calm", 600) }, {
    target: "10a^{7}", vars: ["a"], algOps: ["xⁿ"], form: "index",
    slips: mulSlips(2, { a: 3 }, 5, { a: 4 }) as Slip[],
    form2: (_S, box) => row([atom("qa", `${c(BLUE, "2")}a^{${c(YELLOW, "3")}}`), op("qm", "\\times"), atom("qb", `${c(BLUE, "5")}a^{${c(YELLOW, "4")}}`), op("e", "="), box]),
    walk: [{ say: "First $2 \\times 5$.", show: lit("qa", "qb") }, { say: "Then the $a$s. Add their indices.", show: lit("e") }],
  }),
  ...inQuestion("(c) Simplify.\n$3a^{-3} \\times 6a$", [
    qIntro("x1-intro", S => { keys(S); lineOf(Q1())(S) }, { say: TOGETHER }),
    ask("x1-num", "First the numbers. What is $3 \\times 6$?", S => { keys(S) }, {
      answer: 18, slips: [{ v: "9", say: "That's $3 + 6$. Here they multiply." }],
      form: (_S, box) => lines("w", Q1(), row([op("e", "="), box, atom("rg", "\\phantom{a^{-2}}")])),
      walk: [{ say: "The numbers in front multiply.", show: lit("qa", "qb") }],
    }),
    indexAsk("x1-ind", "Now the $a$s. $a$ on its own is $a^1$.", (_S, box) => lines("w", Q1(), row([op("e", "="), row([atom("rn", "18"), box], 0.04)])), "a", -2, {
      neg: true,
      slips: [{ v: "−3", say: "$a$ is $a^1$, so its $1$ is added too." }, { v: "−4", say: "$-3 + 1$ is $-2$." }, { v: "4", say: "Watch the minus. It's $-3 + 1$." }, { v: "2", say: "Watch the minus. It's $-3 + 1$." }],
      walk: [{ say: "The indices are $-3$ and $1$.", show: lit("qa", "qb") }, { say: "Multiplying adds them.", show: lit("e") }],
      then: rule("$\\frac{18}{a^2}$ is right too."), wait: 4200,
    }),
  ]),
  askFrac("mu-frac", "An index can be a fraction. They still add.", S => { keys(S) }, {
    top: 3, bot: 4,
    form: (_S, boxes) => lines("w", row([atom("fa", `y^{${c(BLUE, "\\frac{1}{2}")}}`), op("fm", "\\times"), atom("fb", `y^{${c(PINK, "\\frac{1}{4}")}}`)]), row([atom("ga", "\\frac{1}{2}", { col: BLUE }), op("gp", "+"), atom("gb", "\\frac{1}{4}", { col: PINK }), op("ge", "="), boxes])),
    slips: [{ v: "2/6", say: "Make the bottoms the same first. $\\frac{1}{2}$ is $\\frac{2}{4}$." }, { v: "1/3", say: "Make the bottoms the same first. $\\frac{1}{2}$ is $\\frac{2}{4}$." }, { v: "1/8", say: "That's $\\frac{1}{2} \\times \\frac{1}{4}$. The indices add." }],
    walk: [{ say: "$\\frac{1}{2}$ is $\\frac{2}{4}$.", show: lit("ga") }, { say: "Then add one more quarter.", show: lit("gb") }],
  }),
  ...practise({ id: "x2", say: OWN, ask: "Press $\\square^n$, then type the fraction with $\\div$.", card: "(c) Simplify $y^{\\frac{1}{2}} \\times 4y^{\\frac{1}{4}}$.", kind: power("y^{1÷2}×4y^{1÷4}", ["4y^{3÷4}"]) },
    { id: "x2-like", say: LIKE, card: "Simplify $5n^{\\frac{1}{3}} \\times n^{\\frac{1}{2}}$.", kind: power("5n^{1÷3}×n^{1÷2}", ["5n^{5÷6}"]) }),
]

// ── 2. Dividing ──────────────────────────────────────────────────────────

const D52: Factored = { lead: [F("a", "x^5", "x^2")], tops: [["x", "x", "x", "x", "x"]], bottoms: [["x", "x"]] }
const D23: Factored = { lead: [F("a", "x^2", "x^3")], tops: [["x", "x"]], bottoms: [["x", "x", "x"]] }
const Q3 = () => F("q", "7x^2y^5", "x^3y^2")

const DIV: Beat[] = [
  strikeBeat("dv-open", "Strike out what is on the top and the bottom.", D52, "Nothing else is on both. Now count what is left."),
  indexAsk("dv-count", "What power of $x$ is left?", is(() => struck(D52)), "x", 3, {
    slips: [{ v: "7", say: "Two were struck out, so there are fewer than five." }, { v: "2", say: "Count the $x$s that aren't struck out." }],
    walk: [{ say: "Count the $x$s that aren't struck out.", show: lit("t02", "t03", "t04") }],
    then: rule("Dividing takes the indices away, $5 - 2$."), wait: 4200,
  }),
  ...practise({ id: "dv-a1", say: "Now with numbers in front.", ask: "Simplify this one.", kind: power("20y^{7}÷(4y^{3})", ["5y^{4}"]) },
    { id: "dv-a1-like", say: LIKE, kind: power("24b^{9}÷(3b^{2})", ["8b^{7}"]) }),
  strikeBeat("dv-more", "Now there is more on the bottom. Strike out again.", D23, "Everything on the top is gone, so a $1$ is left there."),
  pickBeat("dv-one", "So what is $\\dfrac{x^2}{x^3}$?", S => { keys(S); S.eqFn = () => struck(D23) }, {
    options: ["$\\dfrac{1}{x}$", "$x$", "$0$"], answer: 0,
    notes: { 1: "The $x$ that is left is on the bottom.", 2: "When everything on the top cancels, a $1$ is left there." },
  }),
  indexAsk("dv-neg", "Now take the indices away. What is $2 - 3$?", is(() => row([F("a", "x^2", "x^3"), op("e0", "="), atom("s", "x^{2 - 3}")])), "x", -1, {
    neg: true, slips: [{ v: "1", say: "$2 - 3$ goes below $0$." }, { v: "5", say: "That's $2 + 3$. Dividing takes them away." }],
    walk: [{ say: "Start at $2$ and go down $3$.", show: lit("s") }],
    then: rule("So $x^{-1}$ is $\\frac{1}{x}$. A minus means one over."), wait: 5000,
  }),
  ...inQuestion("Simplify.\n$\\dfrac{7x^2y^5}{x^3y^2}$", [
    qIntro("x3-intro", S => { keys(S); lineOf(Q3())(S) }, { say: TOGETHER }),
    indexAsk("x3-y", "Do one letter at a time. What is $y^5 \\div y^2$?", (_S, box) => lines("w", Q3(), row([op("e", "="), frac("z", row([atom("rn", "7"), box], 0.04), atom("zb", "\\phantom{x}"))])), "y", 3, {
      slips: [{ v: "7", say: "Dividing takes the indices away. Don't add them." }, { v: "10", say: "Dividing takes the indices away, $5 - 2$." }],
      walk: [{ say: "There are five $y$s on the top and two on the bottom.", show: lit("qt", "qb") }],
    }),
    pickBeat("x3-x", "Now the $x$s. Where is the one that is left?", S => { keys(S); S.eqFn = () => lines("w", Q3(), row([op("e", "="), frac("z", atom("zt", "7y^3"), atom("zb", "\\phantom{x}"))])) }, {
      options: ["On the bottom", "On the top"], answer: 0,
      notes: { 1: "There are two $x$s on the top and three on the bottom." },
      then: S => { S.eqFn = () => lines("w", Q3(), row([op("e", "="), frac("z", atom("zt", "7y^3"), atom("zb", "x"))])) },
      rightNote: "$7x^{-1}y^3$ means the same.", after: 4600,
    }),
  ]),
  ...practise({ id: "x3b", say: OWN, ask: "Do the numbers, then each letter.", card: "Simplify\n(a) $\\dfrac{5x^7y}{15x^3y^4}$", kind: power("5x^{7}y÷(15x^{3}y^{4})", ["x^{4}÷(3y^{3})"]) },
    { id: "x3b-like", say: LIKE, card: "Simplify $\\dfrac{4a^5b}{12a^2b^3}$.", kind: power("4a^{5}b÷(12a^{2}b^{3})", ["a^{3}÷(3b^{2})"]) }),
]

// ── 3. Powers of brackets ────────────────────────────────────────────────

const X32: Power[] = [{ base: "x^3", n: 2, bracket: true }]
const B3: Bracket = { parts: ["2", "y^4"], power: "3" }

const BRK: Beat[] = [
  unfoldBeat("pb-open", "Tap the power on the bracket.", X32, "It's $x^3$ multiplied by itself."),
  indexAsk("pb-count", "So that is $x$ to what power?", is(() => unfolded(X32)), "x", 6, {
    slips: [{ v: "5", say: "There are two $x^3$s here, so it's $3 + 3$." }, { v: "9", say: "There are two $x^3$s, not three." }],
    walk: [{ say: "Three $x$s, then three more.", show: lit(...outIds(X32)) }],
    then: rule("So a power of a power multiplies, $3 \\times 2$."), wait: 4400,
  }),
  indexAsk("pb-a1", "Now $(y^4)^5$. What power of $y$ is it?", is(() => row([atom("q", "(y^4)"), atom("qe", "5", { scale: 0.62, raise: 0.7, col: YELLOW })], 0.02)), "y", 20, {
    slips: [{ v: "9", say: "A power of a power multiplies the indices. Don't add them." }],
    walk: [{ say: "It's $y^4$, five times over.", show: lit("q", "qe") }],
  }),
  spreadBeat("pb-spread", "Drag the $3$ onto each part of the bracket.", B3, "The $2$ is cubed too, not only the $y^4$."),
  ask("pb-num", "What is $2^3$?", S => { keys(S) }, {
    answer: 8, slips: [{ v: "6", say: "$2^3$ is $2 \\times 2 \\times 2$." }],
    form: (_S, box) => lines("w", bracketed(B3), shared(B3), row([op("e", "="), box, atom("rg", "\\phantom{y^{12}}")])),
    walk: [{ say: "Three $2$s multiplied.", show: lit("s0", "q0") }],
  }),
  indexAsk("pb-ind", "Now $(y^4)^3$. Write it as one power of $y$.", (_S, box) => lines("w", bracketed(B3), shared(B3), row([op("e", "="), row([atom("rn", "8"), box], 0.04)])), "y", 12, {
    slips: [{ v: "7", say: "A power of a power multiplies, $4 \\times 3$." }],
    walk: [{ say: "It's $y^4$, three times over.", show: lit("s1", "q1") }],
  }),
  ...practise({ id: "x4", say: OWN, ask: "Look at the power first.", card: "Simplify.\n(a) $(2x^2)^0$", kind: power("(2x^{2})^{0}", ["1"]) },
    { id: "x4-like", say: LIKE, card: "Simplify $4(3a)^0$.", kind: power("4(3a)^{0}", ["4"]) }),
  ...practise({ id: "x5", say: "Here's part (b) of that question.", card: "Simplify.\n(b) $(3x^3)^2$", kind: power("(3x^{3})^{2}", ["9x^{6}"]) },
    { id: "x5-like", say: LIKE, card: "Simplify $(5a^4)^2$.", kind: power("(5a^{4})^{2}", ["25a^{8}"]) }),
  ...practise({ id: "x5b", say: "This one has a bracket on the top.", ask: LINES, card: "(b) Simplify $\\dfrac{(2x^2y)^3}{6x^4y^4}$.", kind: power("(2x^{2}y)^{3}÷(6x^{4}y^{4})", ["8x^{6}y^{3}÷(6x^{4}y^{4})", "4x^{2}÷(3y)"]) },
    { id: "x5b-like", say: LIKE, card: "Simplify $\\dfrac{(3a^2b)^2}{6a^3b^4}$.", kind: power("(3a^{2}b)^{2}÷(6a^{3}b^{4})", ["9a^{4}b^{2}÷(6a^{3}b^{4})", "3a÷(2b^{2})"]) }),
]

// ── 4. Fractions in brackets ─────────────────────────────────────────────

const B6: Bracket = { parts: ["8", "x^3"], over: true, power: "\\frac{1}{3}" }, OVER = { turned: true }

const FRACB: Beat[] = [
  ...inQuestion("Simplify.\n(c) $\\left(\\dfrac{8}{x^3}\\right)^{-\\frac{1}{3}}$", [
    qIntro("x6-intro", S => { keys(S); lineOf(bracketed(B6, { minus: true }))(S) }, { say: TOGETHER }),
    turnBeat("x6-turn", "Tap what turns the fraction upside down.", B6, "Yes, the minus. Now the power is just $\\frac{1}{3}$."),
    spreadBeat("x6-each", "Drag the $\\frac{1}{3}$ onto the top and the bottom.", B6, "Now each one has its own power.", OVER),
    indexAsk("x6-top", "$(x^3)^{\\frac{1}{3}}$ is $x$ to what power?", (_S, box) => lines("w", shared(B6, [0, 1], OVER), row([op("e", "="), frac("t", box, atom("tb", "\\phantom{2}"))])), "x", 1, {
      slips: [{ v: "3", say: "A power of a power multiplies, $3 \\times \\frac{1}{3}$." }, { v: "0", say: "A power of a power multiplies, $3 \\times \\frac{1}{3}$." }],
      walk: [{ say: "Multiply $3$ by $\\frac{1}{3}$.", show: lit("s1", "q1") }],
    }),
    ask("x6-bot", "A power of $\\frac{1}{3}$ is a cube root. What is $8^{\\frac{1}{3}}$?", S => { keys(S) }, {
      answer: 2,
      slips: [{ v: "24", say: "It's a cube root. Which number cubed makes $8$?" }, { v: "4", say: "That's half of $8$. Which number cubed makes $8$?" }],
      form: (_S, box) => lines("w", shared(B6, [0, 1], OVER), row([op("e", "="), frac("t", atom("tx", "x"), box)])),
      walk: [{ say: "Which number, cubed, makes $8$?", show: lit("s0", "q0") }],
      then: rule("So it's $\\frac{x}{2}$."), wait: 3800,
    }),
  ]),
  ...practise({ id: "x7", say: OWN, ask: LINES, card: "(b) Simplify $\\left(\\dfrac{16}{x^6}\\right)^{-\\frac{1}{2}}$.", kind: power("(16÷x^{6})^{−1÷2}", ["(x^{6}÷16)^{1÷2}", "x^{3}÷4"]) },
    { id: "x7-like", say: REAL, card: "(b) Simplify.\n$\\left(\\dfrac{16}{x^8}\\right)^{-\\frac{1}{4}}$", kind: power("(16÷x^{8})^{−1÷4}", ["(x^{8}÷16)^{1÷4}", "x^{2}÷2"]) }),
  ...practise({ id: "x8", say: "Simplify inside the bracket first.", ask: LINES, card: "Simplify $\\left(\\dfrac{2x^2}{x^5}\\right)^{-3}$.", kind: power("(2x^{2}÷x^{5})^{−3}", ["(2÷x^{3})^{−3}", "(x^{3}÷2)^{3}", "x^{9}÷8"]) },
    { id: "x8-like", say: LIKE, card: "Simplify $\\left(\\dfrac{3a}{a^3}\\right)^{-2}$.", kind: power("(3a÷a^{3})^{−2}", ["(3÷a^{2})^{−2}", "(a^{2}÷3)^{2}", "a^{4}÷9"]) }),
  askBoxes("fb-32", "A power of $\\frac{3}{2}$ is a square root, then a cube.", S => { keys(S) }, {
    n: 2, shape: undefined, typed: "2\n8", answer: 2,
    check: (_S, [r, v]) => (r === 2 && v === 8 ? { v: "right" } : { v: "wrong", say: r !== 2 ? "The first box is $\\sqrt{4}$." : v === 6 ? "$2^3$ is $2 \\times 2 \\times 2$." : "Now cube the $2$." }),
    form: S => row([atom("a", "4^{\\frac{3}{2}}"), op("e", "="), atom("b", "(\\sqrt{4})^3"), op("e2", "="), row([multiBox(S, 0), atom("bc", "3", { scale: 0.62, raise: 0.5 })], 0.03), op("e3", "="), multiBox(S, 1)]),
    walk: [{ say: "The $2$ under the line is the square root of $4$.", show: lit("b") }, { say: "The $3$ on top cubes it.", show: lit("bc") }],
  }),
  ...practise({ id: "x9", say: OWN, ask: LINES, card: "(b) Simplify $\\left(\\dfrac{a^3}{4a}\\right)^{\\frac{3}{2}}$.", kind: power("(a^{3}÷(4a))^{3÷2}", ["(a^{2}÷4)^{3÷2}", "a^{3}÷8"]) },
    { id: "x9-like", say: REAL, card: "(b) Simplify.\n$\\left(\\dfrac{x^{12}}{8}\\right)^{\\frac{2}{3}}$", kind: power("(x^{12}÷8)^{2÷3}", ["x^{8}÷4"]) }),
  ...practise({ id: "x10", say: "A longer one, with two letters.", ask: LINES, card: "Simplify.\n$\\left(\\dfrac{9x^7y}{x^5y^9}\\right)^{-\\frac{1}{2}}$", kind: power("(9x^{7}y÷(x^{5}y^{9}))^{−1÷2}", ["(9x^{2}÷y^{8})^{−1÷2}", "(y^{8}÷(9x^{2}))^{1÷2}", "y^{4}÷(3x)"]) },
    { id: "x10-like", say: LIKE, card: "Simplify $\\left(\\dfrac{4a^5b}{a^3b^7}\\right)^{-\\frac{1}{2}}$.", kind: power("(4a^{5}b÷(a^{3}b^{7}))^{−1÷2}", ["(4a^{2}÷b^{6})^{−1÷2}", "(b^{6}÷(4a^{2}))^{1÷2}", "b^{3}÷(2a)"]) }),
]

// ── 5. Unknown indices ───────────────────────────────────────────────────

const Q11 = () => row([atom("a", `2^{${c(YELLOW, "x")}}`), op("e", "="), atom("b", "32")])
const Q12 = () => row([F("q", "x^6", "x^m"), op("e", "="), atom("r", "x^{-3}")])
const Q14 = () => row([atom("a", "27^{k}"), op("e", "="), atom("b", "9")])

const UNK: Beat[] = [
  ...inQuestion("(b) $2^x = 32$\nFind the value of $x$.", [
    qIntro("x11-intro", S => { keys(S); lineOf(Q11())(S) }, { say: TOGETHER }),
    climbBeat("x11-climb", "Tap $\\times 2$ until you get to $32$.", { base: 2, n: 5, eq: Q11, end: "So $32$ is $2^5$." }),
    ask("x11-ask", "$2^x$ is the same as $2^5$. So what is $x$?", S => { keys(S, 2.4); ladder(S, powersOf(2, 5), { lit: 4, arrow: "\\times 2", topArrow: "+1" }) }, {
      answer: 5,
      slips: [{ v: "16", say: "$x$ is the index. How many $2$s multiply to make $32$?" }, { v: "6", say: "$2^6$ is $64$. Look at the powers of $2$." }],
      form: (_S, box) => row([Q11(), op("e2", "\\Rightarrow"), atom("x", "x"), op("e3", "="), box]),
      walk: [{ say: "Both sides are powers of $2$, so the indices are equal.", show: lit("a", "b") }],
    }),
  ]),
  ...inQuestion("(d) $\\dfrac{x^6}{x^m} = x^{-3}$\nFind $m$.", [
    qIntro("x12-intro", S => { keys(S); lineOf(Q12())(S) }, { say: TOGETHER }),
    pickBeat("x12-sub", "What does the left side come to?", S => { keys(S); S.eqFn = Q12 }, {
      options: ["$x^{6 - m}$", "$x^{6 + m}$", "$x^{6 \\div m}$"], answer: 0,
      notes: { 1: "Dividing takes the indices away.", 2: "The indices aren't divided. One is taken from the other." },
      then: S => { S.eqFn = () => lines("w", Q12(), row([atom("s", `x^{${c(YELLOW, "6 - m")}}`), op("e2", "="), atom("t", `x^{${c(YELLOW, "-3")}}`)])) },
      rightNote: "Both sides are powers of $x$ now.", after: 4400,
    }),
    ask("x12-ask", "So the indices are equal. What is $m$?", S => { keys(S) }, {
      answer: 9, neg: true,
      slips: [{ v: "3", say: "$6 - 3$ is $3$, not $-3$. $m$ is bigger than $6$." }, { v: "−9", say: "$6 - (-9)$ is $15$." }, { v: "−3", say: "That's the index on the right. $6 - m$ has to make $-3$." }],
      form: (_S, box) => lines("w", row([atom("s", `x^{${c(YELLOW, "6 - m")}}`), op("e2", "="), atom("t", `x^{${c(YELLOW, "-3")}}`)]), row([atom("c", "6 - m"), op("e3", "="), atom("d", "-3")]), row([atom("m", "m"), op("e4", "="), box])),
      walk: [{ say: "Move the $m$ across, and the $-3$ across.", show: lit("c", "d") }],
    }),
  ]),
  ...practise({ id: "x13", say: OWN, ask: LINES, card: "(a) $(y^k)^{-2} = y^5$\nFind the value of $k$.", kind: unknown("(y^{k})^{−2}=y^{5}", "k", ["y^{−2k}=y^{5}", "−2k=5", "k=−5÷2"], { vars: ["k", "y"] }) },
    { id: "x13-like", say: LIKE, card: "$(a^n)^{-3} = a^4$\nFind the value of $n$.", kind: unknown("(a^{n})^{−3}=a^{4}", "n", ["a^{−3n}=a^{4}", "−3n=4", "n=−4÷3"], { vars: ["n", "a"] }) }),
  ...inQuestion("(a) Solve.\n$27^k = 9$", [
    qIntro("x14-intro", S => { keys(S); lineOf(Q14())(S) }, { say: "The numbers aren't the same here. Let's do it together." }),
    indexAsk("x14-27", "$27$ is $3$ to what power?", (_S, box) => lines("w", Q14(), row([atom("c", "27"), op("e2", "="), box])), "3", 3, {
      slips: [{ v: "9", say: "$3 \\times 9$ is $27$, but the index counts the $3$s." }],
      walk: [{ say: "Keep multiplying by $3$, and count.", show: lit("a") }],
    }),
    indexAsk("x14-9", "And $9$ is $3$ to what power?", (_S, box) => lines("w", Q14(), row([atom("c", "9"), op("e2", "="), box])), "3", 2, {
      slips: [{ v: "3", say: "$3^3$ is $27$. How many $3$s make $9$?" }],
      walk: [{ say: "Keep multiplying by $3$, and count.", show: lit("b") }],
    }),
    pickBeat("x14-eq", "So what do the indices tell you?", S => { keys(S); S.eqFn = () => lines("w", Q14(), row([atom("p", `(3^{${c(YELLOW, "3")}})^{${c(YELLOW, "k")}}`), op("e2", "="), atom("t", `3^{${c(YELLOW, "2")}}`)])) }, {
      options: ["$3k = 2$", "$3 + k = 2$", "$k = 2$"], answer: 0,
      notes: { 1: "A power of a power multiplies the indices.", 2: "The $3$ in the bracket has an index too." },
    }),
    askFrac("x14-ask", "What is $k$? Write it as a fraction.", S => { keys(S) }, {
      top: 2, bot: 3,
      slips: [{ v: "3/2", say: "$3$ multiplies $k$, so divide by $3$. It's $2 \\div 3$." }],
      form: (_S, boxes) => lines("w", Q14(), row([atom("f", "3k"), op("e3", "="), atom("g", "2")]), row([atom("k", "k"), op("e4", "="), boxes])),
      walk: [{ say: "$3$ multiplies $k$, so divide by it.", show: lit("f", "g") }],
    }),
  ]),
  ...practise({ id: "x15", say: OWN, ask: "Make both sides powers of the same number.", card: "(b) Find $n$, where $4^n = 2^{n - 1}$.", kind: unknown("4^{n}=2^{n−1}", "n", ["2^{2n}=2^{n−1}", "2n=n−1", "n=−1"]) },
    { id: "x15-like", say: LIKE, card: "Find $n$, where $9^n = 3^{n + 2}$.", kind: unknown("9^{n}=3^{n+2}", "n", ["3^{2n}=3^{n+2}", "2n=n+2", "n=2"]) }),
]

// ── check yourself ───────────────────────────────────────────────────────

const CHECK: Beat[] = checkUp("c", [
  { id: "c1", what: "multiplying powers", say: "", made: true, card: "Simplify $5b^{-2} \\times 4b^6$.", kind: power("5b^{−2}×4b^{6}", ["20b^{4}"]),
    like: { id: "c1-like", say: "One more to multiply.", card: "Simplify $3m^{-1} \\times 7m^5$.", kind: power("3m^{−1}×7m^{5}", ["21m^{4}"]) } },
  { id: "c2", what: "dividing powers", say: "", made: true, card: "Simplify $\\dfrac{6a^3b^5}{9a^4b^2}$.", kind: power("6a^{3}b^{5}÷(9a^{4}b^{2})", ["2b^{3}÷(3a)"]),
    like: { id: "c2-like", say: "One more to divide.", card: "Simplify $\\dfrac{10p^2q^7}{4p^5q^3}$.", kind: power("10p^{2}q^{7}÷(4p^{5}q^{3})", ["5q^{4}÷(2p^{3})"]) } },
  { id: "c3", what: "a power on a bracket", say: "", made: true, card: "Simplify $(2m^3)^4$.", kind: power("(2m^{3})^{4}", ["16m^{12}"]),
    like: { id: "c3-like", say: "One more with a power on a bracket.", card: "Simplify $(3n^5)^3$.", kind: power("(3n^{5})^{3}", ["27n^{15}"]) } },
  { id: "c4", what: "a fraction in a bracket", say: "", made: true, card: "Simplify $\\left(\\dfrac{25}{y^4}\\right)^{-\\frac{1}{2}}$.", kind: power("(25÷y^{4})^{−1÷2}", ["(y^{4}÷25)^{1÷2}", "y^{2}÷5"]),
    like: { id: "c4-like", say: "One more with a fraction in a bracket.", card: "Simplify $\\left(\\dfrac{27}{p^6}\\right)^{-\\frac{1}{3}}$.", kind: power("(27÷p^{6})^{−1÷3}", ["(p^{6}÷27)^{1÷3}", "p^{2}÷3"]) } },
  { id: "c5", what: "an unknown index", say: "", made: true, card: "$8^k = 4$\nFind the value of $k$.", kind: unknown("8^{k}=4", "k", ["2^{3k}=2^{2}", "3k=2", "k=2÷3"]),
    like: { id: "c5-like", say: "One more with an unknown index.", card: "$9^k = 27$\nFind the value of $k$.", kind: unknown("9^{k}=27", "k", ["3^{2k}=3^{3}", "2k=3", "k=3÷2"]) } },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the index rules work the same with letters.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Multiplying adds the indices. Dividing takes them away.",
          "A power of a power multiplies the indices, and it goes to every part of a bracket.",
          "A minus in the index means one over, so a fraction turns over.",
          "An index of $\\frac{1}{2}$ is a square root and $\\frac{1}{3}$ is a cube root.",
          "For an unknown index, make both sides powers of the same number.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MUL, ...DIV, ...BRK, ...FRACB, ...UNK, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["mu-open", "Multiplying"],
  ["dv-open", "Dividing"],
  ["pb-open", "Powers of brackets"],
  ["x6-intro", "Fractions in brackets"],
  ["x11-intro", "Unknown indices"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
