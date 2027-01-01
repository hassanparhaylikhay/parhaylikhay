/**
 * Probability from Venn diagrams (8.3, the fifth lesson of Unit 8), on the
 * number board's Venn board.
 *
 * A class of 20 students is a rectangle of dots, some of them in the football
 * circle, some in the cricket circle. The student picks somebody at random (a
 * ring runs from dot to dot and stops), then taps the parts a question is
 * about and counts: over everyone, because anyone can be picked. Then the
 * pick is from one circle only, and everybody else goes dim: only that circle
 * is on the bottom now. Numbers take the place of the dots, and last,
 * probabilities do.
 *
 * Exam questions (read from the printed papers, answers from the mark schemes):
 * w15_21 Q4(c) → n(Q') 7, 3/10; s23_21 Q5(a) → 5, {1, 3, 9}, multiples of 6,
 * 3/7; w21_11 Q19(a)(ii) → 4/12; w17_22 Q6(a) → 1, {10, 12, 14, 15, 16, 18,
 * 20}, 7/11; s14_21 Q2(a)(i)-(iii) → 0, {7, 8, 11, 13, 14}, 3/11; w10_12 Q11 →
 * 8, {5, 6, 7, 8, 9}, 3/10.
 *
 * Colours: the first circle blue, the second pink, the third yellow; the parts
 * we want are shaded chalk, as on the paper; the one who is picked is yellow.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import { type Scene, type SDef, type SItem, BLUE, PINK, YELLOW, later, pickSecs, resetBeat, vset } from "./scene"
import { type Beat, type Walk, ask, inQuestion, look, pickBeat, qIntro, room, shadeSets, sortSets, tapSetItems, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { keys, pic, speak } from "./stat-kit"
import { P, askP } from "./chance"

type Draw = (S: Scene) => void
/** A picture with nothing to type, and one with a line under it. */
const on = (f: Draw): Draw => S => { pic(S); f(S) }
const typing = (f: Draw): Draw => S => { keys(S); f(S) }
const set = (id: string, col: string, tex = id): SDef => ({ id, tex, col })
const lineOf = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", lead), op("qe", "="), box])
const counted = (what: string) => (_S: Scene, box: ENode) => row([box, atom("qu", `\\text{ ${what}}`)])
const PR = (inside: string) => `P(${inside})`
/** The hint after which everything it shows is on the picture. */
const show = (say: string, f?: Draw) => ({ say, ...(f ? { show: f } : {}) })

// ── a class of twenty ────────────────────────────────────────────────────

const F = set("F", BLUE), C = set("C", PINK)
const CLASS: Record<number, number> = { 1: 6, 3: 3, 2: 4, 0: 7 }
interface Look { shade?: number[]; lit?: string[]; only?: number[]; numbers?: boolean }
const cls = (o: Look = {}): Draw => S => { vset(S, [F, C], { dots: CLASS, steady: true, people: true, ...o, counts: o.numbers ? { 1: "6", 3: "3", 2: "4", 0: "7" } : {} }) }
const PLAYS: Record<number, string> = { 1: "This student plays only football.", 2: "This student plays only cricket.", 3: "This student plays both.", 0: "This student plays neither." }

/** The student taps, a ring runs over the dots and stops on one of them: somebody picked at random, `times` times. */
const pickOne = (id: string, text: string, draw: Draw, says: Record<number, string>, o: { from?: number[]; times?: number } = {}): Beat => ({
  id, say: text,
  enter: S => {
    on(draw)(S)
    const all = (o.from ?? [1, 3, 2, 0]).flatMap(m => Array.from({ length: CLASS[m] }, (_, j): [number, number] => [m, j]))
    const times = o.times ?? 3
    let n = 0, was: [number, number] | null = null, busy = false
    const other = (not: [number, number] | null) => { let q = all[0]; do q = all[Math.floor(Math.random() * all.length)]; while (q === not); return q }
    const go = (S2: Scene) => {
      const V = S2.sets
      if (busy || !V) return
      busy = true
      V.tapRegions = false
      const path: [number, number][] = [was ?? other(null)]
      while (path.length < 11) path.push(other(path[path.length - 1]))
      V.pick = { path, t0: S2.time }
      later(S2, pickSecs(path.length - 1) + 0.3, S3 => {
        busy = false
        was = path[path.length - 1]
        n++
        if (n < times) { speak(S3, `${says[was[0]]} Pick another one.`); ready(S3); return }
        speak(S3, says[was[0]])
        S3.got.add("tapped")
      })
    }
    const ready = (S2: Scene) => { if (S2.sets) { S2.sets.tapRegions = true; S2.sets.want = [all[0][0]] } S2.onRegionTap = S3 => go(S3) }
    ready(S)
    look(S)
  },
  done: S => S.got.has("tapped"),
  advanceAfter: 2800,
})

const NEITHER = "These students play neither game.", ONLY_F = "These students play only football.", ONLY_C = "These students play only cricket."
const OUTSIDE = "The $7$ outside the circles can be picked too. Count everyone in the class."

const PEOPLE: Beat[] = [
  watch("v-intro", "Here are the $20$ students in a class. Each dot is one student.", on(cls()), 5),
  watch("v-f", "The students inside circle $F$ play football.", on(cls({ lit: ["F"] })), 4.4),
  watch("v-c", "The students inside circle $C$ play cricket.", on(cls({ lit: ["C"] })), 4.4),
  shadeSets("v-both", "Some of them play both games. Tap the part where they are.", on(cls()), {
    right: [3], notes: { 1: ONLY_F, 2: ONLY_C, 0: NEITHER }, walk: [show("They are inside both circles at once.", S => { if (S.sets) S.sets.lit = ["F", "C"] })],
    then: S => speak(S, "These $3$ students play football and cricket."), wait: 3000,
  }),
  shadeSets("v-none", "Some students play neither game. Tap the part where they are.", on(cls()), {
    right: [0], notes: { 1: ONLY_F, 2: ONLY_C, 3: "These students play both games." }, walk: [show("They are outside both circles.")],
    then: S => speak(S, "These $7$ students are outside both circles."), wait: 3000,
  }),
  pickOne("v-pick", "Now pick one student at random. Tap the diagram.", cls(), PLAYS),
  ask("v-all", "Any student can be picked. How many students is that?", typing(cls()), {
    answer: 20, form: counted("students"), calc: true,
    slips: [{ v: "13", say: "The $7$ outside the circles are in the class too." }, { v: "16", say: "That counts the $3$ in the middle twice, and leaves out the $7$ outside." }, { v: "23", say: "The $3$ in the middle are counted twice there." }],
    other: "Count every dot in the rectangle.", walk: [show("Everyone in the rectangle is in the class."), show("Count the dots in all four parts.")],
  }),
  shadeSets("v-f-tap", "We want a student who plays football. Tap every part where they are.", on(cls()), {
    right: [1, 3], notes: { 2: ONLY_C, 0: NEITHER }, more: "There are more football players. Where are they?",
    walk: [show("The football players are all inside circle $F$.", S => { if (S.sets) S.sets.lit = ["F"] })],
  }),
  askP("v-f-p", "What is the probability that the student plays football?", typing(cls({ shade: [1, 3] })), {
    answer: [9, 20], lead: P("football"), slips: [{ v: "6÷20", say: "The $3$ in the middle play football too." }, { v: "9÷13", say: OUTSIDE }, { v: "9÷7", say: OUTSIDE }],
    other: "How many play football, out of how many students?", walk: [show("Count the dots inside circle $F$."), show("Put that over all $20$ students.")],
    then: S => speak(S, "We can write this as $P(F) = \\frac{9}{20}$."), wait: 3800,
  }),
  askP("v-and-p", "$F \\cap C$ means in *both* circles. What is $P(F \\cap C)$?", typing(cls()), {
    answer: [3, 20], lead: PR("F \\cap C"), slips: [{ v: "3÷9", say: "Anyone in the class can be picked, not only the football players." }, { v: "3÷7", say: "Anyone in the class can be picked, not only the cricket players." }, { v: "3÷13", say: OUTSIDE }, { v: "13÷20", say: "That is in one circle or the other. $\\cap$ means in both." }, { v: "16÷20", say: "$\\cap$ means in both circles at once. Look at the middle." }],
    other: "How many students are in both circles, out of the whole class?", walk: [show("The middle part is in both circles.", cls({ shade: [3] })), show("Put how many are there over all $20$ students.")],
    then: cls({ shade: [3] }),
  }),
  shadeSets("v-or-tap", "$F \\cup C$ means in $F$ or in $C$, or in both. Tap every part of it.", on(cls()), {
    right: [1, 3, 2], notes: { 0: "These students are not in either circle." }, more: "That's part of it. Which other parts are in a circle?",
    walk: [show("Every part inside a circle belongs to $F \\cup C$.", S => { if (S.sets) S.sets.lit = ["F", "C"] })],
  }),
  askP("v-or-p", "What is $P(F \\cup C)$?", typing(cls({ shade: [1, 3, 2] })), {
    answer: [13, 20], lead: PR("F \\cup C"), slips: [{ v: "16÷20", say: "$9 + 7$ counts the $3$ in the middle twice." }, { v: "10÷20", say: "The $3$ in the middle count too. They are in both circles." }, { v: "3÷20", say: "That is only the middle. Count everyone inside the circles." }],
    other: "Count every shaded dot once, out of the whole class.", walk: [show("Count the dots in the three shaded parts."), show("Put that over all $20$ students.")],
  }),
  shadeSets("v-not-tap", "$F'$ means *not* in $F$. Tap every part of it.", on(cls()), {
    right: [2, 0], notes: { 1: "These students are in $F$.", 3: "These students are in $F$ too." }, more: "There are more students who are not in $F$. Where are they?",
    walk: [show("Find every part outside circle $F$.", S => { if (S.sets) S.sets.lit = ["F"] })],
  }),
  askP("v-not-p", "What is $P(F')$?", typing(cls({ shade: [2, 0] })), {
    answer: [11, 20], lead: PR("F'"), slips: [{ v: "7÷20", say: "The $4$ who play only cricket are not in $F$ either." }, { v: "9÷20", say: "That is $P(F)$. The dash means *not* in $F$." }, { v: "4÷20", say: "The $7$ outside the circles are not in $F$ either." }],
    other: "Count every shaded dot, out of the whole class.", walk: [show("Count the dots in the two shaded parts."), show("Put that over all $20$ students.")],
    then: S => speak(S, "$9$ play football and $11$ don't, so $P(F)$ and $P(F')$ add up to $1$."), wait: 5200,
  }),
]

// ── picked from one circle ───────────────────────────────────────────────

const IN_C = [2, 3], IN_F = [1, 3]
const ONE: Beat[] = [
  watch("o-intro", "This time, the student is picked from the cricket players only.", on(cls({ only: IN_C })), 5),
  pickOne("o-pick", "Pick a cricket player at random. Tap the diagram.", cls({ only: IN_C }), { 2: "This one plays only cricket.", 3: "This one plays football too." }, { from: IN_C }),
  ask("o-n", "How many students can be picked now?", typing(cls({ only: IN_C })), {
    answer: 7, form: counted("students"), slips: [{ v: "20", say: "Only the cricket players can be picked now." }, { v: "4", say: "The $3$ in the middle play cricket too." }],
    other: "Count everyone inside circle $C$.", walk: [show("Only the students inside circle $C$ can be picked."), show("Count both of its parts.")],
  }),
  askP("o-p", "What is the probability that this cricket player plays football too?", typing(cls({ only: IN_C })), {
    answer: [3, 7], lead: P("football too"), slips: [{ v: "3÷20", say: "Only the $7$ cricket players can be picked, so $20$ can't go on the bottom." }, { v: "9÷20", say: "The pick is only from the cricket players. Look inside circle $C$." }, { v: "9÷7", say: "Only $3$ of the football players are inside circle $C$." }, { v: "3÷4", say: "The $3$ in the middle can be picked too, so $7$ students go on the bottom." }],
    other: "Look only inside circle $C$. How many of them play football?", walk: [show("$7$ students can be picked."), show("The $3$ in the middle play football too.", cls({ only: IN_C, shade: [3] }))],
    then: cls({ only: IN_C, shade: [3] }),
  }),
  askP("o-f", "Now a *football* player is picked. What is the probability that they play cricket too?", typing(cls({ only: IN_F })), {
    answer: [3, 9], lead: P("cricket too"), slips: [{ v: "3÷7", say: "That was for the cricket players. How many football players are there?" }, { v: "3÷20", say: "Only the football players can be picked, so $20$ can't go on the bottom." }, { v: "3÷6", say: "The $3$ in the middle can be picked too, so $9$ students go on the bottom." }],
    other: "Look only inside circle $F$. How many of them play cricket?", walk: [show("Only the students inside circle $F$ can be picked."), show("The $3$ in the middle play cricket too.", cls({ only: IN_F, shade: [3] }))],
    then: S => { cls({ only: IN_F, shade: [3] })(S); speak(S, "It is the same $3$ students, but now they are picked from $9$.") }, wait: 4600,
  }),
]

// ── numbers, and probabilities, in the circles ───────────────────────────

const T = set("T", BLUE), W = set("S", PINK)
const CLUB: Record<number, string> = { 1: "8", 3: "5", 2: "11", 0: "6" }
const club = (o: Look = {}): Draw => S => { vset(S, [T, W], { steady: true, counts: CLUB, shade: o.shade, only: o.only }) }
const RAIN = set("R", BLUE), WIND = set("W", PINK)
const sky = (counts: Record<number, string>, shade?: number[]): Draw => S => { vset(S, [RAIN, WIND], { steady: true, counts, shade }) }

const NUMBERS: Beat[] = [
  watch("n-num", "On paper, each part has a number instead of dots.", on(cls({ numbers: true })), 5),
  watch("n-club", "Here is a sports club. $T$ is the people who play tennis, and $S$ is the people who swim.", on(club()), 6),
  ask("n-all", "How many people are in the club?", typing(club()), {
    answer: 30, form: counted("people"), calc: true, slips: [{ v: "24", say: "The $6$ outside the circles are in the club too." }, { v: "19", say: "Don't forget the ones in the middle and the ones outside." }, { v: "25", say: "The $5$ in the middle are in the club too." }],
    other: "Add the numbers in all four parts.", walk: [show("Every part of the rectangle is in the club."), show("Add the four numbers.")],
  }),
  askP("n-only", "A person is picked at random. What is the probability of tennis but not swimming?", typing(club()), {
    answer: [8, 30], lead: PR("T \\cap S'"), slips: [{ v: "13÷30", say: "The $5$ in the middle swim too. Leave them out." }, { v: "8÷13", say: "Anyone in the club can be picked. How many people is that?" }, { v: "8÷24", say: "The $6$ outside the circles can be picked too." }],
    other: "Which part is inside $T$ but outside $S$?", walk: [show("They are inside $T$ but outside $S$.", club({ shade: [1] })), show("Put that number over everyone in the club.")],
    then: club({ shade: [1] }),
  }),
  askP("n-none", "What is $P((T \\cup S)')$?", typing(club()), {
    answer: [6, 30], lead: PR("(T \\cup S)'"), slips: [{ v: "24÷30", say: "That is $T \\cup S$. The dash means everything outside it." }, { v: "6÷24", say: "The $6$ outside can be picked too, so all $30$ go on the bottom." }],
    other: "Which part is outside both circles?", walk: [show("$T \\cup S$ is everything inside the circles.", club({ shade: [1, 3, 2] })), show("The dash means everything else.", club({ shade: [0] }))],
    then: club({ shade: [0] }),
  }),
  askP("n-from", "Now a *swimmer* is picked. What is the probability that they play tennis too?", typing(club({ only: [2, 3] })), {
    answer: [5, 16], lead: P("tennis too"), slips: [{ v: "5÷30", say: "Only a swimmer can be picked now. How many swimmers are there?" }, { v: "5÷11", say: "The $5$ in the middle swim too, so there are $16$ swimmers." }, { v: "5÷13", say: "That is from the tennis players. The pick is from the swimmers." }, { v: "13÷30", say: "Only a swimmer can be picked now. Look inside circle $S$." }],
    other: "Look only inside circle $S$. How many of them play tennis?", walk: [show("Only the people inside circle $S$ can be picked."), show("The $5$ in the middle play tennis too.", club({ only: [2, 3], shade: [3] }))],
    then: club({ only: [2, 3], shade: [3] }),
  }),
  watch("p-intro", "Sometimes each part has a probability in it. $R$ is rain tomorrow, and $W$ is wind.", on(sky({ 3: "0.2" })), 6),
  askP("p-r", "$P(R) = 0.5$, and $0.2$ of that is in the middle. What goes in the rest of $R$?", typing(sky({ 3: "0.2", 1: "?" })), {
    answer: [0.3, 1], dec: true, lead: P("only rain"), slips: [{ v: "0.5", say: "$0.5$ is for all of $R$, and the middle is part of $R$." }, { v: "0.7", say: "The middle is part of $R$ already. Take it away from $0.5$." }],
    other: "The two parts of $R$ add up to $0.5$.", walk: [show("The two parts of $R$ add up to $0.5$."), show("The middle is $0.2$, so take that away.")],
    then: sky({ 3: "0.2", 1: "0.3" }),
  }),
  askP("p-w", "$P(W) = 0.4$. What goes in the rest of $W$?", typing(sky({ 3: "0.2", 1: "0.3", 2: "?" })), {
    answer: [0.2, 1], dec: true, lead: P("only wind"), slips: [{ v: "0.4", say: "$0.4$ is for all of $W$, and the middle is part of $W$." }, { v: "0.6", say: "The middle is part of $W$ already. Take it away from $0.4$." }],
    other: "The two parts of $W$ add up to $0.4$.", walk: [show("The two parts of $W$ add up to $0.4$."), show("The middle is $0.2$, so take that away.")],
    then: sky({ 3: "0.2", 1: "0.3", 2: "0.2" }),
  }),
  askP("p-out", "All four parts add up to $1$. What goes outside the circles?", typing(sky({ 3: "0.2", 1: "0.3", 2: "0.2", 0: "?" })), {
    answer: [0.3, 1], dec: true, lead: P("neither"), slips: [{ v: "0.1", say: "$0.5 + 0.4$ counts the middle twice. Add the three numbers you can see." }, { v: "0.7", say: "That is what the circles add up to. How much is left?" }],
    other: "Add the three numbers inside the circles. What is left, to make $1$?", walk: [show("Add the three numbers inside the circles."), show("Take that away from $1$.")],
    then: sky({ 3: "0.2", 1: "0.3", 2: "0.2", 0: "0.3" }),
  }),
  askP("p-or", "What is the probability of rain or wind, or both?", typing(sky({ 3: "0.2", 1: "0.3", 2: "0.2", 0: "0.3" })), {
    answer: [0.7, 1], dec: true, lead: PR("R \\cup W"), slips: [{ v: "0.9", say: "$0.5 + 0.4$ counts the middle twice." }, { v: "0.5", say: "The middle counts too. That is both rain and wind." }, { v: "0.2", say: "That is only both together. Rain on its own counts, and so does wind." }],
    other: "Add every part inside the circles.", walk: [show("It is every part inside the circles.", sky({ 3: "0.2", 1: "0.3", 2: "0.2", 0: "0.3" }, [1, 3, 2])), show("Add those three numbers.")],
    then: sky({ 3: "0.2", 1: "0.3", 2: "0.2", 0: "0.3" }, [1, 3, 2]),
  }),
]

// ── numbers sorted into circles ──────────────────────────────────────────

/** A set given by a rule: which numbers are in it, and how to say that one is or isn't. */
interface Rule { d: SDef; has: (v: number) => boolean; yes: string; no: string }
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const multiple = (id: string, col: string, k: number): Rule => ({ d: set(id, col), has: v => v % k === 0, yes: `is a multiple of $${k}$`, no: `is not a multiple of $${k}$` })
const factor = (id: string, col: string, k: number): Rule => ({ d: set(id, col), has: v => k % v === 0, yes: `is a factor of $${k}$`, no: `is not a factor of $${k}$` })
const odd = (id: string, col: string): Rule => ({ d: set(id, col), has: v => v % 2 === 1, yes: "is odd", no: "is even" })
const prime = (id: string, col: string): Rule => ({ d: set(id, col), has: v => v > 1 && !range(2, v - 1).some(k => v % k === 0), yes: "is prime", no: "is not prime" })
const listed = (id: string, col: string, list: number[]): Rule => ({ d: set(id, col), has: v => list.includes(v), yes: `is in the list for $${id}$`, no: `is not in the list for $${id}$` })
interface Sorted { all: number[]; rules: Rule[]; /** the order they went in (each keeps its place from then on) */ order?: number[] }
const maskOf = (Q: Sorted, v: number) => Q.rules.reduce((m, r, i) => m | (r.has(v) ? 1 << i : 0), 0)
const num = (id: string) => Number(id.slice(1))
/** The Venn diagram of a question, its numbers in their places (`tray`: still to be put in; `off`: not there yet). */
const venn = (Q: Sorted, o: { tray?: number[]; off?: number[]; ring?: number[]; shade?: number[]; only?: number[]; layers?: { masks: number[]; col: string }[] } = {}): Draw => S => {
  const items: SItem[] = (Q.order ?? Q.all).filter(v => !o.off?.includes(v)).map(v => ({ id: `n${v}`, tex: String(v), at: o.tray?.includes(v) ? null : maskOf(Q, v), ...(o.ring?.includes(v) ? { ring: -9 } : {}) }))
  vset(S, Q.rules.map(r => r.d), { steady: true, items, shade: o.shade, only: o.only, layers: o.layers })
}
/** The student drags some of the numbers in, and the rest follow by themselves. */
const sortIn = (id: string, text: string, Q: Sorted, tray: number[], o: { off?: number[]; walk?: Walk } = {}): Beat => {
  const off = o.off ?? []
  Q.order = [...Q.all.filter(v => !tray.includes(v) && !off.includes(v)), ...tray, ...off]
  return sortSets(id, text, on(venn(Q, { tray, off })), {
    where: Object.fromEntries(tray.map(v => [`n${v}`, maskOf(Q, v)])),
    notes: (sid, to) => {
      const v = num(sid), at = to ?? 0
      const i = Q.rules.findIndex((r, k) => r.has(v) !== !!(at & (1 << k)))
      if (i < 0) return undefined
      const r = Q.rules[i], inSome = at > 0 && r.has(v)
      return r.has(v) ? `$${v}$ ${r.yes}, so it is in $${r.d.id}$${inSome ? " as well" : ""}.` : `$${v}$ ${r.no}, so it is not in $${r.d.id}$.`
    },
    walk: o.walk,
    then: S => {
      if (!off.length) return
      speak(S, "The rest go in the same way.")
      off.forEach((v, i) => later(S, 0.7 + i * 0.45, S2 => {
        const V = S2.sets
        if (V) V.items = [...V.items, { id: `n${v}`, tex: String(v), at: maskOf(Q, v) }]
      }))
    },
    wait: 2000 + off.length * 450 + (off.length ? 900 : 0),
  })
}
/** Tap the numbers of a set: `right` picks them out, `why` says what is wrong with another one. */
const tapNums = (id: string, text: string, Q: Sorted, right: (v: number) => boolean, why: (v: number) => string, o: { layers?: { masks: number[]; col: string }[]; walk?: Walk; done?: string } = {}): Beat =>
  tapSetItems(id, text, on(venn(Q, { layers: o.layers })), {
    right: Q.all.filter(right).map(v => `n${v}`), notes: Object.fromEntries(Q.all.filter(v => !right(v)).map(v => [`n${v}`, why(v)])),
    more: "That's one of them. Are there more?", walk: o.walk, wait: o.done ? 3400 : 2600,
    then: o.done ? S => speak(S, o.done!) : undefined,
  })
const braces = (l: number[]) => `\\{${l.join(", ")}\\}`

// ── exam questions ───────────────────────────────────────────────────────

const X1: Sorted = { all: range(1, 10), rules: [odd("P", BLUE), { d: set("Q", PINK), has: v => [1, 4, 9].includes(v), yes: "is a square number", no: "is not a square number" }] }
const X2: Sorted = { all: range(1, 12), rules: [multiple("P", BLUE, 3), odd("Q", PINK), factor("R", YELLOW, 24)] }
const X3: Sorted = { all: range(1, 12), rules: [listed("X", BLUE, [2, 3, 5, 7, 11]), listed("Y", PINK, range(1, 6))] }
const X4: Sorted = { all: range(10, 20), rules: [odd("A", BLUE), multiple("B", PINK, 5)] }
const X5: Sorted = { all: range(5, 15), rules: [multiple("A", BLUE, 3), factor("B", PINK, 60), prime("C", YELLOW)] }
const X7: Sorted = { all: range(1, 10), rules: [listed("P", BLUE, [1, 2, 3, 4]), listed("Q", PINK, [2, 3, 5, 6, 9]), listed("R", YELLOW, [3, 4, 6, 7, 8, 9])] }
const IN_R = [4, 5, 6, 7]
const members = (tex: string, f: (v: number) => boolean, Q: Sorted) => `$${tex} = ${braces(Q.all.filter(f))}$`
const has = (Q: Sorted, i: number) => (v: number) => Q.rules[i].has(v)
const [x1P, x1Q] = [has(X1, 0), has(X1, 1)], [x2P, x2Q, x2R] = [has(X2, 0), has(X2, 1), has(X2, 2)], [x4A, x4B] = [has(X4, 0), has(X4, 1)], [x5A, x5B] = [has(X5, 0), has(X5, 1)], [x7P, x7Q, x7R] = [has(X7, 0), has(X7, 1), has(X7, 2)]

/** What the card keeps on a small screen: only the part that is asked. */
const parts = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).flatMap(([ids, t]) => ids.split(",").map(id => [id, t])))

const EXAM: Beat[] = [
  // w15_21 Q4(c)
  ...inQuestion("4 (c) $\\mathscr{E} = \\{1, 2, 3, 4, 5, 6, 7, 8, 9, 10\\}$\n$P = \\{x : x$ is an odd number$\\}$\n$Q = \\{x : x$ is a square number$\\}$\n(i) Write the members of $\\mathscr{E}$ in the correct regions on the Venn diagram.\n(ii) State $n(Q')$.\n(iii) A number, $m$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $m$ is a member of $P \\cap Q'$.", [
    qIntro("x1-intro", on(venn(X1, { off: X1.all })), { say: "Here is a question from a past paper. We'll do it together.", after: 9 }),
    sortIn("x1-sort", "Part (i). Drag these numbers to where they belong.", X1, [1, 2, 3, 4, 5], { off: [6, 7, 8, 9, 10], walk: [show("Ask two things about each number. Is it odd? Is it square?"), show("$1$ and $4$ are square numbers. $1$, $3$ and $5$ are odd.")] }),
    ask("x1-n", "Part (ii). $n(Q')$ means how many are *not* in $Q$. What is it?", typing(venn(X1)), {
      answer: 7, form: lineOf("n(Q')"), slips: [{ v: "3", say: "That is how many are in $Q$. The dash means not in $Q$." }, { v: "4", say: "There are more. The other part outside $Q$ counts too." }, { v: "5", say: "There are more. The other part outside $Q$ counts too." }, { v: "10", say: "Leave out the ones inside $Q$." }],
      other: "Count every number outside circle $Q$.", walk: [show("Everything outside circle $Q$ is in $Q'$.", venn(X1, { shade: [1, 0] })), show("Count the numbers in the shaded parts.")],
      then: venn(X1, { shade: [1, 0] }),
    }),
    tapNums("x1-tap", "Part (iii). First, tap the numbers in $P \\cap Q'$. They are in $P$ but not in $Q$.", X1, v => x1P(v) && !x1Q(v), v => (x1Q(v) ? `$${v}$ is in $Q$. $Q'$ means not in $Q$.` : `$${v}$ is not in $P$.`), {
      walk: [show("Look inside circle $P$, but outside circle $Q$.")], done: "$P \\cap Q' = \\{3, 5, 7\\}$",
    }),
    askP("x1-p", "So what is the probability that $m$ is in $P \\cap Q'$?", typing(venn(X1, { ring: [3, 5, 7] })), {
      answer: [3, 10], lead: PR("P \\cap Q'"), slips: [{ v: "3÷5", say: "$m$ is chosen from all of $\\mathscr{E}$, not only from $P$." }, { v: "5÷10", say: "$1$ and $9$ are in $Q$, so they don't count." }, { v: "3÷7", say: "$m$ is chosen from all of $\\mathscr{E}$. How many numbers is that?" }],
      other: "$3$ numbers, out of how many in $\\mathscr{E}$?", walk: [show("There are $3$ numbers in $P \\cap Q'$."), show("$m$ can be any of the $10$ numbers.")],
    }),
  ], { short: "(c) $P$ is the odd numbers and $Q$ is the square numbers.\n(ii) State $n(Q')$.\n(iii) A number, $m$, is chosen at random from $\\mathscr{E}$. Find the probability that $m$ is a member of $P \\cap Q'$.", shorts: { "x1-sort": "(c) $P = \\{x : x$ is an odd number$\\}$\n$Q = \\{x : x$ is a square number$\\}$\n(i) Write the members of $\\mathscr{E}$ in the correct regions on the Venn diagram.", ...parts({ "x1-n": "(ii) State $n(Q')$.", "x1-tap,x1-p": "(iii) A number, $m$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $m$ is a member of $P \\cap Q'$." }) } }),
  // s23_21 Q5(a)
  ...inQuestion("5 (a) $\\mathscr{E} = \\{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12\\}$\n$P = \\{x : x$ is a multiple of $3\\}$\n$Q = \\{x : x$ is an odd number$\\}$\n$R = \\{x : x$ is a factor of $24\\}$\n(i) Complete the Venn diagram.\n(ii) Find $n(R')$.\n(iii) List the elements of $(P \\cup R) \\cap Q$.\n(iv) Describe, in words, the type of number represented by $P \\cap R \\cap Q'$.\n(v) A number, $m$, is chosen at random from the elements of $R$.\nFind the probability that $m$ is a multiple of $3$.", [
    qIntro("x2-intro", on(venn(X2, { off: range(3, 12) })), { say: "This one has three circles. We'll do it together too.", after: 11 }),
    sortIn("x2-sort", "Part (i). Drag these numbers to where they belong.", X2, [3, 4, 5, 6, 9, 10], { off: [7, 8, 11, 12], walk: [show("Take one number and check it against $P$, then $Q$, then $R$."), show("The factors of $24$ are $1$, $2$, $3$, $4$, $6$, $8$, $12$ and $24$.")] }),
    ask("x2-n", "Part (ii). How many numbers are *not* in $R$?", typing(venn(X2)), {
      answer: 5, form: lineOf("n(R')"), slips: [{ v: "7", say: "That is how many are in $R$. The dash means not in $R$." }, { v: "4", say: "$10$ is outside all three circles, so it is not in $R$ either." }, { v: "1", say: "$10$ is not the only one. Some numbers in $P$ and $Q$ are outside $R$ too." }],
      other: "Count every number outside circle $R$.", walk: [show("Everything outside circle $R$ is in $R'$.", venn(X2, { shade: [0, 1, 2, 3] })), show("Count the numbers in the shaded parts.")],
      then: venn(X2, { shade: [0, 1, 2, 3] }),
    }),
    watch("x2-pr", "Part (iii). First find $P \\cup R$. It is everything in $P$ or in $R$.", on(venn(X2, { layers: [{ masks: [1, 3, 4, 5, 6, 7], col: BLUE }] })), 5.4),
    tapNums("x2-tap", "Now tap the numbers in there that are in $Q$ as well.", X2, v => (x2P(v) || x2R(v)) && x2Q(v), v => (!x2Q(v) ? `$${v}$ is not in $Q$.` : `$${v}$ is in $Q$, but it is not in $P$ or in $R$.`), {
      layers: [{ masks: [1, 3, 4, 5, 6, 7], col: BLUE }], walk: [show("Look inside circle $Q$, but only at the blue part.")], done: members("(P \\cup R) \\cap Q", v => (x2P(v) || x2R(v)) && x2Q(v), X2),
    }),
    tapNums("x2-six", "Part (iv). Tap the numbers that are in $P$ and in $R$, but not in $Q$.", X2, v => x2P(v) && x2R(v) && !x2Q(v), v => (x2Q(v) ? `$${v}$ is in $Q$. The dash means not in $Q$.` : !x2P(v) ? `$${v}$ is not in $P$.` : `$${v}$ is not in $R$.`), {
      walk: [show("Find where $P$ and $R$ overlap, and stay outside $Q$.")],
    }),
    pickBeat("x2-type", "They are $6$ and $12$. What type of number is that?", on(venn(X2, { ring: [6, 12] })), {
      options: ["Even numbers", "Multiples of $6$", "Multiples of $12$"], answer: 1, notes: { 0: "$2$, $4$, $8$ and $10$ are even too, and they are not there.", 2: "$6$ is not a multiple of $12$." },
      rightNote: "They are the multiples of $6$.",
    }),
    watch("x2-from", "Part (v). This time $m$ is chosen from $R$, so nothing outside $R$ can come up.", on(venn(X2, { only: IN_R })), 5.6),
    askP("x2-p", "What is the probability that $m$ is a multiple of $3$?", typing(venn(X2, { only: IN_R })), {
      answer: [3, 7], lead: P("multiple of 3"), slips: [{ v: "4÷12", say: "$m$ is chosen from $R$ only. How many numbers are in $R$?" }, { v: "3÷12", say: "$m$ is chosen from $R$ only. How many numbers are in $R$?" }, { v: "2÷7", say: "$3$ is a multiple of $3$ too." }, { v: "4÷7", say: "$9$ is not in $R$, so it can't be chosen." }],
      other: "Which numbers in $R$ are in the $3$ times table?", walk: [show("There are $7$ numbers in $R$."), show("$3$, $6$ and $12$ are multiples of $3$.", venn(X2, { only: IN_R, ring: [3, 6, 12] }))],
      then: venn(X2, { only: IN_R, ring: [3, 6, 12] }),
    }),
  ], { short: "(a) $P$ is the multiples of $3$, $Q$ is the odd numbers, and $R$ is the factors of $24$.\n(ii) Find $n(R')$.\n(iii) List the elements of $(P \\cup R) \\cap Q$.", shorts: {
    "x2-sort": "(a) $P = \\{x : x$ is a multiple of $3\\}$\n$Q = \\{x : x$ is an odd number$\\}$\n$R = \\{x : x$ is a factor of $24\\}$\n(i) Complete the Venn diagram.",
    ...parts({ "x2-n": "(ii) Find $n(R')$.", "x2-pr,x2-tap": "(iii) List the elements of $(P \\cup R) \\cap Q$.", "x2-six,x2-type": "(iv) Describe, in words, the type of number represented by $P \\cap R \\cap Q'$.", "x2-from,x2-p": "(v) A number, $m$, is chosen at random from the elements of $R$.\nFind the probability that $m$ is a multiple of $3$." }),
  } }),
  // w21_11 Q19(a)(ii)
  ...inQuestion("19 (a) $\\mathscr{E} = \\{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12\\}$\n$X = \\{2, 3, 5, 7, 11\\}$\n$Y = \\{1, 2, 3, 4, 5, 6\\}$\n(ii) A number, $k$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $k \\notin (X \\cup Y)$.", [
    qIntro("x3-intro", on(venn(X3, { off: X3.all })), { say: "Try this one on your own. A Venn diagram will help.", after: 8 }),
    ...tracked("putting numbers in the circles", [sortIn("x3-sort", "Drag these numbers to where they belong.", X3, [1, 2, 7, 8], { off: [3, 4, 5, 6, 9, 10, 11, 12], walk: [show("Look for the number in both lists. Is it in $X$? Is it in $Y$?")] })]),
    ...tracked("“not in”", [askP("x3-p", "Now find the probability.", typing(venn(X3)), {
      answer: [4, 12], lead: PR("k \\notin (X \\cup Y)"), slips: [{ v: "8÷12", say: "Those are the ones that *are* in $X \\cup Y$. $\\notin$ means not in it." }, { v: "4÷8", say: "$k$ can be any number in $\\mathscr{E}$, so all $12$ go on the bottom." }, { v: "9÷12", say: "$\\notin$ means not in. Which numbers are outside both circles?" }],
      other: "Which numbers are outside both circles?", walk: [show("$X \\cup Y$ is everything inside the circles."), show("$\\notin$ means not in, so count the ones outside.", venn(X3, { shade: [0] }))],
      then: venn(X3, { shade: [0] }),
    })]),
  ]),
  // w17_22 Q6(a)
  ...inQuestion("6 (a) $\\mathscr{E} = \\{x : x$ is an integer and $10 \\leqslant x \\leqslant 20\\}$\n$A = \\{x : x$ is an odd number$\\}$\n$B = \\{x : x$ is a multiple of $5\\}$\n(i) Find $n(A \\cap B)$.\n(ii) Find $A' \\cup B$.\n(iii) A number, $r$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $r \\in A \\cup B$.", [
    qIntro("x4-intro", on(venn(X4, { off: X4.all })), { say: "Try this one on your own too.", after: 9 }),
    ...tracked("putting numbers in the circles", [sortIn("x4-sort", "Drag these numbers to where they belong.", X4, [10, 11, 12, 15], { off: [13, 14, 16, 17, 18, 19, 20], walk: [show("Is it odd? Is it a multiple of $5$?")] })]),
    ...tracked("$n$ of a set", [ask("x4-n", "Part (i). Find $n(A \\cap B)$.", typing(venn(X4)), {
      answer: 1, form: lineOf("n(A \\cap B)"), slips: [{ v: "15", say: "$15$ is the number that is in both. $n$ asks how many there are." }, { v: "7", say: "That is $A \\cup B$. $\\cap$ means in both." }, { v: "3", say: "That is all of $B$. How many of them are in $A$ too?" }],
      other: "How many numbers are in both circles?", walk: [show("$A \\cap B$ is the middle part.", venn(X4, { shade: [3] })), show("$n$ asks how many numbers are there.")], then: venn(X4, { shade: [3] }),
    })]),
    ...tracked("“or” with a dash", [tapNums("x4-tap", "Part (ii). Tap every number in $A' \\cup B$.", X4, v => !x4A(v) || x4B(v), v => `$${v}$ is in $A$, and it is not in $B$.`, {
      walk: [show("$A'$ is every number outside circle $A$."), show("$\\cup$ means or, so take every number in $B$ as well.")],
    })]),
    ...tracked("counting “or”", [askP("x4-p", "Part (iii). Find the probability that $r \\in A \\cup B$.", typing(venn(X4)), {
      answer: [7, 11], lead: PR("r \\in A \\cup B"), slips: [{ v: "7÷10", say: "Count from $10$ to $20$. Both ends are in $\\mathscr{E}$, so there are $11$ numbers." }, { v: "8÷11", say: "$15$ is in both circles, but it is only one number." }, { v: "8÷10", say: "$15$ is only one number. And there are $11$ numbers from $10$ to $20$." }, { v: "1÷11", say: "That is $A \\cap B$. $\\cup$ means in $A$ or in $B$, or in both." }, { v: "6÷11", say: "$15$ is in $A \\cup B$ as well." }],
      other: "Count every number inside the circles, out of all of them.", walk: [show("Count every number inside the circles.", venn(X4, { shade: [1, 3, 2] })), show("There are $11$ numbers from $10$ to $20$.")], then: venn(X4, { shade: [1, 3, 2] }),
    })]),
  ], { shorts: { "x4-sort": "(a) $\\mathscr{E} = \\{x : x$ is an integer and $10 \\leqslant x \\leqslant 20\\}$\n$A = \\{x : x$ is an odd number$\\}$\n$B = \\{x : x$ is a multiple of $5\\}$", ...parts({ "x4-n": "(i) Find $n(A \\cap B)$.", "x4-tap": "(ii) Find $A' \\cup B$.", "x4-p": "(iii) A number, $r$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $r \\in A \\cup B$." }) }, short: "(a) $A$ is the odd numbers and $B$ is the multiples of $5$.\n(i) Find $n(A \\cap B)$.\n(ii) Find $A' \\cup B$.\n(iii) A number, $r$, is chosen at random from $\\mathscr{E}$. Find the probability that $r \\in A \\cup B$." }),
  // s14_21 Q2(a)
  ...inQuestion("2 (a) $\\mathscr{E} = \\{x : x$ is an integer and $5 \\leqslant x \\leqslant 15\\}$\n$A = \\{x : x$ is a multiple of $3\\}$\n$B = \\{x : x$ is a factor of $60\\}$\n$C = \\{x : x$ is a prime number$\\}$\n(i) Find $n(A \\cap B \\cap C)$.\n(ii) Find $(A \\cup B)'$.\n(iii) A number, $r$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $r \\in A \\cap B$.", [
    qIntro("x5-intro", on(venn(X5, { off: X5.all })), { say: "Now three circles, on your own.", after: 9 }),
    ...tracked("putting numbers in the circles", [sortIn("x5-sort", "Drag these numbers to where they belong.", X5, [5, 6, 7, 8, 9, 10], { off: range(11, 15), walk: [show("Check each number against $A$, then $B$, then $C$."), show("From $5$ to $15$, the factors of $60$ are $5$, $6$, $10$, $12$ and $15$.")] })]),
    ...tracked("three sets at once", [ask("x5-n", "Part (i). Find $n(A \\cap B \\cap C)$.", typing(venn(X5)), {
      answer: 0, form: lineOf("n(A \\cap B \\cap C)"), slips: [{ v: "3", say: "$6$, $12$ and $15$ are in $A$ and $B$, but they are not prime." }, { v: "1", say: "Look at the part in the very middle. Is there a number in it?" }, { v: "9", say: "That counts everything in the circles. $\\cap$ means in all three." }],
      other: "Look at the part that is inside all three circles.", walk: [show("It is the part in the very middle.", venn(X5, { shade: [7] })), show("Is there any number in it?")], then: venn(X5, { shade: [7] }),
    })]),
    ...tracked("the dash", [tapNums("x5-tap", "Part (ii). Tap every number in $(A \\cup B)'$.", X5, v => !x5A(v) && !x5B(v), v => (x5A(v) ? `$${v}$ is in $A$.` : `$${v}$ is in $B$.`) + " The dash means outside $A$ and $B$.", {
      walk: [show("$A \\cup B$ is everything inside $A$ or $B$."), show("The dash means everything outside those two circles.")],
    })]),
    ...tracked("counting “both”", [askP("x5-p", "Part (iii). Find the probability that $r \\in A \\cap B$.", typing(venn(X5)), {
      answer: [3, 11], lead: PR("r \\in A \\cap B"), slips: [{ v: "3÷10", say: "Count from $5$ to $15$. Both ends are in $\\mathscr{E}$, so there are $11$ numbers." }, { v: "0", say: "That was all three circles. This is only $A$ and $B$." }, { v: "6÷11", say: "That is $A \\cup B$. $\\cap$ means in both." }],
      other: "How many numbers are in $A$ and in $B$, out of all of them?", walk: [show("Find where $A$ and $B$ overlap.", venn(X5, { shade: [3, 7] })), show("There are $11$ numbers from $5$ to $15$.")], then: venn(X5, { shade: [3, 7] }),
    })]),
  ], { shorts: { "x5-sort": "(a) $\\mathscr{E} = \\{x : x$ is an integer and $5 \\leqslant x \\leqslant 15\\}$\n$A = \\{x : x$ is a multiple of $3\\}$\n$B = \\{x : x$ is a factor of $60\\}$\n$C = \\{x : x$ is a prime number$\\}$", ...parts({ "x5-n": "(i) Find $n(A \\cap B \\cap C)$.", "x5-tap": "(ii) Find $(A \\cup B)'$.", "x5-p": "(iii) A number, $r$, is chosen at random from $\\mathscr{E}$.\nFind the probability that $r \\in A \\cap B$." }) }, short: "(a) $A$ is the multiples of $3$, $B$ is the factors of $60$, and $C$ is the prime numbers.\n(i) Find $n(A \\cap B \\cap C)$.\n(ii) Find $(A \\cup B)'$.\n(iii) A number, $r$, is chosen at random from $\\mathscr{E}$. Find the probability that $r \\in A \\cap B$." }),
  // w10_12 Q11
  ...inQuestion("11 The Venn diagram shows the sets $\\mathscr{E}$, $P$, $Q$ and $R$.\n$\\mathscr{E} = \\{1, 2, 3, 4, 5, 6, 7, 8, 9, 10\\}$\n(a) Find the value of $n(Q \\cup R)$.\n(b) List the elements of the set $P' \\cap (Q \\cup R)$.\n(c) One element is chosen at random from $\\mathscr{E}$.\nWrite down the probability that this element belongs to $(P \\cap Q) \\cup (P \\cap R)$.", [
    qIntro("x7-intro", on(venn(X7)), { say: "Here is the last one. Try it on your own.", after: 9 }),
    ...tracked("counting “or”", [ask("x7-n", "Part (a). Find the value of $n(Q \\cup R)$.", typing(venn(X7)), {
      answer: 8, form: lineOf("n(Q \\cup R)"), slips: [{ v: "3", say: "That is $Q \\cap R$. $\\cup$ means in $Q$ or in $R$, or in both." }, { v: "11", say: "$3$, $6$ and $9$ are in both circles. Count each of them once." }, { v: "9", say: "$1$ is only in $P$, so leave it out." }, { v: "10", say: "$1$ and $10$ are not in $Q$ or in $R$." }],
      other: "Count every number inside $Q$ or $R$.", walk: [show("Shade everything inside $Q$ and everything inside $R$.", venn(X7, { shade: [2, 3, 4, 5, 6, 7] })), show("Count each number once.")], then: venn(X7, { shade: [2, 3, 4, 5, 6, 7] }),
    })]),
    ...tracked("the dash", [tapNums("x7-tap", "Part (b). Tap every number in $P' \\cap (Q \\cup R)$.", X7, v => !x7P(v) && (x7Q(v) || x7R(v)), v => (x7P(v) ? `$${v}$ is in $P$. The dash means not in $P$.` : `$${v}$ is not in $Q$ or in $R$.`), {
      walk: [show("Start with everything inside $Q$ or $R$."), show("Then leave out the numbers inside $P$.")],
    })]),
    ...tracked("two parts joined by “or”", [askP("x7-p", "Part (c). Find the probability of $(P \\cap Q) \\cup (P \\cap R)$.", typing(venn(X7)), {
      answer: [3, 10], lead: P("it belongs"), slips: [{ v: "4÷10", say: "$3$ is in both of those parts, but it is only one number. Or did you count $1$?" }, { v: "1÷10", say: "That is only where all three overlap. $\\cup$ means one or the other, or both." }, { v: "2÷10", say: "$3$ is in there as well." }, { v: "3÷4", say: "The element is chosen from all of $\\mathscr{E}$, not only from $P$." }],
      other: "Which numbers in $P$ are in $Q$ or in $R$ as well?", walk: [show("First find where $P$ and $Q$ overlap.", venn(X7, { shade: [3, 7] })), show("Then add where $P$ and $R$ overlap.", venn(X7, { shade: [3, 7, 5] })), show("Count the numbers there, out of $10$.")], then: venn(X7, { shade: [3, 7, 5] }),
    })]),
  ], { shorts: parts({ "x7-n": "(a) Find the value of $n(Q \\cup R)$.", "x7-tap": "(b) List the elements of the set $P' \\cap (Q \\cup R)$.", "x7-p": "(c) One element is chosen at random from $\\mathscr{E}$.\nWrite down the probability that this element belongs to $(P \\cap Q) \\cup (P \\cap R)$." }) }),
]

// ── the check ────────────────────────────────────────────────────────────

const two = (a: string, b: string, n: [string, string, string, string], o: Look = {}): Draw => S => { vset(S, [set(a, BLUE), set(b, PINK)], { steady: true, counts: { 1: n[0], 3: n[1], 2: n[2], 0: n[3] }, shade: o.shade, only: o.only }) }
type Four = [string, string, string, string]
const N1: Four = ["7", "4", "5", "9"], N1B: Four = ["6", "8", "3", "3"], N3: Four = ["9", "6", "4", "11"], N3B: Four = ["5", "7", "8", "10"]
const K4: Sorted = { all: range(1, 9), rules: [odd("A", BLUE), multiple("B", PINK, 3)] }, K4B: Sorted = { all: range(1, 10), rules: [prime("A", BLUE), factor("B", PINK, 10)] }

const CHECK = checkUp("c", [
  pictured("counting “or”", ["$T$ is the people who like tea, and $C$ is the people who like coffee. One person is picked at random.", askP("c1", "What is $P(T \\cup C)$?", typing(two("T", "C", N1)), {
    answer: [16, 25], lead: PR("T \\cup C"), slips: [{ v: "12÷25", say: "The $4$ in the middle count too." }, { v: "20÷25", say: "That counts the $4$ in the middle twice." }, { v: "4÷25", say: "That is $T \\cap C$. $\\cup$ means in one or the other, or in both." }, { v: "16÷16", say: "The $9$ outside can be picked too." }],
    other: "Add every part inside the circles, and put that over everyone.", walk: [show("Shade everything inside the circles.", two("T", "C", N1, { shade: [1, 3, 2] })), show("Put that over everyone in the rectangle.")], then: two("T", "C", N1, { shade: [1, 3, 2] }),
  })], ["$D$ is the people who have a dog, and $C$ is the people who have a cat. One person is picked at random.", askP("c1-like", "One more. What is $P(D \\cup C)$?", typing(two("D", "C", N1B)), {
    answer: [17, 20], lead: PR("D \\cup C"), slips: [{ v: "9÷20", say: "The $8$ in the middle count too." }, { v: "8÷20", say: "That is $D \\cap C$. $\\cup$ means in one or the other, or in both." }],
    other: "Add every part inside the circles, and put that over everyone.", walk: [show("Shade everything inside the circles.", two("D", "C", N1B, { shade: [1, 3, 2] })), show("Put that over everyone in the rectangle.")], then: two("D", "C", N1B, { shade: [1, 3, 2] }),
  })]),
  pictured("the dash", ["$D$ is the people who have a dog, and $C$ is the people who have a cat. One person is picked at random.", askP("c2", "What is $P(D')$?", typing(two("D", "C", N1B)), {
    answer: [6, 20], lead: PR("D'"), slips: [{ v: "14÷20", say: "That is $P(D)$. The dash means not in $D$." }, { v: "3÷20", say: "There are two parts outside $D$. Add them both." }],
    other: "Find every part outside circle $D$.", walk: [show("Two parts are outside circle $D$.", two("D", "C", N1B, { shade: [2, 0] })), show("Add them, and put that over everyone.")], then: two("D", "C", N1B, { shade: [2, 0] }),
  })], ["$T$ is the people who like tea, and $C$ is the people who like coffee. One person is picked at random.", askP("c2-like", "One more. What is $P(C')$?", typing(two("T", "C", N1)), {
    answer: [16, 25], lead: PR("C'"), slips: [{ v: "9÷25", say: "There are two parts outside $C$. Add them both." }, { v: "7÷25", say: "There are two parts outside $C$. Add them both." }],
    other: "Find every part outside circle $C$.", walk: [show("Two parts are outside circle $C$.", two("T", "C", N1, { shade: [1, 0] })), show("Add them, and put that over everyone.")], then: two("T", "C", N1, { shade: [1, 0] }),
  })]),
  pictured("picking from one circle", ["$B$ is the people who came by bus, and $L$ is the people who were late.\nOne of the people who were *late* is picked at random.", askP("c3", "What is the probability that this person came by bus?", typing(two("B", "L", N3)), {
    answer: [6, 10], lead: P("bus"), slips: [{ v: "6÷30", say: "Only someone who was late can be picked. How many people were late?" }, { v: "6÷15", say: "That is out of everyone who came by bus. The pick is from the late ones." }, { v: "6÷4", say: "The $6$ in the middle were late too, so they go on the bottom as well." }, { v: "15÷30", say: "Only someone who was late can be picked. Look inside circle $L$." }],
    other: "Look only inside circle $L$.", walk: [show("Only the people inside circle $L$ can be picked.", two("B", "L", N3, { only: [2, 3] })), show("Which of them are inside $B$ too?")], then: two("B", "L", N3, { only: [2, 3], shade: [3] }),
  })], ["$G$ is the people who wear glasses, and $H$ is the people who wear a hat.\nOne of the people who wear *glasses* is picked at random.", askP("c3-like", "One more. What is the probability that this person wears a hat?", typing(two("G", "H", N3B)), {
    answer: [7, 12], lead: P("hat"), slips: [{ v: "7÷30", say: "Only someone with glasses can be picked. How many people is that?" }, { v: "7÷15", say: "That is out of everyone with a hat. The pick is from the ones with glasses." }, { v: "7÷5", say: "The $7$ in the middle wear glasses too, so they go on the bottom as well." }],
    other: "Look only inside circle $G$.", walk: [show("Only the people inside circle $G$ can be picked.", two("G", "H", N3B, { only: [1, 3] })), show("Which of them are inside $H$ too?")], then: two("G", "H", N3B, { only: [1, 3], shade: [3] }),
  })]),
  pictured("“in one but not the other”", ["$\\mathscr{E}$ is the numbers from $1$ to $9$. $A$ is the odd numbers, and $B$ is the multiples of $3$. A number is chosen at random from $\\mathscr{E}$.", askP("c4", "What is $P(A \\cap B')$?", typing(venn(K4)), {
    answer: [3, 9], lead: PR("A \\cap B'"), slips: [{ v: "5÷9", say: "$3$ and $9$ are in $B$, so leave them out." }, { v: "2÷9", say: "That is $A \\cap B$. The dash means not in $B$." }, { v: "3÷5", say: "The number is chosen from all of $\\mathscr{E}$, not only from $A$." }],
    other: "Which numbers are in $A$ but not in $B$?", walk: [show("Look inside $A$, but outside $B$.", venn(K4, { shade: [1] })), show("Put how many are there over all $9$ numbers.")], then: venn(K4, { shade: [1] }),
  })], ["$\\mathscr{E}$ is the numbers from $1$ to $10$. $A$ is the prime numbers, and $B$ is the factors of $10$. A number is chosen at random from $\\mathscr{E}$.", askP("c4-like", "One more. What is $P(A' \\cap B)$?", typing(venn(K4B)), {
    answer: [2, 10], lead: PR("A' \\cap B"), slips: [{ v: "4÷10", say: "$2$ and $5$ are in $A$, so leave them out." }, { v: "2÷4", say: "The number is chosen from all of $\\mathscr{E}$, not only from $B$." }],
    other: "Which numbers are in $B$ but not in $A$?", walk: [show("Look inside $B$, but outside $A$.", venn(K4B, { shade: [2] })), show("Put how many are there over all $10$ numbers.")], then: venn(K4B, { shade: [2] }),
  })]),
  pictured("probabilities in the circles", ["$P(A) = 0.6$, $P(B) = 0.5$ and $P(A \\cap B) = 0.3$.", askP("c5", "What is $P(A \\cup B)$?", typing(two("A", "B", ["?", "0.3", "?", "?"])), {
    answer: [0.8, 1], dec: true, lead: PR("A \\cup B"), slips: [{ v: "1.1", say: "$0.6 + 0.5$ counts the middle twice." }, { v: "0.2", say: "That is what is outside the circles." }, { v: "0.5", say: "That leaves out the middle." }],
    other: "First find what goes in each part of the circles.", walk: [show("The rest of $A$ is $0.6 - 0.3$.", two("A", "B", ["0.3", "0.3", "?", "?"])), show("The rest of $B$ is $0.5 - 0.3$.", two("A", "B", ["0.3", "0.3", "0.2", "?"])), show("Add the three parts inside the circles.")], then: two("A", "B", ["0.3", "0.3", "0.2", "0.2"], { shade: [1, 3, 2] }),
  })], ["$P(A) = 0.7$, $P(B) = 0.4$ and $P(A \\cap B) = 0.2$.", askP("c5-like", "One more. What is $P(A \\cup B)$?", typing(two("A", "B", ["?", "0.2", "?", "?"])), {
    answer: [0.9, 1], dec: true, lead: PR("A \\cup B"), slips: [{ v: "1.1", say: "$0.7 + 0.4$ counts the middle twice." }, { v: "0.1", say: "That is what is outside the circles." }, { v: "0.7", say: "That is $A$ on its own. Add the rest of $B$ too." }],
    other: "First find what goes in each part of the circles.", walk: [show("The rest of $A$ is $0.7 - 0.2$.", two("A", "B", ["0.5", "0.2", "?", "?"])), show("The rest of $B$ is $0.4 - 0.2$.", two("A", "B", ["0.5", "0.2", "0.2", "?"])), show("Add the three parts inside the circles.")], then: two("A", "B", ["0.5", "0.2", "0.2", "0.1"], { shade: [1, 3, 2] }),
  })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, find the parts you want, and put them over everyone who can be picked.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "$A \\cap B$ is in both circles. $A \\cup B$ is in one or the other, or in both.",
          "$A'$ is everything that is not in $A$.",
          "The ones outside the circles can be picked too, so count them on the bottom.",
          "If the pick is from one circle, only that circle goes on the bottom.",
          "If the parts have probabilities in them, they all add up to $1$.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PEOPLE, ...ONE, ...NUMBERS, ...EXAM, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["v-intro", "Picking a student"],
  ["o-intro", "Picking from one circle"],
  ["n-num", "Numbers in the circles"],
  ["p-intro", "Probabilities in the circles"],
  ["x1-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
