/**
 * Solving linear equations (2.5), on the number board.
 *
 * By hand first: a balance with bars for x and blocks for 1. The student taps
 * blocks off until one x is alone, and finds out that both sides have to lose
 * the same. On paper the shortcut is moving a term across the = (it does the
 * opposite): they drag it over and pick what it becomes, with the balance
 * beside it. A number multiplying x moves across as a divide.
 *
 * Then exam questions. The first of each new sort is done together, one step at
 * a time (drag a term across, work out a side); the rest are on the open board
 * in the student's own lines, with another like it for a student who slipped.
 * Last, five questions to check themselves.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s22_22 Q2(c) y = −0.4; s20_11 Q16(a) x = −3.5; w19_12 Q4 x = 0.1;
 * w20_11 Q3(a) x = 3; s19_21 Q?(b) x = 14/3; s24_11 Q12 x = 7/13;
 * s19_22 Q?(b) x = −19/8; s22_22 Q2(a) q = 8; s17_11 Q5 t = 35. The check:
 * w25_12 Q6 x = 6; s25_12 Q5 x = −3; s16_22 Q?(b) x = 6.5; s18_22 Q3(a)
 * x = −1.8; s23_22 Q2(a) p = 62, and s20_22 Q2(a) w = 6.25 for one more like it.
 *
 * Colours: x blue, numbers yellow, the term being moved breathing, green
 * only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqHop, type ENode } from "../equation"
import { type Scene, resetBeat, later, atiles } from "./scene"
import { type Beat, look, room, askAlg, stack, inQuestion, qIntro, withSay } from "./kit"
import { parseEq, lineNode, moved, solve as steps } from "./linear"
import { balanceBeat } from "./byhand"
import { type Q, checkUp, lookBack, practise, solve } from "./open-kit"
import { linearKind } from "./openlinear"
import { solveKind } from "./opensolve"
import { wordsKind } from "./openwords"
import { expandMistakes } from "./poly"

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const keys = (S: Scene) => { resetBeat(S); room(S, true, 3, 3, true) }
/** The first frame of a question done together: what it asks, on the card and in the working. */
const intro = (id: string, line: () => ENode, say = "A past paper question. Let's do it together.") => qIntro(id, S => { keys(S); S.eqFn = line; look(S, ["eq"]) }, { say })

// ── 1. Keeping it level ──────────────────────────────────────────────────

const BALANCE: Beat[] = [
  balanceBeat("bl-one", "Get $x$ alone on its side. Tap a block to take it off.", { x: 1, l: 3, r: 7, val: 4, end: "One $x$ balances $4$ blocks, so $x = 4$." }),
  balanceBeat("bl-two", "Now there are two $x$'s. Get down to one.", { x: 2, l: 2, r: 8, val: 3, bars: "Level again. Now get down to one $x$.", end: "One $x$ balances $3$ blocks, so $x = 3$." }),
]

// ── 2. Moving across ─────────────────────────────────────────────────────

/** The balance beside a line of working: x bars and ones on the left pan, ones on the right. `lift` takes the last few of a kind off. */
const pan = (o: { x: number; l: number; r: number; liftX?: number; liftL?: number; liftR?: number; at?: number }) => (S: Scene) => {
  const run = (p: string, k: "x" | "1", n: number, side: "L" | "R", lift = 0) =>
    Array.from({ length: n }, (_, i) => ({ id: `${p}${i}`, k, side, off: i >= n - lift ? S.time + (o.at ?? 0.3) + (i - (n - lift)) * 0.12 : undefined }))
  atiles(S, [...run("x", "x", o.x, "L", o.liftX), ...run("l", "1", o.l, "L", o.liftL), ...run("r", "1", o.r, "R", o.liftR)], { balance: { tilt: 0 } })
}
/** Take some off, then (once they have gone) the pans as they are left. */
const panLift = (from: Parameters<typeof pan>[0], to: Parameters<typeof pan>[0], wait = 1.5) => (S: Scene) => { pan(from)(S); later(S, wait, pan(to)) }

const MOVES: Beat[] = [
  {
    id: "mv-why", say: "On paper, the $+3$ crosses the $=$ and becomes $-3$.",
    enter: S => {
      alone(S)
      const q = parseEq("x+3=7")
      S.vals.st = 0
      S.eqFn = S2 => lineNode((S2.vals.st ?? 0) ? moved(q, "b") : q, "mw")
      look(S, ["eq"])
      later(S, 1.6, S2 => { S2.eqLit = ["mwbc", "mwbs"] })
      later(S, 2.8, S2 => { S2.vals.st = 1; S2.eqLit = []; eqHop(S2.eq, ["mwbc", "mwbs"], 1.8, 0.2) })
    },
    cta: "", ctaAfter: 6,
  },
  ...steps("m1", parseEq("x+5=12"), [
    { k: "cross", id: "b", text: "Solve $x + 5 = 12$. Drag the $+5$ over the $=$.", options: ["$-5$", "$+5$", "$\\div 5$"], answer: 0, notes: { 1: "Moving across does the opposite. Adding becomes taking away.", 2: "The $5$ is added, not multiplying." } },
    { k: "sum", side: "R", text: "Work out the right side." },
  ], {
    // the balance beside it: moving the 5 across takes 5 off both pans
    pic: (S, i, done) => (i === 0 ? (done ? panLift({ x: 1, l: 5, r: 12, liftL: 5, liftR: 5 }, { x: 1, l: 0, r: 7 }) : pan({ x: 1, l: 5, r: 12 }))(S) : pan({ x: 1, l: 0, r: 7 })(S)),
  }),
  ...steps("m2", parseEq("3x+4=10"), [
    { k: "cross", id: "b", text: "Solve $3x + 4 = 10$. First move the $+4$ across.", options: ["$-4$", "$+4$", "$\\div 4$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $4$ is added, so it is taken away." } },
    { k: "sum", side: "R", text: "Work out the right side." },
    { k: "div", text: "The $3$ multiplies $x$. Drag it across. What does it become?", options: ["$\\div 3$", "$-3$", "$\\times 3$"], answer: 0, notes: { 1: "The $3$ multiplies $x$. Multiplying becomes dividing.", 2: "Moving across does the opposite of multiplying." } },
    { k: "final", text: "So what is $x$?" },
  ], {
    // the balance beside it: 4 off both pans, then the pans shared into 3
    pic: (S, i, done) => [
      done ? panLift({ x: 3, l: 4, r: 10, liftL: 4, liftR: 4 }, { x: 3, l: 0, r: 6 }) : pan({ x: 3, l: 4, r: 10 }),
      pan({ x: 3, l: 0, r: 6 }),
      done ? panLift({ x: 3, l: 0, r: 6, liftX: 2, liftR: 4 }, { x: 1, l: 0, r: 2 }) : pan({ x: 3, l: 0, r: 6 }),
      pan({ x: 1, l: 0, r: 2 }),
    ][i](S),
  }),
]

// ── 3 to 5. Exam questions: one of each sort a step at a time, then in the student's own lines ──

const LIKE = "Here's one like it, with new numbers."

const PAPER: Beat[] = [
  ...inQuestion("(c) Solve $5y + 3 = 1$.", [
    intro("x1-intro", () => lineNode(parseEq("5y+3=1", "y"), "x10")),
    ...steps("x1", parseEq("5y+3=1", "y"), [
      { k: "cross", id: "b", text: "First get the $5y$ on its own. Drag the $+3$ across.", options: ["$-3$", "$+3$", "$\\div 3$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $3$ is added, so it is taken away." } },
      { k: "sum", side: "R", text: "Work out the right side.", slips: [{ v: "2", say: "$1 - 3$ goes below zero." }] },
      { k: "div", text: "The $5$ multiplies $y$. Drag it across.", options: ["$\\div 5$", "$-5$", "$\\times 5$"], answer: 0, notes: { 1: "The $5$ multiplies $y$. Multiplying becomes dividing.", 2: "Moving across does the opposite of multiplying." } },
      { k: "final", text: "So what is $y$? A decimal is fine.", slips: [{ v: "0.4", say: "$-2 \\div 5$ is negative." }, { v: "−2.5", say: "It is $-2$ divided by $5$, not $5$ divided by $-2$." }] },
    ]),
  ]),
  // a minus in front of the x term, before a question needs it
  ...steps("n1", parseEq("−2x=6"), [
    { k: "div", text: "Here $-2$ multiplies $x$. Drag it across.", options: ["$\\div (-2)$", "$\\div 2$", "$+2$"], answer: 0, notes: { 1: "The minus goes with the $2$. Divide by $-2$.", 2: "The $-2$ multiplies $x$, so it divides." } },
    { k: "final", text: "So what is $x$?", slips: [{ v: "3", say: "$6 \\div (-2)$ is negative." }] },
  ]),
  ...practise(
    { id: "x2", say: "Now one on your own.", ask: "Solve it line by line, as you would on paper.", card: "(a) Solve the equation $5 - 2x = 12$.", kind: linearKind("5−2x=12", ["−2x=12−5", "−2x=7", "x=−3.5"]) },
    { id: "x2-like", say: LIKE, kind: linearKind("7−3x=19", ["−3x=19−7", "−3x=12", "x=−4"]) },
  ),
]
const BOTH: Beat[] = [
  ...inQuestion("Solve the equation $6 + 8x = 7 - 2x$.", [
    intro("x3-intro", () => lineNode(parseEq("6+8x=7−2x"), "x30"), "Now $x$ is on both sides. Let's do this one together."),
    ...steps("x3", parseEq("6+8x=7−2x"), [
      { k: "cross", id: "d", text: "Get both $x$ terms on the left. Drag the $-2x$ across.", options: ["$+2x$", "$-2x$", "$\\div 2x$"], answer: 0, notes: { 1: "Moving across does the opposite, so $-2x$ becomes $+2x$.", 2: "The $2x$ is taken away, so it is added." } },
      { k: "cross", id: "a", text: "Now drag the $6$ to the right, with the other number.", options: ["$-6$", "$+6$", "$\\div 6$"], answer: 0, notes: { 1: "The $6$ is $+6$ on the left, so it becomes $-6$.", 2: "The $6$ is added, so it is taken away." } },
      { k: "sum", side: "L", text: "Put the $x$ terms together.", slips: [{ v: "6x", say: "It is $8x + 2x$." }] },
      { k: "sum", side: "R", text: "Now work out the right side." },
      { k: "div", text: "The $10$ multiplies $x$. Drag it across.", options: ["$\\div 10$", "$-10$", "$\\times 10$"], answer: 0, notes: { 1: "The $10$ multiplies $x$. Multiplying becomes dividing.", 2: "Moving across does the opposite of multiplying." } },
      { k: "final", text: "So what is $x$?", slips: [{ v: "10", say: "It is $1$ divided by $10$, not $10$ divided by $1$." }] },
    ]),
  ]),
  ...practise(
    { id: "x4", say: "Now one on your own.", ask: "Solve it line by line.", card: "(a) Solve the equation $9 - 5x = 2x - 12$.", kind: linearKind("9−5x=2x−12", ["9+12=2x+5x", "21=7x", "x=3"]) },
    { id: "x4-like", say: LIKE, kind: linearKind("10−3x=5x−6", ["10+6=5x+3x", "16=8x", "x=2"]) },
  ),
]
const X5 = () => row([atom("x5q", "3(x - 4) + 5"), op("x50eq", "="), atom("x5r", "7")])
const BRACKETS: Beat[] = [
  ...inQuestion("(b) Solve $3(x - 4) + 5 = 7$.", [
    intro("x5-intro", X5, "This one has a bracket. Let's do it together."),
    askAlg("x5-exp", "First multiply out the bracket.", S => { keys(S) }, {
      target: "3x−12", vars: ["x"], form: "expanded", mistakes: expandMistakes("3", ["x", "−4"]),
      form2: (_S, box) => stack("wx5", X5(), row([box, op("x5p", "+"), atom("x55", "5"), op("x51eq", "="), atom("x57", "7")])),
      slips: [{ v: "3x−4", say: "The $3$ multiplies the $4$ as well." }, { v: "3x+12", say: "$3 \\times (-4)$ is $-12$." }],
      walk: [{ say: "The $3$ multiplies both terms in the bracket.", show: S => { S.eqLit = ["x5q"] } }, { say: "The $+5$ stays as it is.", show: S => { S.eqLit = ["x5p", "x55"] } }],
    }),
    ...steps("x5", parseEq("3x−12+5=7"), [
      { k: "sum", side: "L", text: "Put the numbers on the left together.", slips: [{ v: "3x+7", say: "$-12 + 5$ is still below zero." }, { v: "3x−17", say: "It is $-12$ and then add $5$." }, { v: "−4x", say: "$3x$ and $-7$ aren't like terms, so they stay apart." }], say2: "Work out $-12 + 5$. The $3x$ stays as it is." },
      { k: "cross", id: "n0", text: "Drag the $-7$ across.", options: ["$+7$", "$-7$", "$\\div 7$"], answer: 0, notes: { 1: "Moving across does the opposite, so $-7$ becomes $+7$.", 2: "The $7$ is taken away, so it is added." } },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "The $3$ multiplies $x$. Drag it across.", options: ["$\\div 3$", "$-3$", "$\\times 3$"], answer: 0, notes: { 1: "The $3$ multiplies $x$. Multiplying becomes dividing.", 2: "Moving across does the opposite of multiplying." } },
      { k: "final", text: "So what is $x$? A fraction is fine.", say2: "$14$ doesn't divide by $3$ exactly. Type it with the $\\div$ key." },
    ]),
  ]),
  ...practise(
    { id: "x6", say: "This one has two brackets.", ask: "Solve it line by line.", card: "Solve.\n$4(2x - 3) + 5(x + 5) = 20$", kind: linearKind("4(2x−3)+5(x+5)=20", ["8x−12+5x+25=20", "13x+13=20", "13x=7", "x=7÷13"]) },
    { id: "x6-like", say: LIKE, kind: linearKind("2(3x−1)+3(x+4)=28", ["6x−2+3x+12=28", "9x+10=28", "9x=18", "x=2"]) },
  ),
  // a minus in front of a bracket, before a question needs it
  askAlg("n2", "A minus in front of a bracket goes with both terms. Multiply out $-2(x + 3)$.", S => { keys(S) }, {
    target: "−2x−6", vars: ["x"], form: "expanded", mistakes: expandMistakes("−2", ["x", "3"]),
    form2: (_S, box) => row([atom("n2q", "-2(x + 3)"), op("n2e", "="), box]),
    slips: [{ v: "−2x+6", say: "$-2 \\times 3$ is $-6$." }],
    walk: [{ say: "First $-2 \\times x$, then $-2 \\times 3$.", show: S => { S.eqLit = ["n2q"] } }, { say: "Keep the sign of each one.", show: S => { S.eqLit = ["n2e"] } }],
  }),
  ...practise(
    { id: "x7", say: "Now a past paper question with one.", ask: "Watch the minus in front of the bracket.", card: "(b) Solve $3x = 1 - 5(x + 4)$.", kind: linearKind("3x=1−5(x+4)", ["3x=1−5x−20", "3x+5x=1−20", "8x=−19", "x=−19÷8"]) },
    { id: "x7-like", say: LIKE, kind: linearKind("2x=9−3(x+8)", ["2x=9−3x−24", "2x+3x=9−24", "5x=−15", "x=−3"]) },
  ),
]

// ── 6. Formulas and words ────────────────────────────────────────────────

const WORDS: Beat[] = [
  solve({
    id: "x8", say: "In a formula, put in what you know first.", card: "(a) $A = 3p + q$\nFind $q$ when $A = 23$ and $p = 5$.",
    kind: solveKind({
      eq: "A=3p+q", u: "q", given: { A: 23, p: 5 }, ops: ["×"], vars: ["q", "A", "p"], model: ["23=[3×5]+q", "23=15+q", "q=8"],
      slips: [{ v: "23=35+q", say: "$3p$ means $3 \\times p$, so put $3 \\times 5$." }, { v: "23=8+q", say: "$3p$ means $3 \\times p$, not $3 + p$." }],
      hints: { "": { k: "pick", say: "What is $3p$ when $p$ is $5$?", right: "$3 \\times 5$", wrong: [{ t: "$35$", say: "$3p$ means $3$ times $p$." }], yes: "Yes, they multiply. Put $23$ in for $A$ too.", end: "Now write the line." } },
    }),
  }),
  solve({
    id: "w1", say: "This one is in words. Let's make the equation together.", guide: true,
    card: "Carl spent $t$ minutes on his English homework.\nHe spent three times as long on his Mathematics homework as on his English homework.\nHe spent a total of $2$ hours $20$ minutes on his English and Mathematics homework.\nWrite down an equation to represent this information and hence find the value of $t$.",
    kind: wordsKind({
      u: "t", model: ["t+3t=[140]", "4t=140", "t=35"],
      parts: [
        { say: "How long was his Mathematics homework?", right: "$3t$ minutes", wrong: [{ t: "$t + 3$ minutes", say: "Three times as long means $3 \\times t$." }, { t: "$3$ minutes", say: "It depends on $t$, the time for English." }], yes: "Yes, three times $t$." },
        { say: "How many minutes is $2$ hours $20$ minutes?", right: "$140$", wrong: [{ t: "$220$", say: "An hour is $60$ minutes, not $100$." }, { t: "$80$", say: "That's $1$ hour $20$ minutes." }], yes: "Yes. The two times add up to $140$." },
      ],
      wrong: [
        { v: "t+3+t=140", say: "Three times as long is $3 \\times t$, not $t + 3$." },
        { v: "3t=140", say: "That's only his Mathematics. Add his English too." },
        { v: "t+3t=220", say: "$2$ hours $20$ minutes is $2 \\times 60 + 20$ minutes." },
        { v: "t+3t=2.2", say: "$t$ is in minutes, so change the $2$ hours $20$ minutes to minutes." },
        { v: "3t−t=140", say: "The total is the two times added together." },
      ],
    }),
  }),
]

// ── 7. The check ─────────────────────────────────────────────────────────

const sweets: Q = {
  id: "c5", say: "", card: "(a) One chocolate bar costs $p$ cents and one packet of sweets costs $75$ cents.\nTanish pays $\\text{\\textdollar}9.10$ for $5$ chocolate bars and $8$ packets of sweets.\nForm an equation and solve it to find the value of $p$.\nShow your working.",
  kind: wordsKind({
    u: "p", model: ["5p+[8×75]=910", "5p+600=910", "5p=310", "p=62"],
    parts: [
      { say: "How many cents do $5$ chocolate bars cost?", right: "$5p$", wrong: [{ t: "$p + 5$", say: "Each bar costs $p$, so it's $5$ lots of $p$." }], yes: "Yes, $5$ lots of $p$." },
      { say: "How many cents do $8$ packets of sweets cost?", right: "$8 \\times 75$", wrong: [{ t: "$8 + 75$", say: "Each packet costs $75$, so it's $8$ lots of $75$." }], yes: "Yes." },
      { say: "How many cents is $\\text{\\textdollar}9.10$?", right: "$910$", wrong: [{ t: "$9.1$", say: "A dollar is $100$ cents." }], yes: "Yes. The bars and the sweets add up to $910$." },
    ],
    wrong: [
      { v: "5p+600=9.1", say: "$p$ is in cents, so write $\\text{\\textdollar}9.10$ in cents too." },
      { v: "5p+75=910", say: "He buys $8$ packets of sweets, not one." },
      { v: "p+600=910", say: "He buys $5$ chocolate bars, not one." },
      { v: "5p=910", say: "The $910$ pays for the sweets as well." },
      { v: "8p+5×75=910", say: "It's $5$ chocolate bars and $8$ packets of sweets." },
    ],
  }),
}
const rectangle: Q = {
  id: "c5-like", say: "One more past paper question, from words.", card: "(a) The length of a rectangle is $6$ cm more than its width, $w$ cm.\nThe perimeter of the rectangle is $37$ cm.\nForm an equation in $w$ and solve it to find the width of the rectangle.",
  kind: wordsKind({
    u: "w", model: ["w+w+[w+6+w+6]=37", "4w+12=37", "4w=25", "w=6.25"],
    parts: [
      { say: "The width is $w$. What is the length?", right: "$w + 6$", wrong: [{ t: "$6w$", say: "More than means add, not multiply." }], yes: "Yes, $w + 6$." },
      { say: "How many sides make the perimeter?", right: "$4$, two of each", wrong: [{ t: "$2$, one of each", say: "The perimeter goes all the way round." }], yes: "Yes. Add all four sides." },
    ],
    wrong: [
      { v: "w+w+6=37", say: "That's only two sides. The perimeter is all four." },
      { v: "w(w+6)=37", say: "That's the area. The perimeter is all four sides added." },
      { v: "2w+12w=37", say: "$6$ cm more than $w$ is $w + 6$, not $6w$." },
      { v: "2w+w+6=37", say: "There are two widths and two lengths." },
    ],
  }),
}
const CHECK: Beat[] = checkUp("c", [
  { id: "c1", what: "$x$ on both sides", say: "", card: "Solve.\n$6x - 3 = 4x + 9$", kind: linearKind("6x−3=4x+9", ["6x−4x=9+3", "2x=12", "x=6"]), like: { id: "c1-like", say: "One more with $x$ on both sides.", kind: linearKind("7x−2=3x+10", ["7x−3x=10+2", "4x=12", "x=3"]) } },
  { id: "c2", what: "a minus inside a bracket", say: "", card: "Solve.\n$5(4 - x) = 35$", kind: linearKind("5(4−x)=35", ["20−5x=35", "−5x=15", "x=−3"]), like: { id: "c2-like", say: "One more with a minus inside a bracket.", kind: linearKind("3(2−x)=21", ["6−3x=21", "−3x=15", "x=−5"]) } },
  { id: "c3", what: "a minus in front of a bracket", say: "", card: "(b) Solve $4x - 2(x + 5) = 3$.", kind: linearKind("4x−2(x+5)=3", ["4x−2x−10=3", "2x=13", "x=6.5"]), like: { id: "c3-like", say: "One more with a minus in front of a bracket.", kind: linearKind("7x−3(x+2)=4", ["7x−3x−6=4", "4x=10", "x=2.5"]) } },
  { id: "c4", what: "a bracket, and $x$ on both sides", say: "", card: "(a) Solve $3(x + 10) = 12 - 7x$.", kind: linearKind("3(x+10)=12−7x", ["3x+30=12−7x", "3x+7x=12−30", "10x=−18", "x=−1.8"]), like: { id: "c4-like", say: "One more with a bracket.", kind: linearKind("2(x+9)=3−4x", ["2x+18=3−4x", "2x+4x=3−18", "6x=−15", "x=−2.5"]) } },
  { ...sweets, what: "an equation from words", like: rectangle },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to solve an equation.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null, foot: lookBack(S) || undefined,
        lines: [
          "Multiply out any brackets first.",
          "Move the $x$ terms to one side and the numbers to the other. A term that crosses changes sign.",
          "Put the like terms together.",
          "Divide by the number in front of $x$.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BALANCE, ...MOVES, ...PAPER, ...BOTH, ...BRACKETS, ...WORDS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["bl-one", "Keeping it level"],
  ["mv-why", "Moving across"],
  ["x1-intro", "Exam questions"],
  ["x3-intro", "x on both sides"],
  ["x5-intro", "Brackets first"],
  ["x8", "Formulas and words"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
