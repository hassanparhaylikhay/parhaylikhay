/**
 * Bar charts and pictograms (9.4, the second lesson of Unit 9), on the number
 * board with the people, the graph paper and the table.
 *
 * The same class as in Sorting data: each group's dots go one on top of the
 * other, and the student pulls a bar up round each stack, so the height of a
 * bar is seen to be the frequency before it is named. Then the scale: what
 * one small step is worth, and reading a bar between the numbers. The student
 * draws a chart, finds what is wrong with two others, compares boys and girls
 * side by side and then stacked, and last lets one circle stand for four
 * people: a pictogram, with half and quarter circles.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s22_12 Q2(a) the table and the pictogram → 12 and 7, 2 and 1¼
 * circles [3]; s19_11 Q9(a)(ii) bars 10, 8, 12 [2]; s20_22 Q6(b)(i) → 35, 22,
 * 38 [1]; w23_11 Q5(b) → 5/20 [1]; s11_11 Q13(a) → 31 [1]; s16_22 Q3(d) bars
 * 7, 5, 6, 4, 3 [2].
 *
 * Colours: people and boys blue, girls pink, what to touch and what is looked
 * at yellow, right answers green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK, QUIET, YELLOW, isCompact, resetBeat } from "./scene"
import { type Beat, type Walk, ask, askFrac, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { type GArea, type GLine, graph } from "./graph"
import { type PBox, type PDot, type PLab, type PLine, people } from "./people"
import { type DCell, dtable } from "./dtable"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { fillTable, inTable, keys, pic, pullBars, slipper, speak, still, tapOn } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
/** "how many = [box]" */
const eqBox = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box])

// ── a bar chart on graph paper ───────────────────────────────────────────

interface Chart { names: string[]; top: number; ys: number; ym?: number; x: string; y?: string; /** how wide each bar and each gap is */ bar?: number | number[]; gap?: number; /** numbers written up the side in place of the scale's own */ ticks?: [number, string][] }
interface ChartO { lit?: number[]; /** the bars with their heights written over them */ tex?: number[]; ok?: number[]; tap?: boolean; want?: string[]; /** the bar being pulled up */ pull?: number | null; /** a dashed line from the top of this bar across to the scale */ across?: number; /** a part of the scale that is lit */ strip?: [number, number]; col?: string }
const tick = (t: string, v: number) => (/^\d+$/.test(t) ? { v, tex: t } : { v, tex: t, phrase: true })
/** Bar i's left and right edges. */
const edges = (C: Chart, i: number): Vec => { const w = (k: number) => (Array.isArray(C.bar) ? C.bar[k] : C.bar ?? 1), g = C.gap ?? 0.6; let x = g; for (let k = 0; k < i; k++) x += w(k) + g; return [x, x + w(i)] }
const box4 = (x0: number, x1: number, y0: number, y1: number): Vec[] => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]
function bars(C: Chart, hs: (number | null)[], o: ChartO = {}) {
  return (S: Scene) => {
    const n = C.names.length, W = edges(C, n - 1)[1] + (C.gap ?? 0.6), mid = (i: number) => sum(edges(C, i)) / 2
    const areas: (Omit<GArea, "t0"> & { at?: number })[] = hs.flatMap((h, i) => {
      if (h === null) return []
      const [x0, x1] = edges(C, i), lit = o.lit?.includes(i)
      return [{ id: `b${i}`, pts: box4(x0, x1, 0, h), col: lit ? YELLOW : o.col ?? BLUE, op: lit ? 0.42 : 0.32, rise: true, glide: true, at: 0.3 + i * 0.12, ...(o.tex?.includes(i) ? { tex: String(h), labAt: [mid(i), h + C.top * 0.045] as Vec } : {}) }]
    })
    if (o.strip) areas.unshift({ id: "strip", pts: box4(0, W, o.strip[0], o.strip[1]), col: YELLOW, op: 0.14, edge: false })
    const lines: (Omit<GLine, "t0" | "dur"> & { dur?: number })[] = o.across === undefined ? [] : [{ id: `ac${o.across}`, pts: [[edges(C, o.across)[0], hs[o.across]!], [0, hs[o.across]!]], col: YELLOW, dash: true, dur: 0.9 }]
    graph(S, {
      x0: 0, x1: W, y0: 0, y1: C.top, xs: W, ys: C.ys, ym: C.ym, xName: C.x, yName: C.y ?? "Frequency", big: true,
      xTicks: C.names.map((t, i) => tick(t, mid(i))), ...(C.ticks ? { yTicks: C.ticks.map(([v, tex]) => ({ v, tex })) } : {}),
      areas, lines, ...(o.tap ? { tap: "area" as const, want: o.want } : {}),
      ...(o.pull != null ? { handle: { x: mid(o.pull), y: hs[o.pull] ?? 0, lo: 0, hi: C.top, snap: 1, glide: true } } : {}),
    })
  }
}
/** The table of a chart: a name over each number, or beside it when the table stands by the chart. */
const table2 = (head: string, names: string[], f: (i: number) => DCell | number | null, y = "Frequency") => (S: Scene) =>
  dtable(S, { across: !S.beside || isCompact(S), heads: [{ id: "k", head }, { id: "f", head: y }], rows: names.map((t, i) => ({ id: `r${i}`, cells: [/^\d+$/.test(t) ? { tex: t } : { tex: t, phrase: true }, f(i)] })) })

/** The table stands by the chart (over it on a phone). */
const byIt = (S: Scene) => { pic(S); S.beside = 0.32 }
/** Pull every bar to the number the table gives. */
const drawIt = (id: string, say: string, C: Chart, want: number[], from: (number | null)[] = [], then?: (S: Scene) => void) =>
  pullBars(id, say, S => { byIt(S); table2(C.x, C.names, i => want[i], C.y)(S) }, {
    want, from,
    draw: (S, hs, k) => { table2(C.x, C.names, i => (k === i ? { tex: String(want[i]), state: "lit" } : want[i]), C.y)(S); bars(C, hs, { pull: k })(S) },
    why: (v, k) => `Your bar stops at $${v}$. The table says $${want[k]}$ for ${/^\d+$/.test(C.names[k]) ? `$${C.names[k]}$` : C.names[k]}.`,
    walk: [{ say: C.ym && C.ym > 1 ? `Each small step up is $${C.ym}$.` : "Find the number in the table, then find it on the scale." }, { say: "Pull the yellow point until the top of the bar is level with that number." }],
    then, wait: then ? 3800 : 2600,
  })

// ── 1. From people to bars ───────────────────────────────────────────────

const WAY = ["bus", "walk", "car", "bus", "walk", "walk", "bus", "car", "bus", "walk", "bus", "bus", "car", "walk", "bus", "walk", "car", "bus", "walk", "bus"]
const WAYS = ["bus", "car", "walk"], WNAMES = ["Bus", "Car", "Walk"], WN = [9, 4, 7], XB = [2.4, 6.3, 10.2]
const nth = (k: number) => WAY.slice(0, k).filter(w => w === WAY[k]).length
const inGroups = (S: Scene) => people(S, {
  view: [-0.2, 12.8, -0.4, 5.4], r: 0.46,
  dots: WAY.map((w, k): PDot & { wait: number } => ({ id: `p${k}`, at: [XB[WAYS.indexOf(w)] - 1.15 + (nth(k) % 3) * 1.15, 0.85 + Math.floor(nth(k) / 3) * 1.15], col: BLUE, wait: 0.3 + k * 0.04 })),
  boxes: WAYS.map((id, i) => ({ id, x0: XB[i] - 1.8, x1: XB[i] + 1.8, y0: 0, y1: 4, col: CHALK, fill: 0.05, name: WNAMES[i] })),
})
/** The dots one on top of the other, with bars round them, and (`scale`) the numbers up the side. */
const stacks = (hs: number[], o: { k?: number | null; dots?: number; scale?: boolean; lit?: number; across?: number; tap?: boolean; slow?: boolean } = {}) => (S: Scene) => {
  const lines: PLine[] = [{ id: "base", a: [0.3, 0], b: [12.3, 0] }], labs: PLab[] = []
  if (o.scale) {
    lines.push({ id: "up", a: [0.3, 0], b: [0.3, 10.7], heads: "end" })
    for (let v = 0; v <= 10; v += 2) { labs.push({ id: `n${v}`, at: [-0.4, v], tex: String(v), col: QUIET }); if (v) lines.unshift({ id: `g${v}`, a: [0.3, v], b: [12.3, v], col: "#2a2e31", w: 1.2 }) }
    labs.push({ id: "fq", at: [0.5, 11.25], tex: "Frequency", phrase: true, size: 0.86 })
  }
  if (o.across !== undefined) lines.push({ id: `ac${o.across}`, a: [XB[o.across] - 0.78, hs[o.across]], b: [0.3, hs[o.across]], col: YELLOW, dash: true, w: 2.4 })
  people(S, {
    view: [-1.9, 12.4, 0, 11.4], r: 0.46, lines, labs,
    dots: WAY.map((w, k) => ({ id: `p${k}`, at: [XB[WAYS.indexOf(w)], nth(k) + 0.5] as Vec, col: BLUE, op: o.dots ?? 1, wait: o.slow ? 0.2 + nth(k) * 0.16 : 0 })),
    boxes: WAYS.map((id, i): PBox & { dur: number } => ({ id, x0: XB[i] - 0.78, x1: XB[i] + 0.78, y0: 0, y1: hs[i], col: BLUE, fill: o.lit === i ? 0.5 : 0.3, lit: o.lit === i, name: WNAMES[i], dur: o.k === i ? 0.16 : 0.9 })),
    ...(o.k != null ? { grip: { at: [XB[o.k], hs[o.k]] as Vec, axis: "y" as const, lo: 0, hi: 10, snap: 1 } } : {}),
    ...(o.tap ? { tap: "box" as const, want: "box:bus" } : {}),
  })
}
const plain = (o: Parameters<typeof stacks>[1] = {}) => stacks(WN, { dots: 0, scale: true, ...o })

const FROM: Beat[] = [
  watch("fb-class", "Here is a class of $20$ students. They come to school by bus, by car, or they walk.", S => { pic(S); inGroups(S) }, 5),
  watch("fb-stack", "Let's stack the dots in each group, one on top of the other.", S => { pic(S); stacks([0, 0, 0], { slow: true })(S) }, 5),
  pullBars("fb-pull", "Now pull a bar up around each stack, to the top of the highest dot.", pic, {
    want: WN, draw: (S, hs, k) => stacks(hs, { k })(S),
    why: (v, k) => (v < WN[k] ? "Some dots are still outside the bar. Pull it higher." : "The bar goes past the top dot. Bring it down a little."),
    walk: [{ say: "Take the yellow point and pull it up." }, { say: "Stop when the last dot is just inside the bar." }],
  }),
  watch("fb-scale", "We can write a scale up the side. Then we don't need the dots any more.", S => { pic(S); plain()(S) }, 5.4),
  watch("fb-name", "This is a *bar chart*. The height of each bar is the frequency.", S => { pic(S); plain({ lit: 1, across: 1 })(S) }, 5.2),
  ask("fb-walk", "How many students walk to school?", S => { keys(S); plain({ lit: 2 })(S) }, {
    answer: 7, calc: true, form: eqBox("students who walk"),
    slips: [{ v: "6", say: "The bar goes higher than $6$." }, { v: "8", say: "The bar doesn't reach $8$." }, { v: "6.5", say: "The top is halfway between $6$ and $8$." }, { v: "9", say: "That is the bus. Look at the bar for Walk." }],
    other: "Go across from the top of the bar to the scale.",
    walk: [{ say: "Go across from the top of the bar to the scale.", show: plain({ lit: 2, across: 2 }) }, { say: "It is halfway between $6$ and $8$." }],
    then: S => { plain({ lit: 2, across: 2 })(S); speak(S, "The top of the bar is halfway between $6$ and $8$, so $7$ students walk.") },
    wait: 4200,
  }),
  tapOn("fb-most", "How do most of the students come to school? Tap that bar.", S => { pic(S); plain({ tap: true })(S) }, {
    check: (_S, k) => (k === "bus" ? true : `${k === "car" ? "Car" : "Walk"} is not the tallest bar.`),
    then: S => { plain({ lit: 0 })(S); speak(S, "Most of them come by bus, so that bar is the tallest.") },
    wait: 3800,
  }),
]

// ── 2. Reading the scale ─────────────────────────────────────────────────

const SHOP: Chart = { names: ["Mon", "Tue", "Wed", "Thu"], top: 50, ys: 10, ym: 2, x: "Day", y: "Books sold" }
const SOLD = [26, 34, 18, 42], DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday"]

const READ: Beat[] = [
  watch("rs-chart", "This chart shows how many books a shop sold on four days.", S => { pic(S); bars(SHOP, SOLD)(S) }, 4.8),
  ask("rs-step", "There are $5$ small steps from $0$ to $10$. How much is one small step?", S => { keys(S); bars(SHOP, SOLD, { strip: [0, 10] })(S) }, {
    answer: 2, calc: true, form: eqBox("one small step"),
    slips: [{ v: "1", say: "$5$ steps of $1$ only make $5$. They have to make $10$." }, { v: "5", say: "That is how many steps there are. How much is each one?" }, { v: "10", say: "$10$ is all $5$ steps together." }],
    walk: [{ say: "The $5$ steps share $10$ equally." }, { say: "Work out $10 \\div 5$." }],
  }),
  ask("rs-tue", "How many books did the shop sell on Tuesday?", S => { keys(S); bars(SHOP, SOLD, { lit: [1], across: 1 })(S) }, {
    answer: 34, calc: true, form: eqBox("Tuesday"),
    slips: [{ v: "32", say: "The top is $2$ small steps above $30$, and each step is $2$." }, { v: "30", say: "The bar goes past $30$. Count the small steps above it." }, { v: "36", say: "Count the small steps above $30$ again." }, { v: "35", say: "The top is on a line. Count the small steps above $30$, in twos." }],
    other: "Find the number just below the top of the bar, then count up in twos.",
    walk: [{ say: "Which number on the scale is just below the top of the bar? It is $30$." }, { say: "The top is $2$ small steps above $30$. Each step is $2$." }],
    then: S => { bars(SHOP, SOLD, { lit: [1], across: 1, tex: [1] })(S); speak(S, "It is $2$ small steps above $30$, and $30 + 4 = 34$.") },
    wait: 4400,
  }),
  fillTable("rs-rest", "Read the other three bars, and fill in the table.", S => { inTable(S); S.beside = 0.34; table2("Day", SHOP.names, i => (i === 1 ? 34 : null), "Books sold")(S); bars(SHOP, SOLD, { tex: [1] })(S) }, {
    at: ["r0:f", "r2:f", "r3:f"], want: [26, 18, 42],
    why: (_S, v, i) => { const d = [0, 2, 3][i], low = [20, 10, 40][i], n = [3, 4, 1][i]; return v[i] === low + n ? `Each small step is $2$, not $1$. Read ${DAYS[d]} again.` : `The top of the ${DAYS[d]} bar is $${n}$ small step${n > 1 ? "s" : ""} above $${low}$.` },
    walk: [{ say: "Each small step is $2$." }, { say: "The Monday bar stops $3$ small steps above $20$." }, { say: "The Thursday bar stops just $1$ small step above $40$." }],
    then: bars(SHOP, SOLD, { tex: [0, 1, 2, 3] }),
  }),
  ask("rs-more", "How many more books were sold on Thursday than on Monday?", S => { keys(S); bars(SHOP, SOLD, { tex: [0, 1, 2, 3], lit: [0, 3] })(S) }, {
    answer: 16, calc: true, form: eqBox("how many more"),
    slips: [{ v: "68", say: "That is both days together. How many more is $42$ than $26$?" }, { v: "42", say: "That is all the books on Thursday." }],
    walk: [{ say: "Thursday is $42$, and Monday is $26$." }, { say: "Take $26$ away from $42$." }],
  }),
  ask("rs-all", "How many books were sold in the four days?", S => { keys(S); bars(SHOP, SOLD, { tex: [0, 1, 2, 3] })(S) }, {
    answer: 120, calc: true, form: eqBox("all four days"),
    slips: [{ v: "42", say: "That is only Thursday. Add all four days." }, { v: "4", say: "That is how many days there are." }],
    walk: [{ say: "Add the heights of the bars." }, { say: "Work out $26 + 34 + 18 + 42$." }],
  }),
]

// ── 3. Drawing a bar chart ───────────────────────────────────────────────

const CARS: Chart = { names: ["Red", "White", "Black", "Blue"], top: 10, ys: 2, ym: 1, x: "Colour" }
const CARN = [6, 9, 4, 5]
const WIDE: Chart = { ...CARS, bar: [1, 2, 1, 0.6], gap: 0.45 }
const UNEVEN: Chart = { ...CARS, ym: 0, ticks: [[0, "0"], [2, "2"], [4, "4"], [6, "6"], [8, "9"], [10, "12"]] }
const WRONGS = ["The bars don't all have the same width", "The scale doesn't go up evenly", "One of the bars is missing"]

const DRAW: Beat[] = [
  watch("dr-table", "Now you draw one. This table shows the colours of $24$ cars.", S => { byIt(S); table2("Colour", CARS.names, i => CARN[i])(S); bars(CARS, [])(S) }, 4.6),
  drawIt("dr-pull", "Pull each bar up to its frequency.", CARS, CARN),
  watch("dr-width", "All the bars have the same width, and the gaps are the same too.", S => { pic(S); bars(CARS, CARN)(S) }, 4.8),
  pickBeat("dr-wrong1", "Here is another drawing of the same table. What is wrong with it?", S => { byIt(S); table2("Colour", CARS.names, i => CARN[i])(S); bars(WIDE, CARN)(S) }, {
    options: WRONGS, answer: 0,
    notes: { 1: "Look at the scale. It goes up in twos all the way.", 2: "All four colours have a bar." },
    rightNote: "The wide bar makes white cars look like more than they are.", after: 4600,
  }),
  pickBeat("dr-wrong2", "And what is wrong with this one?", S => { byIt(S); table2("Colour", CARS.names, i => CARN[i])(S); bars(UNEVEN, [6, 8, 4, 5])(S) }, {
    options: WRONGS, answer: 1,
    notes: { 0: "These bars are all as wide as each other. Read the numbers up the side.", 2: "All four colours have a bar. Read the numbers up the side." },
    rightNote: "It goes $0, 2, 4, 6$ and then $9, 12$. Every step has to be worth the same.", after: 5000,
  }),
]

// ── 4. Two bars for each day ─────────────────────────────────────────────

const LIB: Chart = { names: ["Mon", "Tue", "Wed", "Thu"], top: 20, ys: 5, ym: 1, x: "Day", y: "Students" }
const BOYS = [8, 5, 7, 9], GIRLS = [6, 9, 10, 4], BOYS2 = [6, 9, 5, 11], GIRLS2 = [7, 4, 9, 6]
interface Duo { C: Chart; a: number[]; b: number[]; na: string; nb: string }
const WEEK1: Duo = { C: LIB, a: BOYS, b: GIRLS, na: "Boys", nb: "Girls" }, WEEK2: Duo = { ...WEEK1, a: BOYS2, b: GIRLS2 }
/** Two bars for each name, side by side or one on top of the other; what each colour is stands at the top. */
const duo = (D: Duo, o: { stack?: boolean; lit?: string[]; tap?: boolean; want?: string[]; tag?: string } = {}) => (S: Scene) => {
  const { C } = D, w = 0.8, gap = 0.7, step = 2 * w + gap, W = C.names.length * step + gap, t = o.tag ?? ""
  const areas: (Omit<GArea, "t0"> & { at?: number })[] = C.names.flatMap((_, i) => {
    const x = gap + i * step, xs = o.stack ? x + w / 2 : x, on = (id: string) => o.lit?.includes(id), dim = o.lit?.length ? 0.16 : 0.32
    return [
      { id: `a${i}${t}`, pts: box4(xs, xs + w, 0, D.a[i]), col: BLUE, op: on(`a${i}`) ? 0.6 : dim, rise: true, glide: true, at: 0.3 + i * 0.1 },
      { id: `b${i}${t}`, pts: o.stack ? box4(xs, xs + w, D.a[i], D.a[i] + D.b[i]) : box4(x + w, x + 2 * w, 0, D.b[i]), col: PINK, op: on(`b${i}`) ? 0.6 : dim, rise: true, glide: true, at: 0.5 + i * 0.1 },
    ]
  })
  const y0 = C.top * 0.925, y1 = C.top * 0.985, at = W * 0.4, at2 = at + W * 0.27
  areas.push({ id: "ka", pts: box4(at, at + 0.35, y0, y1), col: BLUE, op: 0.6, tex: D.na, labStart: true, labAt: [at + 0.5, (y0 + y1) / 2] }, { id: "kb", pts: box4(at2, at2 + 0.35, y0, y1), col: PINK, op: 0.6, tex: D.nb, labStart: true, labAt: [at2 + 0.5, (y0 + y1) / 2] })
  graph(S, {
    x0: 0, x1: W, y0: 0, y1: C.top, xs: W, ys: C.ys, ym: C.ym, xName: C.x, yName: C.y ?? "Frequency", big: true,
    xTicks: C.names.map((n, i) => tick(n, gap + i * step + w)), areas, ...(o.tap ? { tap: "area" as const, want: o.want } : {}),
  })
}
const blue = (t: string) => `*b:${t}*`, pink = (t: string) => `*p:${t}*`

const TWO: Beat[] = [
  watch("tb-chart", `This chart shows who came to the library. Blue is ${blue("boys")}, and pink is ${pink("girls")}.`, S => { pic(S); duo(WEEK1)(S) }, 5.4),
  watch("tb-name", "Each day has two bars, side by side. This is called a *dual bar chart*.", S => { pic(S); duo(WEEK1, { lit: ["a0", "b0"] })(S) }, 5.2),
  ask("tb-tue", `How many more ${pink("girls")} than ${blue("boys")} came on Tuesday?`, S => { keys(S); duo(WEEK1, { lit: ["a1", "b1"] })(S) }, {
    answer: 4, calc: true, form: eqBox("how many more"),
    slips: [{ v: "14", say: "That is the girls and the boys together. How many more girls than boys?" }, { v: "9", say: "That is all the girls. $5$ boys came too." }, { v: "5", say: "That is the boys." }],
    other: "Read both Tuesday bars. Each small step is $1$.",
    walk: [{ say: "Read the two bars for Tuesday. Each small step is $1$." }, { say: "$9$ girls came, and $5$ boys." }],
  }),
  tapOn("tb-more", `On which two days did more ${blue("boys")} come than ${pink("girls")}? Tap the bars.`, S => { pic(S); duo(WEEK1, { tap: true, want: ["a0", "a3"] })(S) }, {
    need: 2, as: k => (/^[ab]\d/.test(k) ? `a${k[1]}` : k),
    check: (_S, k) => (k === "a0" || k === "a3" ? true : /^a\d/.test(k) ? `On ${DAYS[Number(k[1])]} the pink bar is taller, so more girls came.` : "Tap one of the bars for a day."),
    each: (S, found) => duo(WEEK1, { tap: true, lit: found.flatMap(k => [k, `b${k[1]}`]), want: ["a0", "a3"] })(S),
    then: S => { duo(WEEK1, { lit: ["a0", "b0", "a3", "b3"] })(S); speak(S, "On Monday and Thursday the blue bar is taller.") },
    wait: 3800,
  }),
  watch("tb-stack", "Now put the girls' bar on top of the boys' bar for each day.", S => { pic(S); duo(WEEK1, { stack: true })(S) }, 5),
  watch("tb-name2", "This is a *stacked bar chart*. It is also called a *composite bar chart*.", S => { pic(S); duo(WEEK1, { stack: true })(S) }, 5.4),
  ask("tb-wed", "How many students came on Wednesday altogether?", S => { keys(S); duo(WEEK1, { stack: true, lit: ["a2", "b2"] })(S) }, {
    answer: 17, calc: true, form: eqBox("Wednesday"),
    slips: [{ v: "7", say: "That is only the boys. Go up to the top of the pink part." }, { v: "10", say: "That is only the girls. Read the top of the whole bar." }, { v: "24", say: "The pink part starts where the blue part stops. Just read the top." }],
    other: "Read the top of the whole Wednesday bar. Each small step is $1$.",
    walk: [{ say: "The whole bar is the boys and the girls together." }, { say: "Read the top of the pink part." }],
  }),
  ask("tb-thu", `This is the next week. How many ${pink("girls")} came on Thursday?`, S => { keys(S); duo(WEEK2, { stack: true, lit: ["b3"], tag: "n" })(S) }, {
    answer: 6, calc: true, form: eqBox("girls on Thursday"),
    slips: [{ v: "17", say: "$17$ is the boys and the girls together. The pink part doesn't start at $0$." }, { v: "11", say: "That is the boys. The pink part starts there." }, { v: "7", say: "Read the top and the bottom of the pink part again." }],
    other: "Where does the pink part start, and where does it stop?",
    walk: [{ say: "The pink part starts at $11$, on top of the boys." }, { say: "It stops at $17$. How far is it from $11$ to $17$?" }],
    then: S => speak(S, "The pink part goes from $11$ to $17$, and $17 - 11 = 6$."),
    wait: 4400,
  }),
]

// ── 5. Pictograms ────────────────────────────────────────────────────────

const RH = 1.2, RW = 6.6
/** A key as the paper writes it, at this height. */
const keyLine = (y: number, per: number, who: string, lit?: boolean): { dots: PDot[]; labs: PLab[] } => ({
  dots: [{ id: "_key", at: [1.75, y], r: 0.42, empty: true, col: lit ? YELLOW : BLUE }],
  labs: [{ id: "kw", at: [1.2, y], from: "right", tex: "Key:", phrase: true, col: lit ? YELLOW : CHALK }, { id: `kt${per}`, at: [2.35, y], from: "left", tex: `represents $${per}$ ${who}`, phrase: true, col: lit ? YELLOW : CHALK }],
})
/** `n` circles in a line (whole ones first, then the part), from x. */
const circles = (id: string, n: number, y: number, x = 0.7): PDot[] => [...Array.from({ length: Math.floor(n + 1e-9) }, (_, j): PDot => ({ id: `${id}-${j}`, at: [x + j * 1.02, y], r: 0.42, empty: true, col: BLUE })), ...(n % 1 > 1e-9 ? [{ id: `${id}-p${n % 1}-${Math.floor(n)}`, at: [x + Math.floor(n) * 1.02, y] as Vec, r: 0.42, empty: true, col: BLUE, part: n % 1 }] : [])]
interface Picto { names: string[]; per: number; who: string }
const PIECES = [1, 0.75, 0.5, 0.25]
/** A pictogram: how many circles each row has (null: still empty). `made`: the row being drawn, with the pieces to tap under the key. */
const picto = (P: Picto, ns: (number | null)[], o: { lit?: number; made?: number; count?: number; keyLit?: boolean } = {}) => (S: Scene) => {
  const n = P.names.length, y = (i: number) => (n - 1 - i) * RH, key = keyLine(-0.8, P.per, P.who, o.keyLit), drawing = o.made !== undefined
  people(S, {
    view: [0, RW, drawing ? -2.75 : -1.35, n * RH], r: 0.42,
    boxes: P.names.map((name, i) => ({ id: `_r${i}`, x0: 0, x1: RW, y0: y(i), y1: y(i) + RH, name, nameAt: "left" as const, fill: o.lit === i || o.made === i ? 0.12 : 0, lit: o.lit === i || o.made === i, col: CHALK })),
    dots: [...ns.flatMap((k, i) => (k ? circles(`_c${i}`, k, y(i) + RH / 2) : [])), ...key.dots, ...(drawing ? PIECES.map((p, j) => ({ id: `add${p}`, at: [1 + j * 1.5, -2.1] as Vec, r: 0.5, col: YELLOW, empty: true, part: p })) : [])],
    labs: [...key.labs, ...(o.count !== undefined && drawing ? [{ id: "cnt", at: [RW - 0.55, y(o.made!) + RH / 2] as Vec, tex: String(o.count), col: YELLOW }] : [])],
    ...(drawing ? { tap: "dot" as const } : {}),
  })
}
/** The student draws a row of a pictogram, a piece at a time; a piece that would make too many is not put down. */
function drawRow(id: string, text: string, board0: (S: Scene) => void, o: { P: Picto; ns: (number | null)[]; row: number; people: number; who: string; also?: (S: Scene) => void; walk: Walk; then?: (S: Scene) => void; wait?: number }): Beat {
  const want = o.people / o.P.per
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const slip = slipper(o.walk)
      let made = 0
      const up = (S2: Scene, open: boolean) => {
        o.also?.(S2)
        picto(o.P, o.ns.map((n, i) => (i === o.row ? made : n)), open ? { made: o.row, count: made ? made * o.P.per : undefined } : { lit: o.row })(S2)
        if (open && S2.people) { S2.people.onTap = on; S2.people.want = `dot:add${PIECES.find(p => made + p <= want + 1e-9)}` }
      }
      const on = (S2: Scene, k: string) => {
        if (S2.got.has("tapped") || !k.startsWith("add")) return
        const p = Number(k.slice(3))
        if (made + p > want + 1e-9) { slip(S2, `That would make $${(made + p) * o.P.per}$. ${o.who}`); return }
        made += p
        S2.note = null
        S2.touched = "graph"
        if (made < want - 1e-9) { up(S2, true); return }
        S2.flashGood = 1
        S2.got.add("tapped")
        up(S2, false)
        still(S2)
        o.then?.(S2)
      }
      up(S, true)
      look(S)
    },
    done: S => S.got.has("tapped"),
    advanceAfter: o.wait ?? 2800,
  }
}
/** A few circles by themselves, over the key. */
const some = (n: number, per = 4, who = "students") => (S: Scene) => {
  const key = keyLine(0, per, who), k = Math.ceil(n)
  people(S, { view: [0, RW, -0.6, 2.6], r: 0.42, dots: [...(n < 1 ? [{ id: "_whole", at: [RW / 2, 1.75] as Vec, r: 0.42, empty: true, col: BLUE, op: 0.28 }] : []), ...circles(`s${n}`, n, 1.75, RW / 2 - ((k - 1) * 1.02) / 2), ...key.dots], labs: key.labs })
}
const TWELVE = Array.from({ length: 12 }, (_, k) => k), CX = [1.3, 3.5, 5.7]
const FRUITS: Picto = { names: ["Apple", "Banana", "Orange", "Mango"], per: 4, who: "students" }

const PICTO: Beat[] = [
  watch("pg-many", "$12$ students like apples best. Here is one dot for each of them.", S => {
    pic(S)
    people(S, { view: [0, 7, 0, 3.4], r: 0.3, dots: TWELVE.map(k => ({ id: `d${k}`, at: [1 + (k % 6), 2.2 - Math.floor(k / 6)] as Vec, col: BLUE, wait: 0.3 + k * 0.06 })) })
  }, 4.4),
  watch("pg-four", "That is a lot of dots to draw. So let one circle stand for $4$ students.", S => {
    pic(S)
    people(S, { view: [0, 7, 0, 3.4], r: 0.3, dots: [...CX.map((x, i) => ({ id: `o${i}`, at: [x, 1.7] as Vec, r: 0.98, empty: true, col: BLUE, wait: 1.5 + i * 0.4 })), ...TWELVE.map(k => ({ id: `d${k}`, at: [CX[Math.floor(k / 4)] + (k % 2 ? 0.36 : -0.36), 1.7 + (k % 4 < 2 ? 0.36 : -0.36)] as Vec, col: BLUE, wait: 0.3 + Math.floor(k / 4) * 0.4, dur: 1.2 }))] })
  }, 6),
  watch("pg-key", "This is called the *key*. It tells you what one circle stands for.", S => { pic(S); const key = keyLine(0, 4, "students", true); people(S, { view: [0, RW, -0.6, 2.6], r: 0.42, dots: [...circles("s3", 3, 1.75, 2.28), ...key.dots], labs: key.labs }) }, 5.2),
  ask("pg-five", "How many students are these $5$ circles?", S => { keys(S); some(5)(S) }, {
    answer: 20, calc: true, form: eqBox("students"),
    slips: [{ v: "5", say: "That is how many circles there are. Each one stands for $4$ students." }, { v: "9", say: "Each circle is $4$ students, so there are $5$ lots of $4$." }],
    walk: [{ say: "Each circle is $4$ students." }, { say: "Work out $5 \\times 4$." }],
  }),
  ask("pg-half", "This is half a circle. How many students is that?", S => { keys(S); some(0.5)(S) }, {
    answer: 2, calc: true, form: eqBox("students"),
    slips: [{ v: "0.5", say: "A whole circle is $4$ students. What is half of $4$?" }, { v: "4", say: "$4$ students would be the whole circle." }],
    walk: [{ say: "The whole circle is $4$ students. This is half of it." }],
  }),
  ask("pg-quarter", "And how many students is a quarter of a circle?", S => { keys(S); some(0.25)(S) }, {
    answer: 1, calc: true, form: eqBox("students"),
    slips: [{ v: "0.25", say: "A whole circle is $4$ students. What is a quarter of $4$?" }, { v: "4", say: "$4$ students would be the whole circle." }, { v: "2", say: "$2$ students would be half a circle." }],
    walk: [{ say: "Share the $4$ students between the $4$ quarters of the circle." }],
  }),
  watch("pg-name", "A chart drawn with pictures like this is called a *pictogram*.", S => { pic(S); picto(FRUITS, [3, 4.5, 2.75, null])(S) }, 5),
  ask("pg-orange", "How many students like oranges best?", S => { keys(S); picto(FRUITS, [3, 4.5, 2.75, null], { lit: 2 })(S) }, {
    answer: 11, calc: true, form: eqBox("orange"),
    slips: [{ v: "12", say: "The last circle is not whole. A quarter of it is missing." }, { v: "2.75", say: "That is how many circles there are. Each whole one is $4$ students." }, { v: "3", say: "Those are circles. Each whole one is $4$ students." }, { v: "10", say: "The last part is more than half a circle. Count its quarters." }, { v: "9", say: "The last part is three quarters of a circle, so it is $3$ students." }, { v: "8", say: "That is the two whole circles. Now add the part." }],
    walk: [{ say: "The $2$ whole circles are $8$ students." }, { say: "The last part is three quarters of a circle. Each quarter is $1$ student." }],
    then: S => speak(S, "$2$ whole circles are $8$, and three quarters of a circle is $3$ more."),
    wait: 4400,
  }),
  drawRow("pg-mango", "$14$ students like mangoes best. Tap the pieces to draw their row.", pic, {
    P: FRUITS, ns: [3, 4.5, 2.75, null], row: 3, people: 14, who: "Only $14$ students like mangoes.",
    walk: [{ say: "Start with whole circles. Each one is $4$ students." }, { say: "$3$ whole circles are $12$. You still need $2$ students." }],
    then: S => speak(S, "$3$ whole circles are $12$, and half a circle is $2$ more."),
    wait: 4200,
  }),
]

// ── 6. Exam questions ────────────────────────────────────────────────────

const X1 = "2 Asha asks a group of students about their favourite fruit.\nThe table and pictogram show some of the results.\n(a) Complete the table and pictogram."
const ASHA: Picto = { names: ["Apple", "Banana", "Orange", "Melon"], per: 4, who: "people" }
/** The table beside the pictogram. */
const ashaTable = (f: (i: number) => DCell | number | null) => (S: Scene) => { S.beside = 0.64; table2("Fruit", ASHA.names, f)(S) }
const X2 = "9 The students in a school each choose a piece of fruit to eat with their lunch.\nThey can choose from either an apple, a banana or an orange.\n(a) On Monday, Klaudia records the fruit chosen by $30$ of her classmates.\n(ii) On the grid below, draw a bar chart to show the data."
const LUNCH: Chart = { names: ["Apple", "Banana", "Orange"], top: 18, ys: 2, x: "Fruit", gap: 0.8 }
const X3 = "6 (b) Rowan throws a dice $200$ times.\nThe bar chart shows his results.\n(i) Use the bar chart to complete the table of results."
const DICE: Chart = { names: ["1", "2", "3", "4", "5", "6"], top: 50, ys: 10, ym: 1, x: "Number on dice" }
const THROWS = [46, 31, 28, 35, 22, 38]
const X4 = "5 Yasmin asks $20$ people how many pets they own.\nThe results are shown in the bar chart.\n(b) Find the fraction of the $20$ people who own $3$ pets."
const PETS: Chart = { names: ["0", "1", "2", "3", "4"], top: 8, ys: 1, x: "Number of pets", gap: 0.9 }
const X5 = "13 Jamil recorded the number of text messages sent by the students in his class on one day.\nThe results are shown in the bar chart.\nUse the bar chart to find\n(a) the number of students in Jamil's class."
const TEXTS: Chart = { names: ["3", "4", "5", "6", "7", "8"], top: 8, ys: 2, ym: 1, x: "Number of text messages", gap: 0.9 }
const SENT = [3, 4, 8, 7, 6, 3]
const X6 = "3 Steven asked $25$ women how many children they have.\nThe results are summarised in the table below.\n(d) Draw a bar chart to represent this data."
const KIDS: Chart = { names: ["0", "1", "2", "3", "4"], top: 10, ys: 1, x: "Number of children", gap: 0.9 }

/** The last bars of a chart read into its table alone: the wrong one is named by the numbers either side of its top. */
const readInto = (id: string, say: string, C: Chart, hs: number[], from: number, one: number) => fillTable(id, say, S => { inTable(S); S.beside = 0.36; table2(C.x, C.names, i => (i < from ? hs[i] : null), C.y)(S); bars(C, hs)(S) }, {
  at: hs.flatMap((_, i) => (i < from ? [] : [`r${i}:f`])), want: hs.slice(from),
  why: (_S, _v, i) => { const h = hs[from + i], low = Math.floor(h / C.ys) * C.ys, n = (h - low) / one; return `Look at the bar for ${/^\d+$/.test(C.names[from + i]) ? `$${C.names[from + i]}$` : C.names[from + i]} again. ${n ? `Its top is $${n}$ small step${n > 1 ? "s" : ""} above $${low}$.` : `Its top is level with $${low}$.`}` },
  walk: [{ say: `There are $${C.ys / one}$ small steps from $0$ to $${C.ys}$. How much is one of them?` }, { say: `Each small step is $${one}$. Start at the number below the top of the bar and count up.` }],
  then: bars(C, hs, { tex: hs.flatMap((_, i) => (i < from ? [] : [i])) }),
})
const partOf = (id: string, say: string, C: Chart, hs: number[], k: number, things: string) => askFrac(id, say, S => { keys(S); bars(C, hs)(S) }, {
  top: hs[k], bot: sum(hs), lead: atom("fl", words("fraction")),
  slips: [{ v: `${C.names[k]}/${sum(hs)}`, say: `$${C.names[k]}$ is the number of ${things}. How many people have that many?` }, { v: `${hs[k]}/${sum(hs) - hs[k]}`, say: `The bottom is everybody, all $${sum(hs)}$ people.` }, { v: `${sum(hs)}/${hs[k]}`, say: "That is upside down. All the people go at the bottom." }, { v: `${hs[k]}/${hs.length}`, say: `There are $${hs.length}$ bars, but there are $${sum(hs)}$ people.` }],
  walk: [{ say: `Find the bar for $${C.names[k]}$ ${things}. How high is it?`, show: bars(C, hs, { lit: [k] }) }, { say: `There are $${sum(hs)}$ people altogether. That goes at the bottom.` }],
})
const totalOf = (id: string, say: string, C: Chart, hs: number[], who: string) => ask(id, say, S => { keys(S); bars(C, hs)(S) }, {
  answer: sum(hs), calc: true, form: eqBox(who),
  slips: [{ v: String(hs.length), say: `That is how many bars there are. Each bar is a number of ${who}.` }, { v: String(Math.max(...hs)), say: "That is only the tallest bar. Add all of them." }, { v: String(sum(C.names.map(Number))), say: `Those are the numbers along the bottom. The ${who} are the heights of the bars.` }],
  other: "Read each bar again, then add the heights.",
  walk: [{ say: `The height of each bar is a number of ${who}.` }, { say: "Read all the heights, and add them.", show: bars(C, hs, { tex: hs.map((_, i) => i) }) }],
  then: bars(C, hs, { tex: hs.map((_, i) => i) }),
})

const EXAM: Beat[] = [
  // s22_12 Q2(a)
  ...inQuestion(X1, [
    qIntro("x1-intro", S => { pic(S); ashaTable(i => [8, null, 5, null][i])(S); picto(ASHA, [null, 3, null, 1.75])(S) }),
    fillTable("x1-table", "Let's do this one together. Read the pictogram to fill in the table.", S => { inTable(S); ashaTable(i => [8, null, 5, null][i])(S); picto(ASHA, [null, 3, null, 1.75])(S) }, {
      at: ["r1:f", "r3:f"], want: [12, 7],
      why: (_S, v, i) => (i === 0 ? (v[0] === 3 ? "There are $3$ circles, and each one is $4$ people." : "Banana has $3$ whole circles. Each one is $4$ people.") : v[1] === 8 ? "The second circle for melon is not whole." : "Melon has $1$ whole circle and three quarters of another."),
      walk: [{ say: "Banana has $3$ circles. Each one is $4$ people." }, { say: "Melon has $1$ whole circle, which is $4$ people, and three quarters of another." }],
    }),
    drawRow("x1-apple", "$8$ people like apples best. Tap the pieces to draw that row.", pic, {
      P: ASHA, ns: [null, 3, null, 1.75], row: 0, people: 8, who: "The table says $8$.", also: ashaTable(i => (i ? [8, 12, 5, 7][i] : { tex: "8", state: "lit" })),
      walk: [{ say: "One whole circle is $4$ people." }],
    }),
    drawRow("x1-orange", "Now draw the row for orange.", pic, {
      P: ASHA, ns: [2, 3, null, 1.75], row: 2, people: 5, who: "The table says $5$.", also: ashaTable(i => (i === 2 ? { tex: "5", state: "lit" } : [8, 12, 5, 7][i])),
      walk: [{ say: "One whole circle is $4$ people. You need $1$ more." }, { say: "$1$ person is a quarter of a circle." }],
      then: S => speak(S, "One circle is $4$ people, and a quarter of a circle is $1$ more."),
      wait: 4200,
    }),
  ]),
  // s19_11 Q9(a)(ii)
  ...inQuestion(X2, [
    qIntro("x2-intro", S => { byIt(S); table2("Fruit", LUNCH.names, i => [10, 8, 12][i])(S); bars(LUNCH, [])(S) }),
    drawIt("x2-draw", "Pull each bar up to its frequency.", LUNCH, [10, 8, 12]),
  ], { short: "(ii) On the grid below, draw a bar chart to show the data." }),
  // s20_22 Q6(b)(i)
  ...inQuestion(X3, [
    qIntro("x3-intro", S => { pic(S); bars(DICE, THROWS)(S) }, { say: "Now do these on your own. Read this one first." }),
    ...tracked("reading a scale", [readInto("x3", "Fill in the last three frequencies.", DICE, THROWS, 3, 1)]),
  ], { short: "(i) Use the bar chart to complete the table of results." }),
  ...onlyAfter(["x3"], ownQ("The bar chart shows how many visitors a museum had on five days.\nUse the bar chart to complete the table.", readInto("x3-like", "Here is one more like it.", { names: ["Mon", "Tue", "Wed", "Thu", "Fri"], top: 80, ys: 20, ym: 4, x: "Day", y: "Visitors" }, [48, 36, 52, 24, 68], 2, 4))),
  // w23_11 Q5(b)
  ...inQuestion(X4, [
    qIntro("x4-intro", S => { pic(S); bars(PETS, [3, 4, 7, 5, 1])(S) }, { say: "Here is the next one." }),
    ...tracked("a fraction from a bar chart", [partOf("x4", "What fraction of the people own $3$ pets?", PETS, [3, 4, 7, 5, 1], 3, "pets")]),
  ]),
  ...onlyAfter(["x4"], ownQ("Ali asks $24$ people how many sisters they have.\nThe results are shown in the bar chart.\nFind the fraction of the people who have $2$ sisters.", partOf("x4-like", "Here is one more like it.", { names: ["0", "1", "2", "3"], top: 10, ys: 2, ym: 1, x: "Number of sisters", gap: 0.9 }, [6, 9, 7, 2], 2, "sisters"))),
  // s11_11 Q13(a)
  ...inQuestion(X5, [
    qIntro("x5-intro", S => { pic(S); bars(TEXTS, SENT)(S) }, { say: "This one asks about the whole class." }),
    ...tracked("adding up the bars", [totalOf("x5", "How many students are in the class?", TEXTS, SENT, "students")]),
  ]),
  ...onlyAfter(["x5"], ownQ("The bar chart shows how many goals a team scored in each of its matches.\nFind the number of matches.", totalOf("x5-like", "Here is one more like it.", { names: ["0", "1", "2", "3", "4"], top: 10, ys: 2, ym: 1, x: "Number of goals", gap: 0.9 }, [4, 9, 6, 3, 1], "matches"))),
  // s16_22 Q3(d)
  ...inQuestion(X6, [
    qIntro("x6-intro", S => { byIt(S); table2("Number of children", KIDS.names, i => [7, 5, 6, 4, 3][i])(S); bars(KIDS, [])(S) }, { say: "Last one. Now you draw the chart." }),
    ...tracked("drawing a bar chart", [drawIt("x6", "Draw the bar chart.", KIDS, [7, 5, 6, 4, 3])]),
  ], { short: "(d) Draw a bar chart to represent this data." }),
]

// ── 7. The check ─────────────────────────────────────────────────────────

const readBar = (id: string, say: string, C: Chart, hs: number[], k: number, one: number, name: string) => {
  const h = hs[k], low = Math.floor(h / C.ys) * C.ys, n = (h - low) / one
  return ask(id, say, S => { keys(S); bars(C, hs)(S) }, {
    answer: h, calc: true, form: eqBox(name),
    slips: [{ v: String(low + n), say: `Each small step is $${one}$, not $1$.` }, { v: String(low), say: `The bar goes past $${low}$. Count the small steps above it.` }],
    other: `Find the number just below the top of the ${name} bar. Then count the small steps.`,
    walk: [{ say: `There are $${C.ys / one}$ small steps from $0$ to $${C.ys}$, so each one is $${one}$.` }, { say: `The top is $${n}$ small step${n > 1 ? "s" : ""} above $${low}$.`, show: bars(C, hs, { lit: [k], across: k }) }],
  })
}
const readPic = (id: string, say: string, P: Picto, ns: number[], k: number, partSay: string) => ask(id, say, S => { keys(S); picto(P, ns)(S) }, {
  answer: ns[k] * P.per, calc: true, form: eqBox(P.names[k]),
  slips: [{ v: String(ns[k]), say: `Those are circles. Look at the key.` }, { v: String(Math.ceil(ns[k]) * P.per), say: "The last circle is not whole." }, { v: String(Math.floor(ns[k]) * P.per), say: "You have the whole circles. Now add the part." }],
  other: `Look at the key. One whole circle is $${P.per}$ ${P.who}.`,
  walk: [{ say: `One whole circle is $${P.per}$ ${P.who}.`, show: picto(P, ns, { keyLit: true }) }, { say: partSay, show: picto(P, ns, { lit: k }) }],
})
const moreOf = (id: string, say: string, D: Duo, k: number) => {
  const [hi, lo] = [Math.max(D.a[k], D.b[k]), Math.min(D.a[k], D.b[k])]
  return ask(id, say, S => { keys(S); duo(D)(S) }, {
    answer: hi - lo, calc: true, form: eqBox("how many more"),
    slips: [{ v: String(hi + lo), say: "That is both of them together. How many more is one than the other?" }, { v: String(hi), say: "That is only the taller bar." }],
    other: "Read both bars again, then take one from the other.",
    walk: [{ say: "Read the two bars.", show: duo(D, { lit: [`a${k}`, `b${k}`] }) }, { say: `They are $${hi}$ and $${lo}$.` }],
  })
}
const topPart = (id: string, say: string, D: Duo, k: number, name: string) => ask(id, say, S => { keys(S); duo(D, { stack: true })(S) }, {
  answer: D.b[k], calc: true, form: eqBox(name),
  slips: [{ v: String(D.a[k] + D.b[k]), say: "That is the top of the whole bar. The pink part doesn't start at $0$." }, { v: String(D.a[k]), say: "That is the blue part." }],
  other: "Where does the pink part start, and where does it stop?",
  walk: [{ say: "The pink part starts on top of the blue part.", show: duo(D, { stack: true, lit: [`b${k}`] }) }, { say: `It goes from $${D.a[k]}$ to $${D.a[k] + D.b[k]}$.` }],
})
const MONTHS: Chart = { names: ["Jan", "Feb", "Mar", "Apr"], top: 60, ys: 20, ym: 5, x: "Month", y: "Cars sold" }
const FLOOR: Chart = { names: ["Mon", "Tue", "Wed", "Thu"], top: 150, ys: 50, ym: 10, x: "Day", y: "Visitors" }
const CAFE: Duo = { C: { names: ["Mon", "Tue", "Wed"], top: 25, ys: 5, ym: 1, x: "Day", y: "Drinks sold" }, a: [13, 9, 11], b: [8, 16, 14], na: "Tea", nb: "Juice" }
const CLUB: Duo = { C: { names: ["Year 9", "Year 10", "Year 11"], top: 25, ys: 5, ym: 1, x: "Year", y: "Members" }, a: [12, 18, 9], b: [17, 11, 15], na: "Boys", nb: "Girls" }
const TRIPS: Duo = { C: { names: ["2023", "2024", "2025"], top: 25, ys: 5, ym: 1, x: "Year", y: "Trips" }, a: [8, 6, 12], b: [7, 13, 9], na: "By bus", nb: "By train" }
const HOMES: Duo = { C: { names: ["North", "South", "West"], top: 25, ys: 5, ym: 1, x: "Street", y: "Homes" }, a: [11, 7, 14], b: [6, 12, 8], na: "Flats", nb: "Houses" }
const PLAY: Chart = { names: ["Tennis", "Chess", "Art"], top: 20, ys: 4, ym: 2, x: "Club" }
const FOOD: Chart = { names: ["Rice", "Pasta", "Soup"], top: 20, ys: 4, ym: 2, x: "Meal" }

const CHECK = checkUp("c", [
  pictured("reading a scale",
    ["The bar chart shows how many cars a garage sold.", readBar("c1", "How many cars were sold in March?", MONTHS, [25, 40, 55, 30], 2, 5, "March")],
    ["The bar chart shows the visitors to a zoo.", readBar("c1-like", "One more. How many visitors came on Tuesday?", FLOOR, [90, 130, 70, 110], 1, 10, "Tuesday")]),
  pictured("reading a pictogram",
    ["The pictogram shows the sports some people play.", readPic("c2", "How many people play tennis?", { names: ["Cricket", "Tennis", "Hockey"], per: 8, who: "people" }, [4, 2.5, 3.25], 1, "Tennis has $2$ whole circles and half a circle. Half of $8$ is $4$.")],
    ["The pictogram shows the letters a post office got.", readPic("c2-like", "One more. How many letters came on Tuesday?", { names: ["Monday", "Tuesday", "Friday"], per: 20, who: "letters" }, [2, 3.25, 4.5], 1, "Tuesday has $3$ whole circles and a quarter of a circle. A quarter of $20$ is $5$.")]),
  pictured("drawing a bar chart",
    ["The table shows how many students are in each club.", drawIt("c3", "Draw the bar chart.", PLAY, [14, 9, 17])],
    ["The table shows what some people had for lunch.", drawIt("c3-like", "One more. Draw the bar chart.", FOOD, [11, 18, 7])]),
  pictured("a dual bar chart",
    ["The chart shows the drinks a café sold.", moreOf("c4", "On Tuesday, how many more juices than teas were sold?", CAFE, 1)],
    ["The chart shows the members of a school club.", moreOf("c4-like", "One more. In Year $10$, how many more boys than girls are there?", CLUB, 1)]),
  pictured("a stacked bar chart",
    ["The chart shows how some students went on trips.", topPart("c5", "How many trips were by train in $2024$?", TRIPS, 1, "by train")],
    ["The chart shows the homes on three streets.", topPart("c5-like", "One more. How many houses are on South street?", HOMES, 1, "houses")]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the height of a bar is its frequency.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Before you read a bar, work out how much one small step on the scale is.",
          "The bars have the same width, and the scale goes up in equal steps.",
          "A dual bar chart has bars side by side. A stacked one has them on top of each other.",
          "In a pictogram, the key says what one picture stands for. Half a picture is half of that.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...FROM, ...READ, ...DRAW, ...TWO, ...PICTO, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["fb-class", "From people to bars"],
  ["rs-chart", "Reading the scale"],
  ["dr-table", "Drawing a bar chart"],
  ["tb-chart", "Two bars for each day"],
  ["pg-many", "Pictograms"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
