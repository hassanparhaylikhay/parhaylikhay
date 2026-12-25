/**
 * Functions (2.12), on the number board with the function machine.
 *
 * A function is a machine: a number goes in, its steps happen in order,
 * one number comes out. f(4) = 14 means 4 went in and 14 came out; on paper
 * the number goes in place of x. Run the machine backwards to find what went
 * in. The inverse f⁻¹ is that backwards machine (undo the last step first),
 * written the mark scheme's way too (y = ..., make x the subject, write it
 * with x). Two machines joined make a composite: fg(x) is g first, as g is
 * next to the x. The domain is what may go in, the range what comes out.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s24_11 Q19(a) f(11) = 17 [1]; s20_11 Q17 (a) f(−3) = 17 [1], (b)
 * (5 − x)/4 [2] (M1 4x = 5 − y); s22_11 Q20 (a) f(3) = 4 [1], (b)
 * (5x − 2)/6 [3]; s25_23 Q10 (a) 1 [1], (b) −8/3 [2], (c) fg(4) = −71 [2]
 * (B1 f(−22)), (d) g(x) < 50 [2] (B1 50); s22_12 Q18 (x + 7)/3 [2];
 * s23_11 Q20 (x − 10)/7 [2]; w23_11 Q22 (a) 1 [1], (b) 4(x − 3) [2], (c)
 * −20/7 [3] (B1 p/4 + 3 = 2(p + 5 − 1)); w21_11 Q21 (a) 2 [1], (b) 2 − 6/x
 * [3]; w25_11 Q19 x = −4 [3] (M2 3(x/2 + 4) − 1 = 5); w25_12 Q20 (a)
 * (x − 3)/a [2], (b) a = 3, b = 1 [3].
 *
 * Colours: what goes in blue, the steps yellow, the undoing steps pink,
 * what comes out chalk, results green; in a composite g's box pink and f's
 * yellow.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type FBox, BLUE, YELLOW, PINK, GREEN, CHALK, resetBeat, c, fmach } from "./scene"
import { type Beat, look, lit, watch, room, ask, askAlg, pickBeat, inQuestion, qIntro, withSay, stack } from "./kit"
import { graph } from "./graph"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.6) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const A = (id: string, tex: string) => atom(id, tex)
const X = (t: string | number) => c(BLUE, String(t))
const G = (t: string | number) => c(GREEN, String(t))
const F = (id: string, t: string, b: string): ENode => frac(id, atom(`${id}t`, t), atom(`${id}b`, b))
const VAL = (id: string, tex: string, col = CHALK): Omit<FBox, "t0"> => ({ id, tex, kind: "val", col })
const OP = (id: string, tex: string, col = YELLOW, lit = false): Omit<FBox, "t0"> => ({ id, tex, kind: "op", col, lit })
const INV = "f^{-1}(x)"

// ── 1. A function is a machine: f(x) = 3x + 2 ────────────────────────────

/** f(x) = 3x + 2 with a number going in (null: x), what is in the middle and what comes out (null: not yet) */
const machA = (vin: string | null, mid: string | null, out: string | null, o: { step?: number; lit?: string } = {}) => (S: Scene) => {
  const k = vin ?? "x"
  fmach(S, [
    VAL(`a-in${k}`, vin ?? "x", BLUE),
    OP("a-t3", "\\times 3", YELLOW, o.lit === "a-t3"),
    ...(mid !== null ? [VAL(`a-mid${k}${mid}`, mid)] : [VAL("a-midq", "\\phantom{0}", "#3b4247")]),
    OP("a-p2", "+2", YELLOW, o.lit === "a-p2"),
    ...(out !== null ? [VAL(`a-out${k}${out}`, out, out === "?" ? PINK : CHALK)] : [VAL("a-outq", "\\phantom{0}", "#3b4247")]),
  ], [], { step: o.step ?? 0 })
}
const fA = () => row([A("fa", "f(x)"), op("fe", "="), A("fb", `3${X("x")} + 2`)])

const MACHINE: Beat[] = [
  watch("m-what", "A *function* is a rule that turns one number into another, like a machine.", S => { keys(S); machA(null, "3x", "3x + 2", { step: 0.7 })(S) }, 6),
  watch("m-name", "This one multiplies by $3$, then adds $2$. We call it $f$, and write $f(x) = 3x + 2$.", S => { keys(S); machA(null, "3x", "3x + 2")(S); show(fA)(S) }, 6.4),
  watch("m-in4", "Put $4$ in. First it is multiplied by $3$.", S => { keys(S); machA("4", "12", null, { step: 0.9, lit: "a-t3" })(S); show(fA)(S) }, 5),
  ask("m-out4", "Then $2$ is added. What comes out?", S => { keys(S); machA("4", "12", "?", { lit: "a-p2" })(S) }, {
    answer: 14,
    above: fA,
    form: (_S, box) => row([A("ql", "12 + 2"), op("qe", "="), box]),
    slips: [{ v: "12", say: "$12$ is what comes out of the first step. Then add $2$." }],
    then: S => { machA("4", "12", "14")(S) },
    walk: [{ say: "$4 \\times 3$ is $12$.", show: S => { machA("4", "12", "?", { lit: "a-t3" })(S) } }, { say: "Now add the $2$.", show: S => { machA("4", "12", "?", { lit: "a-p2" })(S) } }],
  }),
  watch("m-f4", "We write $f(4) = 14$. It means $4$ goes in, and $14$ comes out.", S => {
    keys(S); machA("4", "12", "14")(S); show(() => row([A("fa", `f(${X(4)})`), op("fe", "="), A("fb", G(14))]))(S)
  }, 5.4),
  ask("m-f5", "What is $f(5)$?", S => { keys(S); machA("5", null, "?", { step: 0.6 })(S) }, {
    answer: 17,
    above: fA,
    form: (_S, box) => row([A("ql", `f(${X(5)})`), op("qe", "="), box]),
    slips: [{ v: "15", say: "That is $5 \\times 3$. Then add the $2$." }, { v: "25", say: "Multiply by $3$ first, then add $2$. Not $5 \\times 5$." }],
    then: S => { machA("5", "15", "17")(S) },
    walk: [{ say: "First $5 \\times 3$.", show: S => { machA("5", null, "?", { lit: "a-t3" })(S) } }, { say: "Then add $2$.", show: S => { machA("5", null, "?", { lit: "a-p2" })(S) } }],
  }),
  ask("m-fneg", "And $f(-2)$?", S => { keys(S); machA("-2", null, "?", { step: 0.6 })(S) }, {
    answer: -4, neg: true, typed: "−4",
    above: fA,
    form: (_S, box) => row([A("ql", `f(${X(-2)})`), op("qe", "="), box]),
    slips: [{ v: "8", say: "$3 \\times (-2)$ is $-6$, a negative." }, { v: "−8", say: "$-6 + 2$ is $-4$. Adding moves up." }, { v: "−6", say: "That is $3 \\times (-2)$. Then add the $2$." }],
    then: S => { machA("-2", "-6", "-4")(S) },
    walk: [{ say: "First $-2 \\times 3$.", show: S => { machA("-2", null, "?", { lit: "a-t3" })(S) } }, { say: "Then add $2$ to it.", show: S => { machA("-2", null, "?", { lit: "a-p2" })(S) } }],
  }),
  watch("m-paper", "On paper, put the number in place of $x$. $f(-2) = 3 \\times (-2) + 2 = -4$.", S => {
    keys(S); machA("-2", "-6", "-4")(S); show(() => row([A("fa", `f(${X(-2)})`), op("fe", "="), A("fb", `3 \\times ${X("(-2)")} + 2`), op("fe2", "="), A("fc", G(-4))]))(S)
  }, 6),
  // s24_11 Q19(a)
  ...inQuestion("19 $f(x) = 2x - 5$\n(a) Find $f(11)$.", [
    ask("x1-a", "Put $11$ in place of $x$. What is $f(11)$?", S => { keys(S) }, {
      answer: 17,
      above: () => row([A("wa", `f(${X(11)})`), op("we", "="), A("wb", `2 \\times ${X(11)} - 5`)]),
      form: (_S, box) => row([A("ql", `f(${X(11)})`), op("qe", "="), box]),
      slips: [{ v: "6", say: "Multiply $11$ by $2$ first, then take away $5$." }, { v: "27", say: "It is $-5$, so take $5$ away." }],
      walk: [{ say: "$2 \\times 11$ first.", show: lit("wb") }, { say: "Then take away $5$." }],
    }),
  ]),
  // s20_11 Q17(a)
  ...inQuestion("17 $f(x) = 5 - 4x$\n(a) Find $f(-3)$.", [
    ask("x2-a", "What is $f(-3)$? Keep the $-3$ in brackets.", S => { keys(S) }, {
      answer: 17, neg: true,
      above: () => row([A("wa", `f(${X(-3)})`), op("we", "="), A("wb", `5 - 4 \\times ${X("(-3)")}`)]),
      form: (_S, box) => row([A("ql", `f(${X(-3)})`), op("qe", "="), box]),
      slips: [{ v: "−7", say: "$-4 \\times (-3)$ is $+12$, so it is $5 + 12$." }, { v: "−3", say: "Multiply first. $4 \\times (-3)$, then take it from $5$." }],
      walk: [{ say: "$4 \\times (-3)$ is $-12$.", show: lit("wb") }, { say: "Taking away $-12$ is adding $12$." }],
    }),
  ]),
  // s22_11 Q20(a)
  ...inQuestion("20 $f(x) = \\dfrac{6x + 2}{5}$\n(a) Find $f(3)$.", [
    ask("x3-a", "What is $f(3)$?", S => { keys(S) }, {
      answer: 4,
      above: () => row([A("wa", `f(${X(3)})`), op("we", "="), F("wf", `6 \\times ${X(3)} + 2`, "5")]),
      form: (_S, box) => row([A("ql", `f(${X(3)})`), op("qe", "="), box]),
      slips: [{ v: "20", say: "That is the top. Now divide it by $5$." }, { v: "3.6", say: "Add the $2$ before dividing by $5$." }],
      walk: [{ say: "Work out the top first, $6 \\times 3 + 2$.", show: lit("wft") }, { say: "Then divide it by $5$.", show: lit("wfb") }],
    }),
  ]),
]

// ── 2. Working backwards ─────────────────────────────────────────────────

const machB = (k: number, o: { lit?: string; mid?: string; inn?: string } = {}) => (S: Scene) => {
  fmach(S, [VAL("b-in", "?", PINK), OP("a-t3", "\\times 3"), VAL("b-mid", "\\phantom{0}", "#3b4247"), OP("a-p2", "+2"), VAL("b-out", "20")], [
    k >= 2 ? VAL("bb-in", o.inn ?? "?", o.inn ? GREEN : PINK) : null,
    k >= 2 ? OP("bb-d3", "\\div 3", PINK, o.lit === "bb-d3") : null,
    k >= 1 ? VAL("bb-mid", o.mid ?? "?", o.mid ? CHALK : PINK) : null,
    k >= 1 ? OP("bb-m2", "-2", PINK, o.lit === "bb-m2") : null,
    k >= 1 ? VAL("bb-out", "20") : null,
  ])
}

const BACK: Beat[] = [
  watch("b-out", "Now the other way round. $f(x) = 3x + 2$ gave out $20$. What went in?", S => { keys(S); machB(0)(S); show(fA)(S) }, 5.6),
  watch("b-undo", "Run the machine backwards. Undo the $+2$ first, then undo the $\\times 3$.", S => { keys(S); machB(2)(S) }, 6),
  ask("b-18", "Undo the $+2$. What is $20 - 2$?", S => { keys(S); machB(2, { lit: "bb-m2" })(S) }, {
    answer: 18,
    form: (_S, box) => row([A("ql", "20 - 2"), op("qe", "="), box]),
    slips: [{ v: "22", say: "Undo adding $2$ by taking $2$ away." }],
    then: S => { machB(2, { mid: "18" })(S) },
    walk: [{ say: "$+2$ is undone by $-2$.", show: S => { machB(2, { lit: "bb-m2" })(S) } }, { say: "Take $2$ from $20$." }],
  }),
  ask("b-6", "Now undo the $\\times 3$. What is $18 \\div 3$?", S => { keys(S); machB(2, { mid: "18", lit: "bb-d3" })(S) }, {
    answer: 6,
    form: (_S, box) => row([A("ql", "18 \\div 3"), op("qe", "="), box]),
    slips: [{ v: "54", say: "Undo multiplying by $3$ by dividing by $3$." }],
    then: S => { machB(2, { mid: "18", inn: "6" })(S) },
    walk: [{ say: "$\\times 3$ is undone by $\\div 3$.", show: S => { machB(2, { mid: "18", lit: "bb-d3" })(S) } }, { say: "How many $3$s make $18$?" }],
  }),
  watch("b-check", "So $6$ went in. Check it. $f(6) = 3 \\times 6 + 2 = 20$.", S => { keys(S); machB(2, { mid: "18", inn: "6" })(S); show(() => row([A("fa", `f(${X(6)})`), op("fe", "="), A("fb", `3 \\times ${X(6)} + 2`), op("fe2", "="), A("fc", G(20))]))(S) }, 5.6),
  watch("b-eq", "On paper this is an equation. $3x + 2 = 20$, so $3x = 18$ and $x = 6$.", S => {
    // a short phone has room for the three lines or the machine, not both: the lines are what this beat shows
    keys(S); if (S.h >= 700) machB(2, { mid: "18", inn: "6" })(S)
    show(() => lines("w", row([A("a", `3${X("x")} + 2 = 20`)]), row([A("b", `3${X("x")} = 18`)]), row([A("c", `${X("x")} = ${G(6)}`)])))(S)
  }, 6),
  // s25_23 Q10(a)(b)
  ...inQuestion("10 $f(x) = 3x - 5 \\qquad g(x) = 2 - 6x$\n(a) Find $f(2)$.", [
    ask("x5-a", "What is $f(2)$?", S => { keys(S) }, {
      answer: 1, neg: true,
      above: () => row([A("wa", `f(${X(2)})`), op("we", "="), A("wb", `3 \\times ${X(2)} - 5`)]),
      form: (_S, box) => row([A("ql", `f(${X(2)})`), op("qe", "="), box]),
      slips: [{ v: "11", say: "It is $-5$, so take $5$ away from $6$." }, { v: "−8", say: "That is $g(2)$. This part wants $f$." }],
      walk: [{ say: "$3 \\times 2$ first.", show: lit("wb") }, { say: "Then take away $5$." }],
    }),
  ]),
  ...inQuestion("(b) Solve $g(x) = 18$.", [
    watch("x5-eq", "$g(x) = 18$ means $2 - 6x = 18$. Solve it like any equation.", S => { keys(S); show(() => row([A("a", `2 - 6${X("x")} = 18`)]))(S) }, 5.4),
    ask("x5-m", "Move the $2$ across. $-6x$ equals what?", S => { keys(S) }, {
      answer: 16, neg: true,
      above: () => row([A("wa", `2 - 6${X("x")} = 18`)]),
      form: (_S, box) => row([A("ql", `-6${X("x")}`), op("qe", "="), box]),
      slips: [{ v: "20", say: "The $2$ is added, so it moves across as $-2$. $18 - 2$." }, { v: "−16", say: "$18 - 2$ is $16$. The minus stays with the $6x$." }],
      walk: [{ say: "Moving across does the opposite.", show: lit("wa") }, { say: "So $-6x = 18 - 2$." }],
    }),
    ask("x5-x", "So what is $x$? It doesn't divide exactly, so type it as a division.", S => { keys(S) }, {
      answer: -8 / 3, neg: true, calc: true, dec: true, typed: "−16÷6",
      accept: v => Math.abs(v + 8 / 3) < 0.006,
      above: () => row([A("wa", `-6${X("x")} = 16`)]),
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "−96", say: "The $-6$ multiplies $x$, so it moves across as $\\div (-6)$." }, { v: "2.6666666666666665", say: "$16$ divided by a negative is negative." }, { v: "−2.6", say: "That is cut short. Type the division, or give it to $2$ decimal places." }],
      walk: [{ say: "The $-6$ multiplies $x$, so divide by $-6$.", show: lit("wa") }, { say: "A positive divided by a negative is negative." }],
    }),
    watch("x5-mark", "So $x = -\\frac{8}{3}$. The first step, $-6x = 18 - 2$, earns one of the two marks.", S => { keys(S); show(() => row([A("a", `${X("x")} = ${G("-\\tfrac{8}{3}")}`)]))(S) }, 5.6),
  ]),
]

// ── 3. The inverse function ──────────────────────────────────────────────

/** f(x) = 2x + 5 and its undo row, as far as built */
const machI = (k: number, o: { lit?: string; inn?: string; out?: string } = {}) => (S: Scene) => {
  fmach(S, [VAL("i-in", o.inn ?? "x", BLUE), OP("i-t2", "\\times 2", YELLOW, o.lit === "i-t2"), OP("i-p5", "+5", YELLOW, o.lit === "i-p5"), VAL("i-out", o.out ?? "f(x)")], [
    k >= 2 ? VAL("ib-in", k >= 3 ? "\\tfrac{x - 5}{2}" : o.inn ?? "f^{-1}(x)", k >= 3 ? GREEN : CHALK) : null,
    k >= 2 ? OP("ib-d2", "\\div 2", PINK, o.lit === "ib-d2") : null,
    k >= 1 ? OP("ib-m5", "-5", PINK, o.lit === "ib-m5") : null,
    k >= 1 ? VAL("ib-out", o.out ?? "x") : null,
  ])
}
const INVERSE: Beat[] = [
  watch("i-what", "The *inverse* function undoes $f$. It is written $f^{-1}$.", S => { keys(S); machI(0)(S); show(() => row([A("fa", "f(x)"), op("fe", "="), A("fb", `2${X("x")} + 5`)]))(S) }, 5.4),
  watch("i-four", "$f$ sends $4$ to $13$. So $f^{-1}$ sends $13$ back to $4$.", S => { keys(S); machI(2, { inn: "4", out: "13" })(S) }, 5.6),
  watch("i-last", "The inverse undoes the steps in reverse order. The last step, $+5$, is undone first.", S => { keys(S); machI(1, { lit: "ib-m5" })(S) }, 6),
  watch("i-then", "Then $\\times 2$ is undone by $\\div 2$.", S => { keys(S); machI(2, { lit: "ib-d2" })(S) }, 4.6),
  askAlg("i-type", "So what is $f^{-1}(x)$? Use brackets and $\\div$.", S => { keys(S); machI(2)(S) }, {
    target: "(x−5)÷2", vars: ["x"], form: "any", algOps: ["÷"],
    form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
    slips: [
      { v: "x÷2−5", say: "Undo in reverse order. Take away $5$ first, then divide by $2$." },
      { v: "(x+5)÷2", say: "$+5$ is undone by taking $5$ away." },
      { v: "x−5÷2", say: "All of $x - 5$ is divided by $2$, so it all goes on the top." },
      { v: "2x+5", say: "That is $f$ again. The inverse undoes it." },
    ],
    then: S => { machI(3)(S) },
    walk: [
      { say: "Undo $+5$ first. That makes $x - 5$.", show: S => { machI(2, { lit: "ib-m5" })(S) } },
      { say: "Then undo $\\times 2$. Type it with brackets and $\\div$.", show: S => { machI(2, { lit: "ib-d2" })(S) } },
    ],
  }),
  watch("i-alg", "The mark scheme's way uses algebra. Write $y = 2x + 5$, then make $x$ the subject.", S => {
    keys(S); if (S.h >= 700) machI(3)(S); show(() => lines("w", row([A("a", `y = 2${X("x")} + 5`)]), row([A("b", `y - 5 = 2${X("x")}`)]), row([A("c", `${X("x")} = \\tfrac{y - 5}{2}`)])))(S)
  }, 6.4),
  watch("i-swap", "Last, write it with $x$ in place of $y$. $f^{-1}(x) = \\frac{x - 5}{2}$.", S => {
    keys(S); machI(3)(S); show(() => lines("w", row([A("c", `${X("x")} = \\tfrac{y - 5}{2}`)]), row([A("d", `${INV} = ${G("\\tfrac{x - 5}{2}")}`)])))(S)
  }, 5.6),
  // s22_12 Q18
  ...inQuestion("18 $f(x) = 3x - 7$\nFind $f^{-1}(x)$.", [
    qIntro("x6-intro", S => { keys(S); show(() => row([A("a", `y = 3${X("x")} - 7`)]))(S) }, { say: "Here is one from a past paper. Try it yourself." }),
    askAlg("x6-a", "Make $x$ the subject, then write $f^{-1}(x)$.", S => { keys(S) }, {
      target: "(x+7)÷3", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `y = 3${X("x")} - 7`)]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [
        { v: "x÷3+7", say: "Undo in reverse order. Add $7$ first, then divide by $3$." },
        { v: "(x−7)÷3", say: "$-7$ is undone by adding $7$." },
        { v: "x+7÷3", say: "All of $x + 7$ is divided by $3$, so it all goes on the top." },
        { v: "3x−7", say: "That is $f$ again. The inverse undoes it." },
      ],
      walk: [{ say: "Undo $-7$ first. $y + 7 = 3x$.", show: lit("wa") }, { say: "Then divide by $3$, and write it with $x$." }],
    }),
    watch("x6-mark", "One right step, like $y + 7 = 3x$, earns the first mark. The answer earns the second.", S => { keys(S); show(() => lines("w", row([A("b", `y + 7 = 3${X("x")}`)]), row([A("c", `${INV} = ${G("\\tfrac{x + 7}{3}")}`)])))(S) }, 6),
  ]),
  // s23_11 Q20
  ...inQuestion("20 $f(x) = 10 + 7x$\nFind $f^{-1}(x)$.", [
    askAlg("x7-a", "Find $f^{-1}(x)$.", S => { keys(S) }, {
      target: "(x−10)÷7", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `y = 10 + 7${X("x")}`)]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [
        { v: "x÷7−10", say: "Undo in reverse order. Take away $10$ first, then divide by $7$." },
        { v: "(x+10)÷7", say: "$+10$ is undone by taking $10$ away." },
        { v: "x−10÷7", say: "All of $x - 10$ is divided by $7$, so it all goes on the top." },
      ],
      walk: [{ say: "$7x$ is multiplied by $7$, then $10$ is added.", show: lit("wa") }, { say: "So take away $10$ first, then divide by $7$." }],
    }),
  ]),
  // s20_11 Q17(b)
  ...inQuestion("17 $f(x) = 5 - 4x$\n(b) Find $f^{-1}(x)$.", [
    qIntro("x8-intro", S => { keys(S); show(() => row([A("a", `y = 5 - 4${X("x")}`)]))(S) }, { say: "Here is part (b) of the earlier question. The $x$ part is taken away here." }),
    askAlg("x8-a", "Move the $4x$ to the left and the $y$ to the right. $4x$ equals what?", S => { keys(S) }, {
      target: "5−y", vars: ["y"], form: "any",
      above: () => row([A("wa", `y = 5 - 4${X("x")}`)]),
      form2: (_S, box) => row([A("ql", `4${X("x")}`), op("qe", "="), box]),
      slips: [{ v: "y−5", say: "$5$ stays where it is, and $y$ moves across. So $4x = 5 - y$." }, { v: "5+y", say: "$y$ moves across, so it is taken away. $5 - y$." }],
      walk: [{ say: "$-4x$ moves to the left as $+4x$.", show: lit("wa") }, { say: "$y$ moves to the right as $-y$." }],
    }),
    askAlg("x8-b", "Now divide by $4$, and write it with $x$. What is $f^{-1}(x)$?", S => { keys(S) }, {
      target: "(5−x)÷4", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `4${X("x")} = 5 - y`)]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [{ v: "5−x÷4", say: "All of $5 - x$ is divided by $4$, so it all goes on the top." }, { v: "(x−5)÷4", say: "It is $5 - x$, not $x - 5$." }],
      walk: [{ say: "Divide both sides by $4$.", show: lit("wa") }, { say: "Then write $x$ in place of $y$." }],
    }),
    watch("x8-mark", "The first step, $4x = 5 - y$, earns the method mark.", S => { keys(S); show(() => lines("w", row([A("b", `4${X("x")} = 5 - y`)]), row([A("c", `${INV} = ${G("\\tfrac{5 - x}{4}")}`)])))(S) }, 5),
  ]),
  // w23_11 Q22(a)(b)
  ...inQuestion("22 $f(x) = \\dfrac{x}{4} + 3 \\qquad g(x) = 2(x - 1)$\n(a) Find $f(-8)$.", [
    ask("x9-a", "What is $f(-8)$?", S => { keys(S) }, {
      answer: 1, neg: true,
      above: () => row([A("wa", `f(${X(-8)})`), op("we", "="), A("wb", `${X("-8")} \\div 4 + 3`)]),
      form: (_S, box) => row([A("ql", `f(${X(-8)})`), op("qe", "="), box]),
      slips: [{ v: "5", say: "$-8 \\div 4$ is $-2$, a negative." }, { v: "−2", say: "That is $-8 \\div 4$. Then add $3$." }, { v: "−18", say: "That is $g(-8)$. This part wants $f$." }],
      walk: [{ say: "$-8 \\div 4$ first.", show: lit("wb") }, { say: "Then add $3$." }],
    }),
  ]),
  ...inQuestion("(b) Find $f^{-1}(x)$.", [
    askAlg("x9-b1", "Write $y = \\frac{x}{4} + 3$. Take away the $3$. $\\frac{x}{4}$ equals what?", S => { keys(S) }, {
      target: "y−3", vars: ["y"], form: "any",
      above: () => row([A("wa", "y"), op("we", "="), F("wf", X("x"), "4"), A("wp", "+ 3")]),
      form2: (_S, box) => row([F("qf", X("x"), "4"), op("qe", "="), box]),
      slips: [{ v: "y+3", say: "$+3$ moves across as $-3$." }],
      walk: [{ say: "The $3$ is added.", show: lit("wp") }, { say: "So it moves across as $-3$." }],
    }),
    askAlg("x9-b2", "Now undo the $\\div 4$, and write it with $x$. What is $f^{-1}(x)$?", S => { keys(S) }, {
      target: "4(x−3)", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([F("wf", X("x"), "4"), op("we", "="), A("wb", "y - 3")]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [{ v: "4x−3", say: "All of $x - 3$ is multiplied by $4$. Use a bracket, $4(x - 3)$." }, { v: "(x−3)÷4", say: "Undo $\\div 4$ by multiplying by $4$." }],
      walk: [{ say: "$\\div 4$ is undone by $\\times 4$.", show: lit("wf") }, { say: "Multiply all of $y - 3$ by $4$, then write it with $x$." }],
    }),
  ]),
  // s22_11 Q20(b)
  ...inQuestion("20 $f(x) = \\dfrac{6x + 2}{5}$\n(b) Find $f^{-1}(x)$.", [
    qIntro("x10-intro", S => { keys(S); show(() => row([A("a", "y"), op("e", "="), F("f", `6${X("x")} + 2`, "5")]))(S) }, { say: "Here is part (b) of the earlier question. It is worth $3$ marks." }),
    askAlg("x10-a", "Multiply both sides by $5$. What is $5y$?", S => { keys(S) }, {
      target: "6x+2", vars: ["x"], form: "any",
      above: () => row([A("wa", "y"), op("we", "="), F("wf", `6${X("x")} + 2`, "5")]),
      form2: (_S, box) => row([A("ql", "5y"), op("qe", "="), box]),
      slips: [{ v: "30x+10", say: "The $5$ clears the fraction. What is left is the top, $6x + 2$." }],
      walk: [{ say: "The $5$ divides the whole top.", show: lit("wfb") }, { say: "Times $5$ undoes it, leaving the top." }],
    }),
    askAlg("x10-b", "Now take away $2$. What is $6x$?", S => { keys(S) }, {
      target: "5y−2", vars: ["y"], form: "any",
      above: () => row([A("wa", `5y = 6${X("x")} + 2`)]),
      form2: (_S, box) => row([A("ql", `6${X("x")}`), op("qe", "="), box]),
      slips: [{ v: "5y+2", say: "$+2$ moves across as $-2$." }],
      walk: [{ say: "The $2$ is added.", show: lit("wa") }, { say: "So it moves across as $-2$." }],
    }),
    askAlg("x10-c", "Divide by $6$, and write it with $x$. What is $f^{-1}(x)$?", S => { keys(S) }, {
      target: "(5x−2)÷6", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `6${X("x")} = 5y - 2`)]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [{ v: "5x−2÷6", say: "All of $5x - 2$ is divided by $6$, so it all goes on the top." }, { v: "(5y−2)÷6", say: "Last, write it with $x$ in place of $y$." }],
      walk: [{ say: "Divide all of $5y - 2$ by $6$.", show: lit("wa") }, { say: "Then write $x$ in place of $y$." }],
    }),
    watch("x10-mark", "$5y = 6x + 2$ earns one mark. Getting $x$ on its own earns two. The answer earns all three.", S => { keys(S); show(() => lines("w", row([A("a", `5y = 6${X("x")} + 2`)]), row([A("b", `5y - 2 = 6${X("x")}`)]), row([A("c", `${INV} = ${G("\\tfrac{5x - 2}{6}")}`)])))(S) }, 6.4),
  ]),
  // w21_11 Q21(a)(b)
  ...inQuestion("21 $f(x) = \\dfrac{6}{2 - x}$\n(a) Find $f(-1)$.", [
    ask("x11-a", "What is $f(-1)$?", S => { keys(S) }, {
      answer: 2, neg: true,
      above: () => row([A("wa", `f(${X(-1)})`), op("we", "="), F("wf", "6", `2 - ${X("(-1)")}`)]),
      form: (_S, box) => row([A("ql", `f(${X(-1)})`), op("qe", "="), box]),
      slips: [{ v: "6", say: "$2 - (-1)$ is $3$, not $1$." }, { v: "−6", say: "$2 - (-1)$ is $2 + 1 = 3$." }],
      walk: [{ say: "Work out the bottom first.", show: lit("wfb") }, { say: "Taking away $-1$ is adding $1$." }],
    }),
  ]),
  ...inQuestion("(b) Find $f^{-1}(x)$.", [
    watch("x11-y", "Here $x$ is on the bottom. Write $y = \\frac{6}{2 - x}$ and multiply both sides by $2 - x$.", S => {
      keys(S); show(() => lines("w", row([A("a", "y"), op("e", "="), F("f", "6", `2 - ${X("x")}`)]), row([A("b", `y(2 - ${X("x")}) = 6`)])))(S)
    }, 6.4),
    askAlg("x11-b", "Divide both sides by $y$. What is $2 - x$?", S => { keys(S) }, {
      target: "6÷y", vars: ["y"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `y(2 - ${X("x")}) = 6`)]),
      form2: (_S, box) => row([A("ql", `2 - ${X("x")}`), op("qe", "="), box]),
      slips: [{ v: "6y", say: "$y$ multiplies the bracket, so it moves across as $\\div y$." }, { v: "y÷6", say: "It is $6$ divided by $y$, so $6 \\div y$." }],
      walk: [{ say: "$y$ multiplies the bracket.", show: lit("wa") }, { say: "So it moves across as $\\div y$." }],
    }),
    askAlg("x11-c", "Now find $x$, and write it with $x$ in place of $y$. What is $f^{-1}(x)$?", S => { keys(S) }, {
      target: "2−6÷x", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `2 - ${X("x")}`), op("we", "="), F("wf", "6", "y")]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [{ v: "6÷x−2", say: "$x$ goes to the right and $\\frac{6}{y}$ to the left. So $x = 2 - \\frac{6}{y}$." }, { v: "2+6÷x", say: "It is $2 - \\frac{6}{y}$, a take away." }],
      walk: [{ say: "Swap $x$ and $\\frac{6}{y}$ across the $=$.", show: lit("wa") }, { say: "That gives $x = 2 - \\frac{6}{y}$. Now write it with $x$." }],
    }),
  ]),
]

// ── 4. Composite functions ───────────────────────────────────────────────

/** two machines joined: what goes in, g, the middle, f, what comes out */
const machC = (vin: string, mid: string | null, out: string | null, o: { step?: number; names?: [string, string]; first?: "g" | "f" } = {}) => (S: Scene) => {
  const [n1, n2] = o.names ?? ["g", "f"]
  const colOf = (n: string) => (n === "f" ? YELLOW : PINK)
  fmach(S, [
    VAL(`c-in${vin}`, vin, BLUE),
    OP(`c-${n1}`, n1, colOf(n1)),
    mid !== null ? VAL(`c-mid${vin}${mid}`, mid) : VAL("c-midq", "\\phantom{0}", "#3b4247"),
    OP(`c-${n2}`, n2, colOf(n2)),
    out !== null ? VAL(`c-out${vin}${out}`, out, out === "?" ? PINK : CHALK) : VAL("c-outq", "\\phantom{0}", "#3b4247"),
  ], [], { step: o.step ?? 0 })
}
const fg = () => lines("r", row([A("ra", `f(x) = 3${X("x")} - 5`)]), row([A("rb", `g(x) = 2 - 6${X("x")}`)]))

const COMPOSITE: Beat[] = [
  watch("c-join", "Two machines can be joined. What comes out of the first goes into the second.", S => { keys(S); machC("x", "g(x)", "fg(x)", { step: 0.8 })(S) }, 6),
  watch("c-order", "This is written $fg(x)$. The function next to the $x$, here $g$, goes first.", S => { keys(S); machC("x", "g(x)", "fg(x)")(S); show(() => row([A("a", `f${c(PINK, "g")}(${X("x")})`), op("e", "="), A("b", `f(${c(PINK, "g")}(${X("x")}))`)]))(S) }, 6.4),
  // s25_23 Q10(c)
  ...inQuestion("10 $f(x) = 3x - 5 \\qquad g(x) = 2 - 6x$\n(c) Find $fg(4)$.", [
    qIntro("x12-intro", S => { keys(S); machC("4", null, null)(S); show(fg)(S) }, { say: "Here is part (c) of the question you saw earlier." }),
    ask("x12-g", "$g$ goes first. What is $g(4)$?", S => { keys(S); machC("4", "?", null)(S); show(fg)(S) }, {
      answer: -22, neg: true, typed: "−22",
      above: () => row([A("wa", `g(${X(4)})`), op("we", "="), A("wb", `2 - 6 \\times ${X(4)}`)]),
      form: (_S, box) => row([A("ql", `g(${X(4)})`), op("qe", "="), box]),
      slips: [{ v: "7", say: "That is $f(4)$. In $fg(4)$, $g$ is next to the $4$, so it goes first." }, { v: "22", say: "$2 - 24$ is negative." }, { v: "−16", say: "$6 \\times 4$ is $24$. Take $24$ from $2$." }],
      then: S => { machC("4", "-22", null)(S) },
      walk: [{ say: "$6 \\times 4$ first.", show: lit("wb") }, { say: "Then take it from $2$." }],
    }),
    ask("x12-f", "Now $-22$ goes into $f$. What is $f(-22)$?", S => { keys(S); machC("4", "-22", "?")(S); show(fg)(S) }, {
      answer: -71, neg: true, typed: "−71",
      above: () => row([A("wa", `f(${X(-22)})`), op("we", "="), A("wb", `3 \\times ${X("(-22)")} - 5`)]),
      form: (_S, box) => row([A("ql", `f(${X(-22)})`), op("qe", "="), box]),
      slips: [{ v: "−61", say: "It is $-66 - 5$. Taking away makes it more negative." }, { v: "71", say: "$3 \\times (-22)$ is negative." }],
      then: S => { machC("4", "-22", "-71")(S) },
      walk: [{ say: "$3 \\times (-22) = -66$.", show: lit("wb") }, { say: "Then take away $5$." }],
    }),
    watch("x12-mark", "Writing $f(-22)$ earns the first mark. $-71$ earns the second.", S => { keys(S); machC("4", "-22", "-71")(S); show(() => row([A("a", `fg(${X(4)}) = f(-22)`), op("e", "="), A("b", G(-71))]))(S) }, 5.4),
  ]),
  // w25_11 Q19
  ...inQuestion("19 $g(x) = \\dfrac{x}{2} + 4 \\qquad h(x) = 3x - 1$\nSolve $hg(x) = 5$.", [
    qIntro("x13-intro", S => { keys(S); machC("x", "g(x)", "hg(x)", { names: ["g", "h"] })(S) }),
    pickBeat("x13-first", "Which function goes first in $hg(x)$?", S => { keys(S); machC("x", "g(x)", "hg(x)", { names: ["g", "h"] })(S) }, {
      options: ["$h$", "$g$"], answer: 1,
      notes: { 0: "In $hg(x)$, $g$ is next to the $x$, so $g$ goes first." },
    }),
    watch("x13-sub", "So $\\frac{x}{2} + 4$ goes into $h$, in place of its $x$. $hg(x) = 3\\left(\\frac{x}{2} + 4\\right) - 1$.", S => {
      keys(S); machC("x", "g(x)", "hg(x)", { names: ["g", "h"] })(S)
      show(() => row([A("a", "hg(x)"), op("e", "="), A("b", `3\\left(${c(PINK, "\\tfrac{x}{2} + 4")}\\right) - 1`)]))(S)
    }, 6.4),
    watch("x13-eq", "It must equal $5$. That line alone earns two of the three marks.", S => {
      keys(S); show(() => row([A("b", `3\\left(${c(PINK, "\\tfrac{x}{2} + 4")}\\right) - 1`), op("e", "="), A("c", "5")]))(S)
    }, 5.4),
    askAlg("x13-br", "Multiply out the bracket. What is $3\\left(\\frac{x}{2} + 4\\right)$?", S => { keys(S) }, {
      target: "3x÷2+12", vars: ["x"], form: "any", algOps: ["÷"],
      above: () => row([A("wb", `3\\left(\\tfrac{x}{2} + 4\\right) - 1 = 5`)]),
      form2: (_S, box) => row([A("ql", "3\\left(\\tfrac{x}{2} + 4\\right)"), op("qe", "="), box]),
      slips: [{ v: "3x÷2+4", say: "The $3$ multiplies the $4$ too. $3 \\times 4 = 12$." }, { v: "3x÷6+12", say: "$3 \\times \\frac{x}{2}$ is $\\frac{3x}{2}$. Only the top is multiplied." }],
      walk: [{ say: "$3 \\times \\frac{x}{2} = \\frac{3x}{2}$.", show: lit("wb") }, { say: "And $3 \\times 4 = 12$." }],
    }),
    ask("x13-x", "So $\\frac{3x}{2} + 11 = 5$. What is $x$?", S => { keys(S) }, {
      answer: -4, neg: true, typed: "−4",
      above: () => row([A("wa", "\\tfrac{3x}{2} + 12 - 1 = 5")]),
      form: (_S, box) => row([A("ql", X("x")), op("qe", "="), box]),
      slips: [{ v: "4", say: "$\\frac{3x}{2} = 5 - 11 = -6$, a negative." }, { v: "−6", say: "That is $\\frac{3x}{2}$. Times by $2$, then divide by $3$." }, { v: "−9", say: "$\\frac{3x}{2} = -6$. Times by $2$ first, so $3x = -12$." }],
      walk: [{ say: "$12 - 1 = 11$, so take $11$ from both sides.", show: lit("wa") }, { say: "Then $\\frac{3x}{2} = -6$. Times by $2$, then divide by $3$." }],
    }),
  ]),
  // w25_12 Q20
  ...inQuestion("20 $f(x) = ax + 3 \\qquad g(x) = (x + b)^2$\n(a) Find $f^{-1}(x)$.", [
    qIntro("x14-intro", S => { keys(S); show(() => row([A("a", `y = a${X("x")} + 3`)]))(S) }, { say: "Here the function has a letter $a$ in it. Treat $a$ like a number." }),
    askAlg("x14-a", "Find $f^{-1}(x)$.", S => { keys(S) }, {
      target: "(x−3)÷a", vars: ["x", "a"], form: "any", algOps: ["÷"],
      above: () => row([A("wa", `y = a${X("x")} + 3`)]),
      form2: (_S, box) => row([A("ql", INV), op("qe", "="), box]),
      slips: [
        { v: "x÷a−3", say: "Undo in reverse order. Take away $3$ first, then divide by $a$." },
        { v: "(x+3)÷a", say: "$+3$ is undone by taking $3$ away." },
        { v: "x−3÷a", say: "All of $x - 3$ is divided by $a$, so it all goes on the top." },
      ],
      walk: [{ say: "Take away $3$ first. $y - 3 = ax$.", show: lit("wa") }, { say: "Then divide by $a$, and write it with $x$." }],
    }),
  ]),
  ...inQuestion("(b) $gf(x) = 9x^2 + 24x + 16$\n$a$ and $b$ are positive integers.\nFind the value of $a$ and the value of $b$.", [
    watch("x15-gf", "$gf(x)$ means $f$ first. $ax + 3$ goes into $g$, so $gf(x) = (ax + 3 + b)^2$.", S => {
      keys(S); machC("x", "ax + 3", "gf(x)", { names: ["f", "g"] })(S); show(() => row([A("a", "gf(x)"), op("e", "="), A("b", `(${c(YELLOW, "a x + 3")} + b)^2`)]))(S)
    }, 6.4),
    watch("x15-sq", "$9x^2$ is $(3x)^2$, $16$ is $4^2$, and $2 \\times 3x \\times 4 = 24x$. So it is $(3x + 4)^2$.", S => {
      keys(S); show(() => lines("w", row([A("a", "9x^2 + 24x + 16")]), row([op("e", "="), A("b", `(${G("3")}x + ${G("4")})^2`)])))(S)
    }, 6.4),
    ask("x15-a", "Match $(ax + 3 + b)^2$ with $(3x + 4)^2$. What is $a$?", S => { keys(S) }, {
      answer: 3,
      above: () => row([A("wa", "(ax + 3 + b)^2 = (3x + 4)^2")]),
      form: (_S, box) => row([A("ql", "a"), op("qe", "="), box]),
      slips: [{ v: "9", say: "$a$ is the number in front of $x$ inside the bracket, $3x$." }],
      walk: [{ say: "Look at the $x$ term inside each bracket.", show: lit("wa") }, { say: "$ax$ matches $3x$." }],
    }),
    ask("x15-b", "And $3 + b = 4$. What is $b$?", S => { keys(S) }, {
      answer: 1,
      above: () => row([A("wa", "(3x + 3 + b)^2 = (3x + 4)^2")]),
      form: (_S, box) => row([A("ql", "b"), op("qe", "="), box]),
      slips: [{ v: "4", say: "$3 + b = 4$, so $b$ is what you add to $3$ to make $4$." }, { v: "7", say: "$3 + b = 4$. Take away $3$." }],
      walk: [{ say: "The numbers inside must match.", show: lit("wa") }, { say: "$3 + b = 4$." }],
    }),
  ]),
]

// ── 5. Domain and range ──────────────────────────────────────────────────

const gF = (x: number) => 2 - 6 * x
const DR = (o: { dom?: boolean; ran?: boolean; pt?: boolean } = {}) => (S: Scene) => {
  graph(S, {
    x0: -10, x1: 4, y0: -30, y1: 70, xs: 2, ys: 10, xm: 1, ym: 5, xName: "x", yName: "y", mid: true,
    lines: [
      { id: "g", pts: [[-10, gF(-10)], [4, gF(4)]], col: PINK, at: 0.2, dur: 1.4 },
      ...(o.dom ? [{ id: "dom", pts: [[-8, 0], [4, 0]] as [number, number][], col: BLUE, at: 0.4, dur: 1.2, lit: [0] }] : []),
      ...(o.ran ? [{ id: "ran", pts: [[0, 50], [0, -30]] as [number, number][], col: PINK, at: 0.4, dur: 1.2, lit: [0] }] : []),
      ...(o.pt ? [{ id: "d1", pts: [[-8, 0], [-8, 50]] as [number, number][], col: "#7a7875", dash: true, at: 0.2, dur: 0.6 }, { id: "d2", pts: [[-8, 50], [0, 50]] as [number, number][], col: "#7a7875", dash: true, at: 0.8, dur: 0.6 }] : []),
    ],
    pts: o.pt ? [{ id: "p", x: -8, y: 50, col: YELLOW, at: 0.4, tex: "(-8, 50)", side: "ne" }] : [],
  })
}

const DOMAIN: Beat[] = [
  watch("d-dom", "The *domain* is the set of $x$ values that may go in.", S => { keys(S); DR({ dom: true })(S) }, 5),
  watch("d-ran", "The *range* is the set of values that come out.", S => { keys(S); DR({ dom: true, ran: true })(S) }, 5),
  // s25_23 Q10(d)
  ...inQuestion("(d) The domain of $g(x)$ is $x > -8$.\nFind the range of $g(x)$.", [
    qIntro("x16-intro", S => { keys(S); DR({ dom: true })(S) }, { say: "Here is part (d) of that question, with $g(x) = 2 - 6x$." }),
    ask("x16-end", "Start at the end of the domain. What is $g(-8)$?", S => { keys(S); DR({ dom: true })(S) }, {
      answer: 50, neg: true,
      above: () => row([A("wa", `g(${X(-8)})`), op("we", "="), A("wb", `2 - 6 \\times ${X("(-8)")}`)]),
      form: (_S, box) => row([A("ql", `g(${X(-8)})`), op("qe", "="), box]),
      slips: [{ v: "−46", say: "$-6 \\times (-8)$ is $+48$." }],
      then: S => { DR({ dom: true, pt: true })(S) },
      walk: [{ say: "$6 \\times (-8) = -48$.", show: lit("wb") }, { say: "Taking away $-48$ is adding $48$." }],
    }),
    watch("x16-dir", "As $x$ gets bigger, $2 - 6x$ gets smaller. So every value out is less than $50$.", S => { keys(S); DR({ dom: true, pt: true, ran: true })(S) }, 6.4),
    pickBeat("x16-pick", "So what is the range?", S => { keys(S); DR({ dom: true, pt: true, ran: true })(S) }, {
      options: ["$g(x) < 50$", "$g(x) > 50$", "$g(x) > -8$"], answer: 0,
      notes: { 1: "The line goes down to the right, so the values are below $50$.", 2: "$-8$ is the edge of the domain, what goes in. The range is what comes out." },
    }),
    watch("x16-mark", "$50$ on its own earns one mark. $g(x) < 50$ earns both.", S => { keys(S); DR({ dom: true, pt: true, ran: true })(S); show(() => row([A("a", G("g(x) < 50"))]))(S) }, 5),
  ]),
]

// ── 6. Equations with functions ──────────────────────────────────────────

const EQUATIONS: Beat[] = [
  // w23_11 Q22(c)
  ...inQuestion("22 $f(x) = \\dfrac{x}{4} + 3 \\qquad g(x) = 2(x - 1)$\n(c) $f(p) = g(p + 5)$\nFind the value of $p$.", [
    qIntro("x17-intro", S => { keys(S) }, { say: "Here is part (c) of the question with $\\frac{x}{4} + 3$." }),
    watch("x17-f", "$f(p)$ means $p$ goes in place of $x$. So $f(p) = \\frac{p}{4} + 3$.", S => { keys(S); show(() => row([A("a", "f(p)"), op("e", "="), F("f", "p", "4"), A("b", "+ 3")]))(S) }, 5.4),
    askAlg("x17-g", "Now $p + 5$ goes in place of $x$ in $2(x - 1)$. What is $g(p + 5)$?", S => { keys(S) }, {
      target: "2(p+4)", vars: ["p"], form: "any",
      above: () => row([A("wa", `g(${X("x")}) = 2(${X("x")} - 1)`)]),
      form2: (_S, box) => row([A("ql", "g(p + 5)"), op("qe", "="), box]),
      slips: [{ v: "2p+9", say: "The $-1$ is inside the bracket too. $2(p + 5 - 1)$." }, { v: "2p+5−1", say: "All of $p + 5 - 1$ is multiplied by $2$." }, { v: "2(p+5)", say: "Keep the $-1$. $2(p + 5 - 1)$." }],
      walk: [{ say: "Write $p + 5$ where the $x$ is.", show: lit("wa") }, { say: "$2(p + 5 - 1)$, then tidy it up." }],
    }),
    watch("x17-eq", "So $\\frac{p}{4} + 3 = 2p + 8$. Times every term by $4$ to clear the fraction.", S => {
      keys(S); show(() => lines("w", row([F("f", "p", "4"), A("b", "+ 3 = 2p + 8")]), row([A("c", "p + 12 = 8p + 32")])))(S)
    }, 6),
    ask("x17-p", "Solve $p + 12 = 8p + 32$. What is $p$? Type it as a division.", S => { keys(S) }, {
      answer: -20 / 7, neg: true, calc: true, dec: true, typed: "−20÷7",
      accept: v => Math.abs(v + 20 / 7) < 0.006,
      above: () => row([A("wa", "p + 12 = 8p + 32")]),
      form: (_S, box) => row([A("ql", "p"), op("qe", "="), box]),
      slips: [{ v: "2.857142857142857", say: "$12 - 32 = -20$, so it is negative." }, { v: "−2.2222222222222223", say: "$8p - p$ is $7p$, not $9p$." }, { v: "−2.8", say: "That is cut short. Type it as $-20 \\div 7$, or $-2.86$." }],
      walk: [{ say: "Bring the $p$ terms together. $12 - 32 = 8p - p$.", show: lit("wa") }, { say: "So $-20 = 7p$. Divide by $7$." }],
    }),
    watch("x17-mark", "So $p = -\\frac{20}{7}$. The first line, $\\frac{p}{4} + 3 = 2(p + 5 - 1)$, earns a mark on its own.", S => { keys(S); show(() => row([A("a", `p = ${G("-\\tfrac{20}{7}")}`)]))(S) }, 6),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a function turns each number that goes in into one that comes out.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "$f(a)$ means put $a$ in place of $x$.",
          "$f^{-1}$ undoes $f$. Write $y = f(x)$, make $x$ the subject, then write it with $x$.",
          "$fg(x)$ means $g$ first, then $f$.",
          "The domain is what goes in, and the range is what comes out.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MACHINE, ...BACK, ...INVERSE, ...COMPOSITE, ...DOMAIN, ...EQUATIONS, ...END]

const PARTS: [string, string][] = [
  ["m-what", "A function is a machine"],
  ["b-out", "Working backwards"],
  ["i-what", "The inverse function"],
  ["c-join", "Two functions together"],
  ["d-dom", "Domain and range"],
  ["x17-intro", "Equations with functions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
