/**
 * Comparing data (9.2, the last lesson of Unit 9), on the number board with
 * the people, the tables, the curves and a sentence to finish.
 *
 * Two cricketers, a dot for each match. The student taps who usually scores
 * more, finds each middle dot, and then says it in words: on average, Umar
 * scored more runs. Hamza has the same median as Ali, but the dots are closer
 * together, so Hamza is more consistent, and the range shows it. One great
 * match is pulled out and only the range changes; every match is moved and
 * only the median changes. Then what can't be said: totals of groups of
 * different sizes, exact values from a grouped table, and bars on a scale that
 * doesn't start at 0.
 *
 * Exam questions (read from the printed papers; each curve is the printed one,
 * or goes through the printed table; answers from the mark schemes):
 * w22_22 Q2(a) → 18.9, 5, type A has more tomatoes, type A more consistent;
 * s25_12 Q16 → 32, 10, 8, yes because the interquartile range is lower;
 * w18_22 Q2(b)(c) → 118 to 120, 14 to 18, Lim's lighter on average, Ravi's more
 * consistent; w20_21 Q2(a) → 188 to 189, 37 to 39, 13.3%, B because its
 * interquartile range is smaller; w24_21 Q2(b)(i) → grouped, so individual
 * speeds not known; s12_12 Q23(b)(c)(d) → 4 < t ≤ 8, 13, the longest is in the
 * group 16 < t ≤ 20 but may not be 20; s16_22 Q3(a)(b) → 1.64, 2, 0, a reason;
 * w19_11 Q18 → 501, 1.6, 500.2 and 1.6.
 *
 * Colours: dots blue; the median orange; the range, the middle half and what is
 * pulled or looked at yellow; the second of two groups pink.
 */

import { applyParts } from "../chapter"
import { atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, resetBeat } from "./scene"
import { type Beat, ask, askBoxes, inQuestion, look, multiBox, pickBeat, qIntro, room, stack, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, speak, tapOn } from "./stat-kit"
import { type FT, askTableMode, askTableRange, ftable, groupedTable, ownMean, ownMedian, tapModal } from "./freqtable"
import { type CF, type CO, diagram } from "./cumfreq"
import { askIqr, printed, readAbove, readCurve, says } from "./cumread"
import { type Hist, histo } from "./hist"
import { type Player, type RowO, cups, facts, inGroups, matches, middle, pullDot, rangeOf, slideIn, twoGroups } from "./compare"
import { finish, wordsOf } from "./sentence"

const words = (t: string) => `\\text{${t}}`
/** A picture with nothing to type. */
const on = (f: (S: Scene) => void) => (S: Scene) => { pic(S); f(S) }
/** A picture over the keypad. */
const typing = (f: (S: Scene) => void) => (S: Scene) => { keys(S); f(S) }

// ── 1. who scores more ───────────────────────────────────────────────────

const ALI: Player = { id: "al", name: "Ali", vals: [5, 15, 25, 30, 40, 50, 60] }
const UMAR: Player = { id: "um", name: "Umar", vals: [25, 35, 40, 45, 50, 60, 70] }
const HAMZA: Player = { id: "ha", name: "Hamza", vals: [20, 25, 30, 30, 30, 35, 40] }
const two = (B: Player, a: RowO = {}, b: RowO = {}, more = {}) => matches([ALI, B], [a, b], more)
const md = (P: Player) => `median $${P.vals[middle(P)]}$`, sp = (v: number) => `range $${v}$`

/** Tap a player's middle dot: any dot with the middle score will do. */
const tapMid = (id: string, text: string, P: Player, board: (o: { tap?: boolean; found?: boolean }) => (S: Scene) => void, then: string, wait = 4200): Beat =>
  tapOn(id, text, on(board({ tap: true })), {
    check: (_S, k) => {
      if (!k.startsWith(P.id)) return `That dot isn't one of ${P.name}'s.`
      const i = Number(k.slice(2)), v = P.vals[i]
      if (v === P.vals[middle(P)]) return true
      const left = P.vals.filter(x => x < v).length, right = P.vals.filter(x => x > v).length
      return `There are $${left}$ dots on the left of that one, and $${right}$ on the right.`
    },
    walk: [{ say: `Count in from both ends of ${P.name}'s dots.` }, { say: "There are $7$ dots. The middle one has $3$ on each side." }],
    then: S => { board({ found: true })(S); speak(S, then) }, wait,
  })

const MORE: Beat[] = [
  watch("s-dots", "Ali and Umar each played $7$ cricket matches. One dot shows the runs from one match.", on(two(UMAR)), 6),
  tapOn("s-more", "Who usually scores more runs? Tap that player's dots.", on(two(UMAR, {}, {}, { tap: "box", want: "box:um" })), {
    check: (_S, k) => k === "um" || "Look at where most of the dots are. More runs is further to the right.",
    then: S => speak(S, "Most of Umar's dots are further to the right. So Umar usually scores more."), wait: 4600,
  }),
  tapMid("s-mid", "We can show this with a number. Tap the middle one of Ali's $7$ dots.", ALI, o => two(UMAR, { mid: o.found ? md(ALI) : undefined }, { dim: true }, o.tap ? { tap: "dot", want: "dot:al3" } : {}), "That is the median. Ali's median is $30$ runs."),
  tapMid("s-mid2", "Now tap Umar's middle dot.", UMAR, o => two(UMAR, { mid: md(ALI) }, { mid: o.found ? md(UMAR) : undefined }, o.tap ? { tap: "dot", want: "dot:um3" } : {}), "Umar's median is $45$ runs. That is $15$ more than Ali's."),
  finish("s-say", "Now say what that means. Tap the words to finish the sentence.", on(two(UMAR, { mid: md(ALI) }, { mid: md(UMAR) })), {
    sentence: "On average, {Ali|Umar} scored {more|fewer} runs.", want: ["Umar", "more"],
    check: w => (w[0] === "Umar") === (w[1] === "more") || "Look at the medians. Umar's is $45$ and Ali's is only $30$.",
    hints: [{ say: "Look at the two medians. Which one is bigger?" }, { say: "Umar's median is bigger, so Umar usually scores more." }],
    then: S => speak(S, "That is a good comment. It says who, and it says what they have more of."), wait: 5200,
  }),
  tapOn("s-not", "Umar doesn't score more every time. Tap one of Ali's matches that beats Umar's lowest.", on(two(UMAR, {}, { lit: [0] }, { tap: "dot", want: "dot:al5" })), {
    check: (_S, k) => {
      if (k.startsWith("um")) return "That is one of Umar's. Tap one of Ali's dots."
      const v = ALI.vals[Number(k.slice(2))]
      return v > 25 || (v === 25 ? "That one is the same as Umar's lowest. Find one with more." : `Ali only got $${v}$ there. Umar's lowest is $25$.`)
    },
    walk: [{ say: "Umar's lowest match has a yellow ring. It is $25$ runs." }, { say: "Tap an Ali dot that is further to the right than that." }],
    then: (S, k) => { const i = Number(k.slice(2)); two(UMAR, { lit: [i] }, { lit: [0] })(S); speak(S, `Ali got $${ALI.vals[i]}$ there, and Umar once got only $25$. So we say *on average*, not *always*.`) }, wait: 6400,
  }),
]

// ── 2. who is more consistent ────────────────────────────────────────────

const hint = (say: string, show?: (S: Scene) => void) => ({ say, ...(show ? { show } : {}) })
const askR = (id: string, text: string, P: Player, board: (r?: string | true) => (S: Scene) => void, wait = 3200): Beat => {
  const hi = Math.max(...P.vals), lo = Math.min(...P.vals)
  return ask(id, text, typing(board(true)), {
    answer: hi - lo, calc: true, form: says("range"), slips: [{ v: String(hi), say: `That is the highest score. Now take away the lowest, $${lo}$.` }, { v: String(lo), say: "That is the lowest score. How far is it to the highest?" }, { v: "6", say: "Count the runs along the scale, not the dots." }, { v: String(P.vals[middle(P)]), say: "That is the median. For the range, use the highest and the lowest." }],
    other: `Take ${P.name}'s lowest score away from the highest.`, walk: [{ say: `${P.name}'s highest score is $${hi}$ and the lowest is $${lo}$.` }, { say: `Work out $${hi} - ${lo}$.` }],
    then: board(sp(hi - lo)), wait,
  })
}
const SAME: Beat[] = [
  watch("c-new", "Now here are Hamza's $7$ matches, next to Ali's.", on(two(HAMZA, { mid: md(ALI) })), 4.6),
  tapMid("c-mid", "Tap Hamza's middle dot.", HAMZA, o => two(HAMZA, { mid: md(ALI) }, { mid: o.found ? md(HAMZA) : undefined }, o.tap ? { tap: "dot", want: "dot:ha3" } : {}), "Hamza's median is $30$ too. So on average, Ali and Hamza score the same.", 5000),
  tapOn("c-close", "But their dots don't look the same. Whose dots are closer together? Tap them.", on(two(HAMZA, {}, {}, { tap: "box", want: "box:ha" })), {
    check: (_S, k) => k === "ha" || "Ali has very low scores and very high ones. Those dots are far apart.",
    then: S => speak(S, "Hamza scores about the same in every match. We say Hamza is more *consistent*."), wait: 5600,
  }),
  askR("c-range", "We can show this with a number too. What is the range of Ali's runs?", ALI, r => two(HAMZA, { span: r, lit: r === true ? [0, 6] : [] }, { dim: true })),
  askR("c-range2", "Now find the range of Hamza's runs.", HAMZA, r => two(HAMZA, { span: sp(rangeOf(ALI)) }, { span: r, lit: r === true ? [0, 6] : [] })),
  pickBeat("c-small", "Hamza is more consistent. Is Hamza's range bigger or smaller than Ali's?", on(two(HAMZA, { span: sp(rangeOf(ALI)) }, { span: sp(rangeOf(HAMZA)) })), {
    options: ["Bigger", "Smaller"], answer: 1, notes: { 0: "Look at the two arrows. Hamza's is the short one." },
    rightNote: "A smaller range means the numbers are closer together, so they are more consistent.", after: 5600,
  }),
  finish("c-say", "Now finish a sentence about how consistent they are.", on(two(HAMZA, { span: sp(rangeOf(ALI)) }, { span: sp(rangeOf(HAMZA)) })), {
    sentence: "{Ali|Hamza} is {more|less} consistent.", want: ["Hamza", "more"],
    check: w => (w[0] === "Hamza") === (w[1] === "more") || "The smaller range is more consistent. Hamza's is $20$ and Ali's is $55$.",
    hints: [{ say: "Look at the two ranges. Which one is smaller?" }, { say: "Hamza's range is smaller, so Hamza's scores are closer together." }],
    then: S => speak(S, "So there are two things to compare. One is the average. The other is how spread out the numbers are."), wait: 6400,
  }),
]

// ── 3. when the numbers change ───────────────────────────────────────────

const best = (v: number): Player => ({ ...HAMZA, vals: [...HAMZA.vals.slice(0, 6), v] })
const moved = (by: number): Player => ({ ...HAMZA, vals: HAMZA.vals.map(v => v + by) })
const IQ = "interquartile range $10$"
const CHANGE: Beat[] = [
  pullDot("u-pull", "Hamza has one great match. Pull the last dot to $90$, and watch the range.", {
    from: 40, to: 90, draw: (v, live) => matches([best(v)], [{ span: sp(v - 20), half: IQ }], live ? { gripOn: [0, 6, 40, 90] } : {}),
    slip: v => `That is $${v}$ runs. Pull it on to $90$.`, then: S => speak(S, "The range went from $20$ to $70$. The interquartile range is still $10$."), wait: 6000,
  }),
  pickBeat("u-pick", "The other $6$ matches are still close together. Which number still shows that?", on(matches([best(90)], [{ span: sp(70), half: IQ }])), {
    options: ["The range", "The interquartile range"], answer: 1, notes: { 0: "The range is $70$ now, because of one match." },
    rightNote: "The interquartile range only looks at the middle half. One very high number doesn't change it.", after: 6000,
  }),
  pullDot("m-pull", "The scorer missed $10$ runs in every match. Pull the dots until each match has $10$ more.", {
    from: 40, to: 50, draw: (v, live) => matches([moved(v - 40)], [{ span: sp(20), mid: `median $${30 + v - 40}$` }], live ? { gripOn: [0, 6, 30, 70] } : {}),
    slip: v => (v < 40 ? "That takes runs away. Every match needs $10$ more." : `That is $${v - 40}$ more in every match. We need $10$ more.`), then: S => speak(S, "Every match has $10$ more runs, so the median is $10$ more too."), wait: 5000,
  }),
  pickBeat("m-pick", "What happened to the range?", on(matches([moved(10)], [{ span: sp(20), mid: "median $40$" }])), {
    options: ["It went up by $10$", "It stayed the same"], answer: 1, notes: { 0: "The highest went up by $10$, but so did the lowest." },
    rightNote: "The dots all moved together, so they are just as far apart. The range is still $20$.", after: 5600,
  }),
]

// ── 4. a fair comparison ─────────────────────────────────────────────────

const CA = { name: "Class A", n: 10, total: "$120$ marks" }, CB = { name: "Class B", n: 20, total: "$200$ marks" }
const askMean = (id: string, text: string, k: 0 | 1, means: (string | null)[]): Beat => {
  const n = [10, 20][k], t = [120, 200][k]
  return ask(id, text, typing(twoGroups(CA, CB, { lit: k, means })), {
    answer: t / n, calc: true, form: says("mean", "marks"), slips: [{ v: String(t), say: `That is all of their marks together. Share them out between the $${n}$ students.` }, { v: String(n), say: `That is how many students there are. Divide the $${t}$ marks by it.` }],
    other: `Share the $${t}$ marks out between the $${n}$ students.`, walk: [{ say: `There are $${t}$ marks and $${n}$ students.` }, { say: `Work out $${t} \\div ${n}$.` }], wait: 2600,
    then: twoGroups(CA, CB, { lit: k, means: k ? ["mean $12$", "mean $10$"] : ["mean $12$", null] }),
  })
}
const FAIR: Beat[] = [
  watch("f-look", "Two classes took the same test. Class B got more marks, but it has more students too.", on(twoGroups(CA, CB, { means: [null, null] })), 7),
  askMean("f-a", "So find the mean for each class. Class A has $10$ students and $120$ marks.", 0, [null, null]),
  askMean("f-b", "Class B has $20$ students and $200$ marks. What is the mean?", 1, ["mean $12$", null]),
  finish("f-say", "Which class did better? Finish the sentence.", on(twoGroups(CA, CB, { means: ["mean $12$", "mean $10$"] })), {
    sentence: "On average, class {A|B} got {more|fewer} marks.", want: ["A", "more"],
    check: w => (w[0] === "A") === (w[1] === "more") || "Compare the means. Class A has $12$ and class B has $10$.",
    hints: [{ say: "Don't use the totals. Look at the two means." }, { say: "Class A's mean is $12$, and class B's is only $10$." }],
    then: S => speak(S, "Class B only has more marks because it has more students. So compare averages, not totals."), wait: 6400,
  }),
]

// ── 5. what we can't be sure of ──────────────────────────────────────────

const SURE: Beat[] = [
  watch("g-look", "$10$ people did a puzzle. We only know how many people are in each group.", on(inGroups(26, false, false)), 5.6),
  slideIn("g-slide", "$2$ people took from $20$ to $30$ minutes. Move the last dot to a new place in that group.", "The group still has $2$ people. So we can't tell exactly what the longest time was."),
  pickBeat("g-pick", "Sara says the longest time was $30$ minutes. What should we tell Sara?", on(inGroups(30)), {
    options: ["Yes, it was $30$", "It may not be $30$"], answer: 1, notes: { 0: "It could be $30$. It could also be $24$, and the groups would look the same." },
    rightNote: "It could be anything in that group. So we say it *may not be* $30$.", after: 5000,
  }),
  pickBeat("g-chart", "Shop B's bar is three times as tall. Did shop B sell three times as many cups?", on(cups(90)), {
    options: ["Yes", "No"], answer: 1, notes: { 0: "Read the numbers up the side. Shop A sold $92$ cups and shop B sold $96$." },
    then: S => cups(0)(S), rightNote: "The numbers up the side started at $90$. When they start at $0$, the bars are almost the same.", after: 7000,
  }),
]

// ── exam questions ───────────────────────────────────────────────────────

const steps = (a: number, d: number, ys: number[], more: Vec[] = []): Vec[] => [...ys.map((y, i): Vec => [Number((a + i * d).toFixed(4)), y]), ...more].sort((p, q) => p[0] - q[0])
const curve = (C: CF, o: CO = {}) => (S: Scene) => { pic(S); diagram(C, { on: [], curve: true, ...o })(S) }
const num = (S: Scene, k: string, d: number) => (S.saved[k] as number | undefined) ?? d

const TOM: FT = { id: "tom", v: "Number of\ntomatoes", f: "Frequency", vals: [17, 18, 19, 20, 21, 22], fs: [5, 2, 7, 3, 2, 1], what: "tomatoes", who: "plants", one: "plant" }
const tomFacts = (lit?: number) => facts("tom", ["Mean", "Range"], [["Type A", 18.9, 5], ["Type B", 17.1, 8]], lit)

const JOUR = printed({ id: "jrn", who: "people", pts: steps(10, 2.5, [0, 2.4, 5.5, 8.8, 12.4, 16.1, 20, 24.4, 30, 44.7, 60, 68.4, 72, 73.8, 75.1, 76.1, 77.1, 77.9, 78.6, 79.3, 80], [[32, 40]]), x: [10, 60], y: [0, 80], xs: 10, ys: 10, xm: 2, ym: 2, step: [0.5, 1], xName: "Journey time (minutes)", unit: t => `${t} minutes` })
const jayFacts = (o: { lit?: number; tap?: boolean } = {}) => (S: Scene) => {
  facts("jay", ["Home\nto work", "Work\nto home"], [["Median", `$${num(S, "jrn-m", 32)}$ min`, "$35$ min"], ["Interquartile range", `$${num(S, "jrn-q", 10)}$ min`, "$15$ min"]])(S)
  const T = S.dtable!
  T.lit = o.lit === undefined ? [] : [`r${o.lit}`]
  if (o.tap) { T.tap = "row"; T.want = "r1" }
}

const LIM = printed({ id: "lim", who: "tomatoes", pts: [[80, 0], [100, 20], [110, 48], [120, 112], [130, 158], [140, 184], [160, 200]], x: [80, 160], y: [0, 200], xs: 10, ys: 20, xm: 2, ym: 4, step: [1, 1], xName: "Mass (grams)", unit: t => `${t} g` })
const limFacts = (S: Scene) => facts("lim", ["Median", "Interquartile\nrange"], [["Lim", `$${num(S, "lim-m", 118)}$ g`, `$${num(S, "lim-q", 18)}$ g`], ["Ravi", "$124$ g", "$12$ g"]])(S)
const LIMS = "The masses of {Lim's|Ravi's} tomatoes are {higher on average|lower on average|more consistent|less consistent}."
const about = (w: string[]) => (/average/.test(w[1]) ? "median" : "spread")
const limTrue = (w: string[], S: Scene) => {
  if (about(w) === "median") return (w[0] === "Lim's") === /lower/.test(w[1]) || `Compare the medians. Lim's is $${num(S, "lim-m", 118)}$ g and Ravi's is $124$ g.`
  return (w[0] === "Ravi's") === /more/.test(w[1]) || `The smaller interquartile range is more consistent. Lim's is $${num(S, "lim-q", 18)}$ g and Ravi's is $12$ g.`
}

const POT = printed({ id: "pot", who: "potatoes", pts: steps(120, 10, [0, 1.1, 2.6, 4.8, 8.1, 15.1, 23.5, 31.3, 39, 46.3, 51.8, 55.3, 57.6, 59.1, 60]), x: [120, 260], y: [0, 70], xs: 20, ys: 10, xm: 2, ym: 2, step: [1, 1], xName: "Mass (g)", unit: t => `${t} g` })
const potFacts = (S: Scene) => facts("pot", ["Median", "Interquartile\nrange"], [["Variety A", `$${num(S, "pot-m", 188)}$ g`, `$${num(S, "pot-q", 38)}$ g`], ["Variety B", "$175$ g", "$30$ g"]])(S)

const CARS: Hist = {
  T: groupedTable({ id: "spd", v: "Speed\n($s$ km/h)", f: "Frequency", letter: "s", ends: [[20, 30], [30, 40], [40, 45], [45, 50], [50, 70]], fs: [24, 46, 44, 38, 28], what: "speeds", who: "vehicles", one: "vehicle" }),
  x: [20, 70], y: [0, 10], xs: 10, ys: 1, xm: 1, ym: 0.2, step: [1, 0.1], xName: "Speed (km/h)", unit: t => `${t} km/h`,
}
const PUZ = groupedTable({ id: "puz", v: "Time\n($t$ minutes)", f: "Frequency", letter: "t", ends: [[0, 4], [4, 8], [8, 12], [12, 16], [16, 20]], fs: [4, 8, 7, 4, 2], what: "minutes", who: "people", one: "person" })
const KIDS: FT = { id: "kids", v: "Number of\nchildren", f: "Frequency", vals: [0, 1, 2, 3, 4], fs: [7, 5, 6, 4, 3], what: "children", who: "women", one: "woman" }
const CER = printed({ id: "cer", who: "packets", pts: steps(498, 0.5, [0, 3.3, 7.5, 11.9, 19.8, 34.8, 60, 76.6, 89.9, 98.3, 104, 108, 112, 116, 120], [[500.4, 30]]), x: [497, 506], y: [0, 140], xs: 1, ys: 20, xm: 0.2, ym: 4, step: [0.1, 1], xName: "Mass (grams)", unit: t => `${t} g` })

const EXAM: Beat[] = [
  // w22_22 Q2(a)
  ...inQuestion("2 (a) Marco grows two types of tomato plants, type A and type B.\nHe counts the number of tomatoes growing on each tomato plant.\nThe results for type A plants are shown in the table.\n(i) Calculate the mean number of tomatoes per plant.\n(ii) Calculate the range.\n(iii) The mean number of tomatoes per plant for type B plants is $17.1$ and the range is $8$.\nMake two comments comparing the number of tomatoes growing on type A and type B plants.", [
    qIntro("x1-intro", on(ftable(TOM)), { say: "Here is a question from a past paper. We'll do it together.", after: 9 }),
    ownMean("x1-mean", "Part (i). Multiply each number of tomatoes by its frequency. Then find the mean.", TOM, { wait: 3000 }),
    askTableRange("x1-range", "Part (ii). What is the range?", TOM),
    finish("x1-one", "Part (iii). Start with the average. Compare the two means.", on(tomFacts(0)), {
      sentence: "On average, type {A|B} plants have {more|fewer} tomatoes.", want: ["A", "more"],
      check: w => (w[0] === "A") === (w[1] === "more") || "Look at the means. Type A has $18.9$ and type B has $17.1$.",
      hints: [{ say: "Look at the means. Which type has the bigger one?" }], wait: 3000,
    }),
    finish("x1-two", "Now the second comment. Compare the two ranges.", on(tomFacts(1)), {
      sentence: "The number of tomatoes is {more|less} consistent for type {A|B}.", want: ["more", "A"], above: "x1-one",
      check: w => (w[1] === "A") === (w[0] === "more") || "The smaller range is more consistent. Type A has $5$ and type B has $8$.",
      hints: [{ say: "Look at the ranges. The smaller one is more consistent." }], then: S => speak(S, "That is two comments. One is about the average, and one is about the spread."), wait: 5200,
    }),
  ], { short: "(i) Calculate the mean number of tomatoes per plant.\n(ii) Calculate the range.", shorts: Object.fromEntries(["x1-one", "x1-two"].map(k => [k, "(iii) Make two comments comparing the number of tomatoes growing on type A and type B plants."])) }),
  // s25_12 Q16
  ...inQuestion("16 A group of $80$ people each record their journey time from home to work one day.\nThe cumulative frequency diagram shows the results.\n(a) Use the cumulative frequency diagram to find an estimate of\n(i) the median\n(ii) the interquartile range\n(iii) the number of people who had a journey time of $40$ minutes or more.\n(b) Each of the $80$ people also record their journey time from work to home that day.\nThe table shows the results.\nJay says:\n“The journey times from home to work are more consistent than the journey times from work to home.”\nIs Jay correct?\nExplain how you decide.", [
    qIntro("x2-intro", curve(JOUR), { say: "This one uses a curve. We'll do it together too.", after: 10 }),
    readCurve("x2-m", "Half of the $80$ people is $40$. Go across from $40$ to find the median.", JOUR, { y: 40, keep: "jrn-m", form: says("median", "minutes") }),
    askIqr("x2-q", "Now find the two quartiles. They are at $20$ and $60$.", JOUR, { unit: "minutes", keep: "jrn-q" }),
    readAbove("x2-more", "How many people took $40$ minutes or more?", JOUR, { x: 40, form: says("people"), below: "took less than $40$ minutes" }),
    tapOn("x2-tap", "Now part (b). Jay is talking about *consistent* times. Tap the line of the table that helps.", on(jayFacts({ tap: true })), {
      check: (_S, k) => k === "r1" || "The median is about the average time. We want the one that shows how spread out the times are.",
      then: S => { jayFacts({ lit: 1 })(S); speak(S, "The interquartile range shows how spread out the times are.") }, wait: 3800,
    }),
    finish("x2-jay", "So is Jay correct? Finish the answer.", on(jayFacts({ lit: 1 })), {
      sentence: "{Yes|No}, because the interquartile range is {smaller|bigger} from {home to work|work to home}.", want: ["Yes", "smaller", "home to work"],
      check: (w, S) => (w[1] === "smaller") !== (w[2] === "home to work") ? `Home to work is $${num(S, "jrn-q", 10)}$ minutes, and work to home is $15$ minutes.` : w[0] === "Yes" || "That reason is true. A smaller interquartile range is more consistent, so what does that say about Jay?",
      hints: [{ say: "Which way has the smaller interquartile range?" }, { say: "Home to work has the smaller one. So those times are more consistent." }], wait: 3800,
    }),
  ], {
    short: "(a) Find an estimate of\n(i) the median (ii) the interquartile range\n(iii) the number of people who had a journey time of $40$ minutes or more.",
    shorts: Object.fromEntries(["x2-tap", "x2-jay"].map(k => [k, "(b) Jay says: “The journey times from home to work are more consistent than the journey times from work to home.”\nIs Jay correct? Explain how you decide."])),
  }),
  // w18_22 Q2(b)(c)
  ...inQuestion("2 Lim grows tomatoes.\nThe masses, $m$ grams, of $200$ of her tomatoes are recorded.\n(b) Use your diagram to estimate\n(i) the median,\n(ii) the interquartile range.\n(c) Ravi also grows tomatoes.\nThe masses of $200$ of his tomatoes are also recorded.\nFor Ravi's tomatoes, the median mass was $124$ g and the interquartile range of the masses was $12$ g.\nMake two comments comparing the masses of tomatoes grown by Lim with those grown by Ravi.", [
    qIntro("x3-intro", curve(LIM), { say: "Do this one on your own. The diagram from part (a) is drawn for you.", after: 9 }),
    ...tracked("the median", [readCurve("x3-m", "Part (b)(i). Find the median.", LIM, { y: 100, keep: "lim-m", form: says("median", "g"), walk: [{ say: "There are $200$ tomatoes. Half of them is $100$." }] })]),
    ...tracked("the interquartile range", [askIqr("x3-q", "Part (b)(ii). Find the interquartile range.", LIM, { unit: "g", keep: "lim-q" })]),
    ...tracked("the first comment", [finish("x3-one", "Part (c). Make your first comment.", on(limFacts), {
      sentence: LIMS, want: ["Lim's", "lower on average"], check: limTrue, wait: 2800,
      hints: [{ say: "Start with the medians. Whose is bigger?" }, { say: "The bigger median means the masses are higher on average." }],
    })]),
    ...tracked("the second comment", [finish("x3-two", "Now make a different comment.", on(limFacts), {
      sentence: LIMS, want: S => (about(wordsOf(S, "x3-one") ?? ["", "average"]) === "median" ? ["Ravi's", "more consistent"] : ["Lim's", "lower on average"]), above: "x3-one", wait: 3600,
      check: (w, S) => { const was = about(wordsOf(S, "x3-one") ?? ["", "average"]); return about(w) === was ? (was === "median" ? "You have already compared the medians. Now compare the interquartile ranges." : "You have already compared the interquartile ranges. Now compare the medians.") : limTrue(w, S) },
      hints: [{ say: "Look at the numbers you haven't used yet." }, { say: "The smaller interquartile range is more consistent." }],
    })]),
  ], { short: "(b) Use your diagram to estimate\n(i) the median, (ii) the interquartile range.", shorts: Object.fromEntries(["x3-one", "x3-two"].map(k => [k, "(c) Make two comments comparing the masses of tomatoes grown by Lim with those grown by Ravi."])) }),
  // w20_21 Q2(a)
  ...inQuestion("2 (a) The cumulative frequency diagram shows the masses, in grams, of $60$ potatoes of variety A.\n(i) Use the diagram to estimate\n(a) the median,\n(b) the interquartile range.\n(ii) Potatoes with a mass greater than $220$ g are sold as baking potatoes.\nFind the percentage of the potatoes that are sold as baking potatoes.\n(iii) The masses of $60$ potatoes of variety B are also measured.\nFor variety B, the median is $175$ g and the interquartile range is $30$ g.\nKali wants to buy potatoes that are more consistent in mass.\nShould she choose variety A or variety B?\nExplain how you decide.", [
    qIntro("x4-intro", curve(POT), { say: "Here is the next one.", after: 10 }),
    ...tracked("the median", [readCurve("x4-m", "Part (i)(a). Find the median.", POT, { y: 30, keep: "pot-m", form: says("median", "g"), walk: [{ say: "There are $60$ potatoes. Half of them is $30$." }] })]),
    ...tracked("the interquartile range", [askIqr("x4-q", "Part (i)(b). Find the interquartile range.", POT, { unit: "g", keep: "pot-q" })]),
    ...tracked("the percentage", [readAbove("x4-pc", "Part (ii). What percentage are sold as baking potatoes?", POT, { x: 220, percent: true, form: says("percentage", "%"), below: "are $220$ g or less" })]),
    ...tracked("choosing with a reason", [finish("x4-why", "Part (iii). Which variety should Kali choose, and why?", on(potFacts), {
      sentence: "Variety {A|B}, because its {median|interquartile range} is {smaller|bigger}.", want: ["B", "interquartile range", "smaller"],
      check: (w, S) => {
        if (w[1] === "median") return "The median is about the average mass. Kali wants masses that are *consistent*."
        const small = w[2] === "smaller"
        if ((w[0] === "B") !== small) return `Variety A's is $${num(S, "pot-q", 38)}$ g, and variety B's is $30$ g.`
        return w[0] === "B" || "That is true. But a bigger interquartile range means the masses are less consistent."
      },
      hints: [{ say: "Kali wants *consistent* masses. Which number shows how spread out they are?" }, { say: "The smaller interquartile range is more consistent." }], wait: 3600,
    })]),
  ], {
    short: "(i) Use the diagram to estimate\n(a) the median, (b) the interquartile range.",
    shorts: { "x4-pc": "(ii) Potatoes with a mass greater than $220$ g are sold as baking potatoes.\nFind the percentage of the potatoes that are sold as baking potatoes.", "x4-why": "(iii) Kali wants to buy potatoes that are more consistent in mass.\nShould she choose variety A or variety B? Explain how you decide." },
  }),
  // w24_21 Q2(b)(i)
  ...inQuestion("2 (b) The histogram shows the speeds of vehicles passing the checkpoint in the afternoon.\n(i) Sanjay says the histogram shows that the range of the speeds is $50$ km/h.\nExplain why he may not be correct.", [
    qIntro("x5-intro", on(histo(CARS)), { say: "This is a new kind of question, so we'll do it together.", after: 7 }),
    tapOn("x5-tap", "The slowest vehicle is in one of these bars. Tap that bar.", on(histo(CARS, { tap: "area", want: ["spdb0"], still: true })), {
      check: (_S, k) => k === "spdb0" || "Speeds go up from left to right. The slowest one is in the first bar.",
      then: S => { histo(CARS, { lit: [0], still: true })(S); speak(S, "Its speed is somewhere from $20$ to $30$ km/h. We don't know exactly where.") }, wait: 5000,
    }),
    ask("x5-fifty", "Sanjay got $50$ by using the two ends of the histogram. What did Sanjay take away from $70$?", typing(histo(CARS, { still: true })), {
      answer: 20, form: (_S, box) => row([atom("sa", "70"), op("sm", "-"), box, op("se", "="), atom("sb", "50")]), other: "Look at where the first bar starts.", walk: [{ say: "The last bar ends at $70$. Look at where the first bar starts." }], wait: 2600,
    }),
    finish("x5-why", "But was any vehicle really going at $20$ or at $70$? Finish the reason.", on(histo(CARS, { lit: [0, 4], still: true })), {
      sentence: "The speeds are in groups, so we {know|don't know} the exact {speeds|number of vehicles}.", want: ["don't know", "speeds"],
      check: w => w[1] === "speeds" ? w[0] === "don't know" || "The histogram only shows groups. Can you see how fast each vehicle was going?" : w[0] === "know" ? "That is true, but Sanjay is talking about the range of the *speeds*." : "The areas of the bars do tell us how many vehicles there are.",
      hints: [{ say: "The range needs the slowest speed and the fastest speed." }, { say: "The histogram doesn't show those exact speeds." }],
      then: S => speak(S, "The slowest may have been going at $24$, and the fastest at $63$. So the range may not be $50$."), wait: 5600,
    }),
  ], { short: "(i) Sanjay says the histogram shows that the range of the speeds is $50$ km/h.\nExplain why he may not be correct." }),
  // s12_12 Q23(b)(c)(d)
  ...inQuestion("23 The table summarises the times, in minutes, taken by a group of people to complete a puzzle.\n(b) Write down the modal class.\n(c) How many people took more than $8$ minutes to complete the puzzle?\n(d) Imran says:\n‘The longest time to complete the puzzle was $20$ minutes.’\nExplain why he may not be correct.", [
    qIntro("x6-intro", on(ftable(PUZ)), { say: "Do this one on your own.", after: 7 }),
    ...tracked("the modal class", [tapModal("x6-b", "Part (b). Tap the modal class.", PUZ)]),
    ...tracked("adding the right groups", [ask("x6-c", "Part (c). How many people took more than $8$ minutes?", typing(ftable(PUZ)), {
      answer: 13, form: says("people"), slips: [{ v: "12", say: "Those took $8$ minutes or less. We want the others." }, { v: "7", say: "The groups after $8$ to $12$ took more than $8$ minutes too." }, { v: "21", say: "You added the $4$ to $8$ group too. Those people took $8$ minutes or less." }, { v: "6", say: "The people in the $8$ to $12$ group took more than $8$ minutes too." }],
      other: "Add up the frequencies of the groups after $8$ minutes.", walk: [{ say: "Three groups are after $8$ minutes.", show: ftable(PUZ, { lit: ["r2", "r3", "r4"] }) }, { say: "Add their frequencies, $7 + 4 + 2$." }], then: ftable(PUZ, { lit: ["r2", "r3", "r4"] }),
    })]),
    ...tracked("saying why he may not be right", [finish("x6-d", "Part (d). Finish the reason.", on(ftable(PUZ)), {
      sentence: "The longest time is in the group {$12 < t \\leqslant 16$|$16 < t \\leqslant 20$}, but it {must be|may not be} $20$ minutes.", want: ["$16 < t \\leqslant 20$", "may not be"],
      check: w => w[0].startsWith("$12") ? "Two people took longer than that. Look at the last group." : w[1] === "may not be" || "It could be $17$ or $18$ minutes, and the table would look the same.",
      hints: [{ say: "Which group has the longest times in it?" }, { say: "The table doesn't show the exact times in that group." }], then: ftable(PUZ, { lit: ["r4"] }), wait: 3400,
    })]),
  ], { short: "(b) Write down the modal class.\n(c) How many people took more than $8$ minutes to complete the puzzle?", shorts: { "x6-d": "(d) Imran says: ‘The longest time to complete the puzzle was $20$ minutes.’\nExplain why he may not be correct." } }),
  // s16_22 Q3(a)(b)
  ...inQuestion("3 Steven asked $25$ women how many children they have.\nThe results are summarised in the table below.\n(a) Find\n(i) the mean,\n(ii) the median,\n(iii) the mode.\n(b) Steven says that the mode is the average that best represents the data.\nExplain why Steven is wrong.", [
    qIntro("x7-intro", on(ftable(KIDS)), { say: "Do part (a) of this one on your own.", after: 7 }),
    ...tracked("the mean", [ownMean("x7-mean", "Part (a)(i). Find the mean.", KIDS)]),
    ...tracked("the median", [ownMedian("x7-med", "Part (a)(ii). Find the median.", KIDS)]),
    ...tracked("the mode", [askTableMode("x7-mode", "Part (a)(iii). Find the mode.", KIDS)]),
    ask("x7-some", "We'll do part (b) together. How many of the $25$ women have at least one child?", typing(ftable(KIDS)), {
      answer: 18, form: says("women"), slips: [{ v: "7", say: "Those are the women with no children. We want all the others." }, { v: "5", say: "Those have exactly one child. Women with $2$, $3$ or $4$ count too." }], other: "Take the $7$ women with no children away from $25$.",
      walk: [{ say: "$7$ women have no children." }, { say: "All the others have at least one. Work out $25 - 7$." }], then: ftable(KIDS, { lit: ["r1", "r2", "r3", "r4"] }), wait: 2800,
    }),
    finish("x7-why", "The mode is $0$. Finish the reason why Steven is wrong.", on(ftable(KIDS, { lit: ["r1", "r2", "r3", "r4"] })), {
      sentence: "Most of the women have {no children|at least one child}, so $0$ is {a good|not a good} average here.", want: ["at least one child", "not a good"],
      check: w => w[0] === "no children" ? "Only $7$ of the $25$ women have no children. The other $18$ do." : w[1] === "not a good" || "If most women have at least one child, does $0$ describe them well?",
      hints: [{ say: "$18$ of the $25$ women have at least one child." }, { say: "So most of them don't have $0$ children." }], wait: 3800,
    }),
  ], { short: "(a) Find\n(i) the mean, (ii) the median, (iii) the mode.", shorts: Object.fromEntries(["x7-some", "x7-why"].map(k => [k, "(b) Steven says that the mode is the average that best represents the data.\nExplain why Steven is wrong."])) }),
  // w19_11 Q18
  ...inQuestion("18 The masses of $120$ cereal packets were measured.\nThe results are summarised in the cumulative frequency diagram.\n(a) Use the diagram to estimate\n(i) the median,\n(ii) the interquartile range.\n(b) The measuring scales used were faulty.\nThe measured masses were all $0.8$ g more than the actual masses.\nWrite down the median and the interquartile range of the actual masses.", [
    qIntro("x8-intro", curve(CER), { say: "Last one. Do it on your own.", after: 8 }),
    ...tracked("the median", [readCurve("x8-m", "Part (a)(i). Find the median.", CER, { y: 60, keep: "cer-m", form: says("median", "g"), walk: [{ say: "There are $120$ packets. Half of them is $60$." }] })]),
    ...tracked("the interquartile range", [askIqr("x8-q", "Part (a)(ii). Find the interquartile range.", CER, { unit: "g", keep: "cer-q" })]),
    ...tracked("what a change does to each number", [askBoxes("x8-b", "Part (b). Find the median and the interquartile range of the actual masses.", typing(facts0), {
      n: 2, shape: "split", typed: "500.2\n1.6", answer: 500.2, boxDec: [true, true],
      form: S => stack("two", row([atom("ml", words("median")), op("me", "="), multiBox(S, 0), atom("mu", words(" g"))]), row([atom("il", words("interquartile range")), op("ie", "="), multiBox(S, 1), atom("iu", words(" g"))])),
      check: (S, [m, q]) => {
        const M = num(S, "cer-m", 501), Q = num(S, "cer-q", 1.6), same = (a: number, b: number) => Math.abs(a - b) < 1e-6
        const okM = same(m, M - 0.8), okQ = same(q, Q)
        if (okM && okQ) return { v: "right" }
        const ok = [...(okM ? [0] : []), ...(okQ ? [1] : [])]
        if (!okM) return { v: "wrong", ok, say: same(m, M + 0.8) ? "The scales showed too much. So the actual masses are less, not more." : same(m, M) ? "Every actual mass is $0.8$ g less. So the middle one is less too." : `Take $0.8$ away from your median, $${M}$.` }
        return { v: "wrong", ok, say: same(q, Q - 0.8) ? "Both quartiles go down by $0.8$. Are they any closer together?" : "Think about the dots that all moved together. Were they still as far apart?" }
      },
      walk: [{ say: "Every mass goes down by $0.8$ g. So the median goes down by $0.8$ g too." }, { say: "Both quartiles go down by the same amount, so they are still as far apart." }], wait: 3600,
    })]),
  ], { short: "(a) Use the diagram to estimate\n(i) the median, (ii) the interquartile range.", shorts: { "x8-b": "(b) The measured masses were all $0.8$ g more than the actual masses.\nWrite down the median and the interquartile range of the actual masses." } }),
]
/** What they found for the packets, over the keypad. */
function facts0(S: Scene) { facts("cer", ["Median", "Interquartile\nrange"], [["Measured", `$${num(S, "cer-m", 501)}$ g`, `$${num(S, "cer-q", 1.6)}$ g`]])(S) }

// ── the check ────────────────────────────────────────────────────────────

/** Two of a kind: the one that has more goes with the first word. */
const more = (first: string, up: string, no: string) => (w: string[]) => (w[0] === first) === (w[1] === up) || no
const CHECK = checkUp("c", [
  pictured("comparing averages", ["The table shows the times of journeys on two buses.", finish("c1", "Finish the comment about the average.", on(facts("bus", ["Median", "Range"], [["Bus A", "$24$ min", "$15$ min"], ["Bus B", "$31$ min", "$9$ min"]])), {
    sentence: "On average, journeys on bus {A|B} take {more|less} time.", want: ["B", "more"], check: more("B", "more", "Compare the medians. Bus A has $24$ minutes and bus B has $31$ minutes."), hints: [hint("The median is the average here. Compare the medians.")],
  })], ["The table shows the goals two teams scored in each match.", finish("c1-like", "One more. Finish the comment about the average.", on(facts("goal", ["Mean", "Range"], [["Team P", "$2.1$", "$6$"], ["Team Q", "$3.4$", "$3$"]])), {
    sentence: "On average, team {P|Q} scores {more|fewer} goals.", want: ["Q", "more"], check: more("Q", "more", "Compare the means. Team P has $2.1$ and team Q has $3.4$."), hints: [hint("The mean is the average here. Compare the means.")],
  })]),
  pictured("comparing spread", ["The table shows the times of journeys on two buses.", finish("c2", "Which bus is more consistent? Finish the answer.", on(facts("bus", ["Median", "Range"], [["Bus A", "$24$ min", "$15$ min"], ["Bus B", "$31$ min", "$9$ min"]])), {
    sentence: "Bus {A|B}, because its {median|range} is {smaller|bigger}.", want: ["B", "range", "smaller"],
    check: w => w[1] === "median" ? "The median is about the average. We want the number that shows how spread out the times are." : (w[0] === "B") !== (w[2] === "smaller") ? "Bus A's range is $15$ minutes, and bus B's is $9$ minutes." : w[0] === "B" || "That is true. But a bigger range is less consistent.", hints: [hint("The range shows how spread out the times are. A smaller range is more consistent.")],
  })], ["The table shows the masses of eggs from two farms.", finish("c2-like", "One more. Which farm's eggs are more consistent?", on(facts("egg", ["Median", "Interquartile\nrange"], [["Farm A", "$58$ g", "$5$ g"], ["Farm B", "$54$ g", "$11$ g"]])), {
    sentence: "Farm {A|B}, because its {median|interquartile range} is {smaller|bigger}.", want: ["A", "interquartile range", "smaller"],
    check: w => w[1] === "median" ? "The median is about the average. We want the number that shows how spread out the masses are." : (w[0] === "A") !== (w[2] === "smaller") ? "Farm A's is $5$ g, and farm B's is $11$ g." : w[0] === "A" || "That is true. But a bigger interquartile range is less consistent.", hints: [hint("The interquartile range shows how spread out the masses are. A smaller one is more consistent.")],
  })]),
  pictured("comparing groups of different sizes", ["Two teams collect money for charity.", finish("c3", "Which team's members collected more each, on average?", on(facts("team", ["Members", "Total"], [["Team A", 5, "$60$ dollars"], ["Team B", 10, "$90$ dollars"]])), {
    sentence: "On average, each member of team {A|B} collected {more|less}.", want: ["A", "more"], check: more("A", "more", "Divide each total by its members. Team A has $60 \\div 5 = 12$, and team B has $90 \\div 10 = 9$."), hints: [hint("The teams are different sizes. Divide each total by the number of members.")],
  })], ["Two shops sell cakes.", finish("c3-like", "One more. Which shop sold more cakes each day, on average?", on(facts("cake", ["Days", "Total"], [["Shop A", 10, "$150$ cakes"], ["Shop B", 4, "$80$ cakes"]])), {
    sentence: "On average, shop {A|B} sold {more|fewer} cakes each day.", want: ["B", "more"], check: more("B", "more", "Divide each total by its days. Shop A has $150 \\div 10 = 15$, and shop B has $80 \\div 4 = 20$."), hints: [hint("The shops were open for different numbers of days. Divide each total by the days.")],
  })]),
  pictured("what a grouped table can't tell you", ["The table shows the heights of $20$ students. Ben says, “The tallest student is $180$ cm.”", finish("c4", "Finish a comment on what Ben says.", on(ftable(groupedTable({ id: "hts", v: "Height\n($h$ cm)", f: "Frequency", letter: "h", ends: [[150, 160], [160, 170], [170, 180]], fs: [6, 11, 3], what: "heights", who: "students", one: "student" }))), {
    sentence: "Ben {must be|may not be} right, because we {know|don't know} the exact heights.", want: ["may not be", "don't know"],
    check: w => w[1] === "know" ? "The table only shows how many students are in each group." : w[0] === "may not be" || "The tallest could be $172$ cm, and the table would look the same.", hints: [hint("The heights are in groups. Could the tallest be $175$ cm?")],
  })], ["The table shows the masses of $30$ parcels. Mia says, “The heaviest parcel is $6$ kg.”", finish("c4-like", "One more. Finish a comment on what Mia says.", on(ftable(groupedTable({ id: "par", v: "Mass\n($m$ kg)", f: "Frequency", letter: "m", ends: [[0, 2], [2, 4], [4, 6]], fs: [9, 14, 7], what: "masses", who: "parcels", one: "parcel" }))), {
    sentence: "Mia {must be|may not be} right, because we {know|don't know} the exact masses.", want: ["may not be", "don't know"],
    check: w => w[1] === "know" ? "The table only shows how many parcels are in each group." : w[0] === "may not be" || "The heaviest could be $5$ kg, and the table would look the same.", hints: [hint("The masses are in groups. Could the heaviest be $5$ kg?")],
  })]),
  pictured("when every number changes", ["The mean mark in a test is $14$ and the range is $9$. Then every student gets $5$ more marks.", finish("c5", "What happens to the mean and the range?", on(facts("mk", ["Mean", "Range"], [["Before", 14, 9]])), {
    sentence: "The mean {goes up by $5$|stays the same}, and the range {goes up by $5$|stays the same}.", want: ["goes up by $5$", "stays the same"],
    check: w => w[0].startsWith("stays") ? "Everyone has $5$ more marks. So the average is $5$ more too." : w[1].startsWith("stays") || "The highest goes up by $5$, but so does the lowest.", hints: [hint("Think of the dots all moving together. Where is the middle? Are they further apart?")],
  })], ["The median price in a shop is $80$ rupees and the interquartile range is $30$ rupees. Then every price goes down by $10$ rupees.", finish("c5-like", "One more. What happens to the median and the interquartile range?", on(facts("pr", ["Median", "Interquartile\nrange"], [["Before", 80, 30]])), {
    sentence: "The median {goes down by $10$|stays the same}, and the interquartile range {goes down by $10$|stays the same}.", want: ["goes down by $10$", "stays the same"],
    check: w => w[0].startsWith("stays") ? "Every price is $10$ less. So the middle one is $10$ less too." : w[1].startsWith("stays") || "Both quartiles go down by $10$. They are still as far apart.", hints: [hint("Think of the dots all moving together. Are they any closer?")],
  })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, compare the averages first, and then how spread out the numbers are.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Use the mean or the median to say who has more, on average.",
          "Use the range or the interquartile range to say who is more consistent. The smaller one is more consistent.",
          "When the groups are different sizes, compare the averages and not the totals.",
          "When the data is in groups, you don't know the exact values. So say it may not be right.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MORE, ...SAME, ...CHANGE, ...FAIR, ...SURE, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["s-dots", "Who scores more?"],
  ["c-new", "Who is more consistent?"],
  ["u-pull", "When the numbers change"],
  ["f-look", "A fair comparison"],
  ["g-look", "What we can't be sure of"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
