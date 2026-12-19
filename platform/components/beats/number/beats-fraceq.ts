/**
 * Equations with fractions (2.5), on the number board.
 *
 * A number on the bottom: it divides, so it moves across as a times (the
 * whole top when the top has two terms). Two fractions with numbers on the
 * bottom: multiply every term by a number both bottoms go into, the right
 * side too, then expand and solve. x on the bottom: the whole bottom moves
 * across and multiplies the other side, in a bracket. x on two bottoms:
 * multiply every term by both brackets; each fraction loses its own bottom
 * and keeps the other; the x² often cancels. When it does not, it is a
 * quadratic: 0 on one side, then factorise or the formula.
 *
 * Every typed line is diagnosed: a term not multiplied, the wrong bracket
 * kept, a minus not taken to both terms, a sign lost moving across; the
 * linear solving at the end names its own slips (linear.ts), and the
 * formula its own (beats-quadeq.ts).
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s24_22 Q7(a) x/3 = 7, 21; s21_22 Q3(b) m/2 − 4 = 5, 18; s21_21 Q3(c)
 * (3 − k)/4 = 1, −1; w16_12 Q20 (2x − 1)/4 + (x − 2)/3 = 2, 3.5; w14_22
 * Q8(c) (2x − 3)/4 + (5 − x)/3 = 0, −5.5; w19_22 Q6(c) (4x + 5)/(1 − 3x)
 * = 2, −0.3; s22_12 Q24(a) (2 − 5x)/(3x + 10) = 3, −2; s24_12 Q24
 * x/(x − 1) − 5/(x − 3) = 1, ½; s25_23 Q20 3x/(x − 1) + 4/(x + 2) = 3,
 * −2/7; s23_12 Q21 5x/(x − 3) = x + 4, 6 or −2; s24_21 Q10(d)
 * 2/(x + 3) + 5/(x − 2) = 1, 8.10 or −2.10; w25_22 Q21 (2x + 1)/(x + 4)
 * + 5 = x, 6.32 or −3.32.
 *
 * Colours: what multiplies every term blue, the bottoms yellow, what
 * cancels pink and struck, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqHop, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, GREEN, resetBeat, later } from "./scene"
import { type Beat, look, lit, watch, room, ask, askAlg, stack, inQuestion, qIntro, withSay, tapAtoms, crossBeat } from "./kit"
import { twoBr } from "./algrow"
import { P, add, expandMistakes, twoBracketMistakes, type Mistake } from "./poly"
import { solve, parseEq } from "./linear"
import { askRoots, formulaAsk, discAsk, abcRow } from "./beats-quadeq"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
function cascade(S: Scene, id: string, rs: ENode[], at = 1.4, gap = 1.6) {
  S.vals.cn = 1
  S.eqFn = S2 => lines(id, ...rs.map((r, i) => (i < (S2.vals.cn ?? 1) ? r : row([atom(`${id}g${i}`, "\\phantom{x}")]))))
  rs.slice(1).forEach((_, i) => later(S, at + i * gap, S2 => { S2.vals.cn = i + 2 }))
  look(S, ["eq"])
}
const A = (id: string, tex: string, col?: string) => atom(id, tex, { col })
const F = (id: string, t: string | ENode, b: string | ENode, o: { tcol?: string; bcol?: string } = {}): ENode =>
  frac(id, typeof t === "string" ? atom(`${id}t`, t, { col: o.tcol }) : t, typeof b === "string" ? atom(`${id}b`, b, { col: o.bcol }) : b)
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = f; look(S, ["eq"]) }
const at = (f: () => ENode) => (S: Scene) => { keys(S); show(f)(S) }
/** Mistakes in one part of a sum, the rest right. */
const plus = (ms: Mistake[], rest: string): Mistake[] => ms.map(m => ({ p: add(m.p, P(rest)), say: m.say }))
/** "12 ×" written in front of a term (blue: what every term is multiplied by). */
const tag = (id: string, tex: string): ENode => row([A(id, tex, BLUE), op(`${id}x`, "\\times", { col: BLUE })])
const MOVE = "Moving across does the opposite."
/** A bracket that comes in only once the bottom has landed beside it (its room is kept from the start). */
const BR = (id: string, ch: string, S?: Scene, col?: string) => A(id, (S?.vals.brk ?? 1) > 0 ? ch : `\\phantom{${ch}}`, col)
/** The bottom moved across: the line glides to its new shape, then the brackets come. */
const landed = (f: (S?: Scene) => ENode) => (S: Scene) => { S.vals.brk = 0; S.eqFn = f; later(S, 2.4, S2 => { S2.vals.brk = 1 }) }
const FINAL = "So what is $x$?"

// ── 1. A number on the bottom ────────────────────────────────────────────

const E1 = {
  s0: () => row([F("f", "x", A("d3", "3", YELLOW)), op("eq", "="), A("r", "7")]),
  s1: () => row([A("ft", "x"), op("eq", "="), A("r", "7"), op("m", "\\times"), A("d3", "3", YELLOW)]),
}
const E2 = {
  s0: () => row([F("f", "m", A("d2", "2", YELLOW)), op("s4", "-"), A("n4", "4"), op("eq", "="), A("r", "5")]),
  s1: () => row([F("f", "m", A("d2", "2", YELLOW)), op("eq", "="), A("r", "5"), op("s4", "+"), A("n4", "4")]),
  s2: () => row([F("f", "m", A("d2", "2", YELLOW)), op("eq", "="), A("r9", "9")]),
  s3: () => row([A("ft", "m"), op("eq", "="), A("r9", "9"), op("m", "\\times"), A("d2", "2", YELLOW)]),
}
const E3 = {
  s0: () => row([frac("f", row([A("t3", "3"), op("ts", "-"), A("tk", "k")]), A("d4", "4", YELLOW)), op("eq", "="), A("r", "1")]),
  s1: () => row([A("t3", "3"), op("ts", "-"), A("tk", "k"), op("eq", "="), A("r", "1"), op("m", "\\times"), A("d4", "4", YELLOW)]),
}

const NUMBOT: Beat[] = [
  ...inQuestion("(a) Solve $\\dfrac{x}{3} = 7$.", [
    qIntro("x1-intro", at(E1.s0)),
    crossBeat("x1-move", "What is dividing $x$? Drag it over the $=$.", at(E1.s0), {
      ids: ["d3"], label: "3", options: ["$\\times 3$", "$\\div 3$", "$-3$"], answer: 0,
      notes: { 1: "The $3$ divides, so across it multiplies.", 2: MOVE },
      then: S => { S.eqFn = E1.s1 },
    }),
    ask("x1-ans", "So what is $x$?", at(E1.s1), {
      answer: 21, calc: true,
      slips: [{ v: "10", say: "It is $7 \\times 3$, not $7 + 3$." }, { v: "2.333", say: "The $3$ moved across as a times. It is $7 \\times 3$." }],
      form: (_S, box) => lines("w", E1.s1(), row([A("x", "x"), op("e2", "="), box])),
      walk: [{ say: "The $3$ is now multiplying the $7$.", show: lit("d3", "r") }, { say: "Work out $7 \\times 3$.", show: lit("e2") }],
    }),
  ]),
  ...inQuestion("(b) Solve $\\dfrac{m}{2} - 4 = 5$.", [
    qIntro("x2-intro", at(E2.s0)),
    crossBeat("x2-a", "Leave the fraction till last. Move the $-4$ across first.", at(E2.s0), {
      ids: ["n4", "s4"], label: "-4", options: ["$+4$", "$-4$", "$\\times 4$"], answer: 0,
      notes: { 1: "Moving across, a take away becomes an add.", 2: MOVE },
      then: S => { S.eqFn = E2.s1 },
    }),
    ask("x2-sum", "That line earns a method mark. What is $5 + 4$?", at(E2.s1), {
      answer: 9,
      slips: [{ v: "1", say: "The $-4$ became $+4$ when it moved across. $5 + 4$." }],
      form: (_S, box) => lines("w", E2.s1(), row([F("g", "m", "2"), op("e2", "="), box])),
      walk: [{ say: "The right side is $5 + 4$.", show: lit("r", "n4") }, { say: "Add them.", show: lit("e2") }],
    }),
    crossBeat("x2-b", "Now what is dividing $m$? Drag it over the $=$.", at(E2.s2), {
      ids: ["d2"], label: "2", options: ["$\\times 2$", "$\\div 2$", "$-2$"], answer: 0,
      notes: { 1: "The $2$ divides, so across it multiplies.", 2: MOVE },
      then: S => { S.eqFn = E2.s3 },
    }),
    ask("x2-ans", "So what is $m$?", at(E2.s3), {
      answer: 18,
      slips: [{ v: "4.5", say: "The $2$ moved across as a times. It is $9 \\times 2$." }, { v: "11", say: "It is $9 \\times 2$, not $9 + 2$." }],
      form: (_S, box) => lines("w", E2.s3(), row([A("mm", "m"), op("e2", "="), box])),
      walk: [{ say: "The $2$ now multiplies the $9$.", show: lit("d2", "r9") }, { say: "Work out $9 \\times 2$.", show: lit("e2") }],
    }),
    watch("x2-other", "Multiplying every term by $2$ first is right too. $m - 8 = 10$, so $m = 18$.", S => {
      alone(S); cascade(S, "w", [row([tag("t1", "2"), F("f", "m", "2"), op("s", "-"), tag("t2", "2"), A("n", "4"), op("e", "="), tag("t3", "2"), A("r", "5")]), row([A("a", "m - 8"), op("e2", "="), A("b", "10")]), row([A("c", "m"), op("e3", "="), A("d", "18", GREEN)])], 1.6)
    }, 6.6),
  ]),
  watch("nb-whole", "When the top has two terms, the bottom divides all of it. $\\dfrac{3 - k}{4}$ is the whole of $3 - k$, divided by $4$.", S => {
    alone(S); S.eqFn = () => frac("f", row([A("t3", "3"), op("ts", "-"), A("tk", "k")]), A("d4", "4", YELLOW)); look(S, ["eq"])
    later(S, 1.6, S2 => { S2.boxes = [{ ids: ["t3", "ts", "tk"], col: BLUE, t0: S2.time }] })
  }, 6.2),
  ...inQuestion("(c) Solve $\\dfrac{3 - k}{4} = 1$.", [
    qIntro("x3-intro", at(E3.s0)),
    crossBeat("x3-move", "Drag the $4$ over the $=$.", at(E3.s0), {
      ids: ["d4"], label: "4", options: ["$\\times 4$", "$\\div 4$", "$-4$"], answer: 0,
      notes: { 1: "The $4$ divides, so across it multiplies.", 2: MOVE },
      then: S => { S.eqFn = E3.s1 },
    }),
    ask("x3-ans", "That line, $3 - k = 1 \\times 4$, earns a method mark. Now what is $k$?", at(E3.s1), {
      answer: -1, neg: true,
      slips: [
        { v: "1", say: "$3 - 1$ is $2$, not $4$. Taking $k$ away makes the $3$ bigger, so $k$ is negative." },
        { v: "7", say: "$3 - 7$ is $-4$. It has to make $4$." },
        { v: "−7", say: "$3 - (-7)$ is $10$. It has to make $4$." },
      ],
      form: (_S, box) => lines("w", E3.s1(), row([A("kk", "k"), op("e2", "="), box])),
      walk: [{ say: "$3 - k = 4$.", show: lit("t3", "tk", "r", "d4") }, { say: "Which number taken from $3$ leaves $4$?", show: lit("e2") }],
    }),
  ]),
]

// ── 2. Two fractions ─────────────────────────────────────────────────────

const Q4 = () => row([F("a", "2x - 1", "4", { bcol: YELLOW }), op("p", "+"), F("b", "x - 2", "3", { bcol: YELLOW }), op("eq", "="), A("r", "2")])
const Q4T = () => row([tag("m1", "12"), F("a", "2x - 1", "4", { bcol: YELLOW }), op("p", "+"), tag("m2", "12"), F("b", "x - 2", "3", { bcol: YELLOW }), op("eq", "="), tag("m3", "12"), A("r", "2")])
const Q5 = () => row([F("a", "2x - 3", "4", { bcol: YELLOW }), op("p", "+"), F("b", "5 - x", "3", { bcol: YELLOW }), op("eq", "="), A("r", "0")])

const TWO: Beat[] = [
  watch("tf-every", "With two fractions, multiply every term by a number both bottoms go into. For $\\dfrac{x}{2} + \\dfrac{x}{3} = 5$, that is $6$.", S => {
    alone(S)
    cascade(S, "w", [
      row([F("a", "x", "2", { bcol: YELLOW }), op("p", "+"), F("b", "x", "3", { bcol: YELLOW }), op("e", "="), A("r", "5")]),
      row([tag("m1", "6"), F("c", "x", "2", { bcol: YELLOW }), op("p2", "+"), tag("m2", "6"), F("d", "x", "3", { bcol: YELLOW }), op("e2", "="), tag("m3", "6"), A("r2", "5")]),
    ], 2)
  }, 7.4),
  watch("tf-cancel", "$6 \\times \\dfrac{x}{2}$ is $3x$, because $6 \\div 2 = 3$. Each bottom goes into the $6$, so the fractions are gone.", S => {
    alone(S)
    cascade(S, "w", [
      row([tag("m1", "6"), F("c", "x", "2", { bcol: YELLOW }), op("p2", "+"), tag("m2", "6"), F("d", "x", "3", { bcol: YELLOW }), op("e2", "="), tag("m3", "6"), A("r2", "5")]),
      row([A("g", "3x", BLUE), op("p3", "+"), A("h", "2x", BLUE), op("e3", "="), A("k", "30")]),
    ], 2)
  }, 7.4),
  watch("tf-right", "The $5$ is a term too, so it is multiplied by $6$ as well. Then $5x = 30$, and $x = 6$.", S => {
    alone(S)
    cascade(S, "w", [row([A("g", "3x"), op("p3", "+"), A("h", "2x"), op("e3", "="), A("k", "30", PINK)]), row([A("s", "5x"), op("e4", "="), A("u", "30")]), row([A("v", "x"), op("e5", "="), A("w2", "6", GREEN)])], 1.6)
    S.boxes = [{ ids: ["k"], col: PINK, t0: S.time + 0.4 }]
  }, 6.6),
  ...inQuestion("Solve the equation $\\dfrac{2x - 1}{4} + \\dfrac{x - 2}{3} = 2$.", [
    qIntro("x4-intro", at(Q4)),
    ask("x4-lcm", "What is the smallest number that $4$ and $3$ both go into?", at(Q4), {
      answer: 12,
      slips: [
        { v: "7", say: "Not the sum. A number in the $4$ times table and the $3$ times table." },
        { v: "24", say: "$24$ works, but $12$ is smaller, so the numbers stay small." },
        { v: "1", say: "The number goes into nothing here. It is a number both $4$ and $3$ go into." },
      ],
      form: (_S, box) => lines("w", Q4(), row([A("c", "\\text{both go into}"), op("ce", "="), box])),
      walk: [{ say: "The bottoms are $4$ and $3$.", show: lit("ab", "bb") }, { say: "Count up in $4$s until $3$ goes in too.", show: lit("ce") }],
    }),
    watch("x4-times", "Multiply every term by $12$.", S => { alone(S); show(Q4T)(S); S.eqLit = ["m1", "m1x", "m2", "m2x", "m3", "m3x"] }, 4.4),
    ask("x4-r", "What does the $2$ on the right become?", at(Q4T), {
      answer: 24,
      slips: [{ v: "2", say: "Every term is multiplied by $12$, the $2$ on the right too." }, { v: "14", say: "It is $12 \\times 2$, not $12 + 2$." }, { v: "6", say: "Multiply by $12$, don't divide." }],
      form: (_S, box) => lines("w", Q4T(), row([A("rr", "12 \\times 2"), op("re", "="), box])),
      walk: [{ say: "The $2$ is a term, so it is multiplied by $12$.", show: lit("m3", "r") }, { say: "Work out $12 \\times 2$.", show: lit("re") }],
    }),
    askAlg("x4-t1", "What is $12 \\times \\dfrac{2x - 1}{4}$?", at(Q4T), {
      target: "3(2x−1)", vars: ["x"], form: "any",
      mistakes: [
        { p: P("2x−1"), say: "Multiply by $12$ as well as dividing by $4$. That leaves $12 \\div 4 = 3$ lots of the top." },
        { p: P("6x−1"), say: "The $3$ multiplies all of $2x - 1$, the $-1$ too." },
        { p: P("4(2x−1)"), say: "$12 \\div 4$ is $3$, not $4$." },
        { p: P("24x−12"), say: "Divide by the $4$ as well. $12 \\div 4 = 3$." },
      ],
      form2: (_S, box) => lines("w", Q4T(), row([tag("q1", "12"), F("qa", "2x - 1", "4", { bcol: YELLOW }), op("qe", "="), box])),
      walk: [{ say: "$12 \\div 4 = 3$, so the bottom is gone.", show: lit("q1", "qab") }, { say: "That leaves $3$ lots of the top.", show: lit("qat") }],
    }),
    askAlg("x4-t2", "And $12 \\times \\dfrac{x - 2}{3}$?", at(Q4T), {
      target: "4(x−2)", vars: ["x"], form: "any",
      mistakes: [
        { p: P("x−2"), say: "Multiply by $12$ as well as dividing by $3$. That leaves $12 \\div 3 = 4$ lots of the top." },
        { p: P("4x−2"), say: "The $4$ multiplies all of $x - 2$, the $-2$ too." },
        { p: P("3(x−2)"), say: "$12 \\div 3$ is $4$, not $3$." },
      ],
      form2: (_S, box) => lines("w", Q4T(), row([tag("q2", "12"), F("qb", "x - 2", "3", { bcol: YELLOW }), op("qe", "="), box])),
      walk: [{ say: "$12 \\div 3 = 4$, so the bottom is gone.", show: lit("q2", "qbb") }, { say: "That leaves $4$ lots of the top.", show: lit("qbt") }],
    }),
    askAlg("x4-exp", "So $3(2x - 1) + 4(x - 2) = 24$. Each side earns a method mark. Now expand and collect like terms.", S => { keys(S) }, {
      target: "10x−11", vars: ["x"],
      mistakes: [...plus(expandMistakes("3", ["2x", "−1"]), "4x−8"), ...plus(expandMistakes("4", ["x", "−2"]), "6x−3")],
      form2: (_S, box) => lines("w", row([A("l", "3(2x - 1) + 4(x - 2)"), op("eq", "="), A("r", "24")]), row([box, op("e2", "="), A("r2", "24")])),
      walk: [{ say: "$3(2x - 1)$ is $6x - 3$.", show: lit("l") }, { say: "$4(x - 2)$ is $4x - 8$. Then collect the like terms.", show: lit("e2") }],
    }),
    ...solve("x4s", parseEq("10x−11=24"), [
      { k: "cross", id: "b", text: "Move the $-11$ across.", options: ["$+11$", "$-11$", "$\\div 11$"], answer: 0, notes: { 1: MOVE, 2: "The $11$ is taken away, not multiplying." } },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $x$? Move it across.", options: ["$\\div 10$", "$\\times 10$", "$-10$"], answer: 0, notes: { 1: MOVE, 2: "The $10$ multiplies $x$." } },
      { k: "final", text: FINAL },
    ]),
  ]),
  ...inQuestion("(c) Solve the equation $\\dfrac{2x - 3}{4} + \\dfrac{5 - x}{3} = 0$.", [
    qIntro("x5-intro", at(Q5)),
    askAlg("x5-line", "Your turn. Multiply every term by $12$. What is the left side, collected?", at(Q5), {
      target: "2x+11", vars: ["x"],
      mistakes: [
        { p: P("10x+11"), say: "$4 \\times (-x)$ is $-4x$. The minus goes with the $x$." },
        { p: P("6x−9+20+4x"), say: "$4 \\times (-x)$ is $-4x$. The minus goes with the $x$." },
        { p: P("4(2x−3)+3(5−x)"), say: "$12 \\div 4 = 3$ goes with the first fraction, and $12 \\div 3 = 4$ with the second." },
        { p: P("x+2"), say: "Multiply every term by $12$ first." },
        { p: P("6x−3+20−x"), say: "Each number multiplies the whole top, both of its terms." },
        ...plus(expandMistakes("3", ["2x", "−3"]), "20−4x"), ...plus(expandMistakes("4", ["5", "−x"]), "6x−9"),
      ],
      form2: (_S, box) => lines("w", Q5(), row([box, op("e2", "="), A("r2", "0")])),
      walk: [{ say: "The first top is multiplied by $12 \\div 4 = 3$, the second by $12 \\div 3 = 4$.", tex: "3(2x - 3) + 4(5 - x) = 0", show: lit("ab", "bb") }, { say: "$12 \\times 0$ is still $0$. Expand and collect.", show: lit("r") }],
    }),
    ...solve("x5s", parseEq("2x+11=0"), [
      { k: "cross", id: "b", text: "Move the $+11$ across.", options: ["$-11$", "$+11$", "$\\div 11$"], answer: 0, notes: { 1: MOVE, 2: "The $11$ is added, not multiplying." } },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $x$? Move it across.", options: ["$\\div 2$", "$\\times 2$", "$-2$"], answer: 0, notes: { 1: MOVE, 2: "The $2$ multiplies $x$." } },
      { k: "final", text: FINAL },
    ]),
  ]),
]

// ── 3. x on the bottom ───────────────────────────────────────────────────

const E6 = {
  s0: () => row([frac("f", row([A("t1", "4x"), op("tp", "+"), A("t2", "5")]), row([A("b1", "1", YELLOW), op("bs", "-", { col: YELLOW }), A("b2", "3x", YELLOW)])), op("eq", "="), A("r", "2")]),
  s1: (S?: Scene) => row([A("t1", "4x"), op("tp", "+"), A("t2", "5"), op("eq", "="), A("r", "2"), BR("l", "(", S, YELLOW), A("b1", "1", YELLOW), op("bs", "-", { col: YELLOW }), A("b2", "3x", YELLOW), BR("p", ")", S, YELLOW)]),
}
const E7 = {
  s0: () => row([frac("f", row([A("t1", "2"), op("tp", "-"), A("t2", "5x")]), row([A("b1", "3x", YELLOW), op("bs", "+", { col: YELLOW }), A("b2", "10", YELLOW)])), op("eq", "="), A("r", "3")]),
  s1: () => row([A("t1", "2"), op("tp", "-"), A("t2", "5x"), op("eq", "="), A("r", "3"), A("l", "(", YELLOW), A("b1", "3x", YELLOW), op("bs", "+", { col: YELLOW }), A("b2", "10", YELLOW), A("p", ")", YELLOW)]),
}
const BOTTOM_OPTS = (b: string) => [`$\\times (${b})$`, `$\\div (${b})$`, `$-(${b})$`]

const XBOT: Beat[] = [
  watch("xb-move", "When the bottom has $x$ in it, move the whole bottom across. It multiplies the other side, in a bracket.", S => {
    alone(S); S.vals.k = 0
    const s0 = () => row([frac("f", A("t", "6"), row([A("b1", "x", YELLOW), op("bs", "+", { col: YELLOW }), A("b2", "1", YELLOW)])), op("eq", "="), A("r", "2")])
    const s1 = (S2: Scene) => row([A("t", "6"), op("eq", "="), A("r", "2"), BR("l", "(", S2, YELLOW), A("b1", "x", YELLOW), op("bs", "+", { col: YELLOW }), A("b2", "1", YELLOW), BR("p", ")", S2, YELLOW)])
    S.vals.brk = 0
    S.eqFn = S2 => (S2.vals.k ? s1(S2) : s0())
    look(S, ["eq"])
    later(S, 2, S2 => { S2.vals.k = 1; eqHop(S2.eq, ["b1", "bs", "b2"], 1.8, 0.3) })
    later(S, 4.5, S2 => { S2.vals.brk = 1 })
  }, 6.6),
  ...inQuestion("(c) Solve $\\dfrac{4x + 5}{1 - 3x} = 2$.", [
    qIntro("x6-intro", at(E6.s0)),
    crossBeat("x6-move", "Drag the whole bottom over the $=$.", at(E6.s0), {
      ids: ["b1", "bs", "b2"], label: "1 - 3x", options: BOTTOM_OPTS("1 - 3x"), answer: 0,
      notes: { 1: "The bottom divides, so across it multiplies.", 2: MOVE },
      then: landed(E6.s1),
    }),
    askAlg("x6-exp", "That line earns a method mark. Now multiply out $2(1 - 3x)$.", at(E6.s1), {
      target: "2−6x", vars: ["x"], form: "expanded",
      mistakes: expandMistakes("2", ["1", "−3x"]),
      form2: (_S, box) => lines("w", E6.s1(), row([A("lt", "4x + 5"), op("e2", "="), box])),
      walk: [{ say: "$2 \\times 1$.", show: lit("r", "b1") }, { say: "And $2 \\times (-3x)$.", show: lit("r", "b2") }],
    }),
    ...solve("x6s", parseEq("4x+5=2−6x"), [
      { k: "cross", id: "d", text: "Get the $x$ terms together. Move the $-6x$ across.", options: ["$+6x$", "$-6x$", "$\\div 6x$"], answer: 0, notes: { 1: MOVE, 2: "The $6x$ is taken away, not multiplying." } },
      { k: "cross", id: "b", text: "Now move the $+5$ away from the $x$ terms.", options: ["$-5$", "$+5$", "$\\div 5$"], answer: 0, notes: { 1: MOVE, 2: "The $5$ is added, not multiplying." } },
      { k: "sum", side: "L", text: "Put the $x$ terms together." },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $x$? Move it across.", options: ["$\\div 10$", "$\\times 10$", "$-10$"], answer: 0, notes: { 1: MOVE, 2: "The $10$ multiplies $x$." } },
      { k: "final", text: FINAL },
    ]),
  ]),
  ...inQuestion("(a) Solve $\\dfrac{2 - 5x}{3x + 10} = 3$.", [
    qIntro("x7-intro", at(E7.s0)),
    askAlg("x7-line", "Your turn. Move the bottom across and multiply out. What does the right side become?", at(E7.s0), {
      target: "9x+30", vars: ["x"], form: "expanded",
      mistakes: [
        { p: P("3x+10"), say: "The bottom moves across and multiplies the $3$." },
        { p: P("9x+10"), say: "The $3$ multiplies the $10$ too." },
        { p: P("3x+30"), say: "The $3$ multiplies the $3x$ too." },
        ...expandMistakes("3", ["3x", "10"]),
      ],
      form2: (_S, box) => lines("w", E7.s0(), row([A("lt", "2 - 5x"), op("e2", "="), box])),
      walk: [{ say: "The whole bottom moves across, in a bracket.", tex: "2 - 5x = 3(3x + 10)", show: lit("b1", "bs", "b2") }, { say: "Multiply out the bracket.", show: lit("e2") }],
    }),
    ...solve("x7s", parseEq("2−5x=9x+30"), [
      { k: "cross", id: "c", text: "Move the $9x$ across, to the other $x$ term.", options: ["$-9x$", "$+9x$", "$\\div 9x$"], answer: 0, notes: { 1: MOVE, 2: "The $9x$ is added, not multiplying." } },
      { k: "cross", id: "a", text: "Now move the $2$ away from the $x$ terms.", options: ["$-2$", "$+2$", "$\\div 2$"], answer: 0, notes: { 1: MOVE, 2: "The $2$ is added, not multiplying." } },
      { k: "sum", side: "L", text: "Put the $x$ terms together." },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $x$? Move it across, sign and all.", options: ["$\\div (-14)$", "$\\div 14$", "$\\times (-14)$"], answer: 0, notes: { 1: "The $-14$ multiplies $x$, sign and all.", 2: MOVE } },
      { k: "final", text: FINAL },
    ]),
  ]),
]

// ── 4. x on two bottoms ──────────────────────────────────────────────────

const Q8 = () => row([F("a", "x", "x - 1", { bcol: YELLOW }), op("m", "-"), F("b", "5", "x - 3", { bcol: YELLOW }), op("eq", "="), A("r", "1")])
const BB = "(x - 1)(x - 3)"
const T1 = () => row([F("a", "x", "x - 1", { bcol: YELLOW }), op("x", "\\times"), A("c1", "(x - 1)", BLUE), A("c2", "(x - 3)", BLUE)])
const Q9 = () => row([F("a", "3x", "x - 1", { bcol: YELLOW }), op("p", "+"), F("b", "4", "x + 2", { bcol: YELLOW }), op("eq", "="), A("r", "3")])

const XTWO: Beat[] = [
  ...inQuestion("Solve $\\dfrac{x}{x - 1} - \\dfrac{5}{x - 3} = 1$.", [
    qIntro("x8-intro", at(Q8)),
    watch("x8-both", "Two bottoms with $x$ in them. Multiply every term by both bottoms, $(x - 1)(x - 3)$.", S => {
      alone(S); cascade(S, "w", [Q8(), row([A("ev", "\\text{every term} \\times", BLUE), A("evb", BB, BLUE)])], 1.6)
    }, 5.6),
    tapAtoms("x8-tap", "In the first term, which bracket cancels with its bottom?", S => { alone(S); show(T1)(S) }, {
      taps: ["c1", "c2"], right: ["c1"],
      notes: { c2: "$(x - 3)$ is not on this bottom. Find the one that matches $x - 1$." },
    }),
    askAlg("x8-t1", "So what is left of the first term?", S => { keys(S); show(T1)(S) }, {
      target: "x(x−3)", vars: ["x"], form: "any",
      mistakes: [{ p: P("x(x−1)"), say: "$(x - 1)$ cancels with the bottom, so $(x - 3)$ is what is left." }, { p: P("x"), say: "Only $(x - 1)$ cancels. $(x - 3)$ is still there." }],
      form2: (_S, box) => row([T1(), op("e", "="), box]),
      walk: [{ say: "$(x - 1)$ cancels with the bottom.", show: lit("c1", "ab") }, { say: "The top, $x$, times what is left.", show: lit("at", "c2") }],
    }),
    askAlg("x8-t2", "And the second term, $\\dfrac{5}{x - 3} \\times (x - 1)(x - 3)$?", S => { keys(S) }, {
      target: "5(x−1)", vars: ["x"], form: "any",
      mistakes: [{ p: P("5(x−3)"), say: "$(x - 3)$ cancels with its bottom, so $(x - 1)$ is what is left." }, { p: P("5"), say: "Only $(x - 3)$ cancels. $(x - 1)$ is still there." }],
      form2: (_S, box) => row([F("b", "5", "x - 3", { bcol: YELLOW }), op("x", "\\times"), A("c1", "(x - 1)", BLUE), A("c2", "(x - 3)", BLUE), op("e", "="), box]),
      walk: [{ say: "$(x - 3)$ cancels with the bottom.", show: lit("c2", "bb") }, { say: "The top, $5$, times what is left.", show: lit("bt", "c1") }],
    }),
    askAlg("x8-t3", "And the $1$ on the right?", S => { keys(S) }, {
      target: "(x−1)(x−3)", vars: ["x"], form: "any",
      mistakes: [{ p: P("1"), say: "The $1$ is a term too. It is multiplied by both brackets." }],
      form2: (_S, box) => row([A("o", "1", BLUE), op("x", "\\times"), A("c1", "(x - 1)", BLUE), A("c2", "(x - 3)", BLUE), op("e", "="), box]),
      walk: [{ say: "The $1$ has no bottom, so nothing cancels.", show: lit("o") }, { say: "$1$ times anything is itself.", show: lit("c1", "c2") }],
    }),
    watch("x8-line", "So this is the line with no fractions.", S => {
      alone(S); cascade(S, "w", [Q8(), row([A("l1", "x(x - 3)"), op("lm", "-"), A("l2", "5(x - 1)"), op("eq2", "="), A("r2", "(x - 1)(x - 3)")])], 1.6)
    }, 5),
    watch("x8-minus", "The minus stays in front of the $5$, so it goes to both terms of $5(x - 1)$.", S => {
      alone(S); show(() => lines("w", Q8(), row([A("l1", "x(x - 3)"), op("lm", "-", { col: PINK }), A("l2", "5(x - 1)"), op("eq2", "="), A("r2", "(x - 1)(x - 3)")])))(S)
      later(S, 0.8, S2 => { S2.boxes = [{ ids: ["lm", "l2"], col: PINK, t0: S2.time }] })
    }, 5.4),
    askAlg("x8-left", "Multiply out the left side and collect like terms.", S => { keys(S) }, {
      target: "x²−8x+5", vars: ["x"],
      mistakes: [
        { p: P("x²−8x−5"), say: "$-5 \\times (-1)$ is $+5$. The minus goes to both terms of the bracket." },
        { p: P("x²−2x+5"), say: "It is $-3x - 5x$. Both are taken away." },
        ...plus(expandMistakes("x", ["x", "−3"]), "−5x+5"), ...plus(expandMistakes("−5", ["x", "−1"]), "x²−3x"),
      ],
      form2: (_S, box) => lines("w", row([A("l1", "x(x - 3)"), op("lm", "-"), A("l2", "5(x - 1)"), op("eq2", "="), A("r2", "(x - 1)(x - 3)")]), row([box, op("e3", "="), A("r3", "(x - 1)(x - 3)")])),
      walk: [{ say: "$x(x - 3)$ is $x^2 - 3x$.", show: lit("l1") }, { say: "$-5(x - 1)$ is $-5x + 5$. Then collect.", show: lit("lm", "l2") }],
    }),
    askAlg("x8-right", "Now multiply out the right side.", S => { keys(S) }, {
      target: "x²−4x+3", vars: ["x"], form: "expanded",
      mistakes: twoBracketMistakes(["x", "−1"], ["x", "−3"]),
      form2: (_S, box) => lines("w", row([A("l3", "x^2 - 8x + 5"), op("e3", "="), A("r3", "(x - 1)(x - 3)")]), row([A("l4", "x^2 - 8x + 5"), op("e4", "="), box])),
      walk: [{ say: "Four parts. $x \\times x$, $x \\times (-3)$, $-1 \\times x$, $-1 \\times (-3)$.", show: lit("r3") }, { say: "Collect the like terms.", show: lit("e4") }],
    }),
    watch("x8-cancel", "Both sides have $x^2$. Take $x^2$ from both sides, and it is gone. That line earns three marks.", S => {
      alone(S)
      const st = S.time + 1.2
      S.vals.cn = 1; later(S, 2.6, S2 => { S2.vals.cn = 2 })
      S.eqFn = S2 => lines("w", row([atom("a1", "x^2", { col: PINK, strike: st }), op("am", "-"), A("a2", "8x + 5"), op("eq", "="), atom("b1", "x^2", { col: PINK, strike: st + 0.3 }), op("bm", "-"), A("b2", "4x + 3")]), (S2.vals.cn ?? 1) > 1 ? row([A("c", "-8x + 5"), op("e2", "="), A("d", "-4x + 3")]) : row([A("wg1", "\\phantom{x}")]))
      look(S, ["eq"])
    }, 7),
    ...solve("x8s", parseEq("−8x+5=−4x+3"), [
      { k: "cross", id: "c", text: "Move the $-4x$ across, to the other $x$ term.", options: ["$+4x$", "$-4x$", "$\\div 4x$"], answer: 0, notes: { 1: MOVE, 2: "The $4x$ is taken away, not multiplying." } },
      { k: "cross", id: "b", text: "Now move the $+5$ away from the $x$ terms.", options: ["$-5$", "$+5$", "$\\div 5$"], answer: 0, notes: { 1: MOVE, 2: "The $5$ is added, not multiplying." } },
      { k: "sum", side: "L", text: "Put the $x$ terms together." },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $x$? Move it across, sign and all.", options: ["$\\div (-4)$", "$\\div 4$", "$\\times (-4)$"], answer: 0, notes: { 1: "The $-4$ multiplies $x$, sign and all.", 2: MOVE } },
      { k: "final", text: FINAL },
    ]),
  ]),
  ...inQuestion("Solve.\n$\\dfrac{3x}{x - 1} + \\dfrac{4}{x + 2} = 3$", [
    qIntro("x9-intro", at(Q9)),
    askAlg("x9-left", "Your turn. Multiply every term by $(x - 1)(x + 2)$. What is the left side, multiplied out?", at(Q9), {
      target: "3x²+10x−4", vars: ["x"],
      mistakes: [
        { p: P("3x²+10x+4"), say: "$4(x - 1)$ is $4x - 4$." },
        { p: P("3x²+x+8"), say: "Each top keeps the OTHER bottom. $3x$ keeps $(x + 2)$, and $4$ keeps $(x - 1)$." },
        { p: P("3x+4"), say: "Multiply every term by both brackets first." },
        ...plus(expandMistakes("3x", ["x", "2"]), "4x−4"), ...plus(expandMistakes("4", ["x", "−1"]), "3x²+6x"),
      ],
      form2: (_S, box) => lines("w", Q9(), row([box, op("e2", "="), A("r2", "3(x - 1)(x + 2)")])),
      walk: [{ say: "$3x$ keeps the other bottom, so $3x(x + 2)$.", tex: "3x(x + 2) + 4(x - 1)", show: lit("at", "bb") }, { say: "And $4$ keeps $(x - 1)$. Multiply out and collect.", show: lit("bt", "ab") }],
    }),
    askAlg("x9-right", "Now the right side, $3(x - 1)(x + 2)$, multiplied out.", S => { keys(S) }, {
      target: "3x²+3x−6", vars: ["x"], form: "expanded",
      mistakes: [{ p: P("x²+x−2"), say: "Multiply by the $3$ as well." }, { p: P("3x²+3x−2"), say: "The $3$ multiplies every term, the $-2$ too." }, { p: P("3x²+x−2"), say: "The $3$ multiplies every term." }],
      form2: (_S, box) => lines("w", row([A("l", "3x^2 + 10x - 4"), op("e2", "="), A("r2", "3(x - 1)(x + 2)")]), row([A("l2", "3x^2 + 10x - 4"), op("e3", "="), box])),
      walk: [{ say: "$(x - 1)(x + 2)$ is $x^2 + x - 2$.", tex: "3(x^2 + x - 2)", show: lit("r2") }, { say: "Then times $3$.", show: lit("e3") }],
    }),
    watch("x9-cancel", "The $3x^2$ is on both sides, so it cancels.", S => {
      alone(S)
      const st = S.time + 1.2
      S.vals.cn = 1; later(S, 2.6, S2 => { S2.vals.cn = 2 })
      S.eqFn = S2 => lines("w", row([atom("a1", "3x^2", { col: PINK, strike: st }), op("ap", "+"), A("a2", "10x - 4"), op("eq", "="), atom("b1", "3x^2", { col: PINK, strike: st + 0.3 }), op("bp", "+"), A("b2", "3x - 6")]), (S2.vals.cn ?? 1) > 1 ? row([A("c", "10x - 4"), op("e2", "="), A("d", "3x - 6")]) : row([A("wg1", "\\phantom{x}")]))
      look(S, ["eq"])
    }, 5.6),
    ...solve("x9s", parseEq("10x−4=3x−6"), [
      { k: "cross", id: "c", text: "Move the $3x$ across, to the other $x$ term.", options: ["$-3x$", "$+3x$", "$\\div 3x$"], answer: 0, notes: { 1: MOVE, 2: "The $3x$ is added, not multiplying." } },
      { k: "cross", id: "b", text: "Now move the $-4$ away from the $x$ terms.", options: ["$+4$", "$-4$", "$\\div 4$"], answer: 0, notes: { 1: MOVE, 2: "The $4$ is taken away, not multiplying." } },
      { k: "sum", side: "L", text: "Put the $x$ terms together." },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "What is multiplying $x$? Move it across.", options: ["$\\div 7$", "$\\times 7$", "$-7$"], answer: 0, notes: { 1: MOVE, 2: "The $7$ multiplies $x$." } },
      { k: "final", text: "So what is $x$? Type it as a fraction, with $\\div$." },
    ]),
  ]),
]

// ── 5. When x² stays ─────────────────────────────────────────────────────

const E10 = {
  s0: () => row([frac("f", A("t", "5x"), row([A("b1", "x", YELLOW), op("bs", "-", { col: YELLOW }), A("b2", "3", YELLOW)])), op("eq", "="), A("r1", "x"), op("rp", "+"), A("r2", "4")]),
  s1: (S?: Scene) => row([A("t", "5x"), op("eq", "="), BR("l1", "(", S), A("r1", "x"), op("rp", "+"), A("r2", "4"), BR("p1", ")", S), BR("l2", "(", S, YELLOW), A("b1", "x", YELLOW), op("bs", "-", { col: YELLOW }), A("b2", "3", YELLOW), BR("p2", ")", S, YELLOW)]),
}
const Q11 = () => row([F("a", "2", "x + 3", { bcol: YELLOW }), op("p", "+"), F("b", "5", "x - 2", { bcol: YELLOW }), op("eq", "="), A("r", "1")])
const Q12 = () => row([F("a", "2x + 1", "x + 4", { bcol: YELLOW }), op("p", "+"), A("f", "5"), op("eq", "="), A("r", "x")])
const sub104 = () => row([A("s", "x = \\dfrac{6 \\pm \\sqrt{104}}{2}")])
const sub93 = () => row([A("s", "x = \\dfrac{3 \\pm \\sqrt{93}}{2}")])

const QUAD: Beat[] = [
  watch("xq-stay", "Sometimes the $x^2$ does not cancel. Then it is a quadratic. Get $0$ on one side, then factorise or use the formula.", S => {
    alone(S); cascade(S, "w", [row([A("a", "x^2 - 5x + 6"), op("e", "="), A("z", "0")]), row([A("b", "(x - 2)(x - 3)"), op("e2", "="), A("z2", "0")])], 1.8)
  }, 6.6),
  ...inQuestion("Solve.\n$\\dfrac{5x}{x - 3} = x + 4$", [
    qIntro("x10-intro", at(E10.s0)),
    crossBeat("x10-move", "Drag the bottom over the $=$.", at(E10.s0), {
      ids: ["b1", "bs", "b2"], label: "x - 3", options: BOTTOM_OPTS("x - 3"), answer: 0,
      notes: { 1: "The bottom divides, so across it multiplies.", 2: MOVE },
      then: landed(E10.s1),
    }),
    askAlg("x10-exp", "Multiply out $(x + 4)(x - 3)$.", at(E10.s1), {
      target: "x²+x−12", vars: ["x"], form: "expanded",
      mistakes: twoBracketMistakes(["x", "4"], ["x", "−3"]),
      form2: (_S, box) => lines("w", E10.s1(), row([A("lt", "5x"), op("e2", "="), box])),
      walk: [{ say: "Four parts. $x \\times x$, $x \\times (-3)$, $4 \\times x$, $4 \\times (-3)$.", show: lit("r1", "r2", "b1", "b2") }, { say: "Collect the like terms.", show: lit("e2") }],
    }),
    askAlg("x10-zero", "Move the $5x$ across, so the other side is $0$. What is the quadratic?", S => { keys(S) }, {
      target: "x²−4x−12", vars: ["x"], also: ["−x²+4x+12"],
      mistakes: [{ p: P("x²+6x−12"), say: "Moving across, $5x$ becomes $-5x$. So $x - 5x$." }, { p: P("x²−4x+12"), say: "The $-12$ stays where it is. Only the $5x$ moves." }],
      form2: (_S, box) => lines("w", row([A("lt", "5x"), op("e2", "="), A("q", "x^2 + x - 12")]), row([box, op("e3", "="), A("z", "0")])),
      walk: [{ say: "The $5x$ moves across and becomes $-5x$.", show: lit("lt") }, { say: "$x - 5x$ is $-4x$.", show: lit("q") }],
    }),
    askAlg("x10-fac", "That earns two marks. Now factorise it.", S => { keys(S) }, {
      target: "(x−6)(x+2)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", row([A("q", "x^2 - 4x - 12"), op("e3", "="), A("z", "0")]), row([box, op("e4", "="), A("z2", "0")])),
      walk: [{ say: "Two numbers that multiply to make $-12$.", show: lit("q") }, { say: "And add to make $-4$.", show: lit("q") }],
    }),
    askRoots("x10-ans", "So what are the two answers?", S => { keys(S) }, {
      roots: [6, -2],
      why: { "6": "$x - 6 = 0$ means $x = 6$.", "-2": "$x + 2 = 0$ means $x = -2$." },
      above: () => row([...twoBr("q", ["x", "−6"], ["x", "+2"]), op("qe", "="), atom("qz", "0")]),
      walk: [{ say: "Put the first bracket equal to $0$.", show: lit("ql1", "qa0", "qas1", "qa1", "qr1") }, { say: "Then the second.", show: lit("ql2", "qb0", "qbs1", "qb1", "qr2") }],
    }),
  ]),
  ...inQuestion("(d) Solve $\\dfrac{2}{x + 3} + \\dfrac{5}{x - 2} = 1$.\nShow all your working and give your answers correct to 2 decimal places.", [
    qIntro("x11-intro", at(Q11)),
    askAlg("x11-left", "Multiply every term by $(x + 3)(x - 2)$. What is the left side, collected?", at(Q11), {
      target: "7x+11", vars: ["x"],
      mistakes: [
        { p: P("7x−4"), say: "Each top keeps the OTHER bottom. The $2$ keeps $(x - 2)$, and the $5$ keeps $(x + 3)$." },
        { p: P("7x+19"), say: "$2(x - 2)$ is $2x - 4$." },
        { p: P("7x+1"), say: "$5(x + 3)$ is $5x + 15$." },
        { p: P("7"), say: "Multiply every term by both brackets first." },
        ...plus(expandMistakes("2", ["x", "−2"]), "5x+15"), ...plus(expandMistakes("5", ["x", "3"]), "2x−4"),
      ],
      form2: (_S, box) => lines("w", Q11(), row([box, op("e2", "="), A("r2", "(x + 3)(x - 2)")])),
      walk: [{ say: "The $2$ keeps the other bottom, $(x - 2)$.", tex: "2(x - 2) + 5(x + 3)", show: lit("at", "bb") }, { say: "And the $5$ keeps $(x + 3)$. Multiply out and collect.", show: lit("bt", "ab") }],
    }),
    askAlg("x11-zero", "Multiply out the right side, then get $0$ on one side. What is the quadratic?", S => { keys(S) }, {
      target: "x²−6x−17", vars: ["x"], also: ["−x²+6x+17"],
      mistakes: [
        { p: P("x²+8x+5"), say: "Moving across changes the signs. $+7x$ becomes $-7x$, and $+11$ becomes $-11$." },
        { p: P("x²−6x+5"), say: "The $+11$ becomes $-11$ when it moves. So $-6 - 11$." },
        { p: P("x²+x−6"), say: "That's the right side. Now move the $7x + 11$ across too." },
        { p: P("x²−6x−5"), say: "$(x + 3)(x - 2)$ ends with $3 \\times (-2) = -6$. Then $-6 - 11$." },
      ],
      form2: (_S, box) => lines("w", row([A("l", "7x + 11"), op("e2", "="), A("r2", "(x + 3)(x - 2)")]), row([box, op("e3", "="), A("z", "0")])),
      walk: [{ say: "$(x + 3)(x - 2)$ is $x^2 + x - 6$.", tex: "7x + 11 = x^2 + x - 6", show: lit("r2") }, { say: "Move the $7x$ and the $11$ across. Each changes sign.", show: lit("l") }],
    }),
    discAsk("x11-disc", "That earns four marks. It does not factorise, so use the formula. First $b^2 - 4ac$.", S => { keys(S) }, {
      a: 1, b: -6, c: -17,
      form: (_S, box) => lines("w", abcRow("q", "", "−6", "−17"), row([A("d", "b^2 - 4ac"), op("de", "="), box])),
      walk: [{ say: "$a = 1$, $b = -6$ and $c = -17$.", tex: "(-6)^2 - 4 \\times 1 \\times (-17)", show: lit("qa", "qb", "qs2", "qc") }, { say: "$-4 \\times 1 \\times (-17)$ is positive.", show: lit("qc") }],
    }),
    formulaAsk("x11-plus", "The $+$ answer, to 2 decimal places.", S => { keys(S) }, {
      a: 1, b: -6, c: -17, sign: 1,
      form: (_S, box) => lines("w", sub104(), row([A("xl", "x"), op("xe", "="), box])),
      walk: [{ say: "$(6 + \\sqrt{104})$ in brackets.", show: lit("s") }, { say: "Then divide by $2$.", show: lit("xe") }],
    }),
    formulaAsk("x11-minus", "And the $-$ answer.", S => { keys(S) }, {
      a: 1, b: -6, c: -17, sign: -1,
      form: (_S, box) => lines("w", sub104(), row([A("xl", "x"), op("xe", "="), box])),
      walk: [{ say: "$(6 - \\sqrt{104})$ in brackets.", show: lit("s") }, { say: "Then divide by $2$.", show: lit("xe") }],
    }),
  ]),
  ...inQuestion("Solve the equation.\n$\\dfrac{2x + 1}{x + 4} + 5 = x$\nYou must show all your working and give your answers correct to 2 decimal places.", [
    qIntro("x12-intro", at(Q12)),
    watch("x12-ways", "There are two ways to start. Multiply every term by $(x + 4)$, or move the $5$ across first. Both are right.", S => {
      alone(S); cascade(S, "w", [Q12(), row([A("w1", "2x + 1 + 5(x + 4)", BLUE), op("e1", "="), A("w2", "x(x + 4)", BLUE)]), row([A("w3", "2x + 1", PINK), op("e2", "="), A("w4", "(x - 5)(x + 4)", PINK)])], 1.6, 1.8)
    }, 7.4),
    askAlg("x12-quad", "Your turn. Get it to a quadratic, with $0$ on one side. What is the quadratic?", at(Q12), {
      target: "x²−3x−21", vars: ["x"], also: ["−x²+3x+21"],
      mistakes: [
        { p: P("x²+2x−6"), say: "The $5$ is a term too. It is multiplied by $(x + 4)$." },
        { p: P("x²−3x−1"), say: "$5(x + 4)$ is $5x + 20$. The $20$ moves across too." },
        { p: P("x²−3x+21"), say: "Moving across changes the signs. $+1$ and $+20$ become $-1$ and $-20$." },
        { p: P("x²+11x+21"), say: "Moving across changes the signs. $+2x$ and $+5x$ become $-2x$ and $-5x$." },
      ],
      notes: t => (/x/.test(t) && !/²/.test(t) ? "The $x$ on the right is multiplied by $(x + 4)$ too. That makes an $x^2$." : undefined),
      form2: (_S, box) => lines("w", Q12(), row([box, op("e2", "="), A("z", "0")])),
      walk: [{ say: "Multiply every term by $(x + 4)$.", tex: "2x + 1 + 5(x + 4) = x(x + 4)", show: lit("ab") }, { say: "Multiply out, then move everything to the side with $x^2$.", show: lit("e2") }],
    }),
    discAsk("x12-disc", "That earns three marks. Now $b^2 - 4ac$.", S => { keys(S) }, {
      a: 1, b: -3, c: -21,
      form: (_S, box) => lines("w", abcRow("q", "", "−3", "−21"), row([A("d", "b^2 - 4ac"), op("de", "="), box])),
      walk: [{ say: "$a = 1$, $b = -3$ and $c = -21$.", tex: "(-3)^2 - 4 \\times 1 \\times (-21)", show: lit("qa", "qb", "qs2", "qc") }, { say: "$-4 \\times 1 \\times (-21)$ is positive.", show: lit("qc") }],
    }),
    formulaAsk("x12-plus", "The $+$ answer, to 2 decimal places.", S => { keys(S) }, {
      a: 1, b: -3, c: -21, sign: 1,
      form: (_S, box) => lines("w", sub93(), row([A("xl", "x"), op("xe", "="), box])),
      walk: [{ say: "$(3 + \\sqrt{93})$ in brackets.", show: lit("s") }, { say: "Then divide by $2$.", show: lit("xe") }],
    }),
    formulaAsk("x12-minus", "And the $-$ answer.", S => { keys(S) }, {
      a: 1, b: -3, c: -21, sign: -1,
      form: (_S, box) => lines("w", sub93(), row([A("xl", "x"), op("xe", "="), box])),
      walk: [{ say: "$(3 - \\sqrt{93})$ in brackets.", show: lit("s") }, { say: "Then divide by $2$.", show: lit("xe") }],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, clear the fractions first, then solve as usual.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "A number on the bottom divides the whole top. It moves across as a times.",
          "With two fractions, multiply every term by a number both bottoms go into, the right side too.",
          "With $x$ on the bottom, the whole bottom moves across and multiplies the other side, in a bracket.",
          "With $x$ on two bottoms, multiply every term by both bottoms. Each top keeps the other bottom.",
          "If $x^2$ is left, get $0$ on one side, then factorise or use the formula.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...NUMBOT, ...TWO, ...XBOT, ...XTWO, ...QUAD, ...END]

const PARTS: [string, string][] = [
  ["x1-intro", "A number on the bottom"],
  ["tf-every", "Two fractions"],
  ["xb-move", "x on the bottom"],
  ["x8-intro", "x on two bottoms"],
  ["xq-stay", "When x² stays"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
