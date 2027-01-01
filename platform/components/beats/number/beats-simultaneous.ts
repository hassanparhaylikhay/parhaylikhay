/**
 * Simultaneous equations (2.5), on the number board.
 *
 * By hand first. The student types pairs that fit x + y = 7, tries pairs in
 * 2x + y = 11 until one fits both, and then takes x + y off one side of a
 * balance and 7 off the other, so that one x is left. On paper that is one
 * line taken away from another: they choose to add or take away and see
 * whether a letter goes, for terms with different signs, the same sign, and
 * two minuses. When nothing matches they multiply a line, or both, until
 * something does. After each of these come exam questions on the open board
 * in the student's own lines (any way that works is fine there): the first of
 * a sort together, the rest alone, with one like it for a student who
 * slipped. Then letters that aren't in columns, and equations made from
 * words. Last, five questions to check themselves.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s16_12 Q10 6x + y = 1, 4x − y = 4 (0.5, −2); w20_12 Q10
 * 3x − 2y = 12, 4x + y = 5 (2, −3); s23_12 Q10 x + 2y = 7, 3x + 4y = 11
 * (−3, 5); w19_11 Q9 x + 4y = 1, 3x + 2y = 8 (3, −½); s19_11 Q22
 * 2x + 3y = 4, 3x + 2y = 11 (5, −2); s21_12 Q11 5x + 2y = 7, 2x − 3y = 18
 * (3, −4); s20_22 Q5(a) 2x − 4y = 11, 3x + 3y = −6 (0.5, −2.5); w17_11 Q12
 * 2y = x + 12, 3y = 11 − 2x (−2, 5); w21_22 Q5(a) cards and envelopes (16 g,
 * 7 g). The check: w21_11 Q12 (5, −2), s18_22 Q3(b) (2.5, −6), w16_11 Q18
 * (−4, 2), s16_11 Q13 (−2, −1.5), w20_21 Q6(b) notebooks and pens ($3.25,
 * $1.50); for one more like each, s18_21 Q3(b) (1, −3), w23_12 Q12 (4, −1.5),
 * w17_22 Q5(c) pens and notebooks ($0.60, $1.50).
 *
 * Colours: x (or the first letter) blue, y pink, numbers white, yellow for
 * what to tap, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, op, row } from "../equation"
import { type Scene, BLUE, PINK, resetBeat } from "./scene"
import { type Beat, ask, crossBeat, inQuestion, look, pickBeat, qIntro, room, stack, withSay } from "./kit"
import { balanceBeat } from "./byhand"
import { type Eq3, block, goBeat, matchBeat, pairsBeat, sameBeat, trialBeat } from "./pairs-byhand"
import { pairSteps } from "./pairs-steps"
import { type Q, checkUp, lookBack, practise, solve } from "./open-kit"
import { type Sentences, pairKind } from "./openpair"
import { speak } from "./openboard"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 4.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const X = (id: string) => atom(id, "x", { col: BLUE }), Y = (id: string) => atom(id, "y", { col: PINK })
const SOLVE = "Solve the simultaneous equations.", WORKING = `${SOLVE}\nShow your working.`, ALL = `${SOLVE}\nShow all your working.`
const LIKE = "Here's one like it, with new numbers.", MORE = "Here's another past paper question like it."
const LINES = "Write each new line, as you would on paper."
const TOGETHER = "A past paper question. Let's do it together."
/** The first frame of a question done together: its two equations, one under the other. */
const intro = (id: string, p: string, a: Eq3, b: Eq3, say = TOGETHER) => qIntro(id, S => { keys(S); S.eqFn = () => block(p, { id: `${p}a`, e: a }, { id: `${p}b`, e: b }) }, { say })
/** Two equations on the open board, and one good way to solve them. */
const pair = (a: string, b: string, ...model: string[]) => pairKind({ eqs: [a, b], model })

// ── 1. One pair fits both ────────────────────────────────────────────────

const BOTH_TRUE: Beat[] = [
  pairsBeat("tu-pairs", "Here two numbers add up to $7$. Type any two that fit.", { sum: 7, again: "Yes. Now find a different pair.", end: "Both pairs fit, and there are many more." }),
  trialBeat("tu-try", "Now $2x + y$ has to be $11$ as well. Tap a pair to try it.", { sum: 7, xs: [1, 2, 3, 4, 5, 6], a: 2, b: 1, r: 11, end: "So $x = 4$ and $y = 3$ fits both equations." }),
  balanceBeat("tb-take", "Here's a quicker way. Take things off until one $x$ is left, and keep it level.", {
    x: 2, l: 0, r: 11, val: 4,
    y: { val: 3, known: () => row([X("kx"), op("kp", "+"), Y("ky"), op("ke", "="), atom("kr", "7")]), hint: "$x + y$ is $7$. Take $x + y$ off the left, and $7$ off the right." },
    end: "$x + y$ came off the left and $7$ off the right. So $x$ is $4$.",
  }),
  ask("tb-y", "$x$ is $4$, and $x + y$ is $7$. What is $y$?", S => { keys(S, 3) }, {
    answer: 3, calc: true,
    form: (_S, box) => stack("w", row([X("kx"), op("kp", "+"), Y("ky"), op("ke", "="), atom("kr", "7")]), row([Y("fy"), op("fe", "="), box])),
    slips: [{ v: "11", say: "That's $4 + 7$. Here $4$ and $y$ make $7$." }, { v: "28", say: "That's $4 \\times 7$. Here $4$ and $y$ add up to $7$." }],
    walk: [{ say: "Put $4$ in place of $x$.", show: S => { S.eqLit = ["kx"] } }, { say: "What adds to $4$ to make $7$?", show: S => { S.eqLit = ["ky", "kr"] } }],
    then: S => speak(S, "The same pair as before, $4$ and $3$."),
  }),
]

// ── 2. Getting rid of a letter ───────────────────────────────────────────

const T1: [Eq3, Eq3] = [[2, 1, 11], [1, 1, 7]]
const GONE: Beat[] = [
  sameBeat("sp-tap", "On paper, one goes under the other. Tap two terms that are the same.", { p: "t1", a: T1[0], b: T1[1], w: 1, end: "Yes, both lines have $+y$." }),
  goBeat("sp-go", "How can you get rid of $y$?", { p: "t1", a: T1[0], b: T1[1], w: 1, end: "Only $x$ is left, and it's $4$ again." }),
  goBeat("ad-go", "Now one is $+2y$ and one is $-2y$. How can you get rid of $y$?", { p: "t2", a: [3, 2, 16], b: [1, -2, 0], w: 1, end: "Only $x$ is left." }),
  goBeat("nn-go", "Both are $-3y$ here. How can you get rid of $y$?", { p: "t3", a: [7, -3, 22], b: [2, -3, 2], w: 1, end: "Taking away $-3y$ is the same as adding $3y$." }),
  pickBeat("go-rule", "This is what worked. So when do you take one line away?", S => {
    alone(S)
    const two = (id: string, a: string, b: string, did: string) => row([atom(`${id}1`, a, { col: PINK }), op(`${id}2`, "\\text{and}"), atom(`${id}3`, b, { col: PINK }), atom(`${id}4`, `\\quad\\mathrlap{\\text{${did}}}\\hphantom{\\text{took away}}`)])
    S.eqFn = () => stack("w", stack("w2", two("a", "\\hphantom{+2y}\\mathllap{+y}", "\\mathrlap{+y}\\hphantom{-2y}", "took away"), two("b", "+2y", "-2y", "added")), two("c", "-3y", "-3y", "took away"))
  }, {
    options: ["When the signs are the same", "When the signs are different"], answer: 0,
    notes: { 1: "$+2y$ and $-2y$ have different signs, and you added those." },
    then: S => { S.eqLit = ["a1", "a3", "c1", "c3"]; speak(S, "Yes. Same signs, take one away. Different signs, add.") }, after: 4600,
  }),
  ...inQuestion(`${SOLVE}\n$6x + y = 1$\n$4x - y = 4$`, [
    intro("x1-intro", "x1", [6, 1, 1], [4, -1, 4]),
    ...pairSteps({ p: "x1", a: [6, 1, 1], b: [4, -1, 4], w: 1, back: [6, 1, 1], which: "first" }),
  ]),
  ...practise(
    { id: "x2", say: "Now one on your own.", ask: LINES, card: SOLVE, kind: pair("5x+3y=9", "2x+3y=0", "3x=[9]", "x=3", "[6]+3y=0", "3y=−6", "y=−2") },
    { id: "x2-like", say: LIKE, card: SOLVE, kind: pair("4x−3y=17", "2x−3y=13", "2x=[4]", "x=2", "[8]−3y=17", "−3y=9", "y=−3") },
  ),
]

// ── 3. Making them match ─────────────────────────────────────────────────

const MATCH: Beat[] = [
  matchBeat("mm-match", "No terms match yet. Multiply line $(1)$ until one letter does.", { p: "m1", a: [2, 1, 7], b: [5, 3, 18], can: [true, false], most: 4, end: (_l, t) => `Now both have $${t}$. Every term was multiplied, so the line is still true.` }),
  ...inQuestion(`${SOLVE}\n$3x - 2y = 12$\n$4x + y = 5$`, [
    intro("x3-intro", "x3", [3, -2, 12], [4, 1, 5]),
    matchBeat("x3-m", "Multiply line $(2)$ until one letter matches.", { p: "x3", a: [3, -2, 12], b: [4, 1, 5], can: [false, true], most: 4, end: (_l, t) => `One has $-${t}$ and the other has $+${t}$.` }),
    ...pairSteps({ p: "x3", a: [3, -2, 12], b: [8, 2, 10], w: 1, back: [4, 1, 5], which: "second" }),
  ]),
  ...practise(
    { id: "x4", say: "Now one on your own.", ask: LINES, card: WORKING, kind: pair("x+2y=7", "3x+4y=11", "2x+4y=[14]", "x=[−3]", "[−3]+2y=7", "2y=10", "y=5") },
    { id: "x4-like", say: MORE, card: SOLVE, kind: pair("x+4y=1", "3x+2y=8", "6x+4y=[16]", "5x=[15]", "x=3", "[3]+4y=1", "4y=−2", "y=−0.5") },
  ),
]

// ── 4. Both lines ────────────────────────────────────────────────────────

const BOTH: Beat[] = [
  matchBeat("bo-match", "This time, multiply both lines until one letter matches.", { p: "m2", a: [2, 5, 12], b: [3, 2, 7], can: [true, true], end: (_l, t) => `Now both have $${t}$, so one line can be taken away.` }),
  ...inQuestion(`${WORKING}\n$2x + 3y = 4$\n$3x + 2y = 11$`, [
    intro("x5-intro", "x5", [2, 3, 4], [3, 2, 11]),
    matchBeat("x5-m", "Multiply both lines until one letter matches.", { p: "x5", a: [2, 3, 4], b: [3, 2, 11], can: [true, true], keep: "x5", end: (_l, t) => `Now both have $${t}$.` }),
    // whichever letter the student made match is the one that goes
    ...pairSteps({ p: "x5", a: [6, 9, 12], b: [6, 4, 22], w: 0, back: [2, 3, 4], which: "first", skip: S => S.saved.x5 === 1 }),
    ...pairSteps({ p: "x5y", a: [4, 6, 8], b: [9, 6, 33], w: 1, back: [2, 3, 4], which: "first", skip: S => S.saved.x5 !== 1 }),
  ]),
  ...practise(
    { id: "x6", say: "Now one on your own.", ask: LINES, card: WORKING, kind: pair("5x+2y=7", "2x−3y=18", "15x+6y=[21]", "4x−6y=[36]", "19x=[57]", "x=3", "[15]+2y=7", "2y=−8", "y=−4") },
    { id: "x6-like", say: MORE, card: "Solve these simultaneous equations.\nShow your working.", kind: pair("2x−4y=11", "3x+3y=−6", "6x−12y=[33]", "6x+6y=[−12]", "18y=[−45]", "y=−2.5", "3x[−7.5]=−6", "3x=1.5", "x=0.5") },
  ),
]

// ── 5. Letters out of order ──────────────────────────────────────────────

/** 2y = x + 12 and 3y = 11 − 2x, each with its x moved over once `k` says so. */
const Q7 = (k: number) => stack("x7w",
  k > 0 ? row([op("m1", "-"), atom("mx", "x", { col: BLUE, glue: true }), op("m1s", "+"), atom("my", "2y", { col: PINK }), op("me", "="), atom("mk", "12")]) : row([atom("my", "2y", { col: PINK }), op("me", "="), atom("mx", "x", { col: BLUE }), op("ms", "+"), atom("mk", "12")]),
  k > 1 ? row([atom("nx", "2x", { col: BLUE }), op("n1s", "+"), atom("ny", "3y", { col: PINK }), op("ne", "="), atom("nk", "11")]) : row([atom("ny", "3y", { col: PINK }), op("ne", "="), atom("nk", "11"), op("ns", "-"), atom("nx", "2x", { col: BLUE })]))
const line7 = (k: number) => (S: Scene) => { keys(S); S.eqFn = () => Q7(k); look(S, ["eq"]) }
const ORDER: Beat[] = [
  ...inQuestion(`${SOLVE}\n$2y = x + 12$\n$3y = 11 - 2x$`, [
    qIntro("x7-intro", line7(0), { say: "Here the letters aren't in line yet. Let's do it together." }),
    crossBeat("x7-a", "Put both letters on the left. Drag the $x$ across.", line7(0), {
      ids: ["mx"], label: "x", options: ["$-x$", "$+x$", "$\\div x$"], answer: 0, eqId: "me", notes: { 1: "Moving across does the opposite.", 2: "The $x$ is added, so it is taken away." }, then: S => { S.eqFn = () => Q7(1) },
    }),
    crossBeat("x7-b", "Now the $-2x$ in the other line.", line7(1), {
      ids: ["nx", "ns"], label: "-2x", options: ["$+2x$", "$-2x$", "$\\div 2x$"], answer: 0, eqId: "ne", notes: { 1: "Moving across does the opposite.", 2: "The $2x$ is taken away, so it is added." }, then: S => { S.eqFn = () => Q7(2) },
    }),
    matchBeat("x7-m", "Multiply line $(1)$ until one letter matches.", { p: "x7", a: [-1, 2, 12], b: [2, 3, 11], can: [true, false], most: 4, end: (_l, t) => `One has $-${t}$ and the other has $+${t}$.` }),
    ...pairSteps({
      p: "x7", a: [-2, 4, 24], b: [2, 3, 11], w: 0, back: [-1, 2, 12], which: "first",
      put: {
        ask: "Put $y = 5$ into $2y = x + 12$. What does $2y$ make?", v: 10, slips: [{ v: "7", say: "$2y$ means $2$ times $y$." }, { v: "25", say: "$2y$ means $2$ times $y$, with $y = 5$." }],
        line: n => row([n, op("pe", "="), atom("px", "x", { col: BLUE }), op("ps", "+"), atom("pk", "12")]),
      },
    }),
  ]),
]

// ── 6. From words ────────────────────────────────────────────────────────

const cards: Sentences = {
  eqs: ["4c+3e=85", "2c+5e=67"], things: ["cards", "envelopes"],
  parts: [
    [
      { say: "One card has a mass of $c$ grams. What do $4$ cards make?", right: "$4c$", wrong: [{ t: "$c + 4$", say: "That's one card and $4$ grams more." }], yes: "Yes, $4$ lots of $c$." },
      { say: "An envelope has a mass of $e$ grams. What do $3$ make?", right: "$3e$", wrong: [{ t: "$3c$", say: "$c$ is for a card. An envelope is $e$." }], yes: "Yes. Together they make $85$ grams." },
    ],
    [
      { say: "In the second sentence, what do the $2$ cards make?", right: "$2c$", wrong: [{ t: "$2e$", say: "$e$ is for an envelope. A card is $c$." }], yes: "Yes, $2$ lots of $c$." },
      { say: "What is the total there?", right: "$67$", wrong: [{ t: "$85$", say: "$85$ is the total in the first sentence." }], yes: "Yes, $67$ grams." },
    ],
  ],
}
const books: Sentences = {
  eqs: ["4n+3p=17.5", "2n+5p=14"], things: ["notebooks", "pens"],
  parts: [
    [
      { say: "A notebook costs $n$ dollars. What do Chen's $4$ cost?", right: "$4n$", wrong: [{ t: "$n + 4$", say: "That's one notebook and $4$ dollars more." }], yes: "Yes, $4$ lots of $n$." },
      { say: "A pen costs $p$ dollars. What do Chen's $3$ cost?", right: "$3p$", wrong: [{ t: "$3n$", say: "$n$ is for a notebook. A pen is $p$." }], yes: "Yes. Together they cost $17.5$ dollars." },
    ],
    [
      { say: "What do Liu's $2$ notebooks cost?", right: "$2n$", wrong: [{ t: "$2p$", say: "$p$ is for a pen. A notebook is $n$." }], yes: "Yes, $2$ lots of $n$." },
      { say: "What did Liu pay altogether?", right: "$14$", wrong: [{ t: "$17.5$", say: "That's what Chen paid." }], yes: "Yes, $14$ dollars." },
    ],
  ],
}
const pens: Sentences = {
  eqs: ["3p+2n=4.8", "5p+4n=9"], things: ["pens", "notebooks"],
  parts: [
    [
      { say: "A pen costs $p$ dollars. What do Anil's $3$ cost?", right: "$3p$", wrong: [{ t: "$p + 3$", say: "That's one pen and $3$ dollars more." }], yes: "Yes, $3$ lots of $p$." },
      { say: "A notebook costs $n$ dollars. What do Anil's $2$ cost?", right: "$2n$", wrong: [{ t: "$2p$", say: "$p$ is for a pen. A notebook is $n$." }], yes: "Yes. Together they cost $4.8$ dollars." },
    ],
    [
      { say: "What do Yasmin's $5$ pens cost?", right: "$5p$", wrong: [{ t: "$5n$", say: "$n$ is for a notebook. A pen is $p$." }], yes: "Yes, $5$ lots of $p$." },
      { say: "What did Yasmin pay altogether?", right: "$9$", wrong: [{ t: "$4.8$", say: "That's what Anil paid." }], yes: "Yes, $9$ dollars." },
    ],
  ],
}
const WORDS: Beat[] = [
  solve({
    id: "x8", say: "Here you make the equations yourself.", ask: "Use $c$ for a card and $e$ for an envelope.", guide: true,
    card: "(a) The mass of 4 cards and 3 envelopes is 85 g.\nThe mass of 2 cards and 5 envelopes is 67 g.\nForm a pair of simultaneous equations and solve them to find the mass of one card and the mass of one envelope.",
    kind: pairKind({ words: cards, vars: ["c", "e"], end: "So a card is $16$ g and an envelope is $7$ g.", model: ["4c+3e=[85]", "2c+5e=[67]", "4c+10e=[134]", "7e=[49]", "e=7", "4c+[21]=85", "4c=64", "c=16"] }),
  }),
]

// ── the check ────────────────────────────────────────────────────────────

const like = (id: string, say: string, kind: Q["kind"], card = SOLVE): Q => ({ id, say, card, kind })
const CHECK: Beat[] = checkUp("c", [
  {
    id: "c1", what: "One line multiplied", say: "", card: ALL, kind: pair("2x−y=12", "7x+3y=29", "6x−3y=[36]", "13x=[65]", "x=5", "[10]−y=12", "−y=2", "y=−2"),
    like: like("c1-like", "One more past paper question like that.", pair("2x−y=5", "7x+2y=1", "4x−2y=[10]", "11x=[11]", "x=1", "[2]−y=5", "−y=3", "y=−3"), "Solve these simultaneous equations.\nShow your working."),
  },
  {
    id: "c2", what: "An answer that isn't whole", say: "", card: WORKING, kind: pair("4x−3y=28", "6x+y=9", "18x+3y=[27]", "22x=[55]", "x=2.5", "[15]+y=9", "y=−6"),
    like: like("c2-like", "One more past paper question like that.", pair("5x+4y=14", "3x−2y=15", "6x−4y=[30]", "11x=[44]", "x=4", "[20]+4y=14", "4y=−6", "y=−1.5"), ALL),
  },
  {
    id: "c3", what: "Both lines multiplied", say: "", card: SOLVE, kind: pair("2x+5y=2", "3x+4y=−4", "6x+15y=[6]", "6x+8y=[−8]", "7y=[14]", "y=2", "2x+[10]=2", "2x=−8", "x=−4"),
    like: like("c3-like", "One more where both lines are multiplied.", pair("3x+4y=10", "5x−3y=7", "9x+12y=[30]", "20x−12y=[28]", "29x=[58]", "x=2", "[6]+4y=10", "4y=4", "y=1")),
  },
  {
    id: "c4", what: "Letters out of order", say: "", card: SOLVE, kind: pair("3x=4y", "1+5x=6y", "3x−4y=[0]", "5x−6y=[−1]", "9x−12y=[0]", "10x−12y=[−2]", "x=[−2]", "[−6]=4y", "y=−1.5"),
    like: like("c4-like", "One more with the letters out of order.", pair("3y=7−2x", "5x=y+9", "2x+3y=[7]", "5x−y=[9]", "15x−3y=[27]", "17x=[34]", "x=2", "3y=7−[4]", "3y=3", "y=1")),
  },
  {
    id: "c5", what: "Equations from words", say: "Use $n$ for a notebook and $p$ for a pen.",
    card: "(b) Chen buys 4 notebooks and 3 pens for $\\text{\\textdollar}17.50$.\nLiu buys 2 notebooks and 5 pens for $\\text{\\textdollar}14$.\nForm a pair of simultaneous equations and solve them to find the cost of a notebook and the cost of a pen.\nShow your working.",
    kind: pairKind({ words: books, vars: ["n", "p"], model: ["4n+3p=[17.5]", "2n+5p=[14]", "4n+10p=[28]", "7p=[10.5]", "p=1.5", "2n+[7.5]=14", "2n=6.5", "n=3.25"] }),
    like: {
      id: "c5-like", say: "From a past paper. Use $p$ for a pen and $n$ for a notebook.",
      card: "(c) Anil and Yasmin buy some pens and notebooks from the same shop.\nAnil buys 3 pens and 2 notebooks for $\\text{\\textdollar}4.80$.\nYasmin buys 5 pens and 4 notebooks for $\\text{\\textdollar}9.00$.\n(i) Form a pair of simultaneous equations to represent this information.\n(ii) Solve the simultaneous equations to find the cost of a pen and the cost of a notebook.",
      kind: pairKind({ words: pens, vars: ["p", "n"], model: ["3p+2n=[4.8]", "5p+4n=[9]", "6p+4n=[9.6]", "p=[0.6]", "[1.8]+2n=4.8", "2n=3", "n=1.5"] }),
    },
  },
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to solve simultaneous equations.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Line up the letters, and multiply a line (or both) until one letter matches.",
          "Same signs, take one line away. Different signs, add them.",
          "That leaves one letter, so solve for it.",
          "Put it back into one of the lines to find the other letter.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BOTH_TRUE, ...GONE, ...MATCH, ...BOTH, ...ORDER, ...WORDS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["tu-pairs", "One pair fits both"],
  ["sp-tap", "Getting rid of a letter"],
  ["mm-match", "Making them match"],
  ["bo-match", "Multiplying both lines"],
  ["x7-intro", "Letters out of order"],
  ["x8", "From words"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
