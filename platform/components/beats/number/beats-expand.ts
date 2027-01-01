/**
 * Expanding and factorising (2.2) on the open board, with algebra tiles and
 * boxes for the ideas.
 *
 * By hand first: rows of tiles are pulled down, so 3(x + 2) is three rows of
 * x + 2. What a number multiplies is tapped, and arrows go to it. Two terms
 * are written out in full, and their numbers and letters gathered. The four
 * parts of a rectangle are worked out for two brackets, then every pair of
 * terms is found without one. For factorising the tiles are shared into equal
 * rows, a missing side is found, and what two terms have in common is tapped
 * and goes outside. Each new thing in a question has a small step of its own
 * before it. The first exam question of each kind is guided, a piece at a
 * time; the rest are done on the open board.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w24_11 Q5(b) 15x − 10; s21_22 Q3(d) 6y³ + 15y; w23_21 Q7(b) 11x + 1; s22_11
 * Q13(a)(ii) x + 12, like it s23_11 Q14(a) 9x − 1; w20_11 Q3(b) 7 + 5y, like it
 * w19_11 Q11(a) 13 − 15k; s22_11 Q13(a)(i) x² − x − 12; w22_11 Q12(b)
 * x² + 2x − 15, like it w21_11 Q23(a) x² + 3x − 10; s21_11 Q8(b)
 * x² − 10x + 25, like it s19_12 Q13(a) x² − 6x + 9; s23_11 Q14(b)
 * 2x² − 11x − 21; w16_21 Q2(c) 9a² + 6ab + b²; s25_13 Q23(a)
 * 2x³ + 3x² − 17x − 30; w23_11 Q21(a)
 * 3(2a − 3); s19_11 Q10(a) 5(5x − 1); w22_11 Q8 3a(a + 4); s22_22 Q2(d)
 * 4r(3r − 2s), like it s23_22 Q2(b) 3c(2a − 9). The check: w22_11 Q12(a)
 * −2x − 3; s23_12 Q20(a) 8x² + 18xy − 5y², like it w24_12 Q20(b)
 * 8c² + 30cd − 27d²; w24_12 Q11 2m(2m − 7), like it s20_11 Q7(a) 3c(2c² + 3);
 * w25_22 Q7 5x(4x − y), like it s25_23 Q14(a) 5x(x + 3y); w25_21 Q24
 * 3x³ + 2x² − 17x + 12.
 *
 * Colours: x blue, numbers yellow in tiles and boxes, the side still to find
 * pink, arrows yellow and pink, green only when right.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import { type Scene, BLUE, PINK, YELLOW, abox, atiles, later, resetBeat } from "./scene"
import { type Beat, ask, askAlg, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, withSay, working } from "./kit"
import { brk, lineOf, terms, twoBr } from "./algrow"
import { expandMistakes, likeMistakes, twoBracketMistakes } from "./poly"
import { speak } from "./openboard"
import { type Common, clawBeat, commonBeat, commonLines, commonRings, fillBeat, gatherBeat, pairsBeat, rowTiles, rowsBeat, shareBeat, side, sidesBeat, tapAll } from "./expand-byhand"
import { type Expr, exprKind } from "./openexpr"
import { checkUp, lookBack, practise } from "./open-kit"

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const TOGETHER = "A past paper question. Let's do it together.", OWN = "Now one on your own.", LINES = "Write each line, as you would on paper.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."

const expanded = (from: string, model: string[], more: Partial<Expr> = {}) => exprKind({ from, form: "expanded", model, ...more })
const factorised = (from: string, answer: string, more: Partial<Expr> = {}) => exprKind({ from, form: "factorised", model: [answer], ...more })

/** Boxes round the like terms on a line of working: each kind (its places on the line) in its own colour. */
const alike = (p: string, ...kinds: [string, number[]][]) => (S: Scene) => { S.boxes = kinds.flatMap(([col, at], k) => at.map((i, n) => ({ ids: i ? [`${p}s${i}`, `${p}${i}`] : [`${p}0`], col, t0: S.time + 0.5 + k * 0.7 + n * 0.3 }))) }
/** Arrows from what is outside a bracket to the two terms inside, one after the other. */
const arrows = (p: string) => (S: Scene) => { S.claws = [0, 1].map(i => ({ from: `${p}o`, to: `${p}t${i}`, col: YELLOW, t0: S.time + 0.3 + i * 0.8 })) }
/** The product being worked out, lit. */
const litProduct = (S: Scene) => { S.eqLit = Object.keys(S.eq.atoms).filter(id => /^f[ab]\d$/.test(id)) }

// ── 1. One bracket ───────────────────────────────────────────────────────

const X2 = (S: Scene, lit?: "x" | "1") => { atiles(S, rowTiles(1, 2, 3, lit), { block: true }) }
const ONE: Beat[] = [
  rowsBeat("eb-rows", "Pull the yellow dot down to make $3$ rows of $x + 2$.", { x: 1, ones: 2, to: 3, hi: 5, end: "Three rows of $x + 2$ is written $3(x + 2)$." }),
  askBoxes("eb-count", "Count all the tiles. How much is that?", S => { keys(S); X2(S) }, {
    n: 2, shape: "split", typed: "3\n6", answer: 3,
    check: (_S, [a, b]) => {
      if (a === 3 && b === 6) return { v: "right" }
      if (a === 6 && b === 3) return { v: "wrong", say: "The long tiles are $x$. Count those first." }
      if (a === 1 && b === 2) return { v: "wrong", say: "That's one row. Count all three." }
      return { v: "wrong", say: a !== 3 ? "Every row has one long tile. Count them all." : b === 2 ? "Every row has $2$ small tiles. Count them all." : "There are $3$ rows with $2$ small tiles in each." }
    },
    form: S => row([...brk("q", "3", ["x", "+2"]), op("e", "="), multiBox(S, 0), atom("bx", "x", { col: BLUE }), op("p", "+"), multiBox(S, 1)]),
    walk: [
      { say: "Every row has one long tile.", show: S => X2(S, "x") },
      { say: "And every row has $2$ small tiles.", show: S => X2(S, "1") },
    ],
  }),
  clawBeat("eb-claw", "Tap each thing in the bracket that the $3$ multiplies.", {
    out: "3", ins: ["x", "+2"], made: ["3x", "+6"],
    scene: (S, lit) => X2(S, lit === 0 ? "x" : lit === 1 ? "1" : undefined),
    end: "The $3$ multiplies everything in the bracket.",
  }),
  fillBeat("eb-neg", "Now $-2$ is outside. Work out each part.", {
    vars: ["x"], top: brk("q", "−2", ["x", "−5"]), made: ["−2x", "+10"],
    parts: [{ a: "−2", b: "x", claw: ["qo", "qt0"] }, { a: "−2", b: "−5", claw: ["qo", "qt1"], say: "Now $-2$ times $-5$. Watch the sign." }],
    end: "So $-2(x - 5)$ is $-2x + 10$.",
    walk: [{ say: "Multiply the two that the arrow joins.", show: litProduct }, { say: "The same signs make a positive, and different signs a negative.", show: litProduct }],
  }),
  fillBeat("eb-sq", "Now $x$ is outside. How big is the lit part?", {
    vars: ["x"], top: brk("q", "x", ["x", "+3"]), made: ["x²", "+3x"], box: { cols: ["x", "+3"], rows: ["x"] },
    parts: [{ a: "x", b: "x", cell: [0, 0] }, { a: "x", b: "3", cell: [0, 1], say: "Now, how big is this part?" }],
    end: "So $x(x + 3)$ is $x^2 + 3x$.",
    walk: [{ say: "Its size is the side on the left times the side on top.", show: litProduct }],
  }),
  askAlg("eb-num", "Here are $4$ rows of $2x$. How much is that?", S => { keys(S); atiles(S, rowTiles(2, 0, 4), { block: true }) }, {
    target: "8x", vars: ["x"], lead: "4 \\times 2x",
    slips: [{ v: "8", say: "That's how many tiles there are. Each one is an $x$." }, { v: "6x", say: "It's $4$ rows of $2$, so multiply them." }, { v: "42x", say: "It's $4$ rows of $2$, so multiply them." }, { v: "8x²", say: "The $x$ is there once, so it's just $x$." }, { v: "2x", say: "That's one row. Count all four." }, { v: "4x", say: "Every row has two long tiles. Count them all." }],
    walk: [
      { say: "One row is $2x$.", show: S => { atiles(S, rowTiles(2, 0, 4).map(t => ({ ...t, lit: t.row === 0 })), { block: true }) } },
      { say: "There are $4$ rows like it. Count the long tiles.", show: S => { atiles(S, rowTiles(2, 0, 4, "x"), { block: true }) } },
    ],
  }),
  ...inQuestion("(b) Expand.\n$5(3x - 2)$", [
    qIntro("x1-intro", S => { keys(S); lineOf(...brk("q", "5", ["3x", "−2"]))(S) }, { say: TOGETHER }),
    fillBeat("x1-fill", "How much is $5$ times $3x$?", {
      vars: ["x"], top: brk("q", "5", ["3x", "−2"]), made: ["15x", "−10"],
      parts: [{ a: "5", b: "3x", claw: ["qo", "qt0"] }, { a: "5", b: "−2", claw: ["qo", "qt1"], say: "How much is $5$ times $-2$? Watch the sign." }],
      end: "Both terms are multiplied, so that's the answer.",
      walk: [{ say: "Multiply the two that the arrow joins.", show: litProduct }, { say: "The numbers first. A letter stays with its number.", show: litProduct }],
    }),
  ]),
  gatherBeat("eb-out", "$2y \\times 4y^2$ is written out here. Tap the two numbers.", { tex: "2y \\times 4y^2", f: ["2", "y", "4", "y", "y"], letter: "y", end: "Three of them multiplied make $y^3$." }),
  ...practise(
    { id: "x2", say: OWN, ask: "Write it without the bracket.", card: "(d) Expand $3y(2y^2 + 5)$.", kind: expanded("3y(2y²+5)", ["6y^{3}+15y"], { ops: ["xⁿ"] }) },
    { id: "x2-like", say: LIKE, card: "Expand $4a(2a^2 - 3)$.", kind: expanded("4a(2a²−3)", ["8a^{3}−12a"], { ops: ["xⁿ"] }) },
  ),
]

// ── 2. Expand and simplify ───────────────────────────────────────────────

const W23 = () => row([...brk("a", "3", ["2x", "−3"]), op("pl", "+"), ...brk("b", "5", ["x", "+2"])])
const S22 = (): ENode => row([...brk("a", "5", ["x", "+2"]), op("mn", "-"), ...brk("b", "2", ["2x", "−1"])])
const SIMPLIFY: Beat[] = [
  ...inQuestion("(b) Expand and simplify.\n$3(2x - 3) + 5(x + 2)$", [
    qIntro("x3-intro", S => { keys(S, 3); S.eqFn = () => working([W23()]) }, { say: TOGETHER }),
    askAlg("x3-a", "Start with the first bracket. Expand $3(2x - 3)$.", S => { keys(S, 3) }, {
      target: "6x−9", vars: ["x"], form: "expanded", mistakes: expandMistakes("3", ["2x", "−3"]),
      form2: (_S, box) => working([W23(), row([box, atom("rg", "\\phantom{\\;+\\;5x + 10}")])]),
      slips: [{ v: "6x−3", say: "The $3$ multiplies the $-3$ as well." }, { v: "11x+1", say: "That's the whole answer. Type only the first bracket here." }],
      walk: [{ say: "The $3$ multiplies both terms in its bracket.", show: arrows("a") }],
    }),
    askAlg("x3-b", "Now the second bracket. Expand $5(x + 2)$.", S => { keys(S, 3) }, {
      target: "5x+10", vars: ["x"], form: "expanded", mistakes: expandMistakes("5", ["x", "2"]),
      form2: (_S, box) => working([W23(), row([...terms("c", ["6x", "−9"]), op("cs2", "+"), box])]),
      slips: [{ v: "5x+2", say: "The $5$ multiplies the $2$ as well." }],
      walk: [{ say: "The $5$ multiplies both terms in its bracket.", show: arrows("b") }],
    }),
    askAlg("x3-c", "Two kinds of terms are boxed. Put the like terms together.", S => { keys(S, 3); alike("c", [BLUE, [0, 2]], [YELLOW, [1, 3]])(S) }, {
      target: "11x+1", vars: ["x"], mistakes: likeMistakes(["6x", "−9", "5x", "10"]), work: () => [W23(), row(terms("c", ["6x", "−9", "+5x", "+10"]))],
      slips: [{ v: "11x+19", say: "It's $-9$, so $-9 + 10$." }, { v: "11x−1", say: "$-9 + 10$ goes up past zero." }],
      walk: [
        { say: "The $x$ terms are $6x$ and $5x$.", show: S => { S.eqLit = ["c0", "cs2", "c2"] } },
        { say: "The numbers are $-9$ and $10$.", show: S => { S.eqLit = ["cs1", "c1", "cs3", "c3"] } },
      ],
    }),
  ]),
  tapAll("es-minus", "Tap everything that multiplies the second bracket.", S => { alone(S); S.eqFn = S22 }, {
    taps: ["ao", "at0", "ats1", "at1", "mn", "bo", "bt0", "bts1", "bt1"], right: ["mn", "bo"],
    found: left => (left[0] === "mn" ? "Yes, the $2$. There's one more thing in front of it." : "Yes, the minus. What else?"),
    notes: { ao: "The $5$ multiplies the first bracket." },
    wrong: "That's inside a bracket. Look in front of the second one.",
    end: "So it's $-2$ that multiplies both terms.",
    then: S => { S.claws = [0, 1].map(i => ({ from: "bo", to: `bt${i}`, col: YELLOW, t0: S.time + 0.8 + i * 0.9 })) },
    hint: "Look at what is written in front of the second bracket.",
  }),
  ...practise(
    { id: "x4", say: OWN, ask: LINES, card: "(a) Expand and simplify.\n(ii) $5(x + 2) - 2(2x - 1)$", kind: expanded("5(x+2)−2(2x−1)", ["5x+10−4x+2", "x+12"]) },
    { id: "x4-like", say: REAL, card: "Expand and simplify.\n(a) $5(3x - 2) - 3(2x - 3)$", kind: expanded("5(3x−2)−3(2x−3)", ["15x−10−6x+9", "9x−1"]) },
  ),
  ...practise(
    { id: "x5", say: "This one has terms in front of the bracket.", ask: LINES, card: "(b) Simplify $16 + 2y - 3(3 - y)$.", kind: expanded("16+2y−3(3−y)", ["16+2y−9+3y", "7+5y"]) },
    { id: "x5-like", say: REAL, card: "(a) Simplify $7 - 3(5k - 2)$.", kind: expanded("7−3(5k−2)", ["7−15k+6", "13−15k"]) },
  ),
]

// ── 3. Two brackets, then three ──────────────────────────────────────────

const BOTH = { cols: ["x", "+3"], rows: ["x", "+2"] }
const S22B = () => twoBr("q", ["x", "+3"], ["x", "−4"])
/** (x − 3)(2x + 5), with (x + 2) waiting beside them. */
const THREE = () => row([...twoBr("q", ["x", "−3"], ["2x", "+5"]), atom("q3", "(x + 2)", { dim: 0.35 })])
const SIX = ["2x³", "−x²", "−15x", "+4x²", "−2x", "−30"]
const TWO: Beat[] = [
  fillBeat("tb-box", "This is $(x + 3)(x + 2)$. How big is the lit part?", {
    vars: ["x"], top: [atom("q", "(x + 3)(x + 2)")], box: BOTH,
    parts: [{ a: "x", b: "x", cell: [0, 0] }, { a: "x", b: "3", cell: [0, 1], say: "Now, how big is this part?" }, { a: "2", b: "x", cell: [1, 0], say: "This part is below. How big is it?" }, { a: "2", b: "3", cell: [1, 1], say: "How big is the last part?" }],
    end: "The four parts make the whole rectangle.",
    walk: [{ say: "Its size is the side on the left times the side on top.", show: litProduct }],
  }),
  askAlg("tb-sum", "Add the four parts. Which ones go together?", S => { keys(S); abox(S, BOTH.cols.map(c => side(c)), BOTH.rows.map(r => side(r)), [["x^2", "3x"], ["2x", "6"]]) }, {
    target: "x²+5x+6", vars: ["x"], lead: "x^2 + 3x + 2x + 6", mistakes: likeMistakes(["x²", "3x", "2x", "6"]),
    slips: [{ v: "x²+6", say: "The two middle parts, $3x$ and $2x$, count as well." }, { v: "x²+6x+6", say: "$3x$ and $2x$ are added, so it isn't $6x$." }, { v: "6x²+6", say: "$x^2$ is a different kind, so only $3x$ and $2x$ go together." }],
    walk: [
      { say: "$3x$ and $2x$ are alike, so they go together.", show: S => { if (S.abox) S.abox.lit = ["0-1", "1-0"] } },
      { say: "$x^2$ and $6$ stay as they are.", show: S => { if (S.abox) S.abox.lit = ["0-0", "1-1"] } },
    ],
  }),
  pairsBeat("tb-pairs", "On paper there's no rectangle. Tap two terms that multiply.", { A: ["x", "+3"], B: ["x", "+2"], sum: "x²+5x+6", end: "Four pairs, and the same answer as before." }),
  ...inQuestion("(a) Expand and simplify.\n(i) $(x + 3)(x - 4)$", [
    qIntro("x6-intro", S => { keys(S, 3); S.eqFn = () => working([row(S22B())]) }, { say: TOGETHER }),
    fillBeat("x6-fill", "The arrow joins $x$ and $x$. What do they make?", {
      vars: ["x"], top: S22B(), made: ["x²", "−4x", "+3x", "−12"], under: true,
      parts: [{ a: "x", b: "x", claw: ["qa0", "qb0"] }, { a: "x", b: "−4", claw: ["qa0", "qb1"], say: "How much is $x$ times $-4$? Watch the sign." }, { a: "3", b: "x", claw: ["qa1", "qb0"], say: "How much is $3$ times $x$?" }, { a: "3", b: "−4", claw: ["qa1", "qb1"], say: "How much is $3$ times $-4$?" }],
      end: "Four arrows, so four products.",
      walk: [{ say: "Multiply the two that the arrow joins.", show: litProduct }, { say: "The same signs make a positive, and different signs a negative.", show: litProduct }],
    }),
    askAlg("x6-sum", "Two of them are like terms. Put them together.", S => { keys(S, 3); alike("fm", [BLUE, [1, 2]])(S) }, {
      target: "x²−x−12", vars: ["x"], mistakes: [...likeMistakes(["x²", "−4x", "3x", "−12"]), ...twoBracketMistakes(["x", "3"], ["x", "−4"])], work: () => [row(S22B()), row(terms("fm", ["x²", "−4x", "+3x", "−12"]))],
      slips: [{ v: "x²−7x−12", say: "$-4x + 3x$ goes up from $-4x$, to $-x$." }, { v: "x²+x−12", say: "$-4x + 3x$ is still below zero." }, { v: "x²−12", say: "$-4x$ and $3x$ don't cancel. One $-x$ is left." }],
      walk: [
        { say: "$-4x$ and $3x$ are alike.", tex: "-4x + 3x", show: S => { S.eqLit = ["fms1", "fm1", "fms2", "fm2"] } },
        { say: "$x^2$ and $-12$ stay as they are.", show: S => { S.eqLit = ["fm0", "fms3", "fm3"] } },
      ],
    }),
  ]),
  ...practise(
    { id: "x7", say: OWN, ask: LINES, card: "Expand and simplify.\n(b) $(x + 5)(x - 3)$", kind: expanded("(x+5)(x−3)", ["x²−3x+5x−15", "x²+2x−15"]) },
    { id: "x7-like", say: REAL, card: "(a) Expand and simplify.\n$(x + 5)(x - 2)$", kind: expanded("(x+5)(x−2)", ["x²−2x+5x−10", "x²+3x−10"]) },
  ),
  pickBeat("sq-mean", "What does $(x - 5)^2$ mean?", S => { alone(S); S.eqFn = S2 => row([atom("q", "(x - 5)^2"), ...(S2.got.has("picked") ? [op("e", "="), atom("r", "(x - 5)(x - 5)")] : [])]) }, {
    options: ["$(x - 5)(x - 5)$", "$x^2 - 25$", "$2(x - 5)$"], answer: 0, rightNote: "Yes, the whole bracket times itself.",
    notes: { 1: "Try $x = 6$. $(6 - 5)^2$ is $1$, but $36 - 25$ is $11$.", 2: "Squaring is times itself, not times $2$." },
  }),
  ...practise(
    { id: "x8", say: "So now expand it.", ask: LINES, card: "(b) Expand and simplify $(x - 5)^2$.", kind: expanded("(x−5)²", ["(x−5)(x−5)", "x²−5x−5x+25", "x²−10x+25"]) },
    { id: "x8-like", say: REAL, card: "(a) Expand and simplify $(x - 3)^2$.", kind: expanded("(x−3)²", ["(x−3)(x−3)", "x²−3x−3x+9", "x²−6x+9"]) },
  ),
  fillBeat("tb-2x", "This one starts with $2x$. How much is $2x \\times x$?", {
    vars: ["x"], parts: [{ a: "2x", b: "x", claw: ["qa0", "qb0"] }, { a: "2x", b: "−3", claw: ["qa0", "qb1"], say: "How much is $2x$ times $-3$?" }],
    top: [atom("ql1", "("), atom("qa0", "2x", { col: BLUE }), op("qas1", "+"), atom("qa1", "5"), atom("qr1", ")"), atom("ql2", "("), atom("qb0", "x", { col: BLUE }), op("qbs1", "-"), atom("qb1", "3"), atom("qr2", ")")],
    end: "Then the $5$ multiplies both of them too.",
    walk: [{ say: "Multiply the numbers first, then the letters.", show: litProduct }],
  }),
  ...practise(
    { id: "x9", say: OWN, ask: LINES, card: "Expand and simplify.\n(b) $(2x + 3)(x - 7)$", kind: expanded("(2x+3)(x−7)", ["2x²−14x+3x−21", "2x²−11x−21"]) },
    { id: "x9-like", say: LIKE, card: "Expand and simplify $(3x + 2)(x - 4)$.", kind: expanded("(3x+2)(x−4)", ["3x²−12x+2x−8", "3x²−10x−8"]) },
  ),
  fillBeat("tb-xy", "Now there are two letters. How big is the lit part?", {
    vars: ["x", "y"], top: [atom("q", "(x + 3y)(x + 2y)")], box: { cols: ["x", "+3y"], rows: ["x", "+2y"], even: true },
    parts: [{ a: "x", b: "x", cell: [0, 0] }, { a: "x", b: "3y", cell: [0, 1], say: "Now, how big is this part?" }, { a: "2y", b: "x", cell: [1, 0], say: "How big is this one? Write the $x$ before the $y$." }, { a: "2y", b: "3y", cell: [1, 1], say: "How big is the last part?" }],
    end: "$3xy$ and $2xy$ are alike, so together they're $5xy$.",
    walk: [{ say: "Multiply the numbers first, then the letters.", show: litProduct }],
  }),
  ...practise(
    { id: "x10", say: OWN, ask: LINES, card: "(c) Expand the brackets and simplify $(3a + b)^2$.", kind: expanded("(3a+b)²", ["(3a+b)(3a+b)", "9a²+3ab+3ab+b²", "9a²+6ab+b²"]) },
    { id: "x10-like", say: LIKE, card: "Expand the brackets and simplify $(2p + 5q)^2$.", kind: expanded("(2p+5q)²", ["(2p+5q)(2p+5q)", "4p²+10pq+10pq+25q²", "4p²+20pq+25q²"]) },
  ),
  fillBeat("tb-three", "Here one bracket has three terms. How big is the lit part?", {
    vars: ["x"], top: [atom("q", "(x^2 + 4x + 5)(x + 3)")], box: { cols: ["x²", "+4x", "+5"], rows: ["x", "+3"], even: true },
    parts: [{ a: "x", b: "x²", cell: [0, 0] }, { a: "x", b: "4x", cell: [0, 1], say: "Now, how big is this part?" }, { a: "x", b: "5", cell: [0, 2], say: "How big is the next part?" }],
    end: "The $3$ multiplies all three as well. That's six products.",
    walk: [{ say: "Its size is the side on the left times the side on top.", show: litProduct }],
  }),
  ...inQuestion("(a) Expand and simplify.\n$(x - 3)(2x + 5)(x + 2)$", [
    qIntro("x11-intro", S => { keys(S, 3); S.eqFn = () => working([THREE()]) }, { say: "Now three brackets. Let's do it together." }),
    askAlg("x11-two", "The last bracket can wait. Multiply out the first two.", S => { keys(S, 3) }, {
      target: "2x²−x−15", vars: ["x"], form: "expanded", mistakes: twoBracketMistakes(["x", "−3"], ["2x", "5"]), work: () => [THREE()],
      slips: [{ v: "2x²+x−15", say: "$5x$ and $-6x$ make $-x$." }, { v: "2x²−15", say: "The two middle products count too, $5x$ and $-6x$." }],
      walk: [
        { say: "Multiply the $x$ by both terms in the next bracket.", tex: "2x^2 + 5x", show: S => { S.claws = [["qa0", "qb0"], ["qa0", "qb1"]].map(([from, to], i) => ({ from, to, col: YELLOW, t0: S.time + 0.3 + i * 0.8 })) } },
        { say: "Then the $-3$ by both. Put the like terms together.", tex: "-6x - 15", show: S => { S.claws = [["qa1", "qb0"], ["qa1", "qb1"]].map(([from, to], i) => ({ from, to, col: PINK, t0: S.time + 0.3 + i * 0.8 })) } },
      ],
    }),
    fillBeat("x11-box", "Now multiply that by $(x + 2)$. How big is the lit part?", {
      vars: ["x"], top: [atom("q", "(2x^2 - x - 15)(x + 2)")], box: { cols: ["2x²", "−x", "−15"], rows: ["x", "+2"], even: true },
      parts: [{ a: "x", b: "2x²", cell: [0, 0] }, { a: "x", b: "−x", cell: [0, 1], say: "Now, how big is this part? Watch the sign." }, { a: "x", b: "−15", cell: [0, 2], say: "How big is the next part?" }, { a: "2", b: "2x²", cell: [1, 0], say: "Now we multiply by the $2$. How big is this part?" }, { a: "2", b: "−x", cell: [1, 1], say: "How big is the next part?" }, { a: "2", b: "−15", cell: [1, 2], say: "How big is the last part?" }],
      end: "Three terms times two terms makes six products.",
      walk: [{ say: "Its size is the side on the left times the side on top.", show: litProduct }, { say: "Multiply the numbers first, then the letters.", show: litProduct }],
    }),
    askAlg("x11-sum", "Now put the like terms together.", S => { keys(S, 3); alike("c", [BLUE, [1, 3]], [PINK, [2, 4]])(S) }, {
      target: "2x^{3}+3x²−17x−30", typed: "2x^{3}+3x^{2}−17x−30", vars: ["x"], algOps: ["xⁿ"], mistakes: likeMistakes(["2x³", "−x²", "−15x", "4x²", "−2x", "−30"]), work: () => [row(terms("c", SIX))],
      walk: [
        { say: "Start with the $x^2$ terms.", tex: "-x^2 + 4x^2", show: S => { S.eqLit = ["cs1", "c1", "cs3", "c3"] } },
        { say: "Then the $x$ terms.", tex: "-15x - 2x", show: S => { S.eqLit = ["cs2", "c2", "cs4", "c4"] } },
      ],
    }),
  ]),
]

// ── 4. Factorising ───────────────────────────────────────────────────────

const FACTOR: Beat[] = [
  shareBeat("fa-share", "Here's $2x + 6$. Pull down until the rows are all the same.", { x: 2, ones: 6, to: 2, hi: 4, end: "So $2x + 6$ *factorises* to $2(x + 3)$." }),
  shareBeat("fa-most", "Now $4x + 4$. Make as many equal rows as you can.", { x: 4, ones: 4, to: 4, hi: 5, most: true, end: "$4$ is the biggest number that goes into both." }),
  ask("fa-side", "What's the biggest number that goes into $6x$ and $15$?", S => { keys(S); abox(S, [side("2x", { ask: true }), side("+5", { ask: true })], [side("3", { ask: true })], [["6x", "15"]]) }, {
    answer: 3, form: (_S, box) => row([atom("t0", "6x", { col: BLUE }), op("tp", "+"), atom("t1", "15"), op("e", "="), box, atom("l", "("), atom("in", "\\phantom{2x + 5}"), atom("r", ")")]),
    slips: [{ v: "1", say: "$1$ goes into both, but a bigger number does too." }, { v: "5", say: "$5$ goes into $15$, but not into $6x$." }, { v: "2", say: "$2$ goes into $6x$, but not into $15$." }, { v: "6", say: "$6$ goes into $6x$, but not into $15$." }, { v: "15", say: "$15$ doesn't go into $6x$." }, { v: "30", say: "Both go into $30$. You need a number that goes into both." }],
    walk: [
      { say: "These go into $6$.", tex: "1, 2, 3, 6", show: S => { S.eqLit = ["t0"] } },
      { say: "These go into $15$. Which is the biggest in both?", tex: "1, 3, 5, 15", show: S => { S.eqLit = ["t1"] } },
    ],
  }),
  sidesBeat("fa-top", "Now what goes along the top, over $6x$?", {
    side: "3", parts: ["6x", "+15"], sides: ["2x", "+5"], vars: ["x"], next: ["Now, what goes over the $15$?"], end: "So $6x + 15$ is $3(2x + 5)$.",
    walk: [{ say: "The $3$ on the side times what makes the lit part?", show: S => { S.eqLit = ["sf", "ft"] } }],
  }),
  askAlg("fa-back", "Check it. Multiply $3(2x + 5)$ back out.", S => { keys(S) }, {
    target: "6x+15", vars: ["x"], mistakes: expandMistakes("3", ["2x", "5"]),
    form2: (_S, box) => row([...brk("q", "3", ["2x", "+5"]), op("e", "="), box]),
    walk: [{ say: "The $3$ multiplies both terms.", show: S => { S.claws = [0, 1].map(i => ({ from: "qo", to: `qt${i}`, col: YELLOW, t0: S.time + 0.3 + i * 0.8 })) } }],
    then: S => { later(S, 0.8, S2 => speak(S2, "That's what you started with, so it's right.")) }, wait: 4600,
  }),
  ...inQuestion("(a) Factorise $6a - 9$.", [
    qIntro("x12-intro", S => { keys(S, 3); S.eqFn = () => working([row(terms("q", ["6a", "−9"]))]) }, { say: TOGETHER }),
    ask("x12-out", "What's the biggest number that goes into both $6a$ and $9$?", S => { keys(S, 3) }, {
      answer: 3, form: (_S, box) => working([row(terms("q", ["6a", "−9"])), row([box, atom("l", "("), atom("in", "\\phantom{2a - 3}"), atom("r", ")")])]),
      slips: [{ v: "1", say: "$1$ goes into both, but a bigger number does too." }, { v: "18", say: "Both go into $18$. You need a number that goes into both." }, { v: "6", say: "$6$ goes into $6a$, but not into $9$." }, { v: "9", say: "$9$ doesn't go into $6a$." }, { v: "2", say: "$2$ goes into $6a$, but not into $9$." }],
      walk: [
        { say: "These go into $6$.", tex: "1, 2, 3, 6", show: S => { S.eqLit = ["q0"] } },
        { say: "Which of those goes into $9$ as well?", show: S => { S.eqLit = ["q1"] } },
      ],
    }),
    askAlg("x12-in", "The $3$ goes outside. What's left in the bracket?", S => { keys(S, 3) }, {
      target: "2a−3", vars: ["a"], form: "any", form2: (_S, box) => working([row(terms("q", ["6a", "−9"])), row([atom("o", "3", { col: YELLOW }), atom("l", "("), box, atom("r", ")")])]),
      slips: [{ v: "6a−9", say: "That's what you started with. Divide both terms by $3$." }, { v: "2a−9", say: "The $9$ has to be divided by $3$ too." }, { v: "6a−3", say: "The $6a$ has to be divided by $3$ too." }, { v: "2a+3", say: "It's $-9$, so $3$ times something has to make $-9$." }, { v: "2a", say: "That's the first term. What's left of the $-9$?" }, { v: "3a−6", say: "Divide by $3$. That takes $3$ away." }],
      walk: [
        { say: "$3$ times what makes $6a$?", show: S => { S.eqLit = ["q0", "o"] } },
        { say: "And $3$ times what makes $-9$?", show: S => { S.eqLit = ["qs1", "q1", "o"] } },
      ],
    }),
  ]),
  ...practise(
    { id: "x13", say: OWN, ask: "Write it with a bracket.", card: "Factorise.\n(a) $25x - 5$", kind: factorised("25x−5", "5(5x−1)") },
    { id: "x13-like", say: LIKE, card: "Factorise $12x + 4$.", kind: factorised("12x+4", "4(3x+1)") },
  ),
]

// ── 5. Letters as common factors ─────────────────────────────────────────

const SQ: Common = { terms: ["2x²", "6x"], f: [["2", "x", "x"], ["2", "3", "x"]], inside: "x+3" }
const XY: Common = { terms: ["6xy", "9x"], f: [["2", "3", "x", "y"], ["3", "3", "x"]], inside: "2y+3" }
const LETTERS: Beat[] = [
  commonBeat("fl-tap", "Letters can go outside too. Tap what's in both lines.", { ...SQ, end: "$2$ and $x$ are in both, so $2x$ goes outside." }),
  askAlg("fl-left", "What's left goes in the bracket. Type it.", S => { keys(S, 4.4); commonRings(S, SQ) }, {
    target: "x+3", vars: ["x"],
    form2: (_S, box) => commonLines(SQ, ["2", "x"], [box]),
    slips: [{ v: "3x", say: "They're two terms, so they're added." }, { v: "x+6", say: "$6x$ is $2x \\times 3$, so a $3$ is left." }, { v: "2x+3", say: "$2x^2$ is $2x \\times x$, so an $x$ is left." }, { v: "x+3x", say: "The $x$ in $6x$ has gone outside. Only the $3$ is left." }, { v: "x²+3", say: "One $x$ of $x^2$ has gone outside." }],
    walk: [
      { say: "From $2x^2$ an $x$ is left.", show: S => { S.eqLit = ["ca2"] } },
      { say: "From $6x$ a $3$ is left.", show: S => { S.eqLit = ["cb1"] } },
    ],
  }),
  ...inQuestion("Factorise $3a^2 + 12a$.", [
    qIntro("x14-intro", S => { keys(S, 3); S.eqFn = () => working([row(terms("q", ["3a²", "+12a"]))]) }, { say: TOGETHER }),
    askAlg("x14-out", "What goes into both? Do the number, then the letter.", S => { keys(S, 3) }, {
      target: "3a", vars: ["a"], form: "any", form2: (_S, box) => working([row(terms("q", ["3a²", "+12a"])), row([box, atom("l", "("), atom("in", "\\phantom{a + 4}"), atom("r", ")")])]),
      slips: [{ v: "3", say: "$3$ goes into both. Is there a letter in both as well?" }, { v: "a", say: "$a$ is in both. A number goes into both as well." }, { v: "3a²", say: "$12a$ has only one $a$, so only one can come out." }, { v: "12a", say: "$12$ doesn't go into $3$." }, { v: "a²", say: "$12a$ has only one $a$, so only one can come out." }, { v: "3a(a+4)", say: "That's the whole answer. Type only what goes outside." }],
      notes: () => "It has to go into $3a^2$ and into $12a$.",
      walk: [
        { say: "The biggest number that goes into $3$ and $12$.", show: S => { S.eqLit = ["q0", "q1"] } },
        { say: "$a^2$ is $a \\times a$, so how many $a$s are in both?", tex: "3 \\times a \\times a, \\quad 3 \\times 4 \\times a", show: S => { S.eqLit = ["q0", "q1"] } },
      ],
    }),
    askAlg("x14-in", "The $3a$ goes outside. What's left in the bracket?", S => { keys(S, 3) }, {
      target: "a+4", vars: ["a"], form: "any", form2: (_S, box) => working([row(terms("q", ["3a²", "+12a"])), row([atom("o", "3a", { col: YELLOW }), atom("l", "("), box, atom("r", ")")])]),
      slips: [{ v: "a²+4", say: "One $a$ of the $a^2$ has gone outside." }, { v: "a+4a", say: "The $a$ in $12a$ has gone outside. Only the $4$ is left." }, { v: "a+12", say: "The $12$ has to be divided by $3$ too." }, { v: "4a", say: "They're two terms, so they're added." }, { v: "a", say: "That's the first term. What's left of the $12a$?" }, { v: "a²+4a", say: "An $a$ has gone outside, so each term loses one." }],
      walk: [
        { say: "$3a$ times what makes $3a^2$?", show: S => { S.eqLit = ["q0", "o"] } },
        { say: "And $3a$ times what makes $12a$?", show: S => { S.eqLit = ["qs1", "q1", "o"] } },
      ],
    }),
  ]),
  commonBeat("fl-two", "Two letters now. Tap everything that's in both lines.", { ...XY, finish: true, end: "$y$ is only in one of them, so it stays inside." }),
  ...practise(
    { id: "x15", say: OWN, ask: "Take everything you can outside.", card: "(d) Factorise $12r^2 - 8rs$.", kind: factorised("12r²−8rs", "4r(3r−2s)") },
    { id: "x15-like", say: REAL, card: "(b) Factorise $6ac - 27c$.", kind: factorised("6ac−27c", "3c(2a−9)") },
  ),
]

// ── 6. Check yourself ────────────────────────────────────────────────────

const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "a minus in front of a bracket", say: "", card: "Expand and simplify.\n(a) $3(2x + 1) - 2(4x + 3)$", kind: expanded("3(2x+1)−2(4x+3)", ["6x+3−8x−6", "−2x−3"]),
    like: { id: "c1-like", say: "One more with a minus in front.", card: "Expand and simplify $4(x + 3) - 3(2x - 1)$.", kind: expanded("4(x+3)−3(2x−1)", ["4x+12−6x+3", "−2x+15"]) },
  },
  {
    id: "c2", what: "two brackets with two letters", say: "", card: "(a) Expand and simplify.\n$(4x - y)(2x + 5y)$", kind: expanded("(4x−y)(2x+5y)", ["8x²+20xy−2xy−5y²", "8x²+18xy−5y²"]),
    like: { id: "c2-like", say: "Another past paper question with two brackets.", card: "(b) Expand and simplify.\n$(2c + 9d)(4c - 3d)$", kind: expanded("(2c+9d)(4c−3d)", ["8c²−6cd+36cd−27d²", "8c²+30cd−27d²"]) },
  },
  {
    id: "c3", what: "factorising with one letter", say: "", card: "Factorise.\n$4m^2 - 14m$", kind: factorised("4m²−14m", "2m(2m−7)"),
    like: { id: "c3-like", say: "Another past paper question on factorising.", card: "Factorise.\n(a) $6c^3 + 9c$", kind: factorised("6c^{3}+9c", "3c(2c²+3)") },
  },
  {
    id: "c4", what: "factorising with two letters", say: "", card: "Factorise.\n$20x^2 - 5xy$", kind: factorised("20x²−5xy", "5x(4x−y)"),
    like: { id: "c4-like", say: "Another past paper question with two letters.", card: "Factorise.\n(a) $5x^2 + 15xy$", kind: factorised("5x²+15xy", "5x(x+3y)") },
  },
  {
    id: "c5", what: "three brackets", say: "", card: "Expand and simplify.\n$(x - 1)(x + 3)(3x - 4)$", kind: expanded("(x−1)(x+3)(3x−4)", ["(x²+3x−x−3)(3x−4)", "(x²+2x−3)(3x−4)", "3x^{3}−4x²+6x²−8x−9x+12", "3x^{3}+2x²−17x+12"], { ops: ["xⁿ"] }),
    like: { id: "c5-like", say: "One more with three brackets.", card: "Expand and simplify $(x + 2)(x - 4)(2x + 1)$.", kind: expanded("(x+2)(x−4)(2x+1)", ["(x²−4x+2x−8)(2x+1)", "(x²−2x−8)(2x+1)", "2x^{3}+x²−4x²−2x−16x−8", "2x^{3}−3x²−18x−8"], { ops: ["xⁿ"] }) },
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to expand and factorise.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "To expand, multiply everything in the bracket by what's outside, with its sign.",
          "Two brackets make four products. Then put the like terms together.",
          "For three brackets, expand two of them first and keep the third.",
          "To factorise, take out the biggest number and every letter that's in all the terms. Multiply it back to check.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...ONE, ...SIMPLIFY, ...TWO, ...FACTOR, ...LETTERS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["eb-rows", "One bracket"],
  ["x3-intro", "Expand and simplify"],
  ["tb-box", "Two brackets, then three"],
  ["fa-share", "Factorising"],
  ["fl-tap", "Letters as common factors"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
