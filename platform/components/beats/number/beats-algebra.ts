/**
 * Algebra basics (2.1, and collecting like terms from 2.2) on the open board,
 * with algebra tiles for the ideas.
 *
 * By hand first: the student drags the end of a bar and sees x change, then
 * makes 3x, x + 3 and x² come to a number. They write expressions for boxes of
 * pens and see them in tiles while they type. They put groups of like tiles
 * together, and cancel dashed bars with solid ones. The first exam question of
 * each kind is guided, a piece at a time; the rest are done on the open board.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w22_22 Q8(d)(i) r = 43; s23_11 Q4(b) 19, like it s25_13 Q4 14; s21_21 Q3(a)
 * 3.125; s23_11 Q4(a) t − 5 and 2t; w21_22 Q9(a) x + 5 and 2(x + 5), like it
 * s25_23 Q18(a) x − 4; s21_11 Q8(a) 4x + 23; w21_11 Q5 4a; w24_11 Q5(a)
 * −3a + b, like it s21_22 Q3(a) 5b − 3a. The check: s24_12 Q12(a) −3; s23_21
 * Q6(a) 3w − 2u, like it w22_22 Q8(a) 5v − 2w; s24_11 Q6(b) 7x + 5y; w24_21
 * Q5(b)(i) 41.8; s25_23 Q6(a) 7a − 4b. The question with squares is the
 * syllabus's own example (2.2).
 *
 * Colours: x blue, y pink, numbers yellow; a dashed tile is negative; green
 * only when right.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import { fig } from "./fig"
import { type Scene, BLUE, PINK, YELLOW, abox, atiles, c, isCompact, resetBeat, tileRun } from "./scene"
import { type Beat, ask, askAlg, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, roomCol, withSay, working } from "./kit"
import { buildBeat, cancelBeat, joinBeat, pullBeat, tapTerms, termsRow, threeBoxes, tilesOf, twoRows, under } from "./letters-byhand"
import { likeMistakes } from "./poly"
import { exprKind } from "./openexpr"
import { type Part, saysKind } from "./openwords"
import { checkUp, lookBack, practise, solve } from "./open-kit"

const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const TOGETHER = "A past paper question. Let's do it together.", LINES = "Write each line, as you would on paper.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."
const X = "\\textcolor{#00abfa}{x}"

// ── 1. Letters for numbers ───────────────────────────────────────────────

const size = (x: number, to: number) => (x < to ? "too small" : "too big")
const LETTERS: Beat[] = [
  pullBeat("lb-own", "$x$ stands for a number. Drag the bar to change it.", {
    tiles: [{ id: "x1", k: "x" }], end: "x1", fit: [9, 1], from: 4, hi: 9,
    line: (x, over) => row([atom("vx", X), op("ve", "="), over ? atom("vq", "?", { col: YELLOW }) : atom("vn", String(x))]),
    end_: "$x$ can be any number. Until we know it, we write $x$.",
    hint: "Drag the yellow dot at the end of the bar.",
  }),
  pullBeat("lb-3x", "This is $3x$, three lots of $x$. Drag until it's $12$.", {
    tiles: [0, 1, 2].map(i => ({ id: `x${i + 1}`, k: "x" as const, row: i })), end: "x2", fit: [9, 4.8], from: 2, hi: 9, to: 4,
    line: x => row([atom("va", `3${X}`), op("ve", "="), atom("vb", "3"), op("vt", "\\times"), atom("vn", String(x), { col: BLUE }), op("vf", "="), atom("vr", String(3 * x))]),
    off: x => `$3 \\times ${x}$ is $${3 * x}$, so it's ${size(x, 4)}.`,
    end_: "Yes, $3 \\times 4$ is $12$. In $3x$ the $\\times$ isn't written.",
    hint: "Three lots of which number make $12$?",
  }),
  pullBeat("lb-plus", "And this is $x + 3$. Drag until it's $8$.", {
    tiles: [{ id: "x2", k: "x", g: "x" }, ...tileRun("u", "1", 3, { g: "1" })], end: "x2", fit: [14, 1], from: 2, hi: 9, to: 5,
    line: x => row([atom("va", `${X} + 3`), op("ve", "="), atom("vn", String(x), { col: BLUE }), op("vt", "+"), atom("vb", "3"), op("vf", "="), atom("vr", String(x + 3))]),
    off: x => `$${x} + 3$ is $${x + 3}$, so it's ${size(x, 5)}.`,
    end_: "Yes, $5 + 3$ is $8$. This time the $3$ is added.",
    hint: "Which number makes $8$ when you add $3$?",
  }),
  pullBeat("lb-sq", "This is $x$ by $x$, so it's $x^2$. Drag until it's $16$.", {
    tiles: [{ id: "q1", k: "x2" }], end: "q1", fit: [6, 6], from: 2, hi: 6, to: 4,
    line: x => row([atom("va", `${X}^2`), op("ve", "="), atom("vn", String(x), { col: BLUE }), op("vt", "\\times"), atom("vm", String(x), { col: BLUE }), op("vf", "="), atom("vr", String(x * x))]),
    off: x => `$${x} \\times ${x}$ is $${x * x}$, so it's ${size(x, 4)}.`,
    end_: "Yes, $4 \\times 4$ is $16$. So $x^2$ means $x \\times x$.",
    hint: "Which number times itself makes $16$?",
  }),
  threeBoxes("lb-three", "Now $x$ is $5$. How much is each one?", 5, [
    { tex: `3${X}`, v: 15, slips: [{ v: 35, say: "$3x$ is $3 \\times 5$, not $35$." }, { v: 8, say: "$3x$ is three lots of $5$, so multiply." }], else: "$3x$ is three lots of $5$." },
    { tex: `${X} + 3`, v: 8, slips: [{ v: 15, say: "The $+$ means add, so it's $5$ and $3$ more." }, { v: 53, say: "The $+$ means add, so it's $5$ and $3$ more." }], else: "$x + 3$ is $5$ and $3$ more." },
    { tex: `${X}^2`, v: 25, slips: [{ v: 10, say: "$x^2$ is $5 \\times 5$, not $5 \\times 2$." }, { v: 52, say: "$x^2$ is $5 \\times 5$, not $52$." }], else: "$x^2$ is $5$ times itself." },
  ]),
  pickBeat("lb-xy", "Say $x = 3$ and $y = 5$. How much is $xy$?", S => {
    alone(S); abox(S, [{ tex: "x", w: 3, col: BLUE }], [{ tex: "y", w: 5, col: PINK }], [["xy"]])
  }, {
    options: ["$15$", "$35$", "$8$"], answer: 0, rightNote: "Yes, $xy$ means $x \\times y$.",
    notes: { 1: "Two letters side by side are multiplied, so it's $3 \\times 5$.", 2: "That's $x + y$. Side by side means multiply." },
  }),
  pickBeat("lb-half", "Here's $x$ cut into two equal parts. How is one part written?", S => {
    alone(S)
    fig(S, {
      shapes: [{ id: "h1", pts: [[0, 0], [2, 0], [2, 1], [0, 1]], fill: BLUE }, { id: "h2", pts: [[2, 0], [4, 0], [4, 1], [2, 1]] }],
      sides: [{ id: "all", a: [4, 1.3], b: [0, 1.3], tex: "x", arrow: true, col: BLUE }],
      view: isCompact(S) ? [0, 4, 0, 1.3] : [-2, 6, -0.8, 2.1],
    })
  }, {
    options: ["$\\frac{x}{2}$", "$2x$", "$x - 2$"], answer: 0, rightNote: "Yes, $\\frac{x}{2}$ means $x \\div 2$.",
    notes: { 1: "$2x$ is two of them, so it's longer than $x$.", 2: "$x - 2$ is $2$ less than $x$. A half is $x$ divided by $2$." },
  }),
]

// ── 2. Substitution ──────────────────────────────────────────────────────

const line = (...items: ENode[]) => (S: Scene) => { S.eqFn = () => row(items) }
const put = (before: ENode[], after: ENode[]) => (S: Scene) => { S.eqFn = S2 => row(S2.got.has("picked") ? [...before, op("pe", "="), ...after] : before) }
const n = (id: string, tex: string) => atom(id, tex, { col: BLUE })
/** r = 4p − 3t, and the lines under it: p and its 7 blue, t and its −5 pink. */
const RPT = (...more: ENode[]) => working([row([atom("a4", "4"), atom("ap", "p", { col: BLUE }), op("am", "-"), atom("a3", "3"), atom("at", "t", { col: PINK })]), ...more], atom("ar", "r"))
const PUT = (p: ENode, t: ENode) => row([atom("b4", "4"), op("bx", "\\times"), p, op("bm", "-"), atom("b3", "3"), op("by", "\\times"), atom("bl", "("), t, atom("br", ")")])
const BOTH_IN = () => PUT(atom("bp", "7", { col: BLUE }), atom("bt", "-5", { col: PINK }))
const PARTS_OF = (a: ENode, b: ENode) => row([a, op("cm", "-"), atom("cl", "("), b, atom("cr", ")")])
const lit = (...ids: string[]) => (S: Scene) => { S.eqLit = ids }
const SUBST: Beat[] = [
  pickBeat("sb-write", "Say $x = 4$. How do we write $3x + 2$ with the number in?", S => {
    alone(S); atiles(S, [...tileRun("x", "x", 3, { g: "x", fill: 4 }), ...tileRun("u", "1", 2, { g: "1" })])
    put([atom("c3", `3${X}`), op("p", "+"), atom("k2", "2")], [atom("d3", "3"), op("t", "\\times"), n("n4", "4"), op("p2", "+"), atom("m2", "2")])(S)
  }, {
    options: ["$3 \\times 4 + 2$", "$34 + 2$", "$3 + 4 + 2$"], answer: 0, rightNote: "Yes. The $\\times$ sign goes back in.",
    notes: { 1: "$3x$ is three lots of $4$, not $34$.", 2: "$3x$ is $3$ times $4$, not $3$ plus $4$." },
  }),
  ask("sb-do", "Work it out. How much is $3x + 2$ when $x = 4$?", S => { keys(S); atiles(S, [...tileRun("x", "x", 3, { g: "x", fill: 4 }), ...tileRun("u", "1", 2, { g: "1" })]) }, {
    calc: true, answer: 14, form: (_S, box) => row([atom("d3", "3"), op("t", "\\times"), n("n4", "4"), op("p2", "+"), atom("m2", "2"), op("e", "="), box]),
    slips: [{ v: "18", say: "Multiply first. $3 \\times 4$ is $12$, then add $2$." }, { v: "12", say: "That's $3 \\times 4$. Now add the $2$." }, { v: "9", say: "The first sign is $\\times$. Three lots of $4$ are $12$." }],
    walk: [
      { say: "Multiply first. Three bars hold $4$ each.", show: S => { S.eqLit = ["d3", "t", "n4"]; for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "x" } },
      { say: "Then add the $2$ small squares.", show: S => { S.eqLit = ["p2", "m2"]; for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "1" } },
    ],
  }),
  pickBeat("sb-neg", "Now $x = -3$. How do we write $2x + 7$?", S => {
    alone(S); put([atom("c2", `2${X}`), op("p", "+"), atom("k7", "7")], [atom("d2", "2"), op("t", "\\times"), n("n3", "(-3)"), op("p2", "+"), atom("m7", "7")])(S)
  }, {
    options: ["$2 \\times (-3) + 7$", "$2 - 3 + 7$", "$2 \\times 3 + 7$"], answer: 0, rightNote: "Yes. A negative number goes in brackets.",
    notes: { 1: "That takes $3$ away from $2$. $2x$ is $2$ times $-3$.", 2: "$x$ is $-3$, so its minus has to go in too." },
  }),
  ask("sb-negdo", "Work it out. How much is $2x + 7$ when $x = -3$?", S => { keys(S) }, {
    calc: true, neg: true, answer: 1, form: (_S, box) => row([atom("d2", "2"), op("t", "\\times"), n("n3", "(-3)"), op("p2", "+"), atom("m7", "7"), op("e", "="), box]),
    slips: [{ v: "13", say: "$2 \\times (-3)$ is $-6$, not $6$." }, { v: "−13", say: "$-6 + 7$ goes up past zero." }, { v: "−1", say: "$-6 + 7$ is $1$ above zero." }, { v: "8", say: "Multiply first. $2 \\times (-3)$ is $-6$." }],
    walk: [
      { say: "Multiply first. Different signs make a negative.", show: S => { S.eqLit = ["d2", "t", "n3"] } },
      { say: "Then add $7$ to that.", show: S => { S.eqLit = ["p2", "m7"] } },
    ],
  }),
  pickBeat("sb-sqw", "$x$ is still $-3$. How do we write $x^2$?", S => { alone(S); put([atom("c1", `${X}^2`)], [n("ns", "(-3)^2")])(S) }, {
    options: ["$(-3)^2$", "$-3^2$", "$(-3) \\times 2$"], answer: 0, rightNote: "Yes. The brackets keep the minus with the $3$.",
    notes: { 1: "Without brackets only the $3$ is squared.", 2: "Squaring is times itself, not times $2$." },
  }),
  ask("sb-sq", "And how much is $(-3)^2$?", S => { keys(S) }, {
    calc: true, neg: true, answer: 9, form: (_S, box) => row([n("ns", "(-3)^2"), op("e", "="), box]),
    slips: [{ v: "−9", say: "It's $(-3) \\times (-3)$. Two negatives make a positive." }, { v: "−6", say: "Squaring is times itself, not times $2$." }, { v: "6", say: "Squaring is times itself, not times $2$." }],
    walk: [
      { say: "Squaring is times itself.", tex: "(-3) \\times (-3)", show: S => { S.eqLit = ["ns"] } },
      { say: "Two negatives make a positive.", show: S => { S.eqLit = ["e"] } },
    ],
  }),
  ask("sb-2sq", "Now $x = 3$. How much is $2x^2$?", S => { keys(S); atiles(S, [{ id: "q1", k: "x2", g: "a", fill: 3 }, { id: "q2", k: "x2", g: "a", fill: 3 }]) }, {
    calc: true, answer: 18, form: (_S, box) => row([atom("c2", `2${X}^2`), op("e", "="), box]),
    slips: [{ v: "36", say: "Only the $x$ is squared. $3^2$ is $9$, then two of those." }, { v: "12", say: "$x^2$ is $3 \\times 3$, not $3 \\times 2$." }, { v: "9", say: "That's one square. $2x^2$ is two of them." }],
    walk: [
      { say: "The power comes first. Each square is $3 \\times 3$.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.id === "q1" } },
      { say: "$2x^2$ is two of those squares.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = true } },
    ],
  }),
  ...inQuestion("(d) $r = 4p - 3t$\n(i) Find the value of $r$ when $p = 7$ and $t = -5$.", [
    qIntro("x1-intro", S => { keys(S, 3); S.eqFn = () => RPT() }, { say: TOGETHER }),
    askBoxes("x1-put", "Which number goes where $p$ is, and which where $t$ is?", S => { keys(S, 3) }, {
      n: 2, shape: "split", typed: "7\n−5", answer: 7, boxNeg: [true, true],
      check: (_S, [a, b]) => {
        if (a === 7 && b === -5) return { v: "right" }
        if (a === -5 && b === 7) return { v: "wrong", say: "Those two are swapped. It's $p$ that is $7$." }
        if (b === 5 || a === 5) return { v: "wrong", say: "$t$ is $-5$, so its minus has to go in too." }
        return { v: "wrong", say: a !== 7 ? "The question says how much $p$ is." : "The question says how much $t$ is." }
      },
      form: S => RPT(PUT(multiBox(S, 0), multiBox(S, 1))),
      walk: [
        { say: "Find $p$ in the question. Its number goes in the first box.", show: lit("ap") },
        { say: "$t$ goes in the second one, with its minus.", show: lit("at") },
      ],
    }),
    ask("x1-a", "Now the first part. How much is $4 \\times 7$?", S => { keys(S, 3) }, {
      calc: true, answer: 28, form: (_S, box) => RPT(BOTH_IN(), PARTS_OF(box, atom("cg", "\\phantom{-15}"))),
      slips: [{ v: "11", say: "That's $4 + 7$. Here it's four lots of $7$." }, { v: "47", say: "It's $4$ times $7$, not $47$." }],
      walk: [{ say: "Four lots of $7$. Two lots make $14$, so double that.", show: lit("b4", "bx", "bp") }],
    }),
    ask("x1-b", "And the second part. How much is $3 \\times (-5)$?", S => { keys(S, 3) }, {
      calc: true, neg: true, answer: -15, form: (_S, box) => RPT(BOTH_IN(), PARTS_OF(atom("ca", "28"), box)),
      slips: [{ v: "15", say: "Different signs make a negative, so it's below zero." }, { v: "−8", say: "It's three lots of $-5$, so multiply." }, { v: "−2", say: "It's three lots of $-5$, so multiply." }, { v: "2", say: "It's three lots of $-5$, so multiply." }],
      walk: [{ say: "Three lots of $-5$. Different signs make a negative.", show: lit("b3", "by", "bl", "bt", "br") }],
    }),
    ask("x1-r", "Now take it away. How much is $r$?", S => { keys(S, 3) }, {
      calc: true, neg: true, answer: 43, form: (_S, box) => RPT(BOTH_IN(), PARTS_OF(atom("ca", "28"), atom("cb", "-15")), box),
      slips: [{ v: "13", say: "Taking away $-15$ is the same as adding $15$." }, { v: "−43", say: "Taking away a negative goes up from $28$." }, { v: "−13", say: "Start at $28$. Taking away $-15$ goes up." }],
      walk: [{ say: "Two minuses side by side make a plus.", tex: "28 + 15", show: lit("cm", "cl", "cb", "cr") }],
    }),
  ]),
  ...practise(
    { id: "x2", say: "Now one on your own. Evaluate means work it out.", card: "(b) Given that $a = 3$ and $b = -2$, evaluate $5a - 2b$.", kind: exprKind({ from: "5a−2b", at: { a: 3, b: -2 }, form: "number", model: ["5×3−2×(−2)", "15+4", "19"] }) },
    { id: "x2-like", say: REAL, card: "Find the value of $5x + 3y$ when $x = 4$ and $y = -2$.", kind: exprKind({ from: "5x+3y", at: { x: 4, y: -2 }, form: "number", model: ["5×4+3×(−2)", "20−6", "14"] }) },
  ),
  pickBeat("sb-frw", "Now a fraction, and $x$ is $5$. What do you work out first?", S => { alone(S); put([atom("f1", `\\dfrac{2${X} + 6}{4}`)], [atom("f2", `\\dfrac{2 \\times ${c(BLUE, "5")} + 6}{4}`)])(S) }, {
    options: ["All of the top", "$6 \\div 4$", "$2x \\div 4$"], answer: 0, rightNote: "Yes. Then the bottom divides all of it.",
    notes: { 1: "The $4$ divides everything on top, not just the $6$.", 2: "The $4$ divides everything on top, not just $2x$." },
  }),
  ask("sb-frdo", "Work it out. How much does the whole fraction come to?", S => { keys(S, 3) }, {
    calc: true, answer: 4, form: (_S, box) => row([atom("f2", `\\dfrac{2 \\times ${c(BLUE, "5")} + 6}{4}`), op("e", "="), box]),
    slips: [{ v: "16", say: "That's the top. Now divide it by $4$." }, { v: "11.5", say: "The $4$ divides all of the top. Work the top out first." }, { v: "8.5", say: "The $4$ divides all of the top. Work the top out first." }, { v: "64", say: "The bottom divides. It doesn't multiply." }],
    walk: [
      { say: "Work out all of the top.", tex: "2 \\times 5 + 6 = 16", show: S => { S.eqLit = ["f2"] } },
      { say: "Then divide it by the bottom.", tex: "16 \\div 4", show: S => { S.eqLit = ["f2"] } },
    ],
  }),
  ...practise(
    { id: "x3", say: "This one has a fraction and a square.", ask: LINES, card: "(a) $p = \\dfrac{3q + 5}{r^2}$\nCalculate $p$ when $q = 15$ and $r = -4$.", kind: exprKind({ from: "(3q+5)÷r²", left: "p", at: { q: 15, r: -4 }, form: "number", ops: ["x²"], model: ["(3×15+5)÷(−4)²", "50÷16", "3.125"] }) },
    { id: "x3-like", say: LIKE, card: "$w = \\dfrac{2h + 3}{k^2}$\nCalculate $w$ when $h = 7$ and $k = -2$.", kind: exprKind({ from: "(2h+3)÷k²", left: "w", at: { h: 7, k: -2 }, form: "number", ops: ["x²"], model: ["(2×7+3)÷(−2)²", "17÷4"] }) },
  ),
]

// ── 3. Writing expressions ───────────────────────────────────────────────

const age = (who: string, years: string, right: string) => ({ at: { t: 12 }, say: (mine: string) => `If Benjamin is $12$, ${who} is $${right}$. Yours makes $${mine}$${years}.` })
const MARYAM: Part[] = [
  { say: "Is Maryam older or younger than Benjamin?", right: "Younger", wrong: [{ t: "Older", say: "Read the line about Maryam again." }], yes: "So Maryam's age is less than $t$." },
  { say: "How do you make a number $5$ less?", right: "Take away $5$", wrong: [{ t: "Add $5$", say: "Adding makes it bigger." }, { t: "Divide by $5$", say: "That makes it five times smaller, not $5$ less." }], yes: "So start with $t$." },
]
const TWICE = (who: string, n2 = 2): Part[] => [
  { say: `How do you make a number ${n2 === 2 ? "twice" : "three times"} as big?`, right: `Multiply by $${n2}$`, wrong: [{ t: `Add $${n2}$`, say: `That makes it only $${n2}$ more.` }, { t: "Square it", say: `Squaring is times itself. ${n2 === 2 ? "Twice" : "Three times"} means times $${n2}$.` }], yes: `So ${who} age is $${n2}$ lots of $t$.` },
]

/** The open box of the question: x up its edge, and what has been found beside the others. */
const box = (o: { w?: string; l?: string } = {}) => (S: Scene) => {
  roomCol(S)
  const W = 7, H = 2.8, dx = 2, dy = 2
  fig(S, {
    shapes: [
      { id: "hid", pts: [[dx, dy], [0, 0]], dash: true },
      { id: "back", pts: [[dx, dy], [W + dx, dy]], dash: true },
      { id: "in", pts: [[dx, dy], [dx, H + dy]], dash: true },
      { id: "front", pts: [[0, 0], [W, 0], [W, H], [0, H]] },
      { id: "end", pts: [[W, 0], [W + dx, dy], [W + dx, H + dy], [W, H]] },
      { id: "top", pts: [[0, H], [W, H], [W + dx, H + dy], [dx, H + dy]] },
    ],
    sides: [
      { id: "h", a: [W + dx, dy], b: [W + dx, H + dy], tex: "x", col: BLUE },
      ...(o.w ? [{ id: "w", a: [W, 0] as [number, number], b: [W + dx, dy] as [number, number], tex: o.w }] : []),
      ...(o.l ? [{ id: "l", a: [0, 0] as [number, number], b: [W, 0] as [number, number], tex: o.l }] : []),
    ],
  })
}
const BOX = "The diagram shows an open box in the shape of a cuboid.\nThe height of the box is $x$ cm.\nThe width of the box is $5$ cm more than its height.\nThe length of the box is two times its width.\n(a) Write down expressions, in terms of $x$, for the width and the length of the box."
const SHORT = "The height is $x$ cm.\nThe width is $5$ cm more than its height.\nThe length is two times its width."
const wide = (more: number, of: string): Part[] => [
  { say: `Is the width longer or shorter than the ${of}?`, right: more > 0 ? "Longer" : "Shorter", wrong: [{ t: more > 0 ? "Shorter" : "Longer", say: "Read the line about the width again." }], yes: `So it's $${Math.abs(more)}$ ${more > 0 ? "more" : "less"} than $x$.` },
]
const times = (k: number, w: string): Part[] => [
  { say: `The width is $${w}$. How many of those make the length?`, right: `$${k}$`, wrong: [{ t: "$1$", say: "Read the line about the length again." }, { t: `$${k + 3}$`, say: `It says ${k === 2 ? "two" : "three"} times its width.` }], yes: `So it's $${k}$ lots of all of $${w}$.` },
]

const WRITE: Beat[] = [
  buildBeat("we-see", "A box holds $x$ pens. How many in $3$ boxes and $4$ more?", {
    name: "pens", target: "3x+4", at: 10,
    slips: [{ v: "7x", say: "The $4$ are loose pens, not boxes." }, { v: "3x", say: "The $4$ loose pens count too." }, { v: "x+7", say: "There are $3$ boxes, so three lots of $x$." }, { v: "4x+3", say: "It's $3$ boxes and $4$ loose pens." }, { v: "12x", say: "The $4$ loose pens are added on." }],
    end: "Yes, $3x$ in the boxes and $4$ more.",
    walk: [
      { say: "Each box holds $x$, so $3$ boxes are three lots of $x$.", show: S => { atiles(S, tilesOf(["3x"], { lit: "x" })) } },
      { say: "Then there are $4$ loose pens.", show: S => { atiles(S, under(S, tilesOf(["3x", "+4"], { lit: "1" }))) } },
    ],
  }),
  buildBeat("we-less", "Now there are $5$ boxes, but $2$ pens are missing.", {
    name: "pens", target: "5x−2", at: 10,
    slips: [{ v: "5x+2", say: "Missing pens are taken away." }, { v: "3x", say: "Two pens are missing, not two boxes." }, { v: "2−5x", say: "Start with the $5$ boxes, then take away $2$." }, { v: "5x", say: "Now take away the $2$ that are missing." }],
    end: "Yes. The dashed squares are the missing ones.",
    walk: [
      { say: "Start with the $5$ boxes.", show: S => { atiles(S, tilesOf(["5x"], { lit: "x" })) } },
      { say: "Then take away the $2$ missing pens.", show: S => { atiles(S, under(S, tilesOf(["5x", "−2"], { lit: "1" }))) } },
    ],
  }),
  buildBeat("we-bag", "A bag has one box and $2$ pens. How many in $3$ bags?", {
    name: "pens", target: "3(x+2)", at: 10,
    slips: [{ v: "3x+2", say: "Yours has only $2$ loose pens. Every bag has $2$." }, { v: "x+6", say: "Yours has only $1$ box. Every bag has one." }, { v: "x+2", say: "That's one bag. How do you write $3$ of them?" }, { v: "3x", say: "Every bag has $2$ loose pens as well." }],
    end: t => (t.includes("(") ? "Yes. The $3$ multiplies all of the bracket." : "Yes. With brackets that's $3(x + 2)$."),
    walk: [
      { say: "One bag holds $x + 2$ pens.", show: S => { atiles(S, [{ id: "xp1", k: "x", g: "x", lit: true }, ...[1, 2].map(i => ({ id: `1p${i}`, k: "1" as const, g: "1", lit: true }))]) } },
      { say: "Put it in brackets, so that all of it is there $3$ times.", show: S => { atiles(S, [0, 1, 2].flatMap(r => [{ id: `xp${r + 1}`, k: "x" as const, g: "x", row: r }, ...[1, 2].map(i => ({ id: `1p${r * 2 + i}`, k: "1" as const, g: "1", row: r }))])) } },
    ],
  }),
  solve({
    id: "x4", say: "A past paper question. Let's do it together.", guide: true, card: "(a) Benjamin's age is $t$ years.\n(i) Maryam is $5$ years younger than Benjamin.\nWrite an expression for Maryam's age in terms of $t$.",
    kind: saysKind({ model: ["t−5"], parts: MARYAM, now: "Now write Maryam's age.", put: age("Maryam", "", "7"), wrong: [{ v: "5−t", say: "That takes Benjamin's age away from $5$. Start with $t$." }, { v: "t÷5", say: "That divides by $5$. It's $5$ years younger, so take away." }], ops: ["÷"] }),
  }),
  ...practise(
    { id: "x5", say: "Now Colin's age, on your own.", ask: "Write Colin's age.", card: "(a) Benjamin's age is $t$ years.\n(ii) Colin's age is twice Benjamin's age.\nWrite an expression for Colin's age in terms of $t$.", kind: saysKind({ model: ["2t"], parts: TWICE("Colin's"), now: "Now write Colin's age.", put: age("Colin", "", "24"), wrong: [{ v: "t+2", say: "That's only $2$ years older. Twice means two lots." }, { v: "t²", say: "That's $t$ times itself. Twice means two lots of $t$." }], ops: ["x²"] }) },
    { id: "x5-like", say: "Here's one like it, with new numbers.", card: "Benjamin's age is $t$ years.\nDania's age is three times Benjamin's age.\nWrite an expression for Dania's age in terms of $t$.", kind: saysKind({ model: ["3t"], parts: TWICE("Dania's", 3), now: "Now write Dania's age.", put: age("Dania", "", "36"), wrong: [{ v: "t+3", say: "That's only $3$ years older. It's three lots of $t$." }, { v: "t³", say: "That's $t \\times t \\times t$. It's three lots of $t$." }], ops: ["x²"] }) },
  ),
  ...practise(
    { id: "x6", say: "First, the width.", ask: "Write the width.", scene: box(), card: BOX, read: "Read about this box. We'll write its width first.", short: SHORT, kind: saysKind({ left: "\\text{width}", model: ["x+5"], parts: wide(5, "height"), now: "Now write the width.", put: { at: { x: 10 }, say: m => `If $x$ is $10$, the width is $15$. Yours makes $${m}$.` }, wrong: [{ v: "5x", say: "That's $5$ times the height. It's $5$ cm more." }] }) },
    { id: "x6-like", say: REAL, ask: "Write the width.", card: "The length of the cuboid is $x$ cm.\nThe height of the cuboid is $3$ times its length.\nThe width of the cuboid is $4$ cm less than its length.\n(a) Write down expressions, in terms of $x$, for the height of the cuboid and the width of the cuboid.", kind: saysKind({ left: "\\text{width}", model: ["x−4"], parts: wide(-4, "length"), now: "Now write the width.", put: { at: { x: 10 }, say: m => `If $x$ is $10$, the width is $6$. Yours makes $${m}$.` }, wrong: [{ v: "4−x", say: "That takes $x$ away from $4$. Start with $x$." }] }) },
  ),
  ...practise(
    { id: "x7", say: "Now write the length in terms of $x$.", ask: "Write the length.", scene: box({ w: "x + 5" }), card: SHORT, kind: saysKind({ left: "\\text{length}", model: ["2(x+5)"], parts: times(2, "x + 5"), now: "Now write the length.", put: { at: { x: 10 }, say: m => `If $x$ is $10$, the width is $15$ and the length $30$. Yours makes $${m}$.` }, wrong: [{ v: "2x+5", say: "That's twice the height, and $5$ more. Double all of $x + 5$." }, { v: "2x", say: "That's twice the height. It's twice the width." }, { v: "x+7", say: "That's $2$ cm more. It's two times the width." }] }) },
    { id: "x7-like", say: LIKE, card: "The width of a garden is $(x - 2)$ m.\nThe length of the garden is three times its width.\nWrite down an expression, in terms of $x$, for the length.", kind: saysKind({ left: "\\text{length}", model: ["3(x−2)"], parts: times(3, "x - 2"), now: "Now write the length.", put: { at: { x: 10 }, say: m => `If $x$ is $10$, the width is $8$ and the length $24$. Yours makes $${m}$.` }, wrong: [{ v: "3x−2", say: "Only the $x$ is multiplied there. It's $3$ lots of all of it." }] }) },
  ),
]

// ── 4. Like terms ────────────────────────────────────────────────────────

const simplify = (from: string, model: string[], more: Partial<Parameters<typeof exprKind>[0]> = {}) => exprKind({ from, form: "simplified", model, ...more })
const AB = ["5a", "−2b", "−3a", "+6b"], SX = ["6x", "+15", "−2x", "+8"]
/** The x terms boxed blue, or the numbers yellow, with their signs. */
const boxed = (x: boolean) => (S: Scene) => { S.boxes = x ? [{ ids: ["t0"], col: BLUE, t0: -9 }, { ids: ["ts2", "t2"], col: BLUE, t0: -9 }] : [{ ids: ["ts1", "t1"], col: YELLOW, t0: S.time + 0.3 }, { ids: ["ts3", "t3"], col: YELLOW, t0: S.time + 0.6 }] }
const LIKE_TERMS: Beat[] = [
  joinBeat("lt-join", "Tap two groups of tiles that are alike.", {
    terms: ["2x", "+3", "+x", "+2"], sum: "3x + 5",
    joined: { x: "$2x$ and $x$ make $3x$. They're *like terms*.", 1: "$3$ and $2$ make $5$." },
    apart: "Those two aren't alike. A bar is $x$, and a square is $1$.",
    end: "Nothing else goes together, so it's $3x + 5$.",
  }),
  askAlg("lt-own", "Now you try. Simplify $3x + 5 + 2x + 1$.", S => { keys(S); atiles(S, twoRows(tilesOf(["3x", "+5", "+2x", "+1"]), t => t.g === "g2" || t.g === "g3")) }, {
    target: "5x+6", vars: ["x"], mistakes: likeMistakes(["3x", "5", "2x", "1"]), lead: "3x + 5 + 2x + 1",
    slips: [{ v: "11x", say: "The numbers have no $x$. Keep them apart from the $x$ terms." }, { v: "6x+5", say: "There are $3x$ and $2x$, so $5x$." }],
    walk: [
      { say: "The $x$ terms are $3x$ and $2x$.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "x" } },
      { say: "The numbers are $5$ and $1$.", show: S => { for (const t of S.atiles?.tiles ?? []) t.lit = t.k === "1" } },
    ],
    then: S => { atiles(S, twoRows(tilesOf(["3x", "+5", "+2x", "+1"], { regroup: true }))); S.atiles!.tiles.sort((a, b) => (a.k === b.k ? 0 : a.k === "x" ? -1 : 1)) },
  }),
  cancelBeat("lt-cancel", "$5x - 2x$. The dashed ones are taken away. Tap one.", { p: 5, n: 2, first: "An $x$ and a $-x$ make $0$. Now the other one.", sum: "3x", end: "Three are left, so it's $3x$." }),
  cancelBeat("lt-below", "Now $2a - 5a$. Cancel all the pairs you can.", { p: 2, n: 5, v: "a", first: "That pair makes $0$. Now the other one.", sum: "-3a", end: "Three dashed ones are left, so it's $-3a$." }),
  pickBeat("lt-unlike", "What is $3x^2 + 2x$?", S => { alone(S); atiles(S, tilesOf(["3x²", "+2x"])) }, {
    options: ["$5x^2$", "$5x^3$", "It stays as it is"], answer: 2, rightNote: "Yes. A square and a bar aren't alike.",
    notes: { 0: "A square and a bar aren't alike, so they can't be added up.", 1: "Adding never changes a power, and these two aren't alike." },
  }),
  tapTerms("lt-tap", "Tap the $a$ terms, with their signs.", S => { alone(S); line(termsRow("t", AB))(S) }, { p: "t", n: 4, right: [0, 2], col: BLUE, wrong: "That one has $b$ in it. Tap the terms with $a$." }),
  ...inQuestion("(a) Simplify $6x + 15 - 2x + 8$.", [
    qIntro("x8-intro", S => { keys(S, 3); S.eqFn = () => working([termsRow("t", SX)]) }, { say: TOGETHER }),
    tapTerms("x8-tap", "Tap the $x$ terms, with their signs.", S => { keys(S, 3); S.eqFn = () => working([termsRow("t", SX)]) }, { p: "t", n: 4, right: [0, 2], col: BLUE, wrong: "That's a number. Tap the terms with $x$ in them." }),
    askAlg("x8-x", "What do the $x$ terms make?", S => { keys(S, 3); boxed(true)(S) }, {
      target: "4x", vars: ["x"], form2: (_S, box) => working([termsRow("t", SX), row([box, atom("rg", "\\phantom{\\;+\\;23}")])]),
      slips: [{ v: "8x", say: "The $-$ belongs to the $2x$, so it's taken away." }, { v: "4", say: "They're $x$ terms, so the answer has an $x$ too." }, { v: "4x+23", say: "That's the whole answer. Type only the $x$ part here." }, { v: "−4x", say: "$6x$ is bigger than $2x$, so it's above zero." }, { v: "4x²", say: "Taking away never changes the power. It's just $x$." }],
      walk: [{ say: "Six lots of $x$, take away two lots.", tex: "6x - 2x", show: lit("t0", "ts2", "t2") }],
    }),
    ask("x8-n", "Now put the numbers together. What do they make?", S => { keys(S, 3); boxed(false)(S) }, {
      calc: true, answer: 23, form: (_S, box) => working([termsRow("t", SX), row([atom("rx", "4x", { col: BLUE }), op("rp", "+"), box])]),
      slips: [{ v: "7", say: "The $8$ has a plus in front of it, so add it." }, { v: "120", say: "They're added, not multiplied." }, { v: "27", say: "The $4x$ stays by itself. Add only the numbers." }],
      walk: [{ say: "They both have a plus, so add them.", tex: "15 + 8", show: lit("ts1", "t1", "ts3", "t3") }],
      then: S => { S.boxes = [] },
    }),
  ]),
  ...practise(
    { id: "x9", say: "Now one on your own.", ask: "What does it make?", card: "Simplify $3a - a + 2a$.", kind: simplify("3a−a+2a", ["4a"]) },
    { id: "x9-like", say: LIKE, card: "Simplify $5y - y + 3y$.", kind: simplify("5y−y+3y", ["7y"]) },
  ),
  ...practise(
    { id: "x10", say: "This one has two letters.", ask: LINES, card: "(a) Simplify.\n$2a - 3b + 4b - 5a$", kind: simplify("2a−3b+4b−5a", ["2a−5a[−3b+4b]", "−3a+b"]) },
    { id: "x10-like", say: REAL, card: "(a) Simplify $4a - b + 6b - 7a$.", kind: simplify("4a−b+6b−7a", ["4a−7a[−b+6b]", "−3a+5b"]) },
  ),
  ...practise(
    { id: "x11", say: "This one has squares, and letters together.", made: true, ask: LINES, card: "Simplify $2a^2 + 3ab - 1 + 5a^2 - 9ab + 4$.", kind: simplify("2a²+3ab−1+5a²−9ab+4", ["2a²+5a²[+3ab−9ab−1+4]", "7a²−6ab+3"]) },
    { id: "x11-like", say: LIKE, card: "Simplify $3x^2 + 4xy - 2 + x^2 - 6xy + 7$.", kind: simplify("3x²+4xy−2+x²−6xy+7", ["3x²+x²[+4xy−6xy−2+7]", "4x²−2xy+5"]) },
  ),
]

// ── 5. Check yourself ────────────────────────────────────────────────────

const cost = (many: [number, string][]): Part[] => many.map(([k, of]) => ({ say: `How much do the $${k}$ ${of.slice(2)} cost?`, right: `$${k}${of[0]}$`, wrong: [{ t: `$${of[0]} + ${k}$`, say: `One costs $${of[0]}$, so multiply by $${k}$.` }, { t: `$${k}$`, say: `That's how many there are. Each one costs $${of[0]}$.` }], yes: "Yes." }))
const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "putting a number in", say: "", card: "(a) $a = 5b + 7$\nFind the value of $a$ when $b = -2$.", kind: exprKind({ from: "5b+7", left: "a", at: { b: -2 }, form: "number", model: ["5×(−2)+7", "−10+7", "−3"] }),
    like: { id: "c1-like", say: "One more with a negative number.", card: "$c = 4d + 9$\nFind the value of $c$ when $d = -5$.", kind: exprKind({ from: "4d+9", left: "c", at: { d: -5 }, form: "number", model: ["4×(−5)+9", "−20+9", "−11"] }) },
  },
  {
    id: "c2", what: "like terms", say: "", card: "(a) Simplify $3u - 6w - 5u + 9w$.", kind: simplify("3u−6w−5u+9w", ["3u−5u[−6w+9w]", "−2u+3w"]),
    like: { id: "c2-like", say: "Another past paper question on like terms.", card: "(a) Simplify.\n$6v + 3w - 5w - v$", kind: simplify("6v+3w−5w−v", ["6v−v[+3w−5w]", "5v−2w"]) },
  },
  {
    id: "c3", what: "writing an expression", say: "", card: "(b) Bananas cost $x$ cents each.\nApples cost $y$ cents each.\nWrite an expression for the total cost of $7$ bananas and $5$ apples.",
    kind: saysKind({ model: ["7x+5y"], parts: cost([[7, "x bananas"], [5, "y apples"]]), now: "Now write the total.", put: { at: { x: 10, y: 20 }, say: m => `With $x = 10$ and $y = 20$ it's $170$. Yours makes $${m}$.` }, wrong: [{ v: "12xy", say: "Bananas and apples cost different amounts, so add them." }, { v: "12(x+y)", say: "That's $12$ of each. There are $7$ bananas and $5$ apples." }, { v: "7y+5x", say: "A banana costs $x$ and an apple costs $y$." }, { v: "x+y", say: "That's one of each." }] }),
    like: { id: "c3-like", say: "One more to write.", card: "Pens cost $p$ cents each.\nRulers cost $r$ cents each.\nWrite an expression for the total cost of $4$ pens and $9$ rulers.", kind: saysKind({ model: ["4p+9r"], parts: cost([[4, "p pens"], [9, "r rulers"]]), now: "Now write the total.", put: { at: { p: 10, r: 20 }, say: m => `With $p = 10$ and $r = 20$ it's $220$. Yours makes $${m}$.` }, wrong: [{ v: "13pr", say: "Pens and rulers cost different amounts, so add them." }, { v: "4r+9p", say: "A pen costs $p$ and a ruler costs $r$." }] }) },
  },
  {
    id: "c4", what: "putting two numbers in", say: "", card: "(b) $w = 5x - 6y$\n(i) Find the value of $w$ when $x = 6.2$ and $y = -1.8$.", kind: exprKind({ from: "5x−6y", left: "w", at: { x: 6.2, y: -1.8 }, form: "number", model: ["5×6.2−6×(−1.8)", "31+10.8", "41.8"] }),
    like: { id: "c4-like", say: "One more with two numbers.", card: "$h = 3m - 4n$\nFind the value of $h$ when $m = 5.5$ and $n = -2.5$.", kind: exprKind({ from: "3m−4n", left: "h", at: { m: 5.5, n: -2.5 }, form: "number", model: ["3×5.5−4×(−2.5)", "16.5+10", "26.5"] }) },
  },
  {
    id: "c5", what: "like terms with two letters", say: "", card: "Simplify.\n(a) $5a + 3b + 2a - 7b$", kind: simplify("5a+3b+2a−7b", ["5a+2a[+3b−7b]", "7a−4b"]),
    like: { id: "c5-like", say: "One more to simplify.", card: "Simplify $4p + 2q + 5p - 9q$.", kind: simplify("4p+2q+5p−9q", ["4p+5p[+2q−9q]", "9p−7q"]) },
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how letters work in algebra.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A letter stands for a number. $3x$ means $3 \\times x$, and $x^2$ means $x \\times x$.",
          "To substitute, write the number where the letter was. A negative number goes in brackets.",
          "Twice all of $x + 5$ is $2(x + 5)$. The brackets keep it together.",
          "Only like terms go together, and each one keeps the sign in front of it.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...LETTERS, ...SUBST, ...WRITE, ...LIKE_TERMS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["lb-own", "Letters for numbers"],
  ["sb-write", "Substitution"],
  ["we-see", "Writing expressions"],
  ["lt-join", "Like terms"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
