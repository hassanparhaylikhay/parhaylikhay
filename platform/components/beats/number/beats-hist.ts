/**
 * Histograms (9.7, the tenth lesson of Unit 9), on the number board with the
 * graph and the tables.
 *
 * Eight students fill a bar 5 cm wide. The student spreads the same eight over
 * 10 cm and then 20 cm, and the bar gets lower each time: so a bar's height
 * can't be the frequency. It is how many there are for each 1 cm, the
 * frequency density. The student fills in the widths and the densities, pulls
 * each bar out by its corner, and then reads bars back by their area.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s24_12 Q21 → 3, 6.8, 2.4; w24_21 Q2(b)(ii) → 46, 44, 38, 28;
 * w24_12 Q25 → 5, 3.5, 1; s23_22 Q7(a) → 15, 2.4 1.9 0.8, 43/100;
 * w23_22 Q3(b)(ii) → 46.7; w21_22 Q2(b) → 0.9 2.4 6.4 2.1, 28.8;
 * w10_22 Q5(c) → 4, 1 cm by 10 cm; s24_21 Q2(b)(ii) → 46.
 *
 * Colours: people and bars blue; what is pulled, read or looked at yellow.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type Scene, BLUE, QUIET, YELLOW, clamp, resetBeat } from "./scene"
import { type Beat, ask, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { frac } from "../equation"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { inTable, keys, pic, slipper, speak } from "./stat-kit"
import { type FT, ftable, groupedTable } from "./freqtable"
import { graph } from "./graph"
import { box4 } from "./barchart"
import { reach } from "./cumfreq"
import { type HO, type Hist, askArea, besideTable, crowd, dens, densCol, drawBars, eqBox, fillDens, fillFreqs, fillWidths, histo, widthCol } from "./hist"

const cms = (t: string) => `${t} cm`, mins = (t: string) => `${t} minutes`, plain = (t: string) => t
const D = "\\text{\\textdollar}"
/** The table over the keypad. */
const table = (T: FT, lit?: number, cols: "w" | "d" | "wd" | "" = "") => (S: Scene) => { inTable(S); ftable({ ...T, across: false }, { lit: lit === undefined ? [] : [`r${lit}`], cols: [...(cols.includes("w") ? [widthCol(T)] : []), ...(cols.includes("d") ? [densCol(T)] : [])] })(S) }
/** The histogram over the keypad. */
const under = (H: Hist, o?: HO) => (S: Scene) => { keys(S); histo(H, o)(S) }
/** The printed question: its table by its histogram. */
const both = (H: Hist, on: number[], T: FT = H.T) => (S: Scene) => { pic(S); S.beside = 0.42; ftable({ ...T, across: false })(S); histo(H, { on, still: true })(S) }

// ── the same people in a wider group ─────────────────────────────────────

const TALL: FT = groupedTable({ id: "h40", v: "Height\n($h$ cm)", f: "Number of\nstudents", letter: "h", ends: [[140, 150], [150, 155], [155, 160], [160, 170], [170, 190]], fs: [4, 8, 12, 8, 8], what: "heights", who: "students", one: "student" })
const H40: Hist = { T: TALL, x: [140, 190], y: [0, 3], xs: 10, ys: 1, xm: 5, ym: 0.2, step: [1, 0.1], xName: "Height (cm)", unit: cms }
/** The eight students in a group from 150, `w` cm wide. */
const eight = (w: number, o: HO & { pull?: undefined; corner?: boolean } = {}) => (S: Scene) => histo(H40, {
  on: [], bare: true, still: true, busy: true, ...o,
  areas: [{ id: "sp", pts: box4(150, 150 + w, 0, 8 / w), col: BLUE, op: 0.16, glide: true, at: 0.1 }, ...(o.areas ?? [])],
  pts: [...crowd("sp", 150, 150 + w, 8, { at: 0.5, each: 0.12 }), ...(o.corner ? [{ id: "spc", x: 150 + w, y: 8 / w, col: YELLOW, at: 0.9, on: (x: number) => 8 / Math.max(1, x - 150), drag: { any: true, snap: (x: number): Vec => { const X = clamp(Math.round(x), 155, 188); return [X, 8 / (X - 150)] } } }] : []), ...(o.pts ?? [])],
})(S)
/** The student pulls the corner out: the same eight stand further apart, and the bar gets lower. */
const spread = (id: string, text: string, from: number, to: number, then: string): Beat => ({
  id, say: text,
  enter: S => {
    pic(S)
    eight(from, { corner: true })(S)
    if (S.graph) S.graph.dragWant = { spc: `${150 + to},${8 / to}` }
    const slip = slipper([{ say: `Pull the yellow corner along until it is over $${150 + to}$.` }])
    S.onPtDrag = (S2, _pt, x, _y, done) => {
      if (S2.got.has("dragged")) return
      const w = x - 150, G = S2.graph!, A = G.areas.find(q => q.id === "sp")
      if (A) A.pts = box4(150, x, 0, 8 / w)
      for (const p of crowd("sp", 150, x, 8)) { const q = G.pts.find(z => z.id === p.id); if (q) { q.x = p.x; q.y = p.y } }
      if (!done) return
      if (Math.abs(w - to) > Math.max(0.6, reach(S2, H40.step)[0])) { slip(S2, w < to ? `Go a bit further, to $${150 + to}$.` : `That is too far. Go back to $${150 + to}$.`); return }
      S2.got.add("dragged")
      S2.note = null; S2.flashGood = 1; S2.touched = "graph"
      eight(to)(S2)
      speak(S2, then)
    }
    look(S)
  },
  done: S => S.got.has("dragged"),
  advanceAfter: 5200,
})

const SAME: Beat[] = [
  watch("s-eight", "Here are $8$ students. They are all between $150$ and $155$ cm tall.", S => { pic(S); eight(5)(S) }, 5.4),
  spread("s-spread", "What if the group was wider? Pull the yellow corner along to $160$ cm.", 5, 10, "It is still $8$ students. The group is twice as wide, so the bar is half as tall."),
  ask("s-guess", "Now we make the group $20$ cm wide. How many lines of students will there be?", S => { keys(S); eight(10)(S) }, {
    answer: 1, form: eqBox("lines"), slips: [{ v: "2", say: "There are $2$ now. What happens when it gets twice as wide again?" }, { v: "4", say: "It gets wider, so the bar gets lower. There are $2$ lines now." }], other: "There are $2$ lines now. The group gets twice as wide.",
    walk: [{ say: "There are $2$ lines of students now." }, { say: "Twice as wide means half as many lines." }], then: S => { eight(20)(S); speak(S, "All $8$ of them fit in one line now. Twice as wide, so half as tall again.") }, wait: 5600,
  }),
  ask("s-full", "What if this wide bar was as tall as the first one? How many students would fill it?", S => {
    keys(S)
    histo(H40, { on: [], bare: true, still: true, busy: true, areas: [{ id: "sp", pts: box4(150, 170, 0, 1.6), col: BLUE, op: 0.16, glide: true, at: 0.1 }], pts: crowd("sp", 150, 170, 32, { h: 1.6, at: 0.3 }).map((p, k) => (k < 8 ? p : { ...p, id: `gh${k}`, col: QUIET, glide: false, at: 0.8 + k * 0.03 })) })(S)
  }, {
    answer: 32, calc: true, form: eqBox("students"), slips: [{ v: "8", say: "That is only the bottom line. Count all of the lines." }, { v: "24", say: "Those are the grey ones. Count the blue ones as well." }], other: "There are $8$ in each line. How many lines are there?",
    walk: [{ say: "There are $8$ students in each line." }, { say: "There are $4$ lines." }], then: S => { eight(20)(S); speak(S, "But there are only $8$ students in this group. So a wider bar has to be lower.") }, wait: 6200,
  }),
]

// ── frequency density ────────────────────────────────────────────────────

const DENS: Beat[] = [
  ask("d-each", "How tall should a bar be? $8$ students share $5$ cm. How many is that for each $1$ cm?", S => { keys(S); eight(5)(S) }, {
    answer: 1.6, dec: true, calc: true, form: (_S, box) => eqBox("8 \\div 5", undefined, true)(_S, box), slips: [{ v: "0.625", say: "That is $5 \\div 8$. Divide the $8$ students by the $5$ cm." }, { v: "40", say: "That is $8 \\times 5$. Share the $8$ students between $5$ cm." }, { v: "4", say: "That is how many lines there are. Share the $8$ students between $5$ cm." }], other: "Divide the $8$ students by the $5$ cm.",
    walk: [{ say: "There are $8$ students for $5$ cm." }, { say: "For $1$ cm, divide by $5$." }],
    then: S => { histo(H40, { on: [1], who: true, still: true, reads: [{ id: "top", x: 150, y: 1.6, col: YELLOW, from: "y", at: 0.9 }] })(S); speak(S, "So the bar goes up to $1.6$. This height is called the *frequency density*.") }, wait: 6000,
  }),
  ask("d-ten", "This group has $8$ students too, but it is $10$ cm wide. What is its frequency density?", under(H40, { on: [1], who: true, areas: [{ id: "base", pts: box4(160, 170, 0, 0.05), col: YELLOW, op: 0.95, edge: false, at: 0.8 }] }), {
    answer: 0.8, dec: true, calc: true, form: eqBox("frequency density"), slips: [{ v: "8", say: "That is the frequency. Divide it by the width, $10$." }, { v: "80", say: "That is $8 \\times 10$. Divide this time." }, { v: "1.6", say: "That is for the group that is $5$ cm wide. This one is $10$ cm wide." }, { v: "1.25", say: "That is $10 \\div 8$. Divide the $8$ students by the $10$ cm." }], other: "Divide the $8$ students by the $10$ cm.",
    walk: [{ say: "There are $8$ students for $10$ cm." }, { say: "For $1$ cm, divide by $10$." }],
    then: S => { histo(H40, { on: [1, 3], who: true })(S); speak(S, "So the *frequency density* is the frequency divided by the width of the group.") }, wait: 6000,
  }),
  fillWidths("d-widths", "Here are $40$ students in groups. First, find how wide each group is.", TALL, { wait: 2400 }),
  fillDens("d-fill", "Now find each frequency density. Divide the frequency by the width.", TALL, { widths: true, given: [1, 3], wait: 2600 }),
  drawBars("d-draw", "Two bars are done. Pull the yellow corner to the end of the group and up to its density.", H40, {
    on: [1, 3], next: { 2: "Now draw the bar from $155$ to $160$ cm.", 4: "Now draw the last bar." },
    then: S => { S.beside = false; S.dtable = null; histo(H40, { who: true, still: true })(S); speak(S, "This is called a *histogram*. The bars touch, because the groups have no gaps between them.") }, wait: 7400,
  }),
  pickBeat("d-same", "Look at the two yellow bars. Which one has more students in it?", S => { pic(S); histo(H40, { who: true, lit: [3, 4], still: true })(S) }, {
    options: ["The taller one", "The wider one", "They have the same"], answer: 2, notes: { 0: "Count the dots in each bar.", 1: "Count the dots in each bar." },
    rightNote: "Both have $8$ students. In the wide one they are more spread out, so it is lower.", after: 5800,
  }),
]

// ── reading a bar ────────────────────────────────────────────────────────

const CLINIC: FT = groupedTable({ id: "clin", v: "Time\n($t$ minutes)", f: "Frequency", letter: "t", ends: [[0, 20], [20, 30], [30, 35], [35, 45], [45, 60]], fs: [8, 16, 16, 14, 6], what: "times", who: "people", one: "person" })
const H60: Hist = { T: CLINIC, x: [0, 60], y: [0, 4], xs: 10, ys: 1, xm: 5, ym: 0.2, step: [1, 0.1], xName: "Time (minutes)", unit: mins }
const inBar = (i: number): HO => ({ lit: [i], pts: crowd("in", CLINIC.ends![i][0], CLINIC.ends![i][1], Number(CLINIC.fs[i]), { at: 0.3, each: 0.05, col: YELLOW }) })
const BACK: Beat[] = [
  watch("b-clinic", "This histogram shows how long $60$ people waited at a clinic.", S => { pic(S); histo(H60, { still: true })(S) }, 5.4),
  askArea("b-area", "How many people waited $20$ to $30$ minutes? Multiply the height of the bar by its width.", H60, 1, { then: S => { histo(H60, inBar(1))(S); speak(S, "Height times width is the *area* of the bar. So the area tells us how many people there are.") }, wait: 6400 }),
  askArea("b-two", "How many people waited $30$ to $35$ minutes?", H60, 2, { then: S => { histo(H60, inBar(2))(S); speak(S, "It is $16$ people again. This bar is half as wide and twice as tall.") }, wait: 5400 }),
  askArea("b-part", "How many people waited $35$ to $40$ minutes? That is only part of the bar.", H60, 3, { b: 40, then: S => speak(S, "This is an estimate. We don't know exactly where in the group each person is."), wait: 6000 }),
]

// ── exam questions ───────────────────────────────────────────────────────

const SUN: FT = groupedTable({ id: "sun", v: "Height\n($h$ cm)", f: "Frequency", letter: "h", ends: [[100, 120], [120, 140], [140, 150], [150, 160]], fs: [28, 60, 68, 24], what: "heights", who: "sunflowers", one: "sunflower" })
const X1: Hist = { T: SUN, x: [100, 160], y: [0, 8], xs: 10, ys: 1, xm: 2, ym: 0.2, step: [1, 0.1], xName: "Height (cm)", unit: cms }
const CARS: FT = groupedTable({ id: "cars", v: "Speed\n($s$ km/h)", f: "Frequency", letter: "s", ends: [[20, 30], [30, 40], [40, 45], [45, 50], [50, 70]], fs: [24, 46, 44, 38, 28], what: "speeds", who: "vehicles", one: "vehicle" })
const X2: Hist = { T: CARS, x: [20, 70], y: [0, 10], xs: 10, ys: 1, xm: 1, ym: 0.2, step: [1, 0.1], xName: "Speed (km/h)", unit: t => `${t} km/h` }
const SCHOOL: FT = groupedTable({ id: "schl", v: "Time\n($t$ minutes)", f: "Frequency", letter: "t", ends: [[0, 5], [5, 10], [10, 20], [20, 40]], fs: [30, 25, 35, 20], what: "times", who: "students", one: "student" })
const X3: Hist = { T: SCHOOL, x: [0, 40], y: [0, 7], xs: 10, ys: 1, xm: 1, ym: 0.1, step: [1, 0.1], xName: "Time (minutes)", unit: mins }
const SPEND: FT = groupedTable({ id: "spnd", v: `Amount of\nmoney ($${D}m$)`, f: "Frequency", letter: "m", ends: [[0, 30], [30, 40], [40, 50], [50, 60], [60, 90]], fs: [15, 18, 24, 19, 24], what: "amounts", who: "customers", one: "customer" })
const X4: Hist = { T: SPEND, x: [0, 90], y: [0, 3], xs: 10, ys: 1, xm: 2, ym: 0.1, step: [1, 0.05], xName: `Amount of money ($)`, unit: t => t.replace("$", `$${D}`) }
const STEPS: FT = groupedTable({ id: "stps", v: "Number of steps\n($n$ thousand)", f: "Frequency", letter: "n", ends: [[5, 8], [8, 10], [10, 12], [12, 15], [15, 20]], fs: [9, 16, 14, 15, 6], what: "steps", who: "days", one: "day" })
const X5: Hist = { T: STEPS, x: [5, 20], y: [0, 10], xs: 1, ys: 2, xm: 0.2, ym: 0.2, step: [0.2, 0.1], xName: "Number of steps (thousand)", unit: plain }
const SCI: FT = groupedTable({ id: "sci", v: "Score ($s$)", f: "Frequency", letter: "s", ends: [[0, 40], [40, 60], [60, 70], [70, 80], [80, 100]], fs: [36, 48, 64, 60, 42], what: "scores", who: "students", one: "student" })
const X6: Hist = { T: SCI, x: [0, 100], y: [0, 10], xs: 20, ys: 1, xm: 2, ym: 0.2, step: [1, 0.1], xName: "Score", unit: plain }
const APP: FT = groupedTable({ id: "appl", v: "Mass\n($m$ grams)", f: "Frequency", letter: "m", ends: [[60, 80], [80, 90], [90, 95], [95, 100], [100, 110], [110, 130]], fs: [10, 16, 20, 21, 22, 1], what: "masses", who: "apples", one: "apple" })
const CLIMB: FT = groupedTable({ id: "clmb", v: "Time taken\n($h$ hours)", f: "Frequency", letter: "h", ends: [[5.5, 6.5], [6.5, 7.5], [7.5, 8], [8, 8.5], [8.5, 10.5]], fs: [8, 15, 20, 23, 14], what: "times", who: "adults", one: "adult" })

/** Two of the rectangles as they are drawn, measured in centimetres: what is known written on them. */
const drawn = (o: { w2?: string; h2?: string; dens?: boolean }) => (S: Scene) => {
  graph(S, {
    x0: 74, x1: 101, y0: 0, y1: 5, xs: 500, ys: 500, xm: 0, ym: 0, xName: "", yName: "", big: true, noLens: true, need: S.w < 700 ? 230 : 330,
    xTicks: [80, 90, 95].map(v => ({ v, tex: String(v) })), yTicks: [],
    areas: [
      { id: "r1", pts: box4(80, 90, 0, 1.6), col: BLUE, op: 0.3, rise: true, ...(o.dens ? { tex: "1.6", labAt: [85, 0.8] as Vec } : {}), at: 0.2 }, { id: "r2", pts: box4(90, 95, 0, 4), col: YELLOW, op: 0.3, rise: true, ...(o.dens ? { tex: "4", labAt: [92.5, 2] as Vec } : {}), at: 0.7 },
      { id: "l1", pts: box4(77.5, 77.5, 0.8, 0.8), col: BLUE, op: 0, edge: false, tex: "4\\text{ cm}", at: 1.2 }, { id: `l2${o.h2 ?? ""}`, pts: box4(97.6, 97.6, 2, 2), col: YELLOW, op: 0, edge: false, tex: o.h2 ?? "?", at: 1.2 },
    ],
    spans: [{ id: "w1", x0: 80, x1: 90, y: 1.95, col: BLUE, tex: "2\\text{ cm}", at: 1 }, { id: `w2${o.w2 ?? ""}`, x0: 90, x1: 95, y: 4.35, col: YELLOW, tex: o.w2 ?? "?", at: 1 }],
  })
}
const onPaper = (o: Parameters<typeof drawn>[0]) => (S: Scene) => { keys(S); drawn(o)(S) }
const half = (v: number, w: number, tol = 0.07) => Math.abs(v - w) <= tol

const EXAM: Beat[] = [
  // s24_12 Q21
  ...inQuestion("21 The table shows the heights of $180$ sunflowers.\nComplete the histogram.", [
    qIntro("x1-intro", both(X1, [0]), { say: "Here is a question from a past paper. We'll do it together.", after: 6.4 }),
    fillWidths("x1-w", "First, find how wide each group is.", SUN, { wait: 2200 }),
    fillDens("x1-d", "The first bar goes up to $1.4$, because $28 \\div 20 = 1.4$. Find the other three.", SUN, { widths: true, given: [0], wait: 2400 }),
    drawBars("x1-bars", "Now draw the bar for $120$ to $140$ cm.", X1, { on: [0], next: { 2: "Now the bar for $140$ to $150$ cm.", 3: "Now draw the last bar, for $150$ to $160$ cm." }, last: "That is the whole histogram.", wait: 3400 }),
  ]),
  // w24_21 Q2(b)(ii)
  ...inQuestion("2 (b) The histogram shows the speeds of vehicles passing the checkpoint in the afternoon.\n(ii) Complete the frequency table.", [
    qIntro("x2-intro", both(X2, [0, 1, 2, 3, 4], { ...CARS, fs: [24, null, null, null, null] }), { say: "This one goes the other way. We'll do it together too.", after: 6.4 }),
    askArea("x2-a", "Start with $30$ to $40$ km/h. Multiply the height of its bar by its width.", X2, 1, { wait: 3000 }),
    fillFreqs("x2-ii", "So that frequency is $46$. Now find the other three.", X2, { given: [0, 1] }),
  ], { short: "(ii) Complete the frequency table." }),
  // w24_12 Q25
  ...inQuestion("25 The table shows the times each of $110$ students take to travel to school one day.\nComplete the histogram to show this information.", [
    qIntro("x3-intro", both(X3, [0]), { say: "Do this one on your own.", after: 6 }),
    ...tracked("the frequency densities", [fillDens("x3-d", "Find the frequency densities.", SCHOOL, { given: [0] })]),
    ...tracked("drawing the bars", [drawBars("x3-bars", "Now draw the bars.", X3, { on: [0] })]),
  ], { short: "Complete the histogram to show this information." }),
  // s23_22 Q7(a)
  ...inQuestion(`7 (a) On Monday, the amount of money spent on a website by each customer was recorded.\nThe table shows the results.\nThe histogram shows some of the results.\n(i) Find the value of $p$.\n(ii) Complete the histogram.\n(iii) One of these customers is selected at random to receive a discount voucher.\nCalculate the probability that this customer spent more than $${D}50$ on Monday.`, [
    qIntro("x4-intro", both(X4, [0, 1], { ...SPEND, fs: ["p", 18, 24, 19, 24] }), { say: "Here is the next one.", after: 8 }),
    ...tracked("a frequency from a bar", [askArea("x4-i", `Part (i). $p$ is the frequency from $${D}0$ to $${D}30$. Find $p$.`, X4, 0, { hist: { on: [0, 1] } })]),
    ...tracked("the frequency densities", [fillDens("x4-d", "Part (ii). Find the frequency densities that are missing.", SPEND, { given: [0, 1] })]),
    ...tracked("drawing the bars", [drawBars("x4-bars", "Now draw the bars.", X4, { on: [0, 1] })]),
    ...tracked("how many are above a value", [askBoxes("x4-iii", `Part (iii). What is the probability that this customer spent more than $${D}50$?`, S => { inTable(S); ftable({ ...SPEND, across: false })(S) }, {
      n: 2, shape: "frac", typed: "43\n100", answer: 43, form: S => frac("pr", multiBox(S, 0), multiBox(S, 1)),
      check: (_S, [t, b]) => {
        if (b && Math.abs(t / b - 0.43) < 1e-9) return { v: "right" }
        if (b === 100) return { v: "wrong", say: t === 24 ? "That is only the last group. $50$ to $60$ is more than $50$ too." : t === 19 ? "That is only one group. $60$ to $90$ is more than $50$ too." : `Add the customers who spent more than $${D}50$.`, ok: [1] }
        if (t === 43) return { v: "wrong", say: b === 85 ? "You left out the first group. It has $15$ customers." : "The bottom is all of the customers. Add up the whole table.", ok: [0] }
        return { v: "wrong", say: `Put the customers who spent more than $${D}50$ over all of the customers.` }
      },
      walk: [{ say: `The groups above $${D}50$ have $19$ and $24$ customers.` }, { say: "The bottom is all of the customers. Add up the whole table, with $p$ as well." }],
    })]),
  ], { short: "(i) Find the value of $p$.", shorts: { "x4-d": "(ii) Complete the histogram.", "x4-bars": "(ii) Complete the histogram.", "x4-iii": `(iii) Calculate the probability that this customer spent more than $${D}50$ on Monday.` } }),
  // w23_22 Q3(b)(ii)
  ...inQuestion("3 (b) Laila records the number of steps she walks each day for $60$ days.\nThe table shows the results.\n(ii) Laila has a target of $11\\,000$ steps every day.\nFind an estimate for the percentage of these $60$ days that Laila met her target.", [
    qIntro("x5-intro", both(X5, [0, 1, 2, 3, 4]), { say: "This part is new, so we'll do it together.", after: 8 }),
    askArea("x5-7", "Her target is $11$ on this scale. How many days are from $11$ to $12$?", X5, 2, { a: 11, keep: "days", wait: 2800 }),
    ask("x5-28", "On all the days above $12$ she met her target too. How many days is that in all?", table(STEPS), {
      answer: 28, calc: true, form: eqBox("days"), slips: [{ v: "21", say: "Those are the days above $12$. Add the $7$ days from $11$ to $12$ too." }, { v: "35", say: "You used all $14$ days from $10$ to $12$. Only $7$ of those are above $11$." }], other: "Add the $7$ days to the $15$ and the $6$.",
      walk: [{ say: "There are $7$ days from $11$ to $12$." }, { say: "Then there are $15$ days and $6$ days in the last two groups." }], wait: 2600,
    }),
    ask("x5-pc", "What percentage of the $60$ days is that?", table(STEPS), {
      answer: 46.7, calc: true, dec: true, form: eqBox("percentage", "%"), check: (_S, v) => (half(v, 46.6667) ? { v: "right" } : v === 47 || v === 46 ? { v: "notyet", say: "Write it to $1$ decimal place." } : { v: "wrong", say: v === 28 ? "That is how many days. Divide it by $60$, then multiply by $100$." : half(v, 53.3333) ? "That is the days when she didn't. Use the $28$ days." : half(v, 0.4667, 0.005) ? "Now multiply that by $100$." : "Divide $28$ by $60$, then multiply by $100$." }),
      walk: [{ say: "$28$ out of $60$ is $\\tfrac{28}{60}$." }, { say: "Multiply by $100$ to make it a percentage." }], wait: 2800,
    }),
  ], { short: "(ii) Laila has a target of $11\\,000$ steps every day.\nFind an estimate for the percentage of these $60$ days that Laila met her target." }),
  // w21_22 Q2(b)
  ...inQuestion("2 (b) $250$ students entered a science competition.\nThe table summarises their scores.\n(i) Complete the histogram to represent this data.\n(ii) Students who scored $75$ or more are awarded a distinction.\nFind an estimate for the percentage of the $250$ students who were awarded a distinction.", [
    qIntro("x6-intro", both(X6, [3]), { say: "Now do one like that on your own.", after: 8 }),
    ...tracked("the frequency densities", [fillDens("x6-d", "Part (i). Find the frequency densities.", SCI, { given: [3] })]),
    ...tracked("drawing the bars", [drawBars("x6-bars", "Now draw the bars.", X6, { on: [3] })]),
    ...tracked("a part of a bar", [ask("x6-72", "Part (ii). How many students got a distinction?", under(X6), {
      answer: 72, calc: true, form: eqBox("students"), slips: [{ v: "102", say: "You counted everyone from $70$ to $80$. Only the part from $75$ is $75$ or more." }, { v: "42", say: "Some students in the bar before that got $75$ or more too." }, { v: "30", say: "Those are the ones from $75$ to $80$. Add the last group too." }], other: "Find how many are from $75$ to $80$, then add the last group.",
      walk: [{ say: "From $75$ to $80$ is $5$ wide, and the bar goes up to $6$." }, { say: "So there are $6 \\times 5 = 30$ students in that part." }, { say: "Then add the $42$ students in the last group." }], wait: 2400,
    }), ask("x6-pc", "What percentage of the $250$ students is that?", under(X6), {
      answer: 28.8, calc: true, dec: true, form: eqBox("percentage", "%"), slips: [{ v: "72", say: "That is how many students. Write it as a percentage of $250$." }, { v: "0.288", say: "Now multiply that by $100$." }, { v: "29", say: "It comes out exactly. Don't round it." }], other: "Divide $72$ by $250$, then multiply by $100$.",
      walk: [{ say: "$72$ out of $250$ is $\\tfrac{72}{250}$." }, { say: "Multiply by $100$ to make it a percentage." }],
    })]),
  ], { short: "(i) Complete the histogram to represent this data.", shorts: Object.fromEntries(["x6-72", "x6-pc"].map(k => [k, "(ii) Students who scored $75$ or more are awarded a distinction.\nFind an estimate for the percentage of the $250$ students who were awarded a distinction."])) }),
  // w10_22 Q5(c)
  ...inQuestion("5 The table shows the distribution of the masses of $90$ apples.\n(c) A histogram is drawn to represent this information.\n(i) Calculate the frequency density of the interval $90 < m \\leqslant 95$.\n(ii) The rectangle representing the apples with masses in the interval $80 < m \\leqslant 90$ has width $2$ cm and height $4$ cm.\nFind the width and height of the rectangle representing the apples with masses in the interval $90 < m \\leqslant 95$.", [
    qIntro("x7-intro", S => { pic(S); ftable({ ...APP, across: false })(S) }, { say: "Here is a new kind. We'll do it together.", after: 9 }),
    ask("x7-4", "Part (i). Find the frequency density from $90$ to $95$.", table(APP, 2), { answer: 4, calc: true, form: eqBox("frequency density"), slips: [{ v: "20", say: "That is the frequency. Divide it by the width of the group, $5$." }, { v: "100", say: "That is $20 \\times 5$. Divide this time." }], other: "This group is $5$ wide. Work out $20 \\div 5$.", walk: [{ say: "The group is $95 - 90 = 5$ wide." }, { say: "Work out $20 \\div 5$." }], wait: 2400 }),
    ask("x7-w", "Part (ii). The bar for $80$ to $90$ is $2$ cm wide on paper. How wide is the bar for $90$ to $95$?", onPaper({}), { answer: 1, dec: true, form: eqBox("width", "cm"), slips: [{ v: "2", say: "This group is $5$ g wide, and the other one is $10$ g. So can they be the same?" }, { v: "5", say: "That is $5$ g on the scale. How many cm is it on paper?" }], other: "$10$ g is $2$ cm wide. So how wide is $5$ g?", walk: [{ say: "$10$ g is $2$ cm wide on paper." }, { say: "$5$ g is half of that." }], then: S => drawn({ w2: "1\\text{ cm}" })(S), wait: 2600 }),
    ask("x7-16", "Now the heights. What is the frequency density from $80$ to $90$?", table(APP, 1), { answer: 1.6, dec: true, calc: true, form: eqBox("frequency density"), slips: [{ v: "16", say: "That is the frequency. Divide it by the width of the group, $10$." }], other: "This group is $10$ wide. Work out $16 \\div 10$.", walk: [{ say: "The group is $10$ wide." }, { say: "Work out $16 \\div 10$." }], wait: 2400 }),
    ask("x7-h", "So a density of $1.6$ is $4$ cm tall on paper. How tall is a density of $4$?", onPaper({ w2: "1\\text{ cm}", dens: true }), {
      answer: 10, dec: true, calc: true, form: eqBox("height", "cm"), slips: [{ v: "1.6", say: "It is a bigger density, so the bar is taller. $4 \\div 1.6$ tells you how many times taller." }, { v: "6.4", say: "Don't add the difference. How many times bigger is $4$ than $1.6$?" }, { v: "2.5", say: "It is $2.5$ times as tall. Now multiply the $4$ cm by that." }, { v: "5", say: "Its area is more, but it is half as wide too. Compare the densities, $1.6$ and $4$." }], other: "How many times bigger is $4$ than $1.6$? The bar is that many times taller.",
      walk: [{ say: "$4 \\div 1.6 = 2.5$. So the density is $2.5$ times as big." }, { say: "So the bar is $2.5$ times as tall. Work out $2.5 \\times 4$ cm." }], then: S => { drawn({ w2: "1\\text{ cm}", h2: "10\\text{ cm}", dens: true })(S); speak(S, "The heights go up with the densities. The frequencies on their own don't tell us the height.") }, wait: 6200,
    }),
  ], {
    short: "(i) Calculate the frequency density of the interval $90 < m \\leqslant 95$.",
    shorts: Object.fromEntries(["x7-w", "x7-16", "x7-h"].map(k => [k, "(ii) The rectangle for $80 < m \\leqslant 90$ has width $2$ cm and height $4$ cm.\nFind the width and height of the rectangle for $90 < m \\leqslant 95$."])),
  }),
  // s24_21 Q2(b)(ii)
  ...inQuestion("2 (b) The table summarises the times taken by $80$ adults to climb the mountain.\n(ii) A histogram is drawn to show this information.\nThe height of the bar representing $5.5 < h \\leqslant 6.5$ is $8$ mm.\nCalculate the height of the bar representing $8 < h \\leqslant 8.5$.", [
    qIntro("x8-intro", S => { pic(S); ftable({ ...CLIMB, across: false })(S) }, { say: "Last one. Do this one on your own.", after: 7 }),
    ...tracked("the height of a bar on paper", [ask("x8-46", "How tall is the bar for $8 < h \\leqslant 8.5$?", table(CLIMB, 3), {
      answer: 46, dec: true, calc: true, form: eqBox("height", "mm"), slips: [{ v: "23", say: "That is the frequency. This group is only $0.5$ hours wide." }, { v: "11.5", say: "That is $23 \\times 0.5$. Divide by the width." }], other: "Find the frequency density of both groups first. Then compare them.",
      walk: [{ say: "The first group is $1$ hour wide. Its density is $8 \\div 1 = 8$, and it is $8$ mm tall." }, { say: "So a density of $1$ is $1$ mm tall." }, { say: "The other group is $0.5$ hours wide. Work out $23 \\div 0.5$." }],
    })]),
  ], { short: "(ii) The height of the bar representing $5.5 < h \\leqslant 6.5$ is $8$ mm.\nCalculate the height of the bar representing $8 < h \\leqslant 8.5$." }),
]

// ── the check ────────────────────────────────────────────────────────────

const small = (id: string, ends: [number, number][], fs: number[], v: string, letter: string, who: string): FT => groupedTable({ id, v, f: "Frequency", letter, ends, fs, what: "numbers", who, one: who })
const AGES = small("c1", [[10, 20], [20, 35], [35, 40]], [9, 12, 7], "Age\n($a$ years)", "a", "people"), PAGES = small("c1l", [[20, 40], [40, 60], [60, 70]], [8, 14, 9], "Length\n($l$ cm)", "l", "fish")
const PLANT: Hist = { T: small("c2", [[0, 10], [10, 15], [15, 30]], [8, 10, 12], "Height\n($h$ cm)", "h", "plants"), x: [0, 30], y: [0, 3], xs: 5, ys: 1, xm: 1, ym: 0.2, step: [1, 0.1], xName: "Height (cm)", unit: cms }
const CALLS: Hist = { T: small("c2l", [[0, 20], [20, 30], [30, 35]], [10, 18, 4], "Time\n($t$ minutes)", "t", "calls"), x: [0, 40], y: [0, 3], xs: 5, ys: 1, xm: 1, ym: 0.2, step: [1, 0.1], xName: "Time (minutes)", unit: mins }
const BAGS: Hist = { T: small("c3", [[0, 4], [4, 6], [6, 11]], [6, 9, 12], "Mass\n($m$ kg)", "m", "bags"), x: [0, 12], y: [0, 5], xs: 2, ys: 1, xm: 1, ym: 0.5, step: [0.5, 0.1], xName: "Mass (kg)", unit: t => `${t} kg` }
const TRIPS: Hist = { T: small("c3l", [[0, 10], [10, 25], [25, 30]], [8, 18, 9], "Distance\n($d$ km)", "d", "trips"), x: [0, 30], y: [0, 2], xs: 5, ys: 1, xm: 1, ym: 0.2, step: [1, 0.1], xName: "Distance (km)", unit: t => `${t} km` }
const pair = (H: Hist, T: FT) => ({ before: (S: Scene) => { pic(S); ftable({ ...T, across: false })(S) }, after: (S: Scene) => { S.beside = 0.4; besideTable(T, { f: true })(S); histo(H, { still: true })(S) } })
const T5 = small("c5", [[0, 5], [5, 15]], [10, 10], "Time\n($t$ minutes)", "t", "people"), T5L = small("c5l", [[0, 10], [10, 30]], [6, 12], "Time\n($t$ minutes)", "t", "people")
const P5 = pair({ T: T5, x: [0, 15], y: [0, 3], xs: 5, ys: 1, xm: 1, ym: 0.2, step: [1, 0.1], xName: "Time (minutes)", unit: mins }, T5), P5L = pair({ T: T5L, x: [0, 30], y: [0, 1], xs: 10, ys: 0.2, xm: 2, ym: 0.1, step: [1, 0.1], xName: "Time (minutes)", unit: mins }, T5L)
const densAsk = (id: string, text: string, T: FT, i: number): Beat => {
  const [a, b] = T.ends![i], w = b - a, f = Number(T.fs[i])
  return ask(id, text, table(T, i), { answer: dens(T, i), dec: true, calc: true, form: eqBox("frequency density"), slips: [{ v: String(f), say: `That is the frequency. Divide it by the width of the group, $${w}$.` }, { v: String(f * w), say: `That is $${f} \\times ${w}$. Divide this time.` }, { v: String(w / f), say: "That is the wrong way round. Divide the frequency by the width." }], other: `This group is $${w}$ wide. Work out $${f} \\div ${w}$.`, walk: [{ say: `The group is $${b} - ${a} = ${w}$ wide.` }, { say: "Divide the frequency by the width." }] })
}

const CHECK = checkUp("c", [
  pictured("a frequency density", ["The table shows the ages of some people.", densAsk("c1", "Find the frequency density of the yellow group.", AGES, 1)], ["The table shows the lengths of some fish.", densAsk("c1-like", "One more. Find the frequency density of the yellow group.", PAGES, 1)]),
  pictured("drawing a bar", ["The table shows the heights of $30$ plants.\nOne bar is missing from the histogram.", drawBars("c2", "Draw the missing bar.", PLANT, { on: [0, 1] })], ["The table shows the lengths of $32$ phone calls.\nOne bar is missing from the histogram.", drawBars("c2-like", "One more. Draw the missing bar.", CALLS, { on: [0, 1] })]),
  pictured("a frequency from a bar", ["The histogram shows the masses of some bags.", askArea("c3", "How many bags are from $4$ to $6$ kg?", BAGS, 1)], ["The histogram shows the distances of some trips.", askArea("c3-like", "One more. How many trips are from $10$ to $25$ km?", TRIPS, 1)]),
  pictured("a part of a bar", ["The histogram shows the distances of some trips.", askArea("c4", "Estimate how many trips are from $15$ to $25$ km.", TRIPS, 1, { a: 15 })], ["The histogram shows the masses of some bags.", askArea("c4-like", "One more. Estimate how many bags are from $6$ to $7$ kg.", BAGS, 2, { b: 7 })]),
  pictured("how tall a bar is", ["Two groups have $10$ people each.", pickBeat("c5", "Which bar of the histogram is taller?", P5.before, { options: ["$0$ to $5$", "$5$ to $15$", "They are the same height"], answer: 0, notes: { 1: "It is twice as wide. So are its people closer together, or more spread out?", 2: "They have the same number of people. But is each group as wide as the other?" }, then: P5.after, rightNote: "The people are closer together there, so the bar is taller.", after: 5000 })], ["One group has $6$ people and the other one has $12$.", pickBeat("c5-like", "One more. Which bar of the histogram is taller?", P5L.before, { options: ["$0$ to $10$", "$10$ to $30$", "They are the same height"], answer: 2, notes: { 0: "Find the frequency density of each group.", 1: "It has twice as many people. But it is twice as wide too." }, then: P5L.after, rightNote: "Twice as many people in twice the width. So the density is the same.", after: 5000 })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the height of a bar is the frequency density.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Frequency density is the frequency divided by the width of the group.",
          "Each bar goes from the start of its group to the end, and the bars touch.",
          "To find a frequency from a bar, multiply its height by its width.",
          "For part of a bar, use only the width of that part. This gives an estimate.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SAME, ...DENS, ...BACK, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["s-eight", "Wider groups"],
  ["d-each", "Frequency density"],
  ["b-clinic", "Reading a histogram"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
