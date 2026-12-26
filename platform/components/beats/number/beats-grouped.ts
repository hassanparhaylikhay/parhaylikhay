/**
 * Estimating the mean (9.3, the sixth lesson of Unit 9), on the number board
 * with the people and the tables.
 *
 * Ten students stand on a line at the time their walk takes. The student
 * counts them into groups, and then only the table is left: the dots turn
 * into question marks, because nobody knows the exact times any more. So each
 * one is put in the middle of their group, and the mean is worked out from
 * there. At the end the real times come back, and the estimate was very close.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s19_21 Q8(b) → 33.875 [3]; w24_22 Q2(b) → 14/25, 50 < d ≤ 60,
 * 55.9 [5]; s17_22 Q11(a)(i)(ii) → 55 ≤ t < 60, 60.8 [4]; s22_22 Q5(a) → 39,
 * 147.5 [4]; s23_22 Q7(b) → 42.8, and why it goes up [4]; s21_21 Q9(b) →
 * p = 24, q = 15 [5]; s24_22 Q9(b) → p = 10, q = 8 [6].
 *
 * Colours: students blue; the times pink; what is looked at yellow; the real
 * mean orange; right answers green.
 */

import { applyParts } from "../chapter"
import { atom, frac, op, row, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, ORANGE, PINK, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, askBoxes, askFrac, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { type PBox, type PLab, type PLine, people } from "./people"
import { type FT, countCol, ftable, groupSlips, groupWalk, groupedTable, midCol, ownEstimate, products, soFar, tapMiddle, tapModal, timesCol, twoGaps, whyMid } from "./freqtable"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { fillTable, inTable, keys, pic, speak, tapOn } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const M = (v: number) => String(v).replace("-", "−")
const D = "\\text{\\textdollar}"
const eqBox = (lead: string, unit?: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box, ...(unit ? [atom("qu", words(` ${unit}`))] : [])])
const each = <A,>(T: FT, f: (i: number) => A): A[] => T.vals.map((_, i) => f(i))

// ── ten walks to school ──────────────────────────────────────────────────

const TIMES = [3, 8, 11, 14, 17, 19, 22, 26, 29, 36], GROUP = TIMES.map(t => Math.floor((t - 0.01) / 10))
const WALK = groupedTable({ id: "walk", v: "Time\n($t$ minutes)", f: "Number of\nstudents", letter: "t", ends: [[0, 10], [10, 20], [20, 30], [30, 40]], fs: [2, 4, 3, 1], what: "times", who: "students", one: "student", tint: true })
type Where = "real" | "lost" | "mid"
/**
 * The ten on a line from 0 to 40 minutes, two minutes to a step: at their real times, somewhere in their group (nobody
 * knows where: a question mark), or in the middle of it.
 */
const onLine = (at: Where | Where[], o: { bands?: boolean; lit?: number; marks?: { id: string; v: number; name: string; col: string; up?: boolean }[] } = {}) => (S: Scene) => {
  const seen = [0, 0, 0, 0], X = (t: number) => t / 2, up = o.marks ? 3.4 : 4.7
  people(S, {
    view: [-0.9, 20.9, o.marks ? -3.5 : -2.9, up], r: 0.46,
    dots: TIMES.map((t, i) => {
      const g = GROUP[i], k = seen[g]++, how = Array.isArray(at) ? at[g] : at, n = Number(WALK.fs[g]), top = Math.floor(k / 2) * 2 + 1 === n
      const p: Vec = how === "real" ? [X(t), 0.6] : how === "mid" ? [g * 5 + 2.5, 0.6 + k * 1] : [g * 5 + 2.5 + (top ? 0 : (k % 2) * 1.7 - 0.85), 1.4 + Math.floor(k / 2) * 1.6]
      return { id: `w${i}`, at: p, col: BLUE, ...(how === "lost" ? { tex: "?", r: 0.68 } : {}), op: o.lit === undefined || o.lit === g ? 1 : 0.3, wait: (i % 4) * 0.08, dur: 1 }
    }),
    boxes: [
      ...(o.bands ? [0, 1, 2, 3].map((g): PBox => ({ id: `g${g}`, x0: g * 5 + 0.1, x1: g * 5 + 4.9, y0: 0, y1: 4.5, fill: o.lit === g ? 0.16 : 0.05, edge: false, lit: o.lit === g, col: BLUE })) : []),
      ...(o.marks ?? []).map((m): PBox => ({ id: `mk-${m.id}`, x0: X(m.v) - 0.05, x1: X(m.v) + 0.05, y0: m.up ? 1.3 : -2.1, y1: m.up ? 2.4 : -1.3, fill: 0.95, col: m.col, tag: m.col, name: m.name, nameAt: m.up ? "top" : "bottom" })),
    ],
    lines: [{ id: "ax", a: [-0.4, 0], b: [20.4, 0] }, ...[0, 1, 2, 3, 4].map((k): PLine => ({ id: `t${k}`, a: [k * 5, 0], b: [k * 5, -0.22], w: 1.8 }))],
    labs: [...[0, 1, 2, 3, 4].map((k): PLab => ({ id: `t${k}`, at: [k * 5, -0.8], tex: String(k * 10), size: 0.85, col: "#b9b6ad" })), ...(o.marks ? [] : [{ id: "nm", at: [10, -2.25] as Vec, tex: "minutes", phrase: true, size: 0.9, col: "#b9b6ad" }])],
  })
}
/** A group from one end to the other, and the middle of it once it is found. */
const span = (a: number, b: number, unit: string, mid?: boolean) => (S: Scene) => {
  const L = 10, m = (a + b) / 2
  people(S, {
    view: [-1.4, L + 1.4, -1.9, 1.9], r: 0.4,
    boxes: [{ id: "sp", x0: 0, x1: L, y0: 0, y1: 0.9, fill: 0.14, col: BLUE }],
    lines: mid ? [{ id: "m", a: [L / 2, -0.35], b: [L / 2, 1.25], col: YELLOW, w: 2.6 }, { id: "h1", a: [0.15, 0.45], b: [L / 2 - 0.15, 0.45], heads: "both", w: 1.6 }, { id: "h2", a: [L / 2 + 0.15, 0.45], b: [L - 0.15, 0.45], heads: "both", w: 1.6 }] : [],
    labs: [{ id: "a", at: [0, -0.75], tex: String(a) }, { id: "b", at: [L, -0.75], tex: String(b) }, { id: "u", at: [L / 2, -1.55], tex: unit, phrase: true, size: 0.9, col: "#b9b6ad" }, ...(mid ? [{ id: "m", at: [L / 2, -0.75] as Vec, tex: String(m), col: YELLOW }] : [])],
  })
}

const GROUPS: Beat[] = [
  watch("g-line", "Ten students walk to school. Each dot shows how many minutes one of them takes.", S => { pic(S); onLine("real")(S) }, 6),
  fillTable("g-fill", "Count the students in each group, and fill in the table.", S => { inTable(S); S.beside = 0.56; onLine("real", { bands: true })(S); ftable({ ...WALK, fs: [null, null, null, null] })(S) }, {
    at: each(WALK, i => `r${i}:f`), want: [2, 4, 3, 1], why: (_S, _v, i) => `Count the dots between $${i * 10}$ and $${i * 10 + 10}$ again.`,
    walk: [{ say: "The first group goes from $0$ to $10$ minutes. It has two dots." }, { say: "Now count the dots in the other groups." }],
  }),
  watch("g-lost", "Now we only have the table. It doesn't tell us the exact times any more.", S => { pic(S); S.beside = 0.56; onLine("lost", { bands: true })(S); ftable(WALK)(S) }, 6),
  pickBeat("g-exact", "Can we work out the exact mean from this table?", S => { pic(S); S.beside = 0.56; onLine("lost", { bands: true })(S); ftable(WALK)(S) }, {
    options: ["Yes", "No"], answer: 1, notes: { 0: "For the exact mean, we would need to know all ten times." },
    rightNote: "We don't know the exact times. But we can still make a good *estimate*.", after: 4800,
  }),
]

// ── the middle of each group ─────────────────────────────────────────────

const MIDS: Beat[] = [
  ask("m-15", "These four students take between $10$ and $20$ minutes. Which time is in the middle?", S => { keys(S); onLine("lost", { bands: true, lit: 1 })(S) }, {
    answer: 15, calc: true, form: eqBox("middle"), slips: [{ v: "10", say: "That is the start of the group. Go halfway to $20$." }, { v: "20", say: "That is the end of the group. Come halfway back to $10$." }, { v: "5", say: "It is $5$ more than $10$. What time is that?" }, { v: "30", say: "That is $10$ and $20$ added together. Now halve it." }],
    other: "Find the number halfway between $10$ and $20$.", walk: [{ say: "It is halfway between $10$ and $20$." }, { say: "Work out $(10 + 20) \\div 2$." }],
    then: S => { onLine(["lost", "mid", "lost", "lost"], { bands: true, lit: 1 })(S); speak(S, "Let's say they all take $15$ minutes. No one is more than $5$ minutes away from that.") }, wait: 6000,
  }),
  fillTable("m-col", "The middle of a group is called its *midpoint*. Find the other midpoints.", S => { inTable(S); S.beside = 0.5; onLine(["lost", "mid", "lost", "lost"], { bands: true })(S); ftable(WALK, { cols: [midCol(WALK, i => i === 1)] })(S) }, {
    at: ["r0:m", "r2:m", "r3:m"], want: [5, 25, 35], why: (_S, _v, i) => whyMid(WALK, [0, 2, 3][i]),
    walk: [{ say: "The first group goes from $0$ to $10$. Halfway is $5$." }, { say: "The next one goes from $20$ to $30$. Halfway is $25$." }],
    then: onLine("mid", { bands: true }), wait: 3400,
  }),
  ask("m-wide", "Some groups are wider. What is the midpoint of $20 < t \\leqslant 50$?", S => { keys(S); span(20, 50, "minutes")(S) }, {
    answer: 35, calc: true, form: eqBox("midpoint"), slips: [{ v: "15", say: "That is half of the width. Now start at $20$ and go $15$ up." }, { v: "25", say: "$25$ is close to $20$ but far from $50$. Go halfway." }, { v: "70", say: "That is the two ends added together. Now halve it." }, { v: "30", say: "That is how wide the group is. Find the middle of it." }, { v: "45", say: "Your calculator only halved the $50$. Add the ends first, then halve." }],
    other: "Add the two ends, then halve.", walk: [{ say: "Add the two ends. $20 + 50 = 70$." }, { say: "Then halve it. Work out $70 \\div 2$." }], then: S => { span(20, 50, "minutes", true)(S); speak(S, "To find a midpoint, add the two ends and halve.") }, wait: 4400,
  }),
]

// ── the estimate ─────────────────────────────────────────────────────────

const wTimes = (f: (i: number) => boolean) => timesCol(WALK, f, "Midpoint ×\nstudents")
const MEAN: Beat[] = [
  ask("e-four", "Say that these $4$ students take $15$ minutes each. How many minutes is that altogether?", S => { keys(S); onLine("mid", { bands: true, lit: 1 })(S) }, {
    answer: 60, calc: true, form: eqBox("total", "minutes"), slips: [{ v: "19", say: "It is $15$ minutes, four times. Multiply." }, { v: "15", say: "That is for one student. There are $4$ of them." }], other: "It is $15$ minutes, four times.", walk: [{ say: "Work out $15 \\times 4$." }],
  }),
  fillTable("e-col", "Do the same for the other groups.", S => { inTable(S); ftable(WALK, { cols: [midCol(WALK), wTimes(i => i === 1)] })(S) }, {
    at: ["r0:x", "r2:x", "r3:x"], want: [10, 75, 35], why: (_S, _v, i) => { const k = [0, 2, 3][i]; return `Multiply the midpoint by the students. It is $${WALK.vals[k]} \\times ${WALK.fs[k]}$.` },
    walk: [{ say: "The first group has $2$ students at $5$ minutes. That is $5 \\times 2$." }, { say: "The next one is $25 \\times 3$." }],
  }),
  ask("e-mean", "Now add the last column and divide by all the students. What is the mean?", S => { keys(S); ftable(WALK, { cols: [midCol(WALK), wTimes(() => true)] })(S) }, {
    answer: 18, calc: true, form: eqBox("mean", "minutes"), slips: groupSlips(WALK).map(s => ({ ...s, v: M(Number(s.v)) })), other: "Add the last column, then divide by the $10$ students.",
    walk: [{ say: "The last column adds up to $10 + 60 + 75 + 35 = 180$." }, { say: "There are $2 + 4 + 3 + 1 = 10$ students." }, { say: "Work out $180 \\div 10$." }], then: S => speak(S, "This is an *estimate* of the mean, because we used midpoints."), wait: 4600,
  }),
  watch("e-real", "Here are the real times again. Their mean is $18.5$ minutes, so $18$ was very close.", S => { pic(S); onLine("real", { marks: [{ id: "real", v: 18.5, name: "real mean $18.5$", col: ORANGE, up: true }, { id: "est", v: 18, name: "estimate $18$", col: PINK }] })(S) }, 7),
  watch("e-rule", "So multiply each midpoint by its frequency and add. Then divide by the total frequency.", S => {
    pic(S)
    room(S, false, 2.4)
    ftable(WALK, { cols: [midCol(WALK), wTimes(() => true)] })(S)
    S.eqFn = () => row([atom("ml", words("mean")), op("me", "="), frac("mf", atom("mt", "10 + 60 + 75 + 35"), atom("mn", "2 + 4 + 3 + 1")), op("me3", "="), atom("ma", "18")])
  }, 7.2),
  pickBeat("e-ends", "Sara uses $10$, $20$, $30$ and $40$ in place of the midpoints. What happens to her answer?", S => { pic(S); ftable(WALK, { cols: [midCol(WALK)] })(S) }, {
    options: ["It is too big", "It is too small"], answer: 0, notes: { 1: "Those are the longest times in each group. Does that make the total bigger or smaller?" },
    rightNote: "Those are the longest times in each group, so her total is too big. Always use the middle.", after: 5400,
  }),
]

// ── which group ──────────────────────────────────────────────────────────

const CALLS = groupedTable({ id: "calls", v: "Length\n($m$ minutes)", f: "Number\nof calls", letter: "m", ends: [[0, 4], [4, 10], [10, 20], [20, 40]], fs: [14, 9, 11, 6], what: "lengths", who: "calls", one: "call", tint: true })
const WHICH: Beat[] = [
  tapModal("k-modal", "Here are the lengths of $40$ phone calls. Tap the group with the most calls.", CALLS, { then: "$0 < m \\leqslant 4$ has the most calls. It is called the *modal class*.", wait: 5000 }),
  fillTable("k-count", "Now let's find the group the median is in. Count the calls as you go down.", S => { inTable(S); ftable(CALLS, { cols: [countCol(CALLS, i => i === 0)] })(S) }, {
    at: ["r1:c", "r2:c", "r3:c"], want: soFar(CALLS).slice(1), why: (_S, _v, i) => `There were $${soFar(CALLS)[i]}$ before. Add the next $${CALLS.fs[i + 1]}$.`, walk: [{ say: "The first group has $14$ calls. The next one has $9$ more." }],
  }),
  tapMiddle("k-median", "With $40$ calls, we want the $20$th and the $21$st. Tap the group they are in.", CALLS, { then: "The median is somewhere in $4 < m \\leqslant 10$. The table can't tell us exactly where.", wait: 5600 }),
  ownEstimate("k-mean", "Now estimate the mean length of the $40$ calls. The groups have different widths.", CALLS),
]

// ── exam questions ───────────────────────────────────────────────────────

const X1 = "8 The table summarises the distances, $d$ m, that $80$ women threw the javelin.\n(b) Calculate an estimate of the mean distance the javelin was thrown."
const T1 = groupedTable({ id: "x1", v: "Distance ($d$ m)", f: "Frequency", letter: "d", ends: [[20, 25], [25, 30], [30, 35], [35, 40], [40, 45], [45, 50]], fs: [6, 16, 25, 18, 13, 2], what: "distances", who: "women", one: "woman" })
const X2 = "2 (b) Jay records the distances travelled by $50$ cars.\nThe frequency table shows the results.\n(i) Work out the fraction of the cars that have travelled more than $50\\,000$ km.\nGive your answer in its simplest form.\n(ii) Find the interval that contains the median.\n(iii) Calculate an estimate of the mean distance travelled."
const T2 = groupedTable({ id: "x2", v: "Distance\n($d$ thousand km)", f: "Frequency", letter: "d", ends: [[10, 40], [40, 50], [50, 60], [60, 100]], fs: [8, 14, 11, 17], what: "distances", who: "cars", one: "car", across: true })
const X3 = "11 (a) The table below summarises the times taken by $50$ athletes to run $400$ m.\n(i) State the modal class.\n(ii) Calculate an estimate of the mean time taken by these athletes."
const T3 = groupedTable({ id: "x3", v: "Time\n($t$ seconds)", f: "Frequency", letter: "t", lt: true, ends: [[50, 55], [55, 60], [60, 65], [65, 70], [70, 75]], fs: [7, 16, 15, 11, 1], what: "times", who: "athletes", one: "athlete", across: true })
const X4 = "5 (a) A group of students each complete a puzzle.\nThe table shows the time, $t$ seconds, each student took to complete the puzzle.\n(i) Find the number of students who took $2$ minutes $20$ seconds or less to complete the puzzle.\n(ii) Calculate an estimate of the mean time taken, in seconds, to complete the puzzle."
const T4 = groupedTable({ id: "x4", v: "Time\n($t$ seconds)", f: "Frequency", letter: "t", ends: [[80, 120], [120, 140], [140, 150], [150, 240]], fs: [13, 26, 27, 24], what: "times", who: "students", one: "student", across: true })
const X5 = `7 (b) The table shows the amount of money spent on a website by each customer on Tuesday.\n(i) Calculate an estimate of the mean.\n(ii) An error was made and one of the sales on Tuesday was not included in the table.\nThat customer spent $${D}41$.\nTristan says:\nIf that value had been included in the table, then the estimated mean would have been higher.\nWithout calculation, explain why he is correct.`
const T5 = groupedTable({ id: "x5", v: `Amount of\nmoney ($${D}m$)`, f: "Frequency", letter: "m", ends: [[0, 30], [30, 40], [40, 50], [50, 60], [60, 90]], fs: [22, 16, 24, 19, 14], what: "amounts", who: "customers", one: "customer", across: true })
const X6 = "9 (b) The times taken by the $80$ students to complete a Science test are shown in the frequency table.\nAn estimate for the mean time taken to complete the test is $67.625$ minutes.\nThis is calculated using the mid-interval value as an estimate of the time in each interval.\nCalculate the value of $p$ and the value of $q$."
const T6 = groupedTable({ id: "x6", v: "Time\n($m$ minutes)", f: "Frequency", letter: "m", ends: [[40, 50], [50, 60], [60, 70], [70, 80], [80, 90]], fs: [8, 13, "p", 20, "q"], what: "times", who: "students", one: "student", across: true })
const X7 = "9 (b) The frequency table shows the heights of $50$ Variety $B$ trees.\nUsing the midpoints of the intervals, the estimated mean height of these Variety $B$ trees is $1.81$ m.\nCalculate the value of $p$ and the value of $q$."
const T7 = groupedTable({ id: "x7", v: "Height ($h$ m)", f: "Frequency", letter: "h", ends: [[1.5, 1.7], [1.7, 1.8], [1.8, 1.9], [1.9, 2.3]], fs: ["p", 15, 17, "q"], what: "heights", who: "trees", one: "tree", across: true })
const T7L = groupedTable({ id: "x7l", v: "Mass ($m$ kg)", f: "Frequency", letter: "m", ends: [[0, 10], [10, 20], [20, 40], [40, 60]], fs: ["p", 6, 8, "q"], what: "masses", who: "bags", one: "bag", across: true })

const mids = (id: string, say: string, T: FT, o: { given?: number[] } = {}) => {
  const at = T.vals.flatMap((_, i) => (o.given?.includes(i) ? [] : [i]))
  return fillTable(id, say, S => { inTable(S); ftable(T, { cols: [midCol(T, i => !!o.given?.includes(i))] })(S) }, {
    at: at.map(i => `r${i}:m`), want: at.map(i => Number(T.vals[i])), why: (_S, _v, i) => whyMid(T, at[i]),
    walk: [{ say: `The first group goes from $${T.ends![0][0]}$ to $${T.ends![0][1]}$. Add them, then halve.` }, { say: `That is $${T.vals[0]}$. Do the same for the others.` }],
  })
}
const EXAM: Beat[] = [
  // s19_21 Q8(b)
  ...inQuestion(X1, [
    qIntro("x1-intro", S => { pic(S); ftable(T1)(S) }),
    mids("x1-mid", "Let's do this one together. Find the midpoint of each group.", T1),
    fillTable("x1-times", "Now multiply each midpoint by its frequency.", S => { inTable(S); ftable(T1, { cols: [midCol(T1), timesCol(T1, () => false)] })(S) }, {
      at: each(T1, i => `r${i}:x`), want: products(T1), why: (_S, _v, i) => `Look at this one again. It is $${T1.vals[i]} \\times ${T1.fs[i]}$.`, walk: [{ say: "Start with $22.5 \\times 6$, then $27.5 \\times 16$." }],
    }),
    ask("x1-mean", "Add the last column and divide by the $80$ women. What is the mean?", S => { keys(S); ftable(T1, { cols: [midCol(T1), timesCol(T1)], lit: ["x"] })(S) }, {
      answer: 33.875, calc: true, accept: v => [33.875, 33.88, 33.9].some(a => Math.abs(a - v) < 1e-6), form: eqBox("mean", "m"), slips: groupSlips(T1).map(s => ({ ...s, v: M(Number(s.v)) })), other: "Add the last column, then divide by $80$.", walk: groupWalk(T1).slice(2),
    }),
  ], { short: "(b) Calculate an estimate of the mean distance the javelin was thrown." }),
  // w24_22 Q2(b)
  ...inQuestion(X2, [
    qIntro("x2-intro", S => { pic(S); ftable(T2)(S) }, { say: "We'll do this one together too.", after: 6.5 }),
    tapOn("x2-more", "The table is in thousands of km. Tap the groups that are more than $50$.", S => { pic(S); ftable(T2, { tap: "row", want: "r2" })(S) }, {
      need: 2, check: (_S, k) => k === "r2" || k === "r3" || (k === "r1" ? "These cars travelled $50$ thousand km or less." : "These cars travelled $40$ thousand km or less."),
      each: (S, f) => ftable(T2, { tap: "row", want: f.includes("r2") ? "r3" : "r2", lit: f })(S), then: S => ftable(T2, { lit: ["r2", "r3"] })(S), walk: [{ say: "$50\\,000$ km is $50$ thousand km." }],
    }),
    askFrac("x2-i", "What fraction of the $50$ cars is that? Write it in its simplest form.", S => { keys(S); ftable(T2, { lit: ["r2", "r3"] })(S) }, {
      top: 14, bot: 25, lowest: true, lead: atom("ql", words("fraction")), walk: [{ say: "$11 + 17 = 28$ cars travelled more than $50$ thousand km." }, { say: "So it is $28$ out of $50$. Divide both by $2$." }],
    }),
    fillTable("x2-count", "Now part (ii). Count the cars as you go along.", S => { inTable(S); ftable(T2, { cols: [countCol(T2, i => i === 0)] })(S) }, {
      at: ["r1:c", "r2:c", "r3:c"], want: soFar(T2).slice(1), why: (_S, _v, i) => `There were $${soFar(T2)[i]}$ before. Add the next $${T2.fs[i + 1]}$.`, walk: [{ say: "The first group has $8$ cars. The next one has $14$ more." }],
    }),
    tapMiddle("x2-ii", "With $50$ cars, we want the $25$th and the $26$th. Tap the group they are in.", T2),
    mids("x2-mid", "Now part (iii). Find the midpoints. The groups have different widths.", T2),
    ownEstimate("x2-iii", "Now estimate the mean distance.", T2, { mids: true }),
  ], { shorts: { "x2-more": "(i) Work out the fraction of the cars that have travelled more than $50\\,000$ km.", "x2-i": "(i) Work out the fraction of the cars that have travelled more than $50\\,000$ km.\nGive your answer in its simplest form.", "x2-count": "(ii) Find the interval that contains the median.", "x2-ii": "(ii) Find the interval that contains the median.", "x2-mid": "(iii) Calculate an estimate of the mean distance travelled.", "x2-iii": "(iii) Calculate an estimate of the mean distance travelled." } }),
  // s17_22 Q11(a)
  ...inQuestion(X3, [
    qIntro("x3-intro", S => { pic(S); ftable(T3)(S) }, { say: "Now do these on your own. Read this one first.", after: 5.4 }),
    ...tracked("the modal class", [tapModal("x3-i", "Tap the modal class.", T3)]),
    ...tracked("the estimated mean", [ownEstimate("x3-ii", "Now estimate the mean. The empty boxes are there if you want them.", T3)]),
  ], { shorts: { "x3-i": "(i) State the modal class.", "x3-ii": "(ii) Calculate an estimate of the mean time taken by these athletes." } }),
  ...onlyAfter(["x3-ii"], ownQ("The table shows the masses of $40$ parcels.\nCalculate an estimate of the mean mass.", ownEstimate("x3-like", "Here is one more like it.", groupedTable({ id: "x3l", v: "Mass ($m$ kg)", f: "Frequency", letter: "m", ends: [[0, 2], [2, 4], [4, 6], [6, 8]], fs: [6, 14, 12, 8], what: "masses", who: "parcels", one: "parcel", across: true })))),
  // s22_22 Q5(a)
  ...inQuestion(X4, [
    qIntro("x4-intro", S => { pic(S); ftable(T4)(S) }, { say: "Here is the next one.", after: 6 }),
    ...tracked("reading a grouped table", [ask("x4-i", "How many students took $2$ minutes $20$ seconds or less?", S => { keys(S); ftable(T4)(S) }, {
      answer: 39, calc: true, form: eqBox("students"), slips: [{ v: "26", say: "The first group is quicker, so they count too." }, { v: "13", say: "$2$ minutes $20$ seconds is $140$ seconds, not $120$." }, { v: "66", say: "$2$ minutes $20$ seconds is $140$ seconds. Stop there." }],
      other: "Change $2$ minutes $20$ seconds into seconds first.", walk: [{ say: "$2$ minutes is $120$ seconds, so $2$ minutes $20$ seconds is $140$ seconds." }, { say: "Add the groups up to $140$. Work out $13 + 26$." }], then: S => ftable(T4, { lit: ["r0", "r1"] })(S),
    })]),
    ...tracked("the estimated mean", [ownEstimate("x4-ii", "Now estimate the mean time.", T4)]),
  ], { shorts: { "x4-i": "(i) Find the number of students who took $2$ minutes $20$ seconds or less to complete the puzzle.", "x4-ii": "(ii) Calculate an estimate of the mean time taken, in seconds, to complete the puzzle." } }),
  ...onlyAfter(["x4-ii"], ownQ("The table shows how long $50$ films last.\nCalculate an estimate of the mean length.", ownEstimate("x4-like", "Here is one more like it.", groupedTable({ id: "x4l", v: "Length ($m$ minutes)", f: "Frequency", letter: "m", ends: [[60, 80], [80, 90], [90, 100], [100, 140]], fs: [10, 12, 18, 10], what: "lengths", who: "films", one: "film", across: true })))),
  // s23_22 Q7(b)
  ...inQuestion(X5, [
    qIntro("x5-intro", S => { pic(S); ftable(T5)(S) }, { say: "Do part (i) on your own, and part (ii) with me.", after: 7.5 }),
    ...tracked("the estimated mean", [ownEstimate("x5-i", "Estimate the mean for the customers.", T5)]),
    tapOn("x5-41", `Now part (ii). Which group does $${D}41$ go in? Tap it.`, S => { pic(S); ftable(T5, { cols: [midCol(T5)], tap: "row", want: "r2" })(S) }, {
      check: (_S, k) => k === "r2" || "$41$ is a bit more than $40$. Look for the group that starts there.", then: S => { ftable(T5, { cols: [midCol(T5)], lit: ["r2"] })(S); speak(S, `The estimate uses the midpoint. So $${D}41$ counts as $${D}45$.`) }, wait: 5000,
    }),
    pickBeat("x5-ii", `The estimated mean was about $${D}42.80$. Why does it go up?`, S => { pic(S); ftable(T5, { cols: [midCol(T5)], lit: ["r2"] })(S) }, {
      options: [`$${D}41$ is more than $${D}40$`, `$${D}45$ is more than $${D}42.80$`, "There is one more customer"], answer: 1,
      notes: { 0: "The mean isn't $40$. Compare the new amount with the mean.", 2: "One more customer can pull the mean up or down. It depends on the amount." },
      rightNote: "$41$ counts as $45$. That is above the mean, so the mean goes up.", after: 6600,
    }),
  ], { shorts: { "x5-i": "The table shows the amount of money spent on a website by each customer on Tuesday.\n(i) Calculate an estimate of the mean.", "x5-41": `(ii) One of the sales on Tuesday was not included in the table.\nThat customer spent $${D}41$.`, "x5-ii": "(ii) If that value had been included in the table, then the estimated mean would have been higher.\nWithout calculation, explain why he is correct." } }),
  // s21_21 Q9(b)
  ...inQuestion(X6, [
    qIntro("x6-intro", S => { pic(S); ftable(T6)(S) }, { say: "Here is a new kind. We'll do it together.", after: 8 }),
    ask("x6-pq", "There are $80$ students altogether. What do $p$ and $q$ add up to?", S => { keys(S); ftable(T6, { lit: ["f"] })(S) }, {
      answer: 39, calc: true, form: (_S, box) => row([atom("pq", "p + q"), op("qe", "="), box]), slips: [{ v: "41", say: "That is the ones we know. How many are left out of $80$?" }], other: "Take the ones we know away from $80$.", walk: [{ say: "The ones we know make $8 + 13 + 20 = 41$." }, { say: "Work out $80 - 41$." }],
    }),
    ask("x6-all", "The mean is $67.625$ minutes. How many minutes did all $80$ take together?", S => { keys(S); ftable(T6)(S) }, {
      answer: 5410, calc: true, form: eqBox("total", "minutes"), slips: [{ v: "0.8453", tol: 0.001, say: "The mean is for one student. Multiply it by $80$." }], other: "The mean times how many there are gives the total.", walk: [{ say: "The mean times how many there are gives the total." }, { say: "Work out $67.625 \\times 80$." }],
    }),
    fillTable("x6-times", "Multiply each midpoint by its frequency. For $p$ and $q$ it is $65p$ and $85q$.", S => { inTable(S); ftable(T6, { cols: [midCol(T6), { id: "x", head: "Midpoint ×\nfrequency", cells: [null, null, "65p", null, "85q"] }] })(S) }, {
      at: ["r0:x", "r1:x", "r3:x"], want: [360, 715, 1500], why: (_S, _v, i) => { const k = [0, 1, 3][i]; return `Look at this one again. It is $${T6.vals[k]} \\times ${T6.fs[k]}$.` }, walk: [{ say: "Start with $45 \\times 8$, then $55 \\times 13$." }],
    }),
    ask("x6-left", "All of it makes $5410$. How much of that is $65p + 85q$?", S => { keys(S); ftable(T6, { cols: [midCol(T6), { id: "x", head: "Midpoint ×\nfrequency", cells: [360, 715, "65p", 1500, "85q"] }] })(S) }, {
      answer: 2835, calc: true, form: (_S, box) => row([atom("pq", "65p + 85q"), op("qe", "="), box]), slips: [{ v: "2575", say: "That is the ones we know. Take it away from $5410$." }], other: "Take the numbers we know away from $5410$.", walk: [{ say: "The ones we know make $360 + 715 + 1500 = 2575$." }, { say: "Work out $5410 - 2575$." }],
      then: S => speak(S, "We know $p + q = 39$. So we can write $39 - q$ in place of $p$."), wait: 5400,
    }),
    askBoxes("x6-sub", "Now $65(39 - q) + 85q = 2835$. Open the brackets and collect the $q$ terms.", S => { keys(S); ftable(T6)(S) }, {
      n: 2, shape: "split", typed: "2535\n20", answer: 2535,
      form: S => row([multiBox(S, 0), op("op", "+"), multiBox(S, 1), atom("ov", "q"), op("oe", "="), atom("or", "2835")]),
      check: (_S, [a, b]) => (a === 2535 && b === 20 ? { v: "right" } : { v: "wrong", say: a !== 2535 ? "The first box is $65 \\times 39$." : b === 150 ? "It is $-65q$, so take it away from $85q$." : "The second box is $85q - 65q$." }),
      walk: [{ say: "$65 \\times 39 = 2535$, and $65 \\times q$ gives $-65q$." }, { say: "Then $-65q + 85q$ makes $20q$." }],
    }),
    ask("x6-q", "So $2535 + 20q = 2835$. What is $q$?", S => { keys(S); ftable(T6)(S) }, {
      answer: 15, calc: true, form: (_S, box) => row([atom("ql", "q"), op("qe", "="), box]), slips: [{ v: "300", say: "That is $20q$. Now divide by $20$." }, { v: "268.5", say: "Move $2535$ across the $=$. It becomes $-2535$." }], other: "Move $2535$ across the $=$, then divide by $20$.", walk: [{ say: "Move $2535$ across. $20q = 2835 - 2535 = 300$." }, { say: "Work out $300 \\div 20$." }],
    }),
    ask("x6-p", "$p + q = 39$ and $q$ is $15$. What is $p$?", S => { keys(S); ftable({ ...T6, fs: [8, 13, "p", 20, { tex: "15", state: "ok" }] })(S) }, {
      answer: 24, calc: true, form: (_S, box) => row([atom("ql", "p"), op("qe", "="), box]), slips: [{ v: "54", say: "Take $15$ away from $39$." }], walk: [{ say: "Work out $39 - 15$." }], then: S => ftable({ ...T6, fs: [8, 13, { tex: "24", state: "ok" }, 20, { tex: "15", state: "ok" }] })(S),
    }),
  ], { short: "There are $80$ students, and the estimated mean is $67.625$ minutes.\nCalculate the value of $p$ and the value of $q$." }),
  // s24_22 Q9(b)
  ...inQuestion(X7, [
    qIntro("x7-intro", S => { pic(S); ftable(T7)(S) }, { say: "Last one. It is like the one before, so do it on your own.", after: 6.5 }),
    ...tracked("finding two missing frequencies", [twoGaps("x7", "Find $p$ and $q$.", T7, 50, 1.81, [10, 8])]),
  ], { short: "$50$ trees. The estimated mean height is $1.81$ m.\nCalculate the value of $p$ and the value of $q$." }),
  ...onlyAfter(["x7"], ownQ("The table shows the masses of $20$ bags.\nThe estimated mean is $27$ kg. Find $p$ and $q$.", twoGaps("x7-like", "Here is one more like it.", T7L, 20, 27, [2, 4]))),
]

// ── the check ────────────────────────────────────────────────────────────

const ck = (id: string, name: string, unit: string, letter: string, ends: [number, number][], fs: (number | string)[], who: string, one: string): FT => groupedTable({ id, v: `${name}\n($${letter}$ ${unit})`, f: "Frequency", letter, ends, fs, what: `${name.toLowerCase()}s`, who, one, across: true })
const askMid = (id: string, say: string, a: number, b: number, unit: string) => ask(id, say, S => { keys(S); span(a, b, unit)(S) }, {
  answer: (a + b) / 2, calc: true, form: eqBox("midpoint"), slips: [{ v: M((b - a) / 2), say: `That is half of the width. Start at $${a}$ and go that far up.` }, { v: M(a + b), say: "That is the two ends added together. Now halve it." }, { v: M(b - a), say: "That is how wide the group is. Find the middle of it." }, { v: M(a + b / 2), say: "Your calculator only halved the last number. Add the ends first, then halve." }],
  other: "Add the two ends, then halve.", walk: [{ say: `Add the two ends. $${a} + ${b} = ${a + b}$.` }, { say: "Then halve it." }], then: span(a, b, unit, true),
})
const CHECK = checkUp("c", [
  pictured("a midpoint",
    ["A group in a table is $15 < t \\leqslant 40$.", askMid("c1", "What is its midpoint?", 15, 40, "minutes")],
    ["A group in a table is $30 < m \\leqslant 45$.", askMid("c1-like", "One more. What is its midpoint?", 30, 45, "grams")]),
  pictured("the modal class",
    ["The table shows how long $50$ people waited.", tapModal("c2", "Tap the modal class.", ck("c2", "Time", "minutes", "t", [[0, 5], [5, 10], [10, 20], [20, 30]], [9, 13, 17, 11], "people", "person"))],
    ["The table shows the heights of $40$ plants.", tapModal("c2-like", "One more. Tap the modal class.", ck("c2l", "Height", "cm", "h", [[0, 10], [10, 15], [15, 20], [20, 30]], [6, 15, 12, 7], "plants", "plant"))]),
  pictured("the group with the median",
    ["The table shows how long $50$ people waited.", tapMiddle("c3", "Tap the group that contains the median.", ck("c3", "Time", "minutes", "t", [[0, 5], [5, 10], [10, 20], [20, 30]], [9, 18, 4, 19], "people", "person"), { count: false })],
    ["The table shows the heights of $40$ plants.", tapMiddle("c3-like", "One more. Tap the group that contains the median.", ck("c3l", "Height", "cm", "h", [[0, 10], [10, 15], [15, 20], [20, 30]], [14, 3, 9, 14], "plants", "plant"), { count: false })]),
  pictured("the estimated mean",
    ["The table shows the masses of $25$ dogs.", ownEstimate("c4", "Estimate the mean mass.", ck("c4", "Mass", "kg", "m", [[0, 10], [10, 20], [20, 40]], [5, 12, 8], "dogs", "dog"))],
    ["The table shows the ages of $20$ people.", ownEstimate("c4-like", "One more. Estimate the mean age.", ck("c4l", "Age", "years", "a", [[0, 20], [20, 30], [30, 60]], [4, 10, 6], "people", "person"))]),
  pictured("two missing frequencies",
    ["The table shows the times of $20$ runners.\nThe estimated mean is $12$ minutes.", twoGaps("c5", "Find $p$ and $q$.", ck("c5", "Time", "minutes", "t", [[0, 10], [10, 20], [20, 30]], ["p", 8, "q"], "runners", "runner"), 20, 12, [9, 3])],
    ["The table shows the lengths of $30$ ropes.\nThe estimated mean is $7$ m.", twoGaps("c5-like", "One more. Find $p$ and $q$.", ck("c5l", "Length", "m", "x", [[0, 4], [4, 8], [8, 16]], ["p", 10, "q"], "ropes", "rope"), 30, 7, [9, 11])]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a grouped table hides the exact values, so we estimate the mean.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "The midpoint of a group is halfway between its two ends. Add them and halve.",
          "Multiply each midpoint by its frequency and add. Then divide by the total frequency.",
          "It is an estimate because we use the midpoints and not the exact values.",
          "The modal class is the group with the highest frequency.",
          "For the group with the median, count along the table until you reach the middle one.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...GROUPS, ...MIDS, ...MEAN, ...WHICH, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["g-line", "Numbers in groups"],
  ["m-15", "The middle of a group"],
  ["e-four", "Estimating the mean"],
  ["k-modal", "Which group?"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
