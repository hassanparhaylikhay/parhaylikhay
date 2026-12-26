/**
 * Sorting data (9.1, the first lesson of Unit 9), on the number board with
 * the people and the table.
 *
 * One dot is one person, as in every lesson of the unit. A class is sorted by
 * how it comes to school: the student carries each dot into its box, counts
 * the boxes, and the counts are the frequencies. Then only a list is there,
 * so the student goes through it and makes the tally marks. Test marks are
 * nearly all different, so they go in groups; a mass can fall between "1 to
 * 10" and "11 to 20", so its groups are written 0 < m ≤ 10, and the student
 * decides where exactly 10 kg goes. Last, a class sorted two ways at once: a
 * two-way table, its totals, and what is missing from one.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): w17_12 Q2(a) 20 parcels → 7, 8, 5 [1]; s19_11 Q9(a)(i) 30 fruit →
 * 10, 8, 12 [1]; w20_11 Q7(a) 18 emails → 3, 8, 7 [1]; s16_22 Q3(e) the torn
 * paper → 0, 0, 1, 3, 4 [1].
 *
 * Colours: people blue (a second kind pink), what to touch yellow, what is
 * looked at lit yellow, right answers green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, PINK, QUIET, YELLOW, resetBeat } from "./scene"
import { type Beat, ask, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { type PBox, type PDot, type PLab, people } from "./people"
import { type DCell, type DRow, dtable } from "./dtable"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { fillTable, inTable, keys, list, oneByOne, pic, speak, tallied, tapOn } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
/** "how many = [box]" */
const eqBox = (lead: string, unit = "") => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box, ...(unit ? [atom("qu", words(` ${unit}`))] : [])])

// ── 1. Counting people ───────────────────────────────────────────────────

/** People to be sorted into boxes: which box each goes to, in the order they come forward. */
interface Sorter { of: string[]; boxes: PBox[]; view: [number, number, number, number]; /** what is in view once nobody is left to sort */ full: [number, number, number, number]; crowd: (k: number) => Vec; front: Vec; per: number; gap: number; word: (k: number) => string; col: (k: number) => string; tex?: (k: number) => string; labs?: PLab[] }
/** The first `n` are in their boxes; `up`: the next one stands in front, to be carried. */
function sorted(Z: Sorter, n: number, o: { up?: boolean; counts?: boolean; wait?: (k: number) => number } = {}) {
  return (S: Scene) => {
    const place = (k: number): Vec => {
      const b = Z.boxes.find(q => q.id === Z.of[k])!, j = Z.of.slice(0, k).filter(q => q === Z.of[k]).length, w = (Z.per - 1) * Z.gap
      return [(b.x0 + b.x1) / 2 - w / 2 + (j % Z.per) * Z.gap, b.y0 + 0.85 + Math.floor(j / Z.per) * Z.gap]
    }
    const dots = Z.of.map((_, k): PDot & { wait?: number } => {
      const front = !!o.up && k === n
      return { id: `p${k}`, at: k < n ? place(k) : front ? Z.front : Z.crowd(k), col: Z.col(k), tex: Z.tex?.(k), word: front ? Z.word(k) : undefined, r: front ? 0.62 : undefined, op: k < n || front || !o.up ? 1 : 0.55, wait: o.wait?.(k) }
    })
    people(S, {
      dots, view: n < Z.of.length || o.wait ? Z.view : Z.full, r: 0.46, labs: Z.labs,
      boxes: Z.boxes.map(b => ({ ...b, tex: o.counts ? String(Z.of.filter(q => q === b.id).length) : undefined })),
      ...(o.up && n < Z.of.length ? { tap: "box" as const, drag: [`p${n}`] } : {}),
    })
  }
}

const WAY = ["bus", "walk", "car", "bus", "walk", "walk", "bus", "car", "bus", "walk", "bus", "bus", "car", "walk", "bus", "walk", "car", "bus", "walk", "bus"]
const NAMES: Record<string, string> = { bus: "Bus", car: "Car", walk: "Walk" }
const SCHOOL: Sorter = {
  of: WAY, view: [0, 21, 0, 12.2], full: [0, 21, 0, 5.1], front: [10.5, 7.9], per: 4, gap: 1.3,
  crowd: k => [1.5 + (k % 10) * 2, k < 10 ? 11.5 : 10.2],
  boxes: ["bus", "car", "walk"].map((id, i) => ({ id, x0: i * 7.3, x1: i * 7.3 + 6.4, y0: 0, y1: 5.1, name: NAMES[id] })),
  word: k => NAMES[WAY[k]], col: () => BLUE,
}
const SAYS: Record<string, string> = { bus: "This student comes by bus.", car: "This student comes by car.", walk: "This student walks." }
const wayRows = (f: (id: string) => DCell | number | null): DRow[] => ["bus", "car", "walk"].map(id => ({ id, cells: [{ tex: NAMES[id], phrase: true }, f(id)] }))
const nWay = (id: string) => WAY.filter(w => w === id).length

const PEOPLE: Beat[] = [
  watch("sc-class", "Here is a class of $20$ students. Each dot is one student.", S => {
    pic(S)
    people(S, { dots: WAY.map((_, k) => ({ id: `p${k}`, at: [1.5 + (k % 10) * 2, k < 10 ? 7 : 5.4] as Vec, col: BLUE, wait: 0.3 + k * 0.05 })), view: SCHOOL.view, r: 0.46 })
  }, 4),
  oneByOne("sc-sort", "How do they come to school? Put each student in the right box.", pic, {
    puts: WAY.slice(0, 5).map(w => ({ want: w, slip: SAYS[w] })),
    show: (S, i) => sorted(SCHOOL, i, { up: i < 5 })(S),
    restSays: "The others go in the same way.",
    rest: S => { sorted(SCHOOL, 20, { wait: k => Math.max(0, k - 5) * 0.2 })(S); return 4.2 },
  }),
  fillTable("sc-count", "Count the students in each box, and fill in the table.", S => {
    inTable(S)
    sorted(SCHOOL, 20)(S)
    dtable(S, { heads: [{ id: "k", head: "How they come" }, { id: "f", head: "Number of students" }], rows: wayRows(() => null) })
  }, {
    at: ["bus:f", "car:f", "walk:f"], want: ["bus", "car", "walk"].map(nWay),
    why: (_S, v, i) => (sum(v) !== 20 ? `Your numbers add up to $${sum(v)}$, but there are $20$ students. ` : "") + `Count the ${["Bus", "Car", "Walk"][i]} box again.`,
    walk: [{ say: "Start with the Bus box. The dots are in rows of $4$." }, { say: "Then count the Car box and the Walk box." }],
  }),
  watch("sc-freq", "$9$ students come by bus, so the *frequency* of bus is $9$.", S => {
    pic(S)
    sorted(SCHOOL, 20)(S)
    dtable(S, { heads: [{ id: "k", head: "How they come" }, { id: "f", head: "Frequency", col: YELLOW }], rows: wayRows(id => ({ tex: String(nWay(id)), state: id === "bus" ? "lit" : undefined })), lit: ["bus"] })
  }, 5),
  ask("sc-total", "What do the three frequencies add up to?", S => {
    keys(S)
    dtable(S, { heads: [{ id: "k", head: "How they come" }, { id: "f", head: "Frequency" }], rows: wayRows(nWay) })
  }, {
    answer: 20, calc: true, form: eqBox("total"),
    slips: [{ v: "3", say: "That is how many rows there are. Add the numbers in them." }],
    walk: [{ say: "Add the frequencies, $9 + 4 + 7$." }],
    then: S => speak(S, "That's the whole class, so nobody was missed."),
    wait: 4200,
  }),
]

// ── 2. Tally marks ───────────────────────────────────────────────────────

const SPORT = "Cricket Football Cricket Cricket Hockey Cricket Cricket Football Hockey Cricket Football Cricket Football Hockey Cricket Hockey Football Cricket Hockey Football".split(" ")
/** A list over its tally table: the first `n` things in it are crossed off and marked. */
interface Tally { items: (string | number)[]; row: string[]; rows: [string, DCell | string][]; head: string; /** what the paper calls the tally column */ marks?: string; per: number; words?: boolean; most: number; wide?: number }
function tally(Z: Tally, n: number, o: { up?: boolean; freq?: (id: string) => DCell | number | null; lit?: string[]; total?: boolean; list?: boolean } = {}) {
  return (S: Scene) => {
    const now = tallied(Z.row, n)
    if (o.list !== false) list(S, Z.items, Z.per, { words: Z.words, wide: Z.wide, done: n, lit: o.up ? n : undefined })
    dtable(S, {
      heads: [{ id: "k", head: Z.head }, { id: "t", head: Z.marks ?? "Tally" }, { id: "f", head: "Frequency" }],
      rows: Z.rows.map(([id, name]) => ({ id, cells: [typeof name === "string" ? { tex: name, phrase: true } : name, { tally: now[id] ?? 0, most: Z.most }, o.freq?.(id) ?? null] })),
      tap: o.up && n < Z.items.length ? "row" : undefined, lit: o.lit,
    })
  }
}
/** The rest of a list goes in by itself, a mark at a time. */
const runOn = (Z: Tally, from: number, each = 0.34) => (S: Scene) => {
  const left = Z.items.length - from
  S.acts.push({ dur: left * each, run: (S2, e) => { const k = from + Math.min(left, Math.floor(e * left + 0.001)); if (S2.vals.ran !== k) { S2.vals.ran = k; tally(Z, k)(S2) } }, end: S2 => { S2.vals.ran = undefined as unknown as number; tally(Z, Z.items.length)(S2) } })
  return left * each + 0.6
}
const SPORTS: Tally = { items: SPORT, row: SPORT, rows: ["Cricket", "Football", "Hockey"].map(s => [s, s]), head: "Sport", per: 5, words: true, most: 9 }
const fives = (n: number) => (n % 5 ? `${Math.floor(n / 5) * 5} + ${n % 5}` : `${n}`)

const TALLY: Beat[] = [
  watch("ta-list", "Now we only have a list. $20$ students wrote down their favourite sport.", S => { pic(S); list(S, SPORT, 5, { words: true }) }, 5),
  oneByOne("ta-mark", "Go through the list in order. Tap the row for each answer.", pic, {
    puts: SPORT.slice(0, 8).map((s, i) => ({ want: s, slip: `The next answer in the list is ${s}.`, says: i === 6 ? "The fifth mark goes across the other four. Now it's easy to count in fives." : undefined })),
    show: (S, i) => tally(SPORTS, i, { up: i < 8 })(S),
    restSays: "The rest of the list goes in the same way.",
    rest: runOn(SPORTS, 8),
  }),
  watch("ta-name", "These marks are called a *tally*. There is one mark for each answer.", S => { pic(S); tally(SPORTS, 20)(S) }, 4.8),
  fillTable("ta-freq", "Count the marks, and fill in the frequencies.", S => { inTable(S); tally(SPORTS, 20, { list: false })(S) }, {
    at: ["Cricket:f", "Football:f", "Hockey:f"], want: [9, 6, 5],
    why: (_S, v, i) => (v[i] === [9, 6, 5][i] - 1 ? "The mark that goes across counts too." : `Count the ${["Cricket", "Football", "Hockey"][i]} marks again, in fives.`),
    walk: [{ say: "A bundle with a line across it is $5$." }, { say: "Cricket has one bundle of $5$ and $4$ more." }],
    then: S => speak(S, "$9 + 6 + 5 = 20$, the same as the list. Nothing was missed."),
    wait: 4400,
  }),
]

// ── 3. Groups ────────────────────────────────────────────────────────────

const MARKS = [23, 8, 35, 20, 41, 17, 29, 38, 33, 12, 46, 27, 31, 24, 36, 19, 44, 30, 28, 39]
const DEC = ["1", "11", "21", "31", "41"]
const decOf = (v: number) => DEC[Math.floor((v - 1) / 10)]
const decName = (id: string) => `$${id}$ to $${Number(id) + 9}$`
const TEST: Tally = { items: MARKS, row: MARKS.map(decOf), rows: DEC.map(id => [id, { tex: decName(id), phrase: true }]), head: "Mark", per: 10, most: 6 }
const nDec = (id: string) => MARKS.filter(v => decOf(v) === id).length
const testRows = (lit: string[] = []) => (S: Scene) => dtable(S, { heads: [{ id: "k", head: "Mark" }, { id: "f", head: "Frequency" }], rows: DEC.map(id => ({ id, cells: [{ tex: decName(id), phrase: true }, nDec(id)] })), lit })

const GROUPS: Beat[] = [
  watch("gr-list", "These are the marks of $20$ students in a test out of $50$.", S => { pic(S); list(S, MARKS, 10) }, 4.4),
  watch("gr-long", "Nearly every mark is different. A row for each one would make a very long table.", S => {
    pic(S)
    list(S, MARKS, 10)
    const all = [...MARKS].sort((a, b) => a - b).slice(0, 8)
    dtable(S, { heads: [{ id: "k", head: "Mark" }, { id: "f", head: "Frequency" }], rows: [...all.map(v => ({ id: `m${v}`, cells: [v, 1] })), { id: "on", cells: [{ tex: "\\vdots" }, { tex: "\\vdots" }] }] })
  }, 5.6),
  oneByOne("gr-put", "So we put the marks in *groups*. Tap the group each mark goes in.", pic, {
    puts: MARKS.slice(0, 5).map(v => ({ want: decOf(v), slip: v === 20 ? "$20$ is the last mark in the group $11$ to $20$." : `Find the group that has $${v}$ in it.` })),
    show: (S, i) => tally(TEST, i, { up: i < 5 })(S),
    restSays: "The rest go in the same way.",
    rest: runOn(TEST, 5),
  }),
  fillTable("gr-freq", "Fill in the frequencies.", S => { inTable(S); tally(TEST, 20, { list: false })(S) }, {
    at: DEC.map(id => `${id}:f`), want: DEC.map(nDec),
    why: (_S, _v, i) => `Count the marks for $${DEC[i]}$ to $${Number(DEC[i]) + 9}$ again.`,
    walk: [{ say: "Count each row in fives." }, { say: "The third row has one bundle of $5$ and $1$ more." }],
  }),
  ask("gr-more", "How many students got more than $30$ marks?", S => { keys(S); testRows()(S) }, {
    answer: 9, calc: true, form: eqBox("more than 30"),
    slips: [{ v: "6", say: "The marks from $41$ to $50$ are more than $30$ too." }, { v: "3", say: "The marks from $31$ to $40$ are more than $30$ too." }, { v: "15", say: "The marks from $21$ to $30$ are not more than $30$." }, { v: "2", say: "That is how many groups there are. How many students are in them?" }],
    walk: [{ say: "Which groups are more than $30$? There are two of them.", show: testRows(["31", "41"]) }, { say: "Add the frequencies of those two groups." }],
    then: testRows(["31", "41"]),
  }),
  pickBeat("gr-lost", "Now we only have the table. What was the highest mark?", S => { pic(S); testRows(["41"])(S) }, {
    options: ["$50$", "$41$", "You can't tell"], answer: 2,
    notes: { 0: "It could be $50$, but it could be $44$ or $47$ too.", 1: "It could be $41$, but it could be $44$ or $47$ too." },
    rightNote: "The table only says it was from $41$ to $50$. The exact marks are gone.", after: 4800,
  }),
]

// ── 4. Groups with no gaps ───────────────────────────────────────────────

const LE = "\\leqslant"
const KG: [string, number, number][] = [["a", 0, 10], ["b", 10, 20], ["c", 20, 30]]
const kgTex = (a: number, b: number, v = "m") => `${a} < ${v} ${LE} ${b}`
/** A bag with its mass on it, over a table of groups. */
const bags = (mass: string | null, o: { old?: boolean; tap?: boolean; lit?: string[]; in?: Record<string, number> } = {}) => (S: Scene) => {
  if (mass) people(S, { boxes: [{ id: `bag${mass}`, x0: 4.2, x1: 7.8, y0: 0, y1: 1.7, col: BLUE, fill: 0.28, texCol: CHALK, tex: words(`${mass} kg`), texAt: "in" }], view: [0, 12, -0.3, 2], r: 0.8 })
  dtable(S, {
    heads: [{ id: "k", head: o.old ? "Mass (kg)" : "Mass ($m$ kg)" }, { id: "t", head: "Tally" }],
    rows: KG.map(([id, a, b]) => ({ id, cells: [o.old ? { tex: `$${a + 1}$ to $${b}$`, phrase: true } : { tex: kgTex(a, b) }, { tally: o.in?.[id] ?? 0, most: 5 }] })),
    lit: o.lit, tap: o.tap ? "row" : undefined,
  })
}
/** The group from a to b on a line from 0 to 30: an open circle at a, a filled one at b. */
const onLine = (o: { ends?: boolean } = {}) => (S: Scene) => {
  people(S, {
    view: [-1.5, 31.5, -2.4, 3], r: 0.55,
    lines: [{ id: "ax", a: [-1, 0], b: [31.4, 0], heads: "end" }, ...[0, 10, 20, 30].map(v => ({ id: `t${v}`, a: [v, -0.35] as Vec, b: [v, 0.35] as Vec })), { id: "seg", a: [10, 1.5], b: [20, 1.5], col: YELLOW, w: 5, wait: 0.9 }],
    dots: [{ id: "lo", at: [10, 1.5], col: YELLOW, empty: true, wait: 0.8, ring: o.ends ? CHALK : undefined }, { id: "hi", at: [20, 1.5], col: YELLOW, wait: 1.8, ring: o.ends ? CHALK : undefined }],
    labs: [0, 10, 20, 30].map(v => ({ id: `n${v}`, at: [v, -1.5] as Vec, tex: String(v), col: o.ends && (v === 10 || v === 20) ? YELLOW : QUIET })),
  })
}
const BAGS: [string, string, string][] = [
  ["10.4", "b", "$10.4$ is more than $10$ and less than $20$."],
  ["7", "a", "$7$ is less than $10$."],
  ["20", "b", "$20$ is still in the group $10 < m \\leqslant 20$. The next one starts just after $20$."],
  ["10", "a", "$10$ is not more than $10$, so it stays in the first group."],
  ["20.1", "c", "$20.1$ is more than $20$."],
]
const inBags = (n: number) => { const out: Record<string, number> = {}; BAGS.slice(0, n).forEach(b => { out[b[1]] = (out[b[1]] ?? 0) + 1 }); return out }

const NOGAPS: Beat[] = [
  pickBeat("ng-gap", "A bag weighs $10.4$ kg. Which of these groups can it go in?", S => { pic(S); bags("10.4", { old: true })(S) }, {
    options: ["$1$ to $10$", "$11$ to $20$", "Neither"], answer: 2,
    notes: { 0: "$10.4$ is more than $10$.", 1: "$10.4$ is less than $11$." },
    rightNote: "It falls in the gap between $10$ and $11$, so it has no group.", after: 4400,
  }),
  watch("ng-new", "So for a mass, the groups are written with no gaps. $m$ is the mass of a bag.", S => { pic(S); bags(null)(S) }, 5.2),
  watch("ng-read", "This group is every mass more than $10$ kg, up to $20$ kg.", S => { pic(S); onLine()(S); bags(null, { lit: ["b"] })(S) }, 5.4),
  watch("ng-ends", "The sign $<$ leaves $10$ out, and $\\leqslant$ keeps $20$ in.", S => { pic(S); onLine({ ends: true })(S); bags(null, { lit: ["b"] })(S) }, 5),
  oneByOne("ng-put", "Which group does each bag go in? Tap its row.", pic, {
    puts: BAGS.map(([, want, slip]) => ({ want, slip })),
    show: (S, i) => bags(BAGS[Math.min(i, 4)][0], { tap: i < 5, in: inBags(i) })(S),
    walk: [{ say: "The first sign leaves its number out. The second keeps its number in." }],
    then: S => speak(S, "Every mass has one group, and only one."),
    wait: 3600,
  }),
]

// ── 5. Sorting two ways ──────────────────────────────────────────────────

const TWO = "10c 11f 10f 11c 10c 10c 11f 10f 11f 10c 11c 10c 11f 10f 10c 11f 10c 11c 11f 10f".split(" ")
const CLASS: Sorter = {
  of: TWO, view: [-3.4, 18, 0, 15.6], full: [-3.4, 17, 0, 9.7], front: [8.6, 11.2], per: 4, gap: 1.3,
  crowd: k => [-1.6 + (k % 10) * 2.05, k < 10 ? 15 : 13.7],
  boxes: [["10c", 0, 4.4], ["10f", 8.8, 4.4], ["11c", 0, 0], ["11f", 8.8, 0]].map(([id, x, y]) => ({ id: id as string, x0: x as number, x1: (x as number) + 8.2, y0: y as number, y1: (y as number) + 3.9 })),
  labs: [
    { id: "c", at: [4.1, 9.1], tex: "Cricket", phrase: true, col: BLUE }, { id: "f", at: [12.9, 9.1], tex: "Football", phrase: true, col: PINK },
    { id: "10", at: [-1.9, 6.3], tex: "Class $10$", phrase: true }, { id: "11", at: [-1.9, 1.9], tex: "Class $11$", phrase: true },
  ],
  word: k => `Class $${TWO[k].slice(0, 2)}$, ${TWO[k][2] === "c" ? "cricket" : "football"}`, col: k => (TWO[k][2] === "c" ? BLUE : PINK), tex: k => TWO[k].slice(0, 2),
}
const nTwo = (id: string) => TWO.filter(w => w === id).length
const TW: Record<string, Record<string, number>> = {
  c10: { c: nTwo("10c"), f: nTwo("10f"), s: nTwo("10c") + nTwo("10f") },
  c11: { c: nTwo("11c"), f: nTwo("11f"), s: nTwo("11c") + nTwo("11f") },
  all: { c: nTwo("10c") + nTwo("11c"), f: nTwo("10f") + nTwo("11f"), s: 20 },
}
/** A two-way table: which of its numbers are there. */
const twoWay = (names: { cols: [string, string][]; rows: [string, string][] }, val: (r: string, c: string) => number | DCell | null, o: { totals?: boolean; tap?: boolean; want?: string; lit?: string[] } = {}) => (S: Scene) =>
  dtable(S, {
    heads: [{ id: "k", head: "" }, ...names.cols.map(([id, head]) => ({ id, head })), ...(o.totals ? [{ id: "s", head: "Total" }] : [])],
    rows: [...names.rows.map(([id, name]) => ({ id, cells: [{ tex: name, phrase: true }, ...names.cols.map(([c]) => val(id, c)), ...(o.totals ? [val(id, "s")] : [])] })), ...(o.totals ? [{ id: "all", total: true, cells: [{ tex: "Total", phrase: true }, ...names.cols.map(([c]) => val("all", c)), val("all", "s")] }] : [])],
    tap: o.tap ? "cell" : undefined, want: o.want, lit: o.lit,
  })
const CF = { cols: [["c", "Cricket"], ["f", "Football"]] as [string, string][], rows: [["c10", "Class $10$"], ["c11", "Class $11$"]] as [string, string][] }
const WB = { cols: [["w", "Walk"], ["b", "Bus"]] as [string, string][], rows: [["boys", "Boys"], ["girls", "Girls"]] as [string, string][] }
const WBV: Record<string, Record<string, number>> = { boys: { w: 8, b: 10, s: 18 }, girls: { w: 13, b: 9, s: 22 }, all: { w: 21, b: 19, s: 40 } }
const some = (V: Record<string, Record<string, number>>, hide: string[], ask0?: string) => (r: string, c: string): number | DCell | null => (ask0 === `${r}:${c}` ? { tex: "?", state: "ask" } : hide.includes(`${r}:${c}`) ? null : V[r][c])

const TWOWAY: Beat[] = [
  watch("tw-class", "Each student here is in Class $10$ or $11$, and plays cricket or football.", S => {
    pic(S)
    people(S, { dots: TWO.map((_, k) => ({ id: `p${k}`, at: [-1.6 + (k % 10) * 2.05, k < 10 ? 10.4 : 8.8] as Vec, col: CLASS.col(k), tex: CLASS.tex!(k), wait: 0.3 + k * 0.05 })), labs: [{ id: "lc", at: [3.2, 5.6], tex: "blue plays cricket", phrase: true, col: BLUE }, { id: "lf", at: [12.2, 5.6], tex: "pink plays football", phrase: true, col: PINK }], view: CLASS.view, r: 0.6 })
  }, 6),
  oneByOne("tw-sort", "Put each student in the right box.", pic, {
    puts: TWO.slice(0, 4).map((w, k) => ({ want: w, slip: `This student is in Class $${w.slice(0, 2)}$ and plays ${w[2] === "c" ? "cricket" : "football"}. ${k ? "" : "Find that row, then that column."}`.trim() })),
    show: (S, i) => sorted(CLASS, i, { up: i < 4 })(S),
    restSays: "The others go in the same way.",
    rest: S => { sorted(CLASS, 20, { wait: k => Math.max(0, k - 4) * 0.2 })(S); return 4.4 },
  }),
  fillTable("tw-count", "Count each box, and fill in the table.", S => { inTable(S); sorted(CLASS, 20)(S); twoWay(CF, () => null)(S) }, {
    at: ["c10:c", "c10:f", "c11:c", "c11:f"], want: [TW.c10.c, TW.c10.f, TW.c11.c, TW.c11.f],
    why: (_S, _v, i) => `Count the box for Class $${i < 2 ? 10 : 11}$ and ${i % 2 ? "football" : "cricket"} again.`,
    walk: [{ say: "The table has the same places as the boxes." }, { say: "Start with the top left box, Class $10$ and cricket." }],
  }),
  watch("tw-name", "This is a *two-way table*. It sorts people by two things at the same time.", S => { pic(S); twoWay(CF, (r, c) => TW[r][c])(S) }, 5.2),
  fillTable("tw-totals", "Now add along each row and down each column.", S => { inTable(S); twoWay(CF, (r, c) => (r === "all" || c === "s" ? null : TW[r][c]), { totals: true })(S) }, {
    at: ["c10:s", "c11:s", "all:c", "all:f", "all:s"], want: [TW.c10.s, TW.c11.s, TW.all.c, TW.all.f, 20],
    why: (_S, _v, i) => ["Add the two numbers in the Class $10$ row.", "Add the two numbers in the Class $11$ row.", "Add the two numbers in the Cricket column.", "Add the two numbers in the Football column.", "The last one is everybody. Add the two totals above it."][i],
    walk: [{ say: "The Class $10$ total is $7 + 4$." }, { say: "The Cricket total is $7 + 3$." }, { say: "The last number is all the students." }],
    then: S => speak(S, "Across or down, the totals add up to the same $20$ students."),
    wait: 4400,
  }),
  tapOn("tw-read", "Tap the number of Class $11$ students who play football.", S => { pic(S); twoWay(CF, (r, c) => TW[r][c], { totals: true, tap: true, want: "c11:f" })(S) }, {
    check: (_S, k) => (k === "c11:f" ? true : k === "c10:f" ? "That is Class $10$. Go down to Class $11$." : k === "c11:c" ? "Those play cricket. Go across to Football." : k === "c11:s" ? "That is all of Class $11$." : k === "all:f" ? "That is everyone who plays football." : "Find the Class $11$ row, then go across to Football."),
    then: S => { twoWay(CF, (r, c) => (r === "c11" && c === "f" ? { tex: String(TW.c11.f), state: "ok" } : TW[r][c]), { totals: true })(S); speak(S, `$${TW.c11.f}$ students are in Class $11$ and play football.`) },
    wait: 3600,
  }),
  fillTable("tw-gap", "Some numbers are missing here. How many boys come by bus?", S => { inTable(S); twoWay(WB, some(WBV, ["boys:b", "girls:w", "girls:s", "all:b"]), { totals: true, lit: ["boys"] })(S) }, {
    at: ["boys:b"], want: [10],
    why: (_S, v) => (v[0] === 26 ? "$18$ is all the boys. $8$ of them walk, so take those away." : "There are $18$ boys, and $8$ of them walk."),
    walk: [{ say: "There are $18$ boys altogether." }, { say: "$8$ of them walk. The others come by bus." }],
  }),
  fillTable("tw-rest", "Now find the other three missing numbers.", S => { inTable(S); twoWay(WB, some(WBV, ["girls:w", "girls:s", "all:b"]), { totals: true })(S) }, {
    at: ["girls:w", "girls:s", "all:b"], want: [13, 22, 19],
    why: (_S, _v, i) => ["$21$ students walk, and $8$ of them are boys.", "There are $40$ students, and $18$ of them are boys.", "Add the boys and the girls who come by bus."][i],
    walk: [{ say: "Look down the Walk column. $21$ walk, and $8$ of them are boys." }, { say: "Look down the Total column. $18$ of the $40$ are boys." }, { say: "In the Bus column, add $10$ and $9$." }],
    then: S => speak(S, "$13 + 9 = 22$, so the girls' row adds up too."),
    wait: 4200,
  }),
]

// ── 6. Exam questions ────────────────────────────────────────────────────

const PARCEL = ["4.2", "5.3", "5.1", "7.8", "8.2", "7.5", "3.2", "5.7", "4.1", "5.9", "8.4", "5.6", "8.0", "3.2", "4.8", "6.9", "6.2", "3.2", "5.4", "4.7"]
const pOf = (t: string) => (Number(t) <= 5 ? "a" : Number(t) <= 7 ? "b" : "c")
const PARCELS: Tally = { items: PARCEL, row: PARCEL.map(pOf), rows: [["a", { tex: kgTex(3, 5) }], ["b", { tex: kgTex(5, 7) }], ["c", { tex: kgTex(7, 9) }]], head: "Mass ($m$ kilograms)", marks: "Tally marks", per: 10, most: 8 }
const X1 = "2 The masses, in kilograms, of $20$ parcels sent by a dispatch centre are given in the table.\n(a) By using tally marks, or otherwise, complete the grouped frequency distribution for these masses."

const FRUIT = "Orange Apple Orange Apple Apple Orange Banana Orange Apple Banana Orange Orange Apple Banana Orange Apple Orange Banana Orange Apple Banana Apple Banana Orange Apple Orange Orange Banana Apple Banana".split(" ")
const X2 = "9 The students in a school each choose a piece of fruit to eat with their lunch.\nThey can choose from either an apple, a banana or an orange.\n(a) On Monday, Klaudia records the fruit chosen by $30$ of her classmates.\nTheir choices are given below.\n(i) Complete the frequency table for the data."
const FR = ["Apple", "Banana", "Orange"], nFr = (f: string) => FRUIT.filter(x => x === f).length
const fruitBoard = (off: Set<number>, f: (id: string) => DCell | number | null, o: { tap?: boolean } = {}) => (S: Scene) => {
  list(S, FRUIT, 6, { words: true, wide: 2.8, done: i => off.has(i) })
  if (o.tap && S.people) S.people.tap = "dot"
  dtable(S, { across: true, heads: [{ id: "k", head: "Fruit" }, { id: "f", head: "Frequency" }], rows: FR.map(id => ({ id, cells: [{ tex: id, phrase: true }, f(id)] })) })
}
/** A list whose things can be crossed off with a tap, as with a pen, while the student counts. */
function crossing(S: Scene) {
  const P = S.people
  if (!P) return
  P.tap = "dot"
  P.onTap = (S2, id) => { const d = S2.people?.dots.find(q => q.id === id); if (d) d.cross = !d.cross }
}

const EMAIL = [4, 12, 14, 6, 3, 6, 9, 7, 11, 8, 7, 11, 14, 6, 13, 5, 12, 9]
const X3 = "7 (a) The numbers of emails received by $18$ students in a class one Monday are given below.\nComplete the grouped frequency table for these emails."
/** A list of numbers over a table of groups to fill in alone. */
const grouped = (items: number[], per: number, head: string, groups: [string, number, number][]) => (S: Scene) => {
  inTable(S)
  list(S, items, per)
  crossing(S)
  dtable(S, { heads: [{ id: "k", head }, { id: "t", head: "" }, { id: "f", head: "Frequency" }], rows: groups.map(([id, a, b]) => ({ id, cells: [{ tex: `$${a}$ to $${b}$`, phrase: true }, { tally: 0, most: 5 }, null] })) })
}
const inGroup = (items: number[], [, a, b]: [string, number, number]) => items.filter(v => v >= a && v <= b)
/** Filling in a grouped table alone: a wrong number is met with the group's own ends, or with the total. */
const groupUp = (id: string, say: string, items: number[], per: number, head: string, groups: [string, number, number][], things: string) =>
  fillTable(id, say, grouped(items, per, head, groups), {
    at: groups.map(g => `${g[0]}:f`), want: groups.map(g => inGroup(items, g).length),
    why: (_S, v, i) => (sum(v) !== items.length ? `Your numbers add up to $${sum(v)}$, but there are $${items.length}$ ${things}. Count $${groups[i][1]}$ to $${groups[i][2]}$ again.` : `Count $${groups[i][1]}$ to $${groups[i][2]}$ again. Both ends are in the group.`),
    walk: [{ say: "Take the numbers in order, and cross each one off as you count it." }, { say: `The group $${groups[0][1]}$ to $${groups[0][2]}$ has $${inGroup(items, groups[0]).join(",\\ ")}$.` }, { say: `The frequencies should add up to $${items.length}$.` }],
  })
const EG: [string, number, number][] = [["a", 0, 5], ["b", 6, 10], ["c", 11, 15]]
const TEXTS = [9, 2, 13, 5, 10, 7, 15, 0, 6, 11, 8, 4, 12, 10, 3, 8]

const TORN = [[1, 4, 2, 2, 3], [0, 1, 0, 3, 2], [2, 0, 4, 1], [3, 1, 0], [0, 2, 2]]
const X4 = "3 Steven asked $25$ women how many children they have.\nThe results are summarised in the table below.\n(e) Steven shows Frank the paper on which he recorded the data from his survey.\nPart of the paper has been torn.\nWhich five numbers are missing from the paper?"
/** The torn paper beside the table it was made from. */
const torn = (paper: number[][], full: number[], head: string, o: { seen?: "blank" | number[]; tap?: boolean } = {}) => (S: Scene) => {
  S.beside = true
  const n = Math.max(...paper.map(r => r.length)), w = 1.5, h = paper.length
  // (the torn edge: a jagged line down past the end of each row)
  const edge: Vec[] = paper.flatMap((r, i) => { const x = r.length * w + 0.35, y = h - i; return [[x + 0.1, y] as Vec, [x + (i % 2 ? 0.32 : -0.05), y - 0.5] as Vec] })
  edge.push([paper[h - 1].length * w + 0.5, 0])
  const run: Vec[] = [edge[0], [0, h], [0, 0], edge[edge.length - 1]]
  people(S, {
    view: [-0.2, n * w + 0.9, -0.1, h + 0.1], r: 0.5,
    dots: paper.flatMap((r, i) => r.map((v, j) => ({ id: `t${i}${j}`, at: [0.75 + j * w, h - 0.5 - i] as Vec, bare: true, wide: w * 0.9, tex: String(v), col: CHALK }))),
    lines: [...run.slice(1).map((b, i) => ({ id: `s${i}`, a: run[i], b, w: 1.6 })), ...edge.slice(1).map((b, i) => ({ id: `e${i}`, a: edge[i], b, w: 1.6 }))],
  })
  crossing(S)
  dtable(S, {
    heads: [{ id: "k", head }, { id: "f", head: "Frequency" }, ...(o.seen ? [{ id: "p", head: "On the\npaper" }] : [])],
    rows: full.map((f, v) => ({ id: `v${v}`, cells: [v, f, ...(o.seen ? [o.seen === "blank" ? null : o.seen[v]] : [])] })),
  })
}
const FULL = [7, 5, 6, 4, 3], SEEN = [0, 1, 2, 3, 4].map(v => TORN.flat().filter(x => x === v).length)
const five = (S: Scene) => row(Array.from({ length: S.input?.boxes.length ?? 5 }, (_, i) => multiBox(S, i)), 0.35)
/** The missing numbers, in any order. */
const missing = (id: string, say: string, board0: (S: Scene) => void, full: number[], seen: number[]) => {
  const want = full.flatMap((f, v) => Array<number>(f - seen[v]).fill(v))
  return askBoxes(id, say, board0, {
    n: want.length, shape: "split", typed: want.join("\n"), answer: want[0], form: five,
    check: (_S, vals) => {
      const got = [...vals].sort((a, b) => a - b)
      if (got.join() === want.join()) return { v: "right" }
      const v = [...full.keys()].find(k => got.filter(x => x === k).length !== want.filter(x => x === k).length)
      return { v: "wrong", say: v === undefined ? "Every number on the paper is in the table's first column." : `The table has $${full[v]}$ ${v === 1 ? "ones" : `lots of $${v}$`}. How many ${v === 1 ? "ones" : "of them"} are on the paper?` }
    },
    walk: [{ say: "Take one value at a time. How many of it should there be?" }, { say: `There should be $${full[0]}$ zeros. How many zeros are on the paper?` }],
  })
}
const PAPER2 = [[2, 0, 1, 3], [1, 1, 2, 0], [0, 3, 1], [2, 1]], FULL2 = [5, 6, 4, 3], SEEN2 = [0, 1, 2, 3].map(v => PAPER2.flat().filter(x => x === v).length)

const EXAM: Beat[] = [
  // w17_12 Q2(a)
  ...inQuestion(X1, [
    qIntro("x1-intro", S => { pic(S); tally(PARCELS, 0)(S) }),
    oneByOne("x1-put", "Let's do this one together. Tap the group for each parcel.", pic, {
      puts: PARCEL.slice(0, 5).map(t => ({ want: pOf(t), slip: `$${t}$ is more than $${{ a: 3, b: 5, c: 7 }[pOf(t)]}$ and less than $${{ a: 5, b: 7, c: 9 }[pOf(t)]}$.` })),
      show: (S, i) => tally(PARCELS, i, { up: i < 5 })(S),
      restSays: "The rest go in the same way.",
      rest: runOn(PARCELS, 5),
    }),
    fillTable("x1-freq", "Now fill in the frequencies.", S => { inTable(S); tally(PARCELS, 20)(S) }, {
      at: ["a:f", "b:f", "c:f"], want: [7, 8, 5],
      why: (_S, v, i) => (sum(v) !== 20 ? `Your numbers add up to $${sum(v)}$, but there are $20$ parcels.` : `Count the marks in the ${["first", "second", "third"][i]} row again.`),
      walk: [{ say: "Count each row in fives." }, { say: "They should add up to $20$, the number of parcels." }],
      then: S => speak(S, "$7 + 8 + 5 = 20$ parcels, so none was missed."),
      wait: 4200,
    }),
  ]),
  // s19_11 Q9(a)(i)
  ...inQuestion(X2, [
    qIntro("x2-intro", S => { pic(S); fruitBoard(new Set(), () => null)(S) }),
    tapOn("x2-apple", "There is no tally column here. Tap every Apple to cross it off.", S => {
      pic(S); fruitBoard(new Set(), () => null, { tap: true })(S)
      if (S.people) S.people.want = `dot:it${FRUIT.indexOf("Apple")}`
    }, {
      need: nFr("Apple"),
      check: (_S, k) => (FRUIT[Number(k.slice(2))] === "Apple" ? true : `That one is ${FRUIT[Number(k.slice(2))]}. Find the Apples first.`),
      each: (S, found) => {
        const off = new Set(found.map(k => Number(k.slice(2)))), next = FRUIT.findIndex((f, i) => f === "Apple" && !off.has(i))
        fruitBoard(off, id => (id === "Apple" ? { tex: String(off.size), state: next < 0 ? "ok" : "lit" } : null), { tap: next >= 0 })(S)
        if (S.people && next >= 0) S.people.want = `dot:it${next}`
      },
      then: S => speak(S, "$10$ students chose an apple."),
      wait: 3200,
    }),
    fillTable("x2-rest", "Now count the bananas and the oranges.", S => {
      inTable(S); fruitBoard(new Set(FRUIT.flatMap((f, i) => (f === "Apple" ? [i] : []))), id => (id === "Apple" ? 10 : null))(S); crossing(S)
    }, {
      at: ["Banana:f", "Orange:f"], want: [8, 12],
      why: (_S, v, i) => (v[0] === 12 && v[1] === 8 ? "Those are the wrong way round. Bananas come first in the table." : 10 + sum(v) !== 30 ? `With the $10$ apples, that makes $${10 + sum(v)}$. There are $30$ students.` : `Count the ${i ? "oranges" : "bananas"} again.`),
      walk: [{ say: "Tap each Banana to cross it off as you count." }, { say: "The three frequencies should add up to $30$." }],
      then: S => speak(S, "$10 + 8 + 12 = 30$, so every student has been counted."),
      wait: 4200,
    }),
  ]),
  // w20_11 Q7(a)
  ...inQuestion(X3, [
    qIntro("x3-intro", S => { pic(S); grouped(EMAIL, 9, "Number of emails", EG)(S); room(S, false, 0); if (S.people) S.people.tap = null }, { say: "Do this one on your own. Read it first." }),
    ...tracked("counting into groups", [groupUp("x3", "Fill in the frequencies. Tap a number to cross it off as you count.", EMAIL, 9, "Number of emails", EG, "students")]),
  ]),
  ...onlyAfter(["x3"], ownQ("The numbers of texts sent by $16$ students in one day are given below.\nComplete the grouped frequency table.", groupUp("x3-like", "Here is one more like it.", TEXTS, 8, "Number of texts", EG, "students"))),
  // s16_22 Q3(e)
  ...inQuestion(X4, [
    qIntro("x4-intro", S => { pic(S); torn(TORN, FULL, "Number of\nchildren")(S) }, { say: "Here is a different kind of question." }),
    fillTable("x4-seen", "Count how many of each number you can see on the paper.", S => { inTable(S); torn(TORN, FULL, "Number of\nchildren", { seen: "blank" })(S) }, {
      at: [0, 1, 2, 3, 4].map(v => `v${v}:p`), want: SEEN,
      why: (_S, _v, i) => `Count the ${["zeros", "ones", "twos", "threes", "fours"][i]} on the paper again.`,
      walk: [{ say: "Tap each $0$ on the paper to cross it off as you count." }, { say: "There are $20$ numbers on the paper." }],
    }),
    missing("x4", "So which five numbers are missing?", S => { keys(S); torn(TORN, FULL, "Number of\nchildren", { seen: SEEN })(S) }, FULL, SEEN),
  ]),
  ...tracked("finding the missing numbers", ownQ("Sana asked $18$ students how many pets they have.\nThe table shows all the results, but the paper she wrote them on is torn.\nWhich five numbers are missing from the paper?", missing("x5", "Now one like it, on your own.", S => { keys(S); torn(PAPER2, FULL2, "Number of\npets")(S) }, FULL2, SEEN2))),
]

// ── 7. The check ─────────────────────────────────────────────────────────

const oneTally = (rows: [string, number][], head: string) => (S: Scene) => { keys(S); dtable(S, { heads: [{ id: "k", head }, { id: "t", head: "Tally" }], rows: rows.map(([n, c]) => ({ id: n, cells: [{ tex: n, phrase: true }, { tally: c, most: 14 }] })) }) }
const howMany = (id: string, say: string, rows: [string, number][], head: string, name: string) => ask(id, say, oneTally(rows, head), {
  answer: rows.find(r => r[0] === name)![1], calc: true, form: eqBox(name),
  slips: rows.filter(r => r[0] !== name).map(r => ({ v: String(r[1]), say: `That is ${r[0]}. Look at the ${name} row.` })),
  other: "Count the marks in fives. The one that goes across counts too.",
  walk: [{ say: "A bundle with a line across it is $5$." }, { say: `The ${name} row has $${fives(rows.find(r => r[0] === name)![1])}$ marks.` }],
})
const whichGroup = (id: string, say: string, gs: [string, number, number][], v: string, unit: string, want: string, slip: string) => tapOn(id, say, S => {
  pic(S)
  dtable(S, { heads: [{ id: "k", head: unit }], rows: gs.map(([g, a, b]) => ({ id: g, cells: [{ tex: kgTex(a, b, v) }] })), tap: "row", want })
}, { check: (_S, k) => (k === want ? true : slip), walk: [{ say: "The first sign leaves its number out. The second keeps its number in." }], then: S => dtable(S, { heads: [{ id: "k", head: unit }], rows: gs.map(([g, a, b]) => ({ id: g, cells: [{ tex: kgTex(a, b, v), state: g === want ? ("ok" as const) : undefined }] })) }) })
const gapsIn = (id: string, say: string, names: typeof WB, V: Record<string, Record<string, number>>, hide: string[], why: string[]) => fillTable(id, say, S => { inTable(S); twoWay(names, some(V, hide), { totals: true })(S) }, {
  at: hide, want: hide.map(k => { const [r, c] = k.split(":"); return V[r][c] }), why: (_S, _v, i) => why[i], walk: why.map(say0 => ({ say: say0 })),
})
const TC = { cols: [["t", "Tea"], ["j", "Juice"]] as [string, string][], rows: [["m", "Men"], ["w", "Women"]] as [string, string][] }
const DC = { cols: [["d", "Dogs"], ["k", "Cats"]] as [string, string][], rows: [["y", "Year $1$"], ["z", "Year $2$"]] as [string, string][] }
const moreThan = (id: string, say: string, rows: [number, number, number][], head: string, over: number) => {
  const up = rows.filter(r => r[0] > over), draw = (lit: string[] = []) => (S: Scene) => dtable(S, { heads: [{ id: "k", head }, { id: "f", head: "Frequency" }], rows: rows.map(([a, b, f]) => ({ id: `g${a}`, cells: [{ tex: `$${a}$ to $${b}$`, phrase: true }, f] })), lit })
  return ask(id, say, S => { keys(S); draw()(S) }, {
    answer: sum(up.map(r => r[2])), calc: true, form: eqBox(`more than ${over}`),
    slips: [...up.map(r => ({ v: String(r[2]), say: "There is more than one group that is big enough. Add them." })), { v: String(up.length), say: "That is how many groups there are. How many students are in them?" }, { v: String(sum(rows.filter(r => r[1] >= over).map(r => r[2]))), say: `The group that ends at $${over}$ is not more than $${over}$.` }],
    walk: [{ say: `Which groups are more than $${over}$?`, show: draw(up.map(r => `g${r[0]}`)) }, { say: "Add their frequencies." }],
  })
}

const CHECK = checkUp("c", [
  pictured("reading a tally",
    ["The tally shows how some students come to school.", howMany("c1", "How many of them walk?", [["Bus", 9], ["Walk", 12], ["Car", 4]], "How they come", "Walk")],
    ["The tally shows the colours of some cars.", howMany("c1-like", "One more. How many cars are white?", [["Red", 6], ["White", 14], ["Black", 8]], "Colour", "White")]),
  pictured("where a group ends",
    ["A parcel weighs exactly $15$ kg.", whichGroup("c2", "Tap the group it goes in.", [["a", 5, 10], ["b", 10, 15], ["c", 15, 20]], "m", "Mass ($m$ kg)", "b", "Look at the signs. Which group keeps $15$ in?")],
    ["A plant is exactly $40$ cm tall.", whichGroup("c2-like", "One more. Tap the group it goes in.", [["a", 0, 20], ["b", 20, 40], ["c", 40, 60]], "h", "Height ($h$ cm)", "b", "Look at the signs. Which group keeps $40$ in?")]),
  pictured("filling a table from a list",
    ["The numbers of goals scored in $12$ matches are given below.\nComplete the grouped frequency table.", groupUp("c3", "Fill in the frequencies.", [3, 0, 5, 2, 7, 4, 1, 3, 6, 2, 8, 4], 6, "Number of goals", [["a", 0, 2], ["b", 3, 5], ["c", 6, 8]], "matches")],
    ["The numbers of books read by $12$ students are given below.\nComplete the grouped frequency table.", groupUp("c3-like", "One more. Fill in the frequencies.", [4, 9, 1, 6, 5, 11, 2, 8, 4, 10, 7, 3], 6, "Number of books", [["a", 1, 4], ["b", 5, 8], ["c", 9, 12]], "students")]),
  pictured("a two-way table",
    ["$50$ people choose a drink.\nThe table shows some of the results.", gapsIn("c4", "Fill in the missing numbers.", TC, { m: { t: 14, j: 9, s: 23 }, w: { t: 16, j: 11, s: 27 }, all: { t: 30, j: 20, s: 50 } }, ["m:j", "w:t", "all:j"], ["There are $23$ men, and $14$ of them choose tea.", "$30$ people choose tea, and $14$ of them are men.", "There are $50$ people, and $30$ of them choose tea."])],
    ["$60$ children choose a favourite animal.\nThe table shows some of the results.", gapsIn("c4-like", "One more. Fill in the missing numbers.", DC, { y: { d: 17, k: 11, s: 28 }, z: { d: 19, k: 13, s: 32 }, all: { d: 36, k: 24, s: 60 } }, ["y:k", "z:d", "all:k"], ["There are $28$ children in Year $1$, and $17$ of them choose dogs.", "$36$ children choose dogs, and $17$ of them are in Year $1$.", "There are $60$ children, and $36$ of them choose dogs."])]),
  pictured("reading a grouped table",
    ["The table shows the test marks of some students.", moreThan("c5", "How many students got more than $20$ marks?", [[1, 10, 4], [11, 20, 9], [21, 30, 12], [31, 40, 6]], "Mark", 20)],
    ["The table shows how many pages some students read.", moreThan("c5-like", "One more. How many read more than $30$ pages?", [[1, 15, 7], [16, 30, 8], [31, 45, 10], [46, 60, 3]], "Pages", 30)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the frequency is how many times something comes up.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Make one tally mark for each thing in the list, in fives, and cross it off.",
          "The frequencies add up to the number of people.",
          "$10 < m \\leqslant 20$ is every mass more than $10$, up to $20$. It leaves $10$ out and keeps $20$ in.",
          "A two-way table sorts people by two things. Use the totals to find a missing number.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PEOPLE, ...TALLY, ...GROUPS, ...NOGAPS, ...TWOWAY, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["sc-class", "Counting people"],
  ["ta-list", "Tally marks"],
  ["gr-list", "Groups"],
  ["ng-gap", "Groups with no gaps"],
  ["tw-class", "Sorting two ways"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
