/**
 * Relative frequency (8.2, the third lesson of Unit 8), on the number board.
 *
 * A drawing pin lands point up or on its side, and nobody can count equal
 * parts on it. So the student drops one, again and again, counts how often it
 * lands point up, and that fraction is its relative frequency. A few hundred
 * drops later the line on the graph has settled, and that is why more tries
 * give a better estimate. What the pins really do is different every time, so
 * the numbers the student works with are their own.
 *
 * Then the other way: a probability and a number of tries give how many to
 * expect, and results far from what is expected mean a biased dice.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * s18_12 Q12 → 80/400, 200; w18_11 Q15 → 50/200, 5, no; s22_11 Q11 → 23/100,
 * 360; w22_12 Q11 → 0.35, 45; s23_11 Q12 → 7/20, 70; s24_12 Q13 → 9/20, 48;
 * w19_11 Q20 → 60, 48, 140; s21_11 Q11(b) → 78, 260.
 *
 * Colours: point up (what we count) is blue, on its side is pink.
 */

import { applyParts } from "../chapter"
import type { Vec } from "../geometry"
import { type ENode, atom, op, row } from "../equation"
import { type Scene, BLUE, CHALK, GREEN, ORANGE, PINK, YELLOW, later, resetBeat } from "./scene"
import { type Beat, ask, fr, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, solve, tracked } from "./open-kit"
import { workKind } from "./openwork"
import { keys, pic, speak } from "./stat-kit"
import { dtable } from "./dtable"
import { type PDot, type PeopleSpec, people } from "./people"
import { type Chart, bars } from "./barchart"
import { askP, cards, crowd, whole } from "./chance"

/** A picture with nothing to type. */
const on = (f: (S: Scene) => void) => (S: Scene) => { pic(S); f(S) }
/** A picture with the keypad and a line to type on. */
const typing = (f: (S: Scene) => void) => (S: Scene) => { keys(S); f(S) }
/** A picture with a line of working under it. */
const lined = (f: (S: Scene) => void) => (S: Scene) => { resetBeat(S); room(S, false, 2.4); f(S) }
const words = (t: string) => `\\text{${t}}`
const RF = words("relative frequency")
/** "red pegs = [ ]" */
const named = (what: string) => (_S: Scene, box: ENode) => row([atom("nm", words(what)), op("ne", "="), box])

// ── 1. dropping a pin ────────────────────────────────────────────────────

const UP = 0.6, DROPS = 50
/** What this student's pins did (true: point up). They stay the same through the lesson, and there are always enough of them. */
function pins(S: Scene, n: number): boolean[] {
  const got = (S.saved.pins as boolean[] | undefined) ?? []
  while (got.length < n) got.push(Math.random() < UP)
  return (S.saved.pins = got)
}
const ups = (S: Scene, n = DROPS) => pins(S, n).slice(0, n).filter(Boolean).length
const HAND: Vec = [4.5, 2.5]
const spot = (i: number): Vec => [i % 10, -Math.floor(i / 10)]
/** The first `n` pins, in lines of ten, under the one in the hand; `sorted`: the ones that landed point up come first. */
const dropped = (n: number, o: { tap?: boolean; sorted?: boolean; from?: number; hand?: boolean } = {}) => (S: Scene) => {
  const all = pins(S, Math.max(n, 1)).slice(0, n), first = all.filter(Boolean).length
  let a = 0, b = first
  const dots: (PDot & { wait?: number; dur?: number })[] = all.map((up, i) => {
    const k = o.sorted ? (up ? a++ : b++) : i, late = o.from !== undefined && i >= o.from
    return { id: `pin${i}`, at: spot(k), col: up ? BLUE : PINK, pin: up ? "up" as const : "side" as const, r: 0.42, ...(late ? { start: HAND, wait: (i - o.from!) * 0.07, dur: 0.8 } : { dur: 1.2 }) }
  })
  if (o.hand !== false) dots.push({ id: "hand", at: HAND, col: CHALK, pin: "up", r: 0.95 })
  people(S, { dots, r: 0.42, view: [-0.6, 9.6, -4.6, o.hand === false ? 0.6 : 3.7], ...(o.tap ? { tap: "dot" as const, only: ["hand"], want: "dot:hand" } : {}) })
}
/** Taps on the pin in the hand: each one drops `each` more, from `from` on, `times` times. */
const drop = (id: string, text: string, o: { from: number; each: number; times: number; says: (S: Scene, n: number) => string; wait: number }): Beat => ({
  id, say: text,
  enter: S => {
    pic(S)
    let n = o.from
    const ready = (S2: Scene) => { dropped(n, { tap: true })(S2); S2.people!.onTap = go }
    const go = (S2: Scene) => {
      const was = n
      S2.touched = "graph"
      n += o.each
      dropped(n, { from: was })(S2)
      later(S2, 1 + o.each * 0.07, S3 => { speak(S3, o.says(S3, n)); if (n < o.from + o.each * o.times) ready(S3); else S3.got.add("tapped") })
    }
    ready(S)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: o.wait,
})
const how = (up: boolean) => (up ? "It landed point up." : "It landed on its side.")
const TWO_WAYS = (S: Scene) => {
  people(S, { dots: [{ id: "up", at: [0, 0], col: BLUE, pin: "up", r: 1.1 }, { id: "side", at: [4, 0], col: PINK, pin: "side", r: 1.1, wait: 0.9 }], labs: [{ id: "u", at: [0, -1.5], tex: "point up", phrase: true, col: BLUE }, { id: "s", at: [4, -1.5], tex: "on its side", phrase: true, col: PINK, wait: 1.1 }], r: 0.36, view: [-1.8, 5.8, -1.9, 1.5] })
}
const PINS: Beat[] = [
  watch("p-look", "Drop a drawing pin, and it lands *point up* or *on its side*.", on(TWO_WAYS), 4.6),
  pickBeat("p-guess", "Do you think both are equally likely?", on(TWO_WAYS), {
    options: ["Yes", "No", "I can't tell"], answer: 2, guess: true, after: 3000,
    then: (S, k) => speak(S, k === 2 ? "You can't tell by looking at it. So let's drop it and see." : "Maybe. You can't be sure by looking at it, so let's drop it and see."),
  }),
  drop("p-drop", "Tap the pin to drop it.", {
    from: 0, each: 1, times: 5, wait: 3000, says: (S, n) => { const now = how(pins(S, n)[n - 1]), k = ups(S, 5); return n === 1 ? `${now} Tap it again.` : n < 5 ? now : `${now} That makes ${k === 0 ? "none" : `$${k}$`} out of $5$ point up.` },
  }),
  drop("p-more", "$5$ drops is not many. Tap the pin to drop $15$ more at a time.", {
    from: 5, each: 15, times: 3, wait: 2600, says: (_S, n) => (n < DROPS ? `That is $${n}$ drops. Tap it again.` : `That is $${n}$ drops.`),
  }),
  ask("p-count", "The blue ones are all together now. How many pins landed point up?", typing(dropped(DROPS, { sorted: true, hand: false })), {
    answer: S => ups(S), form: named("point up"), other: "Every full line has $10$ pins. Count only the blue ones.",
    slips: S => [{ v: String(DROPS - ups(S)), say: "Those are the ones on their side. Count the blue ones." }, { v: String(DROPS), say: "That is all of them. Count only the blue ones." }],
    walk: [{ say: "There are $10$ pins in every full line." }, { say: "Count the full blue lines first, and then the blue ones that are left." }], wait: 2200,
  }),
  askP("p-frac", "So what fraction of the $50$ drops landed point up?", typing(dropped(DROPS, { sorted: true, hand: false })), {
    answer: S => [ups(S), DROPS], lead: words("point up"), slips: S => [{ v: `${DROPS - ups(S)}÷${DROPS}`, say: "That is the fraction that landed on their side." }, { v: `${ups(S)}÷${DROPS - ups(S)}`, say: "The bottom is all $50$ drops." }], other: "Put how many landed point up over all $50$ drops.",
    walk: [{ say: "The top is how many landed point up." }, { say: "The bottom is how many times the pin was dropped." }],
  }),
  watch("p-name", "This fraction is called the *relative frequency* of landing point up.", S => {
    lined(dropped(DROPS, { sorted: true, hand: false }))(S)
    let k = 0
    S.eqFn = S2 => row([atom("rf", RF), op("e", "="), fr("f", k ? words("times it happened") : ups(S2), k ? words("number of tries") : DROPS, k ? {} : { tcol: BLUE })])
    S.timers.push({ at: S.time + 4, fn: S2 => { k = 1; speak(S2, "It is how many times something happened, over the number of tries.") } })
  }, 8.6),
]

// ── 2. more tries ────────────────────────────────────────────────────────

const RUN = 400
/** The share of the first n drops that landed point up, for n from 1: every one at first, then every fifth. */
const running = (S: Scene, n: number): Vec[] => {
  const all = pins(S, RUN), out: Vec[] = []
  let k = 0
  for (let i = 1; i <= n; i++) { if (all[i - 1]) k++; if (i <= 30 || i % 5 === 0) out.push([(i / RUN) * 10, (k / i) * 5]) }
  return out
}
const share = (S: Scene, n: number) => (ups(S, n) / n).toFixed(2)
/** The relative frequency after each drop, as a line: 0 to 1 up the side, the number of drops along. `n`: how far it goes. */
const settled = (n: number, o: { tap?: boolean; plain?: boolean } = {}) => (S: Scene) => {
  const pts = n ? running(S, n) : [], axis = "#888780", end = pts[pts.length - 1]
  const lines: PeopleSpec["lines"] = [
    ...[1, 2, 3, 4, 5].map(k => ({ id: `gy${k}`, a: [0, k] as Vec, b: [10, k] as Vec, w: 1, col: "#2a2e31", wait: 0 })), ...[1, 2, 3, 4].map(k => ({ id: `gx${k}`, a: [k * 2.5, 0] as Vec, b: [k * 2.5, 5] as Vec, w: 1, col: "#2a2e31", wait: 0 })),
    { id: "ax", a: [0, 0], b: [10.3, 0], col: axis, w: 1.8, wait: 0 }, { id: "ay", a: [0, 0], b: [0, 5.3], col: axis, w: 1.8, wait: 0 },
    ...(pts.length ? [{ id: "run", a: pts[0], b: end, pts, col: BLUE, w: 2.6, dur: 1.9 }] : []),
  ]
  people(S, {
    lines, r: 0.4,
    dots: o.tap === undefined ? [] : [{ id: "hand", at: [5, 7.1], col: CHALK, pin: "up", r: 0.75 }],
    labs: o.plain ? [] : [
      ...[[0, "0"], [2.5, "0.5"], [5, "1"]].map(([y, tex]) => ({ id: `y${y}`, at: [-0.62, y] as Vec, tex: String(tex), size: 0.95 })), ...[100, 200, 300, 400].map(v => ({ id: `x${v}`, at: [v / 40, -0.62] as Vec, tex: String(v), size: 0.95 })),
      { id: "nx", at: [5, -1.5], tex: "number of drops", phrase: true, size: 0.95 }, { id: "ny", at: [1.55, 5.75], tex: "relative frequency", phrase: true, size: 0.95 },
      ...(end ? [{ id: "now", at: [Math.min(end[0], 9.4), end[1] + 0.75] as Vec, tex: share(S, n), col: BLUE, size: 1.15, wait: 1.7 }] : []),
    ],
    view: [-1.3, 10.5, o.plain ? -0.2 : -2, o.tap === undefined ? 6.1 : 8.1], ...(o.tap ? { tap: "dot" as const, only: ["hand"], want: "dot:hand" } : {}),
  })
}
const MORE: Beat[] = [
  {
    id: "g-more", say: "Let's go on for much longer. Tap the pin to drop it $100$ times.",
    enter: S => {
      pic(S)
      let n = 0
      const ready = (S2: Scene) => { settled(n, { tap: true })(S2); S2.people!.onTap = go }
      const go = (S2: Scene) => {
        S2.touched = "graph"
        n += 100
        settled(n, { tap: false })(S2)
        later(S2, 2.2, S3 => {
          speak(S3, n === 100 ? "The line shows the relative frequency after each drop. Tap to drop $100$ more." : n < RUN ? "Keep going. Tap to drop $100$ more." : `The line jumps about at first. Then it settles near $${share(S3, RUN)}$.`)
          if (n < RUN) ready(S3); else S3.got.add("tapped")
        })
      }
      ready(S)
      look(S)
    },
    done: S => S.got.has("tapped"), advanceAfter: 5200,
  },
  pickBeat("g-best", "Which relative frequency would you trust the most?", on(settled(RUN)), {
    options: ["After $10$ drops", "After $100$ drops", "After $400$ drops"], answer: 2, notes: { 0: "Look at the start of the line. It is still jumping about there.", 1: "That is better than $10$ drops. But is there an even better one?" },
    rightNote: "Yes. The more tries there are, the better the answer.", after: 3600,
  }),
  watch("g-est", "The relative frequency after many tries is a good *estimate* of the probability.", on(settled(RUN)), 5.4),
]

// ── 3. how many to expect ────────────────────────────────────────────────

/** 100 coins, heads first: how many are heads is up to the toss. */
const coins = (heads: number | null) => crowd(100, 20, i => (heads === null ? undefined : i < heads ? BLUE : PINK))
const EXPECT: Beat[] = [
  ask("e-fair", "A coin is tossed $100$ times. About how many heads would you expect?", typing(coins(null)), {
    answer: 50, form: named("heads"), calc: true, slips: [{ v: "2", say: "That is how many sides a coin has. How many of the $100$ tosses would be heads?" }, { v: "100", say: "Then it would be heads every time." }], other: "The probability of heads is $\\frac{1}{2}$. What is half of $100$?",
    walk: [{ say: "Heads and tails are equally likely, so the probability of heads is $\\frac{1}{2}$." }, { say: "Work out $\\frac{1}{2}$ of $100$." }], wait: 2200,
  }),
  {
    id: "e-toss", say: "Let's try it. Tap the coins to toss all $100$.",
    enter: S => {
      pic(S)
      coins(null)(S)
      const heads = Array.from({ length: 100 }, () => Math.random() < 0.5), n = heads.filter(Boolean).length, P = S.people!
      P.tap = "dot"
      P.want = "dot:k50"
      P.onTap = S2 => {
        S2.touched = "graph"
        // (they turn over a few at a time, and then the heads come together to be counted)
        for (let k = 1; k <= 10; k++) S2.timers.push({ at: S2.time + k * 0.14, fn: crowd(100, 20, i => (i % 10 < k ? (heads[i] ? BLUE : PINK) : undefined)) })
        later(S2, 2.6, S3 => {
          let a = 0, b = n
          const at = heads.map(h => (h ? a++ : b++))
          people(S3, { dots: heads.map((h, i) => ({ id: `k${i}`, at: [at[i] % 20, 4 - Math.floor(at[i] / 20)] as Vec, col: h ? BLUE : PINK, dur: 1.2 })), view: [-0.6, 19.6, -0.6, 4.6], r: 0.4 })
          speak(S3, `Blue is heads, and you got $${n}$. ${n === 50 ? "It isn't always exactly $50$, but it is usually close." : "*Expect* means about $50$, not exactly $50$."}`)
          S3.got.add("tapped")
        })
      }
      look(S)
    },
    done: S => S.got.has("tapped"), advanceAfter: 5600,
  },
  ask("e-dice", "A fair dice is thrown $60$ times. How many times would you expect a $6$?", typing(cards([1, 2, 3, 4, 5, 6], { on: [5] })), {
    answer: 10, form: named("sixes"), calc: true, slips: [{ v: "6", say: "$6$ is the number on the dice. How many of the $60$ throws would be a $6$?" }, { v: "360", say: "It can't be more than the $60$ throws." }, { v: "36", say: "Share the $60$ throws equally between the $6$ numbers." }], other: "The probability of a $6$ is $\\frac{1}{6}$. What is $\\frac{1}{6}$ of $60$?",
    walk: [{ say: "The dice has $6$ numbers, and they are all equally likely." }, { say: "So the probability of a $6$ is $\\frac{1}{6}$. Work out $\\frac{1}{6}$ of $60$." }],
  }),
  watch("e-rule", "To find how many to expect, *multiply* the probability by the number of tries.", S => {
    lined(cards([1, 2, 3, 4, 5, 6], { on: [5] }))(S)
    S.eqFn = () => row([fr("f", 1, 6), op("x", "×"), atom("n", "60"), op("e", "="), atom("a", "10", { col: BLUE })])
  }, 5.6),
  ask("e-pin", "The relative frequency of point up is $0.6$. How many would you expect point up in $200$ drops?", typing(whole([{ id: "up", v: 0.6, col: BLUE, name: "point up", tex: "0.6" }, { id: "side", v: 0.4, col: PINK, name: "on its side", tex: "0.4" }], { one: true })), {
    answer: 120, form: named("point up"), calc: true, dec: true, slips: [{ v: "80", say: "Those are the ones on their side." }, { v: "333", say: "It can't be more than the $200$ drops. Multiply, don't divide." }, { v: "12", say: "Check where the point goes. $0.6$ is more than half of them." }], other: "Multiply $0.6$ by how many drops there are.",
    walk: [{ say: "Use the relative frequency as the probability." }, { say: "Work out $0.6 \\times 200$." }],
  }),
]

// ── 4. fair or biased ────────────────────────────────────────────────────

const DICE: Chart = { names: ["1", "2", "3", "4", "5", "6"], top: 180, ys: 20, ym: 40, x: "Number on the dice" }
const FAIR = [96, 104, 99, 107, 92, 102], BIASED = [88, 95, 80, 90, 77, 170]
const BIAS: Beat[] = [
  ask("f-exp", "Sara throws a dice $600$ times. If it is *fair*, how many of each number would you expect?", typing(cards([1, 2, 3, 4, 5, 6])), {
    answer: 100, form: named("of each number"), calc: true, slips: [{ v: "600", say: "That is all the throws together. Share them between the $6$ numbers." }, { v: "3600", say: "There are only $600$ throws. Share them between the $6$ numbers." }], other: "On a fair dice every number is equally likely. So share the $600$ throws equally.",
    walk: [{ say: "Every number has a probability of $\\frac{1}{6}$." }, { say: "Work out $\\frac{1}{6}$ of $600$." }], wait: 2400,
  }),
  pickBeat("f-one", "Here are her results. Does this dice look fair?", on(bars(DICE, FAIR, { tex: [0, 1, 2, 3, 4, 5] })), {
    options: ["Yes", "No"], answer: 0, notes: { 1: "They don't have to be exactly $100$. Are they close?" }, rightNote: "Yes. Every number came up about $100$ times, so the dice looks fair.", after: 4600,
  }),
  pickBeat("f-two", "She throws another dice $600$ times. Does this one look fair?", on(bars(DICE, BIASED, { tex: [0, 1, 2, 3, 4, 5] })), {
    options: ["Yes", "No"], answer: 1, notes: { 0: "You would expect about $100$ of each. Look at the $6$." },
    then: S => { bars(DICE, BIASED, { tex: [0, 1, 2, 3, 4, 5], lit: [5] })(S); speak(S, "No. It landed on $6$ far more than $100$ times. We say that this dice is *biased*.") }, after: 5400,
  }),
  pickBeat("f-few", "A third dice is thrown only $6$ times, and lands on $6$ twice. Can you say that it is biased?", on(cards([6, 2, 3, 6, 1, 4], { on: [0, 3] })), {
    options: ["Yes", "No"], answer: 1, notes: { 0: "Think of the pin. What did the line do after only a few drops?" }, rightNote: "No. $6$ throws are too few to tell. It needs many more tries.", after: 4600,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

/** A table as the paper prints it: along the page, with its frequencies under it. */
const table = (id: string, head: string, names: (string | number)[], fs: (number | string | null)[], o: { f?: string; lit?: number[]; ok?: Record<number, string> } = {}) => (S: Scene) => {
  dtable(S, { heads: [{ id, head }, { id: "f", head: o.f ?? "Frequency" }], across: true, lit: o.lit?.map(i => `r${i}`), rows: names.map((n, i) => ({ id: `r${i}`, cells: [typeof n === "number" || /^[A-C]$/.test(n) ? { tex: String(n) } : { tex: n, phrase: true }, o.ok?.[i] ? { tex: o.ok[i], state: "ok" as const } : fs[i] === null ? null : { tex: String(fs[i]) }] })) })
}
const X1 = (lit?: number[]) => table("x1", "Number thrown", [1, 2, 3, 4, 5, 6], [65, 80, 70, 75, 50, 60], { lit })
const X2 = (lit?: number[]) => table("x2", "Number spinner lands on", [1, 2, 3, 4, 5], [30, 25, 50, 55, 40], { lit })
const X3 = (lit?: number[]) => table("x3", "Colour of car", ["Red", "Black", "Blue", "Silver"], [36, 11, 23, 30], { lit })
const X4 = (g?: string) => table("x4", "Colour on spinner", ["Red", "Blue", "Yellow", "Green"], [0.15, 0.3, 0.2, null], { f: "Relative frequency", ...(g ? { ok: { 3: g } } : {}) })
const X6 = (lit?: number[]) => table("x6", "Number of phone calls", ["0 to 5", "6 to 10", "11 to 15", "16 or more"], [9, 5, 4, 2], { lit })
const X7 = (ok: Record<number, string> = {}) => table("x7", "Number on dice", [1, 2, 3, 4, 5, 6], [55, 42, 45, "p", 50, "q"], { ok })
const PLANS = table("x8", "Plan", ["A", "B", "C"], [0.3, 0.5, 0.2], { f: "Relative frequency" })
const PLAN_Q = "11 (b) A new housing estate is being planned.\nThere are three possible plans: $A$, $B$ and $C$.\nA survey was carried out to see which plan people preferred.\nThe relative frequency table shows the results.\n$52$ people preferred plan $C$.\n(i) Find how many people preferred plan $A$.\n(ii) Calculate the total number of people surveyed."

const EXAM: Beat[] = [
  // s18_12 Q12
  ...inQuestion("12 A dice is thrown $400$ times.\nThe results are shown in the table.\n(a) Find the relative frequency of throwing the number $2$.\n(b) Imran throws the dice $1000$ times.\nHow many times would you expect the number $2$ to be thrown?", [
    qIntro("x1-intro", on(X1()), { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    ask("x1-n", "Part (a). Look at the table. How many times did a $2$ come up?", typing(X1()), {
      answer: 80, form: named("a 2 came up"), slips: [{ v: "65", say: "That is how many times a $1$ came up." }, { v: "2", say: "$2$ is the number on the dice. The frequency is under it." }], other: "Find $2$ in the top line, and read the number under it.", walk: [{ say: "Find $2$ in the top line of the table." }, { say: "Its frequency is right under it.", show: X1([1]) }], then: X1([1]), wait: 1800,
    }),
    askP("x1-a", "So what is the relative frequency of a $2$?", typing(X1([1])), {
      answer: [80, 400], lead: RF, slips: [{ v: "1÷6", say: "That is for a fair dice. Use the results in the table." }, { v: "2÷400", say: "$2$ is the number on the dice. It came up $80$ times." }], other: "Put how many times it came up over the number of throws.", walk: [{ say: "It came up $80$ times. That goes on the top." }, { say: "The dice was thrown $400$ times. That goes on the bottom." }],
    }),
    ask("x1-b", "Part (b). How many $2$s would you expect in $1000$ throws?", typing(X1([1])), {
      answer: 200, form: named("expected 2s"), calc: true, dec: true, slips: [{ v: "80", say: "That was in $400$ throws. Now there are $1000$." }, { v: "167", say: "That is for a fair dice. Use the relative frequency you found." }, { v: "166", say: "That is for a fair dice. Use the relative frequency you found." }], other: "Multiply the relative frequency by $1000$.", walk: [{ say: "$\\frac{80}{400}$ is $\\frac{1}{5}$." }, { say: "Work out $\\frac{1}{5}$ of $1000$." }],
    }),
  ], { short: "A dice is thrown $400$ times.\n(a) Find the relative frequency of throwing the number $2$.\n(b) Imran throws the dice $1000$ times. How many times would you expect the number $2$ to be thrown?" }),
  // w18_11 Q15
  ...inQuestion("15 A five-sided spinner is numbered $1$, $2$, $3$, $4$ and $5$.\nAshraf spun the spinner $200$ times.\nThe results are shown in the table.\n(a) Calculate the relative frequency that the spinner lands on $3$.\n(b) Meriam spins the spinner $20$ times.\nHow many times would you expect the spinner to land on $3$?", [
    qIntro("x2-intro", on(X2()), { say: "We'll do this one together too.", after: 9 }),
    askP("x2-a", "Part (a). What is the relative frequency of $3$?", typing(X2()), {
      answer: [50, 200], lead: RF, slips: [{ v: "1÷5", say: "That is for a fair spinner. Use the results in the table." }, { v: "3÷200", say: "$3$ is the number on the spinner. How many times did it land there?" }], other: "How many times did it land on $3$? Put that over $200$.", walk: [{ say: "Find $3$ in the top line, and read the number under it.", show: X2([2]) }, { say: "Put that over $200$ spins." }], then: X2([2]),
    }),
    ask("x2-b", "Part (b). How many $3$s would you expect in $20$ spins?", typing(X2([2])), {
      answer: 5, form: named("expected 3s"), calc: true, dec: true, slips: [{ v: "4", say: "That is for a fair spinner. Use the relative frequency you found." }, { v: "50", say: "That was in $200$ spins. Now there are only $20$." }], other: "Multiply the relative frequency by $20$.", walk: [{ say: "$\\frac{50}{200}$ is $\\frac{1}{4}$." }, { say: "Work out $\\frac{1}{4}$ of $20$." }],
    }),
  ]),
  ...inQuestion("15 Ashraf spun the spinner $200$ times.\nThe results are shown in the table.\n(c) Ashraf claims: “My results show that the spinner is fair”.\nIs his claim correct?\nGive a reason for your answer.", [
    ask("x2-c1", "Part (c). In $200$ spins of a fair spinner, how many of each number would you expect?", typing(X2()), {
      answer: 40, form: named("of each number"), calc: true, slips: [{ v: "200", say: "That is all the spins together. Share them between the $5$ numbers." }, { v: "50", say: "That would be for $4$ numbers. This spinner has $5$." }], other: "Share the $200$ spins equally between the $5$ numbers.", walk: [{ say: "All $5$ numbers are equally likely on a fair spinner." }, { say: "Work out $200 \\div 5$." }], wait: 2200,
    }),
    pickBeat("x2-c", "So is Ashraf's claim correct?", on(X2()), {
      options: ["No, the frequencies are too different", "Yes, every number came up", "No, $200$ spins are too few"], answer: 0, notes: { 1: "On a fair spinner they would all be close to $40$. Are they?", 2: "$200$ spins are plenty. Look at the frequencies." },
      rightNote: "No. They should all be close to $40$, but they go from $25$ to $55$.", after: 5200,
    }),
  ], { seen: true }),
  // s22_11 Q11
  ...inQuestion("11 (a) $100$ adults were asked the colour of their car.\nThe results are shown in the table.\nWrite down the relative frequency that one of these cars is blue.\n(b) A different group of $1200$ adults were asked the colour of their car.\nThe relative frequency of one of these adults owning a white car is $0.3$.\nFind the number of these adults who own a white car.", [
    qIntro("x3-intro", on(X3()), { say: "Now you try some on your own.", after: 6 }),
    ...tracked("relative frequency", [askP("x3-a", "Part (a). Find the relative frequency of a blue car.", typing(X3()), {
      answer: [23, 100], lead: RF, slips: [{ v: "1÷4", say: "The four colours are not equally likely. Use the numbers in the table." }, { v: "23÷77", say: "The bottom is all $100$ adults." }], other: "How many of the $100$ cars are blue?", walk: [{ say: "Read how many cars are blue.", show: X3([2]) }, { say: "Put that over all $100$." }], then: X3([2]),
    })]),
    ...tracked("how many to expect", [ask("x3-b", "Part (b). How many of the $1200$ adults own a white car?", typing(whole([{ id: "w", v: 0.3, col: CHALK, name: "white", tex: "0.3", fill: 0.4 }, { id: "o", v: 0.7 }], { levels: 1, over: [{ from: 0, to: 1, tex: "1200\\ \\text{adults}" }] })), {
      answer: 360, form: named("white cars"), calc: true, dec: true, slips: [{ v: "4000", say: "There are only $1200$ adults. Multiply, don't divide." }, { v: "840", say: "Those are the ones who don't own a white car." }, { v: "36", say: "Check where the point goes. $0.3$ of $1000$ is already $300$." }], other: "Multiply the relative frequency by how many adults there are.", walk: [{ say: "Work out $0.3 \\times 1200$." }],
    })]),
  ], { short: "(a) Write down the relative frequency that one of these $100$ cars is blue.\n(b) $1200$ other adults were asked. The relative frequency of owning a white car is $0.3$. Find how many own a white car.", shorts: { "x3-b": "(b) A different group of $1200$ adults were asked the colour of their car.\nThe relative frequency of one of these adults owning a white car is $0.3$.\nFind the number of these adults who own a white car." } }),
  // w22_12 Q11
  ...inQuestion("11 Azra has a spinner.\nThe sections are coloured red, blue, yellow or green.\nThe relative frequency of the spinner landing on red, blue or yellow is shown in the table.\n(a) Find the relative frequency of the spinner landing on green.\n(b) Azra spins the spinner $150$ times.\nHow many times would she expect the spinner to land on blue?", [
    ...tracked("one that is missing", [askP("x4-a", "Part (a). Find the relative frequency of green.", typing(X4()), {
      answer: [0.35, 1], dec: true, lead: words("green"), slips: [{ v: "0.65", say: "That is the other three together. How much is left to make $1$?" }, { v: "0.45", say: "Check your taking away. $0.65 + 0.45$ is $1.1$." }, { v: "0.8", say: "$0.3$ is $0.30$ and $0.2$ is $0.20$. Add them again." }], other: "Relative frequencies add up to $1$ too. So add up the other three first.", walk: [{ say: "Relative frequencies add up to $1$, just like probabilities." }, { say: "Add up the three you know, and take that away from $1$." }], then: X4("0.35"),
    })]),
    ...tracked("how many to expect", [ask("x4-b", "Part (b). How many times would you expect blue?", typing(X4("0.35")), {
      answer: 45, form: named("expected blue"), calc: true, dec: true, slips: [{ v: "500", say: "There are only $150$ spins. Multiply, don't divide." }, { v: "52.5", say: "That is for green. Use the number under blue." }, { v: "50", say: "Blue is $0.3$, and that is a little less than a third." }], other: "Multiply the relative frequency of blue by $150$.", walk: [{ say: "The relative frequency of blue is $0.3$." }, { say: "Work out $0.3 \\times 150$." }],
    })]),
  ], { short: "(a) Find the relative frequency of the spinner landing on green.\n(b) Azra spins the spinner $150$ times. How many times would she expect the spinner to land on blue?" }),
  // s23_11 Q12
  ...inQuestion("12 (a) Ali keeps a record of the computer games he plays.\nOut of the first $6$ games, Ali wins $4$.\nOut of the first $20$ games, Ali wins $13$.\nUse these results to find the best estimate for the probability that Ali will *not* win the next computer game he plays.", [
    ...tracked("the best estimate", [askP("x5-a", "Part (a). Estimate the probability Ali will *not* win.", typing(crowd(20, 10, () => undefined)), {
      answer: [7, 20], lead: words("not win"), slips: [{ v: "13÷20", say: "That is the probability that Ali wins. The question says *not* win." }, { v: "2÷6", say: "That uses only $6$ games. More games give a better estimate." }, { v: "4÷6", say: "That uses only $6$ games, and it is for winning." }, { v: "9÷26", say: "The first $6$ games are part of the $20$, so don't count them twice." }], other: "Use the $20$ games. How many of them did Ali not win?",
      walk: [{ say: "$20$ games give a better estimate than $6$ games." }, { say: "Ali won $13$ of the $20$. How many are left?", show: crowd(20, 10, i => (i < 13 ? BLUE : undefined)) }], then: crowd(20, 10, i => (i < 13 ? BLUE : PINK)),
    })]),
  ]),
  ...inQuestion("12 (b) A spinner is spun $n$ times.\nThe spinner lands on red $14$ times.\nThe relative frequency of the spinner landing on red is $0.2$.\nFind the value of $n$.", [
    ...tracked("the number of tries", [ask("x5-b", "Part (b). Find the value of $n$.", typing(whole([{ id: "red", v: 0.2, col: PINK, name: "red", tex: "14" }, { id: "rest", v: 0.8 }], { levels: 1, over: [{ from: 0, to: 1, tex: "n" }] })), {
      answer: 70, lead: "n", calc: true, dec: true, slips: [{ v: "2.8", say: "It can't be fewer than $14$ spins. Divide, don't multiply." }, { v: "56", say: "Those are the spins that were not red. Add the $14$ red ones too." }, { v: "7", say: "$14 \\div 0.2$ is the same as $140 \\div 2$." }], other: "$14$ spins are $0.2$ of all the spins. So divide $14$ by $0.2$.", walk: [{ say: "$0.2$ is one fifth. So $14$ is one fifth of all the spins." }, { say: "All the spins are five lots of $14$." }],
    })]),
  ]),
  // s24_12 Q13
  ...inQuestion("13 Kamal records the number of phone calls he receives at work each day for $20$ days.\nThe results are shown in the table.\n(a) Find the relative frequency of Kamal receiving $0$ to $5$ phone calls at work in one day.\n(b) Kamal works for $160$ days.\nFind the number of these days Kamal would expect to receive $11$ or more phone calls at work.", [
    ...tracked("relative frequency", [askP("x6-a", "Part (a). Find the relative frequency of $0$ to $5$ calls.", typing(X6()), {
      answer: [9, 20], lead: RF, slips: [{ v: "5÷20", say: "That is for $6$ to $10$ calls." }, { v: "9÷11", say: "The bottom is all $20$ days." }], other: "On how many of the $20$ days did Kamal get $0$ to $5$ calls?", walk: [{ say: "Read the frequency under “0 to 5”.", show: X6([0]) }, { say: "Put that over $20$ days." }], then: X6([0]),
    })]),
    ...tracked("how many to expect", [ask("x6-b", "Part (b). On how many days do you expect $11$ or more calls?", typing(X6()), {
      answer: 48, form: named("days"), calc: true, dec: true, slips: [{ v: "32", say: "That is only $11$ to $15$ calls. “$11$ or more” has “$16$ or more” in it too." }, { v: "6", say: "That is in $20$ days. How many is it in $160$ days?" }, { v: "72", say: "That is for $0$ to $5$ calls." }, { v: "16", say: "That is only “$16$ or more”. Count $11$ to $15$ calls too." }], other: "How many of the $20$ days had $11$ or more calls? Then do the same for $160$ days.",
      walk: [{ say: "$4 + 2 = 6$ of the $20$ days had $11$ or more calls.", show: X6([2, 3]) }, { say: "Work out $\\frac{6}{20}$ of $160$." }], then: X6([2, 3]),
    })]),
  ], { short: "(a) Find the relative frequency of Kamal receiving $0$ to $5$ phone calls in one day.\n(b) Kamal works for $160$ days. Find the number of days Kamal would expect to receive $11$ or more phone calls." }),
  // w19_11 Q20
  ...inQuestion("20 The table shows the results when a dice is thrown $300$ times.\nThe relative frequency of throwing a $4$ is $0.2$.\n(a) Find the value of $p$ and the value of $q$.\n(b) How many times would you expect to throw a $2$ when this dice is thrown $1000$ times?", [
    ...tracked("a missing frequency", [ask("x7-p", "Part (a). Find $p$ first.", typing(X7()), {
      answer: 60, lead: "p", calc: true, dec: true, slips: [{ v: "1500", say: "There are only $300$ throws. Multiply, don't divide." }, { v: "50", say: "That is for a fair dice. The relative frequency of a $4$ is $0.2$." }], other: "$p$ is $0.2$ of the $300$ throws.", walk: [{ say: "$p$ is how many times a $4$ came up." }, { say: "Work out $0.2 \\times 300$." }], then: X7({ 3: "60" }),
    }), ask("x7-q", "Now find $q$.", typing(X7({ 3: "60" })), {
      answer: 48, lead: "q", calc: true, slips: [{ v: "252", say: "That is the other five together. How many are left to make $300$?" }, { v: "58", say: "Add them up again. $55 + 42 + 45 + 60 + 50$ is $252$." }, { v: "108", say: "Take away $p$ too." }], other: "All six frequencies add up to $300$.", walk: [{ say: "Add up the five you know." }, { say: "Take that away from $300$." }], then: X7({ 3: "60", 5: "48" }),
    })]),
    ...tracked("how many to expect", [ask("x7-b", "Part (b). How many times would you expect a $2$?", typing(X7({ 3: "60", 5: "48" })), {
      answer: 140, form: named("expected 2s"), calc: true, dec: true, slips: [{ v: "42", say: "That was in $300$ throws. Now there are $1000$." }, { v: "167", say: "That is for a fair dice. Use the results in the table." }, { v: "200", say: "That is for a $4$. Look at the $2$." }], other: "Find the relative frequency of a $2$, and multiply it by $1000$.", walk: [{ say: "A $2$ came up $42$ times in $300$ throws." }, { say: "Work out $\\frac{42}{300} \\times 1000$." }],
    })]),
  ], { short: "A dice is thrown $300$ times. The relative frequency of a $4$ is $0.2$.\n(a) Find $p$ and $q$.\n(b) How many times would you expect to throw a $2$ in $1000$ throws?" }),
  // s21_11 Q11(b)
  solve({
    id: "x8", say: "Part (i). Write your working.", read: "Read the whole question first.", card: PLAN_Q, scene: PLANS,
    short: "The table shows which plan people preferred. $52$ people preferred plan $C$.\n(i) Find how many people preferred plan $A$.",
    kind: workKind({
      ways: [
        [{ v: 260, name: "everyone surveyed", as: "52÷0.2", ask: { say: "$52$ people are $0.2$ of the total. How do you find it?", right: "$52 \\div 0.2$", wrong: [{ t: "$52 \\times 0.2$", say: "That is only about $10$, and $52$ people chose plan $C$." }], yes: "Yes. Work that out." } }, { v: 78, as: "0.3×260" }],
        [{ v: 26, name: "for 0.1", as: "52÷2" }, { v: 78, as: "26×3" }],
        [{ v: 1.5, name: "times as many", as: "0.3÷0.2" }, { v: 78, as: "1.5×52" }],
      ],
      also: [{ v: 130, name: "plan B" }],
      slips: [{ v: 10.4, say: "That is fewer than the $52$ people. To get the total, divide by $0.2$.", what: "dividing to get the total" }, { v: 15.6, say: "$0.3$ is the share of everyone who was asked, not of the $52$ people.", what: "what the relative frequency is a part of" }],
      end: "So $78$ people preferred plan $A$.",
    }),
  }),
  ...inQuestion(PLAN_Q, [
    ...tracked("the number of tries", [ask("x8-ii", "Part (ii). How many people were surveyed?", typing(PLANS), {
      answer: 260, form: named("everyone"), calc: true, dec: true, slips: [{ v: "130", say: "That is $78 + 52$. The people who preferred plan $B$ count too." }, { v: "10.4", say: "It can't be fewer than $52$ people. Divide, don't multiply." }, { v: "208", say: "Those are the people who did not choose plan $C$." }], other: "$52$ people are $0.2$ of everyone.", walk: [{ say: "$0.2$ is one fifth. So $52$ is one fifth of everyone." }, { say: "Work out $52 \\div 0.2$, or $5 \\times 52$." }],
    })]),
  ], { seen: true, short: "$52$ people preferred plan $C$.\n(ii) Calculate the total number of people surveyed." }),
]

// ── the check ────────────────────────────────────────────────────────────

const C1 = table("c1", "Way of coming", ["Bus", "Car", "Walk"], [18, 9, 23]), C1b = table("c1b", "Favourite sport", ["Cricket", "Football", "Hockey"], [31, 14, 15])
const C3 = table("c3", "Colour", ["Red", "Blue", "Green"], [24, 10, 16]), C3b = table("c3b", "Letter", ["A", "B", "C"], [12, 21, 7])
const EVEN: Chart = { names: ["1", "2", "3", "4", "5"], top: 120, ys: 20, x: "Number on the spinner" }
const looks = (id: string, say: string, C: Chart, hs: number[], fair: boolean, about: number, note: string) => pickBeat(id, say, on(bars(C, hs, { tex: hs.map((_, i) => i) })), {
  options: ["It looks fair", "It looks biased"], answer: fair ? 0 : 1, notes: { [fair ? 1 : 0]: `You would expect about $${about}$ of each number. ${fair ? "Are they close to that?" : "Are they all close to that?"}` }, rightNote: note, after: 3600,
})
const CHECK = checkUp("c", [
  pictured("relative frequency", ["The table shows how the $50$ students in a class came to school.", askP("c1", "Find the relative frequency of coming by bus.", typing(C1), {
    answer: [18, 50], lead: RF, slips: [{ v: "18÷32", say: "The bottom is all $50$ students." }, { v: "1÷3", say: "The three ways are not equally likely. Use the numbers in the table." }], other: "How many of the $50$ students came by bus?", walk: [{ say: "Put the number under “Bus” over $50$." }],
  })], ["$60$ people were asked which sport they like best. The table shows the results.", askP("c1-like", "One more. Find the relative frequency of football.", typing(C1b), {
    answer: [14, 60], lead: RF, slips: [{ v: "14÷46", say: "The bottom is all $60$ people." }, { v: "1÷3", say: "The three sports are not equally likely. Use the numbers in the table." }], other: "How many of the $60$ people chose football?", walk: [{ say: "Put the number under “Football” over $60$." }],
  })]),
  pictured("how many to expect", ["The probability that a seed grows is $0.85$. A farmer plants $400$ seeds.", ask("c2", "How many seeds would you expect to grow?", typing(whole([{ id: "g", v: 0.85, col: GREEN, name: "grows", tex: "0.85" }, { id: "n", v: 0.15 }], { levels: 1, over: [{ from: 0, to: 1, tex: "400\\ \\text{seeds}" }] })), {
    answer: 340, form: named("seeds"), calc: true, dec: true, slips: [{ v: "60", say: "Those are the seeds that don't grow." }, { v: "34", say: "Check where the point goes. $0.85$ is most of them." }], other: "Multiply the probability by how many seeds there are.", walk: [{ say: "Work out $0.85 \\times 400$." }],
  })], ["The probability that a bus is late is $0.15$. There are $200$ buses in a week.", ask("c2-like", "One more. How many buses would you expect to be late?", typing(whole([{ id: "g", v: 0.15, col: ORANGE, name: "late", tex: "0.15" }, { id: "n", v: 0.85 }], { levels: 1, over: [{ from: 0, to: 1, tex: "200\\ \\text{buses}" }] })), {
    answer: 30, form: named("late buses"), calc: true, dec: true, slips: [{ v: "170", say: "Those are the buses that are not late." }, { v: "3", say: "Check where the point goes. $0.1$ of $200$ is already $20$." }], other: "Multiply the probability by how many buses there are.", walk: [{ say: "Work out $0.15 \\times 200$." }],
  })]),
  pictured("using the results", ["A spinner is spun $50$ times. The table shows the results. Then it is spun $300$ times.", ask("c3", "How many times would you expect green in the $300$ spins?", typing(C3), {
    answer: 96, form: named("expected green"), calc: true, dec: true, slips: [{ v: "16", say: "That was in $50$ spins. Now there are $300$." }, { v: "100", say: "The three colours are not equally likely. Use the results in the table." }], other: "Find the relative frequency of green, and multiply it by $300$.", walk: [{ say: "Green came up $16$ times in $50$ spins." }, { say: "Work out $\\frac{16}{50} \\times 300$." }],
  })], ["A spinner is spun $40$ times. The table shows the results. Then it is spun $200$ times.", ask("c3-like", "One more. How many times would you expect $A$ in the $200$ spins?", typing(C3b), {
    answer: 60, form: named("expected A"), calc: true, dec: true, slips: [{ v: "12", say: "That was in $40$ spins. Now there are $200$." }, { v: "67", say: "The three letters are not equally likely. Use the results in the table." }], other: "Find the relative frequency of $A$, and multiply it by $200$.", walk: [{ say: "$A$ came up $12$ times in $40$ spins." }, { say: "Work out $\\frac{12}{40} \\times 200$." }],
  })]),
  pictured("the number of tries", ["A dice lands on $6$ on $45$ throws. The relative frequency of a $6$ is $0.3$.", ask("c4", "How many times was the dice thrown?", typing(whole([{ id: "s", v: 0.3, col: BLUE, name: "6", tex: "45" }, { id: "n", v: 0.7 }], { one: true })), {
    answer: 150, form: named("throws"), calc: true, dec: true, slips: [{ v: "13.5", say: "It can't be fewer than $45$ throws. Divide, don't multiply." }, { v: "105", say: "Those are the throws that were not a $6$." }], other: "$45$ throws are $0.3$ of all the throws. So divide.", walk: [{ say: "Work out $45 \\div 0.3$." }],
  })], ["A coin lands on heads $36$ times. The relative frequency of heads is $0.4$.", ask("c4-like", "One more. How many times was the coin tossed?", typing(whole([{ id: "s", v: 0.4, col: YELLOW, name: "heads", tex: "36" }, { id: "n", v: 0.6 }], { one: true })), {
    answer: 90, form: named("tosses"), calc: true, dec: true, slips: [{ v: "14.4", say: "It can't be fewer than $36$ tosses. Divide, don't multiply." }, { v: "54", say: "Those are the tosses that were not heads." }], other: "$36$ tosses are $0.4$ of all the tosses. So divide.", walk: [{ say: "Work out $36 \\div 0.4$." }],
  })]),
  pictured("fair or biased", ["A spinner with $5$ numbers is spun $300$ times. The chart shows the results.", looks("c5", "Is the spinner fair?", EVEN, [62, 57, 64, 58, 59], true, 60, "Yes. They are all close to $60$.")], ["A spinner with $5$ numbers is spun $300$ times. The chart shows the results.", looks("c5-like", "One more. Is this spinner fair?", EVEN, [31, 58, 62, 104, 45], false, 60, "Yes. $4$ came up far too often, and $1$ not often enough.")]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, relative frequency tells you how likely something is from what really happened.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Relative frequency is how many times it happened, over the number of tries.",
          "The more tries there are, the better it estimates the probability.",
          "To find how many to expect, multiply the probability by the number of tries.",
          "If the results are far from what you expect, it looks biased.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PINS, ...MORE, ...EXPECT, ...BIAS, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["p-look", "Dropping a pin"],
  ["g-more", "More tries"],
  ["e-fair", "How many to expect"],
  ["f-exp", "Fair or biased"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
