/**
 * Changing the subject (2.5), on the number board.
 *
 * By hand first: a function machine for m = 4n − 3. A number goes in, then a
 * number comes out and the student works back to what went in, then the same
 * with letters, the last step undone first. The machine comes back for a
 * square and for a square root. When the subject is in two places it starts
 * from 7t − 2t = 5t, so that rt − 2t is t lots of (r − 2). After each of
 * these, exam questions on the open board in the student's own lines: the
 * first of a sort together, the rest alone, with one like it for a student who
 * slipped. Last, five questions to check themselves.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s20_21 Q3(a) m = 4n − 3; s24_12 Q12(b) c = 4d − 9; s25_12 Q17(a)
 * 5y + 3x = 10; s21_22 Q3(c) u = (t + 4)/3; s23_22 Q2(d) y = 3x²/5; s17_11
 * (b) A = 2r² + 5; w23_12 Q16(b) T = √(P − 4); s23_11 Q18 y = √((x + 2)/3);
 * w21_22 Q5(c) r = 2t/(t − 5); w25_21 Q21 w = (2a + 5)/(3a − 1); for one
 * more like it, s22_11 Q23 y = (3x + 2)/(2x − 1). The check: w24_21 Q5(b)(ii)
 * w = 5x − 6y; w19_22 Q6(a) v = 3/(p + 5); s19_11 Q16 c = (3b² − 2a)/5;
 * s18_11 Q22(b) s = ∛(t + 4); s19_12 Q18(b) r = (4p + 2)/(3 − p); one more
 * like that, s16_12 Q26(a) t = (p + 3)/(p − 4).
 *
 * Colours: the new subject blue, the machine's steps yellow, their undos pink,
 * green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, BLUE, CHALK, GREEN, resetBeat } from "./scene"
import { type Beat, look, room, ask, askAlg, withSay, tapAtoms, stack } from "./kit"
import { type Machine, machineIn, machineOut, undoBeat } from "./machine"
import { type Q, checkUp, lookBack, practise, solve } from "./open-kit"
import { type Solve, solveKind } from "./opensolve"
import { speak } from "./openboard"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const A = (id: string, tex: string, col?: string) => atom(id, tex, { col })
/** A piece touching the one before it. */
const G = (id: string, tex: string, col?: string) => atom(id, tex, { col, glue: true })
const LIKE = "Here's one like it, with new numbers."
const LINES = "Write each line, as you would on paper."
/** A formula to rearrange, on the open board. */
const make = (eq: string, u: string, model: string[], more: Partial<Solve> = {}) => solveKind({ eq, u, model, ...more })
const SQ = ["x²", "sqrt"], CUBE = ["xⁿ", "cbrt"]

// ── 1. Going back ────────────────────────────────────────────────────────

/** m = 4n − 3: n goes in, × 4, − 3, and m comes out. */
const M1: Machine = { inn: "n", out: "m", steps: [{ id: "t4", tex: "\\times 4", undo: "\\div 4", up: "4n", back: "\\tfrac{m + 3}{4}" }, { id: "m3", tex: "-3", undo: "+3", back: "m + 3" }] }

const BACK: Beat[] = [
  tapAtoms("su-tap", "The subject of a formula is the letter on its own. Tap it in $A = lw$.", S => { alone(S); S.eqFn = S2 => row([A("sa", "A", S2.got.has("tapped") ? GREEN : CHALK), op("eq", "="), A("sl", "l"), G("sw", "w")]) }, {
    taps: ["sa", "sl", "sw"], right: ["sa"], wrong: "The $l$ and the $w$ are together. The subject is on its own.",
    then: S => speak(S, "Yes, $A$ is the subject of this formula."),
  }),
  machineIn("fm-in", "This machine makes $m = 4n - 3$. Put $2$ in. What comes out?", M1, {
    n: 2, mids: [8], out: 5, end: "$2$ went in, and $5$ came out.",
    slips: [{ v: "8", say: "That's after $\\times 4$. There's one more step." }, { v: "−4", say: "The steps go from left to right, so $\\times 4$ comes first." }, { v: "11", say: "The last step is $-3$, so take $3$ away." }],
    walk: [{ say: "The first step is $\\times 4$.", lit: "t4" }, { say: "Then take away $3$.", lit: "m3" }],
  }),
  machineOut("fm-out", "This time $17$ came out. What went in?", M1, {
    out: 17, mids: [20], n: 5, end: "You undid the last step first, $+3$ and then $\\div 4$.",
    part: [{ v: 20, say: "That's what it was before the $-3$. Now undo the $\\times 4$." }],
    slips: [
      { v: "65", say: "That's what comes out if $17$ goes in. Go back from $17$." },
      { v: "14", say: "The machine took $3$ away, so put it back." },
      { v: "3.5", say: "The machine took $3$ away, so put it back first." },
      { v: "7.25", say: "The $-3$ was done last, so undo it first." },
      { v: "1.25", say: "The $-3$ was done last, so undo it first." },
      { v: "80", say: "The machine multiplied by $4$, so divide." },
    ],
    walk: [{ say: "The last step took $3$ away. Put it back.", lit: "m3" }, { say: "Before that it multiplied by $4$, so divide.", lit: "t4" }],
  }),
  undoBeat("fm-undo", "Now with letters. To get back to $n$, tap the step you undo first.", M1, {
    lines: [["m", "4n - 3"], ["4n", "m + 3"], ["n", "\\dfrac{m + 3}{4}"]],
    end: "Now $n$ is the subject.",
  }),
]

// ── 2. On paper ──────────────────────────────────────────────────────────

const PAPER: Beat[] = [
  solve({ id: "x1", say: "On paper, each step you undo crosses the $=$.", guide: true, card: "(a) Rearrange $m = 4n - 3$ to make $n$ the subject.", kind: make("m=4n−3", "n", ["m+3=4n", "n=[(m+3)÷4]"]) }),
  ...practise(
    { id: "x2", say: "Now one on your own.", ask: LINES, card: "(b) $c = 4d - 9$\nRearrange the formula to make $d$ the subject.", kind: make("c=4d−9", "d", ["c+9=4d", "d=[(c+9)÷4]"]) },
    { id: "x2-like", say: LIKE, card: "$k = 5h + 2$\nMake $h$ the subject.", kind: make("k=5h+2", "h", ["k−2=5h", "h=[(k−2)÷5]"]) },
  ),
  ...practise(
    { id: "x3", say: "This one has another letter on the same side.", ask: LINES, card: "(a) Rearrange $5y + 3x = 10$ to make $y$ the subject.", kind: make("5y+3x=10", "y", ["5y=10−3x", "y=[(10−3x)÷5]"]) },
    { id: "x3-like", say: LIKE, card: "$4y + 7x = 9$\nMake $y$ the subject.", kind: make("4y+7x=9", "y", ["4y=9−7x", "y=[(9−7x)÷4]"]) },
  ),
]

// ── 3. Fractions and squares ─────────────────────────────────────────────

/** y = 3x² + 2 */
const M2: Machine = {
  inn: "x", out: "y",
  steps: [
    { id: "sq", tex: "\\square^2", undo: "\\sqrt{\\square}", up: "x^2", back: "\\sqrt{\\tfrac{y - 2}{3}}" },
    { id: "t3", tex: "\\times 3", undo: "\\div 3", up: "3x^2", back: "\\tfrac{y - 2}{3}" },
    { id: "p2", tex: "+2", undo: "-2", back: "y - 2" },
  ],
}
const SQUARES: Beat[] = [
  solve({ id: "x4", say: "This one has a fraction. Let's do it together.", guide: true, card: "(c) Rearrange $u = \\dfrac{t + 4}{3}$ to make $t$ the subject.", kind: make("u=(t+4)÷3", "t", ["3u=t+4", "t=3u−4"]) }),
  undoBeat("sq-undo", "In $y = 3x^2 + 2$, the $x$ is squared first. Tap the step you undo first.", M2, {
    lines: [["y", "3x^2 + 2"], ["3x^2", "y - 2"], ["x^2", "\\dfrac{y - 2}{3}"], ["x", "\\sqrt{\\dfrac{y - 2}{3}}"]],
    end: "A square root undoes the square. It covers the whole fraction.",
  }),
  ...practise(
    { id: "x5", say: "Now one on your own.", ask: LINES, card: "(d) Rearrange the formula $y = \\dfrac{3x^2}{5}$ to make $x$ the subject.", kind: make("y=3x²÷5", "x", ["5y=3x²", "5y÷3=x²", "x=[√(5y÷3)]"], { ops: SQ }) },
    { id: "x5-like", say: LIKE, card: "$w = \\dfrac{2h^2}{7}$\nMake $h$ the subject.", kind: make("w=2h²÷7", "h", ["7w=2h²", "7w÷2=h²", "h=[√(7w÷2)]"], { ops: SQ }) },
  ),
  ...practise(
    { id: "x6", say: "This one has more to undo.", ask: LINES, card: "(b) $A = 2r^2 + 5$\nRearrange the formula to make $r$ the subject.", kind: make("A=2r²+5", "r", ["A−5=2r²", "(A−5)÷2=r²", "r=[√((A−5)÷2)]"], { ops: SQ }) },
    { id: "x6-like", say: LIKE, card: "$k = 4n^2 - 1$\nMake $n$ the subject.", kind: make("k=4n²−1", "n", ["k+1=4n²", "(k+1)÷4=n²", "n=[√((k+1)÷4)]"], { ops: SQ }) },
  ),
]

// ── 4. Square roots ──────────────────────────────────────────────────────

/** y = √(x + 5) */
const M3: Machine = { inn: "x", out: "y", steps: [{ id: "p5", tex: "+5", undo: "-5", up: "x + 5", back: "y^2 - 5" }, { id: "rt", tex: "\\sqrt{\\square}", undo: "\\square^2", back: "y^2" }] }
const ROOTS: Beat[] = [
  undoBeat("rt-undo", "In $y = \\sqrt{x + 5}$, the root is done last. Tap the step you undo first.", M3, {
    lines: [["y", "\\sqrt{x + 5}"], ["x + 5", "y^2"], ["x", "y^2 - 5"]],
    end: "Squaring undoes a square root.",
  }),
  solve({ id: "x7", say: "Now a past paper question. Let's do it together.", guide: true, card: "$T = \\sqrt{P - 4}$\n(b) Rearrange the formula to make $P$ the subject.", kind: make("T=√(P−4)", "P", ["T²=P−4", "P=T²+4"], { ops: SQ }) }),
  ...practise(
    { id: "x8", say: "Now one on your own.", ask: LINES, card: "$y = \\sqrt{\\dfrac{x + 2}{3}}$\nRearrange the formula to make $x$ the subject.", kind: make("y=√((x+2)÷3)", "x", ["y²=(x+2)÷3", "3y²=x+2", "x=3y²−2"], { ops: SQ }) },
    { id: "x8-like", say: LIKE, card: "$h = \\sqrt{\\dfrac{k - 1}{4}}$\nMake $k$ the subject.", kind: make("h=√((k−1)÷4)", "k", ["h²=(k−1)÷4", "4h²=k−1", "k=4h²+1"], { ops: SQ }) },
  ),
]

// ── 5. The subject in two places ─────────────────────────────────────────

const T = (id: string, glue = true) => atom(id, "t", { col: BLUE, glue })
const seven = () => row([A("s7", "7"), T("st1"), op("sm", "-"), A("s2", "2"), T("st2")])
const TWICE: Beat[] = [
  ask("tw-num", "$7$ lots of $t$, take away $2$ lots of $t$. How many are left?", S => { keys(S) }, {
    answer: 5, wait: 3200,
    form: (_S, box) => row([...(seven() as { items: ENode[] }).items, op("se", "="), box, T("st3")]),
    slips: [{ v: "9", say: "That's $7 + 2$. Here $2$ of them are taken away." }],
    walk: [{ say: "There are $7$ of them.", show: S => { S.eqLit = ["s7", "st1"] } }, { say: "Take $2$ of them away.", show: S => { S.eqLit = ["s2", "st2"] } }],
  }),
  askAlg("tw-let", "Now $r$ lots of $t$, take away $2$ lots. How many lots of $t$ are left?", S => { keys(S) }, {
    target: "r−2", vars: ["r"], form: "any", wait: 5600,
    slips: [{ v: "2−r", say: "Start with $r$ lots, then take $2$ away." }, { v: "−2r", say: "That multiplies them. Take $2$ away from $r$." }, { v: "2r", say: "That's $2$ times $r$. Take $2$ away from $r$." }, { v: "r", say: "$2$ of them were taken away." }, { v: "r+2", say: "$2$ of them are taken away." }],
    form2: (_S, box) => stack("w", row([...(seven() as { items: ENode[] }).items, op("se", "="), A("s5", "5"), T("st3")]), row([A("tr", "r"), T("tt1"), op("tm", "-"), A("t2", "2"), T("tt2"), op("te", "="), A("to", "("), box, G("tc", ")"), T("tt3")])),
    walk: [{ say: "There are $r$ of them.", show: S => { S.eqLit = ["tr", "tt1"] } }, { say: "Take $2$ of them away.", show: S => { S.eqLit = ["t2", "tt2"] } }],
    then: S => { S.eqLit = ["tt3"]; speak(S, "Now $t$ is written once, so you can get it on its own.") },
  }),
  solve({ id: "x9", say: "In this one, $t$ is in two places. Let's do it together.", guide: true, card: "(c) Rearrange the formula $r = \\dfrac{2t}{t - 5}$ to make $t$ the subject.", kind: make("r=2t÷(t−5)", "t", ["r(t−5)=2t", "rt−5r=2t", "rt−2t=5r", "t(r−2)=5r", "t=[5r÷(r−2)]"]) }),
  ...practise(
    { id: "x10", say: "Now one on your own.", ask: LINES, card: "Rearrange the formula to make $a$ the subject.\n$w = \\dfrac{2a + 5}{3a - 1}$", kind: make("w=(2a+5)÷(3a−1)", "a", ["w(3a−1)=2a+5", "3aw−w=2a+5", "3aw−2a=5+w", "a(3w−2)=5+w", "a=[(5+w)÷(3w−2)]"]) },
    { id: "x10-like", say: "Here's another past paper question like it.", card: "$y = \\dfrac{3x + 2}{2x - 1}$\nRearrange the formula to make $x$ the subject.", kind: make("y=(3x+2)÷(2x−1)", "x", ["y(2x−1)=3x+2", "2xy−y=3x+2", "2xy−3x=2+y", "x(2y−3)=2+y", "x=[(2+y)÷(2y−3)]"]) },
  ),
]

// ── the check ────────────────────────────────────────────────────────────

const like = (id: string, say: string, card: string, kind: Q["kind"]): Q => ({ id, say, card, kind })
const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "Two letters on one side", say: "", card: "(b) $w = 5x - 6y$\n(ii) Rearrange the formula to make $x$ the subject.",
    kind: make("w=5x−6y", "x", ["w+6y=5x", "x=[(w+6y)÷5]"]),
    like: like("c1-like", "One more with two letters on one side.", "$p = 3q + 2r$\nMake $q$ the subject.", make("p=3q+2r", "q", ["p−2r=3q", "q=[(p−2r)÷3]"])),
  },
  {
    id: "c2", what: "The letter on the bottom", say: "", card: "(a) Rearrange the formula $v = \\dfrac{3}{p + 5}$ to make $p$ the subject.",
    kind: make("v=3÷(p+5)", "p", ["v(p+5)=3", "p+5=3÷v", "p=3÷v−5"]),
    like: like("c2-like", "One more with the letter on the bottom.", "$y = \\dfrac{4}{x - 2}$\nMake $x$ the subject.", make("y=4÷(x−2)", "x", ["y(x−2)=4", "x−2=4÷y", "x=4÷y+2"])),
  },
  {
    id: "c3", what: "A letter that is squared", say: "", card: "$c = \\dfrac{3b^2 - 2a}{5}$\nRearrange the formula to make $b$ the subject.",
    kind: make("c=(3b²−2a)÷5", "b", ["5c=3b²−2a", "5c+2a=3b²", "(5c+2a)÷3=b²", "b=[√((5c+2a)÷3)]"], { ops: SQ }),
    like: like("c3-like", "One more with a square.", "$h = \\dfrac{2k^2 + g}{3}$\nMake $k$ the subject.", make("h=(2k²+g)÷3", "k", ["3h=2k²+g", "3h−g=2k²", "(3h−g)÷2=k²", "k=[√((3h−g)÷2)]"], { ops: SQ })),
  },
  {
    id: "c4", what: "A letter under a cube root", say: "", card: "$s = \\sqrt[3]{t + 4}$\n(b) Rearrange the formula to make $t$ the subject.",
    kind: make("s=∛(t+4)", "t", ["s³=t+4", "t=s³−4"], { ops: CUBE }),
    like: like("c4-like", "One more with a cube root.", "$y = \\sqrt[3]{x - 7}$\nMake $x$ the subject.", make("y=∛(x−7)", "x", ["y³=x−7", "x=y³+7"], { ops: CUBE })),
  },
  {
    id: "c5", what: "The letter in two places", say: "", card: "$r = \\dfrac{4p + 2}{3 - p}$\n(b) Rearrange the formula to make $p$ the subject.",
    kind: make("r=(4p+2)÷(3−p)", "p", ["r(3−p)=4p+2", "3r−pr=4p+2", "3r−2=4p+pr", "3r−2=p(4+r)", "p=[(3r−2)÷(4+r)]"]),
    like: like("c5-like", "One more past paper question with the letter in two places.", "(a) Make $p$ the subject of the formula $t = \\dfrac{p + 3}{p - 4}$.", make("t=(p+3)÷(p−4)", "p", ["t(p−4)=p+3", "pt−4t=p+3", "pt−p=3+4t", "p(t−1)=3+4t", "p=[(3+4t)÷(t−1)]"])),
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to change the subject.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The subject is the letter on its own.",
          "The last thing done to it is undone first, and each step does the opposite as it crosses the $=$.",
          "A square is undone by a square root, and a square root by squaring.",
          "With the letter in two places, its terms go on one side and it comes out as a factor.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BACK, ...PAPER, ...SQUARES, ...ROOTS, ...TWICE, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["su-tap", "Going back"],
  ["x1", "On paper"],
  ["x4", "Fractions and squares"],
  ["rt-undo", "Square roots"],
  ["tw-num", "The letter in two places"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
