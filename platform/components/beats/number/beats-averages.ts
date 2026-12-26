/**
 * Mean, median, mode and range (9.3, the fourth lesson of Unit 9), on the
 * number board with the people and lists of numbers.
 *
 * Five friends have different numbers of sweets, and the student moves them
 * until everyone has the same: that is the mean, before any rule. Then the
 * rule, a mean that isn't whole, a zero that still counts, and back from a
 * mean to the total. For the median seven students stand in order, and the
 * student crosses off one from each end. The mode is the tallest pile, the
 * range is how far it is from one end to the other. Last, one very big number
 * moves the mean but not the median.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): w24_11 Q3 → −1, −2 [3]; s19_12 Q3 → 85, −5 [3]; s23_12 Q4(b) →
 * −1, 12 [2]; s17_12 Q10 → 187 and 90 [3]; w23_12 Q13 → 51 [2]; w20_11
 * Q10(b) → 63 [2]; w23_12 Q4 → 13, 3 [2]; s24_12 Q3 → 11, 11, 12, 20, 21
 * [3]; w21_12 Q13 → 10, 10, 10, 15, 40 [3].
 *
 * Colours: people and sweets blue; the mean pink, the median orange; what is
 * looked at or pulled yellow; right answers green.
 */

import { applyParts } from "../chapter"
import { atom, frac, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, ORANGE, PINK, isCompact, resetBeat } from "./scene"
import { type Beat, type Walk, ask, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { type PBox, type PLab, people } from "./people"
import { type AxisMark, type Lined, fromEnds, heap, lineUp, lined, middleOf, onScale, ownOrder, piles, pilesNow, share } from "./lineup"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { keys, pic, pullBars, speak, still, tapOn } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const M = (v: number | string) => String(v).replace("-", "−")
const eqBox = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box])
const plus = (ns: number[]) => ns.map((v, i) => (i && v < 0 ? `(${v})` : String(v))).join(" + ")

// ── lists and their averages ─────────────────────────────────────────────

/** A printed list with a line to type under it. */
const listed = (items: number[], o: { per?: number; small?: number; w?: number } = {}): Lined => ({ items, w: o.w ?? (items.some(v => String(v).length > 3) ? 2.3 : 1.7), per: o.per })
const showList = (D: Lined) => (S: Scene) => { lined(S, D, D.items.map(() => null), { alone: true }) }
/** On a phone a long list goes on two lines. */
const onTwo = (D: Lined) => (S: Scene): Lined => (isCompact(S) && D.items.length > 8 ? { ...D, per: Math.ceil(D.items.length / 2) } : D)

/** What goes wrong with a mean: the total left as it is, only the last number divided, the zeros not counted. */
const meanSlips = (ns: number[]) => {
  const t = sum(ns), n = ns.length, none = ns.filter(v => v === 0).length, last = ns.slice(0, -1).reduce((a, b) => a + b, 0) + ns[n - 1] / n
  const out = [{ v: M(t), say: `$${t}$ is the total. Now divide it by how many numbers there are.` }, { v: M(Number(last.toFixed(4))), say: "Your calculator only divided the last number. Find the total first, then divide." }]
  if (none) out.push({ v: M(Number((t / (n - none)).toFixed(2))), say: `The $0$ counts too, so there are $${n}$ numbers.` }, { v: M(Number((t / (n - none)).toFixed(3))), say: `The $0$ counts too, so there are $${n}$ numbers.` })
  return out
}
const meanWalk = (ns: number[]): Walk => [{ say: "First add all the numbers." }, { say: `The total is $${sum(ns)}$. There are $${ns.length}$ numbers.` }, { say: `Work out $${sum(ns)} \\div ${ns.length}$.` }]
const askMean = (id: string, say: string, ns: number[], o: { board?: (S: Scene) => void; then?: (S: Scene) => void; wait?: number; walk?: Walk } = {}) => ask(id, say, S => { keys(S); (o.board ?? showList(listed(ns)))(S) }, {
  answer: sum(ns) / ns.length, calc: true, neg: ns.some(v => v < 0), form: eqBox("mean"), slips: meanSlips(ns), other: "Add all the numbers, then divide by how many there are.", walk: o.walk ?? meanWalk(ns), then: o.then, wait: o.wait,
})
/** Halfway between the two in the middle. */
const askHalf = (id: string, say: string, D: Lined, o: { then?: (S: Scene) => void; wait?: number } = {}) => {
  const s = [...D.items].sort((a, b) => a - b), a = s[s.length / 2 - 1], b = s[s.length / 2]
  return ask(id, say, S => { keys(S); middleOf(S, D) }, {
    answer: (a + b) / 2, calc: true, neg: a < 0, form: eqBox("median"),
    slips: [{ v: M(a), say: `$${b}$ is in the middle too. Go halfway between them.` }, { v: M(b), say: `$${a}$ is in the middle too. Go halfway between them.` }, { v: M(a + b), say: "That is the two added together. Now halve it." }, { v: M(Number((a + b / 2).toFixed(3))), say: "Your calculator only halved the last number. Add them first, then halve." }],
    other: `Find the number halfway between $${a}$ and $${b}$.`,
    walk: [{ say: `Add the two in the middle. $${a} + ${b < 0 ? `(${b})` : b} = ${a + b}$.` }, { say: `Then halve it. Work out $${a + b} \\div 2$.` }],
    then: o.then, wait: o.wait,
  })
}
/** The median of a list that is still out of order: the student can put it in order by tapping. */
const askMedian = (id: string, say: string, D: Lined) => {
  const s = [...D.items].sort((a, b) => a - b), n = s.length, m = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2
  const raw = n % 2 ? D.items[(n - 1) / 2] : (D.items[n / 2 - 1] + D.items[n / 2]) / 2
  return ask(id, say, S => { keys(S); ownOrder(S, onTwo(D)(S)) }, {
    answer: m, calc: true, neg: s[0] < 0, form: eqBox("median"),
    slips: [
      ...(raw !== m ? [{ v: M(raw), say: "That is the middle of the list as it is printed. Put the numbers in order first." }] : []),
      ...(n % 2 ? [] : [{ v: M(s[n / 2 - 1]), say: `There are $${n}$ numbers, so two of them are in the middle. Go halfway between them.` }, { v: M(s[n / 2]), say: `There are $${n}$ numbers, so two of them are in the middle. Go halfway between them.` }, { v: M(s[n / 2 - 1] + s[n / 2]), say: "That is the two in the middle added together. Now halve it." }]),
      { v: M(Number((sum(s) / n).toFixed(3))), say: "That is the mean. The median is the middle one." },
    ],
    other: "Put the numbers in order, then cross off one from each end until you reach the middle.",
    walk: [{ say: "Tap the numbers in order, the lowest first." }, { say: "Then cross off one from each end, until you reach the middle." }, { say: n % 2 ? `There are $${n}$ numbers, so $${(n - 1) / 2}$ are below the middle one.` : `Two are left, $${s[n / 2 - 1]}$ and $${s[n / 2]}$. Go halfway between them.` }],
    then: S => { still(S); middleOf(S, onTwo(D)(S)) },
  })
}
/** Highest take away lowest. */
const askRange = (id: string, say: string, ns: number[], o: { board?: (S: Scene) => void; then?: (S: Scene) => void; wait?: number } = {}) => {
  const hi = Math.max(...ns), lo = Math.min(...ns)
  return ask(id, say, S => { keys(S); (o.board ?? showList(listed(ns)))(S) }, {
    answer: hi - lo, calc: true, neg: lo < 0, form: eqBox("range"),
    slips: [
      ...(lo < 0 && hi > 0 ? [{ v: M(hi + lo), say: `From $${lo}$ up to $0$ is $${-lo}$. Then it is $${hi}$ more up to $${hi}$.` }] : [{ v: M(hi + lo), say: "Take the lowest away from the highest. Don't add them." }]),
      { v: M(lo - hi), say: "Start with the highest, then take away the lowest." }, { v: M(hi), say: `$${hi}$ is the highest. How far is it above the lowest?` },
    ],
    other: "Find the highest and the lowest. How far apart are they?",
    walk: [{ say: `The highest is $${hi}$, and the lowest is $${lo}$.` }, { say: `Work out $${hi} - ${lo < 0 ? `(${lo})` : lo}$.` }],
    then: o.then, wait: o.wait,
  })
}

// ── 1. Sharing equally ───────────────────────────────────────────────────

const SWEETS = [7, 2, 4, 1, 6], FRIENDS = ["Ali", "Sara", "Omar", "Zara", "Bilal"]
const asTheyWere = (S: Scene) => piles(S, heap(SWEETS), { names: FRIENDS })
const levelled = (S: Scene) => { const H = pilesNow(S, SWEETS); return H.every(h => h.length === 4) ? H : heap([4, 4, 4, 4, 4]) }
const MARKS4 = [12, 15, 9, 14], GOALS = [5, 0, 3, 8]

const MEAN: Beat[] = [
  watch("mn-piles", "Five friends have some sweets.", S => { pic(S); asTheyWere(S) }, 3.6),
  share("mn-share", "Share them so that everyone has the same. Move one sweet at a time.", {
    ns: SWEETS, names: FRIENDS, then: (S, H) => { piles(S, H, { names: FRIENDS, level: 4, dur: 0.35 }); speak(S, "Now everyone has $4$ sweets.") }, wait: 3600,
  }),
  watch("mn-name", "$4$ is called the *mean* of these numbers. It is what each friend has when they share equally.", S => { pic(S); piles(S, levelled(S), { names: FRIENDS, level: 4 }) }, 6),
  ask("mn-total", "Here are the sweets as they were. How many are there altogether?", S => { keys(S); asTheyWere(S) }, {
    answer: 20, calc: true, form: eqBox("total"), slips: [{ v: "5", say: "That is how many friends there are. Add up the sweets." }], other: "Add the five numbers.",
    walk: [{ say: "Work out $7 + 2 + 4 + 1 + 6$." }],
  }),
  ask("mn-each", "$5$ friends share the $20$ sweets equally. How many does each one get?", S => { keys(S); asTheyWere(S) }, {
    answer: 4, calc: true, form: eqBox("each friend"), slips: [{ v: "100", say: "They share the sweets out, so divide." }, { v: "0.25", say: "That is the wrong way round. Divide $20$ by $5$." }],
    walk: [{ say: "Work out $20 \\div 5$." }], then: S => piles(S, levelled(S), { names: FRIENDS, level: 4 }),
  }),
  watch("mn-rule", "So to find the *mean*, add all the numbers, then divide by how many there are.", S => {
    pic(S)
    room(S, false, 2.4)
    piles(S, levelled(S), { names: FRIENDS, level: 4, count: false })
    S.eqFn = () => row([atom("ml", words("mean")), op("me", "="), frac("mf", atom("mt", "7 + 2 + 4 + 1 + 6"), atom("mn", "5")), op("me2", "="), atom("ma", "4")])
  }, 6.4),
  askMean("mn-dec", "These are the marks of four students. What is the mean?", MARKS4, { then: S => speak(S, "The mean doesn't have to be a whole number."), wait: 4000 }),
  askMean("mn-zero", "Four players scored $5$, $0$, $3$ and $8$ goals. What is the mean?", GOALS, {
    board: S => piles(S, heap(GOALS), { names: ["$5$", "$0$", "$3$", "$8$"], count: false }), then: S => piles(S, heap([4, 4, 4, 4]), { names: ["$5$", "$0$", "$3$", "$8$"], count: false, level: 4 }),
  }),
]

// ── 2. Back from the mean to the total ───────────────────────────────────

const LEVEL6 = heap([6, 6, 6, 6]), THREE = heap([5, 9, 3])
const BACK: Beat[] = [
  ask("bk-total", "The mean of four numbers is $6$. What do the four numbers add up to?", S => { keys(S); piles(S, LEVEL6, { names: ["$?$", "$?$", "$?$", "$?$"], count: false, level: 6, high: 9 }) }, {
    answer: 24, calc: true, form: eqBox("total"), slips: [{ v: "10", say: "It is like four piles with $6$ in each. How many is that?" }, { v: "1.5", say: "$6$ is what each one gets after sharing. Go back to the total." }], other: "It is like four piles with $6$ in each.",
    walk: [{ say: "If they were all the same, each number would be $6$." }, { say: "Four of them make $4 \\times 6$." }],
    then: S => speak(S, "The mean times how many there are gives the total."), wait: 4600,
  }),
  ask("bk-missing", "Three of them are $5$, $9$ and $3$. What is the fourth number?", S => { keys(S); piles(S, [...THREE, []], { names: ["$5$", "$9$", "$3$", "$?$"], count: false, level: 6, high: 9, lit: 3 }) }, {
    answer: 7, calc: true, form: eqBox("fourth number"),
    slips: [{ v: "17", say: "That is the three we know. All four add up to $24$." }, { v: "6", say: "$6$ is the mean. All four numbers have to add up to $24$." }, { v: "41", say: "Take the three we know away from $24$." }],
    other: "All four add up to $24$. How much do the three we know make?",
    walk: [{ say: "All four numbers add up to $24$." }, { say: "The three we know make $5 + 9 + 3 = 17$." }, { say: "Work out $24 - 17$." }],
    then: S => piles(S, [...THREE, Array.from({ length: 7 }, (_, k) => `s${17 + k}`)], { names: ["$5$", "$9$", "$3$", "$7$"], count: false, level: 6, high: 9 }),
  }),
]

// ── 3. The one in the middle ─────────────────────────────────────────────

const SEVEN: Lined = { items: [8, 3, 6, 10, 4, 9, 5], move: true }, EIGHT: Lined = { items: [8, 3, 6, 10, 4, 9, 5, 7], move: true }
const TWO12: Lined = { items: [5, 9, 12, 18, 20, 31], given: true }
const MEDIAN: Beat[] = [
  watch("md-marks", "Here are seven students. The number on each one is their mark.", S => { pic(S); lined(S, SEVEN, SEVEN.items.map(() => null)) }, 5),
  lineUp("md-line", "Put them in order. Tap the lowest mark first, then the next one.", SEVEN),
  fromEnds("md-cross", "Now cross off one from each end. Keep going until one is left.", SEVEN),
  watch("md-name", "The student in the middle has $6$ marks. This is called the *median*.", S => { pic(S); middleOf(S, SEVEN) }, 5.2),
  watch("md-why", "Out of order, the middle one is $10$, the highest mark. So always put them in order first.", S => {
    pic(S)
    lined(S, SEVEN, SEVEN.items.map(() => null), { ring: [3] })
  }, 7),
  fromEnds("md-even", "One more student joins, with $7$ marks. Cross off from both ends again.", EIGHT, { then: S => speak(S, "This time, two are left in the middle."), wait: 4000 }),
  askHalf("md-half", "The median is halfway between $6$ and $7$. What is it?", EIGHT),
  askHalf("md-half2", "Here $12$ and $18$ are in the middle. What is the median?", TWO12),
]

// ── 4. The one that comes most often, and how spread out they are ────────

const BRO = [2, 4, 2, 1, 1], SHOES = [4, 7, 2, 7, 9, 2, 7, 5]
/** Ten students stand over how many brothers they have; or over the colour they like. */
const over = (ns: number[], names: string[], o: { cols?: string[]; lit?: number; tap?: boolean; want?: string } = {}) => (S: Scene) => {
  const W = 1.9
  people(S, {
    view: [0, ns.length * W, 0, 5.4], r: 0.42,
    boxes: ns.map((_, i): PBox => ({ id: `v${i}`, x0: i * W + 0.25, x1: (i + 1) * W - 0.25, y0: 0, y1: Math.max(1.2, ns[i] + 0.1), fill: o.lit === i ? 0.16 : 0.02, edge: false, name: names[i], lit: o.lit === i, col: o.cols?.[i] ?? BLUE })),
    dots: ns.flatMap((n, i) => Array.from({ length: n }, (_, j) => ({ id: `q${sum(ns.slice(0, i)) + j}`, at: [(i + 0.5) * W, j + 0.55] as Vec, col: o.cols?.[i] ?? BLUE, wait: 0.2 + (sum(ns.slice(0, i)) + j) * 0.05 }))),
    lines: [{ id: "base", a: [0, 0], b: [ns.length * W, 0] }],
    tap: o.tap ? "box" : undefined, want: o.want ? `box:${o.want}` : undefined,
  })
}
const BNAMES = ["$0$", "$1$", "$2$", "$3$", "$4$"], CNAMES = ["Red", "Blue", "White"], COLOURS = [3, 5, 2]
const LADDER = [3, 4, 5, 6, 8, 9, 10], TEMPS = [-4, 2, 7, 0, -1]
const marksOn = (o: { ends?: [number, number, string]; lit?: number[] } = {}) => (S: Scene) => onScale(S, { vals: LADDER.map((v, i) => ({ id: `m${i}`, v, lit: o.lit?.includes(v) })), lo: 0, hi: 12, every: 2, unit: 1, ends: o.ends, name: "Marks" })
const tempsOn = (o: { ends?: [number, number, string] } = {}) => (S: Scene) => onScale(S, { vals: TEMPS.map((v, i) => ({ id: `t${i}`, v })), lo: -6, hi: 8, every: 2, unit: 1.1, ends: o.ends, name: "Temperature, °C" })

const MODE: Beat[] = [
  tapOn("mo-tap", "How many brothers do these students have? Tap the number that comes most often.", S => { pic(S); over(BRO, BNAMES, { tap: true, want: "v1" })(S) }, {
    check: (_S, k) => k === "v1" || "Look for the tallest pile. That is the most students.",
    then: S => { over(BRO, BNAMES, { lit: 1 })(S); speak(S, "$1$ comes most often. This is called the *mode*.") }, wait: 4600,
  }),
  ask("mo-list", "What is the mode of these numbers?", S => { keys(S); showList(listed(SHOES))(S) }, {
    answer: 7, form: eqBox("mode"),
    slips: [{ v: "3", say: "That is how many times $7$ comes. The mode is the number itself." }, { v: "9", say: "$9$ is the highest. Which number comes most often?" }, { v: "2", say: "$2$ comes twice. Does another number come more often?" }, { v: "5.375", say: "That is the mean. The mode is the one that comes most often." }],
    other: "Which number comes most often?", walk: [{ say: "$2$ comes twice. Which number comes three times?" }],
  }),
  tapOn("mo-word", "The mode can be a word too. Tap the colour that is the mode.", S => { pic(S); over(COLOURS, CNAMES, { cols: [PINK, BLUE, CHALK], tap: true, want: "v1" })(S) }, {
    check: (_S, k) => k === "v1" || "Which colour did the most students choose?",
    then: S => { over(COLOURS, CNAMES, { cols: [PINK, BLUE, CHALK], lit: 1 })(S); speak(S, "The mode is blue. It isn't $5$, because $5$ is how many chose it.") }, wait: 4800,
  }),
  pickBeat("mo-none", "What is the mode of these four numbers?", S => { pic(S); showList(listed([3, 8, 5, 1]))(S) }, {
    options: ["$8$", "$0$", "There is no mode"], answer: 2, notes: { 0: "$8$ is the highest, but it only comes once.", 1: "$0$ isn't one of the numbers." },
    rightNote: "Every number comes once, so there is no mode.", after: 4000,
  }),
  askRange("ra-far", "How far is it from the lowest mark to the highest mark?", LADDER, {
    board: marksOn({ lit: [3, 10] }), then: S => { marksOn({ lit: [3, 10], ends: [3, 10, "7"] })(S); speak(S, "This is called the *range*. It shows how spread out the marks are.") }, wait: 5200,
  }),
  askRange("ra-neg", "These are the temperatures on five days. What is the range?", TEMPS, { board: tempsOn(), then: tempsOn({ ends: [-4, 7, "11"] }) }),
]

// ── 5. Which average? ────────────────────────────────────────────────────

const PAY = [20, 30, 40, 50], unitOf = (S: Scene) => (isCompact(S) ? 16 : 11), pullR = (S: Scene) => (isCompact(S) ? 0.29 : 0.42)
const pay = (top: number, o: { grip?: boolean } = {}) => (S: Scene) => {
  const all = [...PAY, top], mean = sum(all) / 5
  const marks: AxisMark[] = [{ id: "mean", v: mean, name: `mean $${mean}$`, col: PINK }, { id: "median", v: 40, name: "median $40$", col: ORANGE, up: true }]
  onScale(S, { vals: all.map((v, i) => ({ id: `p${i}`, v })), lo: 0, hi: 160, every: 20, unit: unitOf(S), r: pullR(S), marks, more: o.grip ? { grip: { at: [top / unitOf(S), pullR(S) + 0.08], axis: "x", lo: 60 / unitOf(S), hi: 160 / unitOf(S), snap: 10 / unitOf(S) } } : undefined })
}
/** The last dot pulled along the scale: the mean moves with it, live. */
const pullPay = (id: string, say: string): Beat => {
  const b = pullBars(id, say, pic, { want: [160], draw: () => {}, why: () => "" })
  return {
    ...b,
    enter: S => {
      pic(S)
      const put = (S2: Scene, v: number, live: boolean) => {
        pay(v, { grip: live })(S2)
        const P = S2.people!
        P.want = live ? `grip:${160 / unitOf(S2)}` : undefined
        P.onGrip = (S3, g, done) => {
          const to = Math.round((g * unitOf(S3)) / 10) * 10
          if (S3.got.has("dragged")) return
          if (done && to >= 150) { S3.got.add("dragged"); S3.flashGood = 1; put(S3, 160, false); still(S3); speak(S3, "The mean went up from $40$ to $60$. The median is still $40$."); return }
          put(S3, to, true)
        }
      }
      put(S, 60, true)
      look(S)
    },
    advanceAfter: 5000,
  }
}
const WHICH: Beat[] = [
  watch("wh-pay", "Five people work in a shop. The dots show their pay, in thousands of rupees.", S => { pic(S); pay(60)(S) }, 5.6),
  pullPay("wh-pull", "The last person gets a much better job. Pull that dot to $160$, and watch the mean."),
  pickBeat("wh-pick", "Four of them earn less than $60$. Which average is closer to most of them?", S => { pic(S); pay(160)(S) }, {
    options: ["The mean", "The median"], answer: 1, notes: { 0: "The mean is $60$, but four of the five people earn $50$ or less." },
    rightNote: "One very big number pulls the mean up. It hardly changes the median.", after: 4800,
  }),
  pickBeat("wh-word", "Ten students choose their favourite colour. Which average can you find?", S => { pic(S); over(COLOURS, CNAMES, { cols: [PINK, BLUE, CHALK] })(S) }, {
    options: ["Mean", "Median", "Mode"], answer: 2, notes: { 0: "You can't add colours together.", 1: "Colours don't go in order from low to high." },
    rightNote: "You can't add colours or put them in order, but you can see which comes most often.", after: 5000,
  }),
]

// ── 6. Exam questions ────────────────────────────────────────────────────

const X1 = "3 Here are eight integers.\nFind\n(a) the mode\n(b) the median."
const INTS: Lined = { items: [-1, -5, -1, -3, -3, 2, -1, -7], w: 1.9 }
const X2 = "3 The height of water, in cm, in a river is recorded every week for $10$ weeks.\nThe heights of the water, compared with its normal level, are listed below.\n(a) Work out the range.\n(b) Calculate the mean."
const RIVER = [-45, -30, -35, 0, 5, -10, -20, 40, 20, 25], RIVERL: Lined = { items: RIVER, w: 2 }
const riverList = (o: { ring?: number[] } = {}) => (S: Scene) => lined(S, onTwo(RIVERL)(S), RIVER.map(() => null), { alone: true, ring: o.ring })
const X3 = "4 (b) Shazia records the temperature, in °C, at $6$ am every day for one week.\n(i) Find the median.\n(ii) Find the range."
const WEEK: Lined = { items: [5, 2, -1, -7, -2, 5, -5], w: 1.8 }
const X4 = "10 (a) Here are the masses, in grams, of $8$ apples.\nFind the median mass."
const APPLES: Lined = { items: [189, 175, 185, 192, 202, 161, 174, 196], w: 2 }
const X5 = "13 A list of eight numbers has a mean of $12$.\nThe first five numbers have a mean of $9$.\nFind the sum of the three remaining numbers."
const X6 = "10 (b) A bag contains $5$ carrots.\nThe mean mass of the carrots is $60$ g.\nAnother carrot is added to the bag.\nThe mean mass of the $6$ carrots is $65$ g.\nWork out the mass of the carrot added to the bag."
const X7 = "10 (b) In the football team\n• the $2$ tallest players have a mean mass of $75$ kg\n• the $8$ shortest players have a mean mass of $60$ kg.\nCalculate the mean mass of these $10$ players."
const X8 = "4 Sonu records the temperature, in °C, at midnight every day for $12$ days.\nHere are the results in order, starting with the coldest.\n(a) Find the range of the temperatures.\n(b) The median temperature is $1$ °C.\nFind the value of $T$."
const X9 = "3 Olga writes a list of five numbers.\nThe median of the numbers is $12$.\nThe mode of the numbers is $11$.\nThe range of the numbers is $10$.\nThe sum of the numbers is $75$.\nFind the five numbers in Olga's list."
const X10 = "13 The mean of five numbers is $17$.\nThe numbers are listed in order of size, starting with the smallest.\nThe three smallest numbers are equal.\nThe middle three numbers add to $35$.\nThe largest number is four times the smallest number.\nList the five numbers in order of size."

/** Numbers we don't know, as squares in groups: how many are in each group, and what is written under it. */
const groups = (gs: { n: number; col: string; name: string; tex?: string }[], o: { over?: string; each?: number } = {}) => (S: Scene) => {
  const labs: PLab[] = [], boxes: PBox[] = [], gap = 0.6
  let x = 0
  gs.forEach((g, j) => {
    for (let i = 0; i < g.n; i++) boxes.push({ id: `g${j}-${i}`, x0: x + i + 0.06, x1: x + i + 0.94, y0: 0, y1: 0.88, col: g.col, fill: 0.2 })
    labs.push({ id: `g${j}`, at: [x + g.n / 2, -0.75], tex: g.name, phrase: true, col: g.col, size: 0.95 })
    x += g.n + gap
  })
  x -= gap
  people(S, { view: [Math.min(0, x / 2 - 2.6), Math.max(x, x / 2 + 2.6), -1.3, 2.1], r: 0.5, boxes, lines: o.over ? [{ id: "ov", a: [0.05, 1.2], b: [x - 0.05, 1.2], col: CHALK, w: 1.6, heads: "both" }] : [], labs: [...labs, ...(o.over ? [{ id: "ov", at: [x / 2, 1.7] as Vec, tex: o.over, phrase: true, size: 0.95 }] : [])] })
}
/** The total of a group, from its mean. */
const totalOf = (id: string, say: string, board: (S: Scene) => void, n: number, mean: number, lead = "total") => ask(id, say, S => { keys(S); board(S) }, {
  answer: n * mean, calc: true, form: eqBox(lead), slips: [{ v: M(n + mean), say: `It is like $${n}$ of them with $${mean}$ each, so multiply.` }, { v: M(Number((mean / n).toFixed(3))), say: `It is like $${n}$ of them with $${mean}$ each, so multiply.` }],
  other: "The mean times how many there are gives the total.", walk: [{ say: `If they were all the same, each one would be $${mean}$.` }, { say: `There are $${n}$ of them. Work out $${n} \\times ${mean}$.` }],
})
const EIGHTN = (sums: [string, string]) => groups([{ n: 5, col: BLUE, name: sums[0] }, { n: 3, col: PINK, name: sums[1] }], { over: "mean $12$" })
const CARROT = groups([{ n: 5, col: BLUE, name: "mean $60$ g" }, { n: 1, col: PINK, name: "?" }], { over: "mean $65$ g" })
const TEAM = groups([{ n: 2, col: PINK, name: "mean $75$ kg" }, { n: 8, col: BLUE, name: "mean $60$ kg" }])
/** One more joins a group and the mean changes: how much is the new one? */
const joined = (id: string, say: string, board: (S: Scene) => void, n: number, was: number, now: number) => ask(id, say, S => { keys(S); board(S) }, {
  answer: (n + 1) * now - n * was, calc: true, form: eqBox("new one"),
  slips: [{ v: M(now - was), say: "That is how much the mean went up. How much did the total go up?" }, { v: M((n + 1) * now), say: `That is all $${n + 1}$ together. Take away the first $${n}$.` }, { v: M(n * was), say: `That is the first $${n}$ together. Now find all $${n + 1}$ together.` }, { v: M(now), say: "That is the new mean. Use the two totals." }],
  other: "Find the total before and the total after. How much did it go up?",
  walk: [{ say: `Before, the total was $${n} \\times ${was} = ${n * was}$.` }, { say: `After, the total is $${n + 1} \\times ${now} = ${(n + 1) * now}$.` }, { say: "How much did the total go up?" }],
})
/** Two groups put together: the mean of all of them. */
const together = (id: string, say: string, board: (S: Scene) => void, a: [number, number], b: [number, number]) => ask(id, say, S => { keys(S); board(S) }, {
  answer: (a[0] * a[1] + b[0] * b[1]) / (a[0] + b[0]), calc: true, form: eqBox("mean"),
  slips: [{ v: M((a[1] + b[1]) / 2), say: `The two groups aren't the same size. Find the total of each group first.` }, { v: M(a[0] * a[1] + b[0] * b[1]), say: `That is the total. Now divide it by all $${a[0] + b[0]}$ of them.` }, { v: M((a[0] * a[1] + b[0] * b[1]) / 2), say: `Divide by how many people there are, not by how many groups.` }],
  other: "Find the total of each group, add them, then divide by how many there are altogether.",
  walk: [{ say: `The first group has a total of $${a[0]} \\times ${a[1]} = ${a[0] * a[1]}$.` }, { say: `The second group has $${b[0]} \\times ${b[1]} = ${b[0] * b[1]}$.` }, { say: `Add them, then divide by $${a[0] + b[0]}$.` }],
})
/** Twelve temperatures, one of them T, with the two in the middle ringed. */
const SONU = [-6, -5, -3, -2, -1, -1, null, 5, 5, 6, 6, 7]
const sonu = (o: { tap?: boolean; ring?: number[]; T?: number } = {}) => (S: Scene) => {
  const per = isCompact(S) ? 6 : 12, rows = 12 / per, w = 1.7
  people(S, {
    view: [0, per * w, 0, rows * 1.15], r: 0.5, tap: o.tap ? "dot" : undefined, want: o.tap ? "dot:e5" : undefined,
    dots: SONU.map((v, i) => ({ id: `e${i}`, at: [((i % per) + 0.5) * w, (rows - Math.floor(i / per) - 0.5) * 1.15] as Vec, tex: v === null ? (o.T === undefined ? "T" : String(o.T)) : String(v), col: v === null ? PINK : CHALK, bare: true, wide: w * 0.94, ring: o.ring?.includes(i) ? "#fff067" : undefined })),
  })
}
/** Five places for five numbers. */
const places = (vals: (number | null)[], o: { tap?: boolean; want?: string; lit?: number[] } = {}) => (S: Scene) => people(S, {
  view: [0, 8, 0, 1.4], r: 0.5, tap: o.tap ? "box" : undefined, want: o.want ? `box:${o.want}` : undefined,
  boxes: vals.map((v, i): PBox => ({ id: `h${i}`, x0: i * 1.6 + 0.12, x1: i * 1.6 + 1.48, y0: 0, y1: 1.2, col: v === null ? "#888780" : BLUE, fill: v === null ? 0.05 : 0.16, tex: v === null ? undefined : String(v), texAt: "in", texCol: CHALK, lit: o.lit?.includes(i) })),
})
/** Five numbers typed in order: every line of the question is checked, and the first one that fails is named. */
const five = (id: string, say: string, want: number[], rules: [string, (v: number[]) => boolean][], walk: Walk) => askBoxes(id, say, keys, {
  n: 5, shape: "split", typed: want.join("\n"), answer: want[0], form: S => row([0, 1, 2, 3, 4].flatMap(i => (i ? [op(`c${i}`, ","), multiBox(S, i)] : [multiBox(S, i)])), 0.1),
  check: (_S, v) => {
    if (v.join() === want.join()) return { v: "right" }
    const bad = rules.find(([, ok]) => !ok(v))
    return { v: "wrong", say: bad ? bad[0] : "Check each line of the question again." }
  },
  walk,
})

const EXAM: Beat[] = [
  // w24_11 Q3
  ...inQuestion(X1, [
    qIntro("x1-intro", S => { pic(S); lined(S, INTS, INTS.items.map(() => null)) }),
    ask("x1-mode", "Let's do this one together. Which number comes most often?", S => { keys(S); lined(S, INTS, INTS.items.map(() => null)) }, {
      answer: -1, neg: true, form: eqBox("mode"), slips: [{ v: "3", say: "That is how many times $-1$ comes. The mode is the number itself." }, { v: "1", say: "Look at the sign again." }, { v: M(-3), say: "$-3$ comes twice. Does another number come more often?" }],
      other: "Count how many times each number comes.", walk: [{ say: "$-3$ comes twice. Which one comes three times?" }],
    }),
    lineUp("x1-line", "For the median, put them in order. Tap the lowest one first.", INTS, { walk: [{ say: "The lowest number is the one furthest below zero." }] }),
    fromEnds("x1-cross", "Now cross off one from each end.", INTS),
    askHalf("x1-half", "What is halfway between $-3$ and $-1$?", INTS),
  ]),
  // s19_12 Q3
  ...inQuestion(X2, [
    qIntro("x2-intro", S => { pic(S); riverList()(S) }, { say: "We'll do this one together too.", after: 5.4 }),
    tapOn("x2-ends", "Tap the highest number and the lowest number.", S => { pic(S); riverList()(S); S.people!.tap = "dot"; S.people!.want = "dot:it7" }, {
      need: 2, check: (_S, k) => k === "it0" || k === "it7" || (RIVER[Number(k.slice(2))] < 0 ? "There is one further below zero than that." : "There is one higher than that."),
      each: (S, f) => { riverList({ ring: f.map(k => Number(k.slice(2))) })(S); S.people!.tap = "dot"; S.people!.want = "dot:it0"; for (const k of f) { const d = S.people!.dots.find(q => q.id === k); if (d) d.ring = "#fff067" } },
    }),
    askRange("x2-range", "How far is it from $-45$ up to $40$?", RIVER, { board: S => { riverList()(S); for (const k of ["it0", "it7"]) S.people!.dots.find(q => q.id === k)!.ring = "#fff067" } }),
    ask("x2-total", "Now part (b). What do the ten numbers add up to?", S => { keys(S); riverList()(S) }, {
      answer: -50, calc: true, neg: true, form: eqBox("total"), slips: [{ v: "50", say: "The numbers below zero make more than the others. Check the sign." }, { v: "230", say: "Some of them are below zero, so take those away." }, { v: "90", say: "That is only the numbers above zero." }, { v: M(-140), say: "That is only the numbers below zero." }],
      other: "Add the numbers above zero. Then add the ones below zero.",
      walk: [{ say: "The numbers above zero make $5 + 40 + 20 + 25 = 90$." }, { say: "The ones below zero make $-140$." }, { say: "Work out $90 - 140$." }],
    }),
    askMean("x2-mean", "The total is $-50$. What is the mean?", RIVER, { board: riverList(), walk: [{ say: "There are $10$ numbers, and the $0$ counts too." }, { say: "Work out $-50 \\div 10$." }] }),
  ], { shorts: { "x2-ends": "(a) Work out the range.", "x2-range": "(a) Work out the range.", "x2-total": "(b) Calculate the mean.", "x2-mean": "(b) Calculate the mean." } }),
  // s23_12 Q4(b)
  ...inQuestion(X3, [
    qIntro("x3-intro", S => { pic(S); lined(S, WEEK, WEEK.items.map(() => null)) }, { say: "Now do these on your own. Read this one first." }),
    ...tracked("the median", [askMedian("x3-i", "Find the median. You can tap the numbers to put them in order.", WEEK)]),
    ...tracked("the range", [askRange("x3-ii", "Now find the range.", WEEK.items, { board: S => middleOf(S, WEEK) })]),
  ]),
  // s17_12 Q10(a)
  ...inQuestion(X4, [
    qIntro("x4-intro", S => { pic(S); lined(S, APPLES, APPLES.items.map(() => null)) }, { say: "Here is the next one.", after: 3.6 }),
    ...tracked("the median", [askMedian("x4", "Find the median mass.", APPLES)]),
  ]),
  ...onlyAfter(["x3-i", "x4"], ownQ("Here are the ages of $6$ people.\nFind the median age.", askMedian("x4-like", "Here is one more like it.", { items: [34, 19, 42, 27, 58, 20], w: 1.8 }))),
  // w23_12 Q13
  ...inQuestion(X5, [
    qIntro("x5-intro", S => { pic(S); EIGHTN(["mean $9$", "?"])(S) }, { say: "Here is a new kind. We'll do it together.", after: 5.4 }),
    totalOf("x5-all", "What do all eight numbers add up to?", EIGHTN(["mean $9$", "?"]), 8, 12),
    totalOf("x5-five", "What do the first five add up to?", EIGHTN(["mean $9$", "?"]), 5, 9),
    ask("x5", "So what do the other three add up to?", S => { keys(S); EIGHTN(["total $45$", "?"])(S) }, {
      answer: 51, calc: true, form: eqBox("sum"), slips: [{ v: "17", say: "The question asks for their sum, not their mean." }, { v: "141", say: "Take the first five away from all eight." }, { v: "3", say: "That is the two means. Use the two totals." }],
      other: "All eight make $96$, and the first five make $45$.", walk: [{ say: "All eight make $96$. The first five make $45$." }, { say: "Work out $96 - 45$." }], then: EIGHTN(["total $45$", "total $51$"]),
    }),
  ]),
  // s17_12 Q10(b)
  ...inQuestion(X6, [
    qIntro("x6-intro", S => { pic(S); CARROT(S) }, { say: "Do this one on your own.", after: 5.4 }),
    ...tracked("using a mean to find a total", [joined("x6", "What is the mass of the new carrot?", CARROT, 5, 60, 65)]),
  ]),
  ...onlyAfter(["x6"], ownQ("$4$ plants have a mean height of $15$ cm.\nAnother plant is added.\nThe mean height of the $5$ plants is $17$ cm.\nWork out the height of the new plant.", joined("x6-like", "Here is one more like it.", groups([{ n: 4, col: BLUE, name: "mean $15$ cm" }, { n: 1, col: PINK, name: "?" }], { over: "mean $17$ cm" }), 4, 15, 17))),
  // w20_11 Q10(b)
  ...inQuestion(X7, [
    qIntro("x7-intro", S => { pic(S); TEAM(S) }, { say: "Here is the next one.", after: 5.4 }),
    ...tracked("putting two groups together", [together("x7", "What is the mean mass of all ten?", TEAM, [2, 75], [8, 60])]),
  ]),
  ...onlyAfter(["x7"], ownQ("$6$ boys have a mean mass of $40$ kg.\n$4$ girls have a mean mass of $35$ kg.\nWork out the mean mass of all $10$ children.", together("x7-like", "Here is one more like it.", groups([{ n: 6, col: BLUE, name: "mean $40$ kg" }, { n: 4, col: PINK, name: "mean $35$ kg" }]), [6, 40], [4, 35]))),
  // w23_12 Q4
  ...inQuestion(X8, [
    qIntro("x8-intro", S => { pic(S); sonu()(S) }, { say: "Here is a new kind. We'll do it together.", after: 6 }),
    askRange("x8-a", "Part (a). What is the range?", [-6, 7], { board: sonu() }),
    tapOn("x8-mid", "Now part (b). Tap the two that are in the middle.", S => { pic(S); sonu({ tap: true })(S) }, {
      need: 2, check: (_S, k) => k === "e5" || k === "e6" || "There are $12$, so $5$ must be on each side of the middle two.",
      each: (S, f) => { sonu({ tap: true, ring: f.map(k => Number(k.slice(1))) })(S); S.people!.want = f.includes("e5") ? "dot:e6" : "dot:e5" },
      walk: [{ say: "Cross off one from each end until two are left." }],
    }),
    ask("x8-b", "$1$ is halfway between $-1$ and $T$. What is $T$?", S => { keys(S); sonu({ ring: [5, 6] })(S) }, {
      answer: 3, calc: true, neg: true, form: (_S, box) => row([atom("ql", "T"), op("qe", "="), box]),
      slips: [{ v: "0", say: "$0$ is halfway between $-1$ and $1$. We want $T$ to be the far end." }, { v: "1", say: "$1$ is the median. $T$ is as far above it as $-1$ is below it." }, { v: "2", say: "From $-1$ up to $1$ is $2$. Now go $2$ more." }],
      other: "$T$ is as far above $1$ as $-1$ is below it.", walk: [{ say: "How far is it from $-1$ up to $1$?" }, { say: "It is $2$. $T$ is $2$ more than $1$." }], then: sonu({ ring: [5, 6], T: 3 }),
    }),
  ], { shorts: { "x8-a": "(a) Find the range of the temperatures.", "x8-mid": "(b) The median temperature is $1$ °C.\nFind the value of $T$.", "x8-b": "(b) The median temperature is $1$ °C.\nFind the value of $T$." } }),
  // s24_12 Q3
  ...inQuestion(X9, [
    qIntro("x9-intro", S => { pic(S); places([null, null, null, null, null])(S) }, { say: "Let's do this one together too.", after: 6.5 }),
    tapOn("x9-med", "The five places go from lowest to highest. Tap where the median, $12$, goes.", S => { pic(S); places([null, null, null, null, null], { tap: true, want: "h2" })(S) }, {
      check: (_S, k) => k === "h2" || "The median is the one in the middle.", then: places([null, null, 12, null, null]),
    }),
    tapOn("x9-mode", "$11$ is the mode, so there are two of them. Tap the two places where they go.", S => { pic(S); places([null, null, 12, null, null], { tap: true, want: "h0" })(S) }, {
      need: 2, check: (_S, k) => k === "h0" || k === "h1" || (k === "h2" ? "$12$ is there already." : "$11$ is lower than $12$, so it goes before it."),
      each: (S, f) => places([f.includes("h0") ? 11 : null, f.includes("h1") ? 11 : null, 12, null, null], f.length < 2 ? { tap: true, want: f.includes("h0") ? "h1" : "h0" } : {})(S),
    }),
    ask("x9-top", "The range is $10$. What is the highest number?", S => { keys(S); places([11, 11, 12, null, null], { lit: [4] })(S) }, {
      answer: 21, calc: true, form: eqBox("highest"), slips: [{ v: "22", say: "Start from the lowest number, and that is $11$." }, { v: "10", say: "$10$ is how far apart the lowest and the highest are." }, { v: "1", say: "The highest is $10$ more than the lowest." }],
      other: "The highest is $10$ more than the lowest.", walk: [{ say: "The lowest number is $11$." }, { say: "The highest is $10$ more than that." }], then: places([11, 11, 12, null, 21]),
    }),
    ask("x9", "All five add up to $75$. What is the fourth number?", S => { keys(S); places([11, 11, 12, null, 21], { lit: [3] })(S) }, {
      answer: 20, calc: true, form: eqBox("fourth"), slips: [{ v: "55", say: "That is the four we know. Take it away from $75$." }, { v: "41", say: "Take away the $21$ as well." }],
      other: "Add the four we know, then take that away from $75$.", walk: [{ say: "The four we know make $11 + 11 + 12 + 21 = 55$." }, { say: "Work out $75 - 55$." }], then: places([11, 11, 12, 20, 21]),
    }),
  ], { short: "The median of the numbers is $12$. The mode of the numbers is $11$.\nThe range of the numbers is $10$. The sum of the numbers is $75$." }),
  // w21_12 Q13
  ...inQuestion(X10, [
    qIntro("x10-intro", S => { pic(S); places([null, null, null, null, null])(S) }, { say: "Last one. Do this one on your own.", after: 6.5 }),
    ...tracked("finding a list of numbers", [five("x10", "What are the five numbers?", [10, 10, 10, 15, 40], [
      ["The three smallest numbers are equal.", v => v[0] === v[1] && v[1] === v[2]],
      ["The middle three have to add up to $35$.", v => v[1] + v[2] + v[3] === 35],
      ["The largest is four times the smallest.", v => v[4] === 4 * v[0]],
      ["The mean is $17$, so all five have to add up to $85$.", v => sum(v) === 85],
    ], [{ say: "The mean is $17$, so all five add up to $5 \\times 17 = 85$." }, { say: "The middle three make $35$. What is left for the first and the last?" }, { say: "They make $85 - 35 = 50$, and the last is four times the first." }, { say: "So the first is $50 \\div 5$." }])]),
  ], { short: "The mean of five numbers is $17$. The three smallest are equal.\nThe middle three add to $35$. The largest is four times the smallest." }),
]

// ── 7. The check ─────────────────────────────────────────────────────────

const missing = (id: string, say: string, mean: number, know: number[]) => {
  const n = know.length + 1
  return ask(id, say, S => { keys(S); places([...know, null], { lit: [n - 1] })(S) }, {
    answer: n * mean - sum(know), calc: true, form: eqBox("last number"),
    slips: [{ v: M(sum(know)), say: `That is the ones we know. All $${n}$ add up to $${n} \\times ${mean}$.` }, { v: M(n * mean), say: "That is the total. Take away the ones we know." }, { v: M(mean), say: "That is the mean. Use the total." }],
    other: "Find what they all add up to first.", walk: [{ say: `All $${n}$ add up to $${n} \\times ${mean} = ${n * mean}$.` }, { say: `The ones we know make $${plus(know)} = ${sum(know)}$.` }, { say: `Work out $${n * mean} - ${sum(know)}$.` }],
    then: places([...know, n * mean - sum(know)]),
  })
}
const added = (id: string, say: string, n: number, mean: number, x: number) => ask(id, say, S => { keys(S); groups([{ n, col: BLUE, name: `mean $${mean}$` }, { n: 1, col: PINK, name: `$${x}$` }], { over: "new mean ?" })(S) }, {
  answer: (n * mean + x) / (n + 1), calc: true, form: eqBox("new mean"),
  slips: [{ v: M((mean + x) / 2), say: `The first $${n}$ numbers count too. Find their total first.` }, { v: M(n * mean + x), say: "That is the new total. Now divide it by how many there are." }, { v: M(Number(((n * mean + x) / n).toFixed(3))), say: `There are $${n + 1}$ numbers now.` }],
  other: `Find the total of the first $${n}$, then add $${x}$.`, walk: [{ say: `The first $${n}$ make $${n} \\times ${mean} = ${n * mean}$.` }, { say: `With $${x}$ added, the total is $${n * mean + x}$.` }, { say: `Now there are $${n + 1}$ numbers. Work out $${n * mean + x} \\div ${n + 1}$.` }],
})

const CHECK = checkUp("c", [
  pictured("the mean",
    ["These are the numbers of goals a team scored in $6$ matches.", askMean("c1", "What is the mean?", [3, 0, 7, 2, 5, 1])],
    ["These are the numbers of cakes $5$ people made.", askMean("c1-like", "One more. What is the mean?", [4, 9, 0, 6, 1])]),
  pictured("the median",
    ["These are the masses of $6$ dogs, in kilograms.", askMedian("c2", "What is the median?", { items: [14, 8, 21, 9, 17, 12], w: 1.8 })],
    ["These are the ages of $6$ cousins.", askMedian("c2-like", "One more. What is the median?", { items: [6, 19, 11, 3, 15, 8], w: 1.8 })]),
  pictured("the range",
    ["These are the temperatures on $5$ nights, in °C.", askRange("c3", "What is the range?", [-6, 3, -2, 8, 0])],
    ["These are the temperatures in $4$ cities, in °C.", askRange("c3-like", "One more. What is the range?", [-9, 4, -1, 2])]),
  pictured("a missing number",
    ["The mean of five numbers is $8$.\nFour of them are $6$, $12$, $5$ and $4$.", missing("c4", "What is the last number?", 8, [6, 12, 5, 4])],
    ["The mean of four numbers is $7$.\nThree of them are $3$, $12$ and $8$.", missing("c4-like", "One more. What is the last number?", 7, [3, 12, 8])]),
  pictured("a new mean",
    ["The mean of four numbers is $9$.\nThe number $14$ is added to the list.", added("c5", "What is the new mean?", 4, 9, 14)],
    ["The mean of five numbers is $6$.\nThe number $12$ is added to the list.", added("c5-like", "One more. What is the new mean?", 5, 6, 12)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the mean, the median and the mode are three kinds of average.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "For the mean, add all the numbers and divide by how many there are.",
          "The mean times how many there are gives you back the total.",
          "For the median, put the numbers in order and find the middle one. With two in the middle, go halfway between them.",
          "The mode is the one that comes most often.",
          "The range is the highest take away the lowest. It shows how spread out the numbers are.",
          "One very big number changes the mean a lot, but not the median.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MEAN, ...BACK, ...MEDIAN, ...MODE, ...WHICH, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["mn-piles", "Sharing equally"],
  ["bk-total", "Back to the total"],
  ["md-marks", "The one in the middle"],
  ["mo-tap", "Mode and range"],
  ["wh-pay", "Which average?"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
