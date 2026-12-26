/**
 * Reading a cumulative frequency curve (9.6, the ninth lesson of Unit 9), on
 * the number board with the graph and the tables.
 *
 * The heights of eighty students, as a curve. The student slides a yellow dot
 * along it: over 150 cm it is level with 20, so 20 students are 150 cm or
 * shorter, and the other 60 are taller. Then the other way: level with half of
 * them, 40, it is over the median; at a quarter and three quarters it is over
 * the quartiles, and the middle half of the students are between those.
 *
 * Exam questions (read from the printed papers; each curve is the printed
 * one, taken from the page itself; answers from the mark schemes):
 * w25_11 Q15 → 24, 37; s24_22 Q9(a) → 1.33, 1.28, 1.36, table 28 18 4;
 * w24_12 Q18 → 95, 260; w23_21 Q5(b) → 56, 30, 17.5; s23_21 Q4 → 29, 18,
 * 12/100, table 14 8 4 2; s22_22 Q5(b)(ii)(iii) → 195, 215.
 *
 * Colours: the curve blue; what is moved, read or looked at yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, speak } from "./stat-kit"
import { type CF, type CO, diagram } from "./cumfreq"
import { askBetween, askFreqs, askIqr, askShare, printed, readAbove, readCurve, reader, says, slideCurve, spot } from "./cumread"

const cms = (t: string) => `${t} cm`, mins = (t: string) => `${t} minutes`, grams = (t: string) => `${t} g`
/** The curve by itself. */
const curve = (C: CF, o: CO = {}) => (S: Scene) => { pic(S); diagram(C, { on: [], curve: true, ...o })(S) }
/** The curve over the keypad, with the dot standing somewhere on it. */
const under = (C: CF, o?: { x?: number; y?: number }) => (S: Scene) => { keys(S); diagram(C, { on: [], curve: true, ...(o ? { pts: [reader(C, spot(C, o))] } : {}) })(S) }
/** A curve printed with a reading at every step along, and a few more in between where it is read. */
const steps = (a: number, d: number, ys: number[], more: Vec[] = []): Vec[] => [...ys.map((y, i): Vec => [Number((a + i * d).toFixed(4)), y]), ...more].sort((p, q) => p[0] - q[0])

// ── reading it ───────────────────────────────────────────────────────────

const H: CF = printed({
  id: "h80", who: "students", pts: [[140, 0], [145, 6], [150, 20], [154, 40], [158, 60], [163, 73], [170, 80]],
  x: [140, 170], y: [0, 80], xs: 5, ys: 10, xm: 1, ym: 2, step: [0.5, 1], xName: "Height (cm)", unit: cms,
})

const READ: Beat[] = [
  watch("a-curve", "This cumulative frequency curve shows the heights of $80$ students.", S => { pic(S); diagram(H, { on: [], curve: "slow", still: true })(S) }, 5.4),
  slideCurve("a-slide", "Slide the yellow dot along the curve until it is over $150$ cm.", H, { x: 150, wait: 1600 }),
  readCurve("a-read", "Now look across to the side. How many students are $150$ cm or shorter?", H, { x: 150, there: true, form: says("students") }),
  ask("a-above", "There are $80$ students in all. So how many are taller than $150$ cm?", under(H, { x: 150 }), {
    answer: 60, form: says("students"), slips: [{ v: "20", say: "Those are the ones who are $150$ cm or shorter. We want all the others." }], other: "Take the $20$ away from all $80$ students.",
    walk: [{ say: "$20$ of them are $150$ cm or shorter." }, { say: "All the others are taller. Take the $20$ away from the $80$." }], wait: 3000,
  }),
  readAbove("a-158", "How many students are taller than $158$ cm? You can slide the dot to help you.", H, { x: 158, form: says("students"), below: "are $158$ cm or shorter", then: S => speak(S, "The curve counts the shorter ones. So for *taller than*, take the reading away from $80$."), wait: 6400 }),
  askBetween("a-between", "How many students are between $145$ and $150$ cm? Read the count at $150$, then at $145$.", H, { a: 145, b: 150, then: S => speak(S, "The count went up from $6$ to $20$. So $14$ students are between those heights."), wait: 5600 }),
]

// ── the median ───────────────────────────────────────────────────────────

const halves: CO = {
  areas: [
    { id: "lo", pts: [[140, 0], [170, 0], [170, 40], [140, 40]], col: YELLOW, op: 0.13, edge: false, tex: "40\\text{ are shorter}", labAt: [163, 20], at: 0.2 },
    { id: "hi", pts: [[140, 40], [170, 40], [170, 80], [140, 80]], col: BLUE, op: 0.13, edge: false, tex: "40\\text{ are taller}", labAt: [146.5, 60], at: 1.4 },
  ],
}
const MEDIAN: Beat[] = [
  ask("m-half", "The *median* is the height in the middle. What is half of the $80$ students?", under(H), {
    answer: 40, calc: true, form: says("half"), slips: [{ v: "20", say: "That is a quarter of them. What is half of $80$?" }], other: "Divide $80$ by $2$.", walk: [{ say: "Half means divide by $2$." }], wait: 2400,
  }),
  slideCurve("m-slide", "Slide the dot until it is level with $40$ on the side.", H, { y: 40, then: S => { diagram(H, { on: [], curve: true, still: true, pts: [reader(H, spot(H, { y: 40 }))], ...halves })(S); speak(S, "Half of the students are shorter than this, and half are taller.") }, wait: 6200 }),
  readCurve("m-read", "Now look down to the bottom. What is the median height?", H, { y: 40, there: true, form: says("median", "cm"), then: S => speak(S, "So for the median, go across from half of the total, then down."), wait: 5600 }),
]

// ── the quartiles ────────────────────────────────────────────────────────

const quarters: CO = {
  still: true,
  areas: [0, 1, 2, 3].map(i => ({ id: `q${i}`, pts: [[140, i * 20], [170, i * 20], [170, i * 20 + 20], [140, i * 20 + 20]] as Vec[], col: YELLOW, op: i % 2 ? 0.07 : 0.17, edge: false, tex: "20", labAt: [167, i * 20 + 9] as Vec, at: 1.4 + i * 0.9 })),
}
const QUARTERS: Beat[] = [
  watch("q-four", "Now split the $80$ students into four equal parts. That is $20$ students in each part.", curve(H, quarters), 7.6),
  readCurve("q-lower", "The *lower quartile* is a quarter of the way up. Go across from $20$, then down.", H, { y: 20, form: says("lower quartile", "cm"), wait: 2800 }),
  ask("q-three", "The *upper quartile* is three quarters of the way up. What is three quarters of $80$?", under(H), {
    answer: 60, calc: true, form: (_S, box) => says("\\tfrac{3}{4} \\times 80", undefined, true)(_S, box), slips: [{ v: "20", say: "That is one quarter. We want three of them." }, { v: "40", say: "That is two quarters. We want three of them." }], other: "One quarter of $80$ is $20$. Take three of those.",
    walk: [{ say: "One quarter of $80$ is $80 \\div 4 = 20$." }, { say: "Three quarters is three of those." }], wait: 2400,
  }),
  readCurve("q-upper", "Go across from $60$, then down. What is the upper quartile?", H, { y: 60, form: says("upper quartile", "cm"), wait: 2800 }),
  askIqr("q-iqr", "The *interquartile range* is the upper quartile take away the lower quartile. Work it out.", H, { unit: "cm", then: S => speak(S, "The middle half are between $150$ and $158$ cm. The $8$ cm tells us how spread out they are."), wait: 6800 }),
]

// ── any part of the way up ───────────────────────────────────────────────

const PART: Beat[] = [
  ask("p-30", "$30\\%$ of the students are below the *30th percentile*. What is $30\\%$ of $80$?", under(H), {
    answer: 24, calc: true, dec: true, form: (_S, box) => says("30\\%\\text{ of }80", undefined, true)(_S, box), slips: [{ v: "56", say: "That is the other $70\\%$. We want $30\\%$ of $80$." }, { v: "30", say: "That is the percentage. Find $30\\%$ of the $80$ students." }], other: "Divide $30$ by $100$, then multiply by $80$.",
    walk: [{ say: "$30\\%$ is $\\tfrac{30}{100}$." }, { say: "Work out $\\tfrac{30}{100} \\times 80$." }], wait: 2400,
  }),
  readCurve("p-read", "Go across from $24$, then down. What is the 30th percentile?", H, { y: 24, form: says("30th percentile", "cm"), then: S => speak(S, "The median is the 50th percentile. The quartiles are the 25th and the 75th."), wait: 7600 }),
  ask("p-tall", "The $8$ tallest students join the basketball team. How many students are shorter than them?", under(H), {
    answer: 72, form: says("shorter"), slips: [{ v: "8", say: "Those are the tallest ones. How many are left?" }], other: "Take the $8$ away from all $80$ students.", walk: [{ say: "There are $80$ students in all." }, { say: "Take away the $8$ tallest." }], wait: 2400,
  }),
  readCurve("p-tall2", "Go across from $72$, then down. How tall must a student be to join the team?", H, { y: 72, form: says("height", "cm"), slips: [{ v: 145.5, tol: 0.6, say: "That is level with $8$. Those are the $8$ shortest students." }], then: S => speak(S, "The curve counts from the shortest up. So for the tallest $8$, we went to $72$."), wait: 5800 }),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1 = printed({ id: "jour", who: "journeys", pts: steps(0, 5, [0, 3, 8, 14.9, 23, 31.9, 40, 47.3, 54, 58.4, 60]), x: [0, 50], y: [0, 60], xs: 10, ys: 10, xm: 1, ym: 1, step: [0.5, 1], xName: "Time (minutes)", unit: mins })
const X2 = printed({ id: "tree", who: "trees", pts: steps(1.1, 0.05, [0, 1.7, 6, 15.2, 30.4, 45.4, 58, 68.7, 76, 79.2, 80]), x: [1.1, 1.6], y: [0, 80], xs: 0.1, ys: 10, xm: 0.02, ym: 2, step: [0.01, 1], xName: "Height (m)", unit: t => `${t} m` })
const X3 = printed({
  id: "onion", who: "onions", x: [100, 350], y: [0, 60], xs: 50, ys: 10, xm: 5, ym: 1, step: [1, 1], xName: "Mass (grams)", unit: grams,
  pts: steps(100, 10, [0, 0.7, 1.6, 2.6, 3.7, 5, 6.4, 7.9, 9.6, 11.4, 13.7, 16.8, 21.2, 25.9, 30.2, 33.6, 36, 37.8, 39.7, 41.9, 45, 48.9, 52.4, 55.5, 58, 60]),
})
const X4 = printed({
  id: "work", who: "workers", x: [0, 100], y: [0, 160], xs: 10, ys: 20, xm: 2, ym: 4, step: [1, 1], xName: "Time (minutes)", unit: mins,
  pts: steps(0, 5, [0, 4.7, 10, 18, 28, 42.8, 56, 71.3, 85.4, 98.3, 110.6, 122.2, 132, 138.6, 144.7, 149.9, 154, 156.6, 158.3, 159.4, 160], [[24, 40], [38, 80], [54, 120]]),
})
const X5 = printed({ id: "fuel", who: "customers", pts: steps(10, 5, [0, 5.3, 14, 30.9, 52, 62.9, 72, 79.7, 86, 90.3, 94, 96.3, 98, 99, 100], [[24, 25], [29.1, 50], [41.9, 75], [52, 88]]), x: [10, 80], y: [0, 100], xs: 10, ys: 10, xm: 2, ym: 2, step: [1, 1], xName: "Fuel (litres)", unit: t => `${t} litres` })
const X6 = printed({
  id: "puz", who: "adults", x: [50, 300], y: [0, 120], xs: 50, ys: 20, xm: 5, ym: 2, step: [1, 1], xName: "Time (seconds)", unit: t => `${t} seconds`,
  pts: steps(50, 12.5, [0, 0.8, 2.3, 4.5, 7.9, 12.6, 18, 23.9, 29.9, 37.3, 45, 53.9, 66, 81, 97.7, 107.5, 112, 114.8, 116.9, 118.6, 120], [[195, 60], [214.8, 84]]),
})

const EXAM: Beat[] = [
  // w25_11 Q15
  ...inQuestion("15 The cumulative frequency diagram shows information about journey times.\nUse the cumulative frequency diagram to find an estimate for\n(a) the median\n(b) the number of journeys that took $20$ minutes or more.", [
    qIntro("x1-intro", curve(X1), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    ask("x1-half", "Look at the top of the curve. There are $60$ journeys. What is half of them?", under(X1), { answer: 30, calc: true, form: says("half"), other: "Divide $60$ by $2$.", walk: [{ say: "Half means divide by $2$." }], wait: 2200 }),
    readCurve("x1-a", "Now part (a). Go across from $30$, then down.", X1, { y: 30, form: says("median", "minutes") }),
    readCurve("x1-less", "Part (b). First find how many journeys took less than $20$ minutes.", X1, { x: 20, form: says("less than 20 minutes"), wait: 2600 }),
    readAbove("x1-b", "So how many of the $60$ journeys took $20$ minutes or more?", X1, { x: 20, form: says("journeys"), below: "took less than $20$ minutes" }),
  ], { short: "Find an estimate for\n(a) the median\n(b) the number of journeys that took $20$ minutes or more." }),
  // s24_22 Q9(a)
  ...inQuestion("9 A shop sells two varieties of apple tree.\n(a) The cumulative frequency diagram shows the heights, in metres, of $80$ Variety $A$ trees.\n(i) Use the diagram to estimate\n(a) the median\n(b) the $30$th percentile.\n(ii) Trees with a height greater than $y$ m are graded Class I.\n$\\tfrac{2}{5}$ of the $80$ trees are graded Class I.\nFind the value of $y$.\n(iii) Complete the frequency table for the heights of the Variety $A$ trees.", [
    qIntro("x2-intro", curve(X2), { say: "This one has more parts. We'll do it together too.", after: 9 }),
    readCurve("x2-med", "There are $80$ trees. So go across from $40$ to find the median.", X2, { y: 40, form: says("median", "m") }),
    readCurve("x2-30", "$30\\%$ of $80$ is $24$. So go across from $24$ to find the 30th percentile.", X2, { y: 24, form: says("30th percentile", "m") }),
    ask("x2-32", "Now part (ii). How many trees is $\\tfrac{2}{5}$ of $80$?", under(X2), {
      answer: 32, calc: true, form: (_S, box) => says("\\tfrac{2}{5} \\times 80", undefined, true)(_S, box), slips: [{ v: "16", say: "That is one fifth. We want two of them." }], other: "Divide $80$ by $5$, then multiply by $2$.", walk: [{ say: "One fifth of $80$ is $80 \\div 5 = 16$." }, { say: "Two fifths is two of those." }], wait: 2200,
    }),
    ask("x2-48", "Those $32$ are the tallest trees. How many trees are shorter than them?", under(X2), { answer: 48, form: says("shorter"), slips: [{ v: "32", say: "Those are the tallest ones. How many are left?" }], other: "Take the $32$ away from all $80$ trees.", walk: [{ say: "There are $80$ trees in all. Take away the $32$ tallest." }], wait: 2200 }),
    readCurve("x2-y", "So go across from $48$, then down.", X2, { y: 48, form: says("y", undefined, true), slips: [{ v: 1.304, tol: 0.008, say: "That is level with $32$. Those are the shortest $32$ trees. Go across from $48$." }] }),
    askFreqs("x2-iii", "Part (iii). For each group, read the count at its two ends. Then take away.", X2, { head: "Height\n($h$ m)", letter: "h", ends: [1.1, 1.2, 1.3, 1.4, 1.5, 1.6], given: 2, dp: 1, then: S => speak(S, "$6 + 24 + 28 + 18 + 4 = 80$. That is all of the trees, so it is right."), wait: 5400 }),
  ], {
    short: "(i) Estimate (a) the median (b) the $30$th percentile.",
    shorts: { ...Object.fromEntries(["x2-32", "x2-48", "x2-y"].map(k => [k, "(ii) Trees with a height greater than $y$ m are graded Class I.\n$\\tfrac{2}{5}$ of the $80$ trees are graded Class I. Find the value of $y$."])), "x2-iii": "(iii) Complete the frequency table for the heights of the Variety $A$ trees." },
  }),
  // w24_12 Q18
  ...inQuestion("18 Lin records the masses, in grams, of $60$ onions.\nThe cumulative frequency diagram shows her results.\n(a) Use the diagram to find an estimate for the interquartile range.\n(b) An onion is large if its mass is at least $N$ grams.\n$24$ of the $60$ onions are large.\nFind the value of $N$.", [
    qIntro("x3-intro", curve(X3), { say: "Do this one on your own.", after: 7 }),
    ...tracked("the interquartile range", [askIqr("x3-a", "Part (a). Find the interquartile range.", X3, { unit: "g" })]),
    ...tracked("the largest ones", [readCurve("x3-b", "Part (b). $24$ of the $60$ onions are large. Find $N$.", X3, { y: 36, form: says("N", undefined, true), slips: [{ v: 225.9, tol: 3, say: "That is level with $24$. Those are the $24$ lightest onions. We want the heaviest ones." }], walk: [{ say: "The large ones are the $24$ heaviest. So $60 - 24 = 36$ onions are lighter than $N$." }] })]),
  ], { short: "(a) Find an estimate for the interquartile range.", shorts: { "x3-b": "(b) An onion is large if its mass is at least $N$ grams.\n$24$ of the $60$ onions are large. Find the value of $N$." } }),
  // w23_21 Q5(b)
  ...inQuestion("5 (b) $160$ workers at the business park are asked the time taken, in minutes, for their journey to work.\nThe results are shown in the cumulative frequency diagram.\nUse the diagram to estimate\n(i) the number of workers whose journey took less than $30$ minutes\n(ii) the interquartile range\n(iii) the percentage of workers whose journey took longer than $1$ hour.", [
    qIntro("x4-intro", curve(X4), { say: "Here is the next one.", after: 7 }),
    ...tracked("a count from the curve", [readCurve("x4-i", "Part (i). How many workers took less than $30$ minutes?", X4, { x: 30, form: says("workers") })]),
    ...tracked("the interquartile range", [askIqr("x4-ii", "Part (ii). Find the interquartile range.", X4, { unit: "minutes" })]),
    ...tracked("more than a value", [readAbove("x4-iii", "Part (iii). What percentage took longer than $1$ hour?", X4, { x: 60, percent: true, form: says("percentage", "%"), below: "took $1$ hour or less", first: [{ say: "The bottom is in minutes. $1$ hour is $60$ minutes." }] })]),
  ], { short: "Use the diagram to estimate\n(i) the number of workers whose journey took less than $30$ minutes", shorts: { "x4-ii": "Use the diagram to estimate\n(ii) the interquartile range", "x4-iii": "Use the diagram to estimate\n(iii) the percentage of workers whose journey took longer than $1$ hour." } }),
  // s23_21 Q4
  ...inQuestion("4 The cumulative frequency diagram shows the amount of fuel, $f$ litres, bought by $100$ customers at a service station one day.\n(a) Use the diagram to estimate\n(i) the median\n(ii) the interquartile range.\n(b) That day the price of a litre of fuel at the service station was $\\text{\\textdollar}1.75$.\nUse the diagram to find the fraction of customers who spent more than $\\text{\\textdollar}91.00$ on fuel.\n(c) Complete the frequency table for the amount of fuel bought by these $100$ customers.", [
    qIntro("x5-intro", curve(X5), { say: "Here is a longer one. Take your time to read it.", after: 9 }),
    ...tracked("the median", [readCurve("x5-i", "Part (a)(i). Find the median.", X5, { y: 50, form: says("median", "litres"), walk: [{ say: "There are $100$ customers. Half of them is $50$." }] })]),
    ...tracked("the interquartile range", [askIqr("x5-ii", "Part (a)(ii). Find the interquartile range.", X5, { unit: "litres" })]),
    ask("x5-52", "Part (b) is new, so we'll do it together. How many litres can you buy for $\\text{\\textdollar}91$?", under(X5), {
      answer: 52, calc: true, dec: true, form: says("litres"), slips: [{ v: "159.25", say: "One litre costs $\\text{\\textdollar}1.75$. How many times does that go into $\\text{\\textdollar}91$?" }], other: "Divide $91$ by the price of one litre, $1.75$.", walk: [{ say: "One litre costs $\\text{\\textdollar}1.75$." }, { say: "Divide $91$ by $1.75$." }], wait: 2400,
    }),
    readAbove("x5-12", "So we want the customers who bought more than $52$ litres. How many is that?", X5, { x: 52, form: says("customers"), below: "bought $52$ litres or less", keep: "fuel" }),
    askShare("x5-b", "What fraction of the $100$ customers is that?", X5, { keep: "fuel", count: 12, x: 52 }),
    ...tracked("the frequencies", [askFreqs("x5-c", "Part (c). Complete the frequency table.", X5, { head: "Fuel\n($f$ litres)", letter: "f", ends: [10, 20, 30, 40, 50, 60, 70, 80], given: 3 })]),
  ], {
    short: "(a) Use the diagram to estimate\n(i) the median (ii) the interquartile range.",
    shorts: { ...Object.fromEntries(["x5-52", "x5-12", "x5-b"].map(k => [k, "(b) The price of a litre of fuel was $\\text{\\textdollar}1.75$.\nFind the fraction of customers who spent more than $\\text{\\textdollar}91.00$ on fuel."])), "x5-c": "(c) Complete the frequency table for the amount of fuel bought by these $100$ customers." },
  }),
  // s22_22 Q5(b)(ii)(iii)
  ...inQuestion("5 (b) A group of adults also completed this puzzle.\nA cumulative frequency diagram for their times is shown.\n(ii) Use the cumulative frequency diagram to find an estimate of the median.\n(iii) $55\\%$ of the adults took between $125$ seconds and $k$ seconds to complete the puzzle.\nUse the cumulative frequency diagram to find the value of $k$.", [
    qIntro("x6-intro", curve(X6), { say: "Last one. Do part (ii) on your own.", after: 7 }),
    ...tracked("the median", [readCurve("x6-ii", "Part (ii). Find the median.", X6, { y: 60, form: says("median", "seconds"), walk: [{ say: "Look at the top of the curve. There are $120$ adults." }, { say: "Half of them is $60$." }] })]),
    ask("x6-66", "Part (iii) is harder, so we'll do it together. How many adults is $55\\%$ of $120$?", under(X6), {
      answer: 66, calc: true, dec: true, form: (_S, box) => says("55\\%\\text{ of }120", undefined, true)(_S, box), slips: [{ v: "54", say: "That is the other $45\\%$. We want $55\\%$ of $120$." }], other: "Divide $55$ by $100$, then multiply by $120$.", walk: [{ say: "$55\\%$ is $\\tfrac{55}{100}$." }, { say: "Work out $\\tfrac{55}{100} \\times 120$." }], wait: 2400,
    }),
    readCurve("x6-18", "Those $66$ come after $125$ seconds. How many adults took $125$ seconds or less?", X6, { x: 125, form: says("adults"), keep: "puz", wait: 2600 }),
    ask("x6-84", "We start at that count, and $66$ more adults come next. What is the count at $k$?", under(X6, { x: 125 }), {
      answer: S => ((S.saved.puz as number | undefined) ?? 18) + 66, form: says("count"), slips: S => { const v = (S.saved.puz as number | undefined) ?? 18; return [{ v: String(66 - v), say: `The count keeps going up. Add the $66$ to the $${v}$.` }, { v: "66", say: `There were $${v}$ adults before those. Add them too.` }] },
      other: S => `Add the $66$ to the $${(S.saved.puz as number | undefined) ?? 18}$.`, walk: [{ say: "The count at $125$ seconds is the one you just read." }, { say: "$66$ more adults come after that. Add them on." }], wait: 2400,
    }),
    readCurve("x6-k", "So go across from there, then down. What is $k$?", X6, { y: 84, form: says("k", undefined, true) }),
  ], { short: "(ii) Find an estimate of the median.", shorts: Object.fromEntries(["x6-66", "x6-18", "x6-84", "x6-k"].map(k => [k, "(iii) $55\\%$ of the adults took between $125$ seconds and $k$ seconds to complete the puzzle. Find the value of $k$."])) }),
]

// ── the check ────────────────────────────────────────────────────────────

const A = printed({ id: "ca", who: "students", pts: [[0, 0], [10, 3], [20, 10], [26, 20], [33, 30], [40, 36], [50, 40]], x: [0, 50], y: [0, 40], xs: 10, ys: 10, xm: 1, ym: 1, step: [0.5, 1], xName: "Marks", unit: t => `${t} marks` })
const B = printed({ id: "cb", who: "apples", pts: [[100, 0], [120, 5], [138, 15], [150, 30], [162, 45], [180, 56], [200, 60]], x: [100, 200], y: [0, 60], xs: 20, ys: 10, xm: 2, ym: 1, step: [1, 1], xName: "Mass (g)", unit: grams })
const onA = "The cumulative frequency diagram shows the marks of $40$ students.", onB = "The cumulative frequency diagram shows the masses of $60$ apples."

const CHECK = checkUp("c", [
  pictured("the median", [onA, readCurve("c1", "Find the median.", A, { y: 20, form: says("median", "marks"), walk: [{ say: "Half of $40$ is $20$." }] })], [onB, readCurve("c1-like", "One more. Find the median.", B, { y: 30, form: says("median", "g"), walk: [{ say: "Half of $60$ is $30$." }] })]),
  pictured("the interquartile range", [onA, askIqr("c2", "Find the interquartile range.", A, { unit: "marks" })], [onB, askIqr("c2-like", "One more. Find the interquartile range.", B, { unit: "g" })]),
  pictured("more than a value", [onA, readAbove("c3", "How many students got more than $40$ marks?", A, { x: 40, form: says("students"), below: "got $40$ marks or less" })], [onB, readAbove("c3-like", "One more. How many apples are heavier than $180$ g?", B, { x: 180, form: says("apples"), below: "are $180$ g or lighter" })]),
  pictured("a percentile", [onA, readCurve("c4", "Find the 90th percentile.", A, { y: 36, form: says("90th percentile", "marks"), walk: [{ say: "$90\\%$ of $40$ is $36$." }] })], [onB, readCurve("c4-like", "One more. Find the 25th percentile.", B, { y: 15, form: says("25th percentile", "g"), walk: [{ say: "$25\\%$ of $60$ is $15$." }] })]),
  pictured("between two values", [onA, askBetween("c5", "How many students got between $20$ and $33$ marks?", A, { a: 20, b: 33 })], [onB, askBetween("c5-like", "One more. How many apples are between $138$ g and $162$ g?", B, { a: 138, b: 162 })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, you can read the curve in two ways.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "To find how many, go up from the bottom to the curve, then across.",
          "To find how many are above a value, take that count away from the total.",
          "For the median, go across from half of the total, then down.",
          "The quartiles are at a quarter and three quarters of the total. Take the lower one from the upper one to get the interquartile range.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...READ, ...MEDIAN, ...QUARTERS, ...PART, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["a-curve", "Reading the curve"],
  ["m-half", "The median"],
  ["q-four", "The quartiles"],
  ["p-30", "Any part of the way up"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
