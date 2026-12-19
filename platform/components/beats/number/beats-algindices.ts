/**
 * Indices in algebra (2.4), on the number board.
 *
 * The rules from Indices (numbers) worked again with letters, then what is
 * new: numbers in front, two letters, the power going to every part of a
 * bracket, a fraction in a bracket with a negative or fractional power
 * (simplify inside, turn it upside down for a minus, take the power to the
 * top and the bottom), and an unknown index (both sides as powers of the
 * same number, then the indices are equal).
 *
 * Answers are typed with powers (the □ⁿ key goes up into a power and back
 * down). Every typed answer is read part by part (mono.ts): the number and
 * each letter's power are checked on their own, so a note says which part
 * is wrong ("The number is right. Check the power of x."); the usual slips
 * of each rule (indices multiplied, numbers added, the number in a bracket
 * not powered, the fraction not turned over) each have their own note. A
 * right answer that is not finished (a bracket still to a power, 8^⅓ not
 * worked out) is kept as a line, and the next line finishes it.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s25_13 Q14(c) 3a⁻³ × 6a = 18a⁻²; w19_11 Q12(c) y^½ × 4y^¼ = 4y^¾;
 * s25_22 Q10 7x²y⁵/(x³y²) = 7y³/x; w19_12 Q13 (a) (2x²)⁰ = 1, (b)
 * (3x³)² = 9x⁶, (c) (8/x³)^(−⅓) = x/2; s22_12 Q21(b) (16/x⁶)^(−½) = x³/4;
 * s20_12 Q21 (2x²/x⁵)^(−3) = x⁹/8; s24_12 Q18(b) (a³/4a)^(3/2) = a³/8;
 * s19_12 Q20 (9x⁷y/x⁵y⁹)^(−½) = y⁴/(3x); s25_13 Q14(b) 2^x = 32, x = 5;
 * s21_21 Q3(d) x⁶/x^m = x⁻³, m = 9; s21_12 Q16(a) (y^k)^(−2) = y⁵,
 * k = −5/2; w21_12 Q22(a) 27^k = 9, k = 2/3; w18_12 Q21(b) 4^n = 2^(n−1),
 * n = −1.
 *
 * Colours: numbers in front blue, the indices yellow (a second letter
 * pink), what cancels pink and struck, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, paren, eqSlow, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, PINK, GREEN, resetBeat, later, ladder, say, c } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, askAlg, askFrac, stack, inQuestion, qIntro, withSay, times, pw, pwAsk } from "./kit"
import { mulSlips, divSlips, powSlips, type Slip } from "./mono"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
/** Lines written one after another (room for all of them kept from the start). */
function cascade(S: Scene, id: string, rs: ENode[], at = 1.4, gap = 1.6) {
  S.vals.cn = 1
  S.eqFn = S2 => lines(id, ...rs.map((r, i) => (i < (S2.vals.cn ?? 1) ? r : row([atom(`${id}g${i}`, "\\phantom{x}")]))))
  rs.slice(1).forEach((_, i) => later(S, at + i * gap, S2 => { S2.vals.cn = i + 2 }))
  look(S, ["eq"])
}
const F = (id: string, t: string | ENode, b: string | ENode, o: { tcol?: string; bcol?: string } = {}): ENode =>
  frac(id, typeof t === "string" ? atom(`${id}t`, t, { col: o.tcol }) : t, typeof b === "string" ? atom(`${id}b`, b, { col: o.bcol }) : b)
/** A bracket to a power: the power written small at its top right, a minus in front of it as its own piece. */
const bp = (id: string, inner: ENode, e: string, o: { minus?: boolean; col?: string; tall?: boolean } = {}): ENode =>
  row([paren(`${id}p`, inner), ...(o.minus ? [atom(`${id}m`, "-", { scale: 0.6, raise: o.tall ? 1.05 : 0.78, col: o.col })] : []), atom(`${id}e`, e, { scale: 0.6, raise: o.tall ? 1.05 : 0.78, col: o.col })], 0.03)
const OPS = ["xⁿ", "÷"]
const PAD_NOTE = "Press $\\square^n$ to go up into a power, and press it again to come back down."
/** An answer that is one term, typed with powers: read part by part. */
function idx(id: string, text: string, board0: (S: Scene) => void, o: { target: string; vars: string[]; slips?: Slip[]; form2: (S: Scene, box: ENode) => ENode; walk: Walk; padNote?: boolean; form?: "index" | "any"; then?: (S: Scene) => void }): Beat {
  return askAlg(id, text, S => { board0(S); if (o.padNote) say(S, PAD_NOTE, "calm", 600) }, {
    target: o.target, vars: o.vars, algOps: OPS, form: o.form ?? "index", slips: o.slips, form2: o.form2, walk: o.walk, then: o.then,
  })
}
/** x to what power? One box in the index's place. */
function indexAsk(id: string, text: string, left: () => ENode, base: string, answer: number, o: { slips?: { v: string; say: string }[]; walk: Walk; neg?: boolean }): Beat {
  return ask(id, text, S => { keys(S, 2.6) }, {
    answer, neg: o.neg, slips: o.slips,
    form: S => row([left(), op("e", "="), pwAsk(S, "r", base)]),
    walk: o.walk,
  })
}

// ── 1. Multiplying ───────────────────────────────────────────────────────

const MUL: Beat[] = [
  watch("mu-same", "The rules for indices work the same with letters. $x^2 \\times x^3$ is two $x$s times three $x$s.", S => {
    alone(S)
    cascade(S, "w", [
      row([pw("a", "x", 2, { ecol: BLUE }), op("m", "\\times"), pw("b", "x", 3, { ecol: PINK })]),
      row([op("e", "="), atom("l1", "("), ...times("p", 2, "x", { col: BLUE }), atom("r1", ")"), op("m2", "\\times"), atom("l2", "("), ...times("q", 3, "x", { col: PINK }), atom("r2", ")")]),
    ], 1.8)
  }, 6.4),
  watch("mu-add", "That is five $x$s multiplied, so $x^5$. Multiplying adds the indices.", S => {
    alone(S)
    cascade(S, "w", [
      row([pw("a", "x", 2, { ecol: BLUE }), op("m", "\\times"), pw("b", "x", 3, { ecol: PINK })]),
      row([op("e", "="), atom("s", `x^{${c(BLUE, "2")} + ${c(PINK, "3")}}`), op("e2", "="), pw("r", "x", 5, { ecol: GREEN })]),
    ], 1.6)
  }, 5.8),
  indexAsk("mu-a1", "Your turn. $y^4 \\times y^6$ is $y$ to what power?", () => row([pw("a", "y", 4, { ecol: BLUE }), op("m", "\\times"), pw("b", "y", 6, { ecol: PINK })]), "y", 10, {
    slips: [{ v: "24", say: "Multiplying adds the indices. Don't multiply them." }, { v: "2", say: "Multiplying adds the indices. Don't take them away." }],
    walk: [{ say: "The two indices are $4$ and $6$.", show: lit("ae", "be") }, { say: "Multiplying adds them.", show: lit("e") }],
  }),
  watch("mu-num", "A number in front multiplies as usual. $3x^2 \\times 4x^5$ is $3 \\times 4$, then $x^2 \\times x^5$.", S => {
    alone(S)
    cascade(S, "w", [
      row([atom("a", `${c(BLUE, "3")}x^{${c(YELLOW, "2")}}`), op("m", "\\times"), atom("b", `${c(BLUE, "4")}x^{${c(YELLOW, "5")}}`)]),
      row([op("e", "="), atom("n", `${c(BLUE, "3 \\times 4")}`), op("m2", "\\times"), atom("l", `x^{${c(YELLOW, "2 + 5")}}`), op("e2", "="), atom("r", "12x^{7}", { col: GREEN })]),
    ], 2)
  }, 7),
  idx("mu-a2", "Your turn. Simplify $2a^3 \\times 5a^4$.", S => { keys(S) }, {
    target: "10a^{7}", vars: ["a"], padNote: true,
    slips: mulSlips(2, { a: 3 }, 5, { a: 4 }),
    form2: (_S, box) => row([atom("qa", `${c(BLUE, "2")}a^{${c(YELLOW, "3")}}`), op("qm", "\\times"), atom("qb", `${c(BLUE, "5")}a^{${c(YELLOW, "4")}}`), op("e", "="), box]),
    walk: [{ say: "Multiply the numbers in front.", show: lit("qa", "qb") }, { say: "Then add the indices of $a$.", show: lit("e") }],
  }),
  watch("mu-two", "With two letters, do each letter on its own. A letter on its own has index $1$, so $x$ is $x^1$.", S => {
    alone(S)
    cascade(S, "w", [
      row([atom("a", `2${c(YELLOW, "x^{2}")}${c(PINK, "y")}`), op("m", "\\times"), atom("b", `3${c(YELLOW, "x")}${c(PINK, "y^{4}")}`)]),
      row([op("e", "="), atom("r", `6${c(YELLOW, "x^{3}")}${c(PINK, "y^{5}")}`)]),
    ], 2.2)
  }, 7.4),
  ...inQuestion("(c) Simplify.\n$3a^{-3} \\times 6a$", [
    qIntro("x1-intro", S => { keys(S); S.eqFn = () => row([atom("qa", "3a^{-3}"), op("qm", "\\times"), atom("qb", "6a")]); look(S, ["eq"]) }),
    idx("x1-ask", "What does it simplify to?", S => { keys(S) }, {
      target: "18a^{−2}", vars: ["a"],
      slips: [
        { v: "18a^{−3}", say: "$a$ is $a^1$, so its index $1$ is added too." },
        { v: "18a^{−4}", say: "$-3 + 1$ is $-2$." },
        { v: "18a^{4}", say: "$-3 + 1$ is $-2$." },
        ...mulSlips(3, { a: -3 }, 6, { a: 1 }),
      ],
      form2: (_S, box) => row([atom("qa", `${c(BLUE, "3")}a^{${c(YELLOW, "-3")}}`), op("qm", "\\times"), atom("qb", `${c(BLUE, "6")}a`), op("e", "="), box]),
      walk: [{ say: "Multiply the numbers, $3$ and $6$.", show: lit("qa", "qb") }, { say: "$a$ is $a^1$. Add the indices, $-3$ and $1$.", show: lit("qb") }],
    }),
    watch("x1-mark", "$18a^{-2}$ and $\\frac{18}{a^2}$ are both right. If only the $18$ or only the $a^{-2}$ is right, it still earns one mark.", S => {
      alone(S); S.eqFn = () => row([atom("r1", "18a^{-2}", { col: GREEN }), op("e", "="), F("r2", "18", "a^2", { tcol: GREEN, bcol: GREEN })]); look(S, ["eq"])
    }, 6.6),
  ]),
  ...inQuestion("(c) Simplify $y^{\\frac{1}{2}} \\times 4y^{\\frac{1}{4}}$.", [
    qIntro("x2-intro", S => { keys(S); S.eqFn = () => row([atom("qa", "y^{\\frac{1}{2}}"), op("qm", "\\times"), atom("qb", "4y^{\\frac{1}{4}}")]); look(S, ["eq"]) }),
    idx("x2-ask", "Fractions add as usual. What does it simplify to?", S => { keys(S); say(S, "For a fraction power, press $\\square^n$, then type $3 \\div 4$.", "calm", 600) }, {
      target: "4y^{3÷4}", vars: ["y"],
      slips: [
        { v: "4y^{1÷8}", say: "Multiplying adds the indices, $\\frac{1}{2} + \\frac{1}{4}$. Don't multiply them." },
        { v: "4y^{2÷6}", say: "To add fractions, make the bottoms the same first. $\\frac{1}{2}$ is $\\frac{2}{4}$." },
        { v: "5y^{3÷4}", say: "$y^{\\frac{1}{2}}$ has no number in front, so the only number is $4$." },
      ],
      form2: (_S, box) => row([atom("qa", `y^{${c(YELLOW, "\\frac{1}{2}")}}`), op("qm", "\\times"), atom("qb", `${c(BLUE, "4")}y^{${c(YELLOW, "\\frac{1}{4}")}}`), op("e", "="), box]),
      walk: [{ say: "$\\frac{1}{2}$ is $\\frac{2}{4}$.", show: lit("qa") }, { say: "Add the indices, $\\frac{2}{4} + \\frac{1}{4}$. Keep the $4$ in front.", show: lit("qb") }],
    }),
  ]),
]

// ── 2. Dividing ──────────────────────────────────────────────────────────

const DIV: Beat[] = [
  watch("dv-cancel", "$x^5 \\div x^2$ is a fraction. Each $x$ on the bottom cancels one on the top.", S => {
    alone(S)
    const st = S.time + 1.6
    S.eqFn = () => row([F("a", "x^5", "x^2"), op("e", "="), frac("f", row(times("t", 5, "x", { strike: i => (i < 2 ? st + i * 0.5 : undefined) })), row(times("b", 2, "x", { strike: i => st + i * 0.5 })))])
    look(S, ["eq"])
  }, 6),
  watch("dv-sub", "Three $x$s are left. Dividing takes away the indices, $5 - 2 = 3$.", S => {
    alone(S)
    cascade(S, "w", [row([F("a", "x^5", "x^2", { tcol: BLUE, bcol: PINK })]), row([op("e", "="), atom("s", `x^{${c(BLUE, "5")} - ${c(PINK, "2")}}`), op("e2", "="), pw("r", "x", 3, { ecol: GREEN })])], 1.6)
  }, 5.8),
  watch("dv-num", "Numbers divide as usual. $\\dfrac{12x^5}{3x^2}$ is $12 \\div 3$, then $x^{5 - 2}$.", S => {
    alone(S)
    cascade(S, "w", [row([F("a", `${c(BLUE, "12")}x^{${c(YELLOW, "5")}}`, `${c(BLUE, "3")}x^{${c(YELLOW, "2")}}`)]), row([op("e", "="), atom("r", "4x^{3}", { col: GREEN })])], 1.8)
  }, 6.2),
  idx("dv-a1", "Your turn. Simplify $\\dfrac{20y^7}{4y^3}$.", S => { keys(S) }, {
    target: "5y^{4}", vars: ["y"],
    slips: [{ v: "5y^{10}", say: "Dividing takes away the indices. Don't add them." }, { v: "5y^{7÷3}", say: "Dividing takes away the indices. Don't divide them." }, ...divSlips(20, { y: 7 }, 4, { y: 3 })],
    form2: (_S, box) => row([F("q", `${c(BLUE, "20")}y^{${c(YELLOW, "7")}}`, `${c(BLUE, "4")}y^{${c(YELLOW, "3")}}`), op("e", "="), box]),
    walk: [{ say: "Divide the numbers, $20 \\div 4$.", show: lit("qt", "qb") }, { say: "Take away the indices of $y$.", show: lit("e") }],
  }),
  watch("dv-more", "When the bottom has more, the $x$ that is left stays on the bottom. $\\dfrac{x^2}{x^3} = \\dfrac{1}{x}$.", S => {
    alone(S)
    const st = S.time + 1.4
    later(S, 3.6, S2 => { S2.vals.k = 1 })
    S.vals.k = 0
    S.eqFn = S2 => row([F("a", "x^2", "x^3"), op("e", "="), frac("f", row(times("t", 2, "x", { strike: i => st + i * 0.5 })), row(times("b", 3, "x", { strike: i => (i < 2 ? st + i * 0.5 : undefined) }))), ...(S2.vals.k ? [op("e2", "="), F("r", "1", "x", { tcol: GREEN, bcol: GREEN })] : [])])
    look(S, ["eq"])
  }, 6.6),
  watch("dv-neg", "Taking away gives $2 - 3 = -1$. So $x^{-1}$ is $\\dfrac{1}{x}$. A negative index means one over.", S => {
    alone(S)
    cascade(S, "w", [row([F("a", "x^2", "x^3")]), row([op("e", "="), atom("s", "x^{2 - 3}"), op("e2", "="), atom("m", "x^{-1}", { col: YELLOW }), op("e3", "="), F("r", "1", "x", { tcol: GREEN, bcol: GREEN })])], 1.6)
  }, 6.8),
  ...inQuestion("Simplify.\n$\\dfrac{7x^2y^5}{x^3y^2}$", [
    qIntro("x3-intro", S => { keys(S); S.eqFn = () => F("q", "7x^2y^5", "x^3y^2"); look(S, ["eq"]) }),
    idx("x3-ask", "Do each letter on its own. What does it simplify to?", S => { keys(S) }, {
      target: "7y^{3}÷x", vars: ["x", "y"],
      slips: [
        { v: "7xy^{3}", say: "$x^2 \\div x^3$ is $x^{-1}$, which is $\\dfrac{1}{x}$. That $x$ goes on the bottom." },
        { v: "7y^{3}", say: "$x^2 \\div x^3$ is $x^{-1}$, not $x^0$. One $x$ is left on the bottom." },
        ...divSlips(7, { x: 2, y: 5 }, 1, { x: 3, y: 2 }),
      ],
      form2: (_S, box) => row([F("q", `7${c(YELLOW, "x^2")}${c(PINK, "y^5")}`, `${c(YELLOW, "x^3")}${c(PINK, "y^2")}`), op("e", "="), box]),
      walk: [{ say: "First the $x$s. $x^2 \\div x^3$ leaves one $x$, on the bottom.", show: lit("qt", "qb") }, { say: "Then the $y$s. $y^5 \\div y^2$.", show: lit("qt", "qb") }],
    }),
    watch("x3-mark", "The answer has three parts, the $7$, the $y^3$ and the $x$ on the bottom. Two parts right still earns one mark.", S => {
      alone(S); S.eqFn = () => row([F("r", `${c(BLUE, "7")}${c(PINK, "y^3")}`, c(YELLOW, "x"))]); look(S, ["eq"])
    }, 5.6),
  ]),
]

// ── 3. Powers of brackets ────────────────────────────────────────────────

const BRK: Beat[] = [
  watch("pb-means", "$(x^3)^2$ means $x^3 \\times x^3$, which is $x^6$. A power of a power multiplies the indices.", S => {
    alone(S)
    cascade(S, "w", [row([bp("q", pw("a", "x", 3, { ecol: YELLOW }), "2", { col: BLUE })]), row([op("e", "="), pw("b", "x", 3, { ecol: YELLOW }), op("m", "\\times"), pw("c", "x", 3, { ecol: YELLOW })]), row([op("e2", "="), atom("r", `x^{${c(YELLOW, "3")} \\times ${c(BLUE, "2")}} = x^{6}`, { col: GREEN })])], 1.6)
  }, 7.2),
  indexAsk("pb-a1", "Your turn. $(y^4)^5$ is $y$ to what power?", () => bp("q", pw("a", "y", 4, { ecol: YELLOW }), "5", { col: BLUE }), "y", 20, {
    slips: [{ v: "9", say: "A power of a power multiplies the indices. Don't add them." }],
    walk: [{ say: "The index inside is $4$, and the power on the bracket is $5$.", show: lit("ae", "qe") }, { say: "Multiply them.", show: lit("e") }],
  }),
  watch("pb-all", "The power goes to everything in the bracket, the number too. $(3x^3)^2$ is $3x^3 \\times 3x^3$, which is $9x^6$.", S => {
    alone(S)
    cascade(S, "w", [row([bp("q", atom("a", `${c(BLUE, "3")}x^{3}`), "2", { col: YELLOW })]), row([op("e", "="), atom("b", `${c(BLUE, "3")}x^{3}`), op("m", "\\times"), atom("d", `${c(BLUE, "3")}x^{3}`)]), row([op("e2", "="), atom("r", `${c(BLUE, "9")}x^{6}`, { col: GREEN })])], 1.6)
  }, 7.6),
  watch("pb-trap", "So $(3x^3)^2$ is not $3x^6$. The $3$ is squared too.", S => {
    alone(S); S.eqFn = () => row([bp("q", atom("a", "3x^{3}"), "2"), op("ne", "\\neq", { col: PINK }), atom("w", "3x^{6}", { col: PINK })]); look(S, ["eq"])
  }, 5),
  ...inQuestion("Simplify.\n(a) $(2x^2)^0$", [
    qIntro("x4-intro", S => { keys(S); S.eqFn = () => bp("q", atom("a", "2x^{2}"), "0"); look(S, ["eq"]) }),
    idx("x4-a", "What is $(2x^2)^0$?", S => { keys(S) }, {
      target: "1", vars: ["x"],
      slips: [{ v: "0", say: "Anything to the power $0$ is $1$, not $0$." }, { v: "2", say: "The power $0$ goes to the $2$ too, and $2^0$ is $1$." }, { v: "2x^{2}", say: "Anything to the power $0$ is $1$, a whole bracket too." }],
      form2: (_S, box) => row([bp("q", atom("a", "2x^{2}"), "0"), op("e", "="), box]),
      walk: [{ say: "The power is $0$.", show: lit("qe") }, { say: "Anything to the power $0$ is the same number.", show: lit("e") }],
    }),
  ]),
  ...inQuestion("Simplify.\n(b) $(3x^3)^2$", [
    qIntro("x5-intro", S => { keys(S); S.eqFn = () => bp("q", atom("a", "3x^{3}"), "2"); look(S, ["eq"]) }, { say: "Here is part (b) of the same question." }),
    idx("x5-b", "What is $(3x^3)^2$?", S => { keys(S) }, {
      target: "9x^{6}", vars: ["x"],
      slips: powSlips(3, { x: 3 }, 2),
      form2: (_S, box) => row([bp("q", atom("a", `${c(BLUE, "3")}x^{${c(YELLOW, "3")}}`), "2"), op("e", "="), box]),
      walk: [{ say: "Square the $3$.", show: lit("a", "qe") }, { say: "Then the power of a power, $x^3$ squared.", show: lit("a") }],
    }),
  ]),
]

// ── 4. Fractions in brackets ─────────────────────────────────────────────

const Q6 = (S: Scene, flip: boolean, minus: boolean) => {
  const t = atom("t", "8", { col: BLUE }), b = atom("b", "x^3", { col: YELLOW })
  return bp("q", flip ? frac("f", b, t) : frac("f", t, b), "\\frac{1}{3}", { minus, tall: true })
}
const STEPS = [
  "Simplify inside the bracket.",
  "A minus in the power turns the fraction upside down.",
  "Take the power to the top and the bottom.",
]

const FRACB: Beat[] = [
  ...inQuestion("Simplify.\n(c) $\\left(\\dfrac{8}{x^3}\\right)^{-\\frac{1}{3}}$", [
    qIntro("x6-intro", S => { keys(S); S.eqFn = S2 => Q6(S2, false, true); look(S, ["eq"]) }, { say: "Here is part (c). It has a fraction in the bracket." }),
    watch("x6-flip", "A minus in the power turns the fraction upside down. Then the power is just $\\frac{1}{3}$.", S => {
      alone(S); S.vals.f = 0
      S.eqFn = S2 => Q6(S2, !!S2.vals.f, !S2.vals.f)
      look(S, ["eq"])
      later(S, 2.2, S2 => { S2.vals.f = 1; eqSlow(S2.eq, 2.2) })
    }, 6.4),
    watch("x6-each", "Now the power goes to the top and the bottom.", S => {
      alone(S)
      cascade(S, "w", [Q6(S, true, false), row([op("e", "="), frac("g", atom("gt", "(x^3)^{\\frac{1}{3}}", { col: YELLOW }), atom("gb", "8^{\\frac{1}{3}}", { col: BLUE }))])], 1.6)
    }, 5.4),
    indexAsk("x6-top", "$(x^3)^{\\frac{1}{3}}$ is $x$ to what power?", () => atom("a", "(x^3)^{\\frac{1}{3}}", { col: YELLOW }), "x", 1, {
      slips: [{ v: "3", say: "A power of a power multiplies the indices, $3 \\times \\frac{1}{3}$." }, { v: "0", say: "A power of a power multiplies the indices, $3 \\times \\frac{1}{3}$." }],
      walk: [{ say: "Multiply the indices, $3$ and $\\frac{1}{3}$.", show: lit("a") }, { say: "Three lots of a third.", show: lit("e") }],
    }),
    ask("x6-bot", "A power of $\\frac{1}{3}$ is a cube root. What is $8^{\\frac{1}{3}}$?", S => { keys(S, 2.6) }, {
      answer: 2,
      slips: [{ v: "24", say: "A power of $\\frac{1}{3}$ is a cube root, not times $3$." }, { v: "4", say: "That's a square root. A power of $\\frac{1}{3}$ is a cube root: which number cubed is $8$?" }],
      form: (_S, box) => row([atom("a", "8^{\\frac{1}{3}}", { col: BLUE }), op("e", "="), box]),
      walk: [{ say: "Which number, cubed, makes $8$?", show: lit("a") }, { say: "$\\square \\times \\square \\times \\square = 8$.", show: lit("e") }],
    }),
    idx("x6-ans", "So what is the answer?", S => { keys(S) }, {
      target: "x÷2", vars: ["x"],
      slips: [{ v: "2÷x", say: "The fraction was turned upside down, so $x$ is on the top now." }, { v: "x÷8", say: "The power goes to the $8$ too, and $8^{\\frac{1}{3}}$ is $2$." }],
      form2: (_S, box) => row([Q6(_S, true, false), op("e", "="), box]),
      walk: [{ say: "The top is $x^1$, which is $x$.", show: lit("b") }, { say: "The bottom is $8^{\\frac{1}{3}}$.", show: lit("t") }],
    }),
  ]),
  {
    id: "fb-steps",
    say: "For a fraction in a bracket, three steps.",
    enter: S => { alone(S); S.card = { numbered: true, lit: null, lines: STEPS }; look(S) },
    cta: "", ctaAfter: 4.4,
  },
  ...inQuestion("(b) Simplify $\\left(\\dfrac{16}{x^6}\\right)^{-\\frac{1}{2}}$.", [
    qIntro("x7-intro", S => { keys(S); S.eqFn = () => bp("q", F("f", "16", "x^6"), "\\frac{1}{2}", { minus: true, tall: true }); look(S, ["eq"]) }),
    idx("x7-ask", "Your turn. Use the same steps.", S => { keys(S) }, {
      target: "x^{3}÷4", vars: ["x"],
      slips: [
        { v: "4÷x^{3}", say: "The minus in the power turns the fraction upside down first." },
        { v: "x^{3}÷8", say: "A power of $\\frac{1}{2}$ is a square root. $\\sqrt{16}$ is $4$." },
        { v: "x^{12}÷4", say: "$(x^6)^{\\frac{1}{2}}$ multiplies the indices, $6 \\times \\frac{1}{2}$." },
        { v: "x^{3}÷16", say: "The power goes to the $16$ too. $16^{\\frac{1}{2}} = \\sqrt{16}$." },
      ],
      form2: (_S, box) => row([bp("q", F("f", "16", "x^6", { tcol: BLUE, bcol: YELLOW }), "\\frac{1}{2}", { minus: true, tall: true }), op("e", "="), box]),
      walk: [{ say: "The minus turns it upside down. Then the power is $\\frac{1}{2}$, a square root.", show: lit("qm", "qe") }, { say: "Take the power to the top and the bottom.", show: lit("ft", "fb") }],
    }),
  ]),
  ...inQuestion("Simplify $\\left(\\dfrac{2x^2}{x^5}\\right)^{-3}$.", [
    qIntro("x8-intro", S => { keys(S); S.eqFn = () => bp("q", F("f", "2x^2", "x^5"), "3", { minus: true, tall: true }); look(S, ["eq"]) }),
    idx("x8-in", "Step 1. Simplify inside the bracket, $\\dfrac{2x^2}{x^5}$.", S => { keys(S) }, {
      target: "2÷x^{3}", vars: ["x"],
      slips: divSlips(2, { x: 2 }, 1, { x: 5 }),
      form2: (_S, box) => lines("w", bp("q", F("f", "2x^2", "x^5"), "3", { minus: true, tall: true }), row([atom("il", "\\text{inside}"), op("ie", "="), box])),
      walk: [{ say: "$x^2 \\div x^5$. Where are more $x$s?", show: lit("ft", "fb") }, { say: "Take away the indices. The $x$s left stay on the bottom.", show: lit("ie") }],
    }),
    idx("x8-ans", "Now the power $-3$. Turn it upside down, then cube the top and the bottom.", S => { keys(S) }, {
      target: "x^{9}÷8", vars: ["x"],
      slips: [
        { v: "x^{9}÷2", say: "The power goes to the $2$ too. $2^3$ is $8$." },
        { v: "x^{9}÷6", say: "$2^3$ is $2 \\times 2 \\times 2$, not $2 \\times 3$." },
        { v: "8÷x^{9}", say: "The minus in the power turns the fraction upside down." },
        { v: "x^{6}÷8", say: "$(x^3)^3$ multiplies the indices, $3 \\times 3$." },
      ],
      form2: (_S, box) => row([bp("r", F("g", "2", "x^3", { tcol: BLUE, bcol: YELLOW }), "3", { minus: true, tall: true }), op("e", "="), box]),
      walk: [{ say: "Upside down, it is $\\left(\\dfrac{x^3}{2}\\right)^3$.", show: lit("gt", "gb") }, { say: "Cube the top and the bottom.", show: lit("re") }],
    }),
    watch("x8-mark", "If only the $x^9$ on the top or only the $8$ on the bottom is right, it still earns one mark.", S => {
      alone(S); S.eqFn = () => F("r", "x^9", "8", { tcol: GREEN, bcol: GREEN }); look(S, ["eq"])
    }, 5.2),
  ]),
  watch("fb-32", "A power of $\\frac{3}{2}$ means a square root, then a cube. $4^{\\frac{3}{2}} = (\\sqrt{4})^3 = 8$.", S => {
    alone(S); cascade(S, "w", [row([atom("a", "4^{\\frac{3}{2}}")]), row([op("e", "="), atom("b", "(\\sqrt{4})^3")]), row([op("e2", "="), atom("d", "2^3 = 8", { col: GREEN })])], 1.6)
  }, 6.6),
  ...inQuestion("(b) Simplify $\\left(\\dfrac{a^3}{4a}\\right)^{\\frac{3}{2}}$.", [
    qIntro("x9-intro", S => { keys(S); S.eqFn = () => bp("q", F("f", "a^3", "4a"), "\\frac{3}{2}", { tall: true }); look(S, ["eq"]) }),
    idx("x9-in", "Step 1. Simplify inside the bracket.", S => { keys(S) }, {
      target: "a^{2}÷4", vars: ["a"],
      slips: [{ v: "a^{3}÷4", say: "There is an $a$ on the bottom too. $a^3 \\div a$ is $a^2$." }, { v: "a^{2}", say: "The $4$ stays on the bottom." }],
      form2: (_S, box) => lines("w", bp("q", F("f", "a^3", "4a"), "\\frac{3}{2}", { tall: true }), row([atom("il", "\\text{inside}"), op("ie", "="), box])),
      walk: [{ say: "$a^3 \\div a$. Remember $a$ is $a^1$.", show: lit("ft", "fb") }, { say: "The $4$ stays on the bottom.", show: lit("fb") }],
    }),
    idx("x9-ans", "No minus this time. Take the power $\\frac{3}{2}$ to the top and the bottom.", S => { keys(S) }, {
      target: "a^{3}÷8", vars: ["a"],
      slips: [
        { v: "a^{3}÷4", say: "The power goes to the $4$ too. $4^{\\frac{3}{2}}$ is $8$." },
        { v: "a^{3}÷6", say: "$4^{\\frac{3}{2}}$ is not $4 \\times \\frac{3}{2}$. Square root, then cube." },
        { v: "8÷a^{3}", say: "There is no minus in the power, so the fraction stays the right way up." },
      ],
      form2: (_S, box) => row([bp("r", F("g", "a^2", "4", { tcol: YELLOW, bcol: BLUE }), "\\frac{3}{2}", { tall: true }), op("e", "="), box]),
      walk: [{ say: "$(a^2)^{\\frac{3}{2}}$ multiplies the indices.", show: lit("gt") }, { say: "$4^{\\frac{3}{2}}$ is a square root, then a cube.", show: lit("gb") }],
    }),
  ]),
  // the longest one: worked a step at a time before the student types
  ...inQuestion("Simplify.\n$\\left(\\dfrac{9x^7y}{x^5y^9}\\right)^{-\\frac{1}{2}}$", [
    qIntro("x10-intro", S => { keys(S); S.eqFn = () => bp("q", F("f", "9x^7y", "x^5y^9"), "\\frac{1}{2}", { minus: true, tall: true }); look(S, ["eq"]) }, { say: "Here is a longer one from a past paper. It has two letters." }),
    watch("x10-plan", "Same three steps. Inside the bracket, the $x$s and the $y$s each simplify on their own.", S => {
      alone(S); S.eqFn = () => bp("q", F("f", `9${c(YELLOW, "x^7")}${c(PINK, "y")}`, `${c(YELLOW, "x^5")}${c(PINK, "y^9")}`), "\\frac{1}{2}", { minus: true, tall: true }); look(S, ["eq"])
    }, 5.6),
    idx("x10-in", "Step 1. What is left inside the bracket?", S => { keys(S) }, {
      target: "9x^{2}÷y^{8}", vars: ["x", "y"],
      slips: [{ v: "9x^{2}y^{8}", say: "$y \\div y^9$ leaves $y^{-8}$. The $y$s stay on the bottom." }, ...divSlips(9, { x: 7, y: 1 }, 1, { x: 5, y: 9 })],
      form2: (_S, box) => lines("w", bp("q", F("f", `9${c(YELLOW, "x^7")}${c(PINK, "y")}`, `${c(YELLOW, "x^5")}${c(PINK, "y^9")}`), "\\frac{1}{2}", { minus: true, tall: true }), row([atom("il", "\\text{inside}"), op("ie", "="), box])),
      walk: [{ say: "The $x$s. $x^7 \\div x^5$.", show: lit("ft", "fb") }, { say: "The $y$s. $y \\div y^9$. More are on the bottom, so they stay there.", show: lit("ft", "fb") }],
    }),
    watch("x10-flip", "Step 2. The minus turns it upside down.", S => {
      alone(S); S.vals.f = 0
      const t = atom("t", "9x^2"), b = atom("b", "y^8")
      S.eqFn = S2 => bp("q", S2.vals.f ? frac("g", b, t) : frac("g", t, b), "\\frac{1}{2}", { minus: !S2.vals.f, tall: true })
      look(S, ["eq"])
      later(S, 1.8, S2 => { S2.vals.f = 1; eqSlow(S2.eq, 2.2) })
    }, 5.6),
    idx("x10-ans", "Step 3. A power of $\\frac{1}{2}$ is a square root. Take it to every part.", S => { keys(S) }, {
      target: "y^{4}÷(3x)", vars: ["x", "y"],
      slips: [
        { v: "y^{4}÷(9x)", say: "The power goes to the $9$ too. $\\sqrt{9}$ is $3$." },
        { v: "y^{4}÷(3x^{2})", say: "$(x^2)^{\\frac{1}{2}}$ multiplies the indices, $2 \\times \\frac{1}{2}$." },
        { v: "3x÷y^{4}", say: "The minus turned it upside down, so $y^8$ is on the top now." },
        { v: "y^{16}÷(81x^{4})", say: "A power of $\\frac{1}{2}$ is a square root, not a square." },
      ],
      form2: (_S, box) => row([bp("q", F("g", "y^8", "9x^2", { tcol: PINK, bcol: YELLOW }), "\\frac{1}{2}", { tall: true }), op("e", "="), box]),
      walk: [{ say: "The top. $(y^8)^{\\frac{1}{2}}$.", show: lit("gt") }, { say: "The bottom. $\\sqrt{9}$, and $(x^2)^{\\frac{1}{2}}$.", show: lit("gb") }],
    }),
  ]),
]

// ── 5. Unknown indices ───────────────────────────────────────────────────

const POW2 = [1, 2, 3, 4, 5].map(k => ({ id: `p${k}`, top: `2^{${k}}`, bot: String(2 ** k) }))

const UNK: Beat[] = [
  watch("ui-same", "When two powers of the same number are equal, their indices are equal. $2^x = 2^5$ means $x = 5$.", S => {
    alone(S); cascade(S, "w", [row([atom("a", `2^{${c(YELLOW, "x")}}`), op("e", "="), atom("b", `2^{${c(YELLOW, "5")}}`)]), row([atom("x", "x", { col: YELLOW }), op("e2", "="), atom("r", "5", { col: GREEN })])], 1.8)
  }, 6.4),
  ...inQuestion("(b) $2^x = 32$\nFind the value of $x$.", [
    qIntro("x11-intro", S => { keys(S); S.eqFn = () => row([atom("a", "2^{x}"), op("e", "="), atom("b", "32")]); look(S, ["eq"]) }),
    {
      id: "x11-ladder",
      say: "Write $32$ as a power of $2$. Keep multiplying by $2$.",
      enter: S => {
        resetBeat(S); room(S, false, 1.6)
        ladder(S, POW2, { shown: 1, arrow: "\\times 2", topArrow: "+1" })
        ;[2, 3, 4, 5].forEach((k, i) => later(S, 1.2 + i * 1.2, S2 => { if (S2.ladder) S2.ladder.shown = k }))
        later(S, 6.2, S2 => { if (S2.ladder) S2.ladder.lit = 4 })
        S.eqFn = () => row([atom("a", "2^{x}"), op("e", "="), atom("b", "32")])
        look(S, ["eq"])
      },
      cta: "", ctaAfter: 7.2,
    },
    ask("x11-ask", "What is $x$?", S => { keys(S, 2.4); ladder(S, POW2, { lit: 4, arrow: "\\times 2", topArrow: "+1" }) }, {
      answer: 5,
      slips: [{ v: "16", say: "$x$ is the index. How many $2$s multiply to make $32$?" }, { v: "6", say: "$2^6$ is $64$. Look at the ladder." }],
      form: (_S, box) => row([atom("a", "2^{x}"), op("e", "="), atom("b", "2^{5}"), op("e2", "\\Rightarrow"), atom("x", "x"), op("e3", "="), box]),
      walk: [{ say: "$32$ is $2^5$.", show: lit("b") }, { say: "So the indices are equal.", show: lit("a", "b") }],
    }),
  ]),
  ...inQuestion("(d) $\\dfrac{x^6}{x^m} = x^{-3}$\nFind $m$.", [
    qIntro("x12-intro", S => { keys(S); S.eqFn = () => row([F("q", "x^6", "x^m"), op("e", "="), atom("r", "x^{-3}")]); look(S, ["eq"]) }),
    watch("x12-sub", "Dividing takes away the indices, so the left side is $x^{6 - m}$. So $6 - m = -3$.", S => {
      alone(S); cascade(S, "w", [row([F("q", "x^6", "x^m"), op("e", "="), atom("r", "x^{-3}")]), row([atom("a", `x^{${c(YELLOW, "6 - m")}}`), op("e2", "="), atom("b", `x^{${c(YELLOW, "-3")}}`)]), row([atom("c", "6 - m", { col: YELLOW }), op("e3", "="), atom("d", "-3", { col: YELLOW })])], 1.6)
    }, 7),
    ask("x12-ask", "What is $m$?", S => { keys(S, 2.6) }, {
      answer: 9, neg: true,
      slips: [{ v: "3", say: "$6 - 3$ is $3$, not $-3$. $m$ must be bigger than $6$." }, { v: "−9", say: "$6 - (-9)$ is $15$. Try again." }, { v: "−3", say: "That's the index on the right. $6 - m$ has to make $-3$." }],
      form: (_S, box) => lines("w", row([atom("c", "6 - m"), op("e3", "="), atom("d", "-3")]), row([atom("m", "m"), op("e", "="), box])),
      walk: [{ say: "Move the $m$ across and the $-3$ across.", show: lit("c", "d") }, { say: "$6 + 3$.", show: lit("e") }],
    }),
  ]),
  ...inQuestion("(a) $(y^k)^{-2} = y^5$\nFind the value of $k$.", [
    qIntro("x13-intro", S => { keys(S); S.eqFn = () => row([bp("q", atom("a", "y^{k}"), "-2"), op("e", "="), atom("r", "y^{5}")]); look(S, ["eq"]) }),
    watch("x13-mul", "A power of a power multiplies the indices, so $-2k = 5$.", S => {
      alone(S); cascade(S, "w", [row([bp("q", atom("a", "y^{k}"), "-2"), op("e", "="), atom("r", "y^{5}")]), row([atom("b", `${c(YELLOW, "-2k")}`), op("e2", "="), atom("d", c(YELLOW, "5"))])], 1.8)
    }, 5.4),
    ask("x13-ask", "What is $k$?", S => { keys(S, 2.6) }, {
      answer: -2.5, neg: true, dec: true, calc: true, typed: "−5÷2",
      slips: [{ v: "2.5", say: "$5$ divided by $-2$ is negative." }, { v: "−10", say: "$-2$ multiplies $k$, so divide by $-2$." }, { v: "−0.4", say: "It is $5 \\div (-2)$, not the other way round." }, { v: "7", say: "A power of a power multiplies the indices. Don't add them." }, { v: "3", say: "A power of a power multiplies the indices." }],
      form: (_S, box) => lines("w", row([atom("b", "-2k"), op("e2", "="), atom("d", "5")]), row([atom("k", "k"), op("e", "="), box])),
      walk: [{ say: "$-2$ multiplies $k$.", show: lit("b") }, { say: "Divide $5$ by $-2$.", show: lit("d") }],
    }),
  ]),
  watch("ui-base", "When the numbers are different, write both as powers of the same number first.", S => {
    alone(S); cascade(S, "w", [row([atom("a", "27^{k}"), op("e", "="), atom("b", "9")]), row([atom("c", `(${c(BLUE, "3")}^{3})^{k}`), op("e2", "="), atom("d", `${c(BLUE, "3")}^{2}`)])], 1.8)
  }, 5.4),
  ...inQuestion("(a) Solve.\n$27^k = 9$", [
    qIntro("x14-intro", S => { keys(S); S.eqFn = () => row([atom("a", "27^{k}"), op("e", "="), atom("b", "9")]); look(S, ["eq"]) }),
    indexAsk("x14-27", "$27$ is $3$ to what power?", () => atom("a", "27"), "3", 3, {
      slips: [{ v: "9", say: "$3 \\times 9$ is $27$, but the index counts the $3$s. How many $3$s multiply to make $27$?" }],
      walk: [{ say: "$3 \\times 3 = 9$.", show: lit("a") }, { say: "$9 \\times 3 = 27$. Count the $3$s.", show: lit("e") }],
    }),
    indexAsk("x14-9", "And $9$ is $3$ to what power?", () => atom("a", "9"), "3", 2, {
      slips: [{ v: "3", say: "$3^3$ is $27$. How many $3$s make $9$?" }],
      walk: [{ say: "$3 \\times 3 = 9$.", show: lit("a") }, { say: "Count the $3$s.", show: lit("e") }],
    }),
    watch("x14-line", "So $(3^3)^k = 3^2$, which is $3^{3k} = 3^2$. The indices are equal, $3k = 2$.", S => {
      alone(S); cascade(S, "w", [row([atom("a", "(3^3)^{k}"), op("e", "="), atom("b", "3^{2}")]), row([atom("c", `3^{${c(YELLOW, "3k")}}`), op("e2", "="), atom("d", `3^{${c(YELLOW, "2")}}`)]), row([atom("f", "3k", { col: YELLOW }), op("e3", "="), atom("g", "2", { col: YELLOW })])], 1.6)
    }, 7),
    askFrac("x14-ask", "What is $k$? Write it as a fraction.", S => { keys(S, 2.6) }, {
      top: 2, bot: 3,
      slips: [{ v: "3/2", say: "It is $2 \\div 3$. $3$ multiplies $k$, so divide by $3$." }],
      form: (_S, boxes) => lines("w", row([atom("f", "3k"), op("e3", "="), atom("g", "2")]), row([atom("k", "k"), op("e", "="), boxes])),
      walk: [{ say: "$3$ multiplies $k$.", show: lit("f") }, { say: "Divide $2$ by $3$.", show: lit("g") }],
    }),
  ]),
  ...inQuestion("(b) Find $n$, where $4^n = 2^{n-1}$.", [
    qIntro("x15-intro", S => { keys(S); S.eqFn = () => row([atom("a", "4^{n}"), op("e", "="), atom("b", "2^{n - 1}")]); look(S, ["eq"]) }),
    indexAsk("x15-4", "Write $4$ as a power of $2$. $4$ is $2$ to what power?", () => atom("a", "4"), "2", 2, {
      slips: [{ v: "4", say: "$2^4$ is $16$. How many $2$s make $4$?" }],
      walk: [{ say: "$2 \\times 2$.", show: lit("a") }, { say: "Count the $2$s.", show: lit("e") }],
    }),
    askAlg("x15-left", "So $4^n = (2^2)^n$. What is that as a power of $2$?", S => { keys(S) }, {
      target: "2^{2n}", vars: ["n"], algOps: OPS, form: "any",
      slips: [{ v: "2^{n+2}", say: "A power of a power multiplies the indices, $2 \\times n$." }, { v: "2^{2+n}", say: "A power of a power multiplies the indices, $2 \\times n$." }, { v: "4^{n}", say: "Write it with $2$ underneath, as a power of $2$." }],
      form2: (_S, box) => row([bp("q", atom("a", "2^{2}"), "n"), op("e", "="), box]),
      walk: [{ say: "The index inside is $2$, the power on the bracket is $n$.", show: lit("a", "qe") }, { say: "Multiply them.", show: lit("e") }],
    }),
    watch("x15-eq", "Now both sides are powers of $2$, so the indices are equal. $2n = n - 1$.", S => {
      alone(S); cascade(S, "w", [row([atom("a", `2^{${c(YELLOW, "2n")}}`), op("e", "="), atom("b", `2^{${c(YELLOW, "n - 1")}}`)]), row([atom("c", "2n", { col: YELLOW }), op("e2", "="), atom("d", "n - 1", { col: YELLOW })])], 1.8)
    }, 5.8),
    ask("x15-ask", "Solve it. What is $n$?", S => { keys(S, 2.6) }, {
      answer: -1, neg: true,
      slips: [{ v: "1", say: "$2n - n$ is $n$, and that is $-1$." }, { v: "−0.5", say: "Take $n$ from both sides. $2n - n$ is $n$." }],
      form: (_S, box) => lines("w", row([atom("c", "2n"), op("e2", "="), atom("d", "n - 1")]), row([atom("n", "n"), op("e", "="), box])),
      walk: [{ say: "Move the $n$ across from the right.", show: lit("d") }, { say: "$2n - n$ is $n$.", show: lit("c") }],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the rules of indices work the same with letters.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Multiplying adds the indices. The numbers in front multiply.",
          "Dividing takes away the indices. A negative index means one over.",
          "A power of a power multiplies the indices. The power goes to every part of a bracket, the number too.",
          "For a fraction in a bracket, simplify inside, turn it upside down for a minus, then take the power to the top and the bottom.",
          "For an unknown index, write both sides as powers of the same number, then the indices are equal.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MUL, ...DIV, ...BRK, ...FRACB, ...UNK, ...END]

const PARTS: [string, string][] = [
  ["mu-same", "Multiplying"],
  ["dv-cancel", "Dividing"],
  ["pb-means", "Powers of brackets"],
  ["x6-intro", "Fractions in brackets"],
  ["ui-same", "Unknown indices"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
