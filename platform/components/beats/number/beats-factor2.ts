/**
 * Factorising further (2.2), on the number board.
 *
 * Four terms: put them in pairs, take out what goes into each pair, then
 * the bracket that is in both (a minus taken out with its number turns both
 * signs; a pair with nothing to take out is 1 times its bracket; a bracket
 * in another order is the same bracket). A square take away a square: the
 * arrows on (x + 5)(x − 5) show the middle parts cancel, so x² − 25 comes
 * back as two brackets; a common factor first. Quadratics: the arrows on
 * (x + 2)(x + 3) show 5 = 2 + 3 and 6 = 2 × 3, so factorising is finding
 * two numbers that multiply to the last number and add to the middle one
 * (tap the pair). With a number in front of x², multiply it by the last
 * number, split the middle term with the pair, then factorise in pairs.
 *
 * Every typed answer is diagnosed (poly.ts): a known slip gets its own note,
 * brackets that multiply out wrong are multiplied out for the student, and
 * a right line that is not finished (pairs done, a common factor left, a
 * bracket that factorises again) stays on the board for the next line.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w23_12 Q20(a) (c − 3)(2d + e); s21_11 Q21(a) (3c + 2b)(x − 2y); w22_12
 * Q22(b) (a − 3b)(c + 1); s23_11 Q22(a) (7 + 2x)(y − 3); w23_11 Q21(b)
 * (2b + 5)(2b − 5); w22_12 Q22(a) (3p + q)(3p − q); s23_11 Q22(b)
 * 3(a + 2b)(a − 2b); w21_11 Q17(b) (x + 6)(x − 1); w20_12 Q3(c)
 * (x − 3)(x + 1); s22_12 Q21(a) (4x − 3)(x + 2); s21_11 Q21(b)
 * (6x − 5)(x + 2); w25_11 Q25 x(2x − 1)(3x + 4).
 *
 * Colours: the first pair's factor yellow, the second's pink, a bracket in
 * both blue; in a quadratic the middle number blue and the last orange;
 * green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, ORANGE, GREEN, resetBeat, later, strip, c } from "./scene"
import { type Beat, look, lit, watch, room, ask, askAlg, stack, inQuestion, qIntro, withSay, writeOn, growDown, tapStrip } from "./kit"
import { texOf, terms, brk, twoBr, arrows4, lineOf } from "./algrow"
import { P, factorMistakes } from "./poly"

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

/** Two brackets multiplied out with arrows, each part written as its arrow is drawn. */
function arrowsOut(S: Scene, p: string, A: string[], B: string[], parts: string[], o: { cols?: (string | undefined)[]; strikeAt?: number[] } = {}) {
  const t0 = S.time
  const nodes: ENode[] = [op(`${p}e`, "="), ...parts.flatMap((t, i) => {
    const neg = t.startsWith("−")
    const strike = o.strikeAt?.includes(i) ? t0 + 5.6 : undefined
    return [...(i > 0 || neg ? [op(`${p}s${i}`, neg ? "-" : "+", { strike })] : []), atom(`${p}m${i}`, texOf(t.replace(/^[+−]/, "")), { strike })]
  })]
  const pieces = nodes.map(n => ({ node: n, tex: n.k === "a" ? n.tex : "", sign: n.k === "a" && !!n.op }))
  S.vals.wk = 0
  S.eqFn = S2 => stack(`${p}w`, row(twoBr(p, A, B, { cols: o.cols })), writeOn(pieces, S2.vals.wk ?? 0))
  look(S, ["eq"])
  arrows4(p, 0.6, 1)(S)
  ;[2, 4, 6, 8].forEach((k, i) => later(S, 1.2 + i, S2 => { S2.vals.wk = k }))
}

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

const D1 = ["3x", "+3y", "+ax", "+ay"]
const D1P = () => pairsRow("p", "3", ["x", "+y"], "a", ["x", "+y"])
const Q5 = ["5x", "+5y", "+bx", "+by"]
const D2 = ["ax", "+2a", "−3x", "−6"]
const D2P = () => pairsRow("p", "a", ["x", "+2"], "−3", ["x", "+2"])
const X1 = ["2cd", "+ce", "−6d", "−3e"]
const X1P = () => pairsRow("p", "c", ["2d", "+e"], "−3", ["2d", "+e"])
const X2 = ["3cx", "+2bx", "−6cy", "−4by"]
const D3 = ["xy", "−2x", "+y", "−2"]
const X3 = ["ac", "−3bc", "+a", "−3b"]
const D4 = ["5a", "+ab", "−2b", "−10"]
const X4 = ["7y", "+2xy", "−6x", "−21"]

const PAIRS: Beat[] = [
  watch("gp-four", "$3x + 3y + ax + ay$ has four terms, and nothing goes into all four of them.", S => { alone(S); lineOf(...terms("q", D1))(S) }, 5.2),
  watch("gp-pairs", "So put them in pairs. $3$ goes into the first two terms, and $a$ goes into the last two.", S => { alone(S); lineOf(...terms("q", D1))(S); pairBox(S, "q", 3, 0.8) }, 6),
  watch("gp-each", "Take the $3$ out of the first pair, and the $a$ out of the second.", S => {
    alone(S); growDown(S, "w", line("q", D1), D1P(), "= 3(x + y) + a(x + y)", 1.3); look(S, ["eq"]); pairBox(S, "q", 3, 0)
  }, 5.6),
  watch("gp-same", "Now both parts have the same bracket, $(x + y)$.", S => { alone(S); S.eqFn = () => lines("w", line("q", D1), D1P()); look(S, ["eq"]); bothBox(S, "p", 0.6) }, 4.8),
  watch("gp-out", "Take that bracket out once. What is left, $3$ and $a$, goes in a second bracket.", S => {
    alone(S); growDown(S, "v", lines("w", line("q", D1), D1P()), outRow("o", ["x", "+y"], "3", "a"), "= (x + y)(3 + a)", 1.6); look(S, ["eq"]); bothBox(S, "p", 0)
  }, 6),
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
  watch("gp-m1", "In $ax + 2a - 3x - 6$, the second pair starts with a minus. Take the minus out with the number, so take out $-3$.", S => { alone(S); lineOf(...terms("q", D2))(S); pairBox(S, "q", 2, 0.8) }, 6.4),
  watch("gp-m2", "$-3 \\times x$ is $-3x$, and $-3 \\times 2$ is $-6$. So $-3x - 6 = -3(x + 2)$.", S => {
    alone(S); lineOf(...brk("m", "−3", ["x", "+2"], { col: PINK }), op("me", "="), atom("mres", "-3x - 6"))(S)
    S.claws = [0, 1].map(i => ({ from: "mo", to: `mt${i}`, col: PINK, t0: S.time + 0.6 + i * 1.2 }))
  }, 6.4),
  watch("gp-m3", "Now both brackets are $(x + 2)$. So $ax + 2a - 3x - 6 = (x + 2)(a - 3)$.", S => {
    alone(S); growDown(S, "v", lines("w", line("q", D2), D2P()), outRow("o", ["x", "+2"], "a", "−3"), "= (x + 2)(a - 3)", 1.8); look(S, ["eq"]); bothBox(S, "p", 0.4)
  }, 6.4),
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
    qIntro("x1-intro", S => { keys(S); lineOf(...terms("q", X1))(S) }),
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
  ...inQuestion("Factorise.\n(a) $3cx + 2bx - 6cy - 4by$", [
    qIntro("x2-intro", S => { keys(S); lineOf(...terms("q", X2))(S) }),
    askAlg("x2-ask", "Now all of it yourself. Each line you write stays on the board.", S => { keys(S) }, {
      target: "(3c+2b)(x−2y)", vars: ["b", "c", "x", "y"], form: "factorised",
      mistakes: [
        { p: P("3cx+2bx−6cy+4by"), say: "Take out $-2y$ and both signs inside turn round. $-4by$ divided by $-2y$ is $+2b$." },
        { p: P("(3c+2b)(x+2y)"), say: "The second pair starts with a minus, so $-2y$ comes out. What is left is $x$ and $-2y$." },
      ],
      form2: (_S, box) => lines("w", line("q", X2), row([op("pe", "="), box])),
      walk: [
        { say: "In the first pair, $x$ is in both terms.", show: S => pairBox(S, "q", 1, 0) },
        { say: "In the second pair, take out $-2y$. Then take out the bracket in both.", show: S => pairBox(S, "q", 2, 0) },
      ],
    }),
  ]),
  // a pair with nothing to take out
  watch("gp-one", "Sometimes a pair has nothing to take out. In $xy - 2x + y - 2$, the second pair is just $y - 2$.", S => { alone(S); lineOf(...terms("q", D3))(S); pairBox(S, "q", 3, 0.8) }, 6),
  watch("gp-one2", "Write it as $1(y - 2)$. Then both brackets are $(y - 2)$, and it's $(y - 2)(x + 1)$.", S => {
    alone(S); growDown(S, "v", lines("w", line("q", D3), pairsRow("p", "x", ["y", "−2"], "1", ["y", "−2"])), outRow("o", ["y", "−2"], "x", "1"), "= (y - 2)(x + 1)", 2.4); look(S, ["eq"]); bothBox(S, "p", 0.6)
  }, 6.6),
  ...inQuestion("Factorise.\n(b) $ac - 3bc + a - 3b$", [
    qIntro("x3-intro", S => { keys(S); lineOf(...terms("q", X3))(S) }),
    askAlg("x3-ask", "Look carefully at the second pair.", S => { keys(S) }, {
      target: "(a−3b)(c+1)", vars: ["a", "b", "c"], form: "factorised",
      mistakes: [{ p: P("c(a−3b)"), say: "The second pair is $1(a - 3b)$. So what is left is $c$ and $1$, which makes $(c + 1)$." }],
      form2: (_S, box) => lines("w", line("q", X3), row([op("pe", "="), box])),
      walk: [
        { say: "Take $c$ out of the first pair.", show: S => pairBox(S, "q", 1, 0) },
        { say: "The second pair is $1(a - 3b)$.", show: S => pairBox(S, "q", 2, 0) },
      ],
    }),
  ]),
  // the same bracket in another order
  watch("gp-order", "The brackets can come out in a different order. $5a + ab - 2b - 10$ gives $a(5 + b) - 2(b + 5)$.", S => {
    alone(S); growDown(S, "w", line("q", D4), pairsRow("p", "a", ["5", "+b"], "−2", ["b", "+5"]), "= a(5 + b) - 2(b + 5)", 1.6); look(S, ["eq"]); pairBox(S, "q", 3, 0)
  }, 6.4),
  watch("gp-order2", "$5 + b$ and $b + 5$ are the same, because you can add in any order. So it's $(5 + b)(a - 2)$.", S => {
    alone(S); growDown(S, "v", lines("w", line("q", D4), pairsRow("p", "a", ["5", "+b"], "−2", ["b", "+5"])), outRow("o", ["5", "+b"], "a", "−2"), "= (5 + b)(a - 2)", 2.2); look(S, ["eq"]); bothBox(S, "p", 0.5)
  }, 6.4),
  ...inQuestion("Factorise.\n(a) $7y + 2xy - 6x - 21$", [
    qIntro("x4-intro", S => { keys(S); lineOf(...terms("q", X4))(S) }),
    askAlg("x4-ask", "Your turn. Each line you write stays on the board.", S => { keys(S) }, {
      target: "(7+2x)(y−3)", vars: ["x", "y"], form: "factorised",
      mistakes: [{ p: P("(7+2x)(y+3)"), say: "The second pair is $-6x - 21$, so $-3$ comes out. What is left is $y$ and $-3$." }],
      form2: (_S, box) => lines("w", line("q", X4), row([op("pe", "="), box])),
      walk: [
        { say: "$y$ is in both terms of the first pair.", show: S => pairBox(S, "q", 1, 0) },
        { say: "Take $-3$ out of the second pair. Then look at the two brackets.", show: S => pairBox(S, "q", 2, 0) },
      ],
    }),
  ]),
]

// ── 2. A square take away a square ───────────────────────────────────────

const SQUARES: Beat[] = [
  watch("ds-arrows", "Multiply out $(x + 5)(x - 5)$ with arrows.", S => { alone(S); arrowsOut(S, "a", ["x", "+5"], ["x", "−5"], ["x²", "−5x", "+5x", "−25"]) }, 6.2),
  watch("ds-cancel", "The middle parts cancel, because $-5x + 5x = 0$. That leaves $x^2 - 25$.", S => {
    alone(S)
    const t0 = S.time + 0.8
    const mid = (id: string, tex: string, o: boolean) => (o ? op(id, tex, { strike: t0 }) : atom(id, tex, { strike: t0 }))
    const second = row([op("ae", "="), atom("am0", "x^2"), mid("as1", "-", true), mid("am1", "5x", false), mid("as2", "+", true), mid("am2", "5x", false), op("as3", "-"), atom("am3", "25")])
    growDown(S, "v", lines("w", row(twoBr("a", ["x", "+5"], ["x", "−5"])), second), row([op("be", "="), atom("b", "x^2 - 25")]), "= x^2 - 25", 2.2); look(S, ["eq"])
  }, 5.8),
  watch("ds-back", "So $x^2 - 25 = (x + 5)(x - 5)$. It's a square take away a square, $x^2$ take away $5^2$.", S => {
    alone(S)
    growDown(S, "w", row([atom("q", "x^2 - 25"), op("e", "="), ...twoBr("b", ["x", "+5"], ["x", "−5"], { cols: [BLUE, YELLOW, BLUE, YELLOW] })]), row([atom("s", `x^2 = ${c(BLUE, "x")} \\times ${c(BLUE, "x")}, \\quad 25 = ${c(YELLOW, "5")} \\times ${c(YELLOW, "5")}`)]), "x^2 = x \\times x, \\quad 25 = 5 \\times 5", 2.4)
    look(S, ["eq"])
  }, 6.6),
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
    qIntro("x5-intro", S => { keys(S); lineOf(atom("q", "4b^2 - 25"))(S) }),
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
  watch("ds-two", "Two letters work the same way. $4y^2$ is $(2y)^2$, so $x^2 - 4y^2 = (x + 2y)(x - 2y)$.", S => {
    alone(S); lineOf(atom("q", "x^2 - 4y^2"), op("e", "="), ...twoBr("b", ["x", "+2y"], ["x", "−2y"], { cols: [BLUE, PINK, BLUE, PINK] }))(S)
  }, 6),
  ...inQuestion("Factorise.\n(a) $9p^2 - q^2$", [
    qIntro("x6-intro", S => { keys(S); lineOf(atom("q", "9p^2 - q^2"))(S) }),
    askAlg("x6-ask", "What do you square to get $9p^2$? And $q^2$?", S => { keys(S) }, {
      target: "(3p+q)(3p−q)", vars: ["p", "q"], form: "factorised",
      mistakes: [{ p: P("(9p+q)(9p−q)"), say: "$(9p)^2$ is $81p^2$. Square root the $9$ as well." }],
      form2: (_S, box) => row([atom("q", "9p^2 - q^2"), op("e", "="), box]),
      walk: [
        { say: "$3p$ times itself is $9p^2$.", show: lit("q") },
        { say: "And $q$ times itself is $q^2$. One bracket $+$, the other $-$.", show: lit("e") },
      ],
    }),
  ]),
  watch("ds-common", "Look for a common factor first. $2$ goes into $2x^2 - 18$, so it's $2(x^2 - 9)$.", S => {
    alone(S); growDown(S, "w", row([atom("q", "2x^2 - 18")]), row([op("e", "="), ...brk("c", "2", ["x²", "−9"], { col: YELLOW })]), "= 2(x^2 - 9)", 1.6); look(S, ["eq"])
  }, 6),
  watch("ds-common2", "$x^2 - 9$ is a square take away a square. So $2x^2 - 18 = 2(x + 3)(x - 3)$.", S => {
    alone(S)
    growDown(S, "v", lines("w", row([atom("q", "2x^2 - 18")]), row([op("e", "="), ...brk("c", "2", ["x²", "−9"], { col: YELLOW })])), row([op("e2", "="), atom("d", "2", { col: YELLOW }), ...twoBr("d", ["x", "+3"], ["x", "−3"])]), "= 2(x + 3)(x - 3)", 2)
    look(S, ["eq"]); S.boxes = [{ ids: brIds("c", 2), col: BLUE, t0: S.time + 0.4 }]
  }, 6.2),
  ...inQuestion("Factorise.\n(b) $3a^2 - 12b^2$", [
    qIntro("x7-intro", S => { keys(S); lineOf(atom("q", "3a^2 - 12b^2"))(S) }),
    askAlg("x7-ask", "Take out the common factor first. That line on its own earns a mark.", S => { keys(S) }, {
      target: "3(a+2b)(a−2b)", vars: ["a", "b"], form: "factorised",
      mistakes: [{ p: P("(a+2b)(a−2b)"), say: "Keep the $3$ you took out. It stays in front." }],
      form2: (_S, box) => row([atom("q", "3a^2 - 12b^2"), op("e", "="), box]),
      walk: [
        { say: "$3$ goes into $3a^2$ and $12b^2$.", show: lit("q") },
        { say: "What is left in the bracket is a square take away a square.", show: lit("e") },
      ],
    }),
  ]),
]

// ── 3. Quadratics ────────────────────────────────────────────────────────

const Q7 = () => row([atom("q0", "x^2"), op("qs1", "+"), atom("q1", "7x", { col: BLUE }), op("qs2", "+"), atom("q2", "12", { col: ORANGE })])
const P12: [number, number][] = [[1, 12], [2, 6], [3, 4]]
const N12: [number, number][] = [[-3, 4], [3, -4], [-2, 6], [2, -6]]
const N6: [number, number][] = [[1, -6], [-1, 6], [2, -3], [-2, 3]]

const QUAD: Beat[] = [
  watch("fq-arrows", "Multiply out $(x + 2)(x + 3)$ with arrows.", S => { alone(S); arrowsOut(S, "a", ["x", "+2"], ["x", "+3"], ["x²", "+3x", "+2x", "+6"], { cols: [undefined, YELLOW, undefined, PINK] }) }, 6.2),
  watch("fq-see", "Together that's $x^2 + 5x + 6$. The $5$ is $2 + 3$, and the $6$ is $2 \\times 3$.", S => {
    alone(S)
    const top = lines("w", row(twoBr("a", ["x", "+2"], ["x", "+3"], { cols: [undefined, YELLOW, undefined, PINK] })), row([op("e", "="), atom("r0", "x^2"), op("r1", "+"), atom("r2", "5x", { col: BLUE }), op("r3", "+"), atom("r4", "6", { col: ORANGE })]))
    growDown(S, "v", top, row([atom("s", `${c(BLUE, "5")} = ${c(YELLOW, "2")} + ${c(PINK, "3")}, \\quad ${c(ORANGE, "6")} = ${c(YELLOW, "2")} \\times ${c(PINK, "3")}`)]), "5 = 2 + 3, \\quad 6 = 2 \\times 3", 2.2)
    look(S, ["eq"])
  }, 6.8),
  watch("fq-rule", "So to factorise $x^2 + 7x + 12$, find two numbers that multiply to $12$ and add to $7$.", S => { alone(S); S.eqFn = Q7; look(S, ["eq"]) }, 6),
  pickPair("fq-pick", "These pairs multiply to $12$. Tap the pair that adds to $7$.", S => { alone(S); room(S, false, 2.4); S.eqFn = Q7; look(S, ["eq"]) }, P12, 7),
  askAlg("fq-write", "So the two numbers are $3$ and $4$. Write $x^2 + 7x + 12$ factorised.", S => { keys(S); pairStrip(S, P12, 2) }, {
    target: "(x+3)(x+4)", vars: ["x"], form: "factorised",
    form2: (_S, box) => row([atom("q", "x^2 + 7x + 12"), op("e", "="), box]),
    walk: [
      { say: "Each bracket starts with $x$.", show: lit("q") },
      { say: "One bracket gets $+3$, the other $+4$.", show: lit("e") },
    ],
  }),
  watch("fq-check", "Check with arrows. $(x + 3)(x + 4)$ gives back $x^2 + 7x + 12$.", S => { alone(S); arrowsOut(S, "a", ["x", "+3"], ["x", "+4"], ["x²", "+4x", "+3x", "+12"]) }, 6.2),
  watch("fq-neg", "Now $x^2 - x - 12$. The two numbers multiply to $-12$, so one of them is negative.", S => { alone(S); lineOf(atom("q", "x^2 - x - 12"))(S) }, 5.6),
  pickPair("fq-npick", "These pairs multiply to $-12$. Tap the pair that adds to $-1$.", S => { alone(S); room(S, false, 2.4); lineOf(atom("q", "x^2 - x - 12"))(S) }, N12, -1),
  askAlg("fq-nwrite", "Write $x^2 - x - 12$ factorised.", S => { keys(S); pairStrip(S, N12, 1) }, {
    target: "(x+3)(x−4)", vars: ["x"], form: "factorised",
    form2: (_S, box) => row([atom("q", "x^2 - x - 12"), op("e", "="), box]),
    walk: [
      { say: "The numbers are $3$ and $-4$.", show: lit("q") },
      { say: "So one bracket gets $+3$, and the other $-4$.", show: lit("e") },
    ],
  }),
  ...inQuestion("(b) Factorise.\n$x^2 + 5x - 6$", [
    qIntro("x8-intro", S => { keys(S); lineOf(atom("q", "x^2 + 5x - 6"))(S) }),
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
  ...inQuestion("Factorise.\n(c) $x^2 - 2x - 3$", [
    qIntro("x9-intro", S => { keys(S); lineOf(atom("q", "x^2 - 2x - 3"))(S) }),
    askAlg("x9-ask", "Find the two numbers in your head this time.", S => { keys(S) }, {
      target: "(x−3)(x+1)", vars: ["x"], form: "factorised",
      form2: (_S, box) => row([atom("q", "x^2 - 2x - 3"), op("e", "="), box]),
      walk: [
        { say: "Pairs that multiply to $-3$ are $1$ and $-3$, or $-1$ and $3$.", show: lit("q") },
        { say: "Which pair adds to $-2$?", show: lit("e") },
      ],
    }),
  ]),
]

// ── 4. A number in front of x² ───────────────────────────────────────────

const D5 = () => row([atom("q0", "2x^2", { col: YELLOW }), op("qs1", "+"), atom("q1", "7x", { col: BLUE }), op("qs2", "+"), atom("q2", "3", { col: YELLOW })])
const D5S = () => row([op("se", "="), atom("s0", "2x^2"), op("ss1", "+"), atom("s1", "6x", { col: BLUE }), op("ss2", "+"), atom("s2", "x", { col: BLUE }), op("ss3", "+"), atom("s3", "3")])
const D5P = () => pairsRow("p", "2x", ["x", "+3"], "1", ["x", "+3"])
const X10 = ["4x²", "+5x", "−6"]
const X10L: [number, number][] = [[-2, 12], [-3, 8], [3, -8], [-4, 6]]

const FRONT: Beat[] = [
  watch("fx-why", "When $x^2$ has a number in front, like $2x^2 + 7x + 3$, there is one more step first.", S => { alone(S); S.eqFn = D5; look(S, ["eq"]) }, 5.4),
  watch("fx-ac", "Multiply the number in front of $x^2$ by the last number. $2 \\times 3 = 6$.", S => {
    alone(S); growDown(S, "w", D5(), row([atom("ac", `${c(YELLOW, "2")} \\times ${c(YELLOW, "3")} = 6`)]), "2 \\times 3 = 6", 1.6); look(S, ["eq"])
  }, 5.6),
  pickPair("fx-pick", "Now find two numbers that multiply to $6$ and add to $7$.", S => { alone(S); room(S, false, 2.4); S.eqFn = D5; look(S, ["eq"]) }, [[1, 6], [2, 3]], 7),
  watch("fx-split", "Use them to split the middle term. $7x$ is $6x + x$.", S => { alone(S); growDown(S, "w", D5(), D5S(), "= 2x^2 + 6x + x + 3", 1.4); look(S, ["eq"]) }, 5.6),
  watch("fx-pairs", "Now there are four terms, so factorise in pairs, like before.", S => {
    alone(S); growDown(S, "v", lines("w", D5(), D5S()), D5P(), "= 2x(x + 3) + 1(x + 3)", 1.6); look(S, ["eq"])
    S.boxes = [{ ids: ["s0", "ss1", "s1"], col: YELLOW, t0: S.time + 0.3 }, { ids: ["ss2", "s2", "ss3", "s3"], col: PINK, t0: S.time + 0.7 }]
  }, 6),
  watch("fx-out", "Take out the bracket in both. So $2x^2 + 7x + 3 = (x + 3)(2x + 1)$.", S => {
    alone(S); growDown(S, "u", lines("v", lines("w", D5(), D5S()), D5P()), outRow("o", ["x", "+3"], "2x", "1"), "= (x + 3)(2x + 1)", 1.8); look(S, ["eq"]); bothBox(S, "p", 0.3)
  }, 6.4),
  ...inQuestion("(a) Factorise $4x^2 + 5x - 6$.", [
    qIntro("x10-intro", S => { keys(S); lineOf(...terms("q", X10))(S) }),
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
  ...inQuestion("Factorise.\n(b) $6x^2 + 7x - 10$", [
    qIntro("x11-intro", S => { keys(S); lineOf(...terms("q", ["6x²", "+7x", "−10"]))(S) }),
    askAlg("x11-ask", "Every step is yours this time. Multiply, find the two numbers, split, then pairs.", S => { keys(S) }, {
      target: "(6x−5)(x+2)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", line("q", ["6x²", "+7x", "−10"]), row([op("pe", "="), box])),
      walk: [
        { say: "$6 \\times (-10) = -60$. Which two numbers multiply to $-60$ and add to $7$?", tex: "6 \\times (-10) = -60", show: lit("q0", "qs2", "q2") },
        { say: "$12$ and $-5$ work. Split $7x$ into $12x - 5x$, then factorise in pairs.", tex: "6x^2 + 12x - 5x - 10", show: lit("q1") },
      ],
    }),
  ]),
  watch("fx-cube", "In $2x^3 + 7x^2 + 3x$, every term has an $x$. Take it out first.", S => {
    alone(S); growDown(S, "w", row([atom("q", "2x^3 + 7x^2 + 3x")]), row([op("e", "="), ...brk("c", "x", ["2x²", "+7x", "+3"], { col: YELLOW })]), "= x(2x^2 + 7x + 3)", 1.6); look(S, ["eq"])
  }, 5.6),
  watch("fx-cube2", "You've already factorised $2x^2 + 7x + 3$. So it's $x(x + 3)(2x + 1)$.", S => {
    alone(S)
    growDown(S, "v", lines("w", row([atom("q", "2x^3 + 7x^2 + 3x")]), row([op("e", "="), ...brk("c", "x", ["2x²", "+7x", "+3"], { col: YELLOW })])), row([op("e2", "="), atom("d", "x", { col: YELLOW }), ...twoBr("d", ["x", "+3"], ["2x", "+1"])]), "= x(x + 3)(2x + 1)", 1.8)
    look(S, ["eq"]); S.boxes = [{ ids: brIds("c", 3), col: BLUE, t0: S.time + 0.3 }]
  }, 6),
  ...inQuestion("Factorise.\n$6x^3 + 5x^2 - 4x$", [
    qIntro("x12-intro", S => { keys(S); lineOf(atom("q", "6x^3 + 5x^2 - 4x"))(S) }),
    askAlg("x12-ask", "Take out the common factor first, then factorise what is left. Each line stays.", S => { keys(S) }, {
      target: "x(2x−1)(3x+4)", vars: ["x"], form: "factorised",
      mistakes: [{ p: P("(2x−1)(3x+4)"), say: "Keep the $x$ you took out. It stays in front." }],
      form2: (_S, box) => lines("w", row([atom("q", "6x^3 + 5x^2 - 4x")]), row([op("pe", "="), box])),
      walk: [
        { say: "Every term has an $x$. Take it out.", tex: "x(6x^2 + 5x - 4)", show: lit("q") },
        { say: "Then $6 \\times (-4) = -24$. Two numbers that multiply to $-24$ and add to $5$.", show: lit("pe") },
      ],
    }),
  ]),
]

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
          "With four terms, factorise in pairs. Then take out the bracket that is in both.",
          "A square take away a square factorises into two brackets, like $x^2 - 25 = (x + 5)(x - 5)$.",
          "For $x^2 + 5x + 6$, find two numbers that multiply to $6$ and add to $5$.",
          "With a number in front of $x^2$, multiply it by the last number, split the middle term, then factorise in pairs.",
          "Take out a common factor first. Check by expanding.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PAIRS, ...SQUARES, ...QUAD, ...FRONT, ...END]

const PARTS: [string, string][] = [
  ["gp-four", "Factorising in pairs"],
  ["ds-arrows", "A square take away a square"],
  ["fq-arrows", "Quadratics"],
  ["fx-why", "A number in front"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
