/**
 * Averages from a table (9.3, the fifth lesson of Unit 9), on the number board
 * with the people and the tables.
 *
 * Ten students each say how many brothers they have. The student counts them
 * into a table, so every number in it is still a pile of people. For the mean
 * each student stands under their brothers: 4 students with 3 brothers each
 * are 12 brothers, and that is what "number × frequency" means. For the median
 * the ten stand in order, the student crosses off from both ends, and then
 * does the same by counting along the table. The mode is the number with the
 * most people, never how many people there are.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s22_11 Q7 → 1, 1.8 [4]; s18_11 Q7 → 5, 4, 3.85, 90° [6];
 * w23_21 Q8(a) → 1, 2, 1.95 [5]; s20_11 Q12 → 2, 2.75 [4]; s13_12 Q19 → 1,
 * 2.1, 34 [4]; w21_11 Q16(a) → 17 [3]; s18_22 Q2(b) → p = 8, q = 9 [4];
 * w12_12 Q9 → 6, 11 [2].
 *
 * Colours: students blue; brothers (the number each one says) pink; what is
 * looked at yellow; right answers green.
 */

import { applyParts } from "../chapter"
import { atom, frac, op, row, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, PINK, YELLOW, isCompact, resetBeat } from "./scene"
import { type Beat, ask, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { type PBox, type PDot, type PLab, people } from "./people"
import { cells } from "./dtable"
import { type Lined, fromEnds, lined } from "./lineup"
import { type Chart, bars } from "./barchart"
import { type FT, askTableMode, askTableRange, countCol, ftable, meanSlips, meanWalk, modeOf, nth, ownMean, ownMedian, products, soFar, timesCol, totalF, twoGaps } from "./freqtable"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { fillTable, inTable, keys, pic, speak, tapOn } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const M = (v: number) => String(v).replace("-", "−")
const eqBox = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box])
const each = <A,>(T: FT, f: (i: number) => A): A[] => T.vals.map((_, i) => f(i))

// ── ten students and their brothers ──────────────────────────────────────

const BRO: FT = { id: "bro", v: "Number of\nbrothers", f: "Number of\nstudents", vals: [0, 1, 2, 3], fs: [1, 3, 2, 4], what: "brothers", who: "students", one: "student", tint: true }
/** What each of the ten says, in order; `it0` has the fewest brothers. And where they stand at first. */
const TEN = [0, 1, 1, 1, 2, 2, 3, 3, 3, 3], MIX = [1, 6, 4, 0, 7, 2, 8, 5, 9, 3]
const DW = 1.2
const student = (i: number, at: Vec, o: Partial<PDot> & { wait?: number } = {}) => ({ id: `it${i}`, at, tex: String(TEN[i]), col: BLUE, ...o })
/** All ten in a row as they were asked (on a phone, in two rows). */
const asked10 = (S: Scene) => {
  const per = isCompact(S) ? 5 : 10
  people(S, { view: [0, per * DW, 0, 10 / per * DW], r: 0.46, dots: MIX.map((i, k) => student(i, [((k % per) + 0.5) * DW, (10 / per - 0.5 - Math.floor(k / per)) * DW], { wait: k * 0.12 })) })
}
/** The same ten in piles, one for each answer. */
const inPiles = (o: { lit?: number } = {}) => (S: Scene) => {
  const seen = [0, 0, 0, 0], W = 2.2
  people(S, {
    view: [0, 4 * W, 0, 4.3], r: 0.46,
    boxes: [0, 1, 2, 3].map((v): PBox => ({ id: `v${v}`, x0: v * W + 0.3, x1: (v + 1) * W - 0.3, y0: 0, y1: 4.2, fill: o.lit === v ? 0.14 : 0.03, edge: false, lit: o.lit === v, col: BLUE, name: v === 1 ? "$1$ brother" : `$${v}$ brothers` })),
    dots: TEN.map((v, i) => ({ ...student(i, [(v + 0.5) * W, seen[v]++ * 1.02 + 0.55]), wait: i * 0.06, dur: 0.9 })),
    lines: [{ id: "base", a: [0, 0], b: [4 * W, 0] }],
  })
}
/** Each student under their brothers. `on`: only those with this many are looked at. `level`: a line at the mean. */
const family = (o: { on?: number; level?: boolean } = {}) => (S: Scene) => {
  const top = 1.05, r = 0.36, dim = (v: number) => (o.on === undefined || o.on === v ? 1 : 0.22)
  people(S, {
    view: [0, 10 * DW, 0, top + 3 * 0.9 + 0.1], r: 0.46,
    dots: [
      ...TEN.map((v, i) => student(i, [(i + 0.5) * DW, 0.5], { op: dim(v) })),
      ...TEN.flatMap((v, i) => Array.from({ length: v }, (_, j) => ({ id: `b${i}-${j}`, at: [(i + 0.5) * DW, top + 0.42 + j * 0.9] as Vec, r, col: PINK, op: dim(v), wait: 0.5 + i * 0.1 + j * 0.06 }))),
    ],
    lines: o.level ? [{ id: "lv", a: [0, top + 1.9 * 0.9], b: [10 * DW, top + 1.9 * 0.9], col: YELLOW, dash: true, w: 2.4 }] : [],
  })
}
const TENL: Lined = { items: TEN, move: true, given: true, w: DW }
/** The ten in order, some ringed, with their places written under them. */
const tenInLine = (o: { ring?: number[]; places?: number[] } = {}) => (S: Scene) => {
  people(S, {
    view: [0, 10 * DW, -0.9, 1.1], r: 0.46,
    dots: TEN.map((_, i) => student(i, [(i + 0.5) * DW, 0.55], { ring: o.ring?.includes(i) ? YELLOW : undefined })),
    labs: (o.places ?? []).map((k): PLab => ({ id: `pl${k}`, at: [(k - 0.5) * DW, -0.5], tex: nth(k), phrase: true, col: YELLOW, size: 0.85 })),
  })
}

const TABLE: Beat[] = [
  watch("tb-ask", "How many brothers do these ten students have? Each dot shows an answer.", S => { pic(S); asked10(S) }, 6),
  watch("tb-piles", "Let's put them in piles, one for each answer.", S => { pic(S); inPiles()(S) }, 4.4),
  fillTable("tb-fill", "How many students are in each pile? Fill in the table.", S => { inTable(S); S.beside = 0.56; inPiles()(S); ftable({ ...BRO, fs: [null, null, null, null] })(S) }, {
    at: each(BRO, i => `r${i}:f`), want: [1, 3, 2, 4], why: (_S, _v, i) => `Count the dots in the pile for $${i}$ again.`,
    walk: [{ say: "Look at the first pile. It has one dot, so write $1$." }, { say: "Now count the dots in the other piles." }],
  }),
  ask("tb-all", "How many students is that altogether?", S => { keys(S); S.beside = 0.56; inPiles()(S); ftable(BRO, { lit: ["f"] })(S) }, {
    answer: 10, calc: true, form: eqBox("students"),
    slips: [{ v: "4", say: "That is how many piles there are. Add the students in all of them." }, { v: "6", say: "That adds the numbers of brothers. Add the numbers of students." }],
    other: "Add the numbers of students.", walk: [{ say: "Add the numbers in the second column." }, { say: "Work out $1 + 3 + 2 + 4$." }],
  }),
]

// ── the mode and the range ───────────────────────────────────────────────

const CARS: FT = { id: "cars", v: "Number of\ncars", f: "Number of\nhouses", vals: [0, 1, 2, 3], fs: [3, 8, 6, 3], what: "cars", who: "houses", one: "house", tint: true }
const MODE: Beat[] = [
  tapOn("mo-tap", "Which number of brothers comes most often? Tap it in the table.", S => { pic(S); S.beside = 0.56; inPiles()(S); ftable(BRO, { tap: "cell", want: "r3:k-bro" })(S) }, {
    check: (_S, k) => {
      const [r, h] = k.split(":")
      if (r !== "r3") return "Look for the biggest number of students."
      return h === "f" ? "$4$ is how many students gave that answer. Tap the answer itself." : true
    },
    then: S => { inPiles({ lit: 3 })(S); cells(S, { "r3:k-bro": { tex: "3", state: "ok" } }); speak(S, "So the *mode* is $3$. It isn't $4$, because $4$ is how many students said it.") }, wait: 5200,
  }),
  askTableRange("ra-cars", "This table shows how many cars some houses have. What is the range?", CARS, { then: S => speak(S, "The range is $3 - 0 = 3$ cars."), wait: 3800 }),
]

// ── the mean ─────────────────────────────────────────────────────────────

const xTen = (f: (i: number) => boolean) => timesCol(BRO, f, "Brothers ×\nstudents")
const MEAN: Beat[] = [
  watch("mn-fam", "Here are the ten students again. The pink dots are their brothers.", S => { pic(S); family()(S) }, 5),
  ask("mn-four", "Each of these $4$ students has $3$ brothers. How many brothers is that altogether?", S => { keys(S); family({ on: 3 })(S) }, {
    answer: 12, calc: true, form: eqBox("brothers"),
    slips: [{ v: "7", say: "Each student has $3$, so it is $3$ four times. Multiply." }, { v: "3", say: "That is for one student. There are $4$ of them." }, { v: "4", say: "That is how many students. Count their brothers." }],
    other: "It is $3$ brothers, four times.", walk: [{ say: "Each of the $4$ students has $3$ brothers." }, { say: "Work out $3 \\times 4$." }],
  }),
  fillTable("mn-col", "In the table, we multiply the brothers by the students. Fill in the others.", S => { inTable(S); S.beside = 0.56; family()(S); ftable(BRO, { cols: [xTen(i => i === 3)] })(S) }, {
    at: ["r0:x", "r1:x", "r2:x"], want: [0, 3, 4],
    why: (_S, v, i) => (i === 0 ? "This student has no brothers, so it is $0$." : `$${BRO.fs[i]}$ students have $${i}$ ${i === 1 ? "brother" : "brothers"} each. That is $${i} \\times ${BRO.fs[i]}$${v[i] === i + Number(BRO.fs[i]) ? ", not $+$" : ""}.`),
    walk: [{ say: "$1$ student has $0$ brothers. That is $0 \\times 1$." }, { say: "$3$ students have $1$ brother each. That is $1 \\times 3$." }, { say: "$2$ students have $2$ brothers each. That is $2 \\times 2$." }],
  }),
  ask("mn-sum", "How many brothers do they have altogether?", S => { keys(S); S.beside = 0.56; family()(S); ftable(BRO, { cols: [xTen(() => true)], lit: ["x"] })(S) }, {
    answer: 19, calc: true, form: eqBox("brothers"), slips: [{ v: "10", say: "That is how many students there are. Add the last column." }, { v: "6", say: "Each number has to count as many times as it comes. Add the last column." }],
    other: "Add the numbers in the last column.", walk: [{ say: "Add the last column. Work out $0 + 3 + 4 + 12$." }],
  }),
  ask("mn-mean", "There are $19$ brothers and $10$ students. What is the mean?", S => { keys(S); S.beside = 0.56; family()(S); ftable(BRO, { cols: [xTen(() => true)] })(S) }, {
    answer: 1.9, calc: true, form: eqBox("mean"),
    slips: [{ v: "4.75", say: "There are $10$ students, not $4$. Divide by $10$." }, { v: "190", say: "The mean shares them out equally, so divide." }, { v: "0.5263", tol: 0.005, say: "That is the wrong way round. Divide the brothers by the students." }, { v: "19", say: "That is the total. Now divide it by the $10$ students." }],
    other: "Share the $19$ out equally between the $10$ students.", walk: [{ say: "The mean is the total divided by how many students there are." }, { say: "Work out $19 \\div 10$." }],
    then: S => { family({ level: true })(S); speak(S, "The dashed line is at $1.9$. That is what each one would have if they were all the same.") }, wait: 5600,
  }),
  watch("mn-rule", "So multiply each number by its *frequency* and add. Then divide by the total frequency.", S => {
    pic(S)
    room(S, false, 2.4)
    ftable(BRO, { cols: [xTen(() => true)] })(S)
    S.eqFn = () => row([atom("ml", words("mean")), op("me", "="), frac("mf", atom("mt", "0 + 3 + 4 + 12"), atom("mn", "1 + 3 + 2 + 4")), op("me2", "="), frac("mg", atom("mt2", "19"), atom("mn2", "10")), op("me3", "="), atom("ma", "1.9")])
  }, 7.4),
  pickBeat("mn-omar", "Omar divides $19$ by $4$ and gets $4.75$. How can you tell it is wrong?", S => { pic(S); ftable(BRO, { cols: [xTen(() => true)] })(S) }, {
    options: ["It isn't a whole number", "No one has more than $3$"], answer: 1,
    notes: { 0: "A mean doesn't have to be a whole number." },
    rightNote: "The mean is never above the highest number. Omar divided by $4$ rows, not by $10$ students.", after: 5800,
  }),
  fillTable("mn-cars", "Now find the mean number of cars. Fill in the last column first.", S => { inTable(S); ftable(CARS, { cols: [timesCol(CARS, () => false)] })(S) }, {
    at: each(CARS, i => `r${i}:x`), want: products(CARS), why: (_S, _v, i) => `$${CARS.fs[i]}$ houses have $${i}$ ${i === 1 ? "car" : "cars"} each. That is $${i} \\times ${CARS.fs[i]}$.`,
    walk: [{ say: "Multiply each number of cars by the houses beside it." }, { say: "Start with $0 \\times 3$, then $1 \\times 8$." }],
  }),
  ask("mn-cars2", "Now add up what you need, and find the mean.", S => { keys(S); ftable(CARS, { cols: [timesCol(CARS)] })(S) }, {
    answer: 1.45, calc: true, form: eqBox("mean"), slips: meanSlips(CARS).map(s => ({ ...s, v: String(s.v) })), other: "Divide all the cars by all the houses.", walk: [{ say: "All the cars make $0 + 8 + 12 + 9 = 29$." }, { say: "All the houses make $3 + 8 + 6 + 3 = 20$." }, { say: "Work out $29 \\div 20$." }],
  }),
]

// ── the median ───────────────────────────────────────────────────────────

const PETS: FT = { id: "pets", v: "Number of\npets", f: "Number of\nstudents", vals: [0, 1, 2, 3, 4], fs: [7, 7, 2, 8, 1], what: "pets", who: "students", one: "student", tint: true }
const SHOES: FT = { id: "cups", v: "Cups of\ntea", f: "Number of\npeople", vals: [0, 1, 2, 3], fs: [3, 7, 6, 4], what: "cups", who: "people", one: "person", tint: true }
/** Twenty-five people in a line, the middle one ringed. */
const line25 = (o: { mid?: boolean } = {}) => (S: Scene) => people(S, {
  view: [0, 25, -1.9, 1.2], r: 0.4,
  dots: Array.from({ length: 25 }, (_, i) => ({ id: `w${i}`, at: [i + 0.5, 0.6] as Vec, col: o.mid && i === 12 ? YELLOW : BLUE, op: o.mid && i !== 12 ? 0.55 : 1 })),
  lines: o.mid ? [{ id: "l", a: [0.1, -0.4], b: [11.9, -0.4], heads: "both", w: 1.6 }, { id: "r", a: [13.1, -0.4], b: [24.9, -0.4], heads: "both", w: 1.6 }] : [],
  labs: o.mid ? [{ id: "l", at: [6, -1.35], tex: "12" }, { id: "m", at: [12.5, -1.35], tex: "13\\text{th}", col: YELLOW }, { id: "r", at: [19, -1.35], tex: "12" }] : [],
})
const MEDIAN: Beat[] = [
  watch("md-line", "The median is the one in the middle. Here are the ten students in order.", S => { pic(S); lined(S, TENL, TEN.map(() => null)) }, 5),
  fromEnds("md-cross", "Cross off one from each end until two are left.", TENL, { then: S => speak(S, "The two in the middle have $2$ brothers each, so the *median* is $2$."), wait: 4600 }),
  watch("md-place", "We can also work out the middle place. Add $1$ to $10$, then halve it.", S => {
    pic(S)
    room(S, false, 2.4)
    tenInLine()(S)
    S.eqFn = () => row([frac("mf", atom("mt", "10 + 1"), atom("mn", "2")), op("me", "="), atom("ma", "5.5")])
  }, 5.6),
  tapOn("md-five", "$5.5$ is between two places. Tap the two students who are there.", S => { pic(S); room(S, false, 0); tenInLine()(S); S.people!.tap = "dot"; S.people!.want = "dot:it4" }, {
    need: 2, check: (_S, k) => { const p = Number(k.slice(2)) + 1; return p === 5 || p === 6 || `That is the ${nth(p)}. Which two places is $5.5$ between?` },
    each: (S, f) => { const at = f.map(k => Number(k.slice(2))); tenInLine({ ring: at, places: at.map(i => i + 1) })(S); S.people!.tap = "dot"; S.people!.want = f.includes("it4") ? "dot:it5" : "dot:it4" },
    then: S => speak(S, "The $5$th and the $6$th are the same two as before."), walk: [{ say: "$5.5$ is halfway between $5$ and $6$." }], wait: 4000,
  }),
  ask("md-25", "$25$ people stand in a line. Which place is the middle one?", S => { keys(S); line25()(S) }, {
    answer: 13, calc: true, form: eqBox("middle place"), slips: [{ v: "12.5", say: "Add $1$ first, then halve it." }, { v: "12", say: "Then $11$ are before it and $13$ are after it. Try one more." }, { v: "26", say: "Now halve it." }],
    other: "Add $1$ to $25$, then halve it.", walk: [{ say: "Add $1$ to $25$. That makes $26$." }, { say: "Now halve $26$." }], then: line25({ mid: true }), wait: 3800,
  }),
  fillTable("md-count", "In a table, keep a count as you go down. How many students are there so far?", S => { inTable(S); S.beside = 0.56; tenInLine()(S); ftable(BRO, { cols: [countCol(BRO, i => i === 0)] })(S) }, {
    at: ["r1:c", "r2:c", "r3:c"], want: [4, 6, 10],
    why: (_S, _v, i) => `There were $${soFar(BRO)[i]}$ before this row. Add the next $${BRO.fs[i + 1]}$.`,
    walk: [{ say: "The first row has $1$ student. The next row has $3$ more." }, { say: "$1 + 3 = 4$. Then add the next $2$." }],
  }),
  tapOn("md-row", "We want the $5$th and the $6$th student. Tap the row they are in.", S => { pic(S); S.beside = 0.56; tenInLine({ ring: [4, 5], places: [5, 6] })(S); ftable(BRO, { cols: [countCol(BRO)], tap: "row", want: "r2" })(S) }, {
    check: (_S, k) => k === "r2" || (k === "r3" ? "This row starts with the $7$th student." : k === "r1" ? "This row stops at the $4$th student." : "Only the $1$st student is in this row."),
    then: S => { ftable(BRO, { cols: [countCol(BRO)], lit: ["r2"] })(S); speak(S, "They are in the row for $2$ brothers. So the median is $2$ again.") }, wait: 4800,
  }),
  ownMedian("md-pets", "Now find the median number of pets. You can count in the empty column.", PETS),
  tapOn("md-split", "With $20$ people, we want the $10$th and the $11$th. Tap both of their rows.", S => { pic(S); ftable(SHOES, { cols: [countCol(SHOES)], tap: "row", want: "r1" })(S) }, {
    need: 2, check: (_S, k) => k === "r1" || k === "r2" || (k === "r0" ? "Only the first $3$ people are in this row." : "This row starts with the $17$th person."),
    each: (S, f) => ftable(SHOES, { cols: [countCol(SHOES)], tap: "row", want: f.includes("r1") ? "r2" : "r1", lit: f })(S),
    then: S => ftable(SHOES, { cols: [countCol(SHOES)], lit: ["r1", "r2"] })(S), walk: [{ say: "The first two rows stop at the $10$th person." }],
  }),
  ask("md-half", "The $10$th person has $1$ cup and the $11$th has $2$ cups. What is the median?", S => { keys(S); ftable(SHOES, { cols: [countCol(SHOES)], lit: ["r1", "r2"] })(S) }, {
    answer: 1.5, calc: true, form: eqBox("median"), slips: [{ v: "1", say: "The $11$th person has $2$. Go halfway between them." }, { v: "2", say: "The $10$th person has $1$. Go halfway between them." }, { v: "3", say: "That is the two added together. Now halve it." }, { v: "10.5", say: "That is the middle place. What is halfway between $1$ and $2$ cups?" }],
    other: "Go halfway between $1$ and $2$.", walk: [{ say: "The median is halfway between $1$ and $2$." }, { say: "Work out $(1 + 2) \\div 2$." }],
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1 = "$20$ students were asked how many pets they owned.\nThe responses are shown in the table.\n(a) Find the median number of pets.\n(b) Calculate the mean number of pets."
const T1: FT = { id: "x1", v: "Number of pets", f: "Frequency", vals: [0, 1, 2, 3, 4, 5], fs: [3, 8, 3, 4, 0, 2], what: "pets", who: "students", one: "student", across: true }
const X2 = "7 Usama recorded the number of items bought by each of $20$ customers at a shop.\nThe results are shown in the table.\n(a) Write down the mode.\n(b) Find the median number of items bought.\n(c) Calculate the mean number of items bought.\n(d) Usama draws a pie chart to show the data.\nCalculate the angle of the sector on the pie chart which represents the number of people who bought $3$ items."
const T2: FT = { id: "x2", v: "Number of items bought", f: "Number of customers", vals: [1, 2, 3, 4, 5, 6], fs: [3, 0, 5, 3, 7, 2], what: "items", who: "customers", one: "customer", across: true }
const X3 = "8 (a) A group of $40$ children are each asked how many books they read last month.\nThe table shows the results.\n(i) Write down the mode.\n(ii) Find the median.\n(iii) Calculate the mean."
const T3: FT = { id: "x3", v: "Number of books", f: "Frequency", vals: [0, 1, 2, 3, 4, 5], fs: [7, 11, 9, 5, 6, 2], what: "books", who: "children", one: "child", across: true }
const X4 = "12 Aadil observed the number of people in each of $20$ cars entering a car park.\nThe results are shown in the bar chart below.\n(a) Write down the mode.\n(b) Calculate the mean number of people in each car."
const T4: FT = { id: "x4", v: "Number of people", f: "Frequency", vals: [1, 2, 3, 4, 5], fs: [2, 7, 6, 4, 1], what: "people", who: "cars", one: "car", across: true }
const PARK: Chart = { names: ["1", "2", "3", "4", "5"], top: 8, ys: 1, x: "Number of people" }
const X5 = "19 (a) Keith records the number of letters he receives each day for $20$ days.\nHis results are shown in the table.\n(i) Write down the mode.\n(ii) Work out the mean.\n(b) Over the same $20$ days, Emma received a mean of $1.7$ letters each day.\nHow many letters did Emma receive altogether?"
const T5: FT = { id: "x5", v: "Number of\nletters", f: "Frequency", vals: [0, 1, 2, 3, 4, 5], fs: [4, 6, 3, 2, 1, 4], what: "letters", who: "days", one: "day" }
const X6 = "16 A $4$-sided spinner numbered $1$ to $4$ is spun many times.\nThe table shows the results of the spins.\n(a) The mean of the results is $3$.\nCalculate the value of $p$."
const T6: FT = { id: "x6", v: "Number", f: "Frequency", vals: [1, 2, 3, 4], fs: [6, 5, 13, "p"], what: "numbers", who: "spins", one: "spin" }
const X7 = "2 (b) Jenny asked $60$ people how many movies they had each watched in the last month.\nThe table summarises her results.\nThe mean number of movies watched is $2.3$ .\nFind the value of $p$ and the value of $q$."
const T7: FT = { id: "x7", v: "Number of movies", f: "Frequency", vals: [0, 1, 2, 3, 4, 5, 6], fs: ["p", 14, 15, 7, "q", 5, 2], what: "movies", who: "people", one: "person", across: true }
const X8 = "9 The number of goals scored by some football teams during one weekend was recorded.\nThe table shows the results.\n(a) If the mode is $0$, find the smallest possible value of $x$.\n(b) If the median is $1$, find the value of $x$."
const T8: FT = { id: "x8", v: "Number of goals scored", f: "Number of teams", vals: [0, 1, 2, 3, 4], fs: ["x", 1, 5, 4, 2], what: "goals", who: "teams", one: "team", across: true }

/** Tap the number that comes most often: the answer itself, not how many. */
const tapMode = (id: string, say: string, T: FT) => {
  const m = T.vals.indexOf(modeOf(T)), want = `r${m}:k-${T.id}`
  return tapOn(id, say, S => { pic(S); ftable(T, { tap: "cell", want })(S) }, {
    check: (_S, k) => { const [r, h] = k.split(":"); return r !== `r${m}` ? `Look for the biggest number of ${T.who}.` : h === "f" ? `$${T.fs[m]}$ is how many ${T.who} there are. Tap the number of ${T.what}.` : true },
    then: S => cells(S, { [want]: { tex: String(T.vals[m]), state: "ok" } }), wait: 2400,
  })
}
/** The teams of the last question in a line: x with no goals, one with 1, and the rest. */
const teams = (o: { left?: number } = {}) => (S: Scene) => {
  const w = 1, x0 = 11.6
  people(S, {
    view: [0, 24.2, -1.9, 1.3], r: 0.4,
    boxes: o.left ? [] : [{ id: "gap", x0: 0.2, x1: 11, y0: 0.05, y1: 1.15, dash: true, fill: 0.05, col: PINK, tex: "x", texAt: "in", texCol: PINK }],
    dots: [
      ...Array.from({ length: o.left ?? 0 }, (_, i) => ({ id: `z${i}`, at: [i * w + 0.6, 0.6] as Vec, col: PINK, wait: i * 0.05 })),
      { id: "one", at: [x0 + 0.5, 0.6] as Vec, col: YELLOW },
      ...Array.from({ length: 11 }, (_, i) => ({ id: `m${i}`, at: [x0 + 1.6 + i * w, 0.6] as Vec, col: BLUE })),
    ],
    labs: [{ id: "z", at: [5.6, -0.9], tex: "no goals", phrase: true, col: PINK }, { id: "o", at: [x0 + 0.5, -0.9], tex: "$1$ goal", phrase: true, col: YELLOW }, { id: "m", at: [x0 + 6.9, -0.9], tex: "more goals", phrase: true, col: BLUE }],
  })
}
const xCol = (T: FT, last = "") => ({ ...timesCol(T, () => false, "Number ×\nfrequency"), cells: T.fs.map((f, i) => (typeof f === "number" ? f * Number(T.vals[i]) : last)) })

const EXAM: Beat[] = [
  // s22_11 Q7
  ...inQuestion(X1, [
    qIntro("x1-intro", S => { pic(S); ftable(T1)(S) }),
    ask("x1-place", "Let's do this one together. What is the middle place for $20$ students?", S => { keys(S); ftable(T1)(S) }, {
      answer: 10.5, calc: true, form: eqBox("middle place"), slips: [{ v: "10", say: "Add $1$ first, then halve it." }, { v: "21", say: "Now halve it." }, { v: "3.5", say: "That is for the $6$ numbers of pets. There are $20$ students." }],
      other: "Add $1$ to $20$, then halve it.", walk: [{ say: "Add $1$ to $20$. That makes $21$." }, { say: "Now halve $21$." }], then: S => speak(S, "So the middle is between the $10$th and the $11$th student."), wait: 4200,
    }),
    fillTable("x1-count", "Count the students as you go along the table.", S => { inTable(S); ftable(T1, { cols: [countCol(T1, i => i === 0)] })(S) }, {
      at: [1, 2, 3, 4, 5].map(i => `r${i}:c`), want: soFar(T1).slice(1), why: (_S, _v, i) => `There were $${soFar(T1)[i]}$ before. Add the next $${T1.fs[i + 1]}$.`, walk: [{ say: "The first $3$ have no pets. The next $8$ have one pet." }, { say: "$3 + 8 = 11$. Then add the next $3$." }],
    }),
    tapOn("x1-tap", "How many pets do the $10$th and the $11$th student have? Tap it.", S => { pic(S); ftable(T1, { cols: [countCol(T1)], tap: "row", want: "r1" })(S) }, {
      check: (_S, k) => { const i = Number(k.slice(1)); return i === 1 || (i === 0 ? "Only the first $3$ students are here." : `The count had already gone past the $11$th student.`) },
      then: S => { ftable(T1, { cols: [countCol(T1)], lit: ["r1"] })(S); speak(S, "They both have $1$ pet, so the median is $1$.") }, wait: 4000,
    }),
    fillTable("x1-times", "Now part (b). Multiply the pets by the students.", S => { inTable(S); ftable(T1, { cols: [timesCol(T1, () => false)] })(S) }, {
      at: each(T1, i => `r${i}:x`), want: products(T1), why: (_S, _v, i) => `Look at this one again. It is $${T1.vals[i]} \\times ${T1.fs[i]}$.`, walk: [{ say: "Multiply the two numbers over each empty box." }, { say: "Start with $0 \\times 3$, then $1 \\times 8$." }],
    }),
    ask("x1-mean", "Add these up and divide by the $20$ students. What is the mean?", S => { keys(S); ftable(T1, { cols: [timesCol(T1)], lit: ["x"] })(S) }, {
      answer: 1.8, calc: true, form: eqBox("mean"), slips: meanSlips(T1).map(s => ({ ...s, v: M(Number(s.v)) })), other: "Add the last line, then divide by $20$.", walk: meanWalk(T1).slice(1),
    }),
  ], { shorts: { "x1-place": "(a) Find the median number of pets.", "x1-count": "(a) Find the median number of pets.", "x1-tap": "(a) Find the median number of pets.", "x1-times": "(b) Calculate the mean number of pets.", "x1-mean": "(b) Calculate the mean number of pets." } }),
  // s18_11 Q7
  ...inQuestion(X2, [
    qIntro("x2-intro", S => { pic(S); ftable(T2)(S) }, { say: "We'll do this one together too.", after: 6.5 }),
    tapMode("x2-a", "Part (a). Which number of items comes most often? Tap it.", T2),
    ownMedian("x2-b", "Part (b). Count the customers to find the median.", T2),
    ownMean("x2-c", "Part (c). Multiply the items by the customers to find the mean.", T2),
    ask("x2-d", "Part (d). What angle do the customers who bought $3$ items get?", S => { keys(S); ftable(T2, { lit: ["r2"] })(S) }, {
      answer: 90, calc: true, form: (_S, box) => row([atom("ql", words("angle")), op("qe", "="), box, atom("dg", "^{\\circ}")]),
      slips: [{ v: "54", say: "That is for $3$ customers. How many customers bought $3$ items?" }, { v: "18", say: "That is the angle for one customer. There are $5$ of them." }, { v: "5", say: "That is how many customers. Find their share of $360°$." }, { v: "25", say: "That is the percentage. Find their share of $360°$." }],
      other: "$5$ of the $20$ customers bought $3$ items. Find their share of $360°$.", walk: [{ say: "$5$ customers out of $20$ bought $3$ items." }, { say: "Work out $5 \\div 20 \\times 360$." }],
    }),
  ], { shorts: { "x2-a": "(a) Write down the mode.", "x2-b": "(b) Find the median number of items bought.", "x2-c": "(c) Calculate the mean number of items bought.", "x2-d": "(d) Calculate the angle of the sector on the pie chart which represents the number of people who bought $3$ items." } }),
  // w23_21 Q8(a)
  ...inQuestion(X3, [
    qIntro("x3-intro", S => { pic(S); ftable(T3)(S) }, { say: "Now do these on your own. Read this one first.", after: 5.4 }),
    ...tracked("the mode from a table", [askTableMode("x3-i", "Write down the mode.", T3)]),
    ...tracked("the median from a table", [ownMedian("x3-ii", "Find the median. The empty line is there if you want it.", T3)]),
    ...tracked("the mean from a table", [ownMean("x3-iii", "Now calculate the mean.", T3)]),
  ], { shorts: { "x3-i": "(i) Write down the mode.", "x3-ii": "(ii) Find the median.", "x3-iii": "(iii) Calculate the mean." } }),
  ...onlyAfter(["x3-ii"], ownQ("$20$ friends say how many films they saw this month.\nFind the median.", ownMedian("x3-m", "Here is one more like it.", { id: "x3m", v: "Number of films", f: "Frequency", vals: [0, 1, 2, 3, 4], fs: [7, 4, 2, 6, 1], what: "films", who: "friends", one: "friend", across: true }))),
  ...onlyAfter(["x3-iii"], ownQ("$20$ families say how many bicycles they have.\nCalculate the mean.", ownMean("x3-n", "Here is one more like it.", { id: "x3n", v: "Number of bicycles", f: "Frequency", vals: [0, 1, 2, 3, 4], fs: [5, 6, 4, 3, 2], what: "bicycles", who: "families", one: "family", across: true }))),
  // s20_11 Q12
  ...inQuestion(X4, [
    qIntro("x4-intro", S => { pic(S); bars(PARK, [2, 7, 6, 4, 1])(S) }, { say: "Here is the next one.", after: 5 }),
    ...tracked("the mode from a table", [askTableMode("x4-a", "Write down the mode.", T4, { board: bars(PARK, [2, 7, 6, 4, 1]) })]),
    ...tracked("the mean from a table", [ask("x4-b", "Now calculate the mean.", S => { keys(S); bars(PARK, [2, 7, 6, 4, 1])(S) }, {
      answer: 2.75, calc: true, form: eqBox("mean"), slips: meanSlips(T4).map(s => ({ ...s, v: M(Number(s.v)) })), other: "The height of each bar is how many cars. Multiply, add, then divide by the $20$ cars.",
      walk: [{ say: "Read each bar. $2$ cars have $1$ person, and $7$ cars have $2$ people." }, { say: "The people make $1 \\times 2 + 2 \\times 7 + 3 \\times 6 + 4 \\times 4 + 5 \\times 1$." }, { say: "That is $55$ people in $20$ cars." }],
    })]),
  ], { shorts: { "x4-a": "(a) Write down the mode.", "x4-b": "(b) Calculate the mean number of people in each car." } }),
  // s13_12 Q19
  ...inQuestion(X5, [
    qIntro("x5-intro", S => { pic(S); ftable(T5)(S) }, { say: "Do this one on your own too.", after: 6 }),
    ...tracked("the mode from a table", [askTableMode("x5-i", "Write down the mode.", T5)]),
    ...tracked("the mean from a table", [ownMean("x5-ii", "Work out the mean.", T5)]),
    ...tracked("going back from a mean to the total", [ask("x5-b", "Now part (b). How many letters did Emma get altogether?", keysOnly(T5), {
      answer: 34, calc: true, form: eqBox("letters"), slips: [{ v: "0.085", say: "$1.7$ is what she gets each day. There are $20$ days, so multiply." }, { v: "42", say: "Those are Keith's letters. Emma's mean is $1.7$." }, { v: "11.7647", tol: 0.005, say: "$1.7$ is what she gets each day. There are $20$ days, so multiply." }, { v: "21.7", say: "It is $1.7$ for each of the $20$ days, so multiply." }],
      other: "The mean times the number of days gives the total.", walk: [{ say: "Emma gets $1.7$ letters a day, for $20$ days." }, { say: "Work out $1.7 \\times 20$." }],
    })]),
  ], { shorts: { "x5-i": "(a)(i) Write down the mode.", "x5-ii": "(a)(ii) Work out the mean.", "x5-b": "(b) Over the same $20$ days, Emma received a mean of $1.7$ letters each day.\nHow many letters did Emma receive altogether?" } }),
  // w21_11 Q16(a)
  ...inQuestion(X6, [
    qIntro("x6-intro", S => { pic(S); ftable(T6)(S) }, { say: "Here is a new kind. We'll do it together.", after: 5.4 }),
    fillTable("x6-times", "Multiply each number by its frequency. The last one is $4 \\times p$, or $4p$.", S => { inTable(S); ftable(T6, { cols: [xCol(T6, "4p")] })(S) }, {
      at: ["r0:x", "r1:x", "r2:x"], want: [6, 10, 39], why: (_S, _v, i) => `Look at this one again. It is $${i + 1} \\times ${T6.fs[i]}$.`, walk: [{ say: "Start with $1 \\times 6$, then $2 \\times 5$." }],
    }),
    ask("x6-sum", "Add up that column. What goes in front of $4p$?", S => { keys(S); ftable(T6, { cols: [xCol(T6, "4p")], lit: ["x"] })(S) }, {
      answer: 55, calc: true, form: (_S, box) => row([atom("ql", words("total")), op("qe", "="), box, op("qp", "+"), atom("q4", "4p")]), slips: [{ v: "59", say: "The $4$ belongs to $4p$. Add only $6$, $10$ and $39$." }, { v: "24", say: "That adds the frequencies. Add the last column." }], other: "Add $6$, $10$ and $39$.", walk: [{ say: "Work out $6 + 10 + 39$." }],
    }),
    ask("x6-all", "How many spins were there? Add up the frequencies.", S => { keys(S); ftable(T6, { cols: [xCol(T6, "4p")], lit: ["f"] })(S) }, {
      answer: 24, calc: true, form: (_S, box) => row([atom("ql", words("spins")), op("qe", "="), box, op("qp", "+"), atom("q4", "p")]), slips: [{ v: "55", say: "That adds the last column. Add the frequencies." }, { v: "25", say: "We don't know $p$ yet. Add only $6$, $5$ and $13$." }], other: "Add $6$, $5$ and $13$.", walk: [{ say: "Work out $6 + 5 + 13$." }], then: S => speak(S, "The mean is $3$. So $3$ times the number of spins makes the total."), wait: 5000,
    }),
    askBoxes("x6-open", "So $3(24 + p) = 55 + 4p$. Open the brackets.", S => { keys(S); ftable(T6, { cols: [xCol(T6, "4p")] })(S) }, {
      n: 2, shape: "split", typed: "72\n3", answer: 72,
      form: S => row([multiBox(S, 0), op("op", "+"), multiBox(S, 1), atom("ov", "p"), op("oe", "="), atom("or", "55 + 4p")]),
      check: (_S, [a, b]) => (a === 72 && b === 3 ? { v: "right" } : { v: "wrong", say: a === 24 ? "Multiply the $24$ by $3$ too." : b === 1 ? "Multiply the $p$ by $3$ too." : "Multiply both parts in the brackets by $3$." }),
      walk: [{ say: "Multiply $24$ by $3$." }, { say: "Then multiply $p$ by $3$." }],
    }),
    ask("x6", "So $72 + 3p = 55 + 4p$. What is $p$?", S => { keys(S); ftable(T6)(S) }, {
      answer: 17, calc: true, form: (_S, box) => row([atom("ql", "p"), op("qe", "="), box]),
      slips: [{ v: "127", say: "Move the $55$ across the $=$. It becomes $-55$." }, { v: "18.1429", tol: 0.005, say: "Move $3p$ across the $=$. It becomes $-3p$, so $4p - 3p$ is left." }], other: "Move $3p$ to the right and $55$ to the left.",
      walk: [{ say: "Move $3p$ across. $4p - 3p$ leaves one $p$." }, { say: "Move $55$ across. Work out $72 - 55$." }], then: S => { ftable({ ...T6, fs: [6, 5, 13, { tex: "17", state: "ok" }] })(S) },
    }),
  ], { shorts: Object.fromEntries(["x6-times", "x6-sum", "x6-all", "x6-open", "x6"].map(k => [k, "The mean of the results is $3$.\nCalculate the value of $p$."])) }),
  // s18_22 Q2(b)
  ...inQuestion(X7, [
    qIntro("x7-intro", S => { pic(S); ftable(T7)(S) }, { say: "Here is one like it. Do this one on your own.", after: 6 }),
    ...tracked("finding a missing frequency", [twoGaps("x7", "Find $p$ and $q$.", T7, 60, 2.3, [8, 9])]),
  ], { short: "$60$ people. The mean number of movies watched is $2.3$ .\nFind the value of $p$ and the value of $q$." }),
  ...onlyAfter(["x7"], ownQ("$20$ people say how many cups of tea they drink.\nThe mean is $1.75$. Find $p$ and $q$.", twoGaps("x7-like", "Here is one more like it.", { id: "x7l", v: "Cups of tea", f: "Frequency", vals: [0, 1, 2, 3, 4], fs: ["p", 5, "q", 4, 1], what: "cups", who: "people", one: "person", across: true }, 20, 1.75, [3, 7]))),
  // w12_12 Q9
  ...inQuestion(X8, [
    qIntro("x8-intro", S => { pic(S); ftable(T8)(S) }, { say: "One more new kind. Let's do it together.", after: 6 }),
    ask("x8-a", "The mode is $0$, so $x$ is the biggest frequency. What is the smallest it can be?", S => { keys(S); ftable(T8, { lit: ["f"] })(S) }, {
      answer: 6, form: (_S, box) => row([atom("ql", "x"), op("qe", "="), box]), slips: [{ v: "5", say: "Then $0$ and $2$ would come equally often. $0$ has to come more often." }, { v: "0", say: "$0$ is the mode. $x$ is how many teams scored $0$." }],
      other: "$x$ has to be more than all the other frequencies.", walk: [{ say: "The biggest of the others is $5$." }, { say: "$x$ has to be more than $5$." }],
    }),
    ask("x8-more", "Now part (b). How many teams scored more than $1$ goal?", S => { keys(S); ftable(T8, { lit: ["r2", "r3", "r4"] })(S) }, {
      answer: 11, calc: true, form: eqBox("teams"), slips: [{ v: "12", say: "The team with $1$ goal doesn't count. Add only the ones with more." }, { v: "9", say: "That adds the numbers of goals. Add the numbers of teams." }, { v: "3", say: "That is how many numbers there are. Add the teams." }], other: "Add the teams with $2$, $3$ and $4$ goals.", walk: [{ say: "Work out $5 + 4 + 2$." }],
    }),
    ask("x8-b", "Only one team scored $1$, so it has to be in the middle. What is $x$?", S => { keys(S); teams()(S) }, {
      answer: 11, calc: true, form: (_S, box) => row([atom("ql", "x"), op("qe", "="), box]), slips: [{ v: "12", say: "That counts the team in the middle too. Look only at the two sides." }, { v: "10", say: "Both sides need the same number of teams." }],
      other: "Both sides need the same number of teams.", walk: [{ say: "There are $11$ teams after the one in the middle." }, { say: "So there have to be $11$ before it." }], then: teams({ left: 11 }),
    }),
  ], { shorts: { "x8-a": "(a) If the mode is $0$, find the smallest possible value of $x$.", "x8-more": "(b) If the median is $1$, find the value of $x$.", "x8-b": "(b) If the median is $1$, find the value of $x$." } }),
]
function keysOnly(T: FT) { return (S: Scene) => { keys(S); ftable(T)(S) } }

// ── the check ────────────────────────────────────────────────────────────

const mk = (id: string, what: string, who: string, one: string, vals: number[], fs: (number | string)[]): FT => ({ id, v: `Number of ${what}`, f: "Frequency", vals, fs, what, who, one, across: true })
/** One missing frequency, from the mean. */
const oneGap = (id: string, say: string, T: FT, mean: number, want: number) => {
  const g = T.fs.findIndex(f => typeof f === "string"), v = T.vals.map(Number), f = T.fs.map(q => (typeof q === "number" ? q : 0)), kt = sum(f.map((q, i) => q * v[i])), kn = sum(f), name = String(T.fs[g])
  return ask(id, say, S => { keys(S); ftable(T)(S) }, {
    answer: want, calc: true, form: (_S, box) => row([atom("ql", name), op("qe", "="), box]),
    slips: [{ v: M(kn), say: "That is the frequencies we know, added up." }, { v: M(kt), say: `That is the total of the ones we know. Now put $${v[g]}${name}$ with it.` }],
    other: `Write the total as $${kt} + ${v[g]}${name}$ and how many there are as $${kn} + ${name}$.`,
    walk: [{ say: `The total is $${kt} + ${v[g]}${name}$, and there are $${kn} + ${name}$ ${T.who}.` }, { say: `The mean is $${mean}$, so $${mean}(${kn} + ${name}) = ${kt} + ${v[g]}${name}$.` }, { say: `Open the brackets. $${mean * kn} + ${mean === 1 ? "" : mean}${name} = ${kt} + ${v[g]}${name}$.` }],
    then: S => ftable({ ...T, fs: T.fs.map((q, i) => (i === g ? { tex: String(want), state: "ok" as const } : q)) })(S),
  })
}
const C3: Chart = { names: ["0", "1", "2", "3"], top: 10, ys: 2, ym: 1, x: "Number of sisters" }, C3L: Chart = { ...C3, x: "Number of phones" }
const barMean = (id: string, say: string, C: Chart, T: FT) => ask(id, say, S => { keys(S); bars(C, T.fs as number[])(S) }, {
  answer: sum(products(T)) / totalF(T), calc: true, form: eqBox("mean"), slips: meanSlips(T).map(s => ({ ...s, v: M(Number(s.v)) })), other: `The height of each bar is how many ${T.who}. Multiply, add, then divide by how many there are.`, walk: meanWalk(T),
})
const CHECK = checkUp("c", [
  pictured("the mode from a table",
    ["$30$ students say how many books they carry.", askTableMode("c1", "What is the mode?", mk("c1", "books", "students", "student", [2, 3, 4, 5, 6], [4, 6, 9, 8, 3]))],
    ["$25$ people say how many keys they have.", askTableMode("c1-like", "One more. What is the mode?", mk("c1l", "keys", "people", "person", [1, 2, 3, 4], [3, 7, 10, 5]))]),
  pictured("the median from a table",
    ["$25$ people say how many cousins they have.", ownMedian("c2", "What is the median?", mk("c2", "cousins", "people", "person", [0, 1, 2, 3, 4], [3, 5, 4, 6, 7]))],
    ["$20$ people say how many shirts they bought.", ownMedian("c2-like", "One more. What is the median?", mk("c2l", "shirts", "people", "person", [0, 1, 2, 3], [3, 6, 4, 7]))]),
  pictured("the mean from a table",
    ["$25$ people say how many trips they made.", ownMean("c3", "What is the mean?", mk("c3", "trips", "people", "person", [0, 1, 2, 3, 4], [2, 6, 9, 5, 3]))],
    ["$20$ people say how many cups they broke.", ownMean("c3-like", "One more. What is the mean?", mk("c3l", "cups", "people", "person", [0, 1, 2, 3], [7, 6, 4, 3]))]),
  pictured("the mean from a bar chart",
    ["The bar chart shows how many sisters $20$ students have.", barMean("c4", "What is the mean?", C3, mk("c4", "sisters", "students", "student", [0, 1, 2, 3], [5, 8, 4, 3]))],
    ["The bar chart shows how many phones $20$ families have.", barMean("c4-like", "One more. What is the mean?", C3L, mk("c4l", "phones", "families", "family", [0, 1, 2, 3], [2, 6, 9, 3]))]),
  pictured("a missing frequency",
    ["The table shows the goals in some matches. The mean is $2$.", oneGap("c5", "What is $p$?", mk("c5", "goals", "matches", "match", [0, 1, 2, 3], [2, 5, 6, "p"]), 2, 9)],
    ["The table shows the eggs in some nests. The mean is $3$.", oneGap("c5-like", "One more. What is $p$?", mk("c5l", "eggs", "nests", "nest", [1, 2, 3, 4], [2, 4, 5, "p"]), 3, 8)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a table tells you how many times each number comes.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The mode is the number with the highest frequency. It isn't the frequency itself.",
          "For the mean, multiply each number by its frequency and add them up. Then divide by the total frequency.",
          "For the median, add $1$ to the total frequency and halve it. Then count along the table to that place.",
          "The range is the highest number take away the lowest number. Don't use the frequencies for it.",
          "The mean is never lower than the lowest number or higher than the highest.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...TABLE, ...MODE, ...MEAN, ...MEDIAN, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["tb-ask", "From people to a table"],
  ["mo-tap", "Mode and range"],
  ["mn-fam", "The mean"],
  ["md-line", "The median"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
