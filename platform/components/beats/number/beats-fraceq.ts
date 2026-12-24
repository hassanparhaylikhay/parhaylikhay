/**
 * Equations with fractions (2.5), on the number board.
 *
 * By hand first, before each new sort: a bar cut into parts (x over 3 is 4,
 * how big is x?); a number tried on every term until both bottoms are gone; a
 * whole bottom with x in it dragged over the =; brackets tapped as they cancel
 * with a bottom. Then exam questions on the open board, in the student's own
 * lines: the first of each sort together, the rest alone, with one like it for
 * a student who slipped. Last, five questions to check themselves.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s24_22 Q7(a) x/3 = 7, 21; s21_22 Q3(b) m/2 − 4 = 5, 18; s21_21 Q3(c)
 * (3 − k)/4 = 1, −1; w16_12 Q20 (2x − 1)/4 + (x − 2)/3 = 2, 3.5; w14_22
 * Q8(c) (2x − 3)/4 + (5 − x)/3 = 0, −5.5; w19_22 Q6(c) (4x + 5)/(1 − 3x)
 * = 2, −0.3; s22_12 Q24(a) (2 − 5x)/(3x + 10) = 3, −2; s24_12 Q24
 * x/(x − 1) − 5/(x − 3) = 1, ½; s25_23 Q20 3x/(x − 1) + 4/(x + 2) = 3,
 * −2/7; s23_12 Q21 5x/(x − 3) = x + 4, 6 or −2; s24_21 Q10(d)
 * 2/(x + 3) + 5/(x − 2) = 1, 8.10 or −2.10; w25_22 Q21 (2x + 1)/(x + 4)
 * + 5 = x, 6.32 or −3.32. For one more like it: w23_11 Q24
 * 3x/(x + 1) − 2/(x − 1) = 3, 1/5; s22_21 (c) 4/(x − 1) + 2/(2x + 3) = 1,
 * 5.65 or −1.15 (worked out here, not looked up).
 * The check: w22_12 Q19 (3x − 1)/6 + (x + 2)/4 = 5/3, 16/9; s17_12 Q23(a)
 * 7x/(4 − 3x) = 3, 3/4; s17_11 Q24(a) 6/(x + 1) = 5/(x − 3), 23; w25_21 Q23
 * x/(x + 3) − 4/(x − 5) = 1, 3/7; w17_21 Q5(a) y/(2y + 3) = 2/(y + 5), −3 or
 * 2. One more of each: s16_21 Q2(a) (p − 1)/(7 − p) = 5, 6; s18_12 Q8
 * 4/(x − 11) = 1/(3x), −1; w21_21 Q9(c) 3/(x − 2) + x/(x + 5) = 1, 12.5.
 *
 * Colours: x blue, a bottom yellow until it has gone, what cancels pink and
 * struck, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, YELLOW, resetBeat, later } from "./scene"
import { type Beat, look, lit, room, ask, stack, inQuestion, qIntro, withSay, crossBeat, pickBeat } from "./kit"
import { cancelBeats, clearPick, clearTry, partsBeat } from "./clearing"
import { type Q, checkUp, lookBack, practise, solve } from "./open-kit"
import { solveKind } from "./opensolve"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const A = (id: string, tex: string, col?: string) => atom(id, tex, { col })
const F = (id: string, t: string, b: string): ENode => frac(id, atom(`${id}t`, t), atom(`${id}b`, b, { col: YELLOW }))
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = f; look(S, ["eq"]) }
const at = (f: () => ENode) => (S: Scene) => { keys(S); show(f)(S) }
const MOVE = "Moving across does the opposite."
/** A bracket that comes in only once the bottom has landed beside it (its room is kept from the start). */
const BR = (id: string, ch: string, S?: Scene, col?: string) => A(id, (S?.vals.brk ?? 1) > 0 ? ch : `\\phantom{${ch}}`, col)
/** The bottom moved across: the line glides to its new shape, then the brackets come. */
const landed = (f: (S?: Scene) => ENode) => (S: Scene) => { S.vals.brk = 0; S.eqFn = f; later(S, 2.4, S2 => { S2.vals.brk = 1 }) }
const LIKE = "Here's one like it, with new numbers."
const x = (id: string, tex: string, col?: string) => atom(id, tex, { col })

// ── 1. A number on the bottom ────────────────────────────────────────────

const E1 = {
  s0: () => row([F("f", "x", "3"), op("eq", "="), A("r", "7")]),
  s1: () => row([A("ft", "x"), op("eq", "="), A("r", "7"), op("m", "\\times"), A("fb", "3", YELLOW)]),
}
const NUMBOT: Beat[] = [
  partsBeat("nb-parts", "This bar is $x$, cut into $3$ equal parts. One part is $4$. How big is $x$?", { n: 3, one: 4, end: "The $3$ divides $x$. On the other side it multiplies." }),
  ...inQuestion("(a) Solve $\\dfrac{x}{3} = 7$.", [
    qIntro("x1-intro", at(E1.s0)),
    crossBeat("x1-move", "What is dividing $x$? Drag it over the $=$.", at(E1.s0), {
      ids: ["fb"], label: "3", options: ["$\\times 3$", "$\\div 3$", "$-3$"], answer: 0,
      notes: { 1: "The $3$ divides, so across it multiplies.", 2: MOVE },
      then: S => { S.eqFn = E1.s1 },
    }),
    ask("x1-ans", "So what is $x$?", at(E1.s1), {
      answer: 21, calc: true,
      slips: [{ v: "10", say: "It is $7 \\times 3$, not $7 + 3$." }, { v: "2.333", tol: 0.01, say: "The $3$ moved across as a times. It is $7 \\times 3$." }],
      form: (_S, box) => stack("w", E1.s1(), row([A("x", "x"), op("e2", "="), box])),
      walk: [{ say: "The $3$ is now multiplying the $7$.", show: lit("fb", "r") }, { say: "Work out $7 \\times 3$.", show: lit("e2") }],
    }),
  ]),
  solve({ id: "x2", say: "The next part. Let's do it together.", guide: true, card: "(b) Solve $\\dfrac{m}{2} - 4 = 5$.", kind: solveKind({ eq: "m÷2−4=5", u: "m", ops: ["×"], model: ["m÷2=5+4", "m÷2=9", "m=9×2", "m=18"] }) }),
  pickBeat("nb-whole", "Here the top has two terms. What does the $4$ divide?", S => {
    alone(S)
    S.eqFn = () => frac("f", row([A("t3", "3"), op("ts", "-"), A("tk", "k")]), A("d4", "4", YELLOW))
  }, {
    options: ["All of $3 - k$", "Only the $k$"], answer: 0,
    notes: { 1: "The line goes under the whole top, so the $4$ divides both terms." },
    then: S => { S.boxes = [{ ids: ["t3", "ts", "tk"], col: BLUE, t0: S.time }] },
    rightNote: "Yes. So when the $4$ crosses, all of $3 - k$ is left.", after: 4600,
  }),
  ...practise(
    { id: "x3", say: "Now this one on your own.", ask: "Solve it line by line.", card: "(c) Solve $\\dfrac{3 - k}{4} = 1$.", kind: solveKind({ eq: "(3−k)÷4=1", u: "k", ops: ["×"], model: ["3−k=1×4", "3−k=4", "−k=1", "k=−1"] }) },
    { id: "x3-like", say: LIKE, kind: solveKind({ eq: "(5−k)÷3=4", u: "k", ops: ["×"], model: ["5−k=4×3", "5−k=12", "−k=7", "k=−7"] }) },
  ),
]

// ── 2. Two fractions ─────────────────────────────────────────────────────

const TWO: Beat[] = [
  clearTry("tf-try", "Type one number to multiply every term by. Which one clears both fractions?", { bots: [2, 3], r: 5 }),
  solve({ id: "x4", say: "Now a past paper question. Let's do it together.", guide: true, card: "Solve the equation $\\dfrac{2x - 1}{4} + \\dfrac{x - 2}{3} = 2$.", kind: solveKind({ eq: "(2x−1)÷4+(x−2)÷3=2", u: "x", model: ["3(2x−1)+4(x−2)=[24]", "6x−3+4x−8=24", "10x−11=24", "10x=35", "x=3.5"] }) }),
  ...practise(
    { id: "x5", say: "Now one on your own.", ask: "Clear the fractions, then solve it line by line.", card: "(c) Solve the equation $\\dfrac{2x - 3}{4} + \\dfrac{5 - x}{3} = 0$.", kind: solveKind({ eq: "(2x−3)÷4+(5−x)÷3=0", u: "x", model: ["3(2x−3)+4(5−x)=[0]", "6x−9+20−4x=0", "2x+11=0", "2x=−11", "x=−5.5"] }) },
    { id: "x5-like", say: LIKE, kind: solveKind({ eq: "(3x−2)÷5+(4−x)÷2=0", u: "x", model: ["2(3x−2)+5(4−x)=[0]", "6x−4+20−5x=0", "x+16=0", "x=−16"] }) },
  ),
]

// ── 3. x on the bottom ───────────────────────────────────────────────────

const den = (id: string, a: string, sg: string, b: string) => [x(`${id}1`, a, YELLOW), op(`${id}s`, sg, { col: YELLOW }), x(`${id}2`, b, YELLOW)]
const OPTS = (b: string) => [`$\\times (${b})$`, `$\\div (${b})$`, `$-(${b})$`]
const H1 = {
  s0: () => row([frac("f", A("t", "6"), row(den("b", "x", "+", "1"))), op("eq", "="), A("r", "2")]),
  s1: (S?: Scene) => row([A("t", "6"), op("eq", "="), A("r", "2"), BR("l", "(", S, YELLOW), ...den("b", "x", "+", "1"), BR("p", ")", S, YELLOW)]),
}
const H2 = {
  s0: () => row([frac("f", A("t", "4"), row(den("b", "x", "+", "2"))), op("eq", "="), frac("g", A("r", "3"), row(den("d", "x", "-", "1")))]),
  s1: (S?: Scene) => row([A("t", "4"), op("eq", "="), frac("g", row([A("r", "3"), BR("l", "(", S, YELLOW), ...den("b", "x", "+", "2"), BR("p", ")", S, YELLOW)]), row(den("d", "x", "-", "1")))]),
  s2: (S?: Scene) => row([A("t", "4"), BR("l2", "(", S, YELLOW), ...den("d", "x", "-", "1"), BR("p2", ")", S, YELLOW), op("eq", "="), A("r", "3"), A("l", "(", YELLOW), ...den("b", "x", "+", "2"), A("p", ")", YELLOW)]),
}
const XBOT: Beat[] = [
  crossBeat("xb-one", "Now $x$ is on the bottom. Drag the whole bottom over the $=$.", at(H1.s0), {
    ids: ["b1", "bs", "b2"], label: "x + 1", options: OPTS("x + 1"), answer: 0,
    notes: { 1: "The bottom divides, so across it multiplies.", 2: MOVE },
    landed: "It multiplies the $2$, so it goes in a bracket.",
    then: landed(H1.s1), wait: 4400,
  }),
  crossBeat("xb-two", "This one has two bottoms. Drag $x + 2$ over the $=$.", at(H2.s0), {
    ids: ["b1", "bs", "b2"], label: "x + 2", options: OPTS("x + 2"), answer: 0,
    notes: { 1: "It divides, so across it multiplies.", 2: MOVE },
    landed: "It multiplies the $3$ on the top.",
    then: landed(H2.s1), wait: 3800,
  }),
  crossBeat("xb-three", "Now drag $x - 1$ over to the left.", at(H2.s1), {
    ids: ["d1", "ds", "d2"], label: "x - 1", options: OPTS("x - 1"), answer: 0,
    notes: { 1: "It divides, so across it multiplies.", 2: MOVE },
    landed: "Each top is multiplied by the other bottom.",
    then: landed(H2.s2), wait: 4400,
  }),
  solve({ id: "x6", say: "Now a past paper question. Let's do it together.", guide: true, card: "(c) Solve $\\dfrac{4x + 5}{1 - 3x} = 2$.", kind: solveKind({ eq: "(4x+5)÷(1−3x)=2", u: "x", model: ["4x+5=[2(1−3x)]", "4x+5=2−6x", "4x+6x=2−5", "10x=−3", "x=−0.3"] }) }),
  ...practise(
    { id: "x7", say: "Now one on your own.", ask: "Solve it line by line.", card: "(a) Solve $\\dfrac{2 - 5x}{3x + 10} = 3$.", kind: solveKind({ eq: "(2−5x)÷(3x+10)=3", u: "x", model: ["2−5x=[3(3x+10)]", "2−5x=9x+30", "2−30=9x+5x", "−28=14x", "x=−2"] }) },
    { id: "x7-like", say: LIKE, kind: solveKind({ eq: "(1−4x)÷(x+5)=2", u: "x", model: ["1−4x=[2(x+5)]", "1−4x=2x+10", "1−10=2x+4x", "−9=6x", "x=−1.5"] }) },
  ),
]

// ── 4. x on two bottoms ──────────────────────────────────────────────────

const T0 = () => row([F("a", "4", "x - 1"), op("p", "+"), F("b", "3", "x + 2"), op("eq", "="), A("r", "2")])
const XTWO: Beat[] = [
  clearPick("xt-pick", "Two bottoms, and three terms. What do we multiply every term by?", {
    eq: T0, answer: 2,
    picks: [
      { tex: "(x - 1)", say: "$x - 1$ is gone, but $x + 2$ is still on the bottom.", left: () => row([A("k1", "4"), op("kp", "+"), frac("kf", A("k2", "3(x - 1)"), atom("k3", "x + 2", { col: YELLOW, pulse: true })), op("ke", "="), A("k4", "2(x - 1)")]) },
      { tex: "(x + 2)", say: "$x + 2$ is gone, but $x - 1$ is still on the bottom.", left: () => row([frac("kf", A("k1", "4(x + 2)"), atom("k3", "x - 1", { col: YELLOW, pulse: true })), op("kp", "+"), A("k2", "3"), op("ke", "="), A("k4", "2(x + 2)")]) },
      { tex: "(x - 1)(x + 2)", say: "Yes, by both. Then each bottom has something to cancel with." },
    ],
  }),
  ...cancelBeats("xt-c", {
    eq: T0, br: ["x - 1", "x + 2"], sign: "+",
    terms: [{ top: "4", bot: 0, left: "4(x + 2)" }, { top: "3", bot: 1, left: "3(x - 1)" }],
    r: "2", rLeft: "2(x - 1)(x + 2)", end: "No fractions are left. Each top kept the other bracket.",
  }),
  solve({ id: "x8", say: "Now a past paper question. Let's do it together.", guide: true, card: "Solve $\\dfrac{x}{x - 1} - \\dfrac{5}{x - 3} = 1$.", kind: solveKind({ eq: "x÷(x−1)−5÷(x−3)=1", u: "x", ops: ["x²"], model: ["x(x−3)−5(x−1)=[(x−1)(x−3)]", "x²−3x−5x+5=x²−4x+3", "−8x+5=−4x+3", "−8x+4x=3−5", "−4x=−2", "x=0.5"] }) }),
  ...practise(
    { id: "x9", say: "Now one on your own.", ask: "Clear the fractions first.", card: "Solve.\n$\\dfrac{3x}{x - 1} + \\dfrac{4}{x + 2} = 3$", kind: solveKind({ eq: "3x÷(x−1)+4÷(x+2)=3", u: "x", ops: ["x²"], model: ["3x(x+2)+4(x−1)=[3(x−1)(x+2)]", "3x²+6x+4x−4=3x²+3x−6", "10x−4=3x−6", "10x−3x=−6+4", "7x=−2", "x=−2÷7"] }) },
    { id: "x9-like", say: "Here's another past paper question like it.", card: "Solve $\\dfrac{3x}{x + 1} - \\dfrac{2}{x - 1} = 3$.", kind: solveKind({ eq: "3x÷(x+1)−2÷(x−1)=3", u: "x", ops: ["x²"], model: ["3x(x−1)−2(x+1)=[3(x+1)(x−1)]", "3x²−3x−2x−2=3x²−3", "−5x−2=−3", "−5x=−1", "x=1÷5"] }) },
  ),
]

// ── 5. When x² stays ─────────────────────────────────────────────────────

const ROOTS = ["x²", "±", "sqrt", "∨"]
const QUAD: Beat[] = [
  solve({ id: "x10", say: "In this one the $x^2$ stays. Let's do it together.", guide: true, card: "Solve.\n$\\dfrac{5x}{x - 3} = x + 4$", kind: solveKind({ eq: "5x÷(x−3)=x+4", u: "x", ops: ["x²", "∨"], model: ["5x=[(x+4)(x−3)]", "5x=x²+x−12", "0=x²−4x−12", "(x−6)(x+2)=0", "x=6∨x=−2"] }) }),
  ...practise(
    { id: "x11", say: "Now one on your own.", ask: "Clear the fractions, then get $0$ on one side.", card: "(d) Solve $\\dfrac{2}{x + 3} + \\dfrac{5}{x - 2} = 1$.\nShow all your working and give your answers correct to 2 decimal places.", kind: solveKind({ eq: "2÷(x+3)+5÷(x−2)=1", u: "x", dp: 2, ops: ROOTS, model: ["2(x−2)+5(x+3)=[(x+3)(x−2)]", "2x−4+5x+15=x²+x−6", "7x+11=x²+x−6", "0=x²−6x−17", "x=(6±√([104]))÷2", "x=8.10∨x=−2.10"] }) },
    { id: "x11-like", say: "Here's another past paper question like it.", card: "(c) Solve $\\dfrac{4}{x - 1} + \\dfrac{2}{2x + 3} = 1$.\nShow all your working and give your answers correct to 2 decimal places.", kind: solveKind({ eq: "4÷(x−1)+2÷(2x+3)=1", u: "x", dp: 2, ops: ROOTS, model: ["4(2x+3)+2(x−1)=[(x−1)(2x+3)]", "8x+12+2x−2=2x²+x−3", "10x+10=2x²+x−3", "0=2x²−9x−13", "x=(9±√([185]))÷4", "x=5.65∨x=−1.15"] }) },
  ),
  ...practise(
    { id: "x12", say: "In this one only one term has a bottom.", ask: "Solve it line by line.", card: "Solve the equation.\n$\\dfrac{2x + 1}{x + 4} + 5 = x$\nYou must show all your working and give your answers correct to 2 decimal places.", kind: solveKind({ eq: "(2x+1)÷(x+4)+5=x", u: "x", dp: 2, ops: ROOTS, model: ["2x+1+5(x+4)=[x(x+4)]", "2x+1+5x+20=x²+4x", "7x+21=x²+4x", "0=x²−3x−21", "x=(3±√([93]))÷2", "x=6.32∨x=−3.32"] }) },
    { id: "x12-like", say: LIKE, card: "Solve.\n$\\dfrac{x + 3}{x - 2} + 2 = x$\nGive your answers correct to 2 decimal places.", kind: solveKind({ eq: "(x+3)÷(x−2)+2=x", u: "x", dp: 2, ops: ROOTS, model: ["x+3+2(x−2)=[x(x−2)]", "x+3+2x−4=x²−2x", "3x−1=x²−2x", "0=x²−5x+1", "x=(5±√([21]))÷2", "x=4.79∨x=0.21"] }) },
  ),
]

// ── 6. The check ─────────────────────────────────────────────────────────

const like = (id: string, say: string, kind: Q["kind"], card?: string): Q => ({ id, say, kind, card })
const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "fractions with numbers on the bottom", say: "", card: "Solve.\n$\\dfrac{3x - 1}{6} + \\dfrac{x + 2}{4} = \\dfrac{5}{3}$",
    kind: solveKind({ eq: "(3x−1)÷6+(x+2)÷4=5÷3", u: "x", model: ["2(3x−1)+3(x+2)=[20]", "6x−2+3x+6=20", "9x+4=20", "9x=16", "x=16÷9"] }),
    like: like("c1-like", "One more with numbers on the bottom.", solveKind({ eq: "(2x−1)÷3+(x+3)÷5=2", u: "x", model: ["5(2x−1)+3(x+3)=[30]", "10x−5+3x+9=30", "13x+4=30", "13x=26", "x=2"] })),
  },
  {
    id: "c2", what: "one fraction with $x$ on the bottom", say: "", card: "(a) Solve $\\dfrac{7x}{4 - 3x} = 3$.",
    kind: solveKind({ eq: "7x÷(4−3x)=3", u: "x", model: ["7x=[3(4−3x)]", "7x=12−9x", "7x+9x=12", "16x=12", "x=3÷4"] }),
    like: like("c2-like", "One more with a letter on the bottom.", solveKind({ eq: "(p−1)÷(7−p)=5", u: "p", model: ["p−1=[5(7−p)]", "p−1=35−5p", "p+5p=35+1", "6p=36", "p=6"] }), "(a) Solve the equation $\\dfrac{p - 1}{7 - p} = 5$."),
  },
  {
    id: "c3", what: "a fraction on each side", say: "", card: "(a) Solve $\\dfrac{6}{x + 1} = \\dfrac{5}{x - 3}$.",
    kind: solveKind({ eq: "6÷(x+1)=5÷(x−3)", u: "x", model: ["6(x−3)=[5(x+1)]", "6x−18=5x+5", "6x−5x=5+18", "x=23"] }),
    like: like("c3-like", "One more with a fraction on each side.", solveKind({ eq: "4÷(x−11)=1÷(3x)", u: "x", model: ["4×3x=[x−11]", "12x=x−11", "12x−x=−11", "11x=−11", "x=−1"], ops: ["×"] }), "Solve $\\dfrac{4}{x - 11} = \\dfrac{1}{3x}$."),
  },
  {
    id: "c4", what: "$x$ on two bottoms", say: "", card: "Solve.\n$\\dfrac{x}{x + 3} - \\dfrac{4}{x - 5} = 1$",
    kind: solveKind({ eq: "x÷(x+3)−4÷(x−5)=1", u: "x", ops: ["x²"], model: ["x(x−5)−4(x+3)=[(x+3)(x−5)]", "x²−5x−4x−12=x²−2x−15", "−9x−12=−2x−15", "−9x+2x=−15+12", "−7x=−3", "x=3÷7"] }),
    like: like("c4-like", "One more with $x$ on two bottoms.", solveKind({ eq: "3÷(x−2)+x÷(x+5)=1", u: "x", ops: ["x²"], model: ["3(x+5)+x(x−2)=[(x−2)(x+5)]", "3x+15+x²−2x=x²+3x−10", "x+15=3x−10", "15+10=3x−x", "25=2x", "x=12.5"] }), "(c) Solve $\\dfrac{3}{x - 2} + \\dfrac{x}{x + 5} = 1$."),
  },
  {
    id: "c5", what: "a quadratic at the end", say: "", card: "(a) Solve $\\dfrac{y}{2y + 3} = \\dfrac{2}{y + 5}$.",
    kind: solveKind({ eq: "y÷(2y+3)=2÷(y+5)", u: "y", ops: ["x²", "∨"], model: ["y(y+5)=[2(2y+3)]", "y²+5y=4y+6", "y²+y−6=0", "(y+3)(y−2)=0", "y=−3∨y=2"] }),
    like: like("c5-like", "One more that ends in a quadratic.", solveKind({ eq: "x÷(x+3)=2÷(x+1)", u: "x", ops: ["x²", "∨"], model: ["x(x+1)=[2(x+3)]", "x²+x=2x+6", "x²−x−6=0", "(x−3)(x+2)=0", "x=3∨x=−2"] })),
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, clear the fractions first, then solve as usual.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null, foot: lookBack(S) || undefined,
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

const BEATS_LIST: Beat[] = [...NUMBOT, ...TWO, ...XBOT, ...XTWO, ...QUAD, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["nb-parts", "A number on the bottom"],
  ["tf-try", "Two fractions"],
  ["xb-one", "x on the bottom"],
  ["xt-pick", "x on two bottoms"],
  ["x10", "When x² stays"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
