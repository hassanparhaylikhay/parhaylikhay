/**
 * Functions (2.12) on the open board, with the function machine.
 *
 * By hand first: the student puts numbers into a machine, says what came out,
 * runs it backwards to find what went in, and taps the steps in the order
 * they are undone. On paper the number goes in place of x, an equation runs
 * it backwards, and the inverse is y = ..., x on its own, then x in place of
 * y. The first exam question of each kind is guided; the rest are written
 * line by line (openfunc.ts reads f(11), fg(4) and f⁻¹(x)). Two machines
 * joined make a composite: fg(x) is g first, as g is next to the x. The
 * domain is what may go in, the range what comes out.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s20_11 Q17 (a) 17, (b) (5 − x)/4; s24_11 Q19(a) 17; s22_11 Q20 (a) 4, (b)
 * (5x − 2)/6; s25_22 Q17 (a) 6, (b) (x − 3)/4; w21_11 Q21 (a) 2, (b)
 * 2 − 6/x; s18_12 Q11 (a) −1/4, (b) (1 − 2x)/3x; s25_23 Q10 (a) 1, (b) −8/3,
 * (c) −71 (B1 f(−22)), (d) g(x) < 50 (B1 50); s22_12 Q18 (x + 7)/3; s23_11 Q20 (x − 10)/7;
 * s23_12 Q17(a) (2 − x)/3; w23_11 Q22 (b) 4(x − 3), (c) −20/7 (B1 p/4 + 3 =
 * 2(p + 5 − 1)); w22_12 Q21(a) 2(x − 1)/3; w25_11 Q19 x = −4 (M2 3(x/2 + 4)
 * − 1 = 5); w25_12 Q20 (a) (x − 3)/a, (b) a = 3, b = 1; s19_21 Q7(c) 19/14.
 * The composites called "like it", and the check, are ours.
 *
 * Colours: what goes in blue, the steps yellow, the undoing steps pink,
 * what comes out chalk, results green; in a composite g's box pink and f's
 * yellow.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, type FBox, BLUE, YELLOW, PINK, GREEN, CHALK, resetBeat, c, fmach } from "./scene"
import { type Beat, look, lit, watch, room, ask, pickBeat, tapAtoms, inQuestion, qIntro, withSay, stack } from "./kit"
import { graph } from "./graph"
import { type Machine, machineIn, machineOut, undoBeat } from "./machine"
import { type Inverse, type Stage, inverseKind, valueKind } from "./openfunc"
import { asked, checkUp, lookBack, practise } from "./open-kit"
import { saysKind, wordsKind } from "./openwords"
import { speak } from "./openboard"

const TOGETHER = "A past paper question. Let's do it together.", OWN = "Now one on your own.", LINES = "Write each line, as you would on paper.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 2.6) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const A = (id: string, tex: string) => atom(id, tex)
const X = (t: string | number) => c(BLUE, String(t))
const G = (t: string | number) => c(GREEN, String(t))
const VAL = (id: string, tex: string, col = CHALK): Omit<FBox, "t0"> => ({ id, tex, kind: "val", col })
const OP = (id: string, tex: string, col = YELLOW, on = false): Omit<FBox, "t0"> => ({ id, tex, kind: "op", col, lit: on })

/** f(11): one number in place of x. */
const at = (name: string, n: string, rule: string, model: string[], slips: Stage["slips"] = [], o: { ops?: string[] } = {}) =>
  valueKind([{ tag: `${name}(${n.replace("−", "-")})`, rule, at: { x: Number(n.replace("−", "-")) }, model, slips }], o)
/** f⁻¹(x), with the mistakes every one of them meets. */
const inv = (rule: string, model: string[], last: string, o: Partial<Inverse> = {}) => inverseKind({ rule, model, last, ...o })

// ── 1. A function is a machine ───────────────────────────────────────────

const M0: Machine = { inn: "\\text{in}", out: "\\text{out}", steps: [{ id: "t3", tex: "\\times 3", undo: "\\div 3", back: "" }, { id: "p2", tex: "+ 2", undo: "- 2", back: "" }] }
const MF: Machine = { ...M0, inn: "x", out: "f(-2)" }
/** f(x) = 3x + 2, with a number in it or its letters */
const machA = (vin: string | null, mid: string, out: string) => (S: Scene) => {
  const k = vin ?? "x"
  fmach(S, [VAL(`a-in${k}`, vin ?? "x", BLUE), OP("t3", "\\times 3"), VAL(`a-mid${k}`, mid), OP("p2", "+ 2"), VAL(`a-out${k}`, out)], [], {})
}

const MACHINE: Beat[] = [
  machineIn("m-in4", "Here's a machine. Put $4$ in. What comes out?", M0, {
    n: 4, mids: [12], out: 14, end: "$4$ went in, and $14$ came out.",
    slips: [{ v: "12", say: "That's after $\\times 3$. There's one more step." }, { v: "18", say: "The steps go from left to right, so $\\times 3$ comes first." }],
    walk: [{ say: "The first step is $\\times 3$.", lit: "t3" }, { say: "Then add $2$.", lit: "p2" }],
  }),
  watch("m-name", "A machine like this is a *function*. We call it $f$, and write $f(x) = 3x + 2$.", S => {
    keys(S); machA(null, "3x", "3x + 2")(S); show(() => row([A("fa", "f(x)"), op("fe", "="), A("fb", `3${X("x")} + 2`)]))(S)
  }, 6.2),
  watch("m-f4", "$4$ went in and $14$ came out, so $f(4) = 14$.", S => {
    keys(S); machA("4", "12", "14")(S); show(() => row([A("fa", `f(${X(4)})`), op("fe", "="), A("fb", "14")]))(S)
  }, 5),
  machineIn("m-fneg", "What is $f(-2)$?", MF, {
    n: -2, mids: [-6], out: -4, end: "$-2$ went in, and $-4$ came out.",
    slips: [{ v: "8", say: "$3 \\times (-2)$ is $-6$, a negative." }, { v: "−8", say: "$-6 + 2$ is $-4$. Adding moves up." }, { v: "−6", say: "That's after $\\times 3$. Then add the $2$." }, { v: "0", say: "The steps go from left to right, so $\\times 3$ comes first." }],
    walk: [{ say: "First $-2 \\times 3$.", lit: "t3" }, { say: "Then add $2$ to it.", lit: "p2" }],
  }),
  tapAtoms("m-tap", "On paper there's no machine. Tap where the $-2$ goes.", S => {
    keys(S); show(() => row([A("fa", "f(-2)"), op("fe", "="), A("n3", "3"), A("nx", X("x")), op("np", "+"), A("n2", "2")]))(S)
  }, {
    taps: ["n3", "nx", "n2"], right: ["nx"],
    notes: { n3: "The $3$ is a step of the machine. It stays.", n2: "The $2$ is a step of the machine. It stays." },
    then: S => {
      S.eqFn = () => row([A("fa", "f(-2)"), op("fe", "="), A("n3", "3"), op("nt", "\\times"), A("nx", X("(-2)")), op("np", "+"), A("n2", "2")])
      speak(S, "The number goes in place of $x$, in brackets when it's negative.")
    },
    wait: 5200,
  }),
  // s20_11 Q17(a)
  ...asked({ id: "x2", say: TOGETHER, guide: true, card: "17 $f(x) = 5 - 4x$\n(a) Find $f(-3)$.", kind: at("f", "−3", "5−4x", ["5−4×(−3)", "5+12", "17"], [{ v: "−7", say: "$-4 \\times (-3)$ is $+12$." }, { v: "5−12", say: "$-4 \\times (-3)$ is $+12$." }, { v: "−3", say: "Multiply before you take away." }]) }),
  // s24_11 Q19(a)
  ...practise(
    { id: "x1", say: OWN, ask: LINES, card: "19 $f(x) = 2x - 5$\n(a) Find $f(11)$.", kind: at("f", "11", "2x−5", ["2×11−5", "17"], [{ v: "12", say: "Multiply first, then take away $5$." }]) },
    { id: "x1-like", say: LIKE, card: "$f(x) = 4x - 9$\nFind $f(-2)$.", kind: at("f", "−2", "4x−9", ["4×(−2)−9", "−8−9", "−17"]) },
  ),
  // s22_11 Q20(a), s25_22 Q17(a)
  ...practise(
    { id: "x3", say: "This one has a fraction.", ask: LINES, card: "20 $f(x) = \\dfrac{6x + 2}{5}$\n(a) Find $f(3)$.", kind: at("f", "3", "(6x+2)÷5", ["(6×3+2)÷5", "20÷5", "4"], [{ v: "20", say: "That's the top. Divide it by $5$." }]) },
    { id: "x3-like", say: REAL, card: "17 (a) $f(x) = \\dfrac{10 - x}{3}$\nFind $f(-8)$.", kind: at("f", "−8", "(10−x)÷3", ["(10−(−8))÷3", "18÷3", "6"], [{ v: "2÷3", say: "Taking away $-8$ is adding $8$." }]) },
  ),
  // w21_11 Q21(a), s18_12 Q11(a)
  ...practise(
    { id: "x11a", say: "Here $x$ is on the bottom.", ask: LINES, card: "21 $f(x) = \\dfrac{6}{2 - x}$\n(a) Find $f(-1)$.", kind: at("f", "−1", "6÷(2−x)", ["6÷(2−(−1))", "6÷3", "2"], [{ v: "6", say: "$2 - (-1)$ is $3$, not $1$." }, { v: "6÷1", say: "$2 - (-1)$ is $2 + 1$." }]) },
    { id: "x11a-like", say: REAL, card: "11 $f(x) = \\dfrac{1}{3x + 2}$\n(a) Find $f(-2)$.", kind: at("f", "−2", "1÷(3x+2)", ["1÷(3×(−2)+2)", "1÷(−4)"], [{ v: "1÷4", say: "$-6 + 2$ is $-4$, a negative." }, { v: "1÷8", say: "$3 \\times (-2)$ is $-6$." }]) },
  ),
]

// ── 2. Working backwards ─────────────────────────────────────────────────

const BACK: Beat[] = [
  machineOut("b-out", "This time $20$ came out. What went in?", M0, {
    out: 20, mids: [18], n: 6, end: "You undid the last step first, $-2$ and then $\\div 3$.",
    part: [{ v: 18, say: "That's what it was before the $+2$. Now undo the $\\times 3$." }],
    slips: [
      { v: "62", say: "That's what comes out if $20$ goes in. Go back from $20$." },
      { v: "22", say: "The machine added $2$, so take it away." },
      { v: "7.333333333333333", say: "The machine added $2$, so take it away first.", tol: 0.05 },
      { v: "4.666666666666667", say: "The $+2$ was done last, so undo it first.", tol: 0.05 },
      { v: "54", say: "The machine multiplied by $3$, so divide." },
    ],
    walk: [{ say: "The last step added $2$. Take it away.", lit: "p2" }, { say: "Before that it multiplied by $3$, so divide.", lit: "t3" }],
  }),
  pickBeat("b-eq", "$f(x) = 3x + 2$, and $20$ came out. What do we write on paper?", S => { keys(S); machA(null, "3x", "20")(S) }, {
    options: ["$3x + 2 = 20$", "$x = 3 \\times 20 + 2$"], answer: 0,
    notes: { 1: "That puts $20$ in. It came out." },
    rightNote: "Solving it runs the machine backwards.", after: 4200,
  }),
  // s25_23 Q10(b)
  ...asked({
    id: "x5", say: TOGETHER, guide: true, card: "10 $f(x) = 3x - 5 \\qquad g(x) = 2 - 6x$\n(b) Solve $g(x) = 18$.",
    kind: wordsKind({
      u: "x", model: ["2−6x=18", "−6x=[18−2]", "−6x=16", "x=−8÷3"],
      parts: [{ say: "Which function is it about?", right: "$g(x)$", wrong: [{ t: "$f(x)$", say: "Read part (b) again. It says $g(x)$." }], yes: "Yes, so $2 - 6x$ has to be $18$." }],
      wrong: [{ v: "3x−5=18", say: "That's $f(x)$. This part is about $g(x)$." }],
    }),
  }),
  // s21_21 Q6(b)
  ...practise(
    { id: "x5b", say: OWN, ask: LINES, card: "6 $f(x) = 2x + 3 \\qquad g(x) = \\dfrac{12 - 3x}{5}$\n(b) Solve $f(x) = 2$.", kind: wordsKind({
      u: "x", model: ["2x+3=2", "2x=2−3", "2x=−1", "x=−1÷2"],
      parts: [{ say: "What does $f(x) = 2$ tell you?", right: "$2$ comes out", wrong: [{ t: "$2$ goes in", say: "That would be $f(2)$. Here all of $f(x)$ is $2$." }], yes: "Yes, so $2x + 3$ is $2$." }],
      wrong: [{ v: "12−3x=10", say: "That's $g(x)$. This part is about $f(x)$." }],
    }) },
    { id: "x5b-like", say: LIKE, card: "$f(x) = 7 - 2x \\qquad g(x) = 5x + 1$\nSolve $f(x) = 10$.", kind: wordsKind({
      u: "x", model: ["7−2x=10", "−2x=3", "x=−3÷2"],
      parts: [{ say: "What does $f(x) = 10$ tell you?", right: "$10$ comes out", wrong: [{ t: "$10$ goes in", say: "That would be $f(10)$. Here all of $f(x)$ is $10$." }], yes: "Yes, so $7 - 2x$ is $10$." }],
      wrong: [{ v: "5x+1=10", say: "That's $g(x)$. This one is about $f(x)$." }],
    }) },
  ),
]

// ── 3. The inverse function ──────────────────────────────────────────────

const M1: Machine = { inn: "x", out: "y", steps: [{ id: "t2", tex: "\\times 2", undo: "\\div 2", up: "2x", back: "\\tfrac{y - 5}{2}" }, { id: "p5", tex: "+ 5", undo: "- 5", back: "y - 5" }] }
const INVERSE: Beat[] = [
  ask("i-four", "$f$ turns $4$ into $13$. What does $f^{-1}$ turn $13$ into?", S => {
    keys(S); fmach(S, [VAL("i4", "4", BLUE), OP("t2", "\\times 2"), VAL("i8", "8"), OP("p5", "+ 5"), VAL("i13", "13")], [VAL("j4", "?", PINK), OP("u-t2", "\\div 2", PINK), VAL("j8", "8"), OP("u-p5", "- 5", PINK), VAL("j13", "13")], {})
  }, {
    answer: 4,
    form: (_S, box) => row([A("ql", "f^{-1}(13)"), op("qe", "="), box]),
    slips: [{ v: "31", say: "That's $f(13)$. $f^{-1}$ goes back, along the bottom." }, { v: "8", say: "Go back one more step." }],
    walk: [{ say: "$f^{-1}$ goes back along the bottom row." }],
    then: S => { speak(S, "$f^{-1}$ is the *inverse* of $f$. It undoes it.") }, wait: 4600,
  }),
  undoBeat("i-undo", "Now with letters, for $f(x) = 2x + 5$. Tap the step you undo first.", M1, {
    lines: [["y", "2x + 5"], ["2x", "y - 5"], ["x", "\\dfrac{y - 5}{2}"]],
    end: "Now $x$ is on its own.",
  }),
  pickBeat("i-swap", "The inverse uses $x$ too. So what is $f^{-1}(x)$?", S => {
    keys(S); show(() => lines("w", row([A("a", "y"), op("e", "="), A("b", `2${X("x")} + 5`)]), row([A("c1", X("x")), op("ce", "="), A("c", "\\dfrac{y - 5}{2}")])))(S)
  }, {
    options: ["$\\dfrac{x - 5}{2}$", "$\\dfrac{y - 5}{2}$", "$2x + 5$"], answer: 0,
    notes: { 1: "It says $f^{-1}(x)$, so the letter in it is $x$.", 2: "That's $f(x)$ again. The inverse undoes it." },
    rightNote: "Only the letter changes, $x$ for $y$.", after: 4200,
  }),
  // s22_12 Q18
  ...asked({ id: "x6", say: TOGETHER, guide: true, card: "18 $f(x) = 3x - 7$\nFind $f^{-1}(x)$.", kind: inv("3x−7", ["y+7=3x", "x=(y+7)÷3"], "(x+7)÷3") }),
  // s23_11 Q20, s25_22 Q17(b)
  ...practise(
    { id: "x7", say: OWN, ask: LINES, card: "20 $f(x) = 10 + 7x$\nFind $f^{-1}(x)$.", kind: inv("10+7x", ["y−10=7x", "x=(y−10)÷7"], "(x−10)÷7") },
    { id: "x7-like", say: REAL, card: "(b) $g(x) = 4x + 3$\nFind $g^{-1}(x)$.", kind: inv("4x+3", ["y−3=4x", "x=(y−3)÷4"], "(x−3)÷4", { name: "g" }) },
  ),
  // s20_11 Q17(b), s23_12 Q17(a)
  ...practise(
    { id: "x8", say: "The $x$ part is taken away in this one.", ask: LINES, card: "17 $f(x) = 5 - 4x$\n(b) Find $f^{-1}(x)$.", kind: inv("5−4x", ["4x=5−y", "x=(5−y)÷4"], "(5−x)÷4") },
    { id: "x8-like", say: REAL, card: "17 $f(x) = 2 - 3x \\qquad g(x) = x - 4$\n(a) Find $f^{-1}(x)$.", kind: inv("2−3x", ["3x=2−y", "x=(2−y)÷3"], "(2−x)÷3") },
  ),
  // w23_11 Q22(b), w22_12 Q21(a)
  ...practise(
    { id: "x9", say: "In this one $x$ is divided first.", ask: LINES, card: "22 $f(x) = \\dfrac{x}{4} + 3 \\qquad g(x) = 2(x - 1)$\n(b) Find $f^{-1}(x)$.", kind: inv("x÷4+3", ["y−3=x÷4", "x=4(y−3)"], "4(x−3)") },
    { id: "x9-like", say: REAL, card: "21 $f(x) = 1 + \\dfrac{3x}{2} \\qquad g(x) = \\dfrac{2}{1 - x}$\n(a) Find $f^{-1}(x)$.", kind: inv("1+3x÷2", ["y−1=3x÷2", "2(y−1)=3x", "x=2(y−1)÷3"], "2(x−1)÷3") },
  ),
  // s22_11 Q20(b), s19_21 Q7(b)
  ...practise(
    { id: "x10", say: "Here the $5$ divides everything.", ask: LINES, card: "20 $f(x) = \\dfrac{6x + 2}{5}$\n(b) Find $f^{-1}(x)$.", kind: inv("(6x+2)÷5", ["5y=6x+2", "5y−2=6x", "x=(5y−2)÷6"], "(5x−2)÷6") },
    { id: "x10-like", say: REAL, card: "7 $f(x) = 5x - 7 \\qquad g(x) = \\dfrac{x + 4}{3}$\n(b) Find $g^{-1}(x)$.", kind: inv("(x+4)÷3", ["3y=x+4", "x=3y−4"], "3x−4", { name: "g" }) },
  ),
  // w21_11 Q21(b), s18_12 Q11(b)
  ...asked({ id: "x11", say: "You know this question. Let's do part (b) together.", guide: true, card: "21 $f(x) = \\dfrac{6}{2 - x}$\n(b) Find $f^{-1}(x)$.", kind: inv("6÷(2−x)", ["y(2−x)=6", "2−x=6÷y", "x=2−6÷y"], "2−6÷x") }),
  ...practise(
    { id: "x11b", say: OWN, ask: LINES, card: "11 $f(x) = \\dfrac{1}{3x + 2}$\n(b) Find $f^{-1}(x)$.", kind: inv("1÷(3x+2)", ["y(3x+2)=1", "3x+2=1÷y", "3x=1÷y−2", "x=(1÷y−2)÷3"], "(1÷x−2)÷3") },
    { id: "x11b-like", say: LIKE, card: "$f(x) = \\dfrac{4}{x - 5}$\nFind $f^{-1}(x)$.", kind: inv("4÷(x−5)", ["y(x−5)=4", "x−5=4÷y", "x=4÷y+5"], "4÷x+5") },
  ),
  // w25_12 Q20(a)
  ...practise(
    { id: "x14", say: "This one has a letter $a$ in it. Treat it like a number.", card: "20 $f(x) = ax + 3 \\qquad g(x) = (x + b)^2$\n(a) Find $f^{-1}(x)$.", kind: inv("ax+3", ["y−3=ax", "x=(y−3)÷a"], "(x−3)÷a", { vars: ["a"] }) },
    { id: "x14-like", say: LIKE, card: "$f(x) = 2x - b$\nFind $f^{-1}(x)$, in terms of $b$.", kind: inv("2x−b", ["y+b=2x", "x=(y+b)÷2"], "(x+b)÷2", { vars: ["b"] }) },
  ),
]

// ── 4. Two functions together ────────────────────────────────────────────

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

const M2: Machine = { inn: "\\text{in}", out: "\\text{out}", steps: [{ id: "g", tex: "2 - 6x", undo: "", back: "" }, { id: "f", tex: "3x - 5", undo: "", back: "" }] }
const COMPOSITE: Beat[] = [
  machineIn("c-in", "Two machines are joined. Put $1$ in. What comes out?", M2, {
    n: 1, mids: [-4], out: -17, end: "What came out of the first went into the second.",
    slips: [{ v: "−4", say: "That's after the first machine. Put it into the second." }, { v: "14", say: "The first machine is $2 - 6x$. Go from left to right." }, { v: "7", say: "$3 \\times (-4)$ is negative." }, { v: "−7", say: "It's $-12 - 5$. Taking away goes further down." }],
    walk: [{ say: "The first machine makes $2 - 6 \\times 1$.", lit: "g" }, { say: "That goes into $3x - 5$.", lit: "f" }],
  }),
  watch("c-order", "This is $fg(x)$. The function next to the $x$, here $g$, goes first.", S => { keys(S); machC("x", "g(x)", "fg(x)")(S); show(() => row([A("a", `f${c(PINK, "g")}(${X("x")})`), op("e", "="), A("b", `f(${c(PINK, "g")}(${X("x")}))`)]))(S) }, 6.4),
  pickBeat("c-first", "Which goes first in $gf(x)$?", S => { keys(S); show(() => row([A("a", `gf(${X("x")})`)]))(S) }, {
    options: ["$f$", "$g$"], answer: 0, notes: { 1: "$g$ is written first, but $f$ is next to the $x$." },
  }),
  // s25_23 Q10(c)
  ...asked({
    id: "x12", say: "You know this question. Let's do part (c) together.", guide: true, card: "10 $f(x) = 3x - 5 \\qquad g(x) = 2 - 6x$\n(c) Find $fg(4)$.",
    kind: valueKind([
      { tag: "g(4)", rule: "2−6x", at: { x: 4 }, model: ["2−6×4", "−22"], next: "Now put it into $f$.", slips: [{ v: "7", say: "That's $f(4)$. $g$ is next to the $4$, so it goes first." }, { v: "3×4−5", say: "That's $f(4)$. $g$ is next to the $4$, so it goes first." }, { v: "22", say: "$2 - 24$ is negative." }, { v: "−16", say: "Multiply before you take away." }], parts: [{ say: "Which function goes first in $fg(4)$?", right: "$g$", wrong: [{ t: "$f$", say: "$g$ is next to the $4$, so it goes first." }], yes: "Yes, so find $g(4)$." }] },
      { tag: "fg(4)", rule: "3x−5", at: { x: -22 }, model: ["3×(−22)−5", "−66−5", "−71"], slips: [{ v: "−61", say: "It's $-66 - 5$. Taking away goes further down." }, { v: "61", say: "$3 \\times (-22)$ is negative." }], parts: [{ say: "What goes into $f$?", right: "$-22$", wrong: [{ t: "$4$", say: "$4$ went into $g$. What came out of $g$ goes into $f$." }], yes: "Yes, what came out of $g$." }] },
    ]),
  }),
  ...practise({
    id: "x12b", say: OWN, ask: LINES, made: true, card: "$f(x) = 2x + 7 \\qquad g(x) = 4 - 3x$\nFind $gf(-5)$.",
    kind: valueKind([
      { tag: "f(-5)", rule: "2x+7", at: { x: -5 }, model: ["2×(−5)+7", "−3"], next: "Now put it into $g$.", slips: [{ v: "19", say: "That's $g(-5)$. $f$ is next to the $-5$, so it goes first." }, { v: "17", say: "$2 \\times (-5)$ is $-10$." }], parts: [{ say: "Which function goes first in $gf(-5)$?", right: "$f$", wrong: [{ t: "$g$", say: "$f$ is next to the $-5$, so it goes first." }], yes: "Yes, so find $f(-5)$." }] },
      { tag: "gf(-5)", rule: "4−3x", at: { x: -3 }, model: ["4−3×(−3)", "4+9", "13"], slips: [{ v: "−5", say: "$-3 \\times (-3)$ is $+9$." }], parts: [{ say: "What goes into $g$?", right: "$-3$", wrong: [{ t: "$-5$", say: "$-5$ went into $f$. What came out of $f$ goes into $g$." }], yes: "Yes, what came out of $f$." }] },
    ]),
  }, {
    id: "x12b-like", say: LIKE, card: "$f(x) = 5 - x \\qquad g(x) = 2x + 3$\nFind $fg(-4)$.",
    kind: valueKind([
      { tag: "g(-4)", rule: "2x+3", at: { x: -4 }, model: ["2×(−4)+3", "−5"], next: "Now put it into $f$.", slips: [{ v: "9", say: "That's $f(-4)$. $g$ is next to the $-4$, so it goes first." }] },
      { tag: "fg(-4)", rule: "5−x", at: { x: -5 }, model: ["5−(−5)", "10"], slips: [{ v: "0", say: "Taking away $-5$ is adding $5$." }] },
    ]),
  }),
  ...practise({
    id: "x12c", say: "Now with $x$ going in, not a number.", ask: "Write $f(x)$ in place of the $x$ in $g$.", made: true, card: "$f(x) = 2x + 3 \\qquad g(x) = 4x - 1$\nFind $gf(x)$. Give your answer in its simplest form.",
    kind: saysKind({
      left: "gf(x)", model: ["4(2x+3)−1", "8x+12−1", "8x+11"], form: "simplified", vars: ["x"], now: "Now write it into $g$.",
      parts: [{ say: "Which function goes first?", right: "$f$", wrong: [{ t: "$g$", say: "$f$ is next to the $x$, so it goes first." }], yes: "Yes, so $2x + 3$ goes into $g$." }],
      wrong: [{ v: "2(4x−1)+3", say: "That's $fg(x)$. Here $f$ goes first." }, { v: "(2x+3)(4x−1)", say: "They aren't multiplied. $2x + 3$ goes in place of $x$." }, { v: "8x+3−1", say: "The $4$ multiplies the $3$ too. Use a bracket." }],
      put: { at: { x: 2 }, say: (a, b) => `With $x = 2$, $gf(x)$ is $${b}$, but yours is $${a}$.` },
    }),
  }, {
    id: "x12c-like", say: LIKE, card: "$f(x) = 3x - 2 \\qquad g(x) = 5 - 2x$\nFind $fg(x)$. Give your answer in its simplest form.",
    kind: saysKind({
      left: "fg(x)", model: ["3(5−2x)−2", "15−6x−2", "13−6x"], form: "simplified", vars: ["x"], now: "Now write it into $f$.",
      parts: [{ say: "Which function goes first?", right: "$g$", wrong: [{ t: "$f$", say: "$g$ is next to the $x$, so it goes first." }], yes: "Yes, so $5 - 2x$ goes into $f$." }],
      wrong: [{ v: "5−2(3x−2)", say: "That's $gf(x)$. Here $g$ goes first." }],
      put: { at: { x: 2 }, say: (a, b) => `With $x = 2$, $fg(x)$ is $${b}$, but yours is $${a}$.` },
    }),
  }),
  // w25_11 Q19
  ...asked({
    id: "x13", say: TOGETHER, guide: true, card: "19 $g(x) = \\dfrac{x}{2} + 4 \\qquad h(x) = 3x - 1$\nSolve $hg(x) = 5$.",
    kind: wordsKind({
      u: "x", model: ["3(x÷2+4)−1=5", "3(x÷2+4)=6", "x÷2+4=2", "x÷2=−2", "x=−4"],
      parts: [
        { say: "Which goes first in $hg(x)$?", right: "$g$", wrong: [{ t: "$h$", say: "$g$ is next to the $x$, so it goes first." }], yes: "Yes, $g$ goes first." },
        { say: "So what goes in place of $x$ in $3x - 1$?", right: "$\\frac{x}{2} + 4$", wrong: [{ t: "$5$", say: "$5$ is what comes out at the end." }], yes: "Yes, all of it, in a bracket." },
      ],
      wrong: [{ v: "(3x−1)÷2+4=5", say: "That's $gh(x)$. Here $g$ goes first, into $h$." }, { v: "3x÷2+4−1=5", say: "The $3$ multiplies all of $\\frac{x}{2} + 4$. Use a bracket." }, { v: "x÷2+4=5", say: "That's only $g(x) = 5$. It goes into $h$ too." }],
      more: { hints: {
        "3(x÷2+4)−1=5": { k: "pick", say: "What can cross over first?", right: "$-1$", wrong: [{ t: "$+4$", say: "The $4$ is inside the bracket. Leave it for now." }], yes: "Yes, and it becomes $+1$.", end: "Now write your line." },
        "3(x÷2+4)=6": { k: "pick", say: "The $3$ multiplies the bracket. What undoes it?", right: "Divide by $3$", wrong: [{ t: "Take away $3$", say: "Taking away undoes adding. This $3$ multiplies." }], yes: "Yes, on both sides.", end: "Now write your line." },
      } },
    }),
  }),
  ...practise({
    id: "x13b", say: OWN, ask: LINES, made: true, card: "$f(x) = 2x + 1 \\qquad g(x) = 5x - 3$\nSolve $fg(x) = 15$.",
    kind: wordsKind({
      u: "x", model: ["2(5x−3)+1=15", "10x−6+1=15", "10x=20", "x=2"],
      parts: [{ say: "Which goes first in $fg(x)$?", right: "$g$", wrong: [{ t: "$f$", say: "$g$ is next to the $x$, so it goes first." }], yes: "Yes, so $5x - 3$ goes into $f$." }],
      wrong: [{ v: "5(2x+1)−3=15", say: "That's $gf(x)$. Here $g$ goes first, into $f$." }, { v: "10x−3+1=15", say: "The $2$ multiplies the $-3$ too. Use a bracket." }],
    }),
  }, {
    id: "x13b-like", say: LIKE, card: "$f(x) = 4x - 1 \\qquad g(x) = 3x + 2$\nSolve $gf(x) = 23$.",
    kind: wordsKind({
      u: "x", model: ["3(4x−1)+2=23", "12x−3+2=23", "12x=24", "x=2"],
      parts: [{ say: "Which goes first in $gf(x)$?", right: "$f$", wrong: [{ t: "$g$", say: "$f$ is next to the $x$, so it goes first." }], yes: "Yes, so $4x - 1$ goes into $g$." }],
      wrong: [{ v: "4(3x+2)−1=23", say: "That's $fg(x)$. Here $f$ goes first, into $g$." }],
    }),
  }),
  // w25_12 Q20(b)
  ...inQuestion("20 $f(x) = ax + 3 \\qquad g(x) = (x + b)^2$\n(b) $gf(x) = 9x^2 + 24x + 16$\n$a$ and $b$ are positive integers.\nFind the value of $a$ and the value of $b$.", [
    qIntro("x15-intro", S => { alone(S) }, { say: "Here's part (b) of a question you've seen. Let's do it together." }),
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
    ask("x15-b", "Now match the numbers. $3 + b = 4$. What is $b$?", S => { keys(S) }, {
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
    qIntro("x16-intro", S => { keys(S); DR({ dom: true })(S) }, { say: "Part (d) of a question you've seen, with $g(x) = 2 - 6x$." }),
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
  ...asked({
    id: "x17", say: "You know this question. Let's do part (c) together.", guide: true, card: "22 $f(x) = \\dfrac{x}{4} + 3 \\qquad g(x) = 2(x - 1)$\n(c) $f(p) = g(p + 5)$\nFind the value of $p$.",
    kind: wordsKind({
      u: "p", model: ["p÷4+3=2(p+5−1)", "p÷4+3=2p+8", "p+12=8p+32", "−20=7p", "p=−20÷7"],
      parts: [
        { say: "What is $f(p)$?", right: "$\\frac{p}{4} + 3$", wrong: [{ t: "$2(p - 1)$", say: "That's $g(p)$. Look at $f(x)$." }], yes: "Yes, $p$ goes in place of $x$." },
        { say: "What goes in place of $x$ in $g$?", right: "$p + 5$", wrong: [{ t: "$p$", say: "Look inside the brackets of $g(p + 5)$." }], yes: "Yes, all of $p + 5$." },
      ],
      wrong: [{ v: "p÷4+3=2(p−1)", say: "It's $g(p + 5)$, so all of $p + 5$ goes in." }, { v: "p÷4+3=2(p−1)+5", say: "The $5$ goes in with the $p$, inside the bracket." }, { v: "p÷4+3=2(p+5)", say: "Keep the $-1$. It's $2(p + 5 - 1)$." }, { v: "p÷4+3=2p+5−1", say: "The $2$ multiplies all of the bracket." }],
    }),
  }),
  // s19_21 Q7(c)
  ...practise({
    id: "x18", say: OWN, ask: LINES, card: "7 $f(x) = 5x - 7 \\qquad g(x) = \\dfrac{x + 4}{3}$\n(c) Given that $f(p) = g(p) - 2$, find $p$.",
    kind: wordsKind({
      u: "p", model: ["5p−7=(p+4)÷3−2", "15p−21=p+4−6", "14p=19", "p=19÷14"],
      parts: [{ say: "What is $g(p) - 2$?", right: "$\\frac{p + 4}{3} - 2$", wrong: [{ t: "$\\frac{p + 4 - 2}{3}$", say: "That takes $2$ from $p$ first. It's taken from all of $g(p)$." }], yes: "Yes, and $f(p)$ is $5p - 7$." }],
      wrong: [{ v: "5p−7=(p+4−2)÷3", say: "The $2$ is taken from all of $g(p)$, after the fraction." }, { v: "5p−7=(p+4)÷3", say: "It's $g(p) - 2$. Take the $2$ away too." }],
    }),
  }, {
    id: "x18-like", say: LIKE, card: "$f(x) = 3x + 1 \\qquad g(x) = \\dfrac{x - 2}{4}$\nGiven that $f(p) = g(p) + 5$, find $p$.",
    kind: wordsKind({
      u: "p", model: ["3p+1=(p−2)÷4+5", "12p+4=p−2+20", "11p=14", "p=14÷11"],
      parts: [{ say: "What is $g(p) + 5$?", right: "$\\frac{p - 2}{4} + 5$", wrong: [{ t: "$\\frac{p - 2 + 5}{4}$", say: "The $5$ is added to all of $g(p)$, after the fraction." }], yes: "Yes, and $f(p)$ is $3p + 1$." }],
      wrong: [{ v: "3p+1=(p−2+5)÷4", say: "The $5$ is added to all of $g(p)$, after the fraction." }],
    }),
  }),
]

// ── check yourself ───────────────────────────────────────────────────────

const CHECK: Beat[] = checkUp("c", [
  { id: "c1", what: "putting a number in", say: "", made: true, card: "$f(x) = 8 - 3x$\nFind $f(-4)$.", kind: at("f", "−4", "8−3x", ["8−3×(−4)", "8+12", "20"], [{ v: "−4", say: "$-3 \\times (-4)$ is $+12$." }]),
    like: { id: "c1-like", say: "One more with a negative number.", card: "$f(x) = 5 - 2x$\nFind $f(-6)$.", kind: at("f", "−6", "5−2x", ["5−2×(−6)", "5+12", "17"], [{ v: "−7", say: "$-2 \\times (-6)$ is $+12$." }]) } },
  { id: "c2", what: "solving with a function", say: "", made: true, card: "$g(x) = 4x - 3$\nSolve $g(x) = 7$.", kind: wordsKind({ u: "x", model: ["4x−3=7", "4x=10", "x=5÷2"], parts: [{ say: "Is $7$ what goes in, or what comes out?", right: "It comes out", wrong: [{ t: "It goes in", say: "That would be $g(7)$." }], yes: "Yes, so $4x - 3$ is $7$." }] }),
    like: { id: "c2-like", say: "One more to solve.", card: "$g(x) = 6 - 5x$\nSolve $g(x) = 9$.", kind: wordsKind({ u: "x", model: ["6−5x=9", "−5x=3", "x=−3÷5"], parts: [{ say: "Is $9$ what goes in, or what comes out?", right: "It comes out", wrong: [{ t: "It goes in", say: "That would be $g(9)$." }], yes: "Yes, so $6 - 5x$ is $9$." }] }) } },
  { id: "c3", what: "finding an inverse", say: "", made: true, card: "$f(x) = 6x + 11$\nFind $f^{-1}(x)$.", kind: inv("6x+11", ["y−11=6x", "x=(y−11)÷6"], "(x−11)÷6"),
    like: { id: "c3-like", say: "One more inverse.", card: "$f(x) = 9 - 2x$\nFind $f^{-1}(x)$.", kind: inv("9−2x", ["2x=9−y", "x=(9−y)÷2"], "(9−x)÷2") } },
  { id: "c4", what: "the inverse of a fraction", say: "", made: true, card: "$f(x) = \\dfrac{4x - 3}{7}$\nFind $f^{-1}(x)$.", kind: inv("(4x−3)÷7", ["7y=4x−3", "7y+3=4x", "x=(7y+3)÷4"], "(7x+3)÷4"),
    like: { id: "c4-like", say: "One more with a fraction.", card: "$f(x) = \\dfrac{2x + 9}{5}$\nFind $f^{-1}(x)$.", kind: inv("(2x+9)÷5", ["5y=2x+9", "5y−9=2x", "x=(5y−9)÷2"], "(5x−9)÷2") } },
  { id: "c5", what: "two functions together", say: "", made: true, card: "$f(x) = 3x + 4 \\qquad g(x) = 1 - 2x$\nFind $fg(3)$.",
    kind: valueKind([
      { tag: "g(3)", rule: "1−2x", at: { x: 3 }, model: ["1−2×3", "−5"], next: "Now put it into $f$.", slips: [{ v: "13", say: "That's $f(3)$. $g$ is next to the $3$, so it goes first." }] },
      { tag: "fg(3)", rule: "3x+4", at: { x: -5 }, model: ["3×(−5)+4", "−11"] },
    ]),
    like: { id: "c5-like", say: "One more with two functions.", card: "$f(x) = 6 - x \\qquad g(x) = 4x + 5$\nFind $gf(8)$.",
      kind: valueKind([
        { tag: "f(8)", rule: "6−x", at: { x: 8 }, model: ["6−8", "−2"], next: "Now put it into $g$.", slips: [{ v: "37", say: "That's $g(8)$. $f$ is next to the $8$, so it goes first." }] },
        { tag: "gf(8)", rule: "4x+5", at: { x: -2 }, model: ["4×(−2)+5", "−3"] },
      ]) } },
])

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
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MACHINE, ...BACK, ...INVERSE, ...COMPOSITE, ...DOMAIN, ...EQUATIONS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["m-in4", "A function is a machine"],
  ["b-out", "Working backwards"],
  ["i-four", "The inverse function"],
  ["c-in", "Two functions together"],
  ["d-dom", "Domain and range"],
  ["x17", "Equations with functions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
