/**
 * Pie charts (9.4, the third lesson of Unit 9), on the number board with the
 * pie and the table.
 *
 * Twelve friends each get an equal slice of a circle, so the student finds
 * that one person is 360 ÷ 12 = 30 degrees before anything is named. The
 * friends who chose the same ice cream move next to each other, and that is a
 * pie chart. Then a bigger group, a group where one person is not a whole
 * number of degrees, drawing with the protractor, going back from an angle to
 * people, and two pies that can't be compared by their angles.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s21_12 Q3 → 150° and 90° [2]; w24_12 Q5 → 180, 80, 40 and the
 * drawing [4]; w23_22 Q3(a) → 240 and 5/24 [4]; w24_21 Q2(a) → 162, 108 and
 * the drawing [3]; s17_12 Q4 → 700 [2]; s20_12 Q6(b) → 40 [2]; s24_11 Q13 →
 * 180 [2]; s15_11 Q14 → 2 : 3 : 4 and 54 [3].
 *
 * Colours: the sectors blue, pink, orange, grey in turn; the line that is
 * turned and what is looked at yellow; right answers green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, ORANGE, PINK, isCompact, resetBeat } from "./scene"
import { type Beat, type Walk, ask, askBoxes, askFrac, fr, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { type PieSpec, pie } from "./pie"
import { people } from "./people"
import { type DCell, dtable } from "./dtable"
import { checkUp, lookBack, onlyAfter, ownQ, pictured, tracked } from "./open-kit"
import { fillTable, inTable, keys, pic, speak, turnTo } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const deg = (v: number | string) => `${v}^\\circ`
/** "how many = [box]", in degrees when `d` */
const eqBox = (lead: string, d?: boolean) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box, ...(d ? [atom("qd", "{}^\\circ")] : [])])

const COLS = [BLUE, PINK, ORANGE, "#b9b6ad"]

// ── a pie chart ──────────────────────────────────────────────────────────

/** The sectors of a pie, one after another from `start`: [name, angle]. */
interface Cake { secs: [string, number][]; start?: number }
interface CakeO { /** only these many are drawn yet */ upto?: number; names?: boolean; /** what is written at each angle (default nothing) */ ang?: (i: number) => string | undefined; people?: number[]; lit?: number; open?: boolean; tag?: string; extra?: Partial<PieSpec> }
const starts = (C: Cake) => C.secs.map((_, i) => (C.start ?? 0) + sum(C.secs.slice(0, i).map(s => s[1])))
const cake = (C: Cake, o: CakeO = {}) => (S: Scene) => {
  const at = starts(C)
  pie(S, {
    sectors: C.secs.slice(0, o.upto ?? C.secs.length).map(([name, a], i) => ({ id: `${o.tag ?? "s"}${i}`, from: at[i], to: at[i] + a, col: COLS[i % 4], name: o.names === false ? undefined : name, tex: o.ang?.(i), people: o.people?.[i], lit: o.lit === i, open: o.open, wait: 0.3 + i * 0.35 })),
    ...o.extra,
  })
}
const angles = (C: Cake) => (i: number) => deg(C.secs[i][1])

/** The table beside the pie (over it, along the page, on a phone): a name, how many, and the angle. */
const tab = (head: string, names: string[], ns: number[], angs: ((i: number) => DCell | number | string | null) | null, y = "Frequency", z = "Angle") => (S: Scene) => {
  S.beside = 0.42
  dtable(S, {
    across: isCompact(S), heads: [{ id: "k", head }, { id: "n", head: y }, ...(angs ? [{ id: "a", head: z }] : [])],
    rows: names.map((t, i) => ({ id: `r${i}`, cells: [/^\d+$/.test(t) ? { tex: t } : { tex: t, phrase: true }, ns[i], ...(angs ? [angs(i)] : [])] })),
  })
}

/** The student measures sector `k` with the protractor and turns a line to it; what is drawn already stays. */
function measure(id: string, text: string, C: Cake, k: number, o: { table?: (S: Scene) => void; /** all of these are drawn once it is right */ upto?: number; names?: boolean; ang?: (i: number) => string | undefined; done?: number; then?: (S: Scene) => void; wait?: number; /** a sector that was printed already, drawn after the student's */ printed?: number; /** the other place the line can stand (the last two sectors the other way round) */ swap?: Cake }): Beat {
  const at = starts(C)[k], a = C.secs[k][1], ang = o.ang ?? angles(C)
  const drawn = (S: Scene, D: Cake, n: number, extra: Partial<PieSpec>) => {
    const from = starts(D)
    pie(S, { sectors: D.secs.flatMap(([name, w], i) => (i < n || i === o.printed ? [{ id: `s${C.secs.findIndex(q => q[0] === name)}`, from: from[i], to: from[i] + w, col: COLS[C.secs.findIndex(q => q[0] === name) % 4], name: o.names === false ? undefined : name, tex: i === o.printed && D.secs[i][1] === 90 ? "\\," : ang(C.secs.findIndex(q => q[0] === name)), wait: 0.1 + Math.max(0, i - k) * 0.9 }] : [])), rays: [{ at: starts(D)[0] }], ...extra })
  }
  return turnTo(id, text, S => {
    pic(S)
    if (!isCompact(S)) o.table?.(S)
    drawn(S, C, k, { pro: at, hand: { at: at + 24, lo: at, hi: Math.min(at + 180, 360 + (C.start ?? 0)), snap: 1 } })
  }, {
    from: at, want: at + a, or: o.swap ? at + o.swap.secs[k][1] : undefined,
    why: (_S, t) => `Your line is at about $${deg(t)}$. It should be at $${deg(a)}$.`,
    walk: [{ say: `The $0$ of the protractor is on the last line. Go round to $${a}$.` }, { say: `$${a}$ is ${a % 10 ? `just ${a % 10 > 5 ? "before" : "after"} $${Math.round(a / 10) * 10}$` : `one of the numbers on the protractor`}.` }],
    then: (S, other) => { drawn(S, other && o.swap ? o.swap : C, o.upto ?? C.secs.length, {}); o.then?.(S) },
    wait: o.wait ?? 3600,
  })
}

/** One person's degrees, from the whole circle. */
const each = (id: string, say: string, board: (S: Scene) => void, n: number, who: string, o: { then?: (S: Scene) => void; lead?: string; wait?: number } = {}) => ask(id, say, board, {
  answer: 360 / n, calc: true, form: eqBox(o.lead ?? `one ${who}`, true),
  slips: [{ v: String(n), say: `$${n}$ is how many there are. They share $360^\\circ$ equally.` }, { v: String(360 * n), say: "Share the $360^\\circ$ out, so divide." }, { v: String(Number((n / 360).toFixed(3))), say: `That is the wrong way round. Divide $360$ by $${n}$.` }],
  other: `The $${n}$ of them share $360^\\circ$ equally.`,
  walk: [{ say: "The whole circle is $360^\\circ$." }, { say: `Share it equally between $${n}$. Work out $360 \\div ${n}$.` }],
  then: o.then, wait: o.wait,
})
/** One person's degrees, from a sector we know both ways. */
const eachFrom = (id: string, say: string, board: (S: Scene) => void, a: number, n: number, who: string) => ask(id, say, board, {
  answer: a / n, calc: true, form: eqBox(`one ${who}`, true),
  slips: [{ v: String(Number((n / a).toFixed(3))), say: `That is people divided by degrees. Divide $${deg(a)}$ by $${n}$.` }, { v: String(a - n), say: `Don't take away. $${n}$ of them share $${deg(a)}$ equally.` }, { v: String(360 / n), say: `The $${n}$ of them only have $${deg(a)}$, not the whole circle.` }],
  other: `$${n}$ of them share $${deg(a)}$ equally.`,
  walk: [{ say: `$${n}$ of them share $${deg(a)}$ equally.` }, { say: `Work out $${a} \\div ${n}$.` }],
})
/** Everybody, from one person's degrees. */
const whole = (id: string, say: string, board: (S: Scene) => void, e: number, who: string) => ask(id, say, board, {
  answer: 360 / e, calc: true, form: eqBox(who),
  slips: [{ v: String(360 * e), say: `Each one takes $${deg(e)}$. How many of those fit in $360^\\circ$?` }, { v: "360", say: `$360$ is the degrees in the circle. Each person takes $${deg(e)}$.` }],
  other: `The whole circle is $360^\\circ$, and each one takes $${deg(e)}$.`,
  walk: [{ say: `The whole circle is $360^\\circ$. Each one takes $${deg(e)}$.` }, { say: `Work out $360 \\div ${e}$.` }],
})
/** The angle column of a table, filled in: a wrong one is met with that row's own numbers. */
const angleCol = (id: string, say: string, board: (S: Scene) => void, rows: number[], ns: number[], e: number, names: string[], o: { then?: (S: Scene) => void; wait?: number } = {}) => fillTable(id, say, board, {
  at: rows.map(i => `r${i}:a`), want: rows.map(i => ns[i] * e),
  why: (_S, v, k) => { const i = rows[k]; return v[k] === ns[i] ? `That is how many there are. Each one is $${deg(e)}$.` : `${names[i]} has $${ns[i]}$ of them, at $${deg(e)}$ each.` },
  walk: [{ say: `One is $${deg(e)}$. ${names[rows[0]]} has $${ns[rows[0]]}$.` }, { say: `Work out $${ns[rows[0]]} \\times ${e}$ for the first gap.` }, { say: "Do the same for the others. All the angles add up to $360^\\circ$." }],
  then: o.then, wait: o.wait,
})

// ── 1. A slice for each person ───────────────────────────────────────────

const ICE: Cake = { secs: [["Vanilla", 180], ["Chocolate", 120], ["Mango", 60]] }
const NICE = [6, 4, 2], WHO = [0, 1, 0, 2, 1, 0, 0, 1, 0, 2, 0, 1]
/** The twelve slices: in the order the friends came, or the same ice cream side by side. */
const slices = (together: boolean) => (S: Scene) => pie(S, {
  sectors: WHO.map((w, k) => { const at = together ? sum(NICE.slice(0, w)) + WHO.slice(0, k).filter(x => x === w).length : k; return { id: `f${k}`, from: at * 30, to: at * 30 + 30, col: COLS[w], people: 1, wait: 0.3 + k * 0.16 } }),
})
const iceTable = (f: (i: number) => DCell | number | string | null) => tab("Ice cream", ICE.secs.map(s => s[0]), NICE, f, "Friends")

const SLICES: Beat[] = [
  watch("sl-friends", "$12$ friends each choose an ice cream. Here they are.", S => {
    pic(S)
    people(S, {
      view: [0, 8, -0.6, 4], r: 0.42,
      dots: WHO.map((w, k) => ({ id: `p${k}`, at: [1.5 + (k % 6), 3 - Math.floor(k / 6) * 1.1] as Vec, col: COLS[w], wait: 0.3 + k * 0.07 })),
      labs: ICE.secs.map(([n], i) => ({ id: `l${i}`, at: [[1.4, 4, 6.6][i], 0.3] as Vec, tex: n, phrase: true, col: COLS[i], wait: 1.2 + i * 0.2 })),
    })
  }, 5),
  watch("sl-equal", "Let's give each friend an equal slice of a circle.", S => { pic(S); slices(false)(S) }, 5),
  each("sl-each", "The whole circle is $360^\\circ$. How many degrees is each slice?", S => { keys(S); slices(false)(S) }, 12, "slice"),
  watch("sl-sort", "Now friends with the same ice cream go next to each other.", S => { pic(S); slices(true)(S) }, 5.4),
  watch("sl-name", "This is a *pie chart*. Each part of it is called a *sector*.", S => { pic(S); cake(ICE, { people: NICE, open: true })(S) }, 5.2),
  ask("sl-van", "$6$ friends chose vanilla. What is the angle of their sector?", S => { keys(S); cake(ICE, { people: NICE, lit: 0 })(S) }, {
    answer: 180, calc: true, form: eqBox("vanilla", true),
    slips: [{ v: "30", say: "That is one friend. There are $6$ of them." }, { v: "60", say: "Each friend is $30^\\circ$, and there are $6$ of them." }, { v: "5", say: "Each friend adds $30^\\circ$, so multiply." }],
    other: "Each friend is $30^\\circ$, and there are $6$ of them.",
    walk: [{ say: "Each friend is $30^\\circ$." }, { say: "$6$ friends are $6 \\times 30^\\circ$." }],
    then: cake(ICE, { people: NICE, ang: i => (i === 0 ? "180^\\circ" : undefined) }),
  }),
  angleCol("sl-two", "Now find the other two angles.", S => { inTable(S); iceTable(i => (i ? null : "180^\\circ"))(S); cake(ICE, { people: NICE, ang: i => (i === 0 ? "180^\\circ" : undefined) })(S) }, [1, 2], NICE, 30, ICE.secs.map(s => s[0]), { then: cake(ICE, { people: NICE, ang: angles(ICE) }) }),
  ask("sl-sum", "What do the three angles add up to?", S => { keys(S); cake(ICE, { people: NICE, ang: angles(ICE) })(S) }, {
    answer: 360, calc: true, form: eqBox("total", true),
    slips: [{ v: "12", say: "That is the friends. Add the angles." }],
    walk: [{ say: "Work out $180 + 120 + 60$." }],
    then: S => speak(S, "They make the whole circle, so you can always check your angles this way."),
    wait: 4600,
  }),
]

// ── 2. A bigger group ────────────────────────────────────────────────────

const SUBJ: Cake = { secs: [["Maths", 162], ["Science", 108], ["Art", 90]] }
const NSUBJ = [18, 12, 10], SNAMES = SUBJ.secs.map(s => s[0])
const subjTable = (f: ((i: number) => DCell | number | string | null) | null) => tab("Subject", SNAMES, NSUBJ, f, "Students")
const DRINK: Cake = { secs: [["Tea", 108], ["Coffee", 180], ["Juice", 72]] }
const drinkTable = tab("Drink", DRINK.secs.map(s => s[0]), [15, 25, 10], null, "People")

const BIGGER: Beat[] = [
  watch("bg-table", "Here is a bigger group. $40$ students each choose their favourite subject.", S => { pic(S); subjTable(null)(S); pie(S, {}) }, 5),
  each("bg-one", "How many degrees does each student get?", S => { keys(S); subjTable(null)(S); pie(S, {}) }, 40, "student"),
  angleCol("bg-fill", "Each student is $9^\\circ$. Fill in the angle for each subject.", S => { inTable(S); subjTable(() => null)(S); pie(S, {}) }, [0, 1, 2], NSUBJ, 9, SNAMES, {
    then: S => { cake(SUBJ, { ang: angles(SUBJ) })(S); speak(S, "$162 + 108 + 90 = 360$, so the angles fill the circle.") }, wait: 5200,
  }),
  watch("bg-frac", "$\\frac{18}{40}$ of the students chose maths, so maths gets $\\frac{18}{40}$ of the circle.", S => {
    pic(S)
    room(S, false, 2.4)
    cake(SUBJ, { ang: angles(SUBJ), lit: 0 })(S)
    S.eqFn = () => row([fr("ff", 18, 40), op("fx", "\\times"), atom("f3", "360^\\circ"), op("fe", "="), atom("fa", "162^\\circ")])
  }, 7),
  each("bg-fifty", "This time there are $50$ people. How many degrees does each one get?", S => { keys(S); drinkTable(S); pie(S, {}) }, 50, "person", {
    then: S => speak(S, "It doesn't have to be a whole number. Don't round it."), wait: 4200,
  }),
  ask("bg-tea", "$15$ people chose tea. What is the angle for tea?", S => { keys(S); drinkTable(S); pie(S, {}) }, {
    answer: 108, calc: true, form: eqBox("tea", true),
    slips: [{ v: "105", say: "You used $7^\\circ$ for each person. Use $7.2^\\circ$, and don't round it." }, { v: "7.2", say: "That is one person. $15$ people chose tea." }, { v: "15", say: "$15$ is the people. Each one is $7.2^\\circ$." }],
    other: "Each person is $7.2^\\circ$, and there are $15$ of them.",
    walk: [{ say: "Each person is $7.2^\\circ$." }, { say: "Work out $15 \\times 7.2$." }],
    then: cake(DRINK, { ang: angles(DRINK) }),
  }),
]

// ── 3. Drawing a pie chart ───────────────────────────────────────────────

const subjAll = subjTable(i => deg(SUBJ.secs[i][1]))
const DRAW: Beat[] = [
  watch("dp-top", "Now draw the pie chart for the subjects. Start with a line to the top.", S => { pic(S); subjAll(S); pie(S, { rays: [{ at: 0 }] }) }, 5.6),
  measure("dp-maths", "Maths is $162^\\circ$. Turn the yellow line until it is $162^\\circ$ from the first line.", SUBJ, 0, { table: subjAll, upto: 1, names: false }),
  measure("dp-science", "Science is $108^\\circ$. Measure it from the line you just drew.", SUBJ, 1, { table: subjAll, upto: 2, names: false }),
  watch("dp-art", "The part that is left is for art. It is $90^\\circ$, so all three fit.", S => { pic(S); if (!isCompact(S)) subjAll(S); cake(SUBJ, { names: false, ang: angles(SUBJ) })(S) }, 5),
  watch("dp-names", "Then write the name in each sector.", S => { pic(S); if (!isCompact(S)) subjAll(S); cake(SUBJ, { ang: angles(SUBJ) })(S) }, 4.6),
]

// ── 4. From the angle to the people ──────────────────────────────────────

const WORK: Cake = { secs: [["Bus", 150], ["Car", 120], ["Walk", 90]] }
const TRIP: Cake = { secs: [["Walk", 80], ["Bus", 160], ["Car", 120]] }
const BACK: Beat[] = [
  watch("rp-chart", "This pie chart shows how $60$ people go to work. Now we know the angles.", S => { pic(S); cake(WORK, { ang: angles(WORK), tag: "w" })(S) }, 5.2),
  each("rp-one", "How many degrees does each person get?", S => { keys(S); cake(WORK, { ang: angles(WORK), tag: "w" })(S) }, 60, "person"),
  ask("rp-bus", "Each person is $6^\\circ$. How many people take the bus?", S => { keys(S); cake(WORK, { ang: angles(WORK), tag: "w", lit: 0 })(S) }, {
    answer: 25, calc: true, form: eqBox("bus"),
    slips: [{ v: "900", say: "That can't be right. There are only $60$ people. Divide by $6$." }, { v: "150", say: "$150$ is the degrees. Each person is $6^\\circ$ of them." }],
    other: "How many $6^\\circ$ slices fit into $150^\\circ$?",
    walk: [{ say: "The bus sector is $150^\\circ$, and each person is $6^\\circ$." }, { say: "Work out $150 \\div 6$." }],
  }),
  askFrac("rp-frac", "What fraction of the people walk? Give it in its simplest form.", S => { keys(S); cake(WORK, { ang: angles(WORK), tag: "w", lit: 2 })(S) }, {
    top: 90, bot: 360, lead: atom("fl", words("walk")), lowest: true,
    slips: [{ v: "90/60", say: "$90$ is degrees, so the bottom has to be degrees too." }, { v: "360/90", say: "That is upside down. The whole circle goes at the bottom." }, { v: "90/270", say: "The bottom is the whole circle, $360^\\circ$." }],
    walk: [{ say: "The sector is $90^\\circ$ out of the $360^\\circ$ in the circle." }, { say: "Write $90$ over $360$, then make it simpler." }],
  }),
  watch("rp-new", "Here we don't know how many people there are. We only know that $16$ of them walk.", S => { pic(S); cake(TRIP, { ang: angles(TRIP), tag: "t", lit: 0 })(S) }, 5.6),
  eachFrom("rp-each", "The $16$ people who walk have $80^\\circ$. How many degrees is one person?", S => { keys(S); cake(TRIP, { ang: angles(TRIP), tag: "t", lit: 0 })(S) }, 80, 16, "person"),
  whole("rp-all", "So how many people are there in the whole circle?", S => { keys(S); cake(TRIP, { ang: angles(TRIP), tag: "t" })(S) }, 5, "people"),
]

// ── 5. Two pie charts ────────────────────────────────────────────────────

/** Two schools: football is a quarter of one, a sixth of the other. `n`: how many like football, once the student has found it. */
const schools = (o: { sizes?: boolean; n?: [number | null, number | null]; lit?: 0 | 1 } = {}) => (S: Scene) => pie(S, {
  titles: o.sizes ? ["School A, $40$ students", "School B, $120$ students"] : ["School A", "School B"],
  sectors: [
    { id: "a0", from: 0, to: 90, col: BLUE, name: o.n?.[0] ? `$${o.n[0]}$ students` : "Football", tex: "90^\\circ", lit: o.lit === 0 }, { id: "a1", from: 90, to: 360, col: COLS[3], name: "Other", fill: 0.1 },
    { id: "b0", from: 0, to: 60, col: BLUE, name: o.n?.[1] ? `$${o.n[1]}$ students` : "Football", tex: "60^\\circ", lit: o.lit === 1, second: true }, { id: "b1", from: 60, to: 360, col: COLS[3], name: "Other", fill: 0.1, second: true },
  ],
})
const inSchool = (id: string, say: string, k: 0 | 1, N: number, a: number) => ask(id, say, S => { keys(S); schools({ sizes: true, lit: k, n: [k ? 10 : null, null] })(S) }, {
  answer: (N * a) / 360, calc: true, form: eqBox("like football"),
  slips: [{ v: String(a), say: `$${a}$ is the degrees. First find how many degrees one student is.` }, { v: String(360 / N), say: `That is the degrees for one student. How many of those fit in $${deg(a)}$?` }],
  other: `One student is $360 \\div ${N}$ degrees. How many of those fit in $${deg(a)}$?`,
  walk: [{ say: `One student is $360 \\div ${N} = ${deg(360 / N)}$.` }, { say: `Football is $${deg(a)}$. Work out $${a} \\div ${360 / N}$.` }],
  then: schools({ sizes: true, n: [k ? 10 : (N * a) / 360, k ? (N * a) / 360 : null] }),
})
const TWO: Beat[] = [
  pickBeat("tw-pick", "Two schools drew these pie charts. Which school has more students who like football?", S => { pic(S); schools()(S) }, {
    options: ["School A", "School B", "You can't tell"], answer: 2,
    notes: { 0: "School A has the bigger sector. But is it a bigger school?", 1: "We don't know how big School B is." },
    rightNote: "We don't know how many students are in each school.", after: 4400,
  }),
  inSchool("tw-a", "School A has $40$ students. How many of them like football?", 0, 40, 90),
  inSchool("tw-b", "School B has $120$ students. How many of them like football?", 1, 120, 60),
  watch("tw-more", "School A has the bigger sector, but School B has more students who like football.", S => { pic(S); schools({ sizes: true, n: [10, 20] })(S) }, 5.6),
  watch("tw-why", "An angle shows the fraction of the group. It doesn't show how many people.", S => { pic(S); schools({ sizes: true, n: [10, 20] })(S) }, 5.8),
]

// ── 6. Exam questions ────────────────────────────────────────────────────

const X1 = "3 A group of $60$ students were each asked their favourite fruit.\nThe results are shown in the table.\nComplete the pie chart to show the results."
const FRUIT: Cake = { secs: [["Apple", 120], ["Banana", 150], ["Orange", 90]] }
const FN = FRUIT.secs.map(s => s[0]), NF = [20, 25, 15]
const fruit = (f: ((i: number) => DCell | number | string | null) | null) => tab("Fruit", FN, NF, f)

const X2 = "5 A group of people are asked what type of holiday they prefer.\nThe table gives information about the results.\n(a) Complete the table.\n(b) Complete the pie chart to show this information."
const HOL: Cake = { secs: [["Camping", 60], ["Beach", 180], ["Cruise", 80], ["Hiking", 40]] }
const HN = HOL.secs.map(s => s[0]), NH = [15, 45, 20, 10]
const holiday = (f: (i: number) => DCell | number | string | null) => tab("Type of\nholiday", HN, NH, f, "Number of\npeople", "Pie chart\nangle")
const holAll = holiday(i => deg(HOL.secs[i][1]))

const X3 = "3 (a) Laila asks a group of people what type of exercise they prefer.\nThe results are shown in the pie chart.\n(i) $90$ people prefer running.\nCalculate the total number of people Laila asks.\n(ii) Work out the fraction of the group who prefer yoga.\nWrite your answer in its simplest form."
const X3I = "(i) $90$ people prefer running.\nCalculate the total number of people Laila asks.", X3II = "(ii) Work out the fraction of the group who prefer yoga.\nWrite your answer in its simplest form."
const EXER: Cake = { secs: [["Yoga", 75], ["Running", 135], ["Cycling", 90], ["Other", 60]] }
const exer = (o: { yoga?: boolean; lit?: number } = {}) => cake(EXER, { lit: o.lit, ang: i => [o.yoga ? "75^\\circ" : undefined, "135^\\circ", "\\,", "60^\\circ"][i] })

const X4 = "2 In a traffic survey, information about the vehicles passing a checkpoint is recorded.\n(a) $160$ vehicles pass the checkpoint in the morning.\nThe table shows the number of people in each of these vehicles.\n(i) Complete the table.\n(ii) Complete the pie chart to show the results."
const CARS: Cake = { secs: [["$1$", 162], ["$2$", 108], ["$3$ or more", 90]] }, CARS2: Cake = { secs: [["$2$", 108], ["$1$", 162], ["$3$ or more", 90]] }
const CN = ["$1$", "$2$", "$3$ or more"], NC = [72, 48, 40]
const cars = (f: (i: number) => DCell | number | string | null) => tab("Number of\npeople", CN, NC, f, "Frequency", "Pie chart\nangle")
const carsLeft = (S: Scene) => pie(S, { sectors: [{ id: "s2", from: 270, to: 360, col: COLS[2], name: "$3$ or more", tex: "\\,", open: true }], rays: [{ at: 0 }] })

const X5 = "4 A group of students were asked if they wanted a later start to the school day.\nThe pie chart summarises the results.\n$200$ students said no.\nWork out the number of students who said yes."
const LATE: Cake = { secs: [["Yes", 280], ["No", 80]] }
const X6 = "6 The pie chart shows information about the number of goals scored by each player in a football club.\n(b) $8$ of the players each scored $11$ to $15$ goals.\nWork out the total number of players in the club."
const GOALS: Cake = { secs: [["$0$ to $5$ goals", 135], ["$6$ to $10$ goals", 90], ["$11$ to $15$ goals", 72], ["$16$ to $20$ goals", 63]] }
const X7 = "13 The pie chart shows the proportion of junior members and senior members at a gym.\nThere are $120$ more senior members than junior members.\nCalculate the total number of junior and senior members at the gym."
const GYM: Cake = { secs: [["Junior", 60], ["Senior", 300]], start: 162 }
const gym = (o: { both?: boolean; lit?: number } = {}) => cake(GYM, { ang: i => (i ? (o.both ? "300^\\circ" : undefined) : "60^\\circ"), lit: o.lit })
const X8 = "14 A pie chart is used to illustrate the numbers of adults, girls and boys in a group of people.\nThe angles for the adults and girls are $80^\\circ$ and $120^\\circ$ respectively.\nThe diagram shows part of the pie chart.\n(a) Complete the pie chart.\n(b) Express the ratio of numbers of adults : girls : boys in the form $a : b : c$, where $a$, $b$ and $c$ are the smallest possible whole numbers.\n(c) There are $6$ more girls than adults.\nCalculate the number of people in the whole group."
const GROUP: Cake = { secs: [["Adults", 80], ["Girls", 120], ["Boys", 160]] }

/** One sector's people and angle are known: how many are in another part (or the whole circle)? */
const fromOne = (id: string, say: string, board: (S: Scene) => void, o: { n: number; a: number; /** the part that is wanted, in degrees */ want: number; lead: string; who: string; rest?: string }) => {
  const e = o.a / o.n, all = 360 / e, ans = o.want / e
  return ask(id, say, board, {
    answer: ans, calc: true, form: eqBox(o.lead),
    slips: [
      ...(o.want < 360 ? [{ v: String(all), say: o.rest ?? "That is everybody. The question only asks for one part." }] : [{ v: String(all - o.n), say: `The $${o.n}$ count too. The question asks for everybody.` }]),
      { v: String(o.want), say: "That is degrees. How many people is it?" }, { v: String(Number(e.toFixed(3))), say: `That is the degrees for one ${o.who}. Now use it.` },
      { v: String(o.n * o.want), say: `First find the degrees for one ${o.who}.` },
    ],
    other: `$${o.n}$ of them have $${deg(o.a)}$. How many degrees is one of them?`,
    walk: [{ say: `$${o.n}$ of them share $${deg(o.a)}$. How many degrees is one?` }, { say: `$${o.a} \\div ${o.n} = ${Number(e.toFixed(3))}$, so one is $${deg(Number(e.toFixed(3)))}$.` }, { say: o.want === 360 ? `The whole circle is $360^\\circ$. How many fit in it?` : `That part is $${deg(o.want)}$. How many fit in it?` }],
  })
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
/** Three parts of a ratio, in the smallest whole numbers. */
const ratio3 = (id: string, say: string, board: (S: Scene) => void, want: number[], from: number[], walk: Walk) => askBoxes(id, say, board, {
  n: 3, shape: "split", typed: want.join("\n"), answer: want[0], form: S => row([multiBox(S, 0), op("r1", ":"), multiBox(S, 1), op("r2", ":"), multiBox(S, 2)]),
  check: (_S, v) => {
    if (v.join() === want.join()) return { v: "right" }
    if (v.every((x, i) => x > 0 && Math.abs(x / v[0] - want[i] / want[0]) < 1e-9)) return { v: "notyet", say: `That's the right ratio. Every part can still be divided by $${v.every(Number.isInteger) ? v.reduce(gcd) : 2}$.` }
    return { v: "wrong", say: `Start with the three angles, $${from.join(" : ")}$, and divide them all by the same number.` }
  },
  walk,
})

const EXAM: Beat[] = [
  // s21_12 Q3
  ...inQuestion(X1, [
    qIntro("x1-intro", S => { pic(S); fruit(null)(S); cake(FRUIT, { upto: 1, extra: { rays: [{ at: 0 }] } })(S) }),
    each("x1-one", "Let's do this one together. How many degrees is each student?", S => { keys(S); fruit(null)(S); cake(FRUIT, { upto: 1 })(S) }, 60, "student"),
    angleCol("x1-ang", "Now work out the three angles.", S => { inTable(S); fruit(() => null)(S); cake(FRUIT, { upto: 1 })(S) }, [0, 1, 2], NF, 6, FN),
    measure("x1-draw", "Apple is drawn already. Turn the yellow line to draw banana, $150^\\circ$.", FRUIT, 1, { table: fruit(i => deg(FRUIT.secs[i][1])), then: S => speak(S, "The part that is left is orange, and it is $90^\\circ$."), wait: 5000 }),
  ]),
  // w24_12 Q5
  ...inQuestion(X2, [
    qIntro("x2-intro", S => { pic(S); holiday(i => (i ? null : "60^\\circ"))(S); cake(HOL, { upto: 1, ang: angles(HOL) })(S) }, { say: "We'll do this one together too." }),
    eachFrom("x2-one", "$15$ people have $60^\\circ$. How many degrees is one person?", S => { keys(S); holiday(i => (i ? null : "60^\\circ"))(S); cake(HOL, { upto: 1, ang: angles(HOL) })(S) }, 60, 15, "person"),
    angleCol("x2-table", "One person is $4^\\circ$. Complete the table.", S => { inTable(S); holiday(i => (i ? null : "60^\\circ"))(S); cake(HOL, { upto: 1, ang: angles(HOL) })(S) }, [1, 2, 3], NH, 4, HN, {
      then: S => speak(S, "$60 + 180 + 80 + 40 = 360$, so they are right."), wait: 4400,
    }),
    measure("x2-beach", "Now draw beach, $180^\\circ$. Start from the camping line.", HOL, 1, { table: holAll, upto: 2 }),
    measure("x2-cruise", "Then cruise is $80^\\circ$.", HOL, 2, { table: holAll, then: S => speak(S, "The part that is left is hiking, $40^\\circ$."), wait: 4800 }),
  ], { short: "(b) Complete the pie chart to show this information.", shorts: { "x2-one": "(a) Complete the table.", "x2-table": "(a) Complete the table." } }),
  // w23_22 Q3(a)
  ...inQuestion(X3, [
    qIntro("x3-intro", S => { pic(S); exer()(S) }, { say: "Here is a new kind. We'll do it together.", after: 6 }),
    eachFrom("x3-one", "$90$ people have $135^\\circ$. How many degrees is one person?", S => { keys(S); exer({ lit: 1 })(S) }, 135, 90, "person"),
    whole("x3-i", "One person is $1.5^\\circ$. How many people does Laila ask?", S => { keys(S); exer()(S) }, 1.5, "people"),
    ask("x3-yoga", "Now part (ii). What is the angle for yoga?", S => { keys(S); exer({ lit: 0 })(S) }, {
      answer: 75, calc: true, form: eqBox("yoga", true),
      slips: [{ v: "285", say: "That is the other three together. Take it away from $360^\\circ$." }, { v: "165", say: "Cycling has a square corner, so it is $90^\\circ$." }],
      other: "All four angles add up to $360^\\circ$. Cycling is a right angle.",
      walk: [{ say: "All four angles add up to $360^\\circ$. The square corner is $90^\\circ$." }, { say: "Work out $360 - 135 - 90 - 60$." }],
      then: exer({ yoga: true, lit: 0 }),
    }),
    askFrac("x3-ii", "What fraction is that of the circle, in its simplest form?", S => { keys(S); exer({ yoga: true, lit: 0 })(S) }, {
      top: 75, bot: 360, lead: atom("fl", words("yoga")), lowest: true,
      slips: [{ v: "75/240", say: "$75$ is degrees, so the bottom has to be degrees too." }, { v: "75/285", say: "The bottom is the whole circle, $360^\\circ$." }],
      walk: [{ say: "Yoga is $75^\\circ$ out of $360^\\circ$." }, { say: "Write $75$ over $360$, then divide both by the same number." }],
    }),
  ], { shorts: { "x3-one": X3I, "x3-i": X3I, "x3-yoga": X3II, "x3-ii": X3II } }),
  // w24_21 Q2(a)
  ...inQuestion(X4, [
    qIntro("x4-intro", S => { pic(S); cars(i => (i === 2 ? "90^\\circ" : null))(S); carsLeft(S) }, { say: "Now do these on your own. Read this one first.", after: 5.4 }),
    ...tracked("finding the angles", [angleCol("x4-i", "Fill in the two missing angles.", S => { inTable(S); cars(i => (i === 2 ? "90^\\circ" : null))(S); carsLeft(S) }, [0, 1], NC, 2.25, CN)]),
    ...tracked("drawing a sector", [measure("x4-ii", "Now draw the line that finishes the pie chart.", CARS, 0, { table: cars(i => deg(CARS.secs[i][1])), printed: 2, swap: CARS2 })]),
  ], { short: "(ii) Complete the pie chart to show the results.", shorts: { "x4-i": "(i) Complete the table." } }),
  // s17_12 Q4
  ...inQuestion(X5, [
    qIntro("x5-intro", S => { pic(S); cake(LATE, { ang: i => (i ? "80^\\circ" : undefined) })(S) }, { say: "Here is the next one." }),
    ...tracked("going from an angle to people", [fromOne("x5", "How many students said yes?", S => { keys(S); cake(LATE, { ang: i => (i ? "80^\\circ" : undefined) })(S) }, { n: 200, a: 80, want: 280, lead: "yes", who: "student", rest: "That is everybody. $200$ of them said no." })]),
  ]),
  ...onlyAfter(["x5"], ownQ("Some people were asked if they own a car.\n$40$ people said no.\nWork out the number of people who said yes.", fromOne("x5-like", "Here is one more like it.", S => { keys(S); cake({ secs: [["Yes", 288], ["No", 72]] }, { ang: i => (i ? "72^\\circ" : undefined) })(S) }, { n: 40, a: 72, want: 288, lead: "yes", who: "person", rest: "That is everybody. $40$ of them said no." }))),
  // s20_12 Q6(b)
  ...inQuestion(X6, [
    qIntro("x6-intro", S => { pic(S); cake(GOALS, { ang: i => ["135^\\circ", "\\,", "72^\\circ", undefined][i] })(S) }, { say: "This one asks for everybody." }),
    ...tracked("finding how many people there are", [fromOne("x6", "How many players are in the club?", S => { keys(S); cake(GOALS, { ang: i => ["135^\\circ", "\\,", "72^\\circ", undefined][i] })(S) }, { n: 8, a: 72, want: 360, lead: "players", who: "player" })]),
  ]),
  ...onlyAfter(["x6"], ownQ("The pie chart shows how some students travel to school.\n$12$ of the students cycle.\nWork out the total number of students.", fromOne("x6-like", "Here is one more like it.", S => { keys(S); cake({ secs: [["Bus", 216], ["Cycle", 54], ["Walk", 90]] }, { ang: i => ["216^\\circ", "54^\\circ", "\\,"][i] })(S) }, { n: 12, a: 54, want: 360, lead: "students", who: "student" }))),
  // s24_11 Q13
  ...inQuestion(X7, [
    qIntro("x7-intro", S => { pic(S); gym()(S) }, { say: "Here is a new kind. We'll do it together.", after: 5.4 }),
    ask("x7-senior", "What is the angle for the senior members?", S => { keys(S); gym({ lit: 1 })(S) }, {
      answer: 300, calc: true, form: eqBox("senior", true), slips: [{ v: "120", say: "The two sectors make a whole circle, not a half." }],
      other: "The two sectors make $360^\\circ$ together.",
      walk: [{ say: "The two sectors make $360^\\circ$ together." }, { say: "Work out $360 - 60$." }], then: gym({ both: true }),
    }),
    ask("x7-more", "How many more degrees does senior have than junior?", S => { keys(S); gym({ both: true })(S) }, {
      answer: 240, calc: true, form: eqBox("how much more", true), slips: [{ v: "360", say: "That is both of them together. How much bigger is one than the other?" }],
      walk: [{ say: "Senior is $300^\\circ$, and junior is $60^\\circ$." }, { say: "Work out $300 - 60$." }],
    }),
    eachFrom("x7-one", "The extra $240^\\circ$ is the $120$ extra members. How many degrees is one member?", S => { keys(S); gym({ both: true })(S) }, 240, 120, "member"),
    whole("x7", "One member is $2^\\circ$. How many members are there altogether?", S => { keys(S); gym({ both: true })(S) }, 2, "members"),
  ]),
  // s15_11 Q14
  ...inQuestion(X8, [
    qIntro("x8-intro", S => { pic(S); cake(GROUP, { upto: 1, ang: angles(GROUP) })(S) }, { say: "Last one. Do all three parts on your own.", after: 6.5 }),
    ...tracked("drawing a sector", [measure("x8-a", "Part (a). Draw the line that finishes the pie chart.", GROUP, 1, { ang: i => (i < 2 ? deg(GROUP.secs[i][1]) : undefined) })]),
    ...tracked("a ratio from angles", [ratio3("x8-b", "Part (b). What is adults : girls : boys?", S => { keys(S); cake(GROUP, { ang: i => (i < 2 ? deg(GROUP.secs[i][1]) : undefined) })(S) }, [2, 3, 4], [80, 120, 160], [{ say: "First find the angle for the boys. All three make $360^\\circ$." }, { say: "The angles are $80 : 120 : 160$." }, { say: "Divide all three by $40$." }])]),
    ...tracked("using a difference", [ask("x8-c", "Part (c). How many people are there?", S => { keys(S); cake(GROUP, { ang: angles(GROUP) })(S) }, {
      answer: 54, calc: true, form: eqBox("people"),
      slips: [{ v: "27", say: "Check the degrees for one person. $40^\\circ$ is $6$ people." }, { v: "18", say: "$120^\\circ$ is all the girls. How much more is that than the adults?" }, { v: "9", say: "That is the parts in the ratio. How many people is one part?" }],
      other: "Girls have $40^\\circ$ more than adults, and that is $6$ people.",
      walk: [{ say: "How many more degrees do girls have than adults?" }, { say: "It is $120 - 80 = 40$, so $40^\\circ$ is $6$ people." }, { say: "How many times does $40^\\circ$ go into $360^\\circ$? Each time is $6$ people." }],
    })]),
  ], { shorts: { "x8-a": "(a) Complete the pie chart.", "x8-b": "(b) Express the ratio of numbers of adults : girls : boys in the form $a : b : c$, where $a$, $b$ and $c$ are the smallest possible whole numbers.", "x8-c": "(c) There are $6$ more girls than adults.\nCalculate the number of people in the whole group." } }),
]

// ── 7. The check ─────────────────────────────────────────────────────────

const angleOf = (id: string, say: string, head: string, names: string[], ns: number[], k: number) => {
  const N = sum(ns), e = 360 / N
  return ask(id, say, S => { keys(S); tab(head, names, ns, null, "People")(S); pie(S, {}) }, {
    answer: ns[k] * e, calc: true, form: eqBox(names[k], true),
    slips: [{ v: String(e), say: "That is one person." }, { v: String(ns[k]), say: "That is people. Each person is more than one degree." }],
    other: `There are $${N}$ people altogether. How many degrees is one person?`,
    walk: [{ say: `Add up the people. There are $${N}$.` }, { say: `One person is $360 \\div ${N} = ${deg(e)}$.` }, { say: `${names[k]} has $${ns[k]}$ people.` }],
    then: cake({ secs: names.map((t, i) => [t, ns[i] * e]) }, { ang: i => deg(ns[i] * e) }), wait: 4200,
  })
}
const peopleIn = (id: string, say: string, C: Cake, N: number, k: number) => {
  const e = 360 / N, a = C.secs[k][1]
  return ask(id, say, S => { keys(S); cake(C, { ang: angles(C) })(S) }, {
    answer: a / e, calc: true, form: eqBox(C.secs[k][0]),
    slips: [{ v: String(a * e), say: `That is more than all $${N}$ of them.` }, { v: String(e), say: "That is the degrees for one person." }, { v: String(a), say: "That is degrees. How many people is it?" }],
    other: `$${N}$ people share $360^\\circ$. How many degrees is one person?`,
    walk: [{ say: `One person is $360 \\div ${N} = ${deg(e)}$.` }, { say: `The sector is $${deg(a)}$. Work out $${a} \\div ${e}$.` }],
  })
}
const fracOf = (id: string, say: string, C: Cake, k: number) => askFrac(id, say, S => { keys(S); cake(C, { ang: i => (i === k ? deg(C.secs[i][1]) : undefined) })(S) }, {
  top: C.secs[k][1], bot: 360, lead: atom("fl", words(C.secs[k][0])), lowest: true,
  slips: [{ v: `${C.secs[k][1]}/${360 - C.secs[k][1]}`, say: "The bottom is the whole circle, $360^\\circ$." }, { v: `360/${C.secs[k][1]}`, say: "That is upside down. The whole circle goes at the bottom." }, { v: `${C.secs[k][1]}/100`, say: "The whole circle is $360^\\circ$, not $100$." }],
  walk: [{ say: `The sector is $${deg(C.secs[k][1])}$ out of $360^\\circ$.` }, { say: "Write it as a fraction, then make it simpler." }],
})
const drawOne = (id: string, say: string, name: string, a: number) => measure(id, say, { secs: [[name, a], ["", 360 - a]] }, 0, { upto: 1 })

const CHECK = checkUp("c", [
  pictured("finding an angle",
    ["The table shows the drinks some people chose.\nA pie chart is drawn to show this.", angleOf("c1", "What is the angle for tea?", "Drink", ["Tea", "Milk", "Water"], [7, 12, 11], 0)],
    ["The table shows the sports some people like.\nA pie chart is drawn to show this.", angleOf("c1-like", "One more. What is the angle for tennis?", "Sport", ["Tennis", "Cricket", "Hockey"], [11, 19, 15], 0)]),
  pictured("going from an angle to people",
    ["The pie chart shows how $72$ people go to work.", peopleIn("c2", "How many of them take the bus?", { secs: [["Bus", 125], ["Car", 145], ["Walk", 90]] }, 72, 0)],
    ["The pie chart shows the favourite subjects of $120$ students.", peopleIn("c2-like", "One more. How many of them chose maths?", { secs: [["Maths", 84], ["Art", 156], ["Science", 120]] }, 120, 0)]),
  pictured("finding how many people there are",
    ["The pie chart shows the colours of some cars.\n$28$ of the cars are red.", fromOne("c3", "How many cars are there altogether?", S => { keys(S); cake({ secs: [["White", 170], ["Red", 70], ["Black", 120]] }, { ang: i => (i === 1 ? "70^\\circ" : undefined) })(S) }, { n: 28, a: 70, want: 360, lead: "cars", who: "car" })],
    ["The pie chart shows the pets some people have.\n$18$ of them have a bird.", fromOne("c3-like", "One more. How many people are there altogether?", S => { keys(S); cake({ secs: [["Cat", 190], ["Bird", 54], ["Fish", 116]] }, { ang: i => (i === 1 ? "54^\\circ" : undefined) })(S) }, { n: 18, a: 54, want: 360, lead: "people", who: "person" })]),
  pictured("drawing a sector",
    ["In a pie chart, the sector for rice is $130^\\circ$.", drawOne("c4", "Draw the sector. Turn the yellow line.", "Rice", 130)],
    ["In a pie chart, the sector for pasta is $75^\\circ$.", drawOne("c4-like", "One more. Turn the line to draw this sector.", "Pasta", 75)]),
  pictured("a fraction from an angle",
    ["The pie chart shows how some students feel about homework.", fracOf("c5", "What fraction said yes, in its simplest form?", { secs: [["Yes", 144], ["No", 216]] }, 0)],
    ["The pie chart shows the games some children play.", fracOf("c5-like", "One more. What fraction play chess, in its simplest form?", { secs: [["Chess", 100], ["Cards", 260]] }, 0)]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, everybody shares the $360^\\circ$ equally.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Divide $360^\\circ$ by the number of people. That is the angle for one person.",
          "Multiply it by the number of people in a group to find the angle of their sector.",
          "To go back from an angle to people, divide by the angle for one person.",
          "All the angles add up to $360^\\circ$, so check them before you draw.",
          "A bigger sector is a bigger fraction of the group. It isn't always more people.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...SLICES, ...BIGGER, ...DRAW, ...BACK, ...TWO, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["sl-friends", "A slice for each person"],
  ["bg-table", "A bigger group"],
  ["dp-top", "Drawing a pie chart"],
  ["rp-chart", "From angles to people"],
  ["tw-pick", "Two pie charts"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
