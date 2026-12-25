/**
 * Inequalities (2.6), on the number board.
 *
 * By hand first: the student taps numbers that fit until the line draws
 * itself through them, says whether the end is in (an open circle, then a
 * filled one), and then draws inequalities of their own as on paper. A tipped
 * balance stays tipped when the same comes off both sides, so solving goes as
 * for an equation; two points multiplied by −1 change places, so the sign
 * turns round.
 *
 * Then solving: the first of each sort a step at a time (drag a term across,
 * work out a side), the rest on the open board in the student's own lines.
 * Last, five questions to check themselves.
 *
 * Exam questions (read from the printed papers): s19_22 Q3(a) −3 < x ≤ 2;
 * w22_12 Q12 (a) −4 ≤ x < 2 (b) 10 − n < 2n − 5; w20_21 Q6(a) 6x − 7 > 5 − 2x;
 * s23_11 Q11 x − 5 > 3x + 7; w21_12 Q16 23 + 2n > 5 − 6n; w24_22 Q7(c)
 * integers with −3/2 ≤ x < 3; s20_11 Q16(b) integers with −5 ≤ 3x ≤ 6;
 * s19_21 Q6(a) 10 < 3(x + 1) ≤ 24, and how many integers. The check: w25_12
 * Q7(a) x > 3 read from its line; w17_11 Q9(a) 12 − 2x < x; w21_21 (b)
 * 7x < 3(2 − x); w16_21 Q1(e) integers with 4(2 − n) > 17 and n > −6;
 * s18_11 Q9 integers with 1 < 3x + 5 ≤ 11.
 *
 * Colours: x and the student's line blue, numbers yellow, a second point
 * pink, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op } from "../equation"
import { type Scene, YELLOW, PINK, iline, resetBeat } from "./scene"
import { type Beat, look, watch, room, roomCol, ask, askBoxes, multiBox, setQuestion, stack, inQuestion, qIntro, withSay, pickBeat } from "./kit"
import { parseEq, solve as steps } from "./linear"
import { type Stretch, NL, drawBeat, flipBeat, rayOf, tapEnds, tapFill, tapInts, tapSide, tint, tryBeat } from "./numline"
import { tipBeat } from "./byhand"
import { type Q, checkUp, lookBack, practise, solve } from "./open-kit"
import { ineqKind, readKind } from "./openineq"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const keys = (S: Scene) => { resetBeat(S); room(S, true, 3, 3, true) }
const line = (tex: string, u = "x") => (S: Scene) => { S.eqFn = () => row([atom("l0", tint(tex, u))]); look(S, ["eq"]) }
const LIKE = "Here's one like it, with new numbers."

// ── 1. The signs ─────────────────────────────────────────────────────────

const over2: Stretch = { lo: 2, hi: null }
const SIGNS: Beat[] = [
  tryBeat("is-try", "$x > 2$ means $x$ is more than $2$. Tap a number that $x$ can be.", { tex: "x > 2", R: over2, end: "Numbers in between fit too, like $3.5$. So we draw a line." }),
  pickBeat("is-two", "Can $x$ be $2$ itself?", S => { alone(S); NL({ rays: [rayOf(over2, { ends: false })] })(S); line("x > 2")(S) }, {
    options: ["Yes", "No"], answer: 1,
    notes: { 0: "$x$ has to be more than $2$, and $2$ isn't more than $2$." },
    then: S => { NL({ rays: [rayOf(over2)] })(S) }, rightNote: "So $2$ gets an open circle. It's left out.", after: 4200,
  }),
  pickBeat("is-ge", "Now the sign has a line under it. Can $x$ be $2$ now?", S => { alone(S); NL({ rays: [rayOf(over2, { ends: false })] })(S); line("x \\ge 2")(S) }, {
    options: ["Yes", "No"], answer: 0,
    notes: { 1: "The line under the sign means it can be equal to $2$ as well." },
    then: S => { NL({ rays: [rayOf({ ...over2, loIn: true })] })(S) }, rightNote: "So $2$ gets a filled circle. It's included.", after: 4200,
  }),
  tapSide("is-less", "$x < -1$ points the other way. Tap the side where $x$ can be.", S => { alone(S); NL({ ends: [{ v: -1, filled: false }] })(S); line("x < -1")(S) }, { dir: -1, wrong: "Those numbers are more than $-1$.", end: "Yes, the numbers less than $-1$ are on the left.", wait: 4200 }),
  pickBeat("is-pick", "Which inequality is this?", S => { alone(S); NL({ rays: [rayOf({ lo: null, hi: 0, hiIn: true })] })(S) }, {
    options: ["$x \\le 0$", "$x < 0$", "$x \\ge 0$"], answer: 0,
    notes: { 1: "The circle is filled in, so $0$ is included.", 2: "The line runs left, to the smaller numbers." },
  }),
]

// ── 2. Drawing one ───────────────────────────────────────────────────────

const DRAW: Beat[] = [
  tapEnds("dr-tap", "Let's draw $x \\ge -2$. First tap $-2$ on the line.", S => { alone(S); NL()(S); line("x \\ge -2")(S) }, { vals: [-2] }),
  tapFill("dr-fill", "$x$ can be $-2$ itself, so fill its circle in. Tap it.", S => { alone(S); NL({ ends: [{ v: -2, filled: false }] })(S); line("x \\ge -2")(S) }, { fill: [-2] }),
  tapSide("dr-side", "Which side can $x$ be on? Tap it.", S => { alone(S); NL({ ends: [{ v: -2, filled: true }] })(S); line("x \\ge -2")(S) }, { dir: 1, wrong: "$x$ is more than $-2$. The bigger numbers are to the right." }),
  drawBeat("d2", "Now draw $x < 3$ on your own. Tap the line to start.", { R: { lo: null, hi: 3 }, tex: "x < 3" }),
]

// ── 3. Between two numbers ───────────────────────────────────────────────

const mid: Stretch = { lo: -1, hi: 3, hiIn: true }
const BETWEEN: Beat[] = [
  tryBeat("db-try", "Here $x$ is between two numbers. Tap a number that $x$ can be.", { tex: "-1 < x \\le 3", R: mid, end: "The line runs from one end to the other." }),
  tapFill("db-ends", "Can $x$ be $-1$? Can $x$ be $3$? Tap the end that is included.", S => { alone(S); NL({ ends: [{ v: -1, filled: false }, { v: 3, filled: false }] })(S); line("-1 < x \\le 3")(S) }, {
    fill: [3], open: { [-1]: "$x$ has to be more than $-1$, so $-1$ is left out." }, wait: 3400,
  }),
  ...inQuestion("(a) Represent the inequality $-3 < x \\le 2$ on the number line below.", [
    tapEnds("x1-ends", "A past paper question. Tap the two ends on the line.", S => { alone(S); NL()(S) }, { vals: [-3, 2] }),
    tapFill("x1-fill", "Now fill in the circle of the end that is included.", S => { alone(S); NL({ ends: [{ v: -3, filled: false }, { v: 2, filled: false }] })(S) }, {
      fill: [2], open: { [-3]: "$x$ is more than $-3$, so $-3$ is not included. It stays open." },
    }),
  ]),
  ...inQuestion("(a) Represent the inequality $-4 \\le x < 2$ on the number line below.", [
    drawBeat("x2", "Now this one on your own. Tap the line to start.", { R: { lo: -4, hi: 2, loIn: true }, b: 6 }),
  ]),
]

// ── 4. Integers ──────────────────────────────────────────────────────────

const half = { id: "h", v: -1.5, tex: "-\\tfrac{3}{2}", col: YELLOW, dot: false }
const INTS: Beat[] = [
  tapInts("in-tap", "Integers are whole numbers. Tap every integer that $x$ can be.", S => { alone(S); NL({ rays: [rayOf({ lo: -2, hi: 3, hiIn: true })] })(S); line("-2 < x \\le 3")(S) }, {
    R: { lo: -2, hi: 3, hiIn: true }, notes: v => (v === -2 ? "$-2$ has an open circle, so it is not included." : "That one is outside the line."),
  }),
  ...inQuestion("(c) Write down all the integers that satisfy this inequality.\n$-\\frac{3}{2} \\le x < 3$", [
    tapInts("x3", "$-\\frac{3}{2}$ is $-1.5$. Tap every integer that fits.", S => { alone(S); NL({ rays: [rayOf({ lo: -1.5, hi: 3, loIn: true })], pts: [half] })(S) }, {
      R: { lo: -1.5, hi: 3, loIn: true }, notes: v => (v === 3 ? "$3$ has an open circle. $x$ is less than $3$." : v === -2 ? "$-2$ is less than $-1.5$, so it is outside." : "That one is outside the line."),
      end: "So the integers are $-1$, $0$, $1$ and $2$.",
    }),
  ]),
]

// ── 5. Solving ───────────────────────────────────────────────────────────

const SOLVE: Beat[] = [
  tipBeat("so-tip", "$x + 3$ is heavier than $7$. Get $x$ alone. Tap a block to take it off.", { l: 3, r: 7, val: 4.5, end: "$x$ is heavier than $4$ blocks, so $x > 4$." }),
  ...steps("i1", parseEq("2x+1<9"), [
    { k: "cross", id: "b", text: "Solve $2x + 1 < 9$ like an equation. Drag the $+1$ across.", options: ["$-1$", "$+1$", "$\\div 1$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $1$ is added, so it is taken away." } },
    { k: "sum", side: "R", text: "The sign stays as it is. Work out the right side." },
    { k: "div", text: "The $2$ multiplies $x$. Drag it across.", options: ["$\\div 2$", "$-2$", "$\\times 2$"], answer: 0, notes: { 1: "The $2$ multiplies $x$. Multiplying becomes dividing.", 2: "Moving across does the opposite of multiplying." } },
    { k: "final", text: "So $x$ is less than what?" },
  ]),
  drawBeat("i1-line", "Now draw your answer, $x < 4$, on the line.", { R: { lo: null, hi: 4 }, tex: "x < 4" }),
  ...practise(
    { id: "x4", say: "Now a past paper question on your own.", ask: "Solve it line by line, as you would on paper.", card: "(a) Solve the inequality $6x - 7 > 5 - 2x$.", kind: ineqKind({ q: "6x−7>5−2x", model: ["6x+2x>5+7", "8x>12", "x>1.5"] }) },
    { id: "x4-like", say: LIKE, kind: ineqKind({ q: "5x−4>8−x", model: ["5x+x>8+4", "6x>12", "x>2"] }) },
  ),
]

// ── 6. Dividing by a negative ────────────────────────────────────────────

const NEGS: Beat[] = [
  flipBeat("ng-flip", 2, 5),
  watch("ng-rule", "When you multiply or divide both sides by a negative number, turn the sign round.", S => {
    alone(S)
    iline(S, { a: -6, b: 6, v: "", pts: [{ id: "p", v: -2, tex: "-2", col: YELLOW }, { id: "q", v: -5, tex: "-5", col: PINK }] })
    S.eqFn = () => stack("w", row([atom("u1", "2", { col: YELLOW }), op("u=", "<"), atom("u2", "5", { col: PINK })]), row([atom("m1", "-2", { col: YELLOW }), op("m=", ">", { pulse: true }), atom("m2", "-5", { col: PINK })]))
    look(S, ["eq"])
  }, 5.6),
  ...steps("i2", parseEq("−3x≥12"), [
    { k: "div", text: "In $-3x \\ge 12$, the $-3$ multiplies $x$. Drag it across.", options: ["$\\div (-3)$, and turn the sign round", "$\\div (-3)$", "$\\div 3$"], answer: 0, notes: { 1: "You're dividing by a negative number, so the sign turns round.", 2: "The minus goes with the $3$." } },
    { k: "final", text: "So $x$ is less than or equal to what?", slips: [{ v: "4", say: "$12 \\div (-3)$ is negative." }] },
  ]),
  ...practise(
    { id: "x5", say: "Now a past paper question.", ask: "Solve it line by line.", card: "Solve the inequality $x - 5 > 3x + 7$.", kind: ineqKind({ q: "x−5>3x+7", model: ["x−3x>7+5", "−2x>12", "x<−6"] }) },
    { id: "x5-like", say: LIKE, kind: ineqKind({ q: "x−4>5x+8", model: ["x−5x>8+4", "−4x>12", "x<−3"] }) },
  ),
  solve({ id: "x6", say: "Here the letter is $n$.", card: "(b) Solve the inequality.\n$10 - n < 2n - 5$", kind: ineqKind({ q: "10−n<2n−5", u: "n", model: ["−n−2n<−5−10", "−3n<−15", "n>5"] }) }),
  ...practise(
    { id: "x7", say: "Think about the sign before your last line.", card: "Solve the inequality.\n$23 + 2n > 5 - 6n$", kind: ineqKind({ q: "23+2n>5−6n", u: "n", model: ["2n+6n>5−23", "8n>−18", "n>−2.25"] }) },
    { id: "x7-like", say: LIKE, kind: ineqKind({ q: "17+3n>5−3n", u: "n", model: ["3n+3n>5−17", "6n>−12", "n>−2"] }) },
  ),
]

// ── 7. Three parts ───────────────────────────────────────────────────────

const wide: Stretch = { lo: 7 / 3, hi: 7, hiIn: true }
const third = { id: "h", v: 7 / 3, tex: "\\tfrac{7}{3}", col: YELLOW, dot: false }
const X8 = () => row([atom("qa", "-5"), op("q1", "\\le"), atom("qb", "3x"), op("q2", "\\le"), atom("qc", "6")])
const THREE: Beat[] = [
  ...inQuestion("(b) Find the integers that satisfy $-5 \\le 3x \\le 6$.", [
    qIntro("x8-intro", S => { keys(S); S.eqFn = () => X8(); look(S, ["eq"]) }, { say: "This one has three parts. Let's do it together." }),
    askBoxes("x8-div", "Divide all three parts by $3$. Two decimal places is fine.", S => { keys(S) }, {
      n: 2, shape: "split", typed: "−1.67\n2", answer: 2, boxNeg: [true, false], boxDec: [true, false],
      check: (_S, v) => (Math.abs(v[0] + 5 / 3) < 0.011 && v[1] === 2 ? { v: "right" } : v[1] !== 2 ? { v: "wrong", say: "The right side is $6 \\div 3$." } : v[0] > 0 ? { v: "wrong", say: "$-5 \\div 3$ is negative." } : { v: "wrong", say: "The left side is $-5 \\div 3$, a bit less than $-1.5$." }),
      form: S => stack("w", X8(), row([multiBox(S, 0), op("r1", "\\le"), atom("x", "x"), op("r2", "\\le"), multiBox(S, 1)])),
      walk: [
        { say: "On the left, $-5 \\div 3$.", tex: "-5 \\div 3", show: S => { S.eqLit = ["qa"] } },
        { say: "On the right, $6 \\div 3$.", tex: "6 \\div 3", show: S => { S.eqLit = ["qc"] } },
      ],
    }),
    tapInts("x8-ints", "$-\\frac{5}{3}$ is about $-1.67$. Tap the integers that fit.", S => { alone(S); NL({ rays: [rayOf({ lo: -5 / 3, hi: 2, loIn: true, hiIn: true })], pts: [{ id: "h", v: -5 / 3, tex: "-\\tfrac{5}{3}", col: YELLOW, dot: false }] })(S) }, {
      R: { lo: -5 / 3, hi: 2, loIn: true, hiIn: true }, notes: v => (v === -2 ? "$-2$ is less than $-1.67$, so it is outside." : "That one is outside the line."),
      end: "So the integers are $-1$, $0$, $1$ and $2$.",
    }),
  ]),
  // a number added in the middle, before a question needs it
  askBoxes("n1", "Here $3$ is added in the middle. Take $3$ off all three parts.", S => { keys(S) }, {
    n: 2, shape: "split", typed: "−2\n8", answer: 8, boxNeg: [true, false],
    check: (_S, v) => (v[0] === -2 && v[1] === 8 ? { v: "right" } : v[0] === -2 && v[1] === 11 ? { v: "wrong", say: "Take $3$ off the right side too." } : v[0] === 1 && v[1] === 8 ? { v: "wrong", say: "Take $3$ off the left side too." } : v[0] === 4 || v[1] === 14 ? { v: "wrong", say: "The $3$ is added, so take it away." } : { v: "wrong", say: "It's $1 - 3$ on the left, and $11 - 3$ on the right." }),
    form: S => stack("w", row([atom("ta", "1"), op("t1", "<"), atom("tb", "2x + 3"), op("t2", "\\le"), atom("tc", "11")]), row([multiBox(S, 0), op("r1", "<"), atom("x", "2x"), op("r2", "\\le"), multiBox(S, 1)])),
    walk: [{ say: "On the left, $1 - 3$.", show: S => { S.eqLit = ["ta"] } }, { say: "On the right, $11 - 3$.", show: S => { S.eqLit = ["tc"] } }],
  }),
  ...practise(
    { id: "x9", say: "Now one on your own.", ask: "Solve it line by line.", card: "(a) (i) Solve the inequality $10 < 3(x + 1) \\le 24$.", kind: ineqKind({ q: "10<3(x+1)≤24", model: ["10<[3x+3]≤24", "7<3x≤[21]", "7÷3<x≤[7]"] }) },
    { id: "x9-like", say: LIKE, kind: ineqKind({ q: "5<2(x+3)≤16", model: ["5<[2x+6]≤16", "−1<2x≤[10]", "−0.5<x≤[5]"] }) },
  ),
  ...inQuestion("(ii) State the number of integers, $x$, satisfying $10 < 3(x + 1) \\le 24$.", [
    tapInts("x9-ints", "The answer was $\\frac{7}{3} < x \\le 7$. Tap the integers in it.", S => { alone(S); NL({ a: -1, b: 9, rays: [rayOf(wide)], pts: [third] })(S) }, {
      R: wide, notes: v => (v === 2 ? "$\\frac{7}{3}$ is about $2.33$, and $2$ is less than that." : v === 8 ? "$x$ is at most $7$." : "That one is outside the line."),
    }),
    ask("x9-count", "So how many integers are there?", S => { resetBeat(S); room(S, true, 3, 3, true); NL({ a: -1, b: 9, rays: [rayOf(wide)], pts: [third], picks: [3, 4, 5, 6, 7] })(S) }, {
      answer: 5, form: (_S, box) => row([atom("ql", "\\text{integers}"), op("qe", "="), box]),
      slips: [{ v: "7", say: "Count the lit integers, from $3$ to $7$." }, { v: "4", say: "Count $7$ as well. It is included." }],
      walk: [{ say: "They are $3$, $4$, $5$, $6$ and $7$.", show: S => { if (S.iline) S.iline.rings = [3, 4, 5, 6, 7] } }, { say: "Count them.", show: S => { S.eqLit = ["ql"] } }],
    }),
  ]),
]

// ── 8. The check ─────────────────────────────────────────────────────────

/** A number line beside the page, for a question that shows one. */
const shows = (R: Stretch, a: number, b: number) => (S: Scene) => { roomCol(S); NL({ a, b, rays: [rayOf(R)] })(S) }
/** The second part of a question: its integers, tapped on a line with nothing drawn on it. */
const pickInts = (id: string, card: string | null, tex: string, R: Stretch, o: { u?: string; notes?: (v: number) => string | undefined; a?: number; b?: number }): Beat => {
  const text = "Now tap every integer that fits."
  return tapInts(id, text, S => {
    alone(S)
    NL({ a: o.a ?? -7, b: o.b ?? 3, v: o.u ?? "x" })(S)
    line(tex, o.u)(S)
    if (card) setQuestion(S, card, text, undefined, true)
  }, { R, u: o.u, notes: o.notes })
}
const E1 = "(e) Find the integer values of $n$ such that $4(2 - n) > 17$ and $n > -6$."
const E2 = "Find the integers that satisfy $1 < 3x + 5 \\le 11$."
const third2 = (v: number) => (v === -2 ? "$-\\frac{4}{3}$ is about $-1.33$, and $-2$ is less than that." : undefined)

const read: Q & { what: string; like: Q } = {
  id: "c1", what: "reading a number line", say: "", card: "(a) Write down the inequality represented on the number line.", scene: shows({ lo: 3, hi: null }, -2, 8), kind: readKind({ lo: 3, hi: null }),
  like: { id: "c1-like", say: "Write down the inequality on this line.", scene: shows({ lo: null, hi: -2, hiIn: true }, -7, 3), kind: readKind({ lo: null, hi: -2, hiIn: true }) },
}
const CHECK: Beat[] = checkUp("c", [
  read,
  { id: "c2", what: "$x$ on both sides", say: "", card: "(a) Solve the inequality $12 - 2x < x$.", kind: ineqKind({ q: "12−2x<x", model: ["12<x+2x", "12<3x", "x>4"] }), like: { id: "c2-like", say: "One more with $x$ on both sides.", kind: ineqKind({ q: "10−3x<2x", model: ["10<2x+3x", "10<5x", "x>2"] }) } },
  { id: "c3", what: "a bracket", say: "", card: "(b) Solve the inequality $7x < 3(2 - x)$.", kind: ineqKind({ q: "7x<3(2−x)", model: ["7x<6−3x", "10x<6", "x<0.6"] }), like: { id: "c3-like", say: "One more with a bracket.", kind: ineqKind({ q: "4x<3(7−x)", model: ["4x<21−3x", "7x<21", "x<3"] }) } },
  {
    id: "c4", what: "dividing by a negative", say: "", card: E1, kind: ineqKind({ q: "4(2−n)>17", u: "n", model: ["8−4n>17", "−4n>9", "n<−2.25"] }),
    then: pickInts("c4-ints", E1, "n < -2.25", { lo: -6, hi: -2.25 }, { u: "n", notes: v => (v === -6 ? "The question says $n > -6$, so $-6$ itself is left out." : v < -6 ? "The question also says $n > -6$." : undefined) }),
    like: [
      { id: "c4-like", say: "One more where the sign turns round.", card: "Find the integer values of $n$ such that $3(1 - n) > 10$ and $n > -5$.", kind: ineqKind({ q: "3(1−n)>10", u: "n", model: ["3−3n>10", "−3n>7", "n<−7÷3"] }) },
      pickInts("c4-like-ints", null, "n < -\\tfrac{7}{3} \\text{ and } n > -5", { lo: -5, hi: -7 / 3 }, { u: "n", notes: v => (v === -5 ? "$n > -5$, so $-5$ itself is left out." : v === -2 ? "$-\\frac{7}{3}$ is about $-2.33$, and $-2$ is more than that." : undefined) }),
    ],
  },
  {
    id: "c5", what: "three parts", say: "", card: E2, kind: ineqKind({ q: "1<3x+5≤11", model: ["−4<3x≤[6]", "−4÷3<x≤[2]"] }),
    then: pickInts("c5-ints", E2, "-\\tfrac{4}{3} < x \\le 2", { lo: -4 / 3, hi: 2, hiIn: true }, { a: -5, b: 5, notes: third2 }),
    like: [
      { id: "c5-like", say: "One more with three parts.", card: "Find the integers that satisfy $-3 \\le 2x + 1 < 6$.", kind: ineqKind({ q: "−3≤2x+1<6", model: ["−4≤2x<[5]", "−2≤x<[2.5]"] }) },
      pickInts("c5-like-ints", null, "-2 \\le x < 2.5", { lo: -2, hi: 2.5, loIn: true }, { a: -5, b: 5 }),
    ],
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how inequalities work.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null, foot: lookBack(S) || undefined,
        lines: [
          "On a number line, a filled circle is included and an open circle is not.",
          "Solve an inequality like an equation, moving terms across.",
          "Dividing or multiplying by a negative number turns the sign round.",
          "With three parts, do the same to all three.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SIGNS, ...DRAW, ...BETWEEN, ...INTS, ...SOLVE, ...NEGS, ...THREE, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["is-try", "The signs"],
  ["dr-tap", "Drawing an inequality"],
  ["db-try", "Between two numbers"],
  ["in-tap", "Integers"],
  ["so-tip", "Solving"],
  ["ng-flip", "Dividing by a negative"],
  ["x8-intro", "Three parts"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
