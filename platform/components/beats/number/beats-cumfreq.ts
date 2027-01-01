/**
 * Drawing a cumulative frequency curve (9.6, the eighth lesson of Unit 9), on
 * the number board with the people, the tables and the graph.
 *
 * Twenty students stand on a line at their heights. The student slides a line
 * along them and the count goes up: 6 of them are 150 cm or shorter, 12 are
 * 155 cm or shorter. That count is the running total in the table, so it goes
 * with the END of each group; the student puts each cross there, says where
 * the curve starts, and draws it through the crosses with their own hand.
 *
 * Exam questions (read from the printed papers, totals from the mark
 * schemes): w22_22 Q2(b)(i) → 15, 53, 98, 115, 120; s24_11 Q17(a) → 4, 11,
 * 19, 43, 60 with groups of different widths; s19_22 Q8(c) → 4, 14, 29, 52,
 * 70, 75; s19_21 Q8(c) → 6, 22, 47, 65, 78, 80; w23_12 Q17(a) → the running
 * total is printed already.
 *
 * Colours: students, crosses and the curve through them blue; what is moved,
 * counted or looked at yellow.
 */

import { applyParts } from "../chapter"
import type { ENode } from "../equation"
import { atom, op, row } from "../equation"
import { type Scene, BLUE, YELLOW, later, resetBeat } from "./scene"
import { type Beat, ask, inQuestion, look, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, sayLater, speak } from "./stat-kit"
import { type FT, ftable, groupedTable } from "./freqtable"
import { type CF, HEIGHTS, cfOf, cumCol, diagram, fillCum, gateTo, joinCum, onLine, plotCum, printedTable, sideTable, tapPlace, tapSteep } from "./cumfreq"

const words = (t: string) => `\\text{${t}}`
const eqBox = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box])
const steps = (a: number, b: number, d: number): [number, number][] => Array.from({ length: Math.round((b - a) / d) }, (_, i) => [a + i * d, a + (i + 1) * d])

// ── counting up to a height ──────────────────────────────────────────────

const groups = steps(140, 170, 5)
const TALL: FT = groupedTable({ id: "tall", v: "Height\n($h$ cm)", f: "Number of\nstudents", letter: "h", ends: groups, fs: groups.map(([a, b]) => HEIGHTS.filter(h => h > a && h <= b).length), what: "heights", who: "students", one: "student" })
const TC = cfOf(TALL, { x: [140, 170], y: [0, 20], xs: 5, ys: 5, xm: 1, ym: 1, step: [0.5, 1], xName: "Height (cm)", unit: t => `${t} cm` })
const besideDots = (b: (S: Scene) => void) => (S: Scene) => { S.beside = 0.56; onLine({ bands: true })(S); b(S) }

const COUNT: Beat[] = [
  watch("r-line", "Here are the heights of $20$ students. Each dot is one student.", S => { pic(S); onLine()(S) }, 5),
  gateTo("r-gate", "Slide the yellow line to $150$ cm. Everyone on its left gets counted.", { from: 141, to: 150, then: "So $6$ students are $150$ cm or shorter." }),
  ask("r-155", "Now the line is at $155$ cm. How many students are $155$ cm or shorter?", S => { keys(S); onLine({ gate: 155 })(S) }, {
    answer: 12, form: eqBox("students"), slips: [{ v: "6", say: "Those are only the new ones. Count everyone on the left of the line." }, { v: "8", say: "Those are the ones on the right. Count the ones on the left." }, { v: "20", say: "That is all of them. Only count the ones on the left of the line." }],
    other: "Count every dot on the left of the yellow line.", walk: [{ say: "We had $6$ students up to $150$ cm." }, { say: "Now count how many more there are between $150$ and $155$ cm." }],
    then: S => speak(S, "The first $6$ are in the $12$ as well. They are shorter than $155$ cm too."), wait: 5400,
  }),
  gateTo("r-end", "Slide the line all the way to $170$ cm, and watch the count.", { from: 155, to: 170, then: "The count never goes down. At $170$ cm, everyone is counted.", wait: 5200 }),
  fillCum("t-fill", "Here are the same students in groups. Keep adding to get the count so far.", TALL, {
    given: [0], head: "Count\nso far", board: S => { S.beside = 0.56; onLine({ bands: true })(S) },
    then: S => later(S, 0.9, S2 => { besideDots(ftable(TALL, { cols: [cumCol(TALL)] }))(S2); speak(S2, "This count so far is called the *cumulative frequency*.") }), wait: 6400,
  }),
  pickBeat("t-who", "Look at the $12$. Which students does it count?", S => { pic(S); besideDots(ftable(TALL, { cols: [cumCol(TALL)], lit: ["r2"] }))(S) }, {
    options: ["Only the ones from $150$ to $155$ cm", "Everyone who is $155$ cm or shorter"], answer: 1, notes: { 0: "There are only $6$ of those. The $12$ has all the shorter ones in it too." },
    then: S => onLine({ bands: true, gate: 155 })(S), rightNote: "It counts everyone up to the end of that group.", after: 4800,
  }),
  watch("t-last", "The last one is $20$, and there are $20$ students. So we know the adding is right.", S => { pic(S); besideDots(ftable(TALL, { cols: [cumCol(TALL)], lit: ["r5"] }))(S) }, 6),
]

// ── onto the graph ───────────────────────────────────────────────────────

const GRAPH: Beat[] = [
  watch("g-one", "Now we draw it. $2$ students are $145$ cm or shorter, so we go along to $145$ and up to $2$.", S => {
    const read = [{ id: "one", x: 145, y: 2, col: YELLOW, from: "x" as const, at: 1.8 }]
    pic(S); S.beside = 0.36; sideTable(TC, { lit: 1, one: 1 })(S); diagram(TC, { on: [], still: true, busy: true, reads: read })(S)
    later(S, 3.6, S2 => diagram(TC, { on: [1], still: true, busy: true, reads: read })(S2))
  }, 7.6),
  pickBeat("g-where", "The next number is $6$. How far along does its cross go?", S => { pic(S); S.beside = 0.36; sideTable(TC, { lit: 2, one: 2 })(S); diagram(TC, { on: [1], still: true, busy: true })(S) }, {
    options: ["$145$", "$147.5$", "$150$"], answer: 2, notes: { 0: "That is the start of the group. How far does the $6$ count?", 1: "That is the middle of the group. How far does the $6$ count?" },
    rightNote: "The $6$ counts everyone up to $150$ cm. So its cross goes at the end of the group.", after: 5600,
  }),
  plotCum("g-put", "Put the cross for the $6$ on the graph.", TC, { on: [1], todo: [2, 3, 4], led: true, next: { 3: "Now put on the cross for the $12$.", 4: "Now put on the cross for the $17$." } }),
  watch("g-rest", "The last two crosses go on in the same way.", S => { pic(S); S.beside = 0.36; sideTable(TC)(S); diagram(TC, { on: [1, 2, 3, 4], still: true })(S); later(S, 1.2, diagram(TC, { on: [1, 2, 3, 4, 5, 6], still: true, each: 0.8 })) }, 5.6),
  tapPlace("g-start", "Is anyone $140$ cm or shorter? Tap the place on the graph that shows it.", TC, {
    want: 0, on: [1, 2, 3, 4, 5, 6], why: (x, y) => (Math.abs(x - 140) < 1.5 ? "Look at the groups. How many students are $140$ cm or shorter?" : y < 0.8 ? "The count is $0$, that's right. Now which height is it for?" : "Go to $140$ along the bottom. How many students are counted there?"),
    then: "No one is. So the curve starts where the first group starts, at $0$.",
  }),
  joinCum("g-draw", "Now join the crosses with one smooth curve.", TC, { yes: "This is a *cumulative frequency curve*. The exam also calls it a cumulative frequency diagram.", wait: 6400 }),
  tapSteep("g-steep", "Tap the part of the curve that goes up the fastest.", TC, { why: "The curve goes up more slowly there. Look for the steepest part.", then: "That is from $150$ to $155$ cm. Most students are in that group, so the count goes up the most.", wait: 6400 }),
]

// ── exam questions ───────────────────────────────────────────────────────

const BERRY: FT = groupedTable({ id: "berry", v: "Mass ($m$ grams)", f: "Frequency", letter: "m", ends: steps(5, 30, 5), fs: [15, 38, 45, 17, 5], what: "masses", who: "strawberries", one: "strawberry", across: true })
const PLAY: FT = groupedTable({ id: "play", v: "Time ($t$ mins)", f: "Frequency", letter: "t", ends: [[0, 10], [10, 40], [40, 60], [60, 90], [90, 120]], fs: [4, 7, 8, 24, 17], what: "times", who: "children", one: "child", across: true })
const ORANGE_T: FT = groupedTable({ id: "orng", v: "Mass ($m$ g)", f: "Frequency", letter: "m", ends: steps(160, 220, 10), fs: [4, 10, 15, 23, 18, 5], what: "masses", who: "oranges", one: "orange" })
const JAV: FT = groupedTable({ id: "jav", v: "Distance ($d$ m)", f: "Frequency", letter: "d", ends: steps(20, 50, 5), fs: [6, 16, 25, 18, 13, 2], what: "distances", who: "women", one: "woman", across: true })
const grams = (t: string) => `${t} g`, mins = (t: string) => `${t} minutes`, metres = (t: string) => `${t} m`, cms = (t: string) => `${t} cm`
const X1 = cfOf(BERRY, { x: [0, 30], y: [0, 120], xs: 5, ys: 10, xm: 1, ym: 2, step: [0.5, 1], xName: "Mass (grams)", unit: grams })
const X2 = cfOf(PLAY, { x: [0, 120], y: [0, 60], xs: 20, ys: 10, xm: 2, ym: 1, step: [1, 1], xName: "Time (mins)", unit: mins })
const X3 = cfOf(ORANGE_T, { x: [160, 220], y: [0, 80], xs: 10, ys: 10, xm: 2, ym: 2, step: [1, 1], xName: "Mass (g)", unit: grams })
const X4 = cfOf(JAV, { x: [20, 50], y: [0, 80], xs: 5, ys: 10, xm: 1, ym: 2, step: [0.5, 1], xName: "Distance (m)", unit: metres })
const X5: CF = {
  id: "plants", who: "plants", pts: [[0, 0], [2, 4], [4, 18], [6, 42], [8, 60], [10, 72], [12, 80]], x: [0, 12], y: [0, 80], xs: 2, ys: 20, xm: 0.4, ym: 4, step: [0.2, 1], xName: "Height (centimetres)", unit: cms,
  printed: { head: "Height\n($h$ centimetres)", rows: [2, 4, 6, 8, 10, 12].map(v => `h \\leqslant ${v}`) },
}

const EXAM: Beat[] = [
  // w22_22 Q2(b)(i)
  ...inQuestion("2 (b) Marco also grows strawberries.\nHe records the masses, $m$ grams, of $120$ of his strawberries.\nThe frequency table shows the results.\n(i) Draw a cumulative frequency diagram to represent these results.", [
    qIntro("x1-intro", S => { pic(S); ftable(BERRY)(S) }, { say: "Here is a question from a past paper. We'll do it together.", after: 7 }),
    fillCum("x1-fill", "First, find the cumulative frequencies. Keep adding.", BERRY, { then: S => sayLater(S, 0.6, "The last one is $120$, and there are $120$ strawberries. So it is right."), wait: 5600 }),
    plotCum("x1-plot", "Now the crosses. Start with the $15$, at the end of its group.", X1, { led: true, next: { 2: "Now put on the $53$, at the end of its group.", 3: "Now put on the cross for the $98$.", 4: "Now put on the cross for the $115$.", 5: "Now put on the cross for the $120$.", 0: "Now put a cross where the curve starts." }, last: "It starts at $5$ grams, where the first group starts." }),
    joinCum("x1-join", "Now join them with one smooth curve.", X1, { yes: "That is the whole diagram.", wait: 3400 }),
  ], { short: "(i) Draw a cumulative frequency diagram to represent these results." }),
  // s24_11 Q17(a)
  ...inQuestion("17 The table shows the time that each of $60$ children spends in a play area.\n(a) Draw a cumulative frequency diagram to show this information.", [
    qIntro("x2-intro", S => { pic(S); ftable(PLAY)(S) }, { say: "This one is a bit different. We'll do it together too.", after: 6.4 }),
    watch("x2-wide", "Look at the groups. This one is $10$ minutes wide, and the next one is $30$ minutes wide.", S => { pic(S); ftable(PLAY, { lit: ["r0"] })(S); later(S, 2.8, ftable(PLAY, { lit: ["r1"] })) }, 6.6),
    fillCum("x2-fill", "That doesn't change how we add. Find the cumulative frequencies.", PLAY),
    plotCum("x2-plot", "The crosses still go at the end of each group. Put on the one for the $4$.", X2, { led: true, next: { 2: "Now put on the $11$. Look at where its group ends.", 3: "Now put on the cross for the $19$.", 4: "Now put on the cross for the $43$.", 5: "Now put on the cross for the $60$.", 0: "Now put a cross where the curve starts." }, last: "It starts at $0$ minutes, with a count of $0$." }),
    joinCum("x2-join", "Join them with one smooth curve.", X2, { yes: "The crosses aren't evenly spaced, and that is fine.", wait: 4000 }),
  ], { short: "(a) Draw a cumulative frequency diagram to show this information." }),
  // s19_22 Q8(c)
  ...inQuestion("8 The mass, in grams, of each of $75$ oranges is measured.\nThe results are summarised in the table.\n(c) On the grid on the next page, draw a cumulative frequency diagram for the mass of the oranges.", [
    qIntro("x3-intro", S => { pic(S); ftable(ORANGE_T)(S) }, { say: "Do this one on your own.", after: 6.4 }),
    ...tracked("the running total", [fillCum("x3-fill", "Find the cumulative frequencies.", ORANGE_T)]),
    ...tracked("where the crosses go", [plotCum("x3-plot", "Put on all the crosses, in any order you like.", X3, { next: { 0: "One more. Where does the curve start?" } })]),
    ...tracked("the curve", [joinCum("x3-join", "Now draw the curve.", X3)]),
  ], { short: "(c) On the grid on the next page, draw a cumulative frequency diagram for the mass of the oranges." }),
  // s19_21 Q8(c)
  ...inQuestion("8 The table summarises the distances, $d$ m, that $80$ women threw the javelin.\n(c) Draw the cumulative frequency diagram for this data on the grid on the next page.", [
    qIntro("x4-intro", S => { pic(S); ftable(JAV)(S) }, { say: "Here is the next one.", after: 6 }),
    ...tracked("the running total", [fillCum("x4-fill", "Find the cumulative frequencies.", JAV)]),
    ...tracked("where the crosses go", [plotCum("x4-plot", "Put on all the crosses.", X4, { next: { 0: "One more. Where does the curve start?" } })]),
    ...tracked("the curve", [joinCum("x4-join", "Now draw the curve.", X4)]),
  ], { short: "(c) Draw the cumulative frequency diagram for this data on the grid on the next page." }),
  // w23_12 Q17(a)
  ...inQuestion("17 The heights of $80$ plants are measured.\nThe table shows the results.\n(a) Draw a cumulative frequency diagram to show this information.", [
    qIntro("x5-intro", S => { pic(S); printedTable(X5)(S) }, { say: "Last one. The adding is done for you here.", after: 6.4 }),
    ...tracked("where the crosses go", [plotCum("x5-plot", "Put on all the crosses.", X5, { next: { 0: "One more. Where does the curve start?" } })]),
    ...tracked("the curve", [joinCum("x5-join", "Now draw the curve.", X5)]),
  ], { short: "(a) Draw a cumulative frequency diagram to show this information." }),
]

// ── the check ────────────────────────────────────────────────────────────

const ages = (id: string, ends: [number, number][], fs: number[], v: string, letter: string, who: string): FT => groupedTable({ id, v, f: "Frequency", letter, ends, fs, what: "numbers", who, one: who.slice(0, -1), across: true })
const PHONES = ages("c1", steps(0, 100, 20), [3, 9, 14, 8, 6], "Calls ($c$)", "c", "phones"), BOOKS = ages("c1l", steps(0, 50, 10), [5, 12, 16, 10, 7], "Pages ($p$)", "p", "books")
const RUN = ages("c3", steps(10, 30, 5), [4, 10, 12, 4], "Time ($t$ s)", "t", "runners"), FISH = ages("c3l", steps(20, 60, 10), [6, 14, 15, 5], "Length ($l$ cm)", "l", "fish")
const RUNC = cfOf(RUN, { x: [10, 30], y: [0, 30], xs: 5, ys: 5, xm: 1, ym: 1, step: [0.5, 1], xName: "Time (s)", unit: t => `${t} s` })
const FISHC = cfOf(FISH, { x: [20, 60], y: [0, 40], xs: 10, ys: 10, xm: 2, ym: 2, step: [1, 1], xName: "Length (cm)", unit: cms })
const DROP: CF = { id: "c5", who: "", pts: [[0, 0], [10, 8], [20, 22], [30, 30], [40, 36], [50, 40]], x: [0, 50], y: [0, 40], xs: 10, ys: 10, xm: 0, ym: 0, step: [1, 1], xName: "Age (years)", unit: t => t }
const hill = (S: Scene) => { pic(S); diagram({ ...DROP, id: "hill" }, { on: [], still: true, lines: [{ id: "hl", pts: Array.from({ length: 81 }, (_, k): [number, number] => { const x = (k * 50) / 80; return [x, 34 * Math.exp(-(((x - 24) / 11) ** 2))] }), col: BLUE, dur: 1.6, at: 0.4 }] })(S) }
const rise = (S: Scene) => { pic(S); diagram(DROP, { on: [], still: true, curve: "slow" })(S) }

const CHECK = checkUp("c", [
  pictured("the running total",
    ["The table shows how many calls $40$ phones made in one week.", fillCum("c1", "Find the cumulative frequencies.", PHONES)],
    ["The table shows how many pages $50$ books have, in hundreds.", fillCum("c1-like", "One more. Find the cumulative frequencies.", BOOKS)]),
  pictured("the end of the group",
    ["The first cumulative frequency is $9$. It is for the group $30 < x \\leqslant 40$.", pickBeat("c2", "How far along does its cross go?", S => { pic(S); ftable(ages("c2", [[30, 40], [40, 50], [50, 60]], [9, 12, 6], "$x$", "x", "ones"), { lit: ["r0"] })(S) }, { options: ["$30$", "$35$", "$40$"], answer: 2, notes: { 0: "That is where the group starts. How far does the $9$ count?", 1: "That is the middle of the group. How far does the $9$ count?" }, after: 2600 })],
    ["The first cumulative frequency is $7$. It is for the group $100 < x \\leqslant 120$.", pickBeat("c2-like", "One more. How far along does its cross go?", S => { pic(S); ftable(ages("c2l", [[100, 120], [120, 140], [140, 160]], [7, 11, 8], "$x$", "x", "ones"), { lit: ["r0"] })(S) }, { options: ["$100$", "$110$", "$120$"], answer: 2, notes: { 0: "That is where the group starts. How far does the $7$ count?", 1: "That is the middle of the group. How far does the $7$ count?" }, after: 2600 })]),
  pictured("putting on the crosses",
    ["The table shows the times of $30$ runners.\nTwo of the crosses are missing.", plotCum("c3", "Put on the last two.", RUNC, { on: [0, 1, 2], todo: [3, 4] })],
    ["The table shows the lengths of $40$ fish.\nTwo of the crosses are missing.", plotCum("c3-like", "One more. Put on the last two.", FISHC, { on: [0, 1, 2], todo: [3, 4] })]),
  pictured("where the curve starts",
    ["The first group is $20 < l \\leqslant 30$.", tapPlace("c4", "Tap the place where the curve starts.", FISHC, { want: 0, on: [1, 2, 3, 4], why: (x, y) => (y > 1.5 ? "Nothing is counted yet at the start. So the count there is $0$." : x > 21 ? "Where does the first group start?" : "Look again at where the first group starts."), then: "It starts where the first group starts, with a count of $0$.", wait: 3600 })],
    ["The first group is $10 < t \\leqslant 15$.", tapPlace("c4-like", "One more. Tap the place where this curve starts.", RUNC, { want: 0, on: [1, 2, 3, 4], why: (_x, y) => (y > 1.5 ? "Nothing is counted yet at the start. So the count there is $0$." : "Look again at where the first group starts."), then: "It starts where the first group starts, with a count of $0$.", wait: 3600 })]),
  pictured("the shape of the curve",
    ["A student drew this curve for the ages of some people.", pickBeat("c5", "Can this be a cumulative frequency curve?", hill, { options: ["Yes", "No"], answer: 1, notes: { 0: "Look at the right side. Can a count so far go down?" }, rightNote: "The count so far can never go down.", after: 3600 })],
    ["Another student drew this curve for the ages of the same people.", pickBeat("c5-like", "One more. Can this be a cumulative frequency curve?", rise, { options: ["Yes", "No"], answer: 0, notes: { 1: "It starts at $0$ and never goes down. So what is the matter with it?" }, rightNote: "It starts at $0$ and never goes down.", after: 3600 })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, the cumulative frequency is the count so far.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Keep adding the frequencies. The last number is the total.",
          "Each cross goes at the end of its group, because it counts everyone up to there.",
          "The curve starts at the beginning of the first group, with a count of $0$.",
          "Join the crosses with one smooth curve. It never goes down.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...COUNT, ...GRAPH, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["r-line", "The count so far"],
  ["g-one", "Drawing the curve"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
