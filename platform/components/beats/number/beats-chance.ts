/**
 * Probability (8.1, the first lesson of Unit 8), on the number board with a
 * bag of counters, a scale from 0 to 1, a spinner and a set of cards.
 *
 * The student takes counters out of a bag and gets what they get. Then they
 * count: 3 of the 10 counters are blue, so the probability of blue is 3/10.
 * They pull a mark from 0 to 1 and the counters change colour with it, so
 * impossible, even chance and certain are places they have been to. A spinner
 * with unequal parts shows why only equal parts can be counted, and the cards
 * are about finding every one that is wanted ("7 or more" has the 7 in it).
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s25_12 Q2 → 4/11, 6/11; w21_22 Q6(a)(i) → 1/8, 5/8; w24_22 Q5(a) → 4/9;
 * s18_21 Q4(a) → 1/6; w23_21 Q8(a)(iv) → 1/5; s24_11 Q5 → 8, 9/28;
 * s21_21 Q2(d) → 10/50.
 *
 * Colours: what we want is blue; what is being looked at has a yellow ring.
 */

import { applyParts } from "../chapter"
import { atom, op, row } from "../equation"
import { type Scene, BLUE, CHALK, GREEN, ORANGE, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, fr, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { fillTable, inTable, keys, pic, speak, tapOn } from "./stat-kit"
import { dtable } from "./dtable"
import { type FT, ftable } from "./freqtable"
import { type Chart, bars } from "./barchart"
import { type Bag, type Spinner, P, askP, bag, cards, onScale, spinIt, spinner, takeOut, tapAll, withA } from "./chance"

/** A picture with nothing to type. */
const on = (f: (S: Scene) => void) => (S: Scene) => { pic(S); f(S) }
/** A picture with the keypad and a line to type on. */
const typing = (f: (S: Scene) => void) => (S: Scene) => { keys(S); f(S) }
/** A picture with a line of working under it. */
const lined = (f: (S: Scene) => void) => (S: Scene) => { resetBeat(S); room(S, false, 2.4); f(S) }

// ── 1. a bag of counters ─────────────────────────────────────────────────

const BAG: Bag = { id: "first", n: [[BLUE, 3], [PINK, 7]] }
const isBlue = (_i: number, c: string) => c === BLUE, isPink = (_i: number, c: string) => c === PINK
const said = (g: string[]) => {
  const now = withA(g[g.length - 1])
  if (g.length === 1) return `You got ${now} one. It goes back in, so tap the bag again.`
  if (g.length === 2) return `This time you got ${now} one. Tap the bag once more.`
  return g.every(c => c === g[0]) ? `You got ${g[0]} every time. But you still can't tell what will come out next.` : `You got ${g[0]}, ${g[1]} and then ${g[2]}. You can't tell what will come out next.`
}
const BAGS: Beat[] = [
  watch("b-look", "This bag has $10$ counters in it. Some are blue and some are pink.", on(bag(BAG)), 4),
  takeOut("b-take", "Tap the bag to take one counter out without looking.", BAG, { times: 3, says: said, wait: 4200 }),
  watch("b-random", "Every counter has the same chance of coming out. We say you take one *at random*.", S => {
    pic(S)
    const show = (k: number) => bag(BAG, { ring: i => i === k })
    show(-1)(S)
    // (each counter in turn has its ring, so "every counter" is seen)
    for (let k = 0; k <= 10; k++) S.timers.push({ at: S.time + 1 + k * 0.42, fn: show(k) })
  }, 6.6),
  tapOn("b-more", "Which colour are you more likely to get? Tap a counter of that colour.", on(bag(BAG, { tap: "dot", want: "dot:k5" })), {
    check: (_S, k) => Number(k.slice(1)) >= 3 || "There are only $3$ blue counters. How many pink ones are there?",
    then: S => { bag(BAG, { dim: isBlue })(S); speak(S, "Yes. There are more pink counters, so you are more likely to get a pink one.") }, wait: 4600,
  }),
  tapAll("b-count", "Now let's say how likely it is to get blue. Tap all the blue counters.", [0, 1, 2], o => bag(BAG, { tap: o.tap ? "dot" : undefined, want: `dot:k${o.next}`, ring: i => o.on.includes(i) }), {
    why: () => "That one is pink. Tap the blue ones.",
    then: S => speak(S, "$3$ of the $10$ counters are blue."), wait: 3400,
  }),
  watch("b-prob", "So the *probability* of getting blue is $\\frac{3}{10}$.", S => {
    lined(bag(BAG))(S)
    let lit = 0
    S.eqFn = () => row([atom("pl", "\\text{probability of blue}"), op("pe", "="), fr("pf", 3, 10, { tcol: lit === 1 ? BLUE : CHALK, tpulse: lit === 1, bcol: lit === 2 ? YELLOW : CHALK, bpulse: lit === 2 })])
    S.timers.push(
      { at: S.time + 3.4, fn: S2 => { lit = 1; bag(BAG, { dim: isPink })(S2); speak(S2, "The top is how many counters are blue.") } },
      { at: S.time + 7, fn: S2 => { lit = 2; bag(BAG, { ring: () => true })(S2); speak(S2, "The bottom is how many counters there are altogether.") } },
    )
  }, 10.6),
  askP("b-pink", "What is the probability of getting pink? Press $\\div$ to write a fraction.", typing(bag(BAG)), {
    answer: [7, 10], lead: "\\text{probability of pink}",
    slips: [{ v: "3÷10", say: "That is the probability of blue. Count the pink counters." }, { v: "7÷3", say: "The bottom is all $10$ counters, not just the blue ones." }, { v: "3÷7", say: "Count the pink ones for the top, and all the counters for the bottom." }],
    other: "Count the pink counters for the top, and all the counters for the bottom.",
    walk: [{ say: "Count the pink counters. That goes on the top.", show: bag(BAG, { dim: isBlue }) }, { say: "Count all the counters. That goes on the bottom.", show: bag(BAG, { ring: () => true }) }],
    then: bag(BAG, { dim: isBlue }),
  }),
  watch("b-p", "There is a short way to write this. $P(\\text{blue})$ means the probability of getting blue.", S => {
    lined(bag(BAG))(S)
    let k = 0
    const one = (i: string, w: string, n: number, col: string) => row([atom(`l${i}`, P(w), { col }), op(`e${i}`, "="), fr(`f${i}`, n, 10)])
    S.eqFn = () => (k ? row([one("b", "blue", 3, BLUE), atom("gap", "\\quad"), one("p", "pink", 7, PINK)]) : one("b", "blue", 3, BLUE))
    S.timers.push({ at: S.time + 3.2, fn: () => { k = 1 } })
  }, 6.4),
  ask("b-dec", "You can also write it as a decimal. What is $\\frac{3}{10}$ as a decimal?", typing(bag(BAG, { dim: isPink })), {
    answer: 0.3, dec: true, typed: "0.3", form: (S, box) => row([atom("pl", P("blue")), op("pe", "="), fr("pf", 3, 10), op("pe2", "="), box, ...(S.input?.state === "right" ? [op("pe3", "="), atom("pc", "30\\%")] : [])]),
    slips: [{ v: "3.10", say: "$\\frac{3}{10}$ is less than $1$, so it starts with $0$." }, { v: "0.03", say: "That is $3$ hundredths. We want $3$ tenths." }, { v: "3", say: "Divide $3$ by $10$." }, { v: "30", say: "That is the percentage. What is it as a decimal?" }],
    other: "Divide $3$ by $10$.", walk: [{ say: "$\\frac{3}{10}$ is $3 \\div 10$." }, { say: "Tenths go straight after the point." }],
    then: S => speak(S, "It is $30\\%$ too. You can write a probability in any of these three ways."), wait: 5200,
  }),
]

// ── 2. from 0 to 1 ───────────────────────────────────────────────────────

/** The mark is pulled along the scale and the counters change with it, until there are `want` blue ones. */
const pullMark = (id: string, text: string, o: { from: number; want: number; named: number[]; slip: (v: number) => string; then: string; walk: string[]; wait?: number }): Beat => ({
  id, say: text,
  enter: S => {
    lined(onScale(o.from, { grip: true, named: o.named }))(S)
    let v = o.from, misses = 0
    S.eqFn = () => row([atom("pl", P("blue")), op("pe", "="), fr("pf", v, 10, { tcol: BLUE })])
    const hook = (S2: Scene) => { const Q = S2.people!; Q.want = `grip:${o.want}`; Q.onGrip = pull }
    const pull = (S2: Scene, x: number, done: boolean) => {
      if (S2.got.has("dragged")) return
      v = x
      onScale(v, { grip: true, named: o.named })(S2)
      hook(S2)
      if (!done) return
      if (v !== o.want) { S2.note = { text: ++misses > 2 ? o.walk[Math.min(misses - 3, o.walk.length - 1)] : o.slip(v), until: S2.time + 4.4, tone: "wrong" }; return }
      S2.note = null
      S2.flashGood = 1
      S2.touched = "graph"
      S2.got.add("dragged")
      onScale(v, { named: [...o.named, v], mark: true })(S2)
      speak(S2, o.then)
    }
    hook(S)
    look(S, ["eq"])
  },
  done: S => S.got.has("dragged"),
  advanceAfter: o.wait ?? 5600,
})
const many = (n: number, one: string) => `$${n}$ ${one}${n === 1 ? "" : "s"}`
const SCALE: Beat[] = [
  pullMark("s-even", "Pull the yellow mark, and stop when blue and pink are equally likely.", {
    from: 3, want: 5, named: [], slip: v => `There are $${v}$ blue and $${10 - v}$ pink now. Make them the same.`, walk: ["Half of the $10$ counters should be blue."],
    then: "Half are blue and half are pink. This is called an *even chance*, and the probability is $\\frac{1}{2}$.", wait: 6400,
  }),
  pullMark("s-one", "Now pull it until you can only get blue.", {
    from: 5, want: 10, named: [5], slip: v => `You could still get pink. There ${10 - v === 1 ? "is" : "are"} ${many(10 - v, "pink counter")} left.`, walk: ["Every counter should be blue."],
    then: "Every counter is blue, so you are *certain* to get blue. The probability is $\\frac{10}{10}$, and that is $1$.", wait: 6400,
  }),
  pullMark("s-zero", "Now pull it until you can't get blue at all.", {
    from: 10, want: 0, named: [5, 10], slip: v => `You could still get blue. There ${v === 1 ? "is" : "are"} ${many(v, "blue counter")} left.`, walk: ["No counter should be blue."],
    then: "There are no blue counters, so it is *impossible* to get blue. The probability is $0$.", wait: 6000,
  }),
  pickBeat("s-max", "Sara works out a probability and gets $1.4$. What does that tell you?", on(onScale(10, { named: [0, 5, 10] })), {
    options: ["It is very likely", "Sara made a mistake"], answer: 1, notes: { 0: "$1$ means certain. Nothing can be more likely than that." },
    rightNote: "A probability is always from $0$ to $1$. If you get more than $1$, check your working.", after: 5600,
  }),
]

// ── 3. equal parts ───────────────────────────────────────────────────────

const HALF: Spinner = { id: "half", parts: [{ col: BLUE, w: 180 }, { col: PINK, w: 90 }, { col: ORANGE, w: 90 }] }
/** the same, with a line through the middle of the big blue part */
const CUT: Spinner = { ...HALF, cuts: [90] }
const FIVE: Spinner = { id: "five", poly: true, from: -36, parts: [1, 2, 3, 4, 5].map(n => ({ tex: String(n) })) }
const NAMES = ["blue", "pink", "orange"]
const PARTS_OF: Beat[] = [
  spinIt("e-spin", "Here is a spinner. Tap it to spin the arrow.", HALF, {
    times: 2, says: g => (g.length === 1 ? `It stopped on ${NAMES[g[0]]}. Tap it again.` : g[1] === g[0] ? `It stopped on ${NAMES[g[1]]} again.` : `This time it stopped on ${NAMES[g[1]]}.`), wait: 2800,
  }),
  tapOn("e-most", "Which colour is it most likely to stop on? Tap that part.", on(spinner(HALF, { tap: true, want: "s:p0" })), {
    check: (_S, k) => k === "p0" || "That part is quite small. Is there a bigger one?",
    then: S => { spinner(HALF, { lit: 0 })(S); speak(S, "Yes. Blue is the biggest part, so the arrow stops there most often.") }, wait: 4400,
  }),
  pickBeat("e-third", "There are $3$ colours. So is the probability of blue $\\frac{1}{3}$?", on(spinner(HALF)), {
    options: ["Yes", "No"], answer: 1, notes: { 0: "That works when all the parts are the same size. Are they?" },
    rightNote: "No. The parts are not the same size, so we can't just count the colours.", after: 4600,
  }),
  watch("e-cut", "Let's cut the blue part in half. Now there are $4$ parts, and they are all the same size.", S => { pic(S); spinner(HALF)(S); S.timers.push({ at: S.time + 1.6, fn: spinner(CUT) }) }, 5.4),
  askP("e-blue", "What is the probability that it stops on blue?", typing(spinner(CUT)), {
    answer: [2, 4], lead: P("blue"),
    slips: [{ v: "1÷3", say: "Count the $4$ equal parts, not the $3$ colours." }, { v: "1÷4", say: "How many of the $4$ equal parts are blue?" }, { v: "2÷3", say: "How many equal parts are there altogether?" }],
    other: "How many equal parts are there, and how many of them are blue?", walk: [{ say: "There are $4$ equal parts. That goes on the bottom." }, { say: "Count the parts that are blue. That goes on the top." }],
    then: S => speak(S, "$\\frac{2}{4}$ is the same as $\\frac{1}{2}$, and half of the spinner is blue."), wait: 4600,
  }),
  watch("e-fair", "All $5$ parts are the same size, so every number has the same chance. This is a *fair* spinner.", on(spinner(FIVE)), 6),
]

// ── 4. finding every one ─────────────────────────────────────────────────

const TEN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
/** Tap cards out of a list, by their numbers. */
const tapCards = (id: string, text: string, list: (string | number)[], right: number[], why: (i: number) => string, then?: (S: Scene) => void, wait?: number): Beat =>
  tapAll(id, text, right, o => cards(list, { on: o.on, tap: o.tap, want: `box:c${o.next}` }), { why, then, wait })
const CARDS: Beat[] = [
  tapCards("n-three", "Here are cards with the numbers from $1$ to $10$. Tap every multiple of $3$.", TEN, [2, 5, 8], i => `$${TEN[i]}$ is not in the $3$ times table.`, S => speak(S, "There are $3$ of them: $3$, $6$ and $9$."), 3400),
  askP("n-p3", "You take one card at random. What is the probability of a multiple of $3$?", typing(cards(TEN, { on: [2, 5, 8] })), {
    answer: [3, 10], lead: P("multiple of 3"), slips: [{ v: "1÷10", say: "That is for just one card. There are three multiples of $3$." }, { v: "3÷7", say: "The bottom is all $10$ cards." }], other: "How many cards are multiples of $3$, and how many cards are there altogether?",
    walk: [{ say: "The blue cards are the ones we want. Count them for the top." }, { say: "There are $10$ cards altogether. That goes on the bottom." }],
  }),
  tapCards("n-prime", "Now tap every prime number.", TEN, [1, 2, 4, 6], i => (TEN[i] === 1 ? "$1$ is not a prime number. A prime number has exactly two factors." : TEN[i] === 9 ? "$9$ is $3 \\times 3$, so it is not prime." : `$${TEN[i]}$ is $2 \\times ${TEN[i] / 2}$, so it is not prime.`), S => speak(S, "The prime numbers are $2$, $3$, $5$ and $7$."), 3400),
  askP("n-pp", "What is the probability of getting a prime number?", typing(cards(TEN, { on: [1, 2, 4, 6] })), {
    answer: [4, 10], lead: P("prime"), slips: [{ v: "4÷6", say: "The bottom is all $10$ cards." }, { v: "5÷10", say: "Count the blue cards again." }], other: "Count the prime numbers, and put that over all the cards.",
    walk: [{ say: "The blue cards are prime. Count them for the top." }, { say: "There are $10$ cards altogether." }],
  }),
  tapCards("n-seven", "Now tap every card that is $7$ *or more*.", TEN, [6, 7, 8, 9], i => `$${TEN[i]}$ is less than $7$.`, S => speak(S, "“$7$ or more” has the $7$ in it too. So that is $4$ cards."), 4200),
  askP("n-p7", "What is the probability of getting *more than* $7$?", typing(cards(TEN)), {
    answer: [3, 10], lead: P("more than 7"), slips: [{ v: "4÷10", say: "That has the $7$ in it. More than $7$ starts at $8$." }, { v: "7÷10", say: "Count the cards that are bigger than $7$." }], other: "Which cards are bigger than $7$? Count them.",
    walk: [{ say: "$7$ is not more than $7$. So start at $8$." }, { say: "Count $8$, $9$ and $10$, and put that over $10$." }],
    then: S => { cards(TEN, { on: [7, 8, 9] })(S); speak(S, "Yes. “More than $7$” doesn't have the $7$ in it.") }, wait: 4000,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const BALLS: Bag = { id: "balls", n: [[BLUE, 5], [YELLOW, 4], [GREEN, 2]] }
const noGreen = (_i: number, c: string) => c === GREEN
const EIGHT: Spinner = { id: "asma", poly: true, from: -22.5, parts: [1, 2, 1, 2, 1, 6, 1, 2].map(n => ({ tex: String(n) })) }
const MANDEEP = [1, 1, 2, 2, 2, 5, 6, 7, 8], TILES = [..."TRIGONOMETRY"]
const BOOKS: FT = { id: "books", v: "Number of books", f: "Frequency", vals: [0, 1, 2, 3, 4, 5], fs: [7, 11, 9, 5, 6, 2], what: "books", who: "children", one: "child", across: true }
/** The class of 28 students: `found`, once the empty cell is filled in. */
const school = (found?: boolean, lit = false) => (S: Scene) => {
  dtable(S, {
    heads: [{ id: "d", head: "" }, { id: "b", head: "Boys" }, { id: "g", head: "Girls" }], lit: lit ? ["far"] : [],
    rows: [{ id: "near", cells: [{ tex: "Distance of $1$ km or less", phrase: true }, 11, found ? 8 : null] }, { id: "far", cells: [{ tex: "Distance of more than $1$ km", phrase: true }, 3, 6] }],
  })
}
const HOUSES: Chart = { names: ["1", "2", "3", "4", "5", "6"], top: 14, ys: 2, x: "Number of people", gap: 0 }
const HOUSE = [7, 11, 10, 12, 6, 4]

const EXAM: Beat[] = [
  // s25_12 Q2
  ...inQuestion("2 A bag contains $11$ balls.\nThere are $5$ blue balls and $4$ yellow balls.\nThe rest of the balls are green.\nA ball is taken from the bag at random.\nFind the probability that the ball is\n(a) yellow\n(b) not blue.", [
    qIntro("x1-intro", on(bag(BALLS, { gone: noGreen })), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    ask("x1-green", "$5$ balls are blue and $4$ are yellow. How many are green?", typing(bag(BALLS, { gone: noGreen })), {
      answer: 2, form: (_S, box) => row([atom("gl", "\\text{green balls}"), op("ge", "="), box]), slips: [{ v: "9", say: "That is the blue and yellow ones together. Take them away from $11$." }, { v: "6", say: "The yellow balls are not green. Take them away too." }], other: "There are $11$ balls altogether. Take away the blue and yellow ones.",
      walk: [{ say: "$5 + 4 = 9$ balls are blue or yellow." }, { say: "There are $11$ balls altogether. Work out $11 - 9$." }], then: bag(BALLS), wait: 2600,
    }),
    askP("x1-a", "Part (a). What is the probability that the ball is yellow?", typing(bag(BALLS)), {
      answer: [4, 11], lead: P("yellow"), slips: [{ v: "4÷9", say: "The green balls count too. How many balls are there altogether?" }, { v: "4÷7", say: "The bottom is all the balls, and the yellow ones are in that too." }, { v: "5÷11", say: "That is the probability of blue." }], other: "How many balls are yellow, and how many are there altogether?",
      walk: [{ say: "$4$ balls are yellow. That goes on the top." }, { say: "There are $11$ balls altogether. That goes on the bottom." }],
    }),
    tapAll("x1-tap", "Part (b) says not blue. Tap all the balls that are not blue.", [5, 6, 7, 8, 9, 10], o => bag(BALLS, { tap: o.tap ? "dot" : undefined, want: `dot:k${o.next}`, ring: i => o.on.includes(i) }), { why: () => "That one is blue. We want all the others.", wait: 2000 }),
    askP("x1-b", "So what is the probability that the ball is not blue?", typing(bag(BALLS, { dim: isBlue })), {
      answer: [6, 11], lead: P("not blue"), slips: [{ v: "5÷11", say: "That is the probability of blue. Count the ones that are not blue." }, { v: "2÷11", say: "That is only the green ones. Yellow is not blue either." }, { v: "4÷11", say: "That is only the yellow ones. Green is not blue either." }], other: "Count the balls that are not blue, and put that over all $11$.",
      walk: [{ say: "The yellow and the green balls are not blue. Count them." }, { say: "Put that over all $11$ balls." }],
    }),
  ], { short: "Find the probability that the ball is\n(a) yellow (b) not blue." }),
  // w21_22 Q6(a)(i)
  ...inQuestion("6 (a) Asma has this fair $8$-sided spinner.\n(i) She spins the spinner once.\nFind the probability that the score is\n(a) $6$,\n(b) not $2$.", [
    qIntro("x2-intro", on(spinner(EIGHT)), { say: "We'll do this one together too.", after: 6 }),
    tapAll("x2-six", "Part (a). Tap every part with a $6$ on it.", [5], o => spinner(EIGHT, { on: o.on, tap: o.tap, want: `s:p${o.next}` }), { why: i => `That part has a $${EIGHT.parts[i].tex}$ on it.`, wait: 1800 }),
    askP("x2-a", "So what is the probability that the score is $6$?", typing(spinner(EIGHT, { on: [5] })), {
      answer: [1, 8], lead: P("6"), slips: [{ v: "6÷8", say: "$6$ is the number on it. How many parts have a $6$?" }, { v: "1÷3", say: "Count all the parts, even when the number is the same." }], other: "How many parts have a $6$, and how many parts are there?",
      walk: [{ say: "Only one part has a $6$. That goes on the top." }, { say: "The spinner has $8$ equal parts. That goes on the bottom." }],
    }),
    tapAll("x2-tap", "Part (b). Tap every part that is not a $2$.", [0, 2, 4, 5, 6], o => spinner(EIGHT, { on: o.on, tap: o.tap, want: `s:p${o.next}` }), { why: () => "That one is a $2$. Tap the others.", wait: 1800 }),
    askP("x2-b", "What is the probability that the score is not $2$?", typing(spinner(EIGHT, { on: [0, 2, 4, 5, 6] })), {
      answer: [5, 8], lead: P("not 2"), slips: [{ v: "3÷8", say: "That is the probability of a $2$. Count the blue parts." }, { v: "4÷8", say: "The $6$ is not a $2$ either." }, { v: "2÷3", say: "Count all the parts, even when the number is the same." }], other: "Count the parts that are not $2$, and put that over $8$.",
      walk: [{ say: "The blue parts are not $2$. Count them for the top." }, { say: "There are $8$ parts altogether." }],
    }),
  ], { short: "(i) Find the probability that the score is\n(a) $6$, (b) not $2$." }),
  // w24_22 Q5(a)
  ...inQuestion("5 Mandeep has these $9$ number cards.\n(a) She takes one of the $9$ cards at random, notes the number and replaces it.\nFind the probability that the card shows an odd number.", [
    qIntro("x3-intro", on(cards(MANDEEP)), { say: "Now do this one on your own.", after: 5 }),
    ...tracked("a probability from a list", [askP("x3-a", "What is the probability of an odd number?", typing(cards(MANDEEP)), {
      answer: [4, 9], lead: P("odd"), slips: [{ v: "5÷9", say: "That is the probability of an even number." }, { v: "3÷9", say: "There are two cards with a $1$. Count both of them." }, { v: "3÷6", say: "Count every card, even when the number is the same." }, { v: "4÷5", say: "The bottom is all $9$ cards." }], other: "Count the cards with an odd number, and put that over all $9$.",
      walk: [{ say: "The odd numbers here are $1$, $1$, $5$ and $7$.", show: cards(MANDEEP, { on: [0, 1, 5, 7] }) }, { say: "Count them, and put that over all $9$ cards." }],
      then: cards(MANDEEP, { on: [0, 1, 5, 7] }),
    })]),
  ], { short: "(a) Find the probability that the card shows an odd number." }),
  // s18_21 Q4(a)
  ...inQuestion("4 Twelve lettered tiles spelling the word TRIGONOMETRY are placed inside a bag.\n(a) A tile is taken at random from the bag.\nFind the probability that the tile shows a letter R.\nGive your answer as a fraction in its simplest form.", [
    qIntro("x4-intro", on(cards(TILES)), { say: "Do this one on your own too.", after: 6 }),
    ...tracked("simplifying a probability", [askP("x4-a", "What is the probability of an R, in its simplest form?", typing(cards(TILES)), {
      answer: [2, 12], lead: P("R"), lowest: true, slips: [{ v: "1÷12", say: "Look again. There are two tiles with an R." }, { v: "2÷9", say: "Count every tile, even when the letter is the same." }, { v: "2÷10", say: "The R tiles are in the total too." }], other: "Count the tiles with an R, and put that over all $12$ tiles.",
      walk: [{ say: "Two of the tiles have an R on them.", show: cards(TILES, { on: [1, 10] }) }, { say: "There are $12$ tiles. Then divide the top and the bottom by the same number." }],
      then: cards(TILES, { on: [1, 10] }),
    })]),
  ], { short: "(a) Find the probability that the tile shows a letter R.\nGive your answer as a fraction in its simplest form." }),
  // w23_21 Q8(a)(iv)
  ...inQuestion("8 (a) A group of $40$ children are each asked how many books they read last month.\nThe table shows the results.\n(iv) One of the $40$ children is chosen at random.\nFind the probability that this child read $4$ or more books.\nGive your answer as a fraction in its simplest form.", [
    qIntro("x5-intro", on(ftable(BOOKS)), { say: "This one uses a table. We'll do it together.", after: 8 }),
    tapOn("x5-tap", "Which numbers of books are $4$ or more? Tap those parts of the table.", on(ftable(BOOKS, { tap: "row", want: "r4" })), {
      need: 2, check: (_S, k) => Number(k.slice(1)) >= 4 || `$${k.slice(1)}$ is less than $4$.`,
      each: (S, f) => ftable(BOOKS, { lit: f, tap: f.length < 2 ? "row" : undefined, want: f.includes("r4") ? "r5" : "r4" })(S), wait: 1800,
    }),
    ask("x5-n", "How many children read $4$ or more books?", typing(ftable(BOOKS, { lit: ["r4", "r5"] })), {
      answer: 8, form: (_S, box) => row([box, atom("cu", "\\text{ children}")]), slips: [{ v: "9", say: "$4$ and $5$ are the numbers of books. Look under them for how many children." }, { v: "6", say: "Those children read exactly $4$. The ones who read $5$ count too." }, { v: "2", say: "Those children read exactly $5$. The ones who read $4$ count too." }], other: "Add the frequencies for $4$ books and $5$ books.",
      walk: [{ say: "$6$ children read $4$ books, and $2$ children read $5$ books." }, { say: "Add them together." }], wait: 2400,
    }),
    askP("x5-p", "So what is the probability? Write it in its simplest form.", typing(ftable(BOOKS, { lit: ["r4", "r5"] })), {
      answer: [8, 40], lead: P("4 or more"), lowest: true, slips: [{ v: "2÷6", say: "Count the children, not the parts of the table." }, { v: "8÷32", say: "The bottom is all $40$ children." }, { v: "6÷40", say: "The $2$ children who read $5$ books count too." }], other: "Put the $8$ children over all $40$.",
      walk: [{ say: "$8$ of the $40$ children read $4$ or more." }, { say: "Divide the top and the bottom by $8$." }],
    }),
  ], { short: "(iv) Find the probability that this child read $4$ or more books.\nGive your answer as a fraction in its simplest form." }),
  // s24_11 Q5
  ...inQuestion("5 The table shows information about a class of $28$ students and the distances they live from their school.\n(a) Complete the table.\n(b) A student is chosen at random from the class.\nWrite down the probability that the student lives more than $1$ km from the school.", [
    qIntro("x6-intro", on(school()), { say: "Do this one on your own.", after: 7 }),
    ...tracked("filling in a table", [fillTable("x6-a", "Part (a). Fill in the empty box.", S => { inTable(S); school()(S) }, {
      at: ["near:g"], want: [8], why: (_S, v) => (v[0] === 20 ? "That is all the other students together. Take it away from $28$." : v[0] === 14 ? "The two boys' numbers make $14$. Don't forget the $6$ girls." : "All four numbers should add up to $28$."),
      walk: [{ say: "$11 + 3 + 6 = 20$ students are in the table already." }, { say: "There are $28$ students altogether. Work out $28 - 20$." }], wait: 2400,
    })]),
    ...tracked("a probability from a table", [askP("x6-b", "Part (b). What is the probability of more than $1$ km?", typing(school(true)), {
      answer: [9, 28], lead: P("more than 1 km"), slips: [{ v: "3÷28", say: "That is only the boys. The girls count too." }, { v: "6÷28", say: "That is only the girls. The boys count too." }, { v: "19÷28", say: "That is $1$ km or less. We want more than $1$ km." }, { v: "9÷19", say: "The bottom is all $28$ students." }], other: "How many students live more than $1$ km away? Put that over $28$.",
      walk: [{ say: "Look along “More than $1$ km”. Add the boys and the girls.", show: school(true, true) }, { say: "Put that over all $28$ students." }], then: school(true, true),
    })]),
  ], { short: "(a) Complete the table.\n(b) Write down the probability that the student lives more than $1$ km from the school." }),
  // s21_21 Q2(d)
  ...inQuestion("2 A survey recorded the number of people living in each of $50$ houses.\nThe bar chart shows the results.\n(d) One of these houses is chosen at random.\nFind the probability that exactly $3$ people live there.", [
    qIntro("x7-intro", on(bars(HOUSES, HOUSE)), { say: "Last one. Do it on your own.", after: 6 }),
    ...tracked("a probability from a bar chart", [askP("x7-d", "What is the probability that exactly $3$ people live there?", typing(bars(HOUSES, HOUSE)), {
      answer: [10, 50], lead: P("3 people"), slips: [{ v: "3÷50", say: "$3$ is the number of people. How many houses have $3$ people?" }, { v: "1÷6", say: "The bars are not the same height, so they are not equally likely." }, { v: "10÷40", say: "The bottom is all $50$ houses." }, { v: "28÷50", say: "Exactly $3$ means only the bar for $3$." }], other: "How tall is the bar for $3$ people? Put that over $50$.",
      walk: [{ say: "Look at the bar for $3$ people. How tall is it?", show: bars(HOUSES, HOUSE, { lit: [2] }) }, { say: "That many houses have $3$ people. Put it over all $50$." }], then: bars(HOUSES, HOUSE, { lit: [2], tex: [2] }),
    })]),
  ], { short: "(d) Find the probability that exactly $3$ people live there." }),
]

// ── the check ────────────────────────────────────────────────────────────

const PENS: Bag = { id: "pens", n: [[BLUE, 5], [ORANGE, 4], [PINK, 3]] }, BEADS: Bag = { id: "beads", n: [[BLUE, 7], [PINK, 2]] }
const ONES = [1, 2, 3, 4, 5, 6, 7, 8, 9], EIGHTS = ONES.slice(0, 8)
const THREE: Spinner = { id: "c3", parts: [{ tex: "1", w: 180 }, { tex: "2", w: 90 }, { tex: "3", w: 90 }] }, TWO: Spinner = { id: "c3b", from: 90, parts: [{ tex: "\\text{A}", w: 270 }, { tex: "\\text{B}", w: 90 }] }
const PETS: FT = { id: "pets8", v: "Number of pets", f: "Frequency", vals: [0, 1, 2, 3, 4], fs: [6, 7, 4, 2, 1], what: "pets", who: "students", one: "student", across: true }
const GOALS: FT = { id: "goals8", v: "Number of goals", f: "Frequency", vals: [0, 1, 2, 3, 4], fs: [5, 8, 6, 4, 2], what: "goals", who: "matches", one: "match", across: true }
const CHECK = checkUp("c", [
  pictured("a probability from a bag", ["A bag has $5$ blue, $4$ orange and $3$ pink counters. One counter is taken at random.", askP("c1", "Find the probability that it is orange.", typing(bag(PENS)), {
    answer: [4, 12], lead: P("orange"), slips: [{ v: "4÷8", say: "The orange counters are in the total too." }, { v: "1÷3", say: "There are more blue than pink. So count the counters, not the colours." }], other: "Count the orange counters, and put that over all the counters.", walk: [{ say: "Add up all the counters for the bottom." }],
  })], ["A box has $7$ blue beads and $2$ pink beads. One bead is taken at random.", askP("c1-like", "One more. Find the probability that it is pink.", typing(bag(BEADS)), {
    answer: [2, 9], lead: P("pink"), slips: [{ v: "2÷7", say: "The bottom is all the beads, blue and pink." }, { v: "7÷9", say: "That is the probability of blue." }], other: "Count the pink beads, and put that over all the beads.", walk: [{ say: "Add up all the beads for the bottom." }],
  })]),
  pictured("what $0$ and $1$ mean", ["The letters of the word BANANA are put in a bag. One letter is taken at random.", askP("c2", "What is the probability that it is an E?", typing(cards([..."BANANA"])), {
    answer: [0, 6], lead: P("E"), slips: [{ v: "1÷6", say: "Look at the letters. Is there an E?" }, { v: "1", say: "$1$ means certain. Is there an E at all?" }], other: "Is there an E in the word?", walk: [{ say: "There is no E, so it can't come out. Which number means impossible?" }],
  })], ["Each of these cards has an A on it. One card is taken at random.", askP("c2-like", "One more. What is the probability that it shows an A?", typing(cards([..."AAAAA"])), {
    answer: [5, 5], lead: P("A"), slips: [{ v: "1÷5", say: "That is for just one card. How many of them have an A?" }, { v: "0", say: "$0$ means impossible. How many cards have an A?" }], other: "How many of the cards have an A?", walk: [{ say: "Every card has an A, so it is certain. Which number means certain?" }],
  })]),
  pictured("parts that are not equal", ["The arrow on this spinner is spun once.", askP("c3", "Find the probability that it stops on $3$.", typing(spinner(THREE)), {
    answer: [1, 4], lead: P("3"), slips: [{ v: "1÷3", say: "The three parts are not the same size." }, { v: "3÷4", say: "$3$ is the number on it. How much of the spinner is that part?" }], other: "How many parts of that size would fill the whole spinner?", walk: [{ say: "The big part is as big as two small ones. So how many small parts make the whole spinner?" }],
  })], ["The arrow on this spinner is spun once.", askP("c3-like", "One more. Find the probability that it stops on A.", typing(spinner(TWO)), {
    answer: [3, 4], lead: P("A"), slips: [{ v: "1÷2", say: "The two parts are not the same size." }, { v: "1÷4", say: "That is the probability of B." }], other: "How many parts the size of B would fill the whole spinner?", walk: [{ say: "Four parts the size of B make the whole spinner. How many of those are A?" }],
  })]),
  pictured("“or more” and “less than”", ["One of these cards is taken at random.", askP("c4", "Find the probability of $6$ or more.", typing(cards(ONES)), {
    answer: [4, 9], lead: P("6 or more"), slips: [{ v: "3÷9", say: "“$6$ or more” has the $6$ in it too." }, { v: "5÷9", say: "That is less than $6$." }], other: "Which cards are $6$ or more? Count them.", walk: [{ say: "Start at $6$, and count on to the last card." }], then: cards(ONES, { on: [5, 6, 7, 8] }),
  })], ["One of these cards is taken at random.", askP("c4-like", "One more. Find the probability of less than $4$.", typing(cards(EIGHTS)), {
    answer: [3, 8], lead: P("less than 4"), slips: [{ v: "4÷8", say: "$4$ is not less than $4$, so leave it out." }, { v: "5÷8", say: "That is $4$ or more." }], other: "Which cards are less than $4$? Count them.", walk: [{ say: "$4$ is not less than $4$. So stop at $3$." }], then: cards(EIGHTS, { on: [0, 1, 2] }),
  })]),
  pictured("a probability from a table", ["The table shows how many pets $20$ students have. One student is chosen at random.", askP("c5", "Find the probability that the student has more than $1$ pet.", typing(ftable(PETS)), {
    answer: [7, 20], lead: P("more than 1"), slips: [{ v: "14÷20", say: "That has the students with $1$ pet in it. We want more than $1$." }, { v: "3÷5", say: "Count the students, not the parts of the table." }, { v: "4÷20", say: "Those students have exactly $2$. The ones with $3$ and $4$ count too." }], other: "Add up the students with $2$, $3$ and $4$ pets, and put that over $20$.", walk: [{ say: "More than $1$ means $2$, $3$ or $4$ pets.", show: ftable(PETS, { lit: ["r2", "r3", "r4"] }) }],
  })], ["The table shows how many goals a team scored in $25$ matches. One match is chosen at random.", askP("c5-like", "One more. Find the probability of $3$ or more goals.", typing(ftable(GOALS)), {
    answer: [6, 25], lead: P("3 or more"), slips: [{ v: "2÷25", say: "“$3$ or more” has the $3$ in it too." }, { v: "2÷5", say: "Count the matches, not the parts of the table." }, { v: "4÷25", say: "Those matches had exactly $3$ goals. The ones with $4$ count too." }], other: "Add up the matches with $3$ and $4$ goals, and put that over $25$.", walk: [{ say: "$3$ or more means $3$ or $4$ goals.", show: ftable(GOALS, { lit: ["r3", "r4"] }) }],
  })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a probability is a number from $0$ to $1$ that says how likely something is.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Count the ones you want. Put that over how many there are altogether.",
          "$0$ means impossible, $\\frac{1}{2}$ means an even chance and $1$ means certain.",
          "You can only count parts that are the same size.",
          "“$7$ or more” has the $7$ in it. “More than $7$” doesn't.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...BAGS, ...SCALE, ...PARTS_OF, ...CARDS, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["b-look", "A bag of counters"],
  ["s-even", "From $0$ to $1$"],
  ["e-spin", "Equal parts"],
  ["n-three", "Finding every one"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
