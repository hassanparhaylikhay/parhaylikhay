/**
 * Algebraic fractions (2.3) on the open board.
 *
 * By hand first: the student taps what is on the top and on the bottom, and
 * both are struck out (2 × 3 × x over 3 × 3 × x × x). They put x = 1 into
 * (x + 3)/(x + 5) and see that an x that is added can't cancel. They tap the
 * fraction that turns over, cut a bar until its parts are as small as the
 * other bar's, and drag each bottom onto the other fraction. Each new thing in
 * a question has a small step of its own before it: a top that cancels away
 * to 1, a top with two terms, a minus in front of a whole top, letters on the
 * bottom. The first exam question of each kind is guided, a step at a time;
 * the rest are done on the open board.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w24_11 Q24 (2x − 1)/(2x); w23_11 Q21(c) 2c/(2c + 3), like it w22_12 Q25
 * x/(x + 3); w16_22 Q2(b) 1/5; s23_22 Q2(c) mn²/6; s19_22 Q5(a)(ii)
 * (b + 3)/3; w20_22 (b) 2v⁵/5; w22_21 (b) 2(x − 2)/x; s22_11 Q13(b) 17b/9;
 * w23_12 Q19 (9x + 2)/16; s17_21 (c) (p + 5)/4; s18_12 Q9(a) 19/(6a), like it
 * s19_22 Q5(a)(i) 7a/(12b); w21_11 Q23(b) (5x + 7)/((x − 4)(x + 5)); s21_12
 * Q22 (5x + 1)/((x − 7)(x + 5)); s23_21 Q6(d) (2x + 7)/((x − 1)(2x + 1)),
 * like it s22_12 (b) (x + 13)/((x − 2)(2x + 1)). The check: s24_21 (c)
 * (2k + 1)/(k + 3), like it w18_22 Q3(b) (2v + 3)/(v + 4); s17_22 Q5(a)
 * 9/(10x); w21_22 (d) (5x + 19)/((x − 5)(2x + 1)), like it w17_22 Q5(a)
 * (14 − x)/((x − 2)(x + 1)).
 *
 * Colours: what cancels pink (and struck), the common bottom yellow, what each
 * top is multiplied by blue; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, barOf, resetBeat } from "./scene"
import { type Beat, look, lit, room, ask, askAlg, askBoxes, multiBox, pickBeat, stack, inQuestion, qIntro, withSay, tapAtoms } from "./kit"
import { lineOf } from "./algrow"
import { P, add, expandMistakes, type Mistake } from "./poly"
import { type Factored, type Two, cutBeat, flipBeat, flipped, shareBeat, shareRow, strikeBeat, struck, xBars } from "./cancel-byhand"
import { type Expr, exprKind } from "./openexpr"
import { checkUp, lookBack, practise } from "./open-kit"

const TOGETHER = "A past paper question. Let's do it together.", OWN = "Now one on your own.", LINES = "Write each line, as you would on paper.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."
/** (two fractions that multiply need the × key) */
const TIMES: Partial<Expr> = { ops: ["×"] }
const single = (from: string, model: string[], more: Partial<Expr> = {}) => exprKind({ from, form: "fraction", model, ...more })

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
/** A fraction of two tex pieces (or nodes). */
const F = (id: string, t: string | ENode, b: string | ENode, o: { tcol?: string; bcol?: string } = {}): ENode =>
  frac(id, typeof t === "string" ? atom(`${id}t`, t, { col: o.tcol }) : t, typeof b === "string" ? atom(`${id}b`, b, { col: o.bcol }) : b)
const FOPS = ["x²", "÷"]
/** Mistakes in one part of a sum, the rest right. */
const plus = (ms: Mistake[], rest: string): Mistake[] => ms.map(m => ({ p: add(m.p, P(rest)), say: m.say }))
/** The question with "= [box]" after it, or on the line under it. */
const after = (q: () => ENode) => (_S: Scene, box: ENode) => row([q(), op("ae", "="), box])
/** What is left after the cancelling: the struck fraction, then "= [box]". */
const leftOf = (o: Factored) => (_S: Scene, box: ENode) => row([struck(o), op("ae", "="), box])

// ── 1. Simplifying ───────────────────────────────────────────────────────

const N1: Factored = { lead: [F("a", "6", "8")], tops: [["2", "3"]], bottoms: [["2", "4"]] }
const L1: Factored = { lead: [F("p", "6x", "9x^2")], tops: [["2", "3", "x"]], bottoms: [["3", "3", "x", "x"]] }
const B1: Factored = { tops: [["(x+3)", "(x−3)"]], bottoms: [["x", "(x+3)"]] }
const ONE: Factored = { tops: [["(x+2)"]], bottoms: [["3", "(x+2)"]] }
const Q1 = () => F("q", "2x^2 + 5x - 3", "2x^2 + 6x")

const SIMPLIFY: Beat[] = [
  strikeBeat("af-num", "Tap a number that is on the top and the bottom.", N1, "Both are divided by $2$, so it's $\\dfrac{3}{4}$."),
  strikeBeat("af-alg", "Now with letters. Strike out whatever is in both.", L1, "Nothing else is in both."),
  askAlg("af-left", "What fraction is left?", S => { keys(S) }, {
    target: "2÷(3x)", vars: ["x"], algOps: FOPS, form: "fraction",
    slips: [
      { v: "2÷3", say: "There were two $x$s on the bottom. One of them is left." },
      { v: "2x÷3", say: "The $x$ that is left is on the bottom." },
      { v: "2÷(3x²)", say: "One $x$ on the bottom was struck out too." },
    ],
    form2: leftOf(L1),
    walk: [{ say: "Only a $2$ is left on the top.", show: lit("t00") }, { say: "A $3$ and an $x$ are left on the bottom.", show: lit("b01", "b03") }],
  }),
  ...practise({ id: "as-a1", say: "Simplify this one.", ask: LINES, kind: single("10y²÷(15y)", ["2y÷3"], { end: "Yes, $5$ and one $y$ cancel." }) },
    { id: "as-a1-like", say: LIKE, kind: single("8a÷(12a²)", ["2÷(3a)"]) }),
  askBoxes("af-try", "Can these $x$s cancel? Put $x = 1$ in and see.", S => { keys(S) }, {
    n: 2, shape: "split", typed: "4\n6", answer: 4,
    check: (_S, [t, b]) => (t === 4 && b === 6 ? { v: "right" } : { v: "wrong", say: t !== 4 ? "The top is $x + 3$. Put $1$ where the $x$ is." : "The bottom is $x + 5$. Put $1$ where the $x$ is." }),
    form: S => row([F("m", "x + 3", "x + 5"), op("me", "="), frac("mr", multiBox(S, 0), multiBox(S, 1))]),
    walk: [{ say: "The top is $1 + 3$.", show: lit("mt") }, { say: "The bottom is $1 + 5$.", show: lit("mb") }],
  }),
  pickBeat("af-try2", "Without the $x$s it would be $\\dfrac{3}{5}$. Is $\\dfrac{4}{6}$ the same?", S => {
    keys(S); S.eqFn = () => row([F("m", "x + 3", "x + 5"), op("me", "="), F("mr", "4", "6")])
  }, {
    options: ["No, it isn't", "Yes, it is"], answer: 0,
    notes: { 1: "$\\dfrac{4}{6}$ is $\\dfrac{2}{3}$, and that's more than $\\dfrac{3}{5}$." },
    rightNote: "So an $x$ that is added can't cancel. Only things that multiply can.", after: 4600,
  }),
  askAlg("af-top", "So factorise first. What is the top as two brackets?", S => { keys(S) }, {
    target: "(x+3)(x−3)", vars: ["x"], form: "factorised",
    slips: [{ v: "(x−3)²", say: "One bracket has a plus, so the $x$ terms cancel." }, { v: "x(x−9)", say: "$9$ has no $x$ in it. $x^2 - 9$ is a square take away a square." }],
    form2: (_S, box) => row([F("g", "x^2 - 9", "x^2 + 3x"), op("ge", "="), frac("gr", box, atom("gx", "\\phantom{x(x + 3)}"))]),
    walk: [{ say: "It's a square take away a square, $x^2 - 3^2$.", show: lit("gt") }],
  }),
  askAlg("af-bot", "Now factorise the bottom, $x^2 + 3x$.", S => { keys(S) }, {
    target: "x(x+3)", vars: ["x"], form: "factorised",
    form2: (_S, box) => row([F("g", "x^2 - 9", "x^2 + 3x"), op("ge", "="), frac("gr", row([atom("t00", "(x + 3)"), atom("t01", "(x - 3)")]), box)]),
    walk: [{ say: "$x$ goes into both terms.", show: lit("gb") }],
  }),
  strikeBeat("af-tap", "Now tap what is on the top and the bottom.", B1, "Yes, the whole bracket cancels."),
  askAlg("af-res", "What fraction is left?", S => { keys(S) }, {
    target: "(x−3)÷x", vars: ["x"], algOps: FOPS, form: "fraction",
    slips: [
      { v: "−3", say: "The $x$ on the top is part of $x - 3$, so it can't cancel." },
      { v: "x÷(x−3)", say: "That's upside down. $(x - 3)$ is on the top." },
      { v: "x−3", say: "The $x$ on the bottom is still there." },
    ],
    form2: leftOf(B1),
    walk: [{ say: "$(x - 3)$ is left on the top.", show: lit("t01") }, { say: "$x$ is left on the bottom.", show: lit("b00") }],
  }),
  ...inQuestion("Simplify.\n$\\dfrac{2x^2 + 5x - 3}{2x^2 + 6x}$", [
    qIntro("x1-intro", S => { keys(S); lineOf(Q1())(S) }, { say: TOGETHER }),
    askAlg("x1-top", "Factorise the top, $2x^2 + 5x - 3$.", S => { keys(S) }, {
      target: "(2x−1)(x+3)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", Q1(), row([atom("tl", "\\text{top}"), op("te", "="), box])),
      walk: [
        { say: "$2 \\times (-3) = -6$. Two numbers that multiply to $-6$ and add to $5$.", show: lit("qt") },
        { say: "$6$ and $-1$. Split the middle, then factorise in pairs.", tex: "2x^2 + 6x - x - 3", show: lit("qt") },
      ],
    }),
    askAlg("x1-bot", "Now factorise the bottom, $2x^2 + 6x$.", S => { keys(S) }, {
      target: "2x(x+3)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", Q1(), row([atom("bl", "\\text{bottom}"), op("be", "="), box])),
      walk: [{ say: "$2$ and $x$ go into both terms.", show: lit("qb") }],
    }),
    askAlg("x1-ans", "Now cancel what is in both.", S => { keys(S) }, {
      target: "(2x−1)÷(2x)", vars: ["x"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "(5x−3)÷(6x)", say: "$2x^2$ is a term, not a factor, so it can't cancel. Use the brackets." },
        { v: "(2x−1)÷2", say: "Only $(x + 3)$ cancels. The bottom keeps $2x$." },
        { v: "(2x−1)÷x", say: "Only $(x + 3)$ cancels. The bottom keeps $2x$." },
        { v: "−1", say: "The $2x$ on the top is part of $2x - 1$, so it can't cancel." },
      ],
      form2: (_S, box) => lines("w", Q1(), row([op("e", "="), F("f", "(2x - 1)(x + 3)", "2x(x + 3)"), op("e2", "="), box])),
      walk: [
        { say: "$(x + 3)$ is on the top and the bottom.", show: lit("ft", "fb") },
        { say: "Write what is left on the top over what is left on the bottom.", show: lit("e2") },
      ],
    }),
  ]),
  ...practise({ id: "x2", say: OWN, ask: LINES, card: "(c) Simplify $\\dfrac{2c^2 - 8c}{2c^2 - 5c - 12}$.", kind: single("(2c²−8c)÷(2c²−5c−12)", ["2c(c−4)÷((2c+3)(c−4))", "2c÷(2c+3)"]) },
    { id: "x2-like", say: REAL, card: "Simplify $\\dfrac{x^2 - 4x}{x^2 - x - 12}$.", kind: single("(x²−4x)÷(x²−x−12)", ["x(x−4)÷((x−4)(x+3))", "x÷(x+3)"]) }),
  strikeBeat("af-one", "Strike out what is in both.", ONE, "The whole top cancelled."),
  askAlg("af-one2", "What number is left on the top?", S => { keys(S) }, {
    target: "1", vars: ["x"],
    slips: [{ v: "0", say: "A bracket divided by itself is $1$, not $0$." }, { v: "3", say: "The $3$ is on the bottom." }],
    form2: (_S, box) => row([struck(ONE), op("ae", "="), frac("or", box, atom("o3", "3"))]),
    walk: [{ say: "Anything divided by itself is $1$.", tex: "7 \\div 7", show: lit("t00", "b01") }],
  }),
  ...practise({ id: "x3", say: "Try this one.", ask: LINES, card: "(b) Simplify $\\dfrac{h - k}{5h - 5k}$.", kind: single("(h−k)÷(5h−5k)", ["(h−k)÷(5(h−k))", "1÷5"]) },
    { id: "x3-like", say: LIKE, card: "Simplify $\\dfrac{4a + 4b}{a + b}$.", kind: single("(4a+4b)÷(a+b)", ["4(a+b)÷(a+b)", "4"]) }),
]

// ── 2. Multiplying and dividing ──────────────────────────────────────────

const M1: Factored = { lead: [F("p", "4x", "9"), op("pm", "\\times"), F("r", "3", "2x")], tops: [["2", "2", "x", "3"]], bottoms: [["3", "3", "2", "x"]] }
const Q4 = () => row([F("q1", "3m^2n", "10"), op("qx", "\\times"), F("q2", "5n", "9m")])

const MULDIV: Beat[] = [
  strikeBeat("am-cross", "Multiply the tops and the bottoms. Strike out what is in both.", M1, "That's easier than multiplying first."),
  askAlg("am-left", "What fraction is left?", S => { keys(S) }, {
    target: "2÷3", vars: ["x"], algOps: FOPS, form: "fraction",
    slips: [{ v: "3÷2", say: "That's upside down. A $2$ is left on the top." }, { v: "2÷(3x)", say: "The $x$ is struck out on both." }],
    form2: (_S, box) => row([struck({ ...M1, lead: undefined }), op("ae", "="), box]),
    walk: [{ say: "One $2$ is left on the top.", show: lit("t01") }, { say: "One $3$ is left on the bottom.", show: lit("b01") }],
  }),
  ...inQuestion("(c) Write $\\dfrac{3m^2n}{10} \\times \\dfrac{5n}{9m}$ as a single fraction in its simplest form.", [
    qIntro("x4-intro", S => { keys(S); lineOf(Q4())(S) }, { say: TOGETHER }),
    askAlg("x4-top", "Multiply the tops.", S => { keys(S) }, {
      target: "15m²n²", vars: ["m", "n"],
      slips: [{ v: "15m²n", say: "There's an $n$ in both tops. $n \\times n$ is $n^2$." }, { v: "8m²n²", say: "That's $3 + 5$. Here they multiply." }],
      form2: (_S, box) => lines("w", Q4(), row([op("e", "="), frac("mr", box, atom("mb", "\\phantom{90m}"))])),
      walk: [{ say: "The numbers make $3 \\times 5$.", show: lit("q1t", "q2t") }, { say: "Then the letters. There's an $n$ in both.", show: lit("q1t", "q2t") }],
    }),
    askAlg("x4-bot", "Now multiply the bottoms.", S => { keys(S) }, {
      target: "90m", vars: ["m", "n"],
      form2: (_S, box) => lines("w", Q4(), row([op("e", "="), frac("mr", atom("mt", "15m^2n^2"), box)])),
      walk: [{ say: "It's $10 \\times 9m$.", show: lit("q1b", "q2b") }],
    }),
    askAlg("x4-ans", "Now cancel. Write the fraction in its simplest form.", S => { keys(S) }, {
      target: "mn²÷6", vars: ["m", "n"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "m²n²÷6", say: "The $m$ on the bottom cancels one $m$ on the top." },
        { v: "n²÷6", say: "Only one $m$ cancels. One is left on the top." },
        { v: "6mn²", say: "$15$ goes into $90$ six times, so the $6$ is on the bottom." },
      ],
      form2: (_S, box) => lines("w", Q4(), row([op("e", "="), frac("mr", atom("mt", "15m^2n^2"), atom("mb", "90m")), op("e2", "="), box])),
      walk: [{ say: "$15$ goes into $15$ and $90$.", show: lit("mt", "mb") }, { say: "And one $m$ is in both.", show: lit("mt", "mb") }],
    }),
  ]),
  ...practise({ id: "x5", say: OWN, ask: "Factorise what you can first.", card: "Express as a single fraction, in its simplest form.\n(ii) $\\dfrac{b^2 - 9}{6} \\times \\dfrac{2}{b - 3}$", kind: single("(b²−9)÷6×2÷(b−3)", ["(b+3)(b−3)÷6×2÷(b−3)", "(b+3)÷3"], TIMES) },
    { id: "x5-like", say: LIKE, card: "Express as a single fraction, in its simplest form.\n$\\dfrac{x^2 - 16}{10} \\times \\dfrac{5}{x + 4}$", kind: single("(x²−16)÷10×5÷(x+4)", ["(x+4)(x−4)÷10×5÷(x+4)", "(x−4)÷2"], TIMES) }),
  flipBeat("am-flip", "To divide, one of them turns over. Tap it.", { a: ["x", "4"], b: ["x^2", "6"], then: "Yes, the second one. Now they multiply." }),
  askAlg("am-flip2", "So what is it?", S => { keys(S) }, {
    target: "3÷(2x)", vars: ["x"], algOps: FOPS, form: "fraction",
    slips: [
      { v: "x³÷24", say: "Use the second fraction turned over, $\\dfrac{6}{x^2}$." },
      { v: "2x÷3", say: "That's upside down. The $x^2$ is on the bottom now." },
      { v: "3÷2", say: "Only one $x$ cancels. One is left on the bottom." },
    ],
    form2: after(() => flipped(["x", "4"], ["x^2", "6"])),
    walk: [{ say: "Top times top is $6x$. Bottom times bottom is $4x^2$.", tex: "\\dfrac{6x}{4x^2}", show: lit("vat", "vbb") }, { say: "$2$ and one $x$ are in both.", show: lit("vab", "vbt") }],
  }),
  ...practise({ id: "x6", say: "Now a division.", ask: LINES, card: "(b) Simplify $\\dfrac{6t^2v^3}{5} \\div \\dfrac{3t^2}{v^2}$.", kind: single("(6t²v^{3}÷5)÷(3t²÷v²)", ["6t²v^{3}÷5×v²÷(3t²)", "2v^{5}÷5"], { tex: "\\dfrac{6t^2v^3}{5} \\div \\dfrac{3t^2}{v^2}", ops: ["×", "xⁿ"] }) },
    { id: "x6-like", say: LIKE, card: "Simplify $\\dfrac{8a^3b}{3} \\div \\dfrac{2a}{b}$.", kind: single("(8a^{3}b÷3)÷(2a÷b)", ["8a^{3}b÷3×b÷(2a)", "4a^{2}b^{2}÷3"], { tex: "\\dfrac{8a^3b}{3} \\div \\dfrac{2a}{b}", ops: ["×", "xⁿ"] }) }),
  ...practise({ id: "x7", say: "Here you factorise too.", ask: LINES, card: "(b) Write as a single fraction in its simplest form.\n$\\dfrac{x^2 - 4}{2} \\div \\dfrac{x^2 + 2x}{4}$", kind: single("((x²−4)÷2)÷((x²+2x)÷4)", ["(x²−4)÷2×4÷(x²+2x)", "(x+2)(x−2)÷2×4÷(x(x+2))", "2(x−2)÷x"], { tex: "\\dfrac{x^2 - 4}{2} \\div \\dfrac{x^2 + 2x}{4}", ops: ["×"] }) },
    { id: "x7-like", say: LIKE, card: "Write as a single fraction in its simplest form.\n$\\dfrac{y^2 - 9}{3} \\div \\dfrac{y^2 - 3y}{6}$", kind: single("((y²−9)÷3)÷((y²−3y)÷6)", ["(y²−9)÷3×6÷(y²−3y)", "(y+3)(y−3)÷3×6÷(y(y−3))", "2(y+3)÷y"], { tex: "\\dfrac{y^2 - 9}{3} \\div \\dfrac{y^2 - 3y}{6}", ops: ["×"] }) }),
]

// ── 3. Adding and taking away ────────────────────────────────────────────

const BARS = { n: 3, k: 2, m: 9 }
const Q8 = () => row([F("q1", "4b", "3"), op("qp", "+"), F("q2", "5b", "9")])

const ADD: Beat[] = [
  cutBeat("aa-cut", "Tap the top bar to cut it into ninths.", { ...BARS, still: "Those are sixths, still bigger than ninths.", end: "Now all the parts are the same size." }),
  askAlg("aa-nin", "How many ninths is $\\dfrac{2x}{3}$ now?", S => { xBars(S, { ...BARS, cut: 9 }) }, {
    target: "6x", vars: ["x"],
    slips: [{ v: "2x", say: "Count the blue parts. Each third was cut in $3$." }, { v: "6", say: "Six ninths of $x$, so the top is $6x$." }],
    form2: (_S, box) => row([F("a", "2x", "3", { tcol: BLUE }), op("ae", "="), frac("n", box, atom("nb", "9"))]),
    walk: [{ say: "$3 \\times 3$ makes $9$, so the top is multiplied by $3$ too.", show: lit("ab", "nb") }],
  }),
  askAlg("aa-sum", "So what do they add up to?", S => { xBars(S, { ...BARS, cut: 9 }) }, {
    target: "7x÷9", vars: ["x"], algOps: FOPS, form: "fraction",
    slips: [{ v: "7x÷18", say: "The parts are still ninths. Only the tops add." }],
    form2: (_S, box) => row([F("n", atom("nt", "6x", { col: BLUE }), "9"), op("np", "+"), F("m", "x", "9", { tcol: PINK }), op("ae", "="), box]),
    walk: [{ say: "Six ninths and one more ninth. The bottom stays $9$.", show: lit("nt", "mt") }],
    then: S => { const sg = S.bars?.segs.find(x => x.id === "lb"); if (sg) { sg.bar = "a"; sg.from = 6 / 9; sg.to = 7 / 9 } const b = barOf(S, "b"); if (b) b.op = 0.25 },
  }),
  ...inQuestion("(b) Write as a single fraction in its simplest form.\n$\\dfrac{4b}{3} + \\dfrac{5b}{9}$", [
    qIntro("x8-intro", S => { keys(S); lineOf(Q8())(S) }, { say: TOGETHER }),
    ask("x8-bot", "What is the smallest bottom that $3$ and $9$ both go into?", S => { keys(S) }, {
      answer: 9,
      form: (_S, box) => lines("w", Q8(), row([atom("cb", "\\text{bottom}"), op("ce", "="), box])),
      slips: [{ v: "12", say: "Adding them doesn't help. $9$ doesn't go into $12$." }, { v: "3", say: "$9$ doesn't go into $3$." }, { v: "27", say: "They do both go into $27$, but a smaller one works." }, { v: "18", say: "They do both go into $18$, but a smaller one works." }],
      walk: [{ say: "Does $3$ go into $9$? And $9$ into $9$?", show: lit("q1b", "q2b") }],
    }),
    askAlg("x8-top", "So write $\\dfrac{4b}{3}$ over $9$.", S => { keys(S) }, {
      target: "12b", vars: ["b"],
      slips: [{ v: "4b", say: "The bottom was multiplied by $3$, so the top is too." }, { v: "10b", say: "The bottom was multiplied by $3$, not added to." }],
      form2: (_S, box) => lines("w", Q8(), row([op("e", "="), frac("u1", box, atom("u1b", "9", { col: YELLOW })), op("up", "+"), F("u2", "5b", "9", { bcol: YELLOW })])),
      walk: [{ say: "$3 \\times 3$ makes $9$. Do the same to the top.", show: lit("q1b", "u1b") }],
    }),
    askAlg("x8-ans", "Now add the tops.", S => { keys(S) }, {
      target: "17b÷9", vars: ["b"], algOps: FOPS, form: "fraction",
      slips: [{ v: "17b÷18", say: "The bottom stays $9$. Only the tops add." }, { v: "17b", say: "It's still over $9$." }],
      form2: (_S, box) => lines("w", Q8(), row([op("e", "="), F("u1", "12b", "9", { bcol: YELLOW }), op("up", "+"), F("u2", "5b", "9", { bcol: YELLOW }), op("e2", "="), box])),
      walk: [{ say: "It's $12b + 5b$, and the bottom stays $9$.", show: lit("u1t", "u2t") }],
    }),
  ]),
  askAlg("aa-all", "Now a top with two terms. Write it over $8$.", S => { keys(S) }, {
    target: "2x+2", also: ["2(x+1)"], vars: ["x"],
    slips: [{ v: "2x+1", say: "The whole top is multiplied by $2$, so the $1$ is too." }, { v: "x+2", say: "The whole top is multiplied by $2$, so the $x$ is too." }, { v: "x+1", say: "The bottom was multiplied by $2$, so the top is too." }, { v: "x+5", say: "The bottom was multiplied by $2$, not added to." }],
    form2: (_S, box) => row([F("a", "x + 1", "4"), op("ae", "="), frac("n", box, atom("nb", "8", { col: YELLOW }))]),
    walk: [{ say: "$4 \\times 2$ makes $8$, so it's $2$ times the whole top.", tex: "2(x + 1)", show: lit("ab", "nb") }],
  }),
  ...practise({ id: "x9", say: OWN, ask: LINES, card: "Express as a single fraction in its simplest form.\n$\\dfrac{x + 1}{8} + \\dfrac{3x}{4} - \\dfrac{5x}{16}$", kind: single("(x+1)÷8+3x÷4−5x÷16", ["(2(x+1)+12x−5x)÷16", "(2x+2+12x−5x)÷16", "(9x+2)÷16"]) },
    { id: "x9-like", say: LIKE, card: "Express as a single fraction in its simplest form.\n$\\dfrac{x + 2}{6} + \\dfrac{2x}{3} - \\dfrac{x}{12}$", kind: single("(x+2)÷6+2x÷3−x÷12", ["(2(x+2)+8x−x)÷12", "(2x+4+8x−x)÷12", "(9x+4)÷12"]) }),
  askAlg("aa-min", "Take away the whole top. What do you get?", S => { keys(S) }, {
    target: "4x+3", vars: ["x"],
    slips: [{ v: "4x−3", say: "The minus is for both terms. $-(-3)$ is $+3$." }, { v: "6x−3", say: "Here it's a take away, $5x - x$." }, { v: "6x+3", say: "The $x$ is taken away too, so $5x - x$." }],
    form2: (_S, box) => row([F("a", "5x", "4"), op("am", "-", { col: PINK }), F("b", "x - 3", "4"), op("ae", "="), frac("n", box, atom("nb", "4", { col: YELLOW }))]),
    walk: [{ say: "Keep the second top in a bracket.", tex: "5x - (x - 3)", show: lit("am", "bt") }, { say: "The minus changes both signs in it.", show: lit("am", "bt") }],
  }),
  ...practise({ id: "x10", say: "Here's one with a minus.", ask: LINES, card: "(c) Express as a single fraction in its simplest form $\\dfrac{(p + 1)}{2} - \\dfrac{(p - 3)}{4}$.", kind: single("(p+1)÷2−(p−3)÷4", ["(2(p+1)−(p−3))÷4", "(2p+2−p+3)÷4", "(p+5)÷4"]) },
    { id: "x10-like", say: LIKE, card: "Express as a single fraction in its simplest form.\n$\\dfrac{y + 2}{3} - \\dfrac{y - 1}{6}$", kind: single("(y+2)÷3−(y−1)÷6", ["(2(y+2)−(y−1))÷6", "(2y+4−y+1)÷6", "(y+5)÷6"]) }),
  askAlg("aa-let", "Letters on the bottom now. What do $2a$ and $3a$ both go into?", S => { keys(S) }, {
    target: "6a", vars: ["a"],
    prefer: t => (t === "6a" ? undefined : "That works too, but a smaller one does as well."),
    slips: [{ v: "5a", say: "Adding them doesn't help. $2$ doesn't go into $5$." }, { v: "a", say: "$2a$ is bigger than $a$, so it can't go into it." }, { v: "6", say: "There's an $a$ in both bottoms, so it needs an $a$." }],
    also: ["6a²", "12a"],
    form2: (_S, box) => lines("w", row([F("q1", "1", "2a"), op("qp", "+"), F("q2", "1", "3a")]), row([atom("cb", "\\text{bottom}"), op("ce", "="), box])),
    walk: [{ say: "What do $2$ and $3$ both go into?", show: lit("q1b", "q2b") }, { say: "Then keep the $a$.", show: lit("q1b", "q2b") }],
  }),
  ...practise({ id: "x11", say: OWN, ask: LINES, card: "Express each of the following as a single fraction in its simplest form.\n(a) $\\dfrac{2}{3a} + \\dfrac{5}{2a}$", kind: single("2÷(3a)+5÷(2a)", ["4÷(6a)+15÷(6a)", "19÷(6a)"]) },
    { id: "x11-like", say: REAL, card: "Express as a single fraction, in its simplest form.\n(i) $\\dfrac{3a}{4b} - \\dfrac{a}{6b}$", kind: single("3a÷(4b)−a÷(6b)", ["9a÷(12b)−2a÷(12b)", "7a÷(12b)"]) }),
]

// ── 4. Brackets on the bottom ────────────────────────────────────────────

const D1: Two = { tops: ["2", "3"], bots: ["x − 1", "x + 2"], sign: "+" }
const Q12 = () => row([F("q1", "3", "x - 4"), op("qp", "+"), F("q2", "2", "x + 5")])

const BRACKETS: Beat[] = [
  shareBeat("ab-share", "Make the bottoms the same. Drag each one onto the other fraction.", D1, "Both bottoms are the same now."),
  askAlg("ab-top", "So add the tops, $2(x + 2)$ and $3(x - 1)$.", S => { keys(S) }, {
    target: "5x+1", vars: ["x"],
    mistakes: [...plus(expandMistakes("2", ["x", "2"]), "3x−3"), ...plus(expandMistakes("3", ["x", "−1"]), "2x+4")],
    form2: (_S, box) => lines("w", shareRow(D1, [0, 1]), row([op("ae", "="), frac("n", box, atom("nb", "(x - 1)(x + 2)", { col: YELLOW }))])),
    walk: [{ say: "$2(x + 2)$ is $2x + 4$.", tex: "2x + 4 + 3(x - 1)", show: lit("n0", "c0t") }, { say: "$3(x - 1)$ is $3x - 3$. Collect the like terms.", show: lit("n1", "c1t") }],
  }),
  ...inQuestion("(b) Write as a single fraction in its simplest form.\n$\\dfrac{3}{x - 4} + \\dfrac{2}{x + 5}$", [
    qIntro("x12-intro", S => { keys(S); S.eqFn = Q12; look(S, ["eq"]) }, { say: TOGETHER }),
    askAlg("x12-bot", "What will the bottom be?", S => { keys(S) }, {
      target: "(x−4)(x+5)", vars: ["x"], form: "factorised",
      slips: [{ v: "2x+1", say: "Bottoms aren't added. Multiply the two of them." }],
      form2: (_S, box) => lines("w", Q12(), row([atom("cb", "\\text{bottom}"), op("ce", "="), box])),
      walk: [{ say: "Both bottoms have to go into it, so multiply them. Leave the brackets.", show: lit("q1b", "q2b") }],
    }),
    tapAtoms("x12-tap", "Tap what the $3$ has to be multiplied by.", S => { keys(S); S.eqFn = () => lines("w", Q12(), row([op("e", "="), F("r", "3(\\phantom{x + 5}) + 2(\\phantom{x - 4})", "(x - 4)(x + 5)", { bcol: YELLOW })])) }, {
      taps: ["q1b", "q2b"], right: ["q2b"], notes: { q1b: "It has $x - 4$ already. The other bottom is what it needs." },
      then: S => { S.eqFn = () => lines("w", Q12(), row([op("e", "="), F("r", "3(x + 5) + 2(x - 4)", "(x - 4)(x + 5)", { bcol: YELLOW })])) },
    }),
    askAlg("x12-top", "Now work out the top.", S => { keys(S) }, {
      target: "5x+7", vars: ["x"],
      mistakes: [...plus(expandMistakes("3", ["x", "5"]), "2x−8"), ...plus(expandMistakes("2", ["x", "−4"]), "3x+15")],
      form2: (_S, box) => lines("w", Q12(), row([op("e", "="), F("r", "3(x + 5) + 2(x - 4)", "(x - 4)(x + 5)", { bcol: YELLOW })]), row([op("e2", "="), frac("f", box, atom("fb", "(x - 4)(x + 5)", { col: YELLOW }))])),
      walk: [{ say: "$3(x + 5)$ is $3x + 15$.", tex: "3x + 15 + 2(x - 4)", show: lit("rt") }, { say: "$2(x - 4)$ is $2x - 8$. Collect the like terms.", show: lit("rt") }],
    }),
  ]),
  ...practise({ id: "x13", say: OWN, ask: LINES, card: "Express as a single fraction in its simplest form.\n$\\dfrac{3}{x - 7} + \\dfrac{2}{x + 5}$", kind: single("3÷(x−7)+2÷(x+5)", ["(3(x+5)+2(x−7))÷((x−7)(x+5))", "(3x+15+2x−14)÷((x−7)(x+5))", "(5x+1)÷((x−7)(x+5))"]) },
    { id: "x13-like", say: LIKE, card: "Express as a single fraction in its simplest form.\n$\\dfrac{5}{x - 3} + \\dfrac{2}{x + 1}$", kind: single("5÷(x−3)+2÷(x+1)", ["(5(x+1)+2(x−3))÷((x−3)(x+1))", "(5x+5+2x−6)÷((x−3)(x+1))", "(7x−1)÷((x−3)(x+1))"]) }),
  askAlg("ab-min", "Now with a minus between them.", S => { keys(S) }, {
    target: "7−x", vars: ["x"],
    slips: [{ v: "1−x", say: "$-3 \\times (-1)$ is $+3$. The minus is for both terms." }, { v: "5x+1", say: "This time it's a take away." }],
    mistakes: [...plus(expandMistakes("2", ["x", "2"]), "−3x+3"), ...plus(expandMistakes("−3", ["x", "−1"]), "2x+4")],
    form2: (_S, box) => row([atom("tl", "2(x + 2)"), op("tm", "-", { col: PINK }), atom("tr", "3(x - 1)"), op("te", "="), box]),
    walk: [{ say: "$2(x + 2)$ is $2x + 4$.", tex: "2x + 4 - 3(x - 1)", show: lit("tl") }, { say: "$-3 \\times x$ is $-3x$, and $-3 \\times (-1)$ is $+3$.", show: lit("tm", "tr") }],
  }),
  ...practise({ id: "x14", say: "Here's one with a minus.", ask: LINES, card: "(d) Write as a single fraction in its simplest form.\n$\\dfrac{3}{x - 1} - \\dfrac{4}{2x + 1}$", kind: single("3÷(x−1)−4÷(2x+1)", ["(3(2x+1)−4(x−1))÷((x−1)(2x+1))", "(6x+3−4x+4)÷((x−1)(2x+1))", "(2x+7)÷((x−1)(2x+1))"]) },
    { id: "x14-like", say: REAL, card: "(b) Express as a single fraction in its simplest form $\\dfrac{3}{x - 2} - \\dfrac{5}{2x + 1}$.", kind: single("3÷(x−2)−5÷(2x+1)", ["(3(2x+1)−5(x−2))÷((x−2)(2x+1))", "(6x+3−5x+10)÷((x−2)(2x+1))", "(x+13)÷((x−2)(2x+1))"]) }),
]

// ── 5. Check yourself ────────────────────────────────────────────────────

const CHECK: Beat[] = checkUp("c", [
  { id: "c1", what: "factorising before you cancel", say: "", card: "(c) Simplify $\\dfrac{2k^2 - 5k - 3}{k^2 - 9}$.", kind: single("(2k²−5k−3)÷(k²−9)", ["(2k+1)(k−3)÷((k+3)(k−3))", "(2k+1)÷(k+3)"]),
    like: { id: "c1-like", say: "Another past paper question like that.", card: "(b) Simplify $\\dfrac{2v^2 - 5v - 12}{v^2 - 16}$.", kind: single("(2v²−5v−12)÷(v²−16)", ["(2v+3)(v−4)÷((v+4)(v−4))", "(2v+3)÷(v+4)"]) } },
  { id: "c2", what: "dividing by a fraction", say: "", made: true, card: "Simplify $\\dfrac{y^2 - 4}{6} \\div \\dfrac{y + 2}{3}$.", kind: single("((y²−4)÷6)÷((y+2)÷3)", ["(y²−4)÷6×3÷(y+2)", "(y+2)(y−2)÷6×3÷(y+2)", "(y−2)÷2"], { tex: "\\dfrac{y^2 - 4}{6} \\div \\dfrac{y + 2}{3}", ops: ["×"] }),
    like: { id: "c2-like", say: "One more to divide.", card: "Simplify $\\dfrac{a^2 - 25}{8} \\div \\dfrac{a - 5}{2}$.", kind: single("((a²−25)÷8)÷((a−5)÷2)", ["(a²−25)÷8×2÷(a−5)", "(a+5)(a−5)÷8×2÷(a−5)", "(a+5)÷4"], { tex: "\\dfrac{a^2 - 25}{8} \\div \\dfrac{a - 5}{2}", ops: ["×"] }) } },
  { id: "c3", what: "letters on the bottom", say: "", card: "(a) Express as a single fraction, as simply as possible, $\\dfrac{1}{2x} + \\dfrac{2}{5x}$.", kind: single("1÷(2x)+2÷(5x)", ["5÷(10x)+4÷(10x)", "9÷(10x)"]),
    like: { id: "c3-like", say: "One more with letters on the bottom.", card: "Express as a single fraction, as simply as possible, $\\dfrac{3}{4y} + \\dfrac{1}{6y}$.", kind: single("3÷(4y)+1÷(6y)", ["9÷(12y)+2÷(12y)", "11÷(12y)"]) } },
  { id: "c4", what: "taking away a top with two terms", say: "", made: true, card: "Express as a single fraction in its simplest form.\n$\\dfrac{2x + 1}{3} - \\dfrac{x - 2}{6}$", kind: single("(2x+1)÷3−(x−2)÷6", ["(2(2x+1)−(x−2))÷6", "(4x+2−x+2)÷6", "(3x+4)÷6"]),
    like: { id: "c4-like", say: "One more with a minus in front.", card: "Express as a single fraction in its simplest form.\n$\\dfrac{3x + 1}{4} - \\dfrac{x - 2}{8}$", kind: single("(3x+1)÷4−(x−2)÷8", ["(2(3x+1)−(x−2))÷8", "(6x+2−x+2)÷8", "(5x+4)÷8"]) } },
  { id: "c5", what: "brackets on the bottom", say: "", card: "(d) Express as a single fraction in its simplest form.\n$\\dfrac{4}{x - 5} - \\dfrac{3}{2x + 1}$", kind: single("4÷(x−5)−3÷(2x+1)", ["(4(2x+1)−3(x−5))÷((x−5)(2x+1))", "(8x+4−3x+15)÷((x−5)(2x+1))", "(5x+19)÷((x−5)(2x+1))"]),
    like: { id: "c5-like", say: "Another past paper question like that.", card: "(a) Express as a single fraction in its simplest form $\\dfrac{4}{x - 2} - \\dfrac{5}{x + 1}$.", kind: single("4÷(x−2)−5÷(x+1)", ["(4(x+1)−5(x−2))÷((x−2)(x+1))", "(4x+4−5x+10)÷((x−2)(x+1))", "(14−x)÷((x−2)(x+1))"]) } },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, algebraic fractions work like number fractions.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "To simplify, factorise the top and the bottom, then cancel a whole factor. Never cancel terms.",
          "To multiply, multiply the tops and the bottoms. To divide, turn the second fraction over and multiply.",
          "To add or take away, make the bottoms the same, and multiply each whole top.",
          "With brackets on the bottom, multiply the brackets for the common bottom. A minus goes to every term of the top after it.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SIMPLIFY, ...MULDIV, ...ADD, ...BRACKETS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["af-num", "Simplifying"],
  ["am-cross", "Multiplying and dividing"],
  ["aa-cut", "Adding and taking away"],
  ["ab-share", "Brackets on the bottom"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
