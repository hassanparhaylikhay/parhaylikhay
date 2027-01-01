/**
 * Probabilities add up to 1 (8.1, the second lesson of Unit 8), on the number
 * board with a bag of counters and a bar that is 1 long.
 *
 * The counters come out of the bag and stand in a line. The blue ones are 3/10
 * of it, the pink ones are 7/10, and the line is all of them, so the two make
 * 1. The line becomes a bar, and the bar does the rest: what is not blue is the
 * rest of the bar, a missing probability is the part that is still empty, and
 * a number of counters is a part of the bar filled with counters.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s21_12 Q7 → 0.13; s25_13 Q10 → 0.3; w20_11 Q7(b) → 11/20; s21_11 Q11(a) →
 * 97/100; s22_21 Q7(a)(i) → 0.22; s15_12 Q4 → 11; s17_11 Q9 → 16, 80.
 *
 * Colours: each part has the colour it is about; a part not known yet is empty.
 */

import { applyParts } from "../chapter"
import { atom, op, row } from "../equation"
import { type Scene, BLUE, CHALK, GREEN, ORANGE, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, solve, tracked } from "./open-kit"
import { workKind } from "./openwork"
import { fillTable, inTable, keys, pic, pullBars, speak } from "./stat-kit"
import { type DCell, dtable } from "./dtable"
import { type Bag, type Part, type WholeO, P, askP, bag, crowd, gripV, whole } from "./chance"

/** A picture with nothing to type. */
const on = (f: (S: Scene) => void) => (S: Scene) => { pic(S); f(S) }
/** A picture with the keypad and a line to type on. */
const typing = (f: (S: Scene) => void) => (S: Scene) => { keys(S); f(S) }
/** A picture with a line of working under it. */
const lined = (f: (S: Scene) => void) => (S: Scene) => { resetBeat(S); room(S, false, 2.4); f(S) }
const both = (...fs: ((S: Scene) => void)[]) => (S: Scene) => fs.forEach(f => f(S))

// ── 1. all of them together ──────────────────────────────────────────────

const BAG: Bag = { id: "line", n: [[BLUE, 3], [PINK, 7]] }
const TEN = [...Array(3).fill(BLUE), ...Array(7).fill(PINK)] as string[]
const M_BLUE = { from: 0, to: 0.3, tex: "\\dfrac{3}{10}", col: BLUE }, M_PINK = { from: 0.3, to: 1, tex: "\\dfrac{7}{10}", col: PINK }
/** The ten counters in a line, with the parts that have been worked out measured. */
const line = (k: 0 | 1 | 2 | 3) => whole([{ id: "blue", v: 0.3, col: BLUE, fill: 0.14 }, { id: "pink", v: 0.7, col: PINK, fill: 0.14 }], { dots: { cols: TEN, dur: 1.2 }, levels: 2, over: k === 0 ? [] : k === 1 ? [M_BLUE] : [M_BLUE, M_PINK], one: k === 3 })
const TOGETHER: Beat[] = [
  watch("w-look", "This bag has $3$ blue counters and $7$ pink counters.", on(bag(BAG)), 3.6),
  watch("w-line", "Let's take them all out and put them in a line.", on(line(0)), 4),
  askP("w-blue", "What is the probability of getting blue?", typing(line(0)), {
    answer: [3, 10], lead: P("blue"), slips: [{ v: "3÷7", say: "The bottom is all the counters, not just the pink ones." }, { v: "7÷10", say: "That is the probability of pink." }], other: "Count the blue counters, and put that over all the counters.",
    walk: [{ say: "Count the blue counters for the top." }, { say: "Count all the counters for the bottom." }], then: line(1),
  }),
  askP("w-pink", "And what is the probability of getting pink?", typing(line(1)), {
    answer: [7, 10], lead: P("pink"), slips: [{ v: "7÷3", say: "The bottom is all the counters, not just the blue ones." }, { v: "3÷10", say: "That is the probability of blue." }], other: "Count the pink counters, and put that over all the counters.",
    walk: [{ say: "Count the pink counters for the top." }, { say: "Count all the counters for the bottom." }], then: line(2),
  }),
  askP("w-sum", "Now add the two probabilities together.", typing(line(2)), {
    answer: [10, 10], lead: "\\dfrac{3}{10} + \\dfrac{7}{10}", slips: [{ v: "10÷20", say: "Add the tops, but keep the bottom as $10$." }], other: "They are both tenths. So add the tops, and keep the $10$.",
    walk: [{ say: "Both fractions have $10$ on the bottom, so the bottom stays $10$." }, { say: "Add the tops: $3 + 7$." }],
    then: S => { line(3)(S); speak(S, "They make $1$, because every counter in the bag is blue or pink.") }, wait: 5000,
  }),
  watch("w-one", "So the probabilities of everything that can happen always *add up* to $1$.", on(whole([{ id: "blue", v: 0.3, col: BLUE, name: "blue", tex: "\\dfrac{3}{10}" }, { id: "pink", v: 0.7, col: PINK, name: "pink", tex: "\\dfrac{7}{10}" }], { levels: 2, one: true })), 5.4),
]

// ── 2. when it doesn't happen ────────────────────────────────────────────

/** A bar in two parts: it happens (blue), or it doesn't. `rest` is what is written in the second part. */
const two = (v: number, a: string, b: string, o: { tex?: string; rest?: string; lit?: boolean; cells?: number; grip?: boolean } = {}) =>
  whole([{ id: "yes", v, col: BLUE, name: a, tex: o.tex ?? String(v) }, { id: "no", v: Number((1 - v).toFixed(6)), name: b, tex: o.rest, lit: o.lit }], { one: true, cells: o.cells, ...(o.grip ? { grip: v } : {}) })
const RULE = (what: string) => row([atom("rl", P(`no ${what}`)), op("re", "="), atom("r1", "1"), op("rm", "−"), atom("rr", P(what), { col: BLUE })])
const NOT: Beat[] = [
  pullBars("n-pull", "This bar is $1$ long too. Pull the mark until the probability of rain is $0.6$.", pic, {
    want: [6], draw: (S, hs, k) => two(gripV(hs[0]), "rain", "no rain", { grip: k !== null })(S),
    why: v => (v < 6 ? `It is only $${gripV(v)}$ now. Pull it further along.` : `That is $${gripV(v)}$, so it is too far.`), walk: [{ say: "Stop when the blue part says $0.6$." }], wait: 1800,
  }),
  askP("n-rest", "The rest of the bar is the probability of no rain. What is it?", typing(two(0.6, "rain", "no rain", { lit: true })), {
    answer: [0.4, 1], dec: true, lead: P("no rain"), slips: [{ v: "0.6", say: "That is the probability of rain. How much of the bar is left?" }, { v: "0.5", say: "$0.6 + 0.5$ is more than $1$." }], other: "The whole bar is $1$, and $0.6$ of it is rain. How much is left?",
    walk: [{ say: "The whole bar is $1$ long." }, { say: "$0.6$ of it is blue. Take that away from $1$." }],
    then: S => { two(0.6, "rain", "no rain", { rest: "0.4" })(S); speak(S, "It rains or it doesn't rain. So the two parts make $1$ together.") }, wait: 4600,
  }),
  askP("n-sunday", "The probability of rain on Sunday is $0.85$. What is the probability of no rain?", typing(two(0.85, "rain", "no rain", { lit: true })), {
    answer: [0.15, 1], dec: true, lead: P("no rain"), slips: [{ v: "0.25", say: "$0.85 + 0.25$ is $1.1$, and that is too much." }, { v: "0.85", say: "That is the probability of rain." }, { v: "1.85", say: "You added $0.85$ to $1$. Take it away instead." }], other: "Take $0.85$ away from $1$.",
    walk: [{ say: "The two parts make $1$ together." }, { say: "Think of $1$ as $1.00$, and take $0.85$ away." }],
    then: two(0.85, "rain", "no rain", { rest: "0.15" }),
  }),
  watch("n-rule", "The probability that something *doesn't* happen is $1$ minus the probability that it does.", S => {
    lined(two(0.85, "rain", "no rain", { rest: "0.15" }))(S)
    let k = 0
    S.eqFn = () => (k ? row([atom("rl", P("no rain")), op("re", "="), atom("r1", "1"), op("rm", "−"), atom("rn", "0.85", { col: BLUE }), op("re2", "="), atom("ra", "0.15")]) : RULE("rain"))
    S.timers.push({ at: S.time + 4, fn: () => { k = 1 } })
  }, 7.6),
  askP("n-frac", "The probability that Ali wins is $\\frac{3}{8}$. What is the probability that Ali doesn't win?", typing(two(3 / 8, "wins", "doesn't win", { tex: "\\dfrac{3}{8}", cells: 8, lit: true })), {
    answer: [5, 8], lead: P("doesn't win"), slips: [{ v: "3÷8", say: "That is the probability that Ali wins." }, { v: "5÷3", say: "The bottom is all $8$ parts of the bar." }], other: "The bar has $8$ equal parts. How many of them are not blue?",
    walk: [{ say: "The whole bar is $\\frac{8}{8}$." }, { say: "Take away the $3$ blue parts." }],
    then: two(3 / 8, "wins", "doesn't win", { tex: "\\dfrac{3}{8}", rest: "\\dfrac{5}{8}", cells: 8 }),
  }),
  askP("n-bus", "The probability that a bus is late is $35\\%$. What is the probability that it isn't late?", typing(two(0.35, "late", "not late", { tex: "35\\%", lit: true })), {
    answer: [0.65, 1], dec: true, lead: P("not late"), slips: [{ v: "0.35", say: "That is the probability that it is late." }, { v: "0.75", say: "$35\\% + 75\\%$ is $110\\%$, and that is too much." }], other: "The whole bar is $100\\%$. Take $35\\%$ away.",
    walk: [{ say: "The whole bar is $1$, and that is $100\\%$." }, { say: "Take $35\\%$ away from $100\\%$." }],
    then: S => { two(0.35, "late", "not late", { tex: "35\\%", rest: "65\\%" })(S); speak(S, "Yes. $1$ is the same as $100\\%$, and $100\\% - 35\\% = 65\\%$.") }, wait: 4200,
  }),
  watch("n-dash", "There is a short way to write this. $P(A')$ means that $A$ *doesn't* happen.", S => {
    lined(two(0.7, "$A$", "$A'$", { tex: "P(A)", rest: "P(A')" }))(S)
    S.eqFn = () => row([atom("rl", "P(A')"), op("re", "="), atom("r1", "1"), op("rm", "−"), atom("rr", "P(A)", { col: BLUE })])
  }, 6.4),
  askP("n-prime", "If $P(B) = 0.8$, what is $P(B')$?", typing(two(0.8, "$B$", "$B'$", { lit: true })), {
    answer: [0.2, 1], dec: true, lead: "P(B')", slips: [{ v: "0.8", say: "That is $P(B)$. The dash means that $B$ doesn't happen." }, { v: "1.8", say: "You added. Take $0.8$ away from $1$." }], other: "The dash means that $B$ doesn't happen. So take $0.8$ away from $1$.",
    walk: [{ say: "$P(B')$ is the probability that $B$ doesn't happen." }, { say: "Take $0.8$ away from $1$." }], then: two(0.8, "$B$", "$B'$", { rest: "0.2" }),
  }),
]

// ── 3. one is missing ────────────────────────────────────────────────────

/** A colour and its probability (null: not known yet). */
type Of = [name: string, v: number | null, col: string]
/** The table as a paper prints it: the colours along the top, their probabilities under them. */
const table = (of: Of[], o: { head?: string; set?: Record<number, DCell> } = {}) => (S: Scene) => {
  dtable(S, { heads: [{ id: "c", head: o.head ?? "Colour" }, { id: "p", head: "Probability" }], across: true, rows: of.map(([n, v], i) => ({ id: `c${i}`, cells: [{ tex: n, phrase: true }, o.set?.[i] ?? (v === null ? null : String(v))] })) })
}
/** The same as a bar: the parts that are known, and the rest of it empty. */
const barOf = (of: Of[], o: WholeO = {}) => {
  const known = of.filter(q => q[1] !== null), left = Number((1 - known.reduce((a, q) => a + q[1]!, 0)).toFixed(6)), blank = of.filter(q => q[1] === null)
  const parts: Part[] = [...known.map(([n, v, col]) => ({ id: n, v: v!, col, name: n.toLowerCase(), tex: String(v) })), ...(blank.length ? [{ id: blank[0][0], v: left, name: blank.map(q => q[0].toLowerCase()).join(" and "), tex: "?" }] : [])]
  return whole(parts, { one: true, ...o })
}
const T3: Of[] = [["Blue", 0.5, BLUE], ["Pink", 0.2, PINK], ["Orange", null, ORANGE]], T3all: Of[] = [T3[0], T3[1], ["Orange", 0.3, ORANGE]]
const T4: Of[] = [["Blue", 0.28, BLUE], ["Pink", 0.15, PINK], ["Orange", null, ORANGE], ["Yellow", 0.32, YELLOW]], T4all = T4.map((q): Of => (q[1] === null ? [q[0], 0.25, q[2]] : q))
const TT: Of[] = [["Blue", null, BLUE], ["Pink", 0.2, PINK], ["Orange", null, ORANGE], ["Yellow", 0.1, YELLOW]], TTall = TT.map((q): Of => (q[1] === null ? [q[0], 0.35, q[2]] : q))
const MISSING: Beat[] = [
  watch("m-look", "A spinner can stop on blue, pink or orange. One probability is missing.", on(both(table(T3, { set: { 2: { tex: "?", state: "ask" } } }), barOf(T3))), 5.4),
  askP("m-add", "First add up the two probabilities you know.", typing(both(table(T3), barOf(T3))), {
    answer: [0.7, 1], dec: true, lead: "0.5 + 0.2", slips: [{ v: "0.52", say: "Line up the points. Both numbers are tenths." }], other: "Add the tenths: $5 + 2$.", walk: [{ say: "$0.5$ is $5$ tenths, and $0.2$ is $2$ tenths." }],
    then: S => barOf(T3, { one: false, levels: 1, over: [{ from: 0, to: 0.7, tex: "0.7" }] })(S), wait: 2800,
  }),
  fillTable("m-fill", "Now find the probability of orange, and type it in the table.", S => { inTable(S); table(T3)(S); barOf(T3)(S) }, {
    at: ["c2:p"], want: [0.3], why: (_S, [v]) => (v === 0.7 ? "That is blue and pink together. How much is left to make $1$?" : v > 1 ? "A probability is never more than $1$." : "All three should add up to $1$. Do they?"),
    walk: [{ say: "All the probabilities add up to $1$." }, { say: "Blue and pink make $0.7$. Take that away from $1$." }],
    then: S => { barOf(T3all)(S); speak(S, "Yes. $0.5 + 0.2 + 0.3 = 1$, and the bar is full.") }, wait: 3800,
  }),
  fillTable("m-four", "This spinner has four colours. Find the probability that is missing.", S => { inTable(S); table(T4)(S); barOf(T4)(S) }, {
    at: ["c2:p"], want: [0.25], why: (_S, [v]) => (v === 0.75 ? "That is the other three together. How much is left to make $1$?" : v > 1 ? "A probability is never more than $1$." : Math.abs(v - 0.35) < 1e-9 ? "Check your taking away. $0.75 + 0.35$ is $1.1$." : "Add up the other three, and take that away from $1$."),
    walk: [{ say: "Add up the three you know: $0.28 + 0.15 + 0.32$." }, { say: "Take that away from $1$." }], then: S => barOf(T4all)(S), wait: 3000,
  }),
  askP("m-two", "Blue and orange have the same probability here. How much is left for both of them?", typing(both(table(TT), barOf(TT))), {
    answer: [0.7, 1], dec: true, lead: P("blue or orange"), slips: [{ v: "0.3", say: "That is pink and yellow together. How much is left to make $1$?" }, { v: "0.35", say: "That is for one of them. How much is it for both?" }], other: "Add pink and yellow, and take that away from $1$.",
    walk: [{ say: "Pink and yellow make $0.2 + 0.1 = 0.3$." }, { say: "Take that away from $1$." }], then: S => barOf(TT, { one: false, levels: 1, over: [{ from: 0.3, to: 1, tex: "0.7" }] })(S), wait: 2800,
  }),
  fillTable("m-share", "They are the same, so share $0.7$ equally between them.", S => { inTable(S); table(TT)(S); barOf(TT, { one: false, levels: 1, over: [{ from: 0.3, to: 1, tex: "0.7" }] })(S) }, {
    at: ["c0:p", "c2:p"], want: [0.35, 0.35], why: (_S, vals, i) => (vals[i] === 0.7 ? "$0.7$ is for both of them together. Halve it." : "Blue and orange are the same, and together they make $0.7$."),
    walk: [{ say: "Halve $0.7$." }, { say: "Half of $0.70$ is $0.35$. Type it for blue, and then for orange." }], then: S => barOf(TTall)(S), wait: 3000,
  }),
]

// ── 4. how many counters ─────────────────────────────────────────────────

const GREY = "#6f6d66"
/** Twenty counters in two lines of ten: `n` lines have their blue ones shown. */
const tens = (n: number) => crowd(20, 10, i => (Math.floor(i / 10) < n && i % 10 < 4 ? BLUE : undefined))
/** A bar in ten parts with `per` counters in each part that is filled in. */
const filled = (col: string, tenths: number, per: number, o: { all?: boolean; id?: string; name: string } ) => whole([{ id: `${o.id ?? "f"}a`, v: tenths / 10, col, fill: 0.16, name: o.name }, { id: `${o.id ?? "f"}b`, v: 1 - tenths / 10 }], {
  cells: 10, one: true, dots: { id: `${o.id ?? "f"}k`, per, cols: Array.from({ length: (o.all ? 10 : tenths) * per }, (_, i) => (i < tenths * per ? col : GREY)) },
})
const HIDDEN: Bag = { id: "hidden", n: [[GREY, 20]] }, THIRTY5: Bag = { id: "35", n: [[GREY, 35]], per: 7 }, SHOWN35: Bag = { id: "35", n: [[PINK, 14], [GREY, 21]], per: 7 }
const HOW_MANY: Beat[] = [
  watch("h-look", "There are $20$ counters in this bag. The probability of getting blue is $0.4$.", on(bag(HIDDEN)), 5),
  watch("h-ten", "$0.4$ is $\\frac{4}{10}$. So $4$ out of every $10$ counters are blue.", S => { pic(S); tens(0)(S); S.timers.push({ at: S.time + 2.4, fn: tens(1) }) }, 6),
  ask("h-ask", "So how many of the $20$ counters are blue?", typing(tens(1)), {
    answer: 8, form: (_S, box) => row([atom("hl", "\\text{blue counters}"), op("he", "="), box]), calc: true, slips: [{ v: "4", say: "That is only in the first $10$. There are $20$ counters." }, { v: "12", say: "Those are the ones that are not blue." }], other: "$4$ out of every $10$ are blue. How many tens are there?",
    walk: [{ say: "There are two tens in $20$." }, { say: "Each ten has $4$ blue counters." }], then: tens(2), wait: 3000,
  }),
  watch("h-mul", "That is the same as $0.4 \\times 20$. So *multiply* the probability by how many counters there are.", S => {
    lined(tens(2))(S)
    S.eqFn = () => row([atom("a", "0.4"), op("x", "×"), atom("b", "20"), op("e", "="), atom("c", "8", { col: BLUE })])
  }, 6.4),
  ask("h-do", "This bag has $35$ counters, and the probability of getting pink is $\\frac{2}{5}$. How many are pink?", typing(bag(THIRTY5)), {
    answer: 14, form: (_S, box) => row([atom("hl", "\\text{pink counters}"), op("he", "="), box]), calc: true, slips: [{ v: "7", say: "That is $\\frac{1}{5}$ of $35$. We want $\\frac{2}{5}$." }, { v: "21", say: "Those are the ones that are not pink." }, { v: "87.5", say: "That is more than the whole bag. Multiply by $\\frac{2}{5}$." }], other: "Work out $\\frac{2}{5}$ of $35$.",
    walk: [{ say: "Divide $35$ by $5$ to get one fifth." }, { say: "We want two of those fifths, so multiply by $2$." }], then: bag(SHOWN35), wait: 3200,
  }),
  watch("r-look", "This time there are $6$ blue counters, and the probability of blue is $0.3$.", on(filled(BLUE, 3, 2, { name: "blue" })), 6),
  ask("r-part", "$3$ of the $10$ parts are blue. How many counters are in each part?", typing(filled(BLUE, 3, 2, { name: "blue" })), {
    answer: 2, form: (_S, box) => row([atom("hl", "\\text{in each part}"), op("he", "="), box]), calc: true, slips: [{ v: "6", say: "That is in all $3$ blue parts together." }, { v: "3", say: "$3$ is the number of blue parts. How many counters are in one of them?" }], other: "Share the $6$ counters between the $3$ blue parts.",
    walk: [{ say: "$6$ counters fill $3$ parts." }, { say: "Work out $6 \\div 3$." }], wait: 2400,
  }),
  ask("r-all", "Every part has the same number of counters. So how many are in the whole bag?", typing(filled(BLUE, 3, 2, { name: "blue" })), {
    answer: 20, form: (_S, box) => row([atom("hl", "\\text{all the counters}"), op("he", "="), box]), calc: true, slips: [{ v: "14", say: "Those are the ones that are not blue. Count all $10$ parts." }, { v: "12", say: "There are $10$ parts, with $2$ in each." }], other: "There are $10$ parts, with $2$ counters in each.",
    walk: [{ say: "The whole bag is all $10$ parts." }, { say: "Each part has $2$ counters. Work out $10 \\times 2$." }], then: filled(BLUE, 3, 2, { name: "blue", all: true }), wait: 3400,
  }),
  watch("r-div", "That is the same as $6 \\div 0.3$. So to get the total, *divide* by the probability.", S => {
    lined(filled(BLUE, 3, 2, { name: "blue", all: true }))(S)
    S.eqFn = () => row([atom("a", "6", { col: BLUE }), op("x", "÷"), atom("b", "0.3"), op("e", "="), atom("c", "20")])
  }, 6.4),
  ask("r-do", "Here $12$ counters are pink, and the probability of pink is $0.4$. How many are there altogether?", typing(filled(PINK, 4, 3, { name: "pink", id: "g" })), {
    answer: 30, form: (_S, box) => row([atom("hl", "\\text{all the counters}"), op("he", "="), box]), calc: true, dec: true, slips: [{ v: "4.8", say: "That is fewer than the $12$ pink ones, so you should divide, not multiply." }, { v: "3", say: "That is how many are in one part. There are $10$ parts." }, { v: "18", say: "Those are the ones that are not pink." }], other: "Divide $12$ by the probability of pink.",
    walk: [{ say: "The $12$ pink counters fill $4$ parts, so there are $3$ in each part." }, { say: "There are $10$ parts altogether." }], then: filled(PINK, 4, 3, { name: "pink", id: "g", all: true }), wait: 3400,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1: Of[] = [["Red", 0.15, PINK], ["Green", 0.3, GREEN], ["Blue", null, BLUE], ["Yellow", 0.42, YELLOW]], X1all = X1.map((q): Of => (q[1] === null ? [q[0], 0.13, q[2]] : q))
const X2: Of[] = [["Red", 0.35, PINK], ["Green", 0.2, GREEN], ["Yellow", 0.15, YELLOW], ["Blue", 0.4, BLUE]], X2off: Of[] = [...X2.slice(0, 3), ["Blue", null, BLUE]], X2all: Of[] = [...X2.slice(0, 3), ["Blue", 0.3, BLUE]]
const X5: Of[] = [["Car", 0.12, PINK], ["Bus", 0.4, ORANGE], ["Train", 0.26, YELLOW], ["Bike", null, BLUE]]
/** Its table, with p where the paper has it, or found. */
const travel = (p: DCell) => table(X5, { head: "Means of transport", set: { 1: { tex: "0.40" }, 3: p } })
/** 60 counters, 12 to a line: red and blue come up as they are found. */
const sixty = (k: 0 | 1 | 2 | 3) => crowd(60, 12, i => (i < 24 ? (k >= 1 ? PINK : undefined) : i < 49 ? (k >= 2 ? BLUE : undefined) : k >= 3 ? YELLOW : undefined))
/** The pegs as a bar: red, and then blue. */
const pegs = (red: number, a?: string, b?: string, o: { one?: string } = {}) => whole([{ id: "red", v: red, col: PINK, name: "red", tex: a }, { id: "blue", v: Number((1 - red).toFixed(6)), col: BLUE, name: "blue", tex: b }], { levels: 1, over: o.one ? [{ from: 0, to: 1, tex: o.one }] : [] })
const pegLine = (what: string) => (_S: Scene, box: Parameters<NonNullable<Parameters<typeof ask>[3]["form"]>>[1]) => row([atom("pg", `\\text{${what}}`), op("pe", "="), box])

const EXAM: Beat[] = [
  // s21_12 Q7
  ...inQuestion("7 A bag contains coloured counters.\nA counter is taken from the bag at random.\nThe table shows the probabilities of taking a counter of each colour.\nComplete the table.", [
    qIntro("x1-intro", on(table(X1)), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    askP("x1-sum", "Three of the probabilities are there. Add them up.", typing(table(X1)), {
      answer: [0.87, 1], dec: true, lead: "0.15 + 0.3 + 0.42", slips: [{ v: "0.6", say: "$0.3$ is $0.30$, so it adds $30$ hundredths, not $3$." }, { v: "0.45", say: "That is the first two. Add $0.42$ as well." }, { v: "0.57", say: "You left out the $0.3$." }], other: "Write $0.3$ as $0.30$. Then add the three numbers.",
      walk: [{ say: "$0.3$ is the same as $0.30$." }, { say: "$0.15 + 0.30 = 0.45$. Now add $0.42$." }],
    }),
    fillTable("x1-fill", "So what is the probability of blue? Type it in the table.", S => { inTable(S); table(X1)(S) }, {
      at: ["c2:p"], want: [0.13], why: (_S, [v]) => (v === 0.87 ? "That is the other three together. How much is left to make $1$?" : Math.abs(v - 0.23) < 1e-9 ? "Check your taking away. $0.87 + 0.23$ is $1.1$." : "All four should add up to $1$. Take $0.87$ away from $1$."),
      walk: [{ say: "All four probabilities add up to $1$." }, { say: "Take $0.87$ away from $1$." }], then: S => barOf(X1all)(S), wait: 3200,
    }),
  ], { short: "The table shows the probabilities of taking a counter of each colour. Complete the table." }),
  // s25_13 Q10
  ...inQuestion("10 A spinner can land on red, green, yellow or blue.\nThe table shows the probability of each outcome.\n(a) One of the values in the table is incorrect.\nExplain how you know this.\n(b) The probability of the spinner landing on blue is incorrect.\nWork out the correct probability of the spinner landing on blue.", [
    qIntro("x2-intro", on(table(X2)), { say: "We'll do this one together too.", after: 8 }),
    askP("x2-sum", "Part (a). Add up all four probabilities.", typing(table(X2)), {
      answer: [1.1, 1], dec: true, lead: "0.35 + 0.2 + 0.15 + 0.4", slips: [{ v: "1", say: "Add them again. It isn't exactly $1$." }, { v: "0.7", say: "That is the first three. Add $0.4$ as well." }], other: "Add them two at a time: $0.35 + 0.2$ first.",
      walk: [{ say: "$0.35 + 0.15 = 0.5$." }, { say: "$0.2 + 0.4 = 0.6$. Now add the two answers." }],
    }),
    pickBeat("x2-a", "So how do you know that one value is wrong?", on(table(X2)), {
      options: ["The four values are all different", "They add up to more than $1$", "One of them is $0.15$"], answer: 1, notes: { 0: "They don't have to be the same. What do they add up to?", 2: "A probability can be as small as $0.15$. What do all four add up to?" },
      rightNote: "Yes. They add up to $1.1$, and probabilities always add up to $1$.", after: 4600,
    }),
    askP("x2-b", "Part (b). The other three are right. So what should blue be?", typing(table(X2off)), {
      answer: [0.3, 1], dec: true, lead: P("blue"), slips: [{ v: "0.7", say: "That is the other three together. How much is left to make $1$?" }, { v: "0.4", say: "That is the wrong one from the table." }, { v: "0.1", say: "That is how much too big it was. So what should it be?" }, { v: "0.5", say: "Check that all four add up to $1$." }], other: "Add up the other three, and take that away from $1$.",
      walk: [{ say: "Red, green and yellow make $0.35 + 0.2 + 0.15 = 0.7$." }, { say: "Take that away from $1$." }], then: S => { table(X2all, { set: { 3: { tex: "0.3", state: "ok" } } })(S) }, wait: 3200,
    }),
  ], { short: "(a) One of the values in the table is incorrect. Explain how you know this.\n(b) Work out the correct probability of landing on blue.", shorts: { "x2-b": "(b) Work out the correct probability of the spinner landing on blue." } }),
  // w20_11 Q7(b)
  ...inQuestion("7 (b) A student is chosen, at random, from a different class.\nThe probability that this student received five emails is $\\frac{9}{20}$.\nWrite down the probability that this student did *not* receive five emails.", [
    ...tracked("“not”", [askP("x3-b", "Now you try some on your own.", typing(two(0.45, "five emails", "not five", { tex: "\\dfrac{9}{20}", cells: 20 })), {
      answer: [11, 20], lead: P("not five"), slips: [{ v: "9÷20", say: "That is the probability of five emails. We want the rest of the bar." }, { v: "11÷9", say: "The bottom stays $20$." }], other: "The two probabilities add up to $1$, and that is $\\frac{20}{20}$.",
      walk: [{ say: "The whole bar is $\\frac{20}{20}$." }, { say: "Take $\\frac{9}{20}$ away." }], then: two(0.45, "five emails", "not five", { tex: "\\dfrac{9}{20}", rest: "\\dfrac{11}{20}", cells: 20 }),
    })]),
  ], { short: "The probability that this student received five emails is $\\frac{9}{20}$. Write down the probability that this student did *not* receive five emails." }),
  // s21_11 Q11(a)
  ...inQuestion("11 In a survey, $3$ out of every $100$ women were taller than $1.9$ m.\n(a) One of these $100$ women is picked at random.\nCalculate the probability that she is *not* taller than $1.9$ m.", [
    ...tracked("“not”", [askP("x4-a", "Part (a). Find the probability she is *not* over $1.9$ m.", typing(crowd(100, 20, i => (i < 3 ? PINK : undefined))), {
      answer: [97, 100], lead: P("not taller"), slips: [{ v: "3÷100", say: "That is the probability that she is taller." }, { v: "3÷97", say: "The bottom is all $100$ women." }], other: "How many of the $100$ women are not taller than $1.9$ m?",
      walk: [{ say: "$3$ of the $100$ women are taller, so the rest are not." }, { say: "Work out $100 - 3$, and put that over $100$." }], then: crowd(100, 20, i => (i < 3 ? undefined : BLUE)),
    })]),
  ]),
  // s22_21 Q7(a)(i)
  ...inQuestion("7 (a) Yasir travels to work either by car, bus, train or bike.\nThe probabilities of using these means of transport on any work day are shown in the table.\n(i) Find $p$.", [
    ...tracked("a missing probability", [askP("x5-i", "Find $p$.", typing(travel({ tex: "p" })), {
      answer: [0.22, 1], dec: true, lead: "p", slips: [{ v: "0.78", say: "That is the other three together. How much is left to make $1$?" }, { v: "0.32", say: "Check your taking away. $0.78 + 0.32$ is $1.1$." }], other: "All four add up to $1$. So add up the other three first.",
      walk: [{ say: "Add up $0.12$, $0.40$ and $0.26$." }, { say: "Take that away from $1$." }], then: travel({ tex: "0.22", state: "ok" }),
    })]),
  ], { short: "(a) The probabilities of using these means of transport are shown in the table.\n(i) Find $p$." }),
  // s15_12 Q4
  ...inQuestion("4 A bag contains red counters, blue counters and yellow counters.\nThere are $60$ counters in the bag.\nThe probability that a counter taken at random from the bag is red is $\\frac{2}{5}$.\nThe probability that a counter taken at random from the bag is blue is $\\frac{5}{12}$.\nHow many yellow counters are in the bag?", [
    qIntro("x6-intro", on(sixty(0)), { say: "This one is a new kind, so we'll do it together.", after: 8 }),
    ask("x6-red", "Start with red. How many of the $60$ counters are red?", typing(sixty(0)), {
      answer: 24, form: pegLine("red"), calc: true, slips: [{ v: "12", say: "That is $\\frac{1}{5}$ of $60$. We want $\\frac{2}{5}$." }, { v: "36", say: "Those are the ones that are not red." }, { v: "30", say: "That is half of them. $\\frac{2}{5}$ is $2$ fifths." }], other: "Work out $\\frac{2}{5}$ of $60$.", walk: [{ say: "Divide $60$ by $5$ to get one fifth." }, { say: "Then multiply by $2$." }], then: sixty(1),
    }),
    ask("x6-blue", "Now blue. How many of the $60$ counters are blue?", typing(sixty(1)), {
      answer: 25, form: pegLine("blue"), calc: true, slips: [{ v: "5", say: "That is $\\frac{1}{12}$ of $60$. We want $\\frac{5}{12}$." }, { v: "15", say: "Take $\\frac{5}{12}$ of all $60$ counters, not of the ones that are left." }, { v: "35", say: "Those are the ones that are not blue." }], other: "Work out $\\frac{5}{12}$ of $60$.", walk: [{ say: "Divide $60$ by $12$ to get one twelfth." }, { say: "Then multiply by $5$." }], then: sixty(2),
    }),
    ask("x6-yellow", "All the others are yellow. How many is that?", typing(sixty(2)), {
      answer: 11, form: pegLine("yellow"), slips: [{ v: "49", say: "That is red and blue together. Take it away from $60$." }, { v: "36", say: "Take the blue ones away too." }, { v: "35", say: "Take the red ones away too." }], other: "Take the $24$ red and the $25$ blue ones away from $60$.", walk: [{ say: "Red and blue make $24 + 25 = 49$." }, { say: "Take that away from $60$." }], then: sixty(3), wait: 3400,
    }),
  ], { short: "$60$ counters are red, blue or yellow. $P(\\text{red}) = \\frac{2}{5}$ and $P(\\text{blue}) = \\frac{5}{12}$.\nHow many yellow counters are in the bag?" }),
  // s17_11 Q9
  ...inQuestion("9 A bag contains red and blue pegs.\nThere are $40$ pegs in the bag.\nThe probability of choosing a red peg from the bag is $0.4$.\n(a) Work out the number of red pegs in the bag.\n(b) More red pegs are added to the bag.\nWork out the number of red pegs that must be added to the bag so that the probability of choosing a *blue* peg is $0.2$.", [
    ...tracked("how many there are", [ask("x7-a", "Try part (a) on your own.", typing(pegs(0.4, "0.4", undefined, { one: "40\\ \\text{pegs}" })), {
      answer: 16, form: pegLine("red pegs"), calc: true, dec: true, slips: [{ v: "24", say: "Those are the blue pegs." }, { v: "100", say: "The bag only has $40$ pegs. Multiply, don't divide." }, { v: "1.6", say: "Check where the point goes. $0.4$ is nearly half of the bag." }], other: "Work out $0.4$ of $40$.",
      walk: [{ say: "Multiply the probability by how many pegs there are." }, { say: "Work out $0.4 \\times 40$." }], then: pegs(0.4, "16", undefined, { one: "40\\ \\text{pegs}" }),
    })]),
    ask("x7-blue", "We'll do part (b) together. How many blue pegs are in the bag?", typing(pegs(0.4, "16", undefined, { one: "40\\ \\text{pegs}" })), {
      answer: 24, form: pegLine("blue pegs"), calc: true, dec: true, slips: [{ v: "16", say: "Those are the red pegs." }, { v: "8", say: "$0.2$ is the probability after more are added. How many are blue now?" }], other: "There are $40$ pegs, and $16$ of them are red.", walk: [{ say: "The pegs that are not red are blue." }, { say: "Take $16$ away from $40$." }], then: pegs(0.4, "16", "24", { one: "40\\ \\text{pegs}" }),
    }),
    watch("x7-add", "Only red pegs are added. So the same $24$ blue ones are now $0.2$ of the bag.", S => { pic(S); pegs(0.4, "16", "24", { one: "40\\ \\text{pegs}" })(S); S.timers.push({ at: S.time + 2.4, fn: pegs(0.8, undefined, "24") }) }, 7),
    ask("x7-tot", "$24$ pegs are $0.2$ of the bag. How many pegs are in the bag now?", typing(pegs(0.8, undefined, "24")), {
      answer: 120, form: pegLine("all the pegs now"), calc: true, dec: true, slips: [{ v: "4.8", say: "That is fewer than $24$, so you should divide, not multiply." }, { v: "96", say: "Those are the red pegs. Count the blue ones too." }, { v: "48", say: "$0.2$ is one fifth, so there are five lots of $24$." }], other: "Divide $24$ by $0.2$.",
      walk: [{ say: "$0.2$ is one fifth of the bag." }, { say: "So the whole bag is five lots of $24$." }], then: pegs(0.8, undefined, "24", { one: "120\\ \\text{pegs}" }),
    }),
    ask("x7-b", "The bag had $40$ pegs before. So how many red pegs were added?", typing(pegs(0.8, undefined, "24", { one: "120\\ \\text{pegs}" })), {
      answer: 80, form: pegLine("red pegs added"), calc: true, slips: [{ v: "96", say: "That is how many red pegs there are now. $16$ of them were there before." }, { v: "104", say: "Take away all $40$ pegs that were there before, not just the red ones." }, { v: "120", say: "That is all the pegs there are now." }], other: "There are $120$ pegs now, and there were $40$ before.", walk: [{ say: "It went from $40$ pegs to $120$ pegs." }, { say: "Work out $120 - 40$." }], wait: 3400,
    }),
  ], { short: "$40$ pegs are red or blue. The probability of red is $0.4$.\n(a) Work out the number of red pegs.\n(b) How many red pegs must be added so that the probability of *blue* is $0.2$?", shorts: Object.fromEntries(["x7-blue", "x7-add", "x7-tot", "x7-b"].map(k => [k, "(b) Work out the number of red pegs that must be added to the bag so that the probability of choosing a *blue* peg is $0.2$."])) }),
  solve({
    id: "x8", say: "Now one like it, on your own.", made: true,
    card: "A box contains $50$ pens. They are red or blue.\nThe probability of choosing a red pen is $0.6$.\nMore red pens are put in the box.\nHow many red pens must be put in so that the probability of choosing a *blue* pen is $0.1$?",
    short: "$50$ pens, and the probability of red is $0.6$.\nHow many red pens must be put in so that the probability of *blue* is $0.1$?",
    kind: workKind({
      ways: [
        [{ v: 30, name: "red pens", as: "0.6×50", ask: { say: "How do you find how many pens are red now?", right: "$0.6 \\times 50$", wrong: [{ t: "$50 \\div 0.6$", say: "That is more than all $50$ pens." }], yes: "Yes. Work that out." } }, { v: 20, name: "blue pens", as: "50−30" }, { v: 200, name: "all the pens after", as: "20÷0.1", ask: { say: "$20$ pens are still blue. How do you find the new total?", right: "$20 \\div 0.1$", wrong: [{ t: "$20 \\times 0.1$", say: "That is only $2$, and there are $20$ blue pens." }], yes: "Yes. Work that out." } }, { v: 150, as: "200−50" }],
        [{ v: 0.4, name: "probability of blue", as: "1−0.6" }, { v: 20, name: "blue pens", as: "0.4×50" }, { v: 200, name: "all the pens after", as: "20÷0.1" }, { v: 150, as: "200−50" }],
      ],
      also: [{ v: 180, name: "red pens after" }],
      slips: [
        { v: 2, say: "That is fewer than the $20$ blue pens. To get the total, divide by the probability.", what: "dividing to get the total" },
        { v: 5, say: "$0.1$ is the probability after more pens are put in, not before.", what: "which total the probability is of" },
        { v: 170, say: "Take away all $50$ pens that were there before, not just the red ones.", what: "taking away what was there before" },
      ],
      end: "So $150$ red pens must be put in.",
    }),
  }),
]

// ── the check ────────────────────────────────────────────────────────────

const C2: Of[] = [["Red", 0.3, PINK], ["Blue", null, BLUE], ["Green", 0.26, GREEN], ["White", null, CHALK]], C2b: Of[] = [["Red", null, PINK], ["Blue", 0.35, BLUE], ["Green", null, GREEN], ["White", 0.17, CHALK]]
const share = (id: string, text: string, T: Of[], each: number, sum: number, others: string) => fillTable(id, text, S => { inTable(S); table(T)(S) }, {
  at: T.flatMap((q, i) => (q[1] === null ? [`c${i}:p`] : [])), want: [each, each], why: (_S, vals, i) => (Math.abs(vals[i] - 2 * each) < 1e-9 ? "That is for both of them together. Share it equally." : Math.abs(vals[i] - sum) < 1e-9 ? "That is the two you know. How much is left to make $1$?" : `They are the same, and with ${others} they add up to $1$.`),
  walk: [{ say: `Add up ${others}, and take that away from $1$.` }, { say: "Then halve it, because the two are the same." }],
})
const some = (id: string, text: string, scene: (S: Scene) => void, what: string, answer: number, o: Pick<Parameters<typeof ask>[3], "slips" | "other" | "walk" | "then">) => ask(id, text, typing(scene), { answer, form: pegLine(what), calc: true, dec: true, ...o })
const CHECK = checkUp("c", [
  pictured("the probability of “not”", ["The probability that a train is late is $0.07$.", askP("c1", "Find the probability that it is not late.", typing(two(0.07, "late", "not late", { tex: "" })), {
    answer: [0.93, 1], dec: true, lead: P("not late"), slips: [{ v: "0.3", say: "$0.07$ is $7$ hundredths, not $7$ tenths." }, { v: "0.07", say: "That is the probability that it is late." }, { v: "1.03", say: "That is more than $1$. Check your taking away." }], other: "Take $0.07$ away from $1$.", walk: [{ say: "Think of $1$ as $1.00$, and take $0.07$ away." }],
  })], ["The probability that a shop is closed is $0.18$.", askP("c1-like", "One more. Find the probability that it is not closed.", typing(two(0.18, "closed", "not closed")), {
    answer: [0.82, 1], dec: true, lead: P("not closed"), slips: [{ v: "0.92", say: "$0.92 + 0.18$ is $1.1$. Check your taking away." }, { v: "0.18", say: "That is the probability that it is closed." }], other: "Take $0.18$ away from $1$.", walk: [{ say: "Think of $1$ as $1.00$, and take $0.18$ away." }],
  })]),
  pictured("two missing probabilities", ["The table shows the probability of each colour on a spinner. Blue and white have the same probability.", share("c2", "Complete the table.", C2, 0.22, 0.56, "red and green")], ["The table shows the probability of each colour on a spinner. Red and green have the same probability.", share("c2-like", "One more. Complete the table.", C2b, 0.24, 0.52, "blue and white")]),
  pictured("a missing fraction", ["A team can win, draw or lose. The probability of a win is $\\frac{1}{2}$, and the probability of a draw is $\\frac{1}{6}$.", askP("c3", "Find the probability that the team loses.", typing(whole([{ id: "win", v: 1 / 2, col: BLUE, name: "win", tex: "\\dfrac{1}{2}" }, { id: "draw", v: 1 / 6, col: ORANGE, name: "draw", tex: "\\dfrac{1}{6}" }, { id: "lose", v: 1 / 3, name: "lose" }], { one: true })), {
    answer: [2, 6], lead: P("lose"), slips: [{ v: "4÷6", say: "That is win and draw together. How much is left to make $1$?" }, { v: "2÷8", say: "Write both with $6$ on the bottom before you add." }, { v: "6÷8", say: "Write both with $6$ on the bottom before you add." }], other: "Add the two fractions, and take that away from $1$.", walk: [{ say: "$\\frac{1}{2}$ is the same as $\\frac{3}{6}$." }, { say: "Win and draw make $\\frac{4}{6}$. Take that away from $1$." }],
  })], ["A team can win, draw or lose. The probability of a win is $\\frac{2}{5}$, and the probability of a draw is $\\frac{3}{10}$.", askP("c3-like", "One more. Find the probability that the team loses.", typing(whole([{ id: "win", v: 0.4, col: BLUE, name: "win", tex: "\\dfrac{2}{5}" }, { id: "draw", v: 0.3, col: ORANGE, name: "draw", tex: "\\dfrac{3}{10}" }, { id: "lose", v: 0.3, name: "lose" }], { one: true })), {
    answer: [3, 10], lead: P("lose"), slips: [{ v: "7÷10", say: "That is win and draw together. How much is left to make $1$?" }, { v: "5÷15", say: "Write both with $10$ on the bottom before you add." }, { v: "10÷15", say: "Write both with $10$ on the bottom before you add." }], other: "Add the two fractions, and take that away from $1$.", walk: [{ say: "$\\frac{2}{5}$ is the same as $\\frac{4}{10}$." }, { say: "Win and draw make $\\frac{7}{10}$. Take that away from $1$." }],
  })]),
  pictured("how many there are", ["There are $40$ sweets in a jar. The probability of picking a yellow sweet is $0.35$.", some("c4", "How many of the sweets are yellow?", crowd(40, 10, () => undefined), "yellow sweets", 14, {
    slips: [{ v: "26", say: "Those are the ones that are not yellow." }, { v: "1.4", say: "Check where the point goes. $0.35$ is about a third of them." }], other: "Multiply the probability by how many sweets there are.", walk: [{ say: "Work out $0.35 \\times 40$." }], then: crowd(40, 10, i => (i < 14 ? YELLOW : undefined)),
  })], ["There are $60$ sweets in a jar. The probability of picking an orange sweet is $0.15$.", some("c4-like", "One more. How many of the sweets are orange?", crowd(60, 12, () => undefined), "orange sweets", 9, {
    slips: [{ v: "51", say: "Those are the ones that are not orange." }, { v: "400", say: "There are only $60$ sweets. Multiply, don't divide." }], other: "Multiply the probability by how many sweets there are.", walk: [{ say: "Work out $0.15 \\times 60$." }], then: crowd(60, 12, i => (i < 9 ? ORANGE : undefined)),
  })]),
  pictured("the total", ["A bag has $8$ blue beads. The probability of picking a blue bead is $0.2$.", some("c5", "How many beads are in the bag?", whole([{ id: "b", v: 0.2, col: BLUE, name: "blue", tex: "8" }, { id: "r", v: 0.8 }], { one: true, cells: 10 }), "all the beads", 40, {
    slips: [{ v: "1.6", say: "That is fewer than $8$, so you should divide, not multiply." }, { v: "32", say: "Those are the ones that are not blue." }], other: "Divide the number of blue beads by their probability.", walk: [{ say: "$8$ beads are $2$ tenths of the bag, so one tenth is $4$ beads." }],
  })], ["A bag has $15$ pink beads. The probability of picking a pink bead is $0.25$.", some("c5-like", "One more. How many beads are in the bag?", whole([{ id: "b", v: 0.25, col: PINK, name: "pink", tex: "15" }, { id: "r", v: 0.75 }], { one: true, cells: 4 }), "all the beads", 60, {
    slips: [{ v: "3.75", say: "That is fewer than $15$, so you should divide, not multiply." }, { v: "45", say: "Those are the ones that are not pink." }], other: "Divide the number of pink beads by their probability.", walk: [{ say: "$0.25$ is a quarter. So the whole bag is four lots of $15$." }],
  })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the probabilities of everything that can happen add up to $1$.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "$P(A') = 1 - P(A)$. The dash means that $A$ doesn't happen.",
          "To find a missing probability, add up the others and take that away from $1$.",
          "To find how many there are, multiply the probability by the total.",
          "To find the total, divide how many there are by their probability.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TOGETHER, ...NOT, ...MISSING, ...HOW_MANY, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["w-look", "All of them together"],
  ["n-pull", "When it doesn't happen"],
  ["m-look", "One is missing"],
  ["h-look", "How many counters"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
