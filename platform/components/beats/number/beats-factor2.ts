/**
 * Factorising further (2.2) on the open board.
 *
 * By hand first: four pieces are dragged into one rectangle, so
 * 3x + 3y + ax + ay is (x + y)(3 + a), a row at a time. A square with a corner
 * cut off has its lower piece carried round, so x² − 25 is (x + 5)(x − 5). The
 * strips of x² + 5x + 6 go under the square until the small tiles fill the
 * corner, so the two numbers add to 5 and multiply to 6. In the box of
 * (2x + 1)(x + 3) the corners multiply to the same thing, which is why the
 * number in front of x² is multiplied by the last one. Each new thing in a
 * question has a small step of its own before it: a minus taken out, a pair
 * that shares nothing, terms in another order, a bracket the other way round,
 * a common factor first. The first exam question of each kind is guided, a
 * step at a time; the rest are done on the open board.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w23_12 Q20(a) (c − 3)(2d + e); s21_11 Q21(a) (3c + 2b)(x − 2y), like it
 * s22_11 Q22(a) (5x − 3y)(a − 2c); w22_12 Q22(b) (a − 3b)(c + 1); w19_11 Q4(b)
 * (x + 3)(y + 4), like it w18_11 Q5(b) (x + 3)(2k − y); s25_22 Q12
 * (7x − 2y)(h − 3f), like it s18_11 Q14(a) (2x − y)(a + 3b); w20_12 Q3(b)
 * (a − b)(x − y), like it w16_22 Q3(d) (p − 2)(q − 3); w23_11 Q21(b)
 * (2b + 5)(2b − 5); w22_12 Q22(a) (3p + q)(3p − q), like it w21_11 Q17(a)
 * (2b + c)(2b − c); s23_11 Q22(b) 3(a + 2b)(a − 2b), like it w16_11 Q16(a)
 * 5(1 + 2t)(1 − 2t); w21_11 Q17(b) (x + 6)(x − 1); w20_12 Q3(c)
 * (x − 3)(x + 1); s22_12 Q21(a) (4x − 3)(x + 2); s21_11 Q21(b)
 * (6x − 5)(x + 2), like it s24_22 (c) (3x + 4)(x − 2); w25_11 Q25
 * x(2x − 1)(3x + 4). The check: s23_11 Q22(a) (7 + 2x)(y − 3), like it w17_11
 * Q19(c) (2x + 3)(2y + t); w19_11 Q4(a) (1 + 6p)(1 − 6p), like it s18_12 Q5(a)
 * (5t + 2)(5t − 2); s18_11 Q14(b) 3(3x + y)(3x − y); s16_21 (d)(i)
 * (4t − 1)(t + 9), like it s22_11 Q22(b) (3x + 1)(5x − 4); w20_11 Q2(b)
 * (5x − 4)(2y + 3), like it s16_11 Q10 (x − 4)(3y + 5).
 *
 * Colours: x blue, y pink, numbers yellow in the pictures; the first pair's
 * factor yellow, the second's pink, a bracket in both blue; in a quadratic the
 * middle number blue and the last orange; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, eqSlow, row, op, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, ORANGE, GREEN, resetBeat, strip } from "./scene"
import { type Beat, look, lit, watch, room, ask, askAlg, stack, inQuestion, pickBeat, qIntro, tapAtoms, withSay, tapStrip } from "./kit"
import { texOf, terms, brk, twoBr, lineOf } from "./algrow"
import { P, factorMistakes } from "./poly"
import { ALL_FOUR, besideBox, besideCut, besideFour, besideStrips, cornerBeat, fitBeat, fourSum, roundBeat } from "./factor-byhand"
import { speak } from "./openboard"
import { type Expr, exprKind } from "./openexpr"
import { checkUp, lookBack, practise } from "./open-kit"

const TOGETHER = "A past paper question. Let's do it together.", OWN = "Now one on your own.", LINES = "Write each line, as you would on paper.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."
const factorised = (from: string, model: string[], more: Partial<Expr> = {}) => exprKind({ from, form: "factorised", model, ...more })

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** Lines one under another. */
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const line = (p: string, list: string[]) => row(terms(p, list))
/** A box round one pair of a four-term line (the first yellow, the second pink), or both. */
const pairBox = (S: Scene, p: string, which: 1 | 2 | 3, at = 0.4) => {
  S.boxes = [
    ...(which & 1 ? [{ ids: [`${p}0`, `${p}s1`, `${p}1`], col: YELLOW, t0: S.time + at }] : []),
    ...(which & 2 ? [{ ids: [`${p}s2`, `${p}2`, `${p}s3`, `${p}3`], col: PINK, t0: S.time + at + (which === 3 ? 0.5 : 0) }] : []),
  ]
}
/** "= f1(in1) ± f2(in2)": each pair with its factor taken out (the first factor yellow, the second pink). */
const pairsRow = (p: string, f1: string, in1: string[], f2: string, in2: string[]): ENode =>
  row([op(`${p}e`, "="), ...brk(`${p}a`, f1, in1, { col: YELLOW }), op(`${p}m`, f2.startsWith("−") ? "-" : "+"), ...brk(`${p}b`, f2.replace(/^[−+]/, ""), in2, { col: PINK })])
/** "= (inner)(f1 ± f2)": the bracket in both, once, and what is left in a second bracket. */
const outRow = (p: string, inner: string[], f1: string, f2: string): ENode =>
  row([op(`${p}e`, "="), ...twoBr(p, inner, [f1, f2.startsWith("−") ? f2 : `+${f2}`], { cols: [...inner.map(() => undefined), YELLOW, PINK] })])
/** The ids of a bracket written by brk (its outside term left out). */
const brIds = (p: string, n: number) => [`${p}l`, ...Array.from({ length: n }, (_, i) => [...(i ? [`${p}ts${i}`] : []), `${p}t${i}`]).flat(), `${p}r`]
/** Blue boxes round the two brackets of a pairs row. */
const bothBox = (S: Scene, p: string, at = 0.5) => { S.boxes = [{ ids: brIds(`${p}a`, 2), col: BLUE, t0: S.time + at }, { ids: brIds(`${p}b`, 2), col: BLUE, t0: S.time + at + 0.4 }] }

// the pairs that multiply to a number: tap the one that adds to the middle number
const num = (n: number) => (n < 0 ? `(${n})` : `${n}`)
const pairTex = (a: number, b: number) => `${a} \\times ${num(b)}`
const sumTex = (a: number, b: number) => `${a} + ${num(b)} = ${a + b}`
/** The pairs in a strip; `chosen` green with its sum under it, the others faded. */
function pairStrip(S: Scene, list: [number, number][], chosen?: number) {
  strip(S, list.map(([a, b], i) => ({ id: `pp${i}`, tex: pairTex(a, b), ...(i === chosen ? { col: GREEN, note: sumTex(a, b), noteCol: GREEN } : chosen !== undefined ? { faded: true } : {}) })))
}
function pickPair(id: string, text: string, board0: (S: Scene) => void, list: [number, number][], sum: number): Beat {
  return tapStrip(id, text, S => { board0(S); pairStrip(S, list) }, {
    right: list.map((q, i) => (q[0] + q[1] === sum ? `pp${i}` : "")).filter(Boolean),
    marks: Object.fromEntries(list.map(([a, b], i) => [`pp${i}`, sumTex(a, b)])),
    notes: Object.fromEntries(list.map(([a, b], i) => [`pp${i}`, `$${a}$ and $${b}$ add to $${a + b}$, not $${sum}$.`])),
  })
}

// ── 1. In pairs ──────────────────────────────────────────────────────────

const Q5 = ["5x", "+5y", "+bx", "+by"]
const X1 = ["2cd", "+ce", "−6d", "−3e"]
const X1P = () => pairsRow("p", "c", ["2d", "+e"], "−3", ["2d", "+e"])
/** The sum, then what it is equal to. */
const four = (box: ENode) => row([...fourSum(ALL_FOUR), op("pe", "="), box])

const PAIRS: Beat[] = [
  fitBeat("fp-fit", "Drag these four pieces together to make one rectangle.", "They make one rectangle, so all four terms are in it."),
  askAlg("fp-low", "Look at the bottom row, $3x + 3y$. Write it with a bracket.", besideFour({ lit: "low", sides: true }), {
    target: "3(x+y)", vars: ["a", "x", "y"], form: "factorised", mistakes: factorMistakes("3", ["x", "y"]),
    form2: (_S, box) => row([atom("rl", "3x + 3y", { col: YELLOW }), op("re", "="), box]),
    walk: [{ say: "It's $3$ high all the way along.", show: lit("rl") }, { say: "And it's $x$ long, then $y$ more.", show: lit("re") }],
  }),
  askAlg("fp-top", "Now the top row, $ax + ay$.", besideFour({ lit: "top", sides: true }), {
    target: "a(x+y)", vars: ["a", "x", "y"], form: "factorised", mistakes: factorMistakes("a", ["x", "y"]),
    form2: (_S, box) => row([atom("tl", "ax + ay", { col: YELLOW }), op("te", "="), box]),
    walk: [{ say: "This row is $a$ high.", show: lit("tl") }, { say: "It's as long as the row under it.", show: lit("te") }],
  }),
  askAlg("fp-sides", "So how big is the whole rectangle? Write length times height.", besideFour({ sides: true }), {
    target: "(x+y)(3+a)", vars: ["a", "x", "y"], form: "factorised",
    mistakes: [
      { p: P("3a(x+y)"), say: "The height is $3$ and $a$ added together, so put $3 + a$ in a bracket." },
      { p: P("x+y+3+a"), say: "That adds the sides. Multiply the length by the height." },
    ],
    form2: (_S, box) => four(box),
    walk: [{ say: "It's $x + y$ long. Put that in a bracket.", show: lit("pt0", "pt1") }, { say: "It's $3 + a$ high. That goes in a bracket too.", show: lit("pt2", "pt3") }],
    then: S => speak(S, "Two rows with the same bracket, so the bracket comes out."), wait: 4400,
  }),
  askAlg("gp-a1", "Your turn. What goes into the first pair, $5x + 5y$? Take it out.", S => { keys(S); pairBox(S, "q", 1) }, {
    target: "5(x+y)", vars: ["b", "x", "y"], form: "factorised", mistakes: factorMistakes("5", ["x", "y"]),
    form2: (_S, box) => lines("w", line("q", Q5), row([op("pe", "="), box])),
    walk: [
      { say: "$5$ goes into $5x$ and into $5y$.", show: lit("q0", "q1") },
      { say: "Write the $5$ in front, and what is left of each term in the bracket.", show: lit("pe") },
    ],
  }),
  askAlg("gp-a2", "Now the second pair, $bx + by$.", S => { keys(S); pairBox(S, "q", 2) }, {
    target: "b(x+y)", vars: ["b", "x", "y"], form: "factorised", mistakes: factorMistakes("b", ["x", "y"]),
    form2: (_S, box) => lines("w", line("q", Q5), row([op("pe", "="), ...brk("pa", "5", ["x", "+y"], { col: YELLOW }), op("pm", "+"), box])),
    walk: [
      { say: "Which letter is in both $bx$ and $by$?", show: lit("q2", "q3") },
      { say: "It goes in front, and what is left goes in the bracket.", show: lit("pm") },
    ],
  }),
  askAlg("gp-a3", "Both brackets are $(x + y)$. Take it out once, and put what is left in a second bracket.", S => { keys(S); bothBox(S, "p") }, {
    target: "(x+y)(5+b)", vars: ["b", "x", "y"], form: "factorised",
    mistakes: [{ p: P("5b(x+y)"), say: "$5$ and $b$ are added, $5(x + y) + b(x + y)$, so what is left is $5 + b$, in a bracket." }],
    form2: (_S, box) => lines("w", line("q", Q5), pairsRow("p", "5", ["x", "+y"], "b", ["x", "+y"]), row([op("ae", "="), box])),
    walk: [
      { say: "Write $(x + y)$ once.", show: S => bothBox(S, "p", 0) },
      { say: "What is left is $5$ from the first part and $b$ from the second.", show: lit("pao", "pbo") },
    ],
  }),
  // a minus in front of the second pair
  ask("gp-neg", "What times $-4$ makes $-12$?", S => { keys(S) }, {
    answer: 3, neg: true,
    form: (_S, box) => row([atom("na", "-4"), op("nx", "\\times"), box, op("ne", "="), atom("nb", "-12")]),
    slips: [{ v: "−3", say: "$-4 \\times (-3)$ is $12$. Two negatives make a positive." }, { v: "−8", say: "It's times, not plus." }, { v: "8", say: "It's times, not take away." }],
    walk: [{ say: "How many fours make $12$?", show: lit("nb") }, { say: "Then check its sign. $-4$ is negative already.", show: lit("na") }],
  }),
  askAlg("gp-ma", "Your turn. Take $-4$ out of $-4x - 12$.", S => { keys(S) }, {
    target: "−4(x+3)", vars: ["x"], form: "factorised", mistakes: factorMistakes("−4", ["x", "3"]),
    prefer: t => (/^4\(/.test(t) ? "That's right, but take out $-4$ with its minus. Then the bracket starts with $+x$." : undefined),
    form2: (_S, box) => row([atom("h", "-4x - 12"), op("he", "="), box]),
    walk: [
      { say: "What times $-4$ makes $-4x$?", show: lit("h") },
      { say: "And what times $-4$ makes $-12$? Two negatives make a positive.", show: lit("h") },
    ],
  }),
  ...inQuestion("Factorise.\n(a) $2cd + ce - 6d - 3e$", [
    qIntro("x1-intro", S => { keys(S); lineOf(...terms("q", X1))(S) }, { say: TOGETHER }),
    askAlg("x1-p1", "Take out what goes into the first pair, $2cd + ce$.", S => { keys(S); pairBox(S, "q", 1) }, {
      target: "c(2d+e)", vars: ["c", "d", "e"], form: "factorised", mistakes: factorMistakes("c", ["2d", "e"]),
      form2: (_S, box) => lines("w", line("q", X1), row([op("pe", "="), box])),
      walk: [
        { say: "Which letter is in both $2cd$ and $ce$?", show: lit("q0", "q1") },
        { say: "It goes in front. What is left of each term goes in the bracket.", show: lit("pe") },
      ],
    }),
    askAlg("x1-p2", "Now the second pair, $-6d - 3e$. Take out the minus with the number.", S => { keys(S); pairBox(S, "q", 2) }, {
      target: "−3(2d+e)", vars: ["c", "d", "e"], form: "factorised", mistakes: factorMistakes("−3", ["2d", "e"]),
      prefer: t => (/^3\(/.test(t) ? "That's right, but take out $-3$, so the bracket matches the first one." : undefined),
      form2: (_S, box) => lines("w", line("q", X1), row([op("pe", "="), ...brk("pa", "c", ["2d", "+e"], { col: YELLOW }), box])),
      walk: [
        { say: "The biggest number into $6$ and $3$ is $3$. Take it out with the minus, so $-3$.", show: lit("qs2", "q2", "qs3", "q3") },
        { say: "What times $-3$ makes $-6d$? And what makes $-3e$?", show: lit("pe") },
      ],
    }),
    askAlg("x1-out", "That line already earns a mark. Now take out the bracket that is in both.", S => { keys(S); bothBox(S, "p") }, {
      target: "(2d+e)(c−3)", vars: ["c", "d", "e"], form: "factorised",
      mistakes: [
        { p: P("(2d+e)(c+3)"), say: "The second part is $-3(2d + e)$, so what is left is $c - 3$." },
        { p: P("−3c(2d+e)"), say: "$c$ and $-3$ are added together, so they go in a bracket, $(c - 3)$." },
      ],
      form2: (_S, box) => lines("w", line("q", X1), X1P(), row([op("ae", "="), box])),
      walk: [
        { say: "$(2d + e)$ is in both parts. Write it once.", show: S => bothBox(S, "p", 0) },
        { say: "What is left is $c$ from the first part and $-3$ from the second.", show: lit("pao", "pm", "pbo") },
      ],
    }),
  ]),
  ...practise(
    { id: "x2", say: OWN, ask: LINES, card: "Factorise.\n(a) $3cx + 2bx - 6cy - 4by$", kind: factorised("3cx+2bx−6cy−4by", ["x(3c+2b)[−2y(3c+2b)]", "(3c+2b)(x−2y)"]) },
    { id: "x2-like", say: REAL, card: "Factorise.\n(a) $5ax - 3ay - 10cx + 6cy$", kind: factorised("5ax−3ay−10cx+6cy", ["a(5x−3y)[−2c(5x−3y)]", "(5x−3y)(a−2c)"]) },
  ),
]

// ── 2. Harder pairs ──────────────────────────────────────────────────────

const D3 = ["xy", "−2x", "+y", "−2"]
const D3P = (one: ENode) => row([op("pe", "="), ...brk("pa", "x", ["y", "−2"], { col: YELLOW }), op("pm", "+"), one, atom("pbl", "(", {}), atom("pb0", "y"), op("pbs", "-"), atom("pb1", "2"), atom("pbr", ")")])
const MIX = ["2ax", "3by", "3bx", "2ay"]
/** The four terms in an order of the student's: the first stays, and each keeps its own + */
const mixed = (order: number[]): ENode => row(order.flatMap((i, k) => [...(k ? [op(`qs${i}`, "+")] : []), atom(`q${i}`, texOf(MIX[i]))]))
const orderOf = (S: Scene) => (S.saved.mix === 2 ? [0, 2, 1, 3] : [0, 3, 1, 2])

const HARDER: Beat[] = [
  ask("fp-one", "Nothing goes into $y$ and $2$. So how many $(y - 2)$ is that?", S => { keys(S) }, {
    answer: 1,
    form: (_S, box) => lines("w", line("q", D3), D3P(box)),
    slips: [{ v: "0", say: "It's there once, so it isn't $0$." }, { v: "2", say: "That's the number inside. How many of the bracket are there?" }],
    walk: [{ say: "The last pair is $y - 2$.", show: S => pairBox(S, "q", 2, 0) }, { say: "That's the whole bracket, once.", show: lit("pbl", "pb0", "pbs", "pb1", "pbr") }],
  }),
  askAlg("fp-one2", "Both have $(y - 2)$ now. Take it out.", S => { keys(S) }, {
    target: "(y−2)(x+1)", vars: ["x", "y"], form: "factorised",
    mistakes: [{ p: P("x(y−2)"), say: "The $1$ is left as well, so the second bracket is $x + 1$." }],
    form2: (_S, box) => lines("w", line("q", D3), pairsRow("p", "x", ["y", "−2"], "1", ["y", "−2"]), row([op("ae", "="), box])),
    walk: [{ say: "Write $(y - 2)$ once.", show: S => bothBox(S, "p", 0) }, { say: "What's left is $x$ and $1$.", show: lit("pao", "pm", "pbo") }],
  }),
  ...practise(
    { id: "x3", say: "Here's one like that.", ask: LINES, card: "Factorise.\n(b) $ac - 3bc + a - 3b$", kind: factorised("ac−3bc+a−3b", ["c(a−3b)[+1(a−3b)]", "(a−3b)(c+1)"], { slips: [{ v: "c(a−3b)", say: "There's one more $(a - 3b)$, so what's left is $c + 1$." }] }) },
    { id: "x3-like", say: LIKE, card: "Factorise $pq - 5q + p - 5$.", kind: factorised("pq−5q+p−5", ["q(p−5)[+1(p−5)]", "(p−5)(q+1)"], { slips: [{ v: "q(p−5)", say: "There's one more $(p - 5)$, so what's left is $q + 1$." }] }) },
  ),
  // the terms in another order
  tapAtoms("fp-mix", "$2ax$ and $3by$ share nothing. Tap a term that shares something with $2ax$.", S => { keys(S); S.eqFn = () => mixed([0, 1, 2, 3]) }, {
    taps: ["q1", "q2", "q3"], right: ["q2", "q3"], notes: { q1: "$2ax$ and $3by$ have nothing in common." },
    then: (S, aid) => {
      S.saved.mix = Number(aid[1])
      S.eqFn = () => mixed(orderOf(S))
      eqSlow(S.eq, 1.2, 0, true)
      speak(S, `Yes, $${aid === "q2" ? "x" : "2a"}$ is in both. So put them side by side.`)
    }, wait: 4400,
  }),
  askAlg("fp-mix2", "Now factorise it in pairs.", S => { keys(S, 4) }, {
    target: "(x+y)(2a+3b)", vars: ["a", "b", "x", "y"], form: "factorised",
    form2: (S, box) => lines("w", mixed(orderOf(S)), row([op("pe", "="), box])),
    walk: [
      { say: "Take out what goes into the first two.", show: S => { S.eqLit = orderOf(S).slice(0, 2).map(i => `q${i}`) } },
      { say: "Then what goes into the last two.", show: S => { S.eqLit = orderOf(S).slice(2).map(i => `q${i}`) } },
    ],
  }),
  ...practise(
    { id: "x4", say: "You can change the order here too.", ask: LINES, card: "(b) Factorise $4x + 3y + xy + 12$.", kind: factorised("4x+3y+xy+12", ["4x+xy[+3y+12]", "x(4+y)[+3(y+4)]", "(x+3)(y+4)"]) },
    { id: "x4-like", say: REAL, card: "(b) Factorise $6k - xy + 2kx - 3y$.", kind: factorised("6k−xy+2kx−3y", ["6k+2kx[−xy−3y]", "2k(3+x)[−y(x+3)]", "(x+3)(2k−y)"]) },
  ),
  ...practise(
    { id: "x5", say: "This one has both, the order and a minus.", ask: "Start with two terms that share something.", card: "Factorise.\n$7hx + 6fy - 21fx - 2hy$", kind: factorised("7hx+6fy−21fx−2hy", ["7hx−21fx[−2hy+6fy]", "7x(h−3f)[−2y(h−3f)]", "(7x−2y)(h−3f)"]) },
    { id: "x5-like", say: REAL, card: "Factorise completely\n(a) $2ax - 3by + 6bx - ay$", kind: factorised("2ax−3by+6bx−ay", ["2ax+6bx[−ay−3by]", "2x(a+3b)[−y(a+3b)]", "(2x−y)(a+3b)"]) },
  ),
  // the same bracket the other way round
  pickBeat("fp-opp", "Is $y - x$ the same as $x - y$? Try $x = 5$ and $y = 2$.", S => { keys(S); lineOf(atom("oa", "x - y = 5 - 2"), atom("osp", "\\qquad"), atom("ob", "y - x = 2 - 5"))(S); look(S, ["eq"]) }, {
    options: ["No, one is minus the other", "Yes, they're the same"], answer: 0,
    notes: { 1: "$5 - 2$ is $3$, but $2 - 5$ is $-3$." }, rightNote: "Right. $3$ and $-3$.",
  }),
  askAlg("fp-opp2", "So what goes in this bracket?", S => { keys(S) }, {
    target: "x−y", vars: ["x", "y"], form: "simplified",
    mistakes: [{ p: P("y−x"), say: "The minus outside turns both signs, so $-(y - x)$ is $-y + x$." }, { p: P("x+y"), say: "$-(x + y)$ is $-x - y$. The $y$ has to come out positive." }],
    form2: (_S, box) => row([atom("ol", "y - x"), op("oe", "="), atom("om", "-("), box, atom("or", ")")]),
    walk: [{ say: "The minus outside changes both signs inside.", show: lit("om") }, { say: "So write $y - x$ with both signs changed.", show: lit("ol") }],
  }),
  ...practise(
    { id: "x6", say: "Now use that here.", ask: LINES, card: "Factorise.\n(b) $a(x - y) + b(y - x)$", kind: factorised("a(x−y)+b(y−x)", ["a(x−y)[−b(x−y)]", "(a−b)(x−y)"]) },
    { id: "x6-like", say: REAL, card: "(d) Factorise $q(p - 2) + 3(2 - p)$.", kind: factorised("q(p−2)+3(2−p)", ["q(p−2)[−3(p−2)]", "(p−2)(q−3)"]) },
  ),
]

// ── 3. A square take away a square ───────────────────────────────────────

const SQUARES: Beat[] = [
  pickBeat("ds-cut", "A $5$ by $5$ corner is cut off this square. What area is left?", besideCut(5, "cut"), {
    options: ["$x^2 - 25$", "$x^2 - 5$", "$(x - 5)^2$"], answer: 0,
    notes: { 1: "The corner is $5$ by $5$, so its area is $25$.", 2: "That's a square $x - 5$ each way. There's more than that left." },
  }),
  roundBeat("ds-carry", "Drag the yellow piece round to make a rectangle.", { n: 5, end: "Nothing was lost, so its area is still $x^2 - 25$." }),
  askAlg("ds-sides", "How long is it, and how high? Write length times height.", besideCut(5, "there"), {
    target: "(x+5)(x−5)", vars: ["x"], form: "factorised",
    mistakes: [{ p: P("x+5+x−5"), say: "That adds the sides. Multiply the length by the height." }, { p: P("5x(x−5)"), say: "The length is $x$ and $5$ added together, so it's $x + 5$ in a bracket." }],
    form2: (_S, box) => row([atom("cq", "x^2 - 25"), op("ce", "="), box]),
    walk: [{ say: "Along the top it's $x$, then $5$ more.", show: lit("cq") }, { say: "The height is written on the left.", show: lit("ce") }],
    then: S => speak(S, "So a square take away a square makes two brackets."), wait: 4400,
  }),
  askAlg("ds-a1", "Your turn. Factorise $x^2 - 49$.", S => { keys(S) }, {
    target: "(x+7)(x−7)", vars: ["x"], form: "factorised",
    mistakes: [{ p: P("(x+49)(x−49)"), say: "$49$ is $7 \\times 7$. Use $7$ in the brackets." }],
    form2: (_S, box) => row([atom("q", "x^2 - 49"), op("e", "="), box]),
    walk: [
      { say: "What number times itself makes $49$?", show: lit("q") },
      { say: "One bracket gets $+$, and the other gets $-$.", show: lit("e") },
    ],
  }),
  askAlg("ds-sq", "With a number in front, square root the number too. What do you square to get $4b^2$?", S => { keys(S) }, {
    target: "2b", vars: ["b"], form: "any",
    mistakes: [
      { p: P("4b"), say: "$(4b)^2$ is $16b^2$. Take the square root of the $4$ as well." },
      { p: P("2b²"), say: "$(2b^2)^2$ is $4b^4$. One $b$ is enough." },
      { p: P("b"), say: "$b^2$ is only part of it. The $4$ needs its square root too." },
      { p: P("2"), say: "$2^2$ is $4$. Now the letter too." },
      { p: P("−2b"), say: "That squares to $4b^2$ as well, but use the positive one." },
    ],
    notes: () => "Something times itself makes $4b^2$. Find the number, then the letter.",
    form2: (_S, box) => row([atom("l", "("), box, atom("r", ")^{2}"), op("e", "="), atom("t", "4b^2")]),
    walk: [
      { say: "What times itself makes $4$?", show: lit("t") },
      { say: "What times itself makes $b^2$?", show: lit("t") },
    ],
  }),
  ...inQuestion("(b) Factorise $4b^2 - 25$.", [
    qIntro("x5-intro", S => { keys(S); lineOf(atom("q", "4b^2 - 25"))(S) }, { say: TOGETHER }),
    askAlg("x5-ask", "$4b^2$ is $(2b)^2$. What about $25$? Write it factorised.", S => { keys(S) }, {
      target: "(2b+5)(2b−5)", vars: ["b"], form: "factorised",
      mistakes: [{ p: P("(2b+25)(2b−25)"), say: "$25$ is $5 \\times 5$. Use $5$ in the brackets." }],
      form2: (_S, box) => row([atom("q", "4b^2 - 25"), op("e", "="), box]),
      walk: [
        { say: "$2b$ times itself is $4b^2$, and $5$ times itself is $25$.", show: lit("q") },
        { say: "One bracket gets $+$, the other $-$.", show: lit("e") },
      ],
    }),
  ]),
  ...practise(
    { id: "x6s", say: OWN, ask: "What do you square to get each term?", card: "Factorise.\n(a) $9p^2 - q^2$", kind: factorised("9p²−q²", ["(3p+q)(3p−q)"], { slips: [{ v: "(9p+q)(9p−q)", say: "$(9p)^2$ is $81p^2$. Square root the $9$ as well." }] }) },
    { id: "x6s-like", say: REAL, card: "Factorise.\n(a) $4b^2 - c^2$", kind: factorised("4b²−c²", ["(2b+c)(2b−c)"], { slips: [{ v: "(4b+c)(4b−c)", say: "$(4b)^2$ is $16b^2$. Square root the $4$ as well." }] }) },
  ),
  askAlg("ds-more", "Look for a common factor first. Take it out of $2x^2 - 18$.", S => { keys(S) }, {
    target: "2(x²−9)", vars: ["x"], form: "any", mistakes: factorMistakes("2", ["x²", "−9"]),
    prefer: t => (/^2\(/.test(t) ? undefined : "Put the $2$ outside a bracket."),
    form2: (_S, box) => row([atom("q", "2x^2 - 18"), op("e", "="), box]),
    walk: [{ say: "Which number goes into $2x^2$ and $18$?", show: lit("q") }, { say: "It goes outside. What's left goes in the bracket.", show: lit("e") }],
  }),
  askAlg("ds-more2", "$x^2 - 9$ factorises too. Keep the $2$ in front.", S => { keys(S) }, {
    target: "2(x+3)(x−3)", vars: ["x"], form: "factorised",
    mistakes: [{ p: P("(x+3)(x−3)"), say: "Keep the $2$ you took out. It stays in front." }, { p: P("2(x+9)(x−9)"), say: "$9$ is $3 \\times 3$. Use $3$ in the brackets." }],
    form2: (_S, box) => lines("w", row([atom("q", "2x^2 - 18")]), row([op("e", "="), ...brk("c", "2", ["x²", "−9"], { col: YELLOW })]), row([op("e2", "="), box])),
    walk: [{ say: "The bracket is a square take away a square.", show: S => { S.boxes = [{ ids: brIds("c", 2), col: BLUE, t0: S.time }] } }, { say: "Write the $2$ first, then its two brackets.", show: lit("co") }],
  }),
  ...practise(
    { id: "x7", say: OWN, ask: "Look for a common factor first.", card: "Factorise.\n(b) $3a^2 - 12b^2$", kind: factorised("3a²−12b²", ["3(a²−4b²)", "3(a+2b)(a−2b)"], { slips: [{ v: "(a+2b)(a−2b)", say: "Keep the $3$ you took out. It stays in front." }] }) },
    { id: "x7-like", say: REAL, card: "(a) Factorise completely $5 - 20t^2$.", kind: factorised("5−20t²", ["5(1−4t²)", "5(1+2t)(1−2t)"], { slips: [{ v: "(1+2t)(1−2t)", say: "Keep the $5$ you took out. It stays in front." }] }) },
  ),
]

// ── 4. Quadratics ────────────────────────────────────────────────────────

const Q7 = () => row([atom("q0", "x^2"), op("qs1", "+"), atom("q1", "7x", { col: BLUE }), op("qs2", "+"), atom("q2", "12", { col: ORANGE })])
const P12: [number, number][] = [[1, 12], [2, 6], [3, 4]]
const N12: [number, number][] = [[-3, 4], [3, -4], [-2, 6], [2, -6]]
const N6: [number, number][] = [[1, -6], [-1, 6], [2, -3], [-2, 3]]

const QUAD: Beat[] = [
  cornerBeat("fq-corner", "Drag strips under the square until the $6$ small tiles fit.", { b: 5, n: 6, end: "$3$ and $2$ add to $5$ and multiply to $6$, so it all fits." }),
  askAlg("fq-sides", "How long is each side? Write it as two brackets.", besideStrips(5, 6, 2), {
    target: "(x+3)(x+2)", vars: ["x"], form: "factorised",
    form2: (_S, box) => row([atom("tq", "x^2 + 5x + 6"), op("te", "="), box]),
    walk: [{ say: "Along the top it's $x$, then $3$ more.", show: lit("tq") }, { say: "Down the side it's $x$, then $2$ more.", show: lit("te") }],
  }),
  pickPair("fq-pick", "Now $x^2 + 7x + 12$. Which pair multiplies to $12$ and adds to $7$?", S => { alone(S); room(S, false, 2.4); S.eqFn = Q7; look(S, ["eq"]) }, P12, 7),
  askAlg("fq-write", "So the two numbers are $3$ and $4$. Write $x^2 + 7x + 12$ factorised.", S => { keys(S); pairStrip(S, P12, 2) }, {
    target: "(x+3)(x+4)", vars: ["x"], form: "factorised",
    form2: (_S, box) => row([atom("q", "x^2 + 7x + 12"), op("e", "="), box]),
    walk: [
      { say: "Each bracket starts with $x$.", show: lit("q") },
      { say: "One bracket gets $+3$, the other $+4$.", show: lit("e") },
    ],
  }),
  pickPair("fq-npick", "Now $x^2 - x - 12$. Which pair multiplies to $-12$ and adds to $-1$?", S => { alone(S); room(S, false, 2.4); lineOf(atom("q", "x^2 - x - 12"))(S) }, N12, -1),
  askAlg("fq-nwrite", "Write $x^2 - x - 12$ factorised.", S => { keys(S); pairStrip(S, N12, 1) }, {
    target: "(x+3)(x−4)", vars: ["x"], form: "factorised",
    form2: (_S, box) => row([atom("q", "x^2 - x - 12"), op("e", "="), box]),
    walk: [
      { say: "The numbers are $3$ and $-4$.", show: lit("q") },
      { say: "So one bracket gets $+3$, and the other $-4$.", show: lit("e") },
    ],
  }),
  ...inQuestion("(b) Factorise.\n$x^2 + 5x - 6$", [
    qIntro("x8-intro", S => { keys(S); lineOf(atom("q", "x^2 + 5x - 6"))(S) }, { say: TOGETHER }),
    pickPair("x8-pick", "Which two numbers multiply to $-6$ and add to $5$?", S => { alone(S); room(S, false, 2.4); lineOf(atom("q", "x^2 + 5x - 6"))(S) }, N6, 5),
    askAlg("x8-ask", "Now write it factorised.", S => { keys(S); pairStrip(S, N6, 1) }, {
      target: "(x−1)(x+6)", vars: ["x"], form: "factorised",
      form2: (_S, box) => row([atom("q", "x^2 + 5x - 6"), op("e", "="), box]),
      walk: [
        { say: "The numbers are $-1$ and $6$.", show: lit("q") },
        { say: "Each bracket is $x$ with one of them.", show: lit("e") },
      ],
    }),
  ]),
  ...practise(
    { id: "x9", say: OWN, ask: "Find the two numbers in your head.", card: "Factorise.\n(c) $x^2 - 2x - 3$", kind: factorised("x²−2x−3", ["(x−3)(x+1)"]) },
    { id: "x9-like", say: LIKE, card: "Factorise $x^2 - 3x - 10$.", kind: factorised("x²−3x−10", ["(x−5)(x+2)"]) },
  ),
]

// ── 5. A number in front of x² ───────────────────────────────────────────

const D5 = () => row([atom("q0", "2x^2", { col: YELLOW }), op("qs1", "+"), atom("q1", "7x", { col: BLUE }), op("qs2", "+"), atom("q2", "3", { col: YELLOW })])
const D5S = () => row([op("se", "="), atom("s0", "2x^2"), op("ss1", "+"), atom("s1", "6x", { col: BLUE }), op("ss2", "+"), atom("s2", "x", { col: BLUE }), op("ss3", "+"), atom("s3", "3")])
const X10 = ["4x²", "+5x", "−6"]
const X10L: [number, number][] = [[-2, 12], [-3, 8], [3, -8], [-4, 6]]

/** The box of (2x + 1)(x + 3). */
const BOX = (litAt: string[]) => besideBox(["x", "+3"], ["2x", "+1"], [["2x^2", "6x"], ["x", "3"]], litAt)

const FRONT: Beat[] = [
  askAlg("fx-c1", "This is the box for $(2x + 1)(x + 3)$. Multiply the two lit parts.", BOX(["0-0", "1-1"]), {
    target: "6x²", vars: ["x"], form: "simplified",
    mistakes: [{ p: P("2x²+3"), say: "That adds them. Multiply the numbers, $2 \\times 3$." }, { p: P("6x"), say: "The $x^2$ has to be there too." }],
    form2: (_S, box) => row([atom("b1", "2x^2"), op("bx", "\\times"), atom("b2", "3"), op("be", "="), box]),
    walk: [{ say: "Multiply the numbers.", show: lit("b1", "b2") }, { say: "Then keep the $x^2$.", show: lit("b1") }],
  }),
  askAlg("fx-c2", "Now multiply the other two.", BOX(["0-1", "1-0"]), {
    target: "6x²", vars: ["x"], form: "simplified",
    mistakes: [{ p: P("7x"), say: "That adds them. Here they multiply, so $x \\times x$ is $x^2$." }, { p: P("6x"), say: "$x \\times x$ is $x^2$." }],
    form2: (_S, box) => row([atom("d1", "6x"), op("dx", "\\times"), atom("d2", "x"), op("de", "="), box]),
    walk: [{ say: "The number is $6$.", show: lit("d1") }, { say: "And what is $x \\times x$?", show: lit("d2") }],
    then: S => speak(S, "The same again. So the middle terms add to $7x$ and multiply to $6x^2$."), wait: 5600,
  }),
  pickPair("fx-pick", "So for $2x^2 + 7x + 3$, which two multiply to $2 \\times 3$ and add to $7$?", S => { alone(S); room(S, false, 2.4); S.eqFn = D5; look(S, ["eq"]) }, [[1, 6], [2, 3]], 7),
  askAlg("fx-split", "Use $6$ and $1$ to split the $7x$. Write all four terms.", S => { keys(S) }, {
    target: "2x²+6x+x+3", vars: ["x"], form: "any",
    prefer: t => (t.split(/(?=[+−])/).length < 4 ? "That's right. Now write $7x$ as two terms." : undefined),
    form2: (_S, box) => lines("w", D5(), row([op("se", "="), box])),
    walk: [{ say: "$7x$ is $6x$ and $1x$.", show: lit("q1") }, { say: "Keep $2x^2$ at the front and $3$ at the end.", show: lit("q0", "q2") }],
  }),
  askAlg("fx-pairs", "Four terms, so factorise in pairs.", S => { keys(S) }, {
    target: "(x+3)(2x+1)", vars: ["x"], form: "factorised",
    form2: (_S, box) => lines("w", D5(), D5S(), row([op("pe", "="), box])),
    walk: [{ say: "$2x$ goes into the first two.", show: lit("s0", "ss1", "s1") }, { say: "The last two share nothing, so that's $1(x + 3)$.", show: lit("s2", "ss3", "s3") }],
  }),
  ...inQuestion("(a) Factorise $4x^2 + 5x - 6$.", [
    qIntro("x10-intro", S => { keys(S); lineOf(...terms("q", X10))(S) }, { say: TOGETHER }),
    ask("x10-ac", "First, multiply the number in front of $x^2$ by the last number.", S => { keys(S) }, {
      answer: -24, neg: true, calc: true,
      form: (_S, box) => lines("w", line("q", X10), row([atom("a", "4", { col: YELLOW }), op("x", "\\times"), atom("b", "(-6)", { col: YELLOW }), op("e", "="), box])),
      slips: [{ v: "24", say: "The last number is $-6$. A positive times a negative is negative." }, { v: "−2", say: "Multiply, don't add." }, { v: "10", say: "Multiply, don't take away." }],
      walk: [
        { say: "The number in front of $x^2$ is $4$.", show: lit("q0") },
        { say: "The last number is $-6$.", show: lit("qs2", "q2") },
      ],
    }),
    pickPair("x10-pick", "Which two numbers multiply to $-24$ and add to $5$?", S => { alone(S); room(S, false, 2.4); lineOf(...terms("q", X10))(S) }, X10L, 5),
    askAlg("x10-ask", "Split $5x$ into $8x - 3x$, then factorise in pairs. Each line you write stays.", S => { keys(S); pairStrip(S, X10L, 1) }, {
      target: "(4x−3)(x+2)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", line("q", X10), row([op("pe", "="), box])),
      walk: [
        { say: "Write $4x^2 + 8x - 3x - 6$.", tex: "4x^2 + 8x - 3x - 6", show: lit("q1") },
        { say: "Take $4x$ out of the first pair and $-3$ out of the second.", show: lit("pe") },
      ],
    }),
    watch("x10-mark", "On the exam, the line $4x(x + 2) - 3(x + 2)$ already earns a method mark.", S => {
      alone(S)
      S.eqFn = () => lines("w", line("q", X10), row([op("se", "="), atom("s", "4x^2 + 8x - 3x - 6")]), pairsRow("p", "4x", ["x", "+2"], "−3", ["x", "+2"]), outRow("o", ["x", "+2"], "4x", "−3"))
      look(S, ["eq"]); S.boxes = [{ ids: ["pe", "pao", ...brIds("pa", 2), "pm", "pbo", ...brIds("pb", 2)], col: YELLOW, t0: S.time + 0.6 }]
    }, 5.6),
  ]),
  ...practise(
    { id: "x11", say: OWN, ask: "Multiply, find the two numbers, split, then pairs.", card: "Factorise.\n(b) $6x^2 + 7x - 10$", kind: factorised("6x²+7x−10", ["6x²[+12x−5x]−10", "6x(x+2)[−5(x+2)]", "(6x−5)(x+2)"]) },
    { id: "x11-like", say: REAL, card: "(c) Factorise $3x^2 - 2x - 8$.", kind: factorised("3x²−2x−8", ["3x²[−6x+4x]−8", "3x(x−2)[+4(x−2)]", "(3x+4)(x−2)"]) },
  ),
  askAlg("fx-cube", "Every term in $2x^3 + 7x^2 + 3x$ has an $x$. Take it out.", S => { keys(S) }, {
    target: "x(2x²+7x+3)", vars: ["x"], form: "any",
    prefer: t => (/^x\(/.test(t) ? undefined : "Put the $x$ outside a bracket."),
    mistakes: [{ p: P("x(2x³+7x²+3x)"), say: "Take one $x$ off every term inside." }],
    form2: (_S, box) => row([atom("q", "2x^3 + 7x^2 + 3x"), op("e", "="), box]),
    walk: [{ say: "Write $x$, then a bracket.", show: lit("e") }, { say: "Inside, each power goes down by $1$.", show: lit("q") }],
  }),
  askAlg("fx-cube2", "You've factorised that bracket already. Now finish it.", S => { keys(S) }, {
    target: "x(x+3)(2x+1)", vars: ["x"], form: "factorised",
    mistakes: [{ p: P("(x+3)(2x+1)"), say: "Keep the $x$ you took out. It stays in front." }],
    form2: (_S, box) => lines("w", row([atom("q", "2x^3 + 7x^2 + 3x")]), row([op("e", "="), ...brk("c", "x", ["2x²", "+7x", "+3"], { col: YELLOW })]), row([op("e2", "="), box])),
    walk: [{ say: "$2x^2 + 7x + 3$ was $(x + 3)(2x + 1)$.", show: S => { S.boxes = [{ ids: brIds("c", 3), col: BLUE, t0: S.time }] } }, { say: "Keep the $x$ in front.", show: lit("co") }],
  }),
  ...practise(
    { id: "x12", say: OWN, ask: "Take out the common factor first.", card: "Factorise.\n$6x^3 + 5x^2 - 4x$", kind: factorised("6x^{3}+5x²−4x", ["x([6x²+5x−4])", "x(6x²[+8x−3x]−4)", "x(2x(3x+4)[−1(3x+4)])", "x(2x−1)(3x+4)"], { ops: ["xⁿ"], slips: [{ v: "(2x−1)(3x+4)", say: "Keep the $x$ you took out. It stays in front." }] }) },
    { id: "x12-like", say: LIKE, card: "Factorise $4x^3 + 2x^2 - 6x$.", kind: factorised("4x^{3}+2x²−6x", ["2x([2x²+x−3])", "2x(2x+3)(x−1)"], { ops: ["xⁿ"] }) },
  ),
]

// ── 6. Check yourself ────────────────────────────────────────────────────

const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "factorising in pairs", say: "", card: "Factorise.\n(a) $7y + 2xy - 6x - 21$", kind: factorised("7y+2xy−6x−21", ["y(7+2x)[−3(2x+7)]", "(7+2x)(y−3)"]),
    like: { id: "c1-like", say: "Another past paper question in pairs.", card: "(c) Factorise $4xy + 3t + 6y + 2tx$.", kind: factorised("4xy+3t+6y+2tx", ["4xy+6y[+2tx+3t]", "2y(2x+3)[+t(2x+3)]", "(2x+3)(2y+t)"]) },
  },
  {
    id: "c2", what: "a square take away a square", say: "", card: "(a) Factorise $1 - 36p^2$.", kind: factorised("1−36p²", ["(1+6p)(1−6p)"]),
    like: { id: "c2-like", say: "Another past paper question with two squares.", card: "(a) Factorise $25t^2 - 4$.", kind: factorised("25t²−4", ["(5t+2)(5t−2)"]) },
  },
  {
    id: "c3", what: "taking out a common factor first", say: "", card: "Factorise completely\n(b) $27x^2 - 3y^2$", kind: factorised("27x²−3y²", ["3(9x²−y²)", "3(3x+y)(3x−y)"]),
    like: { id: "c3-like", say: "One more, with a common factor first.", card: "Factorise completely $8m^2 - 2n^2$.", kind: factorised("8m²−2n²", ["2(4m²−n²)", "2(2m+n)(2m−n)"]) },
  },
  {
    id: "c4", what: "a quadratic with a number in front", say: "", card: "(d) (i) Factorise $4t^2 + 35t - 9$.", kind: factorised("4t²+35t−9", ["4t²[+36t−t]−9", "4t(t+9)[−1(t+9)]", "(4t−1)(t+9)"]),
    like: { id: "c4-like", say: "Another past paper question with a number in front.", card: "Factorise.\n(b) $15x^2 - 7x - 4$", kind: factorised("15x²−7x−4", ["15x²[−12x+5x]−4", "3x(5x−4)[+1(5x−4)]", "(3x+1)(5x−4)"]) },
  },
  {
    id: "c5", what: "pairs in another order", say: "", card: "(b) Factorise $10xy - 12 + 15x - 8y$.", kind: factorised("10xy−12+15x−8y", ["10xy+15x[−8y−12]", "5x(2y+3)[−4(2y+3)]", "(5x−4)(2y+3)"]),
    like: { id: "c5-like", say: "Another past paper question in another order.", card: "Factorise completely $3xy - 20 + 5x - 12y$.", kind: factorised("3xy−20+5x−12y", ["3xy+5x[−12y−20]", "x(3y+5)[−4(3y+5)]", "(x−4)(3y+5)"]) },
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to factorise further.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Take out a common factor first, if there is one.",
          "With four terms, factorise in pairs. Change the order if a pair shares nothing. Then the bracket in both comes out.",
          "A square take away a square makes two brackets, like $x^2 - 25 = (x + 5)(x - 5)$.",
          "For $x^2 + 5x + 6$, find two numbers that multiply to $6$ and add to $5$.",
          "With a number in front of $x^2$, multiply it by the last number, split the middle term, then factorise in pairs.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PAIRS, ...HARDER, ...SQUARES, ...QUAD, ...FRONT, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["fp-fit", "Factorising in pairs"],
  ["fp-one", "Harder pairs"],
  ["ds-cut", "A square take away a square"],
  ["fq-corner", "Quadratics"],
  ["fx-c1", "A number in front"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
