/**
 * Solving linear equations (2.5), on the number board.
 *
 * An equation is a balance: algebra tiles on two pans. Take 3 off one side
 * only and it tips; off both and it balances again; share both sides into
 * equal groups. On paper the shortcut is moving a term across the = (it does
 * the opposite): the student drags it over and picks what it becomes; the
 * working glides into its new shape; sums are typed on the next line. A
 * number multiplying x moves across as a divide and slides under the other
 * side. Then: a negative x term, x on both sides (x terms to one side,
 * numbers to the other), brackets (expand first), and a formula.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * s22_22 Q2(c) y = −0.4; s20_11 Q16(a) x = −3.5; w19_12 Q4 x = 0.1;
 * w20_11 Q3(a) x = 3; s19_21 Q?(b) x = 14/3; s24_11 Q12 x = 7/13;
 * s19_22 Q?(b) x = −19/8; s22_22 Q2(a) q = 8.
 *
 * Colours: x blue, numbers yellow, the term being moved breathing, green
 * only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, eqSlow, eqHop } from "../equation"
import { type Scene, YELLOW, resetBeat, later, atiles } from "./scene"
import { type Beat, look, watch, room, askAlg, stack, inQuestion, qIntro, withSay } from "./kit"
import { parseEq, lineNode, moved, divided, solve } from "./linear"
import { P, add, expandMistakes, type Mistake } from "./poly"

/** Mistakes in a bracket, the rest of the side right. */
const plus = (ms: Mistake[], rest: string): Mistake[] => ms.map(m => ({ p: add(m.p, P(rest)), say: m.say }))


// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }

// ── 1. Keeping it balanced ───────────────────────────────────────────────

/**
 * The balance: x bars and ones on the left pan, ones on the right. `lift`
 * takes the last few of a kind off (they rise and fade, one after another).
 */
const pan = (o: { x: number; l: number; r: number; liftX?: number; liftL?: number; liftR?: number; tilt?: number; at?: number }) => (S: Scene) => {
  const run = (p: string, k: "x" | "1", n: number, side: "L" | "R", lift = 0) =>
    Array.from({ length: n }, (_, i) => ({ id: `${p}${i}`, k, side, off: i >= n - lift ? S.time + (o.at ?? 0.3) + (i - (n - lift)) * 0.12 : undefined }))
  atiles(S, [...run("x", "x", o.x, "L", o.liftX), ...run("l", "1", o.l, "L", o.liftL), ...run("r", "1", o.r, "R", o.liftR)], { balance: { tilt: o.tilt ?? 0 } })
}
/** Take some off, then (once they have gone) the pans as they are left. */
const panLift = (from: Parameters<typeof pan>[0], to: Parameters<typeof pan>[0], wait = 1.5) => (S: Scene) => { pan(from)(S); later(S, wait, pan(to)) }

const BALANCE: Beat[] = [
  watch("bl-intro", "An equation says two things are equal, like a balance. Here $x + 3 = 7$.", S => { alone(S); pan({ x: 1, l: 3, r: 7 })(S); S.eqFn = () => row([atom("l0", "x + 3 = 7")]); look(S, ["eq"]) }, 5.4),
  watch("bl-one", "Take $3$ off one side only, and it tips over.", S => { alone(S); panLift({ x: 1, l: 3, r: 7, liftL: 3, at: 0.8 }, { x: 1, l: 0, r: 7, tilt: 1 }, 2)(S); S.eqFn = () => row([atom("l0", "x + 3 = 7")]); look(S, ["eq"]) }, 5),
  watch("bl-both", "Take $3$ off the other side too, and it balances again. So $x = 4$.", S => { alone(S); panLift({ x: 1, l: 0, r: 7, tilt: 1, liftR: 3, at: 0.8 }, { x: 1, l: 0, r: 4 }, 2)(S); S.eqFn = () => row([atom("l0", "x = 4")]); look(S, ["eq"]) }, 5.6),
  watch("bl-rule", "Whatever you do to one side, do the same to the other.", S => { alone(S); pan({ x: 1, l: 0, r: 4 })(S); S.eqFn = () => row([atom("l0", "x + 3 - 3 = 7 - 3")]); look(S, ["eq"]) }, 5),
  watch("bl-3x", "Here $3x = 12$.", S => { alone(S); pan({ x: 3, l: 0, r: 12 })(S); S.eqFn = () => row([atom("l0", "3x = 12")]); look(S, ["eq"]) }, 4.4),
  watch("bl-share", "Share both sides into $3$ equal groups. One $x$ balances $4$, so $x = 4$.", S => { alone(S); pan({ x: 3, l: 0, r: 12 })(S); S.eqFn = () => row([atom("l0", "3x = 12")]); look(S, ["eq"]); later(S, 1.4, S2 => { panLift({ x: 3, l: 0, r: 12, liftX: 2, liftR: 8 }, { x: 1, l: 0, r: 4 }, 1.9)(S2); S2.eqFn = () => row([atom("l0", "x = 12 \\div 3 = 4")]); eqSlow(S2.eq, 1.2, 0.2) }) }, 6),
]

// ── 2. Moving across ─────────────────────────────────────────────────────

const PLUS = ["$-5$", "$+5$", "$\\div 5$"]
const MOVES: Beat[] = [
  {
    id: "mv-why", say: "On paper there's a shortcut. A term moved across the $=$ does the opposite.",
    enter: S => {
      alone(S); const q = parseEq("x+3=7")
      S.vals.st = 0; S.eqFn = S2 => lineNode((S2.vals.st ?? 0) ? moved(q, "b") : q, "mw"); look(S, ["eq"])
      later(S, 1.2, S2 => { S2.eqLit = ["mwbc", "mwbs"] })
      later(S, 2.4, S2 => { S2.vals.st = 1; S2.eqLit = []; eqHop(S2.eq, ["mwbc", "mwbs"], 1.8, 0.2) })
    },
    cta: "", ctaAfter: 6,
  },
  watch("mv-same", "It's the same as taking $3$ off both sides, written in one step.", S => { alone(S); S.eqFn = () => lineNode(moved(parseEq("x+3=7"), "b"), "mw"); look(S, ["eq"]) }, 5),
  ...solve("m1", parseEq("x+5=12"), [
    { k: "cross", id: "b", text: "Solve $x + 5 = 12$. Drag the $+5$ over the $=$.", options: PLUS, answer: 0, notes: { 1: "Moving across does the opposite. Adding becomes taking away.", 2: "The $5$ is added, not multiplying." } },
    { k: "sum", side: "R", text: "Work out the right side." },
  ], {
    // the balance beside it: moving the 5 across takes 5 off both pans
    pic: (S, i, done) => (i === 0 ? (done ? panLift({ x: 1, l: 5, r: 12, liftL: 5, liftR: 5 }, { x: 1, l: 0, r: 7 }) : pan({ x: 1, l: 5, r: 12 }))(S) : pan({ x: 1, l: 0, r: 7 })(S)),
  }),
  {
    id: "mv-times", say: "A number multiplying $x$ moves across as a divide.",
    enter: S => {
      alone(S); const q = parseEq("4x=20")
      S.vals.st = 0; S.eqFn = S2 => lineNode((S2.vals.st ?? 0) ? divided(q) : q, "mt"); look(S, ["eq"])
      later(S, 1.2, S2 => { S2.eqLit = ["mtac"] })
      later(S, 2.4, S2 => { S2.vals.st = 1; S2.eqLit = []; eqHop(S2.eq, ["mtac"], 1.8, 0.2) })
    },
    cta: "", ctaAfter: 6,
  },
  ...solve("m2", parseEq("3x+4=10"), [
    { k: "cross", id: "b", text: "Solve $3x + 4 = 10$. First move the $+4$ across.", options: ["$-4$", "$+4$", "$\\div 4$"], answer: 0, notes: { 1: "Moving across does the opposite.", 2: "The $4$ is added, so it is taken away." } },
    { k: "sum", side: "R", text: "Work out the right side." },
    { k: "div", text: "The $3$ is multiplying $x$. Move it across.", options: ["$\\div 3$", "$-3$", "$\\times 3$"], answer: 0, notes: { 1: "The $3$ multiplies $x$. Multiplying becomes dividing.", 2: "Moving across does the opposite of multiplying." } },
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

// ── 3. Negative terms ────────────────────────────────────────────────────

const NEGS: Beat[] = [
  ...inQuestion("(c) Solve $5y + 3 = 1$.", [
    qIntro("x1-intro", S => { keys(S); S.eqFn = () => lineNode(parseEq("5y+3=1", "y"), "x1i"); look(S, ["eq"]) }),
    ...solve("x1", parseEq("5y+3=1", "y"), [
      { k: "cross", id: "b", text: "Move the $+3$ across.", options: ["$-3$", "$+3$", "$\\div 3$"], answer: 0 },
      { k: "sum", side: "R", text: "Work out the right side. It goes below zero.", slips: [{ v: "2", say: "$1 - 3$ goes below zero." }] },
      { k: "div", text: "The $5$ is multiplying $y$. Move it across.", options: ["$\\div 5$", "$-5$", "$\\times 5$"], answer: 0 },
      { k: "final", text: "So what is $y$? A decimal is fine.", slips: [{ v: "0.4", say: "$-2 \\div 5$ is negative." }, { v: "−2.5", say: "It is $-2$ divided by $5$, not $5$ divided by $-2$." }] },
    ]),
  ]),
  ...inQuestion("(a) Solve the equation $5 - 2x = 12$.", [
    qIntro("x2-intro", S => { keys(S); S.eqFn = () => lineNode(parseEq("5−2x=12"), "x2i"); look(S, ["eq"]) }),
    ...solve("x2", parseEq("5−2x=12"), [
      { k: "cross", id: "a", text: "Move the $5$ across. It is $+5$.", options: ["$-5$", "$+5$", "$\\div 5$"], answer: 0, notes: { 1: "The $5$ is positive, so it becomes $-5$." } },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "Now $x$ is multiplied by $-2$. Move the $-2$ across.", options: ["$\\div (-2)$", "$\\div 2$", "$+2$"], answer: 0, notes: { 1: "The minus goes with the $2$. Divide by $-2$.", 2: "The $-2$ multiplies $x$, so it divides." } },
      { k: "final", text: "So what is $x$?", slips: [{ v: "3.5", say: "$7 \\div (-2)$ is negative." }] },
    ]),
  ]),
]

// ── 4. x on both sides ───────────────────────────────────────────────────

const BOTH: Beat[] = [
  watch("mb-plan", "When $x$ is on both sides, move the $x$ terms to one side and the numbers to the other.", S => { alone(S); S.eqFn = () => lineNode(parseEq("6+8x=7−2x"), "mb"); S.boxes = [{ ids: ["mbbc", "mbbx"], col: "#00abfa", t0: S.time + 0.8 }, { ids: ["mbds", "mbdc", "mbdx"], col: "#00abfa", t0: S.time + 1.4 }]; look(S, ["eq"]) }, 6),
  ...inQuestion("Solve the equation $6 + 8x = 7 - 2x$.", [
    qIntro("x3-intro", S => { keys(S); S.eqFn = () => lineNode(parseEq("6+8x=7−2x"), "x3i"); look(S, ["eq"]) }),
    ...solve("x3", parseEq("6+8x=7−2x"), [
      { k: "cross", id: "d", text: "Move the $-2x$ to the left, with the other $x$ term.", options: ["$+2x$", "$-2x$", "$\\div 2x$"], answer: 0, notes: { 1: "Moving across does the opposite. $-2x$ becomes $+2x$." } },
      { k: "cross", id: "a", text: "Now move the $6$ to the right, with the other number.", options: ["$-6$", "$+6$", "$\\div 6$"], answer: 0 },
      { k: "sum", side: "L", text: "Put the $x$ terms together.", slips: [{ v: "6x", say: "It is $8x + 2x$." }] },
      { k: "sum", side: "R", text: "And work out the right side." },
      { k: "div", text: "Move the $10$ across.", options: ["$\\div 10$", "$-10$", "$\\times 10$"], answer: 0 },
      { k: "final", text: "So what is $x$?", slips: [{ v: "10", say: "It is $1$ divided by $10$, not $10$ divided by $1$." }] },
    ]),
  ]),
  ...inQuestion("(a) Solve the equation $9 - 5x = 2x - 12$.", [
    qIntro("x4-intro", S => { keys(S); S.eqFn = () => lineNode(parseEq("9−5x=2x−12"), "x4i"); look(S, ["eq"]) }),
    ...solve("x4", parseEq("9−5x=2x−12"), [
      { k: "cross", id: "b", text: "Move the $-5x$ to the right, with the $2x$.", options: ["$+5x$", "$-5x$", "$\\div 5x$"], answer: 0 },
      { k: "cross", id: "d", text: "Move the $-12$ to the left, with the $9$.", options: ["$+12$", "$-12$", "$\\div 12$"], answer: 0 },
      { k: "sum", side: "L", text: "Work out the left side." },
      { k: "sum", side: "R", text: "Put the $x$ terms together.", slips: [{ v: "−3x", say: "It is $2x + 5x$." }] },
      { k: "div", text: "Move the $7$ across.", options: ["$\\div 7$", "$-7$", "$\\times 7$"], answer: 0 },
      { k: "final", text: "So what is $x$?" },
    ]),
  ]),
]

// ── 5. Brackets ──────────────────────────────────────────────────────────

const BRACKETS: Beat[] = [
  ...inQuestion("(b) Solve $3(x - 4) + 5 = 7$.", [
    qIntro("x5-intro", S => { keys(S); S.eqFn = () => row([atom("l0", "3(x - 4) + 5 = 7")]); look(S, ["eq"]) }),
    askAlg("x5-exp", "First expand the bracket and simplify the left side.", S => { keys(S) }, {
      target: "3x−7", vars: ["x"], form: "simplified", mistakes: plus(expandMistakes("3", ["x", "−4"]), "5"), form2: (_S, box) => stack("w", row([atom("l0", "3(x - 4) + 5 = 7")]), row([box, op("eq", "="), atom("r7", "7")])),
      slips: [{ v: "3x−4+5", say: "The $3$ multiplies the $4$ as well." }, { v: "3x+1", say: "$3 \\times (-4)$ is $-12$, and $-12 + 5$ is $-7$." }],
      walk: [{ say: "$3(x - 4)$ is $3x - 12$.", tex: "3x - 12 + 5", show: S => { S.eqLit = ["l0"] } }, { say: "Then put the numbers together.", show: S => { S.eqLit = ["r7"] } }],
    }),
    ...solve("x5", parseEq("3x−7=7"), [
      { k: "cross", id: "b", text: "Move the $-7$ across.", options: ["$+7$", "$-7$", "$\\div 7$"], answer: 0 },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "Move the $3$ across.", options: ["$\\div 3$", "$-3$", "$\\times 3$"], answer: 0 },
      { k: "final", text: "So what is $x$? It doesn't divide exactly, so type it as a division.", say2: "Type it with the $\\div$ key." },
    ]),
  ]),
  ...inQuestion("Solve.\n$4(2x - 3) + 5(x + 5) = 20$", [
    qIntro("x6-intro", S => { keys(S); S.eqFn = () => row([atom("l0", "4(2x - 3) + 5(x + 5) = 20")]); look(S, ["eq"]) }),
    askAlg("x6-exp", "Expand both brackets and simplify the left side.", S => { keys(S) }, {
      target: "13x+13", vars: ["x"], form: "simplified", mistakes: [...plus(expandMistakes("4", ["2x", "−3"]), "5x+25"), ...plus(expandMistakes("5", ["x", "5"]), "8x−12")], form2: (_S, box) => stack("w", row([atom("l0", "4(2x - 3) + 5(x + 5) = 20")]), row([box, op("eq", "="), atom("r20", "20")])),
      slips: [{ v: "13x+2", say: "Each number outside multiplies both terms inside." }, { v: "10x+13", say: "$4 \\times 2x$ is $8x$, and $8x + 5x$ is $13x$." }],
      walk: [{ say: "The brackets give $8x - 12$ and $5x + 25$.", tex: "8x - 12 + 5x + 25", show: S => { S.eqLit = ["l0"] } }, { say: "Collect the like terms.", show: S => { S.eqLit = ["r20"] } }],
    }),
    ...solve("x6", parseEq("13x+13=20"), [
      { k: "cross", id: "b", text: "Move the $+13$ across.", options: ["$-13$", "$+13$", "$\\div 13$"], answer: 0 },
      { k: "sum", side: "R", text: "Work out the right side." },
      { k: "div", text: "Move the $13$ that multiplies $x$ across.", options: ["$\\div 13$", "$-13$", "$\\times 13$"], answer: 0 },
      { k: "final", text: "So what is $x$? Type it as a division.", say2: "Type it with the $\\div$ key." },
    ]),
  ]),
  ...inQuestion("(b) Solve $3x = 1 - 5(x + 4)$.", [
    qIntro("x7-intro", S => { keys(S); S.eqFn = () => row([atom("l0", "3x = 1 - 5(x + 4)")]); look(S, ["eq"]) }),
    askAlg("x7-exp", "Expand the bracket and simplify the right side. The $-5$ multiplies both terms.", S => { keys(S) }, {
      target: "−5x−19", vars: ["x"], form: "simplified", mistakes: plus(expandMistakes("−5", ["x", "4"]), "1"), form2: (_S, box) => stack("w", row([atom("l0", "3x = 1 - 5(x + 4)")]), row([atom("l3", "3x"), op("eq", "="), box])),
      slips: [{ v: "−5x+21", say: "$-5 \\times 4$ is $-20$." }, { v: "−5x+5", say: "$-5 \\times 4$ is $-20$, and $1 - 20$ is $-19$." }],
      walk: [{ say: "$-5(x + 4)$ is $-5x - 20$.", tex: "1 - 5x - 20", show: S => { S.eqLit = ["l0"] } }, { say: "Then put the numbers together.", show: S => { S.eqLit = ["l3"] } }],
    }),
    ...solve("x7", parseEq("3x=−5x−19"), [
      { k: "cross", id: "b", text: "Move the $-5x$ to the left, with the $3x$.", options: ["$+5x$", "$-5x$", "$\\div 5x$"], answer: 0 },
      { k: "sum", side: "L", text: "Put the $x$ terms together." },
      { k: "div", text: "Move the $8$ across.", options: ["$\\div 8$", "$-8$", "$\\times 8$"], answer: 0 },
      { k: "final", text: "So what is $x$?", slips: [{ v: "2.375", say: "$-19 \\div 8$ is negative." }] },
    ]),
  ]),
]

// ── 6. A formula ─────────────────────────────────────────────────────────

const FORMULA: Beat[] = [
  ...inQuestion("(a) $A = 3p + q$\nFind $q$ when $A = 23$ and $p = 5$.", [
    qIntro("x8-intro", S => { keys(S); S.eqFn = () => row([atom("l0", "A = 3p + q")]); look(S, ["eq"]) }),
    watch("x8-put", "Put in what you know. Then it is an equation to solve.", S => {
      keys(S); S.vals.st = 0
      S.eqFn = S2 => ((S2.vals.st ?? 0) ? row([atom("fa", "23", { col: YELLOW }), op("eq", "="), atom("f3", "3"), op("fx", "\\times"), atom("fp", "5", { col: YELLOW }), op("fpl", "+"), atom("fq", "q")]) : row([atom("fA", "A"), op("eq", "="), atom("f3", "3"), atom("fpp", "p"), op("fpl", "+"), atom("fq", "q")]))
      look(S, ["eq"]); later(S, 1.2, S2 => { S2.vals.st = 1; eqSlow(S2.eq, 1.6, 0.2) })
    }, 5.4),
    ...solve("x8", parseEq("23=15+q", "q"), [
      { k: "cross", id: "b", text: "$3 \\times 5$ is $15$. Move the $15$ across.", options: ["$-15$", "$+15$", "$\\div 15$"], answer: 0 },
      { k: "sum", side: "L", text: "So what is $q$?" },
    ]),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to solve an equation.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Expand any brackets first.",
          "Move the $x$ terms to one side and the numbers to the other. Moving across does the opposite.",
          "Put the like terms together.",
          "The number multiplying $x$ moves across as a divide.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BALANCE, ...MOVES, ...NEGS, ...BOTH, ...BRACKETS, ...FORMULA, ...END]

const PARTS: [string, string][] = [
  ["bl-intro", "Keeping it balanced"],
  ["mv-why", "Moving across"],
  ["x1-intro", "Negative terms"],
  ["mb-plan", "x on both sides"],
  ["x5-intro", "Brackets first"],
  ["x8-intro", "Using a formula"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
