/**
 * Possibility diagrams (8.3, the fourth lesson of Unit 8), on the number board.
 *
 * Two coins come first. The student tosses them, sees that one of each comes
 * up far more often than two heads, and finds out why by turning the coins
 * over until every different result has been made. The four results then
 * glide into a grid: the first along the top, the second down the side.
 *
 * Two dice are the same grid with 36 boxes. The student throws them, finds
 * the box each throw lands in, fills in the totals, and counts boxes. Last
 * come two cards taken one after the other: the same card can't come twice,
 * so those boxes are shaded and are not counted.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s24_22 Q2 → 1/5, 2/5, 3/25, 10/25; s17_22 Q3 → 5/16, 3/4, no (6 and 7);
 * w25_12 Q12 → 3/16, 6/16; w16_12 Q18 → 0, 4/12; s14_22 Q4 → 1/3, 2/3, 18/30,
 * 8/30; s17_21 Q3 → 3/9, 6/9, 2/9; w12_12 Q16 → 0, 2/6; s20_22 Q6(a) → 4/20,
 * 23 43 53, 6/20.
 *
 * Colours: the first thing is yellow, the second pink, the boxes we want blue.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type ENode, atom, op, row } from "../equation"
import { type Scene, BLUE, CHALK, PINK, YELLOW, isCompact, later, resetBeat, say } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, slipper, speak, tapOn } from "./stat-kit"
import { dtable } from "./dtable"
import { type PBox, type PDot, type PeopleSpec, people, stackUp } from "./people"
import { type Spinner, P, askP, cards, spinner, tapAll } from "./chance"
import { type Pairs, type PairsO, boxOf, fillGrid, grid, pairOf, sumTex, tapBoxes, where } from "./pairs"

/** A picture with nothing to type. */
const on = (f: (S: Scene) => void) => (S: Scene) => { pic(S); f(S) }
/** A picture with the keypad and a line to type on. */
const typing = (f: (S: Scene) => void) => (S: Scene) => { keys(S); f(S) }
const words = (t: string) => `\\text{${t}}`
/** "boxes = [ ]" */
const named = (what: string) => (_S: Scene, box: ENode) => row([atom("nm", words(what)), op("ne", "="), box])
const NOT_EQUAL = "The totals are not equally likely, but the boxes are. So count boxes."

// ── 1. two coins ─────────────────────────────────────────────────────────

type Side = "H" | "T"
type Pair = `${Side}${Side}`
const PAIRS: Pair[] = ["HH", "HT", "TH", "TT"]
const side = (s: Side) => `\\text{${s}}`
const flip = (): Side => (Math.random() < 0.5 ? "H" : "T")
/** The two small coins of a result, side by side round a place. */
const small = (p: Pair, at: Vec, o: { r?: number; gap?: number; id?: string; start?: [Vec, Vec]; dur?: number; op?: number } = {}): (PDot & { dur?: number; wait?: number })[] =>
  [0, 1].map(i => ({ id: `${o.id ?? p}${i ? "b" : "a"}`, at: [at[0] + (i ? 1 : -1) * (o.gap ?? 0.44), at[1]] as Vec, tex: side(p[i] as Side), col: i ? PINK : YELLOW, r: o.r ?? 0.38, ...(o.start ? { start: o.start[i], wait: 0 } : {}), dur: o.dur ?? 0.8, op: o.op }))
const BIG: [Vec, Vec] = [[2.7, 3.1], [5.1, 3.1]]
const big = (p: Pair, turns: [number, number] = [1, 1], secs = 0.5): PDot[] => [0, 1].map(i => ({ id: `big${i ? "b" : "a"}`, at: BIG[i], tex: side(p[i] as Side), col: i ? PINK : YELLOW, r: 1, coin: { turns: turns[i], secs } }))
const COIN_VIEW: PeopleSpec["view"] = [-0.1, 7.9, -0.1, 4.7]
const slot = (i: number): Vec => [1 + i * 1.95, 0.6]
/** What a toss is called. */
const nameOf = (p: Pair) => (p === "HH" ? "Two heads." : p === "TT" ? "Two tails." : "One head and one tail.")

const TOSSES = 4
/** Tap the coins to toss them: each result is kept in a line under them. */
const tossBeat: Beat = {
  id: "t-toss",
  say: "Tap the coins to toss them.",
  enter: S => {
    pic(S)
    const got: Pair[] = []
    let now: Pair = "HT"
    const draw = (S2: Scene, turns: [number, number], tap: boolean) => {
      people(S2, { dots: [...big(now, turns, turns[0] > 1 ? 1.1 : 0.5), ...got.flatMap((p, i) => small(p, slot(i), { id: `toss${i}`, start: BIG }))], view: COIN_VIEW, r: 0.4, ...(tap ? { tap: "dot" as const, only: ["biga", "bigb"], want: "dot:biga", onTap: toss } : {}) })
    }
    const toss = (S2: Scene) => {
      const was = now
      S2.touched = "graph"
      now = `${flip()}${flip()}`
      draw(S2, [was[0] === now[0] ? 6 : 5, was[1] === now[1] ? 6 : 5], false)
      later(S2, 1.25, S3 => {
        got.push(now)
        draw(S3, [1, 1], got.length < TOSSES)
        speak(S3, nameOf(now))
        if (got.length >= TOSSES) S3.got.add("tapped")
      })
    }
    draw(S, [1, 1], true)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 2800,
}

/** What 100 tosses gave this student (they stay the same through the lesson). */
function hundred(S: Scene): Pair[] {
  const was = S.saved.tosses as Pair[] | undefined
  if (was) return was
  let r: Pair[]
  const n = (p: string) => r.filter(x => p.includes(x)).length
  do r = Array.from({ length: 100 }, () => `${flip()}${flip()}` as Pair); while (n("HT TH") < n("HH") + 8 || n("HT TH") < n("TT") + 8)
  return (S.saved.tosses = r) as Pair[]
}
const KINDS: { id: string; name: string; col: string; is: (p: Pair) => boolean }[] = [
  { id: "hh", name: "Two heads", col: BLUE, is: p => p === "HH" },
  { id: "one", name: "One of each", col: PINK, is: p => p[0] !== p[1] },
  { id: "tt", name: "Two tails", col: YELLOW, is: p => p === "TT" },
]
const PER = 5
/** A hundred tosses, one dot each, sorted into three piles. */
const piles = (S: Scene, counted: boolean) => {
  const all = hundred(S), w = PER + 1.2
  const dots = KINDS.flatMap((k, c) => { const mine = all.flatMap((p, i) => (k.is(p) ? [i] : [])), at = stackUp(mine.length, PER, c * w, 0); return mine.map((i, j) => ({ id: `h${i}`, at: at[j], col: k.col, start: [c * w + 2, 13.5] as Vec, wait: 0.3 + i * 0.035, dur: 0.7 })) })
  people(S, {
    dots, boxes: KINDS.map((k, c) => ({ id: k.id, x0: c * w - 0.6, x1: c * w + PER - 0.4, y0: -0.6, y1: 13, name: k.name, edge: false, fill: 0.05, col: k.col, ...(counted ? { tex: String(all.filter(k.is).length), texCol: k.col } : {}) })),
    view: [-0.7, 3 * w - 1.6, -0.6, 13], r: 0.4,
  })
}

/** The results that have been found, each in its own box under the two coins. */
const found = (list: Pair[], o: { now?: Pair; turn?: [number, number]; blue?: Pair[]; tap?: "coin" | "box"; want?: string; fresh?: boolean; lit?: Pair } = {}) => (S: Scene) => {
  const at = (p: Pair) => slot(list.indexOf(p)), top = o.now !== undefined
  people(S, {
    dots: [...(top ? big(o.now!, [1, 1], 0.5) : []), ...list.flatMap((p, i) => small(p, at(p), i === list.length - 1 && o.fresh ? { start: BIG } : {}))],
    boxes: [0, 1, 2, 3].map(i => { const p = list[i], c = slot(i); return { id: p ? `r${p}` : `_r${i}`, x0: c[0] - 0.92, x1: c[0] + 0.92, y0: c[1] - 0.55, y1: c[1] + 0.55, dash: !p, col: p && o.blue?.includes(p) ? BLUE : CHALK, fill: p && o.blue?.includes(p) ? 0.5 : 0.04, lit: !!p && o.lit === p, wait: 0 } }),
    view: top ? COIN_VIEW : [-0.1, 7.9, -0.3, 1.5], r: 0.4,
    ...(o.tap === "coin" ? { tap: "dot" as const, only: ["biga", "bigb"] } : o.tap === "box" ? { tap: "box" as const } : {}), want: o.want,
  })
}
const other = (s: string): Side => (s === "H" ? "T" : "H")
const turned = (p: Pair, i: number): Pair => (i ? `${p[0] as Side}${other(p[1])}` : `${other(p[0])}${p[1] as Side}`)
/** Turn the coins over one at a time until every different result has been made. */
const listBeat: Beat = {
  id: "t-list",
  say: "Why? Tap a coin to turn it over, and make every different result.",
  enter: S => {
    pic(S)
    let now: Pair = "HH"
    const list: Pair[] = ["HH"]
    const draw = (S2: Scene, fresh: boolean) => {
      const more = list.length < 4, next = [1, 0].find(i => !list.includes(turned(now, i))) ?? 1
      found(list, { now, fresh, ...(more ? { tap: "coin" as const, want: `dot:big${next ? "b" : "a"}` } : {}) })(S2)
      if (more) S2.people!.onTap = turn
    }
    const turn = (S2: Scene, id: string) => {
      S2.touched = "graph"
      now = turned(now, id === "bigb" ? 1 : 0)
      const isNew = !list.includes(now)
      found(list, { now })(S2)
      later(S2, 0.6, S3 => {
        if (isNew) { list.push(now); S3.note = null } else say(S3, "You have that one already. Turn the other coin over.", "calm", 3.4)
        draw(S3, isNew)
        if (list.length === 4) { S3.saved.order = [...list]; speak(S3, "There are $4$ different results, and they are all equally likely."); S3.got.add("tapped") }
      })
    }
    draw(S, false)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 4600,
}
/** The four results in the order this student found them. */
const order = (S: Scene) => (S.saved.order as Pair[] | undefined) ?? PAIRS
const fourOf = (o: Parameters<typeof found>[1] = {}) => (S: Scene) => found(order(S), o)(S)

const COINS: Beat[] = [
  pickBeat("t-guess", "You toss two coins. What do you think comes up most often?", on(S => { people(S, { dots: big("HT"), view: [-0.1, 7.9, 1.8, 4.4], r: 0.4 }) }), {
    options: ["Two heads", "One of each", "Two tails", "All three are the same"], answer: 1, guess: true, then: S => { speak(S, "Let's toss them and see."); say(S, " ", "calm", 0.01) }, after: 1800,
  }),
  tossBeat,
  watch("t-many", "Now here are $100$ tosses. Each dot is one toss of the two coins.", S => {
    pic(S)
    piles(S, false)
    later(S, 5, S2 => { piles(S2, true); const n = hundred(S2).filter(KINDS[1].is).length; speak(S2, `One of each came up $${n}$ times. That is far more often than the other two.`) })
    look(S)
  }, 10.5),
  listBeat,
  tapOn("t-two", "Tap the results with one head and one tail.", on(fourOf({ tap: "box", want: "box:rHT" })), {
    need: 2,
    check: (_S, k) => k === "rHT" || k === "rTH" || (k === "rHH" ? "Both of those are heads." : "Both of those are tails."),
    each: (S, got) => { const blue = got.map(k => k.slice(1) as Pair), left = (["HT", "TH"] as Pair[]).find(p => !blue.includes(p)); fourOf({ blue, ...(left ? { tap: "box" as const, want: `box:r${left}` } : {}) })(S) },
    then: S => speak(S, "One of each happens in $2$ ways. That is why it comes up more often."), wait: 4600,
  }),
  askP("t-p", "So what is the probability of two heads?", typing(fourOf()), {
    answer: [1, 4], lead: P("two heads"), slips: [{ v: "1÷3", say: "There are $4$ results to count. One of each is two of them." }, { v: "1÷2", say: "That is for one coin. Here there are two coins." }, { v: "2÷4", say: "Only one of the results is two heads." }], other: "Count the results that are two heads, out of all the results.",
    walk: [{ say: "How many different results are there?" }, { say: "Now count the ones that are two heads.", show: fourOf({ blue: ["HH"] }) }], then: fourOf({ blue: ["HH"] }),
  }),
]

// ── 2. the grid ──────────────────────────────────────────────────────────

/** The four results in a grid: the first coin along the top, the second down the side. */
const coinGrid = (o: { tap?: boolean; at?: Pair; dur?: number } = {}) => (S: Scene) => {
  const heads: Side[] = ["H", "T"], w = 1.5, box = (p: Pair): [number, number] => [heads.indexOf(p[0] as Side) * w, (1 - heads.indexOf(p[1] as Side)) * w]
  const hot = (i: number, s: Side) => o.at !== undefined && o.at[i] === s
  people(S, {
    dots: [
      ...order(S).flatMap(p => { const [x, y] = box(p); return small(p, [x + w / 2, y + w / 2], { r: 0.32, gap: 0.36, dur: 1.5 }) }),
      ...heads.map((h, i): PDot => ({ id: `ht${i}`, at: [(i + 0.5) * w, 2 * w + 0.62], tex: side(h), col: YELLOW, r: 0.45, ring: hot(0, h) ? CHALK : undefined })),
      ...heads.map((h, j): PDot => ({ id: `hs${j}`, at: [-0.62, (1.5 - j) * w], tex: side(h), col: PINK, r: 0.45, ring: hot(1, h) ? CHALK : undefined })),
    ],
    boxes: [
      ...PAIRS.map((p): PBox & { dur?: number } => { const [x, y] = box(p); return { id: `r${p}`, x0: x, x1: x + w, y0: y, y1: y + w, cell: true, col: o.at === p ? BLUE : CHALK, fill: o.at === p ? 0.5 : 0, dur: 1.5 } }),
      { id: "_first", x0: 0, x1: 2 * w, y0: 2 * w, y1: 2 * w + 1.15, name: "First coin", nameAt: "top", tag: YELLOW, edge: false, fill: 0 },
      { id: "_second", x0: -1.15, x1: 0, y0: 0, y1: 2 * w, name: "Second coin", nameAt: "left", tag: PINK, edge: false, fill: 0 },
      ...(o.tap ? [{ id: "_frame", x0: 0, x1: 2 * w, y0: 0, y1: 2 * w, cell: true, edge: false, breathe: true, fill: 0 }] : []),
    ],
    view: [-1.2, 2 * w + 0.1, -0.05, 2 * w + 1.2], r: 0.4, tap: o.tap ? "box" : null, quiet: true, want: "box:rTH",
  })
}
const GRID: Beat[] = [
  watch("g-grid", "These fit in a grid, with the first coin along the top and the second down the side.", S => { pic(S); coinGrid()(S); look(S) }, 7),
  tapOn("g-tap", "Tap the box for a tail on the first coin and a head on the second.", on(coinGrid({ tap: true })), {
    check: (_S, k) => k === "rTH" || (k[1] === "H" ? "The first coin is a head there. Look along the top for the tail." : "The second coin is a tail there. Look down the side for the head."),
    walk: [{ say: "Find the tail along the top. The box is somewhere under it." }, { say: "Now go down to the head at the side." }],
    then: S => { coinGrid({ at: "TH" })(S); speak(S, "A grid like this is called a *possibility diagram*, or a *sample space diagram*.") }, wait: 5000,
  }),
]

// ── 3. two dice ──────────────────────────────────────────────────────────

const N6 = [1, 2, 3, 4, 5, 6]
const DICE: Pairs = { id: "g", top: N6, side: N6, dice: true }
const SUMS: Pairs = { ...DICE, op: "+" }
const die = () => 1 + Math.floor(Math.random() * 6)
/** The grid with the two dice that are thrown beside it (over it on a phone). */
const thrown = (a: number, b: number, o: PairsO & { roll?: boolean; ready?: boolean } = {}) => (S: Scene) => {
  const up = isCompact(S), w = up ? 1.35 : 1.6
  const at: [Vec, Vec] = up ? [[1.5, 7.45], [3.4, 7.45]] : [[7.1, 3.9], [7.1, 1.6]]
  const two = ([[a, YELLOW], [b, PINK]] as const).map(([n, col], i): PBox => ({ id: i ? "pink" : "yellow", x0: at[i][0], x1: at[i][0] + w, y0: at[i][1], y1: at[i][1] + w, die: n, col, fill: 1, breathe: o.ready, ...(o.roll ? { roll: 1 + i * 0.15 } : {}) }))
  grid(DICE, { ...o, ...(up ? { above: 2 } : { right: 2.9 }), more: { boxes: two } })(S)
  if (o.ready && S.people) { S.people.tap = "box"; S.people.want = "box:yellow" }
}
const said = (a: number, b: number) => `Yellow shows $${a}$ and pink shows $${b}$.`
const THROWS = 3
const rollBeat: Beat = {
  id: "d-roll",
  say: "Two dice work the same way. Tap them to throw them, and watch the grid.",
  enter: S => {
    pic(S)
    let n = 0, a = 2, b = 5
    const ready = (S2: Scene, at?: number) => { thrown(a, b, { ready: true, at })(S2); S2.people!.onTap = (S3, id) => { if (!id.startsWith("g")) go(S3) } }
    const go = (S2: Scene) => {
      S2.touched = "graph"
      a = die(); b = die()
      thrown(a, b, { roll: true })(S2)
      later(S2, 1.45, S3 => {
        const at = boxOf(DICE, a - 1, b - 1)
        speak(S3, said(a, b))
        if (++n < THROWS) ready(S3, at); else { thrown(a, b, { at })(S3); S3.got.add("tapped") }
      })
    }
    ready(S)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 3000,
}
const FINDS = 2
/** The dice are thrown, and the student finds the box. */
const findBeat: Beat = {
  id: "d-find",
  say: "Now you find the box. Tap the one for this throw.",
  enter: S => {
    pic(S)
    const slip = slipper()
    let n = 0, a = 0, b = 0
    const go = (S2: Scene) => {
      do { a = die(); b = die() } while (a === b)
      thrown(a, b, { roll: true })(S2)
      later(S2, 1.35, S3 => { thrown(a, b, { tap: true, next: boxOf(DICE, a - 1, b - 1) })(S3); S3.people!.onTap = on })
    }
    const on = (S2: Scene, id: string) => {
      if (!id.startsWith("g")) return
      const k = Number(id.slice(1)), [x, y] = pairOf(DICE, k) as number[]
      if (x === a && y === b) {
        S2.note = null; S2.flashGood = 1; S2.touched = "graph"
        thrown(a, b, { at: k })(S2)
        speak(S2, `Yes. Yellow $${a}$ and pink $${b}$ meet there.`)
        if (++n < FINDS) later(S2, 2.6, S3 => { speak(S3, "One more. Tap the box for this throw."); go(S3) }); else S2.got.add("tapped")
        return
      }
      slip(S2, x === b && y === a ? `That is yellow $${x}$ and pink $${y}$. It is the other way round.` : x !== a ? `The yellow dice shows $${a}$. Find $${a}$ along the top first.` : `The pink dice shows $${b}$. Find $${b}$ down the side.`)
    }
    go(S)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 2600,
}
const k35 = boxOf(DICE, 2, 4), k53 = boxOf(DICE, 4, 2), sevens = where(SUMS, v => v === 7), over9 = where(SUMS, v => v > 9), doubles = where(SUMS, (_v, k) => k % 6 === Math.floor(k / 6))
const TWO_DICE: Beat[] = [
  rollBeat,
  findBeat,
  pickBeat("d-swap", "Is yellow $3$ with pink $5$ the same result as yellow $5$ with pink $3$?", on(grid(DICE, { on: [k35, k53] })), {
    options: ["No, they are different", "Yes, they are the same"], answer: 0, notes: { 1: "Look at the grid. Are they in the same box?" }, rightNote: "They are in two different boxes, so we count both of them.", after: 4000,
  }),
  ask("d-count", "How many boxes are there altogether?", typing(grid(DICE)), {
    answer: 36, form: named("boxes"), calc: true, slips: [{ v: "12", say: "That is $6 + 6$. Each number along the top has $6$ boxes under it." }, { v: "6", say: "That is only one line of boxes." }, { v: "21", say: "Yellow $3$ with pink $5$ and yellow $5$ with pink $3$ are two boxes. Count both." }], other: "Each number along the top has $6$ boxes under it.",
    walk: [{ say: "There are $6$ boxes under the first yellow dice.", show: grid(DICE, { on: [0, 6, 12, 18, 24, 30], lit: ["t0"] }) }, { say: "There are $6$ lines like that. Multiply." }],
    then: S => { grid(DICE)(S); speak(S, "There are $36$ boxes, and every box is equally likely.") }, wait: 4200,
  }),
  fillGrid("d-sum", "Now we add the two numbers. Fill in these boxes.", SUMS, { at: [12, 13, 14, 15], has: k => k < 12, wait: 5200 }),
  tapBoxes("d-seven", "Tap every box with a total of $7$.", SUMS, sevens, { why: (k, v) => `That one is $${sumTex(SUMS, k)} = ${v}$.`, wait: 1800 }),
  askP("d-p7", "So what is the probability that the total is $7$?", typing(grid(SUMS, { on: sevens })), {
    answer: [6, 36], lead: P("total 7"), slips: [{ v: "1÷11", say: `There are $11$ different totals. ${NOT_EQUAL}` }, { v: "7÷36", say: "$7$ is the total. How many boxes have a $7$ in them?" }, { v: "6÷12", say: "There are $36$ boxes altogether." }], other: "Count the boxes with a $7$, out of all the boxes.",
    walk: [{ say: "Count the blue boxes. That goes on the top." }, { say: "All $36$ boxes go on the bottom." }],
  }),
  pickBeat("d-most", "Which total is the most likely?", on(grid(SUMS)), {
    options: ["$2$", "$7$", "$12$", "They are all the same"], answer: 1, notes: { 0: "Only one box has a $2$ in it.", 2: "Only one box has a $12$ in it.", 3: "Count the boxes. There is one $2$, but there are more $7$s." },
    then: grid(SUMS, { on: sevens }), rightNote: "$7$ is in $6$ boxes. No other total is in that many.", after: 4000,
  }),
  askP("d-more", "What is the probability that the total is more than $9$?", typing(grid(SUMS)), {
    answer: [6, 36], lead: P("more than 9"), slips: [{ v: "10÷36", say: "More than $9$ does not count the $9$s." }, { v: "3÷36", say: "Look for the $11$s and the $12$ too." }, { v: "3÷11", say: NOT_EQUAL }, { v: "30÷36", say: "Those are the boxes with $9$ or less." }], other: "Count the boxes with $10$, $11$ or $12$ in them.",
    walk: [{ say: "More than $9$ means $10$, $11$ or $12$." }, { say: "They are in this corner. Count them.", show: grid(SUMS, { on: over9 }) }], then: grid(SUMS, { on: over9 }),
  }),
  tapBoxes("d-same", "Tap every box where the two dice show the same number.", SUMS, doubles, {
    why: k => { const [a, b] = pairOf(SUMS, k); return `Yellow shows $${a}$ there, and pink shows $${b}$.` }, then: S => speak(S, "They make a line from one corner to the other."), wait: 3200,
  }),
]

// ── 4. nothing put back ──────────────────────────────────────────────────

const FOUR = [1, 2, 3, 4]
/** Four cards in a line; the ones taken stand over them, the first one yellow and the second pink. */
const table = (took: number[], tap?: number) => (S: Scene) => {
  people(S, {
    boxes: FOUR.map((n, i) => { const t = took.indexOf(i), x = t >= 0 ? 1.45 + t * 1.5 : i * 1.35 + 0.15, y = t >= 0 ? 1.95 : 0; return { id: `c${i}`, x0: x, x1: x + 1, y0: y, y1: y + 1.36, tex: String(n), texAt: "in" as const, texCol: CHALK, col: t === 0 ? YELLOW : t === 1 ? PINK : CHALK, fill: t >= 0 ? 0.3 : 0.06, dur: 0.7 } }),
    view: [-0.1, 5.5, -0.1, 3.5], r: 0.4, tap: tap === undefined ? null : "box", want: tap === undefined ? undefined : `box:c${tap}`,
  })
}
const takeBeat: Beat = {
  id: "n-take",
  say: "Here are four cards. Tap one to take it.",
  enter: S => {
    pic(S)
    const took: number[] = []
    const on = (S2: Scene, id: string) => {
      const i = Number(id.slice(1))
      if (took.includes(i)) { say(S2, "You have that card already. Take one that is left.", "calm", 3.4); return }
      S2.touched = "graph"
      S2.note = null
      took.push(i)
      table(took, took.length < 2 ? FOUR.findIndex((_, k) => !took.includes(k)) : undefined)(S2)
      if (took.length < 2) { S2.people!.onTap = on; speak(S2, "Keep that one. Now take another card."); return }
      S2.saved.took = [...took]
      speak(S2, `You took a $${FOUR[took[0]]}$, and then a $${FOUR[took[1]]}$.`)
      S2.got.add("tapped")
    }
    table(took, 2)(S)
    S.people!.onTap = on
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 3000,
}
const CARDS: Pairs = { id: "n", top: FOUR, side: FOUR, titles: ["First card", "Second card"], apart: true }
const CARD_SUMS: Pairs = { ...CARDS, op: "+" }
const fives = where(CARD_SUMS, v => v === 5)
const APART: Beat[] = [
  takeBeat,
  pickBeat("n-twice", "Could you have taken the same card both times?", on(S => table((S.saved.took as number[] | undefined) ?? [2, 0])(S)), {
    options: ["No, it was already gone", "Yes, with some luck"], answer: 0, notes: { 1: "You kept the first card. Was it still there to take?" }, rightNote: "You kept the first card, so only $3$ cards were left.", after: 3600,
  }),
  tapAll("n-off", "Here is the grid for the two cards. Tap every box that can't happen.", [0, 5, 10, 15], q => grid(CARDS, { off: q.on, tap: q.tap, next: q.next }), {
    why: k => { const [a, b] = pairOf(CARDS, k); return `You can take a $${a}$ and then a $${b}$. Look for the same card twice.` },
    walk: [{ say: "The first card is along the top, and the second is down the side." }, { say: "Find the box where both of them are $1$." }],
    then: S => speak(S, "The shaded boxes can't happen, so we don't count them."), wait: 4000,
  }),
  ask("n-count", "How many boxes are left?", typing(grid(CARDS)), {
    answer: 12, form: named("boxes"), calc: true, slips: [{ v: "16", say: "Those are all the boxes. Take the shaded ones away." }, { v: "8", say: "That is $4 + 4$. Count the boxes that are not shaded." }], other: "Count the boxes that are not shaded.",
    walk: [{ say: "There are $4 \\times 4 = 16$ boxes, and $4$ of them are shaded." }, { say: "Take the shaded ones away." }], wait: 2200,
  }),
  askP("n-p", "Now we add the two cards. What is the probability that the total is $5$?", typing(grid(CARD_SUMS, { wait: k => 0.4 + k * 0.05 })), {
    answer: [4, 12], lead: P("total 5"), slips: [{ v: "4÷16", say: "The shaded boxes can't happen, so don't count them." }, { v: "2÷12", say: "$1$ then $4$ is a different box from $4$ then $1$. Count both." }, { v: "1÷5", say: NOT_EQUAL }], other: "Count the boxes with a $5$, out of the $12$ that can happen.",
    walk: [{ say: "Find every $5$ in the grid.", show: grid(CARD_SUMS, { on: fives }) }, { say: "Put that over the $12$ boxes that can happen." }], then: grid(CARD_SUMS, { on: fives }),
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const PENTA: Spinner = { id: "x1", poly: true, from: -72, parts: ["3", "4", "5", "1", "2"].map(tex => ({ tex })) }
const N5 = [1, 2, 3, 4, 5]
const X1: Pairs = { id: "q", top: N5, side: N5, titles: ["First spin", "Second spin"], op: "+" }
const X2: Pairs = { id: "u", top: FOUR, side: FOUR, op: "×" }
const X3: Pairs = { id: "v", top: [2, 4, 6, 8], side: [1, 1, 3, 5], titles: ["Spinner A", "Spinner B"], op: "+" }
const X3B: Pairs = { id: "y", top: [2, 4, 6, 8], side: [2, 4, 6, 8], titles: ["First spin", "Second spin"], op: "×" }
const X4: Pairs = { ...CARD_SUMS, id: "z" }
const BALLS = [2, 3, 4, 5, 6, 7]
const X5: Pairs = { id: "A", top: BALLS, side: BALLS, titles: ["First ball", "Second ball"], op: "+", apart: true }
const DIGITS = [5, 2, 4, 6, 3]
const X8: Pairs = { id: "B", top: DIGITS, side: DIGITS, titles: ["First card", "Second card"], op: "tens", apart: true }
const at = (G: Pairs, f: (v: number, k: number) => boolean) => ({ on: where(G, f) })
/** Six numbered balls in a line. */
const balls = (blue: number[] = []) => (S: Scene) => { people(S, { dots: BALLS.map((n, i) => ({ id: `b${n}`, at: [i * 1.15, 0] as Vec, tex: String(n), col: blue.includes(n) ? BLUE : CHALK })), view: [-0.6, 6.35, -0.7, 0.7], r: 0.46 }) }
const SHADED = (n: number) => `The shaded boxes can't happen. There are $${n}$ boxes left.`

// (the table of choices: one humanities subject, and two sciences)
const CHOICES: [string, string][] = ["G", "H", "R"].flatMap(h => ["P and C", "P and B", "C and B"].map((s): [string, string] => [h, s]))
const choices = (n: number, lit: number[] = []) => (S: Scene) => {
  dtable(S, { heads: [{ id: "hum", head: "Humanities" }, { id: "sci", head: "Science" }], across: true, lit: lit.map(i => `o${i}`), rows: CHOICES.map(([h, s], i) => ({ id: `o${i}`, cells: i < n ? [{ tex: words(h) }, { tex: s, phrase: true }] : [{ tex: "" }, null] })) })
}
const picksOf = (f: (h: string, s: string) => boolean) => CHOICES.flatMap(([h, s], i) => (f(h, s) ? [i] : []))

// (three cards and a table of what can be taken: each pair of taps makes a new column)
const ABC = ["A", "B", "C"], VAL = [2, 3, 4]
type Two = [number, number]
const abcTable = (cols: Two[], o: { first?: number; tap?: boolean; want?: number; blue?: number[] } = {}) => (S: Scene) => {
  const w = 1.15, x0 = 0, line = ["First card", "Second card", "Sum"], y = (r: number) => 2 - r
  people(S, {
    boxes: [
      ...VAL.map((v, i): PBox => ({ id: `c${i}`, x0: 1.75 + i * 1.5, x1: 2.75 + i * 1.5, y0: 4.05 + (o.first === i ? 0.35 : 0), y1: 5.4 + (o.first === i ? 0.35 : 0), tex: String(v), texAt: "in", texCol: CHALK, name: `Card ${ABC[i]}`, nameAt: "bottom", tag: CHALK, col: o.first === i ? YELLOW : CHALK, fill: o.first === i ? 0.3 : 0.06 })),
      ...line.map((t, r): PBox => ({ id: `_l${r}`, x0: x0 - 0.02, x1: x0, y0: y(r), y1: y(r) + 1, name: t, nameAt: "left", tag: r === 0 ? YELLOW : r === 1 ? PINK : CHALK, edge: false, fill: 0 })),
      ...Array.from({ length: 6 }, (_, c) => [0, 1, 2].map((r): PBox => {
        const p = cols[c], tex = p ? (r < 2 ? words(ABC[p[r]]) : String(VAL[p[0]] + VAL[p[1]])) : r === 0 && c === cols.length && o.first !== undefined ? words(ABC[o.first]) : undefined
        return { id: `_t${c}${r}`, x0: x0 + c * w, x1: x0 + (c + 1) * w, y0: y(r), y1: y(r) + 1, cell: true, tex, texWait: r === 2 ? 0.7 : 0.15, texCol: r === 0 ? YELLOW : r === 1 ? PINK : CHALK, col: o.blue?.includes(c) ? BLUE : CHALK, fill: o.blue?.includes(c) ? 0.5 : 0 }
      })).flat(),
    ],
    view: [-0.05, 6 * w + 0.05, -0.05, 5.85], r: 0.4, tap: o.tap ? "box" : null, want: o.want === undefined ? undefined : `box:c${o.want}`,
  })
}
const SIX: Two[] = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]
const isTwo = (a: Two, b: Two) => a[0] === b[0] && a[1] === b[1]
const abcBeat: Beat = {
  id: "x7-b",
  say: "Part (b). Tap two cards to make a new column. Make every one you can.",
  enter: S => {
    pic(S)
    const slip = slipper([{ say: "Card $A$ first, then $B$ or $C$. Do the same with $B$ first, and with $C$ first." }]), cols: Two[] = [[0, 1]]
    let first: number | undefined
    const draw = (S2: Scene) => {
      const next = SIX.find(p => !cols.some(q => isTwo(p, q)) && (first === undefined || p[0] === first)), spare = SIX.find(p => !cols.some(q => isTwo(p, q)))
      const done = cols.length === 6
      abcTable(cols, { first, tap: !done, want: done ? undefined : first === undefined ? spare![0] : next ? next[1] : (first + 1) % 3 })(S2)
      if (!done) S2.people!.onTap = on
    }
    const on = (S2: Scene, id: string) => {
      const i = Number(id.slice(1))
      if (first === undefined) { first = i; S2.touched = "graph"; S2.note = null; draw(S2); return }
      if (i === first) { slip(S2, `Card $${ABC[i]}$ is already taken. The second card is one of the other two.`); return }
      const p: Two = [first, i], had = cols.some(q => isTwo(p, q))
      first = undefined
      if (had) { slip(S2, `You have $${ABC[p[0]]}$ then $${ABC[p[1]]}$ already.`); draw(S2); return }
      cols.push(p)
      S2.note = null; S2.flashGood = 1
      draw(S2)
      if (cols.length === 6) { S2.saved.abc = cols.map(q => [...q]); speak(S2, "That is all of them. The paper prints more columns than you need."); S2.got.add("tapped") }
    }
    draw(S)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 4400,
}
const abcCols = (S: Scene) => (S.saved.abc as Two[] | undefined) ?? SIX
const abcDone = (sum?: number) => (S: Scene) => { const c = abcCols(S); abcTable(c, { blue: c.flatMap((p, i) => (VAL[p[0]] + VAL[p[1]] === sum ? [i] : [])) })(S) }

const smallest = (n: number) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n }
const prime = (n: number) => n > 1 && smallest(n) === n

const EXAM: Beat[] = [
  // s24_22 Q2
  ...inQuestion("2 The diagram shows a fair spinner numbered from $1$ to $5$.\nThe score is the number the spinner lands on.\n(a) The spinner is spun once.\nFind the probability that the score is\n(i) $3$\n(ii) even.", [
    qIntro("x1-intro", on(spinner(PENTA)), { say: "Here is a question from a past paper. We'll do it together.", after: 6 }),
    askP("x1-i", "Part (a)(i). What is the probability that the score is $3$?", typing(spinner(PENTA)), {
      answer: [1, 5], lead: P("3"), slips: [{ v: "3÷5", say: "$3$ is the number on the spinner. How many of the parts have a $3$?" }], other: "How many of the $5$ parts have a $3$?", walk: [{ say: "Count the parts with a $3$." }, { say: "Put that over all the parts." }], then: spinner(PENTA, { on: [0] }), wait: 2200,
    }),
    askP("x1-ii", "Part (a)(ii). What is the probability that the score is even?", typing(spinner(PENTA)), {
      answer: [2, 5], lead: P("even"), slips: [{ v: "3÷5", say: "Those are the odd ones." }, { v: "1÷2", say: "There are more odd numbers than even ones here. Count them." }], other: "Which of the numbers are even?", walk: [{ say: "The even numbers are $2$ and $4$.", show: spinner(PENTA, { on: [1, 4] }) }, { say: "Put how many there are over $5$." }], then: spinner(PENTA, { on: [1, 4] }), wait: 2400,
    }),
  ]),
  ...inQuestion("2 (b) The spinner is spun twice.\nThe two scores are added together.\n(i) Complete the possibility diagram to show all the outcomes.\n(ii) Find the probability that the outcome is $4$.\n(iii) Find the probability that the outcome is greater than $6$.", [
    fillGrid("x1-fill", "Part (b)(i). Fill in these boxes.", X1, { at: [13, 14, 15, 16], has: k => k < 13 }),
    tapBoxes("x1-4", "Part (b)(ii). Tap every box with a $4$ in it.", X1, where(X1, v => v === 4), { why: (_k, v) => `That one is a $${v}$.`, wait: 1600 }),
    askP("x1-p4", "So what is the probability that the outcome is $4$?", typing(grid(X1, at(X1, v => v === 4))), {
      answer: [3, 25], lead: P("4"), slips: [{ v: "4÷25", say: "$4$ is the outcome. How many boxes have a $4$ in them?" }, { v: "1÷9", say: NOT_EQUAL }, { v: "3÷10", say: "There are $5$ lines of $5$ boxes. That is $25$ boxes." }], other: "Count the boxes with a $4$, out of all the boxes.", walk: [{ say: "Count the blue boxes." }, { say: "There are $5 \\times 5 = 25$ boxes altogether." }],
    }),
    askP("x1-p6", "Part (b)(iii). What is the probability that the outcome is greater than $6$?", typing(grid(X1)), {
      answer: [10, 25], lead: P("greater than 6"), slips: [{ v: "15÷25", say: "Greater than $6$ does not count the $6$s." }, { v: "4÷25", say: "Those are only the $7$s. Count $8$, $9$ and $10$ too." }, { v: "4÷9", say: NOT_EQUAL }], other: "Count every box with $7$ or more in it.", walk: [{ say: "Greater than $6$ means $7$, $8$, $9$ or $10$." }, { say: "They are in this corner. Count them.", show: grid(X1, at(X1, v => v > 6)) }], then: grid(X1, at(X1, v => v > 6)),
    }),
  ], { seen: true, short: "(b) The spinner is spun twice. The two scores are added together.\n(ii) Find the probability that the outcome is $4$.\n(iii) Find the probability that the outcome is greater than $6$." }),
  // s17_22 Q3
  ...inQuestion("3 Rowena spins two fair spinners, each numbered $1$ to $4$.\nHer score is the value when the numbers on the two spinners are multiplied together.\nThe table shows some of Rowena's possible scores.\n(a) Complete the table of possible scores.\n(b) Find the probability that Rowena's score is less than $4$.\n(c) Find the probability that Rowena's score is an even number.\nGive your answer as a fraction in its lowest terms.", [
    qIntro("x2-intro", on(grid(X2, { shown: k => k < 6 })), { say: "This time the two numbers are multiplied. We'll do this one together too.", after: 9 }),
    fillGrid("x2-fill", "Part (a). Fill in these boxes.", X2, { at: [6, 7, 8, 9, 10, 11], has: k => k < 6 }),
    askP("x2-b", "Part (b). What is the probability that the score is less than $4$?", typing(grid(X2)), {
      answer: [5, 16], lead: P("less than 4"), slips: [{ v: "8÷16", say: "Less than $4$ does not count the $4$s." }, { v: "3÷16", say: "Count boxes, not numbers. $2$ and $3$ are each in two boxes." }, { v: "3÷9", say: NOT_EQUAL }], other: "Count every box with $1$, $2$ or $3$ in it.", walk: [{ say: "Less than $4$ means $1$, $2$ or $3$." }, { say: "Count these boxes.", show: grid(X2, at(X2, v => v < 4)) }], then: grid(X2, at(X2, v => v < 4)),
    }),
    askP("x2-c", "Part (c). What is the probability that the score is even?", typing(grid(X2)), {
      answer: [12, 16], lowest: true, lead: P("even"), slips: [{ v: "4÷16", say: "Those are the odd ones." }, { v: "1÷2", say: "Count them. There are far more even numbers than odd ones." }], other: "Count every box with an even number in it.", walk: [{ say: "Only $1$, $3$, $3$ and $9$ are odd. All the others are even.", show: grid(X2, at(X2, v => v % 2 === 0)) }, { say: "Put how many are even over $16$, and simplify." }], then: grid(X2, at(X2, v => v % 2 === 0)),
    }),
  ], { short: "(b) Find the probability that Rowena's score is less than $4$.\n(c) Find the probability that Rowena's score is an even number. Give your answer as a fraction in its lowest terms.", shorts: { "x2-fill": "Rowena spins two fair spinners, each numbered $1$ to $4$. The two numbers are multiplied together.\n(a) Complete the table of possible scores." } }),
  ...inQuestion("3 (d) Phoebe says that Rowena's score is more likely to be a square number than a factor of $6$.\nIs she correct?\nShow your working.", [
    tapBoxes("x2-sq", "Part (d). First tap every square number.", X2, where(X2, v => [1, 4, 9, 16].includes(v)), { why: (_k, v) => `$${v}$ is not a square number. Look for $1$, $4$, $9$ and $16$.`, then: S => speak(S, "$6$ of the $16$ boxes have a square number."), wait: 2800 }),
    tapBoxes("x2-fa", "Now tap every factor of $6$.", X2, where(X2, v => 6 % v === 0), { why: (_k, v) => `$${v}$ does not divide into $6$.`, walk: [{ say: "The factors of $6$ are $1$, $2$, $3$ and $6$." }], then: S => speak(S, "$7$ of the $16$ boxes have a factor of $6$."), wait: 2800 }),
    pickBeat("x2-d", "So is Phoebe correct?", on(grid(X2, at(X2, v => 6 % v === 0))), {
      options: ["No, a factor of $6$ is more likely", "Yes, a square number is more likely"], answer: 0, notes: { 1: "$6$ boxes have a square number, and $7$ have a factor of $6$." }, rightNote: "No, because $\\frac{6}{16}$ is less than $\\frac{7}{16}$.", after: 4000,
    }),
  ], { seen: true }),
  // w25_12 Q12
  ...inQuestion("12 Luca has these two fair spinners.\n(a) Luca spins both spinners and adds the two numbers to find his score.\n(i) Complete the sample space diagram to show all the possible scores.\n(ii) Find the probability that Luca's score is greater than $10$.", [
    qIntro("x3-intro", on(grid(X3, { shown: k => k % 4 === 0 || k > 11 })), { say: "Now you try one on your own. Two parts of spinner B have a $1$.", after: 7 }),
    ...tracked("filling in the diagram", [fillGrid("x3-fill", "Part (a)(i). Fill in these boxes.", X3, { at: [1, 2, 3, 9, 10, 11], has: k => k % 4 === 0 || k > 11 })]),
    ...tracked("counting the boxes", [askP("x3-a", "Part (a)(ii). Find the probability of a score over $10$.", typing(grid(X3)), {
      answer: [3, 16], lead: P("greater than 10"), slips: [{ v: "2÷16", say: "$11$ is in two boxes. Count both." }, { v: "3÷12", say: "There are $4$ lines of $4$ boxes, so there are $16$." }], other: "Count every box with more than $10$ in it.", walk: [{ say: "Look for $11$ and $13$." }, { say: "Count these boxes.", show: grid(X3, at(X3, v => v > 10)) }], then: grid(X3, at(X3, v => v > 10)),
    })]),
  ], { short: "(a) Luca spins both spinners and adds the two numbers to find his score.\n(ii) Find the probability that Luca's score is greater than $10$." }),
  ...inQuestion("12 (b) Luca spins spinner $A$ twice.\nHe now multiplies the two numbers to find his score.\nFind the probability that his score is greater than $30$.", [
    ...tracked("filling in the diagram", [fillGrid("x3-b1", "Part (b). The paper gives no diagram here, so make your own. Fill in these boxes.", X3B, { at: [8, 9, 10, 11] })]),
    ...tracked("counting the boxes", [askP("x3-b", "So what is the probability that the score is greater than $30$?", typing(grid(X3B)), {
      answer: [6, 16], lead: P("greater than 30"), slips: [{ v: "4÷16", say: "$32$ is in two boxes, and so is $48$. Count them all." }, { v: "5÷16", say: "Count again. $32$, $32$, $36$, $48$, $48$ and $64$ are all more than $30$." }], other: "Count every box with more than $30$ in it.", walk: [{ say: "Look for $32$, $36$, $48$ and $64$." }, { say: "Count these boxes.", show: grid(X3B, at(X3B, v => v > 30)) }], then: grid(X3B, at(X3B, v => v > 30)),
    })]),
  ], { seen: true }),
  // w16_12 Q18
  ...inQuestion("18 Four cards are marked with the numbers $1$, $2$, $3$ and $4$.\nOne card is chosen at random.\nA second card is then chosen, at random, from the remaining three cards.\nThe sum of the numbers on the two chosen cards is calculated.\n(a) Complete the table to show the possible outcomes.\n(b) What is the probability that the sum is less than $2$?\n(c) What is the probability that the sum is greater than $5$?", [
    qIntro("x4-intro", on(grid(X4, { shown: () => false })), { say: "Here the first card is not put back. We'll do it together.", after: 9 }),
    fillGrid("x4-fill", "Part (a). Fill in these boxes.", X4, { at: [1, 2, 3, 4] }),
    askP("x4-b", "Part (b). What is the probability that the sum is less than $2$?", typing(grid(X4)), {
      answer: [0, 12], lead: P("less than 2"), slips: [{ v: "1÷12", say: "Look for a number less than $2$ in the grid. Is there one?" }, { v: "2÷12", say: "Those boxes have a $3$ in them. Is any box less than $2$?" }], other: "Is there any box with a number less than $2$?", walk: [{ say: "The smallest number in the grid is $3$." }, { say: "No box is less than $2$, so it is impossible." }],
    }),
    askP("x4-c", "Part (c). What is the probability that the sum is greater than $5$?", typing(grid(X4)), {
      answer: [4, 12], lead: P("greater than 5"), slips: [{ v: "4÷16", say: SHADED(12) }, { v: "8÷12", say: "Greater than $5$ does not count the $5$s." }, { v: "2÷12", say: "$6$ is in two boxes, and so is $7$." }], other: "Count every box with $6$ or $7$ in it.", walk: [{ say: "Greater than $5$ means $6$ or $7$.", show: grid(X4, at(X4, v => v > 5)) }, { say: "Put that over the $12$ boxes that can happen." }], then: grid(X4, at(X4, v => v > 5)),
    }),
  ], { short: "One card is chosen at random. A second card is then chosen, at random, from the remaining three cards. The sum is calculated.\n(b) What is the probability that the sum is less than $2$?\n(c) What is the probability that the sum is greater than $5$?", shorts: { "x4-fill": "One card is chosen at random. A second card is then chosen, at random, from the remaining three cards.\nThe sum of the numbers on the two chosen cards is calculated.\n(a) Complete the table to show the possible outcomes." } }),
  // s14_22 Q4
  ...inQuestion("4 A bag contains six identical balls numbered $2$, $3$, $4$, $5$, $6$ and $7$.\n(a) A ball is taken from the bag at random.\nFind, as a fraction in its lowest terms, the probability that the number on the ball is\n(i) a multiple of $3$,\n(ii) prime.", [
    qIntro("x5-intro", on(balls()), { say: "Try this one on your own.", after: 6 }),
    ...tracked("one ball", [askP("x5-i", "Part (a)(i). Find the probability of a multiple of $3$.", typing(balls()), {
      answer: [2, 6], lowest: true, lead: P("multiple of 3"), slips: [{ v: "1÷6", say: "$6$ is a multiple of $3$ too." }, { v: "3÷6", say: "Only $3$ and $6$ are multiples of $3$." }], other: "Which of the numbers are in the $3$ times table?", walk: [{ say: "$3$ and $6$ are multiples of $3$.", show: balls([3, 6]) }, { say: "Put that over $6$ balls, and simplify." }], then: balls([3, 6]),
    }), askP("x5-ii", "Part (a)(ii). Find the probability of a prime number.", typing(balls()), {
      answer: [4, 6], lowest: true, lead: P("prime"), slips: [{ v: "3÷6", say: "$2$ is a prime number too." }, { v: "2÷6", say: "Those are the ones that are not prime." }], other: "Which of the numbers are prime? Don't forget $2$.", walk: [{ say: "$2$, $3$, $5$ and $7$ are prime.", show: balls([2, 3, 5, 7]) }, { say: "Put that over $6$ balls, and simplify." }], then: balls([2, 3, 5, 7]),
    })]),
  ]),
  ...inQuestion("4 (b) All six balls are replaced in the bag.\nTwo balls are taken from the bag, one after the other, without replacement.\nThe numbers on the two balls are added together.\n(i) Complete this possibility diagram to show all the outcomes.\n(ii) Find the probability that the sum of the numbers is\n(a) odd,\n(b) less than $8$.", [
    ...tracked("filling in the diagram", [fillGrid("x5-fill", "Part (b)(i). Fill in these boxes.", X5, { at: [6, 8, 9, 10, 11], has: k => k < 6 })]),
    ...tracked("when nothing is put back", [askP("x5-a", "Part (b)(ii)(a).", typing(grid(X5)), {
      answer: [18, 30], lead: P("odd"), slips: [{ v: "18÷36", say: SHADED(30) }, { v: "12÷30", say: "Those are the even ones." }], other: "Count every box with an odd number in it.", walk: [{ say: "Each line has $3$ odd numbers in it.", show: grid(X5, at(X5, v => v % 2 === 1)) }, { say: "Put how many there are over the $30$ boxes that can happen." }], then: grid(X5, at(X5, v => v % 2 === 1)),
    }), askP("x5-b", "Part (b)(ii)(b).", typing(grid(X5)), {
      answer: [8, 30], lead: P("less than 8"), slips: [{ v: "8÷36", say: SHADED(30) }, { v: "12÷30", say: "Less than $8$ does not count the $8$s." }, { v: "4÷30", say: "$2$ then $3$ and $3$ then $2$ are two boxes. Count both." }], other: "Count every box with $5$, $6$ or $7$ in it.", walk: [{ say: "Look for $5$, $6$ and $7$.", show: grid(X5, at(X5, v => v < 8)) }, { say: "Put how many there are over the $30$ boxes that can happen." }], then: grid(X5, at(X5, v => v < 8)),
    })]),
  ], { seen: true, short: "(b) Two balls are taken from the bag, one after the other, without replacement. The numbers are added together.\n(ii) Find the probability that the sum of the numbers is\n(a) odd,\n(b) less than $8$." }),
  // s17_21 Q3
  ...inQuestion("3 Humanities: Geography $(\\text{G})$, History $(\\text{H})$, Religious studies $(\\text{R})$\nScience: Physics $(\\text{P})$, Chemistry $(\\text{C})$, Biology $(\\text{B})$\nA student has to choose one humanities subject and two different science subjects.\n(a) Complete the table to show the possible outcomes.\n(b) Khalif chooses his subjects at random.\n(i) Find the probability that he chooses Geography.\n(ii) Find the probability that he chooses Physics.\n(iii) Find the probability that he chooses *both* Religious studies and Chemistry.", [
    qIntro("x6-intro", on(choices(2)), { say: "This one has a list, not a grid. We'll do it together.", after: 10 }),
    pickBeat("x6-a", "Part (a). Which two sciences are still missing for Geography?", on(choices(2)), {
      options: ["C and B", "C and P", "P and P"], answer: 0, notes: { 1: "That is the same as P and C. It is there already." , 2: "The two science subjects have to be different." },
      then: S => { choices(3)(S); for (let n = 4; n <= 9; n++) later(S, 1.6 + (n - 4) * 0.45, choices(n)) }, rightNote: "History has the same three pairs, and so does Religious studies.", after: 6200,
    }),
    askP("x6-i", "Part (b)(i). What is the probability that he chooses Geography?", typing(choices(9)), {
      answer: [3, 9], lead: P("Geography"), slips: [{ v: "1÷9", say: "Geography is in more than one outcome. Count them." }], other: "How many of the $9$ outcomes have a G?", walk: [{ say: "Count the outcomes with a G.", show: choices(9, picksOf(h => h === "G")) }, { say: "Put that over all $9$." }], then: choices(9, picksOf(h => h === "G")),
    }),
    askP("x6-ii", "Part (b)(ii). What is the probability that he chooses Physics?", typing(choices(9)), {
      answer: [6, 9], lead: P("Physics"), slips: [{ v: "1÷9", say: "Physics is in more than one outcome. Count them." }, { v: "3÷9", say: "P is in two pairs, P and C, and P and B. Count both." }], other: "How many of the $9$ outcomes have a P?", walk: [{ say: "Count the outcomes with a P.", show: choices(9, picksOf((_h, s) => s.includes("P"))) }, { say: "Put that over all $9$." }], then: choices(9, picksOf((_h, s) => s.includes("P"))),
    }),
    askP("x6-iii", "Part (b)(iii). What is the probability that he chooses both R and C?", typing(choices(9)), {
      answer: [2, 9], lead: P("R and C"), slips: [{ v: "3÷9", say: "Those all have an R. How many of them have a C too?" }, { v: "6÷9", say: "Those all have a C. How many of them have an R too?" }, { v: "7÷9", say: "That counts R or C. He has to choose both." }], other: "Count the outcomes that have an R and a C.", walk: [{ say: "Look at the outcomes with an R.", show: choices(9, picksOf(h => h === "R")) }, { say: "Now count the ones that have a C too.", show: choices(9, picksOf((h, s) => h === "R" && s.includes("C"))) }], then: choices(9, picksOf((h, s) => h === "R" && s.includes("C"))),
    }),
  ], { short: "A student has to choose one humanities subject and two different science subjects. Khalif chooses at random. Find the probability that he chooses\n(i) Geography,\n(ii) Physics,\n(iii) *both* Religious studies and Chemistry.", shorts: { "x6-a": "Humanities: Geography $(\\text{G})$, History $(\\text{H})$, Religious studies $(\\text{R})$\nScience: Physics $(\\text{P})$, Chemistry $(\\text{C})$, Biology $(\\text{B})$\nA student has to choose one humanities subject and two different science subjects.\n(a) Complete the table to show the possible outcomes." } }),
  // w12_12 Q16
  ...inQuestion("16 Three cards, $A$, $B$ and $C$ are marked with the numbers $2$, $3$ and $4$ respectively.\nOne card is chosen, at random.\nA second card is then chosen, at random, from the remaining two cards.\nThe sum of the numbers on the two chosen cards is calculated.\n(a) What is the probability that the sum is $3$?\n(b) Complete the table to show all the possible outcomes.\nYou may not need all the columns.\n(c) What is the probability that the sum is $7$?", [
    qIntro("x7-intro", on(abcTable([[0, 1]])), { say: "Now one more list. Try this one on your own.", after: 9 }),
    ...tracked("a sum that can't happen", [askP("x7-a", "Part (a). What is the probability that the sum is $3$?", typing(abcTable([[0, 1]])), {
      answer: [0, 6], lead: P("sum is 3"), slips: [{ v: "1÷6", say: "The two smallest cards are $2$ and $3$. What do they add up to?" }, { v: "1÷3", say: "$3$ has to be the *sum* of two cards. Can two of these cards add up to $3$?" }], other: "Can two of these cards add up to $3$?", walk: [{ say: "The two smallest cards are $2$ and $3$." }, { say: "They add up to $5$, so a sum of $3$ is impossible." }],
    })]),
    ...tracked("making the list", [abcBeat]),
    ...tracked("counting the outcomes", [askP("x7-c", "Part (c). What is the probability that the sum is $7$?", typing(abcDone()), {
      answer: [2, 6], lead: P("sum is 7"), slips: [{ v: "1÷6", say: "$B$ then $C$ and $C$ then $B$ both make $7$. Count both." }, { v: "2÷9", say: "Count the columns you filled in. The empty ones on the paper don't count." }], other: "How many of the $6$ columns have a sum of $7$?", walk: [{ say: "Find every column with a sum of $7$.", show: abcDone(7) }, { say: "Put that over the $6$ columns." }], then: abcDone(7),
    })]),
  ], { short: "One card is chosen, at random. A second card is then chosen, at random, from the remaining two cards. The sum of the two numbers is calculated.\n(a) What is the probability that the sum is $3$?\n(c) What is the probability that the sum is $7$?", shorts: { "x7-b": "One card is chosen, at random. A second card is then chosen, at random, from the remaining two cards.\n(b) Complete the table to show all the possible outcomes." } }),
  // s20_22 Q6(a)
  ...inQuestion("6 (a) Two of these cards are chosen at random.\nThey are placed next to each other to give a two-digit number.\n(i) Find the probability that the two-digit number is less than $30$.\n(ii) List all the possible two-digit numbers that are prime.\n(iii) Find the probability that the two-digit number is a multiple of $4$.", [
    qIntro("x8-intro", on(cards(DIGITS)), { say: "Here is the last one. Try it on your own.", after: 9 }),
    ...tracked("filling in the diagram", [fillGrid("x8-fill", "A grid works for this too. The first card gives the first digit. Fill in these boxes.", X8, {
      at: [5, 10, 15, 20], walk: [{ say: "The first card is $5$, so every number here starts with $5$." }, { say: "The second card is at the side. Write it after the $5$." }],
    })]),
    ...tracked("when nothing is put back", [askP("x8-i", "Part (a)(i). Find the probability of a number below $30$.", typing(grid(X8)), {
      answer: [4, 20], lead: P("less than 30"), slips: [{ v: "4÷25", say: SHADED(20) }, { v: "5÷25", say: SHADED(20) }], other: "Count every number that is less than $30$.", walk: [{ say: "A number less than $30$ has to start with $2$.", show: grid(X8, at(X8, v => v < 30)) }, { say: "Put how many there are over the $20$ boxes that can happen." }], then: grid(X8, at(X8, v => v < 30)),
    })]),
    ...tracked("prime numbers", [tapBoxes("x8-ii", "Part (a)(ii). Tap every prime number.", X8, where(X8, prime), { why: (_k, v) => `$${v}$ divides by $${smallest(v)}$, so it is not prime.`, walk: [{ say: "Even numbers are not prime, and nothing that ends in $5$ is." }, { say: "So look at the numbers that end in $3$." }], then: S => speak(S, "The prime numbers are $23$, $43$ and $53$."), wait: 3000 })]),
    ...tracked("when nothing is put back", [askP("x8-iii", "Part (a)(iii). Find the probability of a multiple of $4$.", typing(grid(X8)), {
      answer: [6, 20], lead: P("multiple of 4"), slips: [{ v: "6÷25", say: SHADED(20) }, { v: "12÷20", say: "Those are all the even numbers. Not all of them divide by $4$." }, { v: "5÷20", say: "There is one more. Try each even number in the $4$ times table." }], other: "Count the numbers that divide by $4$.", walk: [{ say: "Try each even number. $24$, $32$, $36$, $52$, $56$ and $64$ divide by $4$.", show: grid(X8, at(X8, v => v % 4 === 0)) }, { say: "Put how many there are over the $20$ boxes that can happen." }], then: grid(X8, at(X8, v => v % 4 === 0)),
    })]),
  ], { short: "(a) Two of the cards $5$, $2$, $4$, $6$ and $3$ are placed next to each other to give a two-digit number.\n(i) Find the probability that it is less than $30$.\n(ii) List all the possible numbers that are prime.\n(iii) Find the probability that it is a multiple of $4$." }),
]

// ── the check ────────────────────────────────────────────────────────────

const K1: Pairs = { id: "C", top: N6, side: ["H", "T"], titles: ["Dice", "Coin"] }, K1B: Pairs = { id: "D", top: N5, side: ["A", "B", "C"], titles: ["Number", "Letter"] }
const K2: Pairs = { id: "E", top: FOUR, side: [1, 2, 3], titles: ["First spinner", "Second spinner"], op: "+" }, K2B: Pairs = { ...K2, id: "F", op: "×" }
const K5: Pairs = { id: "G", top: [1, 3, 5], side: [2, 4, 6], titles: ["First spinner", "Second spinner"], op: "×" }, K5B: Pairs = { id: "H", top: [2, 5, 6], side: [1, 3, 4], titles: ["First spinner", "Second spinner"], op: "+" }
const K4: Pairs = { id: "I", top: N5, side: N5, titles: ["First card", "Second card"], op: "+", apart: true }, K4B: Pairs = { id: "J", top: [2, 3, 5, 7], side: [2, 3, 5, 7], titles: ["First card", "Second card"], op: "+", apart: true }
const CHECK = checkUp("c", [
  pictured("counting the results", ["A dice is thrown and a coin is tossed.", ask("c1", "How many different results are there?", typing(grid(K1)), {
    answer: 12, form: named("results"), calc: true, slips: [{ v: "8", say: "That is $6 + 2$. Each number can go with a head or with a tail." }], other: "Count the boxes in the grid.", walk: [{ say: "Each of the $6$ numbers can go with a head or a tail." }],
  })], ["A spinner has the numbers $1$ to $5$. Another spinner has the letters $A$, $B$ and $C$. Both are spun.", ask("c1-like", "One more. How many different results are there?", typing(grid(K1B)), {
    answer: 15, form: named("results"), calc: true, slips: [{ v: "8", say: "That is $5 + 3$. Each number can go with any of the $3$ letters." }], other: "Count the boxes in the grid.", walk: [{ say: "Each of the $5$ numbers can go with $3$ letters." }],
  })]),
  pictured("filling in the diagram", ["Two spinners are spun, and the two numbers are multiplied.", fillGrid("c2", "Fill in the diagram.", K5, { at: [0, 1, 2, 3, 4, 5, 6, 7, 8] })], ["Two spinners are spun, and the two numbers are added.", fillGrid("c2-like", "One more. Fill in the diagram.", K5B, { at: [0, 1, 2, 3, 4, 5, 6, 7, 8] })]),
  pictured("counting the boxes", ["Two spinners are spun, and the two numbers are added.", askP("c3", "What is the probability that the total is $5$?", typing(grid(K2)), {
    answer: [3, 12], lead: P("total 5"), slips: [{ v: "1÷6", say: NOT_EQUAL }, { v: "3÷7", say: "There are $4 \\times 3 = 12$ boxes." }], other: "Count the boxes with a $5$, out of all the boxes.", walk: [{ say: "Find every $5$ in the grid.", show: grid(K2, at(K2, v => v === 5)) }], then: grid(K2, at(K2, v => v === 5)),
  })], ["Two spinners are spun, and the two numbers are multiplied.", askP("c3-like", "One more. What is the probability that the answer is $4$?", typing(grid(K2B)), {
    answer: [2, 12], lead: P("4"), slips: [{ v: "1÷12", say: "$4$ is in more than one box." }], other: "Count the boxes with a $4$, out of all the boxes.", walk: [{ say: "Find every $4$ in the grid.", show: grid(K2B, at(K2B, v => v === 4)) }], then: grid(K2B, at(K2B, v => v === 4)),
  })]),
  pictured("“less than” and “at least”", ["Two dice are thrown, and the two numbers are added.", askP("c4", "What is the probability that the total is less than $5$?", typing(grid(SUMS)), {
    answer: [6, 36], lead: P("less than 5"), slips: [{ v: "10÷36", say: "Less than $5$ does not count the $5$s." }, { v: "3÷11", say: NOT_EQUAL }], other: "Count every box with $2$, $3$ or $4$ in it.", walk: [{ say: "Less than $5$ means $2$, $3$ or $4$.", show: grid(SUMS, at(SUMS, v => v < 5)) }], then: grid(SUMS, at(SUMS, v => v < 5)),
  })], ["Two dice are thrown, and the two numbers are added.", askP("c4-like", "One more. What is the probability that the total is at least $9$?", typing(grid(SUMS)), {
    answer: [10, 36], lead: P("at least 9"), slips: [{ v: "6÷36", say: "At least $9$ means $9$ or more. Count the $9$s too." }, { v: "4÷11", say: NOT_EQUAL }], other: "Count every box with $9$ or more in it.", walk: [{ say: "At least $9$ means $9$ or more.", show: grid(SUMS, at(SUMS, v => v >= 9)) }], then: grid(SUMS, at(SUMS, v => v >= 9)),
  })]),
  pictured("when nothing is put back", ["Five cards have the numbers $1$ to $5$. Two are taken, and the first is not put back. The numbers are added.", askP("c5", "What is the probability that the total is $6$?", typing(grid(K4)), {
    answer: [4, 20], lead: P("total 6"), slips: [{ v: "4÷25", say: SHADED(20) }, { v: "5÷25", say: "$3$ and $3$ can't happen, because there is only one $3$." }, { v: "2÷20", say: "$1$ then $5$ and $5$ then $1$ are two boxes. Count both." }], other: "Count the boxes with a $6$, out of the ones that can happen.", walk: [{ say: "Find every $6$ in the grid.", show: grid(K4, at(K4, v => v === 6)) }, { say: "$20$ boxes are not shaded." }], then: grid(K4, at(K4, v => v === 6)),
  })], ["Four cards have the numbers $2$, $3$, $5$ and $7$. Two are taken, and the first is not put back. The numbers are added.", askP("c5-like", "One more. What is the probability that the total is $10$?", typing(grid(K4B)), {
    answer: [2, 12], lead: P("total 10"), slips: [{ v: "2÷16", say: SHADED(12) }, { v: "3÷16", say: "$5$ and $5$ can't happen, because there is only one $5$." }, { v: "1÷12", say: "$3$ then $7$ and $7$ then $3$ are two boxes. Count both." }], other: "Count the boxes with a $10$, out of the ones that can happen.", walk: [{ say: "Find every $10$ in the grid.", show: grid(K4B, at(K4B, v => v === 10)) }, { say: "$12$ boxes are not shaded." }], then: grid(K4B, at(K4B, v => v === 10)),
  })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a possibility diagram has one box for each result.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Put the first thing along the top and the second down the side.",
          "Count the boxes you want, and put that over all the boxes.",
          "Count boxes, not totals. The totals are not equally likely.",
          "If the first one is not put back, the same one can't come twice.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...COINS, ...GRID, ...TWO_DICE, ...APART, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["t-guess", "Two coins"],
  ["g-grid", "The grid"],
  ["d-roll", "Two dice"],
  ["n-take", "Not put back"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
