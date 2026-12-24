/**
 * Algebraic fractions (2.3), on the number board.
 *
 * Every step is the number fraction step first, then the same with letters.
 * Simplifying: cancel a factor on the top and the bottom (6/8 = 3/4, then
 * 6x/9x²); never a term ((x + 3)/(x + 5) is not 3/5: try x = 1); so
 * factorise the top and the bottom, tap the bracket in both, cancel it.
 * Multiplying: tops times tops, bottoms times bottoms, cancel first.
 * Dividing: turn the second fraction upside down. Adding: make the bottoms
 * the same, multiply each whole top; with brackets on the bottom the common
 * bottom is the brackets multiplied, and a minus goes to every term of the
 * top after it.
 *
 * Every typed answer is diagnosed: a fraction that still cancels is kept as
 * a line (cancel it next); a ÷ missing its brackets is named; the usual
 * slips (terms cancelled, bottoms added, a top not multiplied all through,
 * the minus not taken to both terms) each have their note.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w24_11 Q24 (2x − 1)/(2x); w23_11 Q21(c) 2c/(2c + 3); s23_22 Q2(c) mn²/6;
 * s19_22 Q5(a)(ii) (b + 3)/3; s22_11 Q13(b) 17b/9; w23_12 Q19
 * (9x + 2)/16; s19_22 Q5(a)(i) 7a/12b; w21_11 Q23(b)
 * (5x + 7)/((x − 4)(x + 5)); s23_21 Q6(d) (2x + 7)/((x − 1)(2x + 1)).
 *
 * Colours: what cancels pink (and struck), the common bottom yellow, the
 * number each top is multiplied by blue; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, GREEN, resetBeat, later, c } from "./scene"
import { type Beat, look, lit, watch, room, askAlg, stack, inQuestion, qIntro, withSay, tapAtoms } from "./kit"
import { lineOf } from "./algrow"
import { P, add, expandMistakes, type Mistake } from "./poly"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
/** A fraction of two tex pieces (or nodes). */
const F = (id: string, t: string | ENode, b: string | ENode, o: { tcol?: string; bcol?: string } = {}): ENode =>
  frac(id, typeof t === "string" ? atom(`${id}t`, t, { col: o.tcol }) : t, typeof b === "string" ? atom(`${id}b`, b, { col: o.bcol }) : b)
const FOPS = ["x²", "÷"]
/** Lines written one after another (room for all of them kept from the start). */
function cascade(S: Scene, id: string, rs: ENode[], at = 1.4, gap = 1.6) {
  S.vals.cn = 1
  S.eqFn = S2 => lines(id, ...rs.map((r, i) => (i < (S2.vals.cn ?? 1) ? r : row([atom(`${id}g${i}`, "\\phantom{x}")]))))
  rs.slice(1).forEach((_, i) => later(S, at + i * gap, S2 => { S2.vals.cn = i + 2 }))
}
/** Mistakes in one part of a sum, the rest right. */
const plus = (ms: Mistake[], rest: string): Mistake[] => ms.map(m => ({ p: add(m.p, P(rest)), say: m.say }))
/** Factors in a row, some struck out (they cancel) at `at` seconds into the beat. */
const factorsRow = (S: Scene, p: string, fs: string[], struck: number[], at = 1.6): ENode =>
  row(fs.flatMap((f, i) => [...(i ? [op(`${p}x${i}`, "\\times")] : []), atom(`${p}${i}`, f, struck.includes(i) ? { col: PINK, strike: S.time + at } : {})]))

// ── 1. Simplifying ───────────────────────────────────────────────────────

const X1F = () => F("f", "(2x - 1)(x + 3)", "2x(x + 3)")

const SIMPLIFY: Beat[] = [
  watch("as-num", "To simplify a fraction, cancel a factor that is on the top and the bottom. $\\dfrac{6}{8}$ is $\\dfrac{2 \\times 3}{2 \\times 4}$, so it is $\\dfrac{3}{4}$.", S => {
    alone(S)
    S.eqFn = () => row([F("a", "6", "8"), op("e", "="), frac("b", factorsRow(S, "bt", ["2", "3"], [0]), factorsRow(S, "bb", ["2", "4"], [0])), op("e2", "="), F("c", "3", "4")])
    look(S, ["eq"])
  }, 7.4),
  watch("as-alg", "Letters cancel the same way. $\\dfrac{6x}{9x^2}$ has a $3$ and an $x$ on the top and the bottom, so it is $\\dfrac{2}{3x}$.", S => {
    alone(S)
    // (pieces of its own: this is another fraction, not the last one changing)
    S.eqFn = () => row([F("p", "6x", "9x^2"), op("pe", "="), frac("r", factorsRow(S, "rt", ["3", "2", "x"], [0, 2]), factorsRow(S, "rb", ["3", "3", "x", "x"], [0, 2])), op("pe2", "="), F("s", "2", "3x")])
    look(S, ["eq"])
  }, 7.4),
  askAlg("as-a1", "Your turn. Simplify $\\dfrac{10y^2}{15y}$.", S => { keys(S) }, {
    target: "2y÷3", vars: ["y"], algOps: FOPS, form: "fraction",
    slips: [
      { v: "2÷3", say: "A $y$ is left on the top. $y^2 \\div y$ is $y$." },
      { v: "2y²÷3", say: "Cancel a $y$ from the top and the bottom too." },
      { v: "3÷(2y)", say: "That's upside down. The $10y^2$ is on the top." },
    ],
    form2: (_S, box) => row([F("q", "10y^2", "15y"), op("e", "="), box]),
    walk: [
      { say: "$5$ goes into $10$ and $15$.", show: lit("qt", "qb") },
      { say: "And one $y$ is on the top and the bottom.", show: lit("qt", "qb") },
    ],
  }),
  watch("as-terms", "You can only cancel factors, never terms. $\\dfrac{x + 3}{x + 5}$ is not $\\dfrac{3}{5}$.", S => {
    alone(S); lineOf(F("a", "x + 3", "x + 5"), op("ne", "\\neq", { col: PINK }), F("b", "3", "5", { tcol: PINK, bcol: PINK }))(S)
  }, 5.6),
  watch("as-try", "Try $x = 1$. $\\dfrac{1 + 3}{1 + 5}$ is $\\dfrac{4}{6}$, which is not $\\dfrac{3}{5}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "x + 3", "x + 5")]), row([F("b", `${c(BLUE, "1")} + 3`, `${c(BLUE, "1")} + 5`), op("e", "="), F("d", "4", "6"), op("ne", "\\neq", { col: PINK }), F("f", "3", "5")])], 1.6); look(S, ["eq"])
  }, 6.4),
  watch("as-fac", "So factorise the top and the bottom first. $\\dfrac{x^2 - 9}{x^2 + 3x}$ is $\\dfrac{(x + 3)(x - 3)}{x(x + 3)}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "x^2 - 9", "x^2 + 3x")]), row([op("e", "="), frac("f", row([atom("t1", "(x + 3)"), atom("t2", "(x - 3)")]), row([atom("b1", "x"), atom("b2", "(x + 3)")]))])], 1.8); look(S, ["eq"])
  }, 6.4),
  tapAtoms("as-tap", "Tap a bracket that is on the top and the bottom.", S => {
    alone(S); S.eqFn = () => lines("w", row([F("a", "x^2 - 9", "x^2 + 3x")]), row([op("e", "="), frac("f", row([atom("t1", "(x + 3)"), atom("t2", "(x - 3)")]), row([atom("b1", "x"), atom("b2", "(x + 3)")]))]))
  }, {
    taps: ["t1", "t2", "b1", "b2"], right: ["t1", "b2"],
    notes: { t2: "$(x - 3)$ is only on the top.", b1: "$x$ is only on the bottom." },
  }),
  watch("as-cancel", "Cancel it from the top and the bottom. $\\dfrac{x^2 - 9}{x^2 + 3x} = \\dfrac{x - 3}{x}$.", S => {
    alone(S)
    const st = S.time + 0.8
    S.eqFn = () => lines("w", row([F("a", "x^2 - 9", "x^2 + 3x")]), row([op("e", "="), frac("f", row([atom("t1", "(x + 3)", { col: PINK, strike: st }), atom("t2", "(x - 3)")]), row([atom("b1", "x"), atom("b2", "(x + 3)", { col: PINK, strike: st })])), op("e2", "="), F("r", "x - 3", "x", { tcol: GREEN, bcol: GREEN })]))
    look(S, ["eq"])
  }, 6),
  ...inQuestion("Simplify.\n$\\dfrac{2x^2 + 5x - 3}{2x^2 + 6x}$", [
    qIntro("x1-intro", S => { keys(S); lineOf(F("q", "2x^2 + 5x - 3", "2x^2 + 6x"))(S) }),
    askAlg("x1-top", "Factorise the top, $2x^2 + 5x - 3$.", S => { keys(S) }, {
      target: "(2x−1)(x+3)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", row([F("q", "2x^2 + 5x - 3", "2x^2 + 6x")]), row([atom("tl", "\\text{top}"), op("te", "="), box])),
      walk: [
        { say: "$2 \\times (-3) = -6$. Two numbers that multiply to $-6$ and add to $5$.", show: lit("qt") },
        { say: "$6$ and $-1$. Split the middle, then factorise in pairs.", tex: "2x^2 + 6x - x - 3", show: lit("qt") },
      ],
    }),
    askAlg("x1-bot", "Now factorise the bottom, $2x^2 + 6x$.", S => { keys(S) }, {
      target: "2x(x+3)", vars: ["x"], form: "factorised",
      form2: (_S, box) => lines("w", row([F("q", "2x^2 + 5x - 3", "2x^2 + 6x")]), row([atom("bl", "\\text{bottom}"), op("be", "="), box])),
      walk: [
        { say: "$2$ and $x$ go into both terms.", show: lit("qb") },
        { say: "Take out $2x$.", show: lit("be") },
      ],
    }),
    askAlg("x1-ans", "Each of those earns a mark. Now cancel the bracket on the top and the bottom.", S => { keys(S) }, {
      target: "(2x−1)÷(2x)", vars: ["x"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "(5x−3)÷(6x)", say: "$2x^2$ is a term, not a factor, so it can't cancel. Use the brackets." },
        { v: "(2x−1)÷2", say: "Only $(x + 3)$ cancels. The bottom keeps $2x$." },
        { v: "(2x−1)÷x", say: "Only $(x + 3)$ cancels. The bottom keeps $2x$." },
      ],
      form2: (_S, box) => lines("w", row([F("q", "2x^2 + 5x - 3", "2x^2 + 6x")]), row([op("e", "="), X1F(), op("e2", "="), box])),
      walk: [
        { say: "$(x + 3)$ is on the top and the bottom.", show: lit("ft", "fb") },
        { say: "What is left on the top, over what is left on the bottom.", show: lit("e2") },
      ],
    }),
  ]),
  ...inQuestion("(c) Simplify $\\dfrac{2c^2 - 8c}{2c^2 - 5c - 12}$.", [
    qIntro("x2-intro", S => { keys(S); lineOf(F("q", "2c^2 - 8c", "2c^2 - 5c - 12"))(S) }),
    askAlg("x2-ask", "Factorise the top and the bottom, then cancel. Each line you write stays.", S => { keys(S) }, {
      target: "2c÷(2c+3)", vars: ["c"], algOps: FOPS, form: "fraction",
      slips: [{ v: "(−8c)÷(−5c−12)", say: "$2c^2$ is a term, not a factor, so it can't cancel. Factorise first." }],
      form2: (_S, box) => lines("w", row([F("q", "2c^2 - 8c", "2c^2 - 5c - 12")]), row([op("e", "="), box])),
      walk: [
        { say: "The top is $2c(c - 4)$.", tex: "2c^2 - 8c = 2c(c - 4)", show: lit("qt") },
        { say: "The bottom is $(2c + 3)(c - 4)$. Then cancel.", tex: "2c^2 - 5c - 12 = (2c + 3)(c - 4)", show: lit("qb") },
      ],
    }),
  ]),
]

// ── 2. Multiplying and dividing ──────────────────────────────────────────

const MULDIV: Beat[] = [
  watch("am-rule", "To multiply fractions, multiply the tops and multiply the bottoms. $\\dfrac{2}{3} \\times \\dfrac{5}{7} = \\dfrac{10}{21}$.", S => {
    alone(S); lineOf(F("a", "2", "3", { tcol: BLUE, bcol: YELLOW }), op("x", "\\times"), F("b", "5", "7", { tcol: BLUE, bcol: YELLOW }), op("e", "="), F("c", "10", "21", { tcol: BLUE, bcol: YELLOW }))(S)
  }, 6.4),
  watch("am-first", "Letters work the same. $\\dfrac{4x}{9} \\times \\dfrac{3}{2x}$ is $\\dfrac{12x}{18x}$. Then $6x$ cancels, so it is $\\dfrac{2}{3}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "4x", "9"), op("x", "\\times"), F("b", "3", "2x")]), row([op("e", "="), F("c", "12x", "18x", { tcol: BLUE, bcol: YELLOW }), op("e2", "="), F("d", "2", "3", { tcol: GREEN, bcol: GREEN })])], 2); look(S, ["eq"])
  }, 7.6),
  ...inQuestion("(c) Write $\\dfrac{3m^2n}{10} \\times \\dfrac{5n}{9m}$ as a single fraction in its simplest form.", [
    qIntro("x3-intro", S => { keys(S); lineOf(F("q1", "3m^2n", "10"), op("qx", "\\times"), F("q2", "5n", "9m"))(S) }),
    askAlg("x3-ask", "Multiply the tops and the bottoms, then cancel. Each line you write stays.", S => { keys(S) }, {
      target: "mn²÷6", vars: ["m", "n"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "m²n²÷6", say: "The $m$ on the bottom cancels one $m$ on the top." },
        { v: "mn÷6", say: "$n \\times n$ is $n^2$." },
        { v: "m²n÷6", say: "$n \\times n$ is $n^2$, and the $m$ on the bottom cancels one $m$ on the top." },
      ],
      form2: (_S, box) => lines("w", row([F("q1", "3m^2n", "10"), op("qx", "\\times"), F("q2", "5n", "9m")]), row([op("e", "="), box])),
      walk: [
        { say: "The tops make $15m^2n^2$ and the bottoms make $90m$.", tex: "\\dfrac{15m^2n^2}{90m}", show: lit("q1t", "q2t") },
        { say: "$15$ goes into $15$ and $90$, and one $m$ cancels.", show: lit("q1b", "q2b") },
      ],
    }),
  ]),
  watch("am-div", "To divide, turn the second fraction upside down and multiply. $\\dfrac{x}{4} \\div \\dfrac{x^2}{6} = \\dfrac{x}{4} \\times \\dfrac{6}{x^2}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "x", "4"), op("d", "\\div"), F("b", "x^2", "6", { tcol: PINK, bcol: PINK })]), row([op("e", "="), F("c", "x", "4"), op("x", "\\times"), F("f", "6", "x^2", { tcol: PINK, bcol: PINK })])], 1.8); look(S, ["eq"])
  }, 6.8),
  watch("am-div2", "Then multiply and cancel. $\\dfrac{6x}{4x^2}$ is $\\dfrac{3}{2x}$.", S => {
    alone(S); S.eqFn = () => lines("w", row([F("a", "x", "4"), op("d", "\\div"), F("b", "x^2", "6")]), row([op("e", "="), F("c", "x", "4"), op("x", "\\times"), F("f", "6", "x^2")]), row([op("e2", "="), F("g", "6x", "4x^2"), op("e3", "="), F("h", "3", "2x", { tcol: GREEN, bcol: GREEN })])); look(S, ["eq"])
  }, 5.8),
  askAlg("am-a1", "Your turn. Work out $\\dfrac{a}{6} \\div \\dfrac{a^2}{9}$.", S => { keys(S) }, {
    target: "3÷(2a)", vars: ["a"], algOps: FOPS, form: "fraction",
    slips: [
      { v: "a³÷54", say: "To divide, turn the second fraction upside down, then multiply." },
      { v: "2a÷3", say: "Turn the second fraction upside down, not the first." },
    ],
    form2: (_S, box) => row([F("q1", "a", "6"), op("qd", "\\div"), F("q2", "a^2", "9"), op("e", "="), box]),
    walk: [
      { say: "Turn $\\dfrac{a^2}{9}$ upside down and multiply.", tex: "\\dfrac{a}{6} \\times \\dfrac{9}{a^2}", show: lit("q2t", "q2b") },
      { say: "That makes $\\dfrac{9a}{6a^2}$. Cancel $3$ and an $a$.", show: lit("e") },
    ],
  }),
  ...inQuestion("Express as a single fraction, in its simplest form.\n(ii) $\\dfrac{b^2 - 9}{6} \\times \\dfrac{2}{b - 3}$", [
    qIntro("x4-intro", S => { keys(S); lineOf(F("q1", "b^2 - 9", "6"), op("qx", "\\times"), F("q2", "2", "b - 3"))(S) }),
    askAlg("x4-ask", "$b^2 - 9$ is a square take away a square. Factorise it, then cancel.", S => { keys(S) }, {
      target: "(b+3)÷3", vars: ["b"], algOps: FOPS, form: "fraction",
      slips: [{ v: "(b−3)÷3", say: "$(b - 3)$ cancels with the bottom. $(b + 3)$ is what is left." }],
      form2: (_S, box) => lines("w", row([F("q1", "b^2 - 9", "6"), op("qx", "\\times"), F("q2", "2", "b - 3")]), row([op("e", "="), box])),
      walk: [
        { say: "$b^2 - 9$ is $(b + 3)(b - 3)$. That alone earns a mark.", tex: "\\dfrac{(b + 3)(b - 3)}{6} \\times \\dfrac{2}{b - 3}", show: lit("q1t") },
        { say: "$(b - 3)$ cancels, and $2$ goes into $2$ and $6$.", show: lit("q2b") },
      ],
    }),
  ]),
]

// ── 3. Adding and taking away ────────────────────────────────────────────

const ADD: Beat[] = [
  watch("aa-num", "Fractions add when their bottoms are the same. $\\dfrac{1}{3} + \\dfrac{1}{9} = \\dfrac{3}{9} + \\dfrac{1}{9} = \\dfrac{4}{9}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "1", "3"), op("p", "+"), F("b", "1", "9")]), row([op("e", "="), F("c", `${c(BLUE, "3")}`, "9", { bcol: YELLOW }), op("p2", "+"), F("d", "1", "9", { bcol: YELLOW }), op("e2", "="), F("f", "4", "9")])], 1.8); look(S, ["eq"])
  }, 7),
  watch("aa-alg", "Letters on the top work the same. $\\dfrac{2x}{3} + \\dfrac{x}{9} = \\dfrac{6x}{9} + \\dfrac{x}{9} = \\dfrac{7x}{9}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "2x", "3"), op("p", "+"), F("b", "x", "9")]), row([op("e", "="), F("c", `${c(BLUE, "6x")}`, "9", { bcol: YELLOW }), op("p2", "+"), F("d", "x", "9", { bcol: YELLOW }), op("e2", "="), F("f", "7x", "9")])], 1.8); look(S, ["eq"])
  }, 7),
  watch("aa-never", "Never add the bottoms. $\\dfrac{2x}{3} + \\dfrac{x}{9}$ is not $\\dfrac{3x}{12}$.", S => {
    alone(S); lineOf(F("a", "2x", "3"), op("p", "+"), F("b", "x", "9"), op("ne", "\\neq", { col: PINK }), F("c", "3x", "12", { tcol: PINK, bcol: PINK }))(S)
  }, 5.4),
  ...inQuestion("(b) Write as a single fraction in its simplest form.\n$\\dfrac{4b}{3} + \\dfrac{5b}{9}$", [
    qIntro("x5-intro", S => { keys(S); lineOf(F("q1", "4b", "3"), op("qp", "+"), F("q2", "5b", "9"))(S) }),
    askAlg("x5-ask", "Make the bottoms the same first.", S => { keys(S) }, {
      target: "17b÷9", vars: ["b"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "9b÷12", say: "Don't add the bottoms. Make them the same first, $9$." },
        { v: "b", say: "$\\dfrac{4b}{3}$ is $\\dfrac{12b}{9}$. Multiply its top by $3$ as well." },
      ],
      form2: (_S, box) => row([F("q1", "4b", "3"), op("qp", "+"), F("q2", "5b", "9"), op("e", "="), box]),
      walk: [
        { say: "$9$ works for both bottoms. $\\dfrac{4b}{3}$ is $\\dfrac{12b}{9}$.", tex: "\\dfrac{12b}{9} + \\dfrac{5b}{9}", show: lit("q1b", "q2b") },
        { say: "Now add the tops.", show: lit("q1t", "q2t") },
      ],
    }),
  ]),
  watch("aa-top", "When a top has two terms, multiply all of it. $\\dfrac{x + 1}{4}$ with $8$ on the bottom is $\\dfrac{2(x + 1)}{8}$, which is $\\dfrac{2x + 2}{8}$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "x + 1", "4")]), row([op("e", "="), F("b", `${c(BLUE, "2")}(x + 1)`, "8", { bcol: YELLOW }), op("e2", "="), F("d", "2x + 2", "8", { bcol: YELLOW })])], 1.8); look(S, ["eq"])
  }, 7.6),
  ...inQuestion("Express as a single fraction in its simplest form.\n$\\dfrac{x + 1}{8} + \\dfrac{3x}{4} - \\dfrac{5x}{16}$", [
    qIntro("x6-intro", S => { keys(S); lineOf(F("q1", "x + 1", "8"), op("qp", "+"), F("q2", "3x", "4"), op("qm", "-"), F("q3", "5x", "16"))(S) }),
    askAlg("x6-ask", "Use $16$ for the bottom. Multiply each whole top.", S => { keys(S) }, {
      target: "(9x+2)÷16", vars: ["x"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "(9x+1)÷16", say: "$\\dfrac{x + 1}{8}$ is $\\dfrac{2(x + 1)}{16}$. The $2$ multiplies both terms, so $2x + 2$." },
        { v: "(8x+1)÷16", say: "Multiply the top of $\\dfrac{x + 1}{8}$ by $2$ as well." },
        { v: "(−x+2)÷16", say: "$\\dfrac{3x}{4}$ is $\\dfrac{12x}{16}$. Multiply its top by $4$." },
        { v: "(x+1+3x−5x)÷28", say: "Don't add the bottoms. Make them all $16$." },
      ],
      form2: (_S, box) => lines("w", row([F("q1", "x + 1", "8"), op("qp", "+"), F("q2", "3x", "4"), op("qm", "-"), F("q3", "5x", "16")]), row([op("e", "="), box])),
      walk: [
        { say: "With $16$ on the bottom, the tops are $2(x + 1)$, $4 \\times 3x$ and $5x$.", tex: "\\dfrac{2(x + 1) + 12x - 5x}{16}", show: lit("q1b", "q2b", "q3b") },
        { say: "Expand and collect the like terms on the top.", show: lit("e") },
      ],
    }),
  ]),
  watch("aa-letter", "Letters can be on the bottom too. For $\\dfrac{1}{2a}$ and $\\dfrac{1}{3a}$, the smallest bottom both go into is $6a$.", S => {
    alone(S); cascade(S, "w", [row([F("a", "1", "2a"), op("p", "+"), F("b", "1", "3a")]), row([op("e", "="), F("c", `${c(BLUE, "3")}`, "6a", { bcol: YELLOW }), op("p2", "+"), F("d", `${c(BLUE, "2")}`, "6a", { bcol: YELLOW }), op("e2", "="), F("f", "5", "6a")])], 1.8); look(S, ["eq"])
  }, 7.2),
  ...inQuestion("Express as a single fraction, in its simplest form.\n(i) $\\dfrac{3a}{4b} - \\dfrac{a}{6b}$", [
    qIntro("x7-intro", S => { keys(S); lineOf(F("q1", "3a", "4b"), op("qm", "-"), F("q2", "a", "6b"))(S) }),
    askAlg("x7-ask", "What is the smallest bottom that $4b$ and $6b$ both go into?", S => { keys(S) }, {
      target: "7a÷(12b)", vars: ["a", "b"], algOps: FOPS, form: "fraction",
      slips: [
        { v: "2a÷(2b)", say: "Don't take away the bottoms. Make them the same first." },
        { v: "11a÷(12b)", say: "It is a take away. $9a - 2a$." },
      ],
      form2: (_S, box) => row([F("q1", "3a", "4b"), op("qm", "-"), F("q2", "a", "6b"), op("e", "="), box]),
      walk: [
        { say: "$12b$ works. $\\dfrac{3a}{4b}$ is $\\dfrac{9a}{12b}$, and $\\dfrac{a}{6b}$ is $\\dfrac{2a}{12b}$.", tex: "\\dfrac{9a}{12b} - \\dfrac{2a}{12b}", show: lit("q1b", "q2b") },
        { say: "Now take away the tops.", show: lit("q1t", "q2t") },
      ],
    }),
  ]),
]

// ── 4. Brackets on the bottom ────────────────────────────────────────────

const D1 = () => row([F("a", "2", "x - 1"), op("p", "+"), F("b", "3", "x + 2")])
const D1T = () => frac("t", row([atom("t1", `2${c(BLUE, "(x + 2)")}`), op("tp", "+"), atom("t2", `3${c(BLUE, "(x - 1)")}`)]), row([atom("tb", "(x - 1)(x + 2)", { col: YELLOW })]))
const D2 = () => row([F("a", "2", "x - 1"), op("m", "-"), F("b", "3", "x + 2")])
const X8 = () => row([F("q1", "3", "x - 4"), op("qp", "+"), F("q2", "2", "x + 5")])
const X9 = () => row([F("q1", "3", "x - 1"), op("qm", "-"), F("q2", "4", "2x + 1")])

const BRACKETS: Beat[] = [
  watch("ab-common", "With brackets on the bottom, multiply the two bottoms. That is the common bottom.", S => {
    alone(S); cascade(S, "w", [D1(), row([atom("cb", "\\text{common bottom} = (x - 1)(x + 2)", { col: YELLOW })])], 1.6); look(S, ["eq"])
  }, 6),
  watch("ab-tops", "Each top is multiplied by the other fraction's bottom.", S => {
    alone(S); cascade(S, "w", [D1(), row([op("e", "="), D1T()])], 1.4); look(S, ["eq"])
  }, 5.6),
  watch("ab-expand", "Then expand the top and collect like terms. Leave the bottom in brackets.", S => {
    alone(S); cascade(S, "w", [D1(), row([op("e", "="), D1T()]), row([op("e2", "="), F("r", "2x + 4 + 3x - 3", "(x - 1)(x + 2)"), op("e3", "="), F("s", "5x + 1", "(x - 1)(x + 2)", { tcol: GREEN })])], 1.2, 1.8); look(S, ["eq"])
  }, 7),
  ...inQuestion("(b) Write as a single fraction in its simplest form.\n$\\dfrac{3}{x - 4} + \\dfrac{2}{x + 5}$", [
    qIntro("x8-intro", S => { keys(S); S.eqFn = X8; look(S, ["eq"]) }),
    askAlg("x8-top", "Work out the top, $3(x + 5) + 2(x - 4)$. That line earns a mark.", S => { keys(S) }, {
      target: "5x+7", vars: ["x"],
      mistakes: [...plus(expandMistakes("3", ["x", "5"]), "2x−8"), ...plus(expandMistakes("2", ["x", "−4"]), "3x+15")],
      form2: (_S, box) => lines("w", X8(), row([atom("tl", "3(x + 5) + 2(x - 4)"), op("te", "="), box])),
      walk: [
        { say: "$3(x + 5)$ is $3x + 15$.", tex: "3x + 15 + 2(x - 4)", show: lit("tl") },
        { say: "$2(x - 4)$ is $2x - 8$. Collect the like terms.", show: lit("te") },
      ],
    }),
    askAlg("x8-ans", "Now the single fraction. The bottom $(x - 4)(x + 5)$ earns another mark.", S => { keys(S) }, {
      target: "(5x+7)÷((x−4)(x+5))", vars: ["x"], algOps: FOPS, form: "fraction",
      slips: [{ v: "5÷(2x+1)", say: "Don't add the tops and the bottoms. The top is $5x + 7$, over the common bottom." }],
      form2: (_S, box) => lines("w", X8(), row([op("e", "="), box])),
      walk: [
        { say: "The top is $5x + 7$.", show: lit("q1t", "q2t") },
        { say: "The bottom is the two brackets multiplied.", show: lit("q1b", "q2b") },
      ],
    }),
  ]),
  watch("ab-minus", "With a minus, the whole second top is taken away. Keep it in a bracket, and the minus goes to both terms.", S => {
    alone(S)
    cascade(S, "w", [D2(), row([op("e", "="), atom("t", "2(x + 2) - 3(x - 1)")]), row([op("e2", "="), atom("u0", "2x + 4 - 3x"), op("us", "+", { col: PINK }), atom("u1", "3", { col: PINK })]), row([op("e3", "="), atom("v", "7 - x", { col: GREEN })])], 1.2, 1.6)
    look(S, ["eq"]); later(S, 3, S2 => { S2.boxes = [{ ids: ["us", "u1"], col: PINK, t0: S2.time }] })
  }, 7.8),
  ...inQuestion("(d) Write as a single fraction in its simplest form.\n$\\dfrac{3}{x - 1} - \\dfrac{4}{2x + 1}$", [
    qIntro("x9-intro", S => { keys(S); S.eqFn = X9; look(S, ["eq"]) }),
    askAlg("x9-top", "Work out the top, $3(2x + 1) - 4(x - 1)$. The minus goes to both terms.", S => { keys(S) }, {
      target: "2x+7", vars: ["x"],
      slips: [
        { v: "2x−1", say: "$-4 \\times (-1)$ is $+4$. The minus goes to both terms of the bracket." },
        { v: "10x−1", say: "It is a take away. $3(2x + 1) - 4(x - 1)$." },
      ],
      mistakes: [...plus(expandMistakes("3", ["2x", "1"]), "−4x+4"), ...plus(expandMistakes("−4", ["x", "−1"]), "6x+3")],
      form2: (_S, box) => lines("w", X9(), row([atom("tl", "3(2x + 1) - 4(x - 1)"), op("te", "="), box])),
      walk: [
        { say: "$3(2x + 1)$ is $6x + 3$.", tex: "6x + 3 - 4(x - 1)", show: lit("tl") },
        { say: "$-4 \\times x$ is $-4x$, and $-4 \\times (-1)$ is $+4$.", show: lit("te") },
      ],
    }),
    askAlg("x9-ans", "Now the single fraction.", S => { keys(S) }, {
      target: "(2x+7)÷((x−1)(2x+1))", vars: ["x"], algOps: FOPS, form: "fraction",
      form2: (_S, box) => lines("w", X9(), row([op("e", "="), box])),
      walk: [
        { say: "The top is $2x + 7$.", show: lit("q1t", "q2t") },
        { say: "The bottom is the two brackets multiplied.", show: lit("q1b", "q2b") },
      ],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, algebraic fractions work like number fractions.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "To simplify, factorise the top and the bottom, then cancel a whole factor. Never cancel terms.",
          "To multiply, multiply the tops and the bottoms. To divide, turn the second fraction upside down and multiply.",
          "To add or take away, make the bottoms the same, and multiply each whole top.",
          "With brackets on the bottom, multiply the brackets for the common bottom. A minus goes to every term of the top after it.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SIMPLIFY, ...MULDIV, ...ADD, ...BRACKETS, ...END]

const PARTS: [string, string][] = [
  ["as-num", "Simplifying"],
  ["am-rule", "Multiplying and dividing"],
  ["aa-num", "Adding and taking away"],
  ["ab-common", "Brackets on the bottom"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
