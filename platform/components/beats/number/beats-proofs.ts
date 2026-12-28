/**
 * Proofs with vectors (7.4, the last lesson of Unit 7).
 *
 * One idea carries all of it: when one vector is a number times another, they
 * are parallel. The student pulls an arrow longer and shorter and past its
 * beginning, and sees that both of its numbers are always multiplied by the
 * same number. Then they slide a parallel arrow until it begins where another
 * one ends, and the two make one straight line. Then a surprise. They pull the
 * corners of any four-sided shape about, and its midpoints always make a
 * parallelogram, and a real exam question shows them why.
 *
 * Exam questions (read from the printed papers, answers from the mark
 * schemes): s24_11 Q24 → a + b, −2a − 2b + 2d, a + b; s23_11 Q27 → 2a + 3c,
 * 3c − a, 2c − ⅔a, AT = ⅔AM; s19_22 Q10(b) → b − ⅓a, ⅙a + ½b, AR = 3/2 PB;
 * w24_12 Q26 → 2b − a, 8b − 3a, ⅓; s19_21 Q9(a) → 3/2 p + 3q, 5/2 p,
 * trapezium, 8 : 5; w23_12 Q24 → 2b − a, 3/2 a + 5b, ⅗a + 2b.
 *
 * Colours: a is blue, b is pink and d is orange. The arrow in the hand is
 * yellow, and what is being compared is chalk.
 */

import { applyParts } from "../chapter"
import { type ENode, atom, op, row } from "../equation"
import type { Vec } from "../geometry"
import { type Scene, BLUE, CHALK, ORANGE, PINK, YELLOW, choose, resetBeat, say } from "./scene"
import { type Beat, ask, askBoxes, askFrac, dragPt, inQuestion, look, multiBox, pickBeat, qIntro, room, watch, withSay } from "./kit"
import { checkUp, lookBack, pictured, tracked } from "./open-kit"
import { dot, grab } from "./coord-kit"
import { type Board, type MovesSpec, also, beside, drop, field, fits, hand, landed, later, on, playWith, putAway, speak, typing } from "./moves-kit"
import { type ArrowSpec, bold, ends, settle, withEq } from "./vec-kit"
import { type Fig, type Known, type Lin, askLin, chart, colsOf, go, linNode, linTex } from "./route-kit"

const A = bold("a"), B = bold("b"), C = bold("c"), D = bold("d"), P = bold("p"), Q = bold("q"), V = (s: string) => ends(s)
const GREY = "#888780", O: Vec = [0, 0]
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]], between = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const AB = colsOf("ab")
/** Light the roads of a way, one after another (Show me how). */
const light = (F: Fig, way: string) => (S: Scene) => { drop(S, "lt*"); also(S, { arrows: [...way].slice(1).map((b, i) => ({ id: `lt${i}`, a: F.at[way[i]], b: F.at[b], col: YELLOW, w: 3.4, lit: true, at: i * 0.9, dur: 0.8 })) }) }
const drawn = (F: Fig, name: string, o: Partial<ArrowSpec> = {}) => (S: Scene) => { drop(S, "lt*"); if (S.moves?.road) putAway(S, "road"); also(S, { arrows: [go(F, name[0], name[1], { dur: 1.3, ...o })] }) }
/** Two vectors of a diagram laid over it, to look at and compare. */
const both = (F: Fig, one: string, two: string): ArrowSpec[] => [go(F, one[0], one[1], { id: "cmp1", col: YELLOW, dur: 1.2, at: 0.3 }), go(F, two[0], two[1], { id: "cmp2", col: CHALK, dur: 1.2, at: 1.2 })]
/** "AT = □ AM" with a fraction to type. */
const times = (id: string, text: string, board: Board, o: { l: string; r: string; top: number; bot: number; slips?: { v: string; say: string }[]; walk: Parameters<typeof askFrac>[3]["walk"]; then?: (S: Scene) => void; wait?: number }): Beat => ({
  ...askFrac(id, text, board, { top: o.top, bot: o.bot, lowest: true, form: (_S, boxes) => row([atom("tl", o.l), op("te", "="), boxes, ...(o.r ? [atom("tr", o.r, { glue: true })] : [])]), slips: o.slips, walk: o.walk, then: o.then }),
  advanceAfter: o.wait ?? 5600,
})

// ── 1. parallel ──────────────────────────────────────────────────────────

/** A net of equal steps: a goes across, b goes up. */
const LA: Vec = [1.5, -0.25], LB: Vec = [0.7, 1.5]
const at = (i: number, j: number): Vec => [i * LA[0] + j * LB[0], i * LA[1] + j * LB[1]]
const net = (i0: number, i1: number, j0: number, j1: number): ArrowSpec[] => [
  ...Array.from({ length: i1 - i0 + 1 }, (_, k): ArrowSpec => ({ id: `nb${k}`, a: at(i0 + k, j0), b: at(i0 + k, j1), plain: true, col: PINK, w: 1.6, op: 0.24, at: 0, dur: 0.01 })),
  ...Array.from({ length: j1 - j0 + 1 }, (_, k): ArrowSpec => ({ id: `na${k}`, a: at(i0, j0 + k), b: at(i1, j0 + k), plain: true, col: BLUE, w: 1.6, op: 0.3, at: 0, dur: 0.01 })),
]
const Op = dot("O", 0, 0, { tex: "O", side: "w", at: -9 })
const N1 = (m: MovesSpec = {}): Board => field(-1, 12, -2.6, 5.2)({ ...m, arrows: [...net(0, 6, 0, 3), ...(m.arrows ?? [])] }, { bare: "figure", pts: [Op] })
const N2 = (m: MovesSpec = {}): Board => field(-9, 9, -5, 5)({ ...m, arrows: [...net(-4, 4, -2, 2), ...(m.arrows ?? [])] }, { bare: "figure", pts: [dot("O", 0, 0, { tex: "O", side: "n", at: -9 })] })
const V1: Lin = { a: 2, b: 1 }, T1 = linTex(V1)
/** The way along the net: so many a, and then so many b. */
const steps = (i: number, j: number, k = "st", t = 0.3): ArrowSpec[] => [
  { id: `${k}a`, a: O, b: at(i, 0), tex: linTex({ a: i }), col: BLUE, side: -1, w: 3, at: t, dur: 1.2 },
  { id: `${k}b`, a: at(i, 0), b: at(i, j), tex: linTex({ b: j }), col: PINK, side: -1, w: 3, at: t + 1.2, dur: 1 },
]
const many = (n: number) => (n === 1 ? "" : n === -1 ? "-" : Number.isInteger(n) ? String(n) : `${n < 0 ? "-" : ""}\\tfrac{${Math.abs(n) * 2}}{2}`)
const PAR: Beat[] = [
  hand("p-twice", `This arrow is $${T1}$. Pull its tip until it is twice as long.`, withEq(beside(N1({ arrows: steps(2, 1), tool: { k: "grow", arrow: true, pts: [O, at(2, 1)], c: O, lo: 1, hi: 3, snap: 1, want: 2, at: 2.4 } })), () => row([linNode("e1", V1, AB)])), {
    check: S => { const n = S.moves?.tool?.n ?? 1; return n === 1 ? null : n === 2 ? true : "That is $3$ times as long. Bring it back a little." },
    then: S => {
      drop(S, "st*")
      fits(S, [O, at(4, 2)])
      also(S, { arrows: steps(4, 2, "s2", 0.4) })
      S.eqFn = () => row([atom("two", "2", { col: YELLOW }), atom("tb", `(${T1})`, { glue: true }), op("te", "="), linNode("e2", { a: 4, b: 2 }, AB)])
      later(S, 2.4, S2 => speak(S2, `Now it is $4${A}+2${B}$. Both of the numbers have doubled.`))
    },
    wait: 7400, walk: [{ say: "Take hold of the tip and pull it along the same way it is going." }],
  }),
  playWith("p-play", "Pull it as far as it goes. Then pull it back past $O$, to the other side.", withEq(beside(N2({ tool: { k: "grow", arrow: true, pts: [O, at(2, 1)], c: O, lo: -2, hi: 2, snap: 0.5, at: 0.4 } })), S => {
    const T = S.moves?.tool
    if (T) S.vals.pn = Math.round(T.n * 2) / 2
    const n = S.vals.pn ?? 1
    if (n === 1) return row([linNode("pl", V1, AB)])
    return row([atom("pk", `${many(n)}(${T1})`, { col: YELLOW }), op("pe", "="), n ? linNode("pl", { a: 2 * n, b: n }, AB) : atom("p0", "0")])
  }), {
    times: 3, wants: [2, -1, -2, 1.5], says: "Both numbers are always multiplied by the same number. All of these arrows are *parallel*.",
  }),
  {
    id: "p-which", say: `Which of these is parallel to $${T1}$?`,
    enter: S => {
      const to: Vec[] = [at(4, 1), at(6, 3), at(2, 3)], tex = [`4${A}+${B}`, `6${A}+3${B}`, `2${A}+3${B}`]
      const why = [`Only the number with $${A}$ is doubled. So it points another way.`, "", `Only the number with $${B}$ is bigger. So it points another way.`]
      beside(N1({ arrows: [{ id: "one", a: O, b: at(2, 1), col: CHALK, tex: T1, side: 1, w: 3.6, at: 0.2, dur: 1 }] }))(S)
      choose(S, tex.map(t => `$${t}$`), 1, (S2, k, right) => {
        const ch = S2.choice
        drop(S2, "try*")
        also(S2, { arrows: [{ id: `try${k}`, a: O, b: to[k], col: right ? YELLOW : GREY, off: right ? -8 : 0, w: 3.4, dur: 1.2 }] })
        S2.choice = ch
        if (!right) { say(S2, why[k], "wrong", 4.6); return }
        S2.note = null
        speak(S2, `Yes. Both numbers of $${T1}$ are multiplied by $3$.`)
        S2.got.add("picked")
      })
      look(S, ["chips"])
    },
    done: S => S.got.has("picked"), advanceAfter: 4600,
  },
  ask("p-number", "These two are parallel. What number goes in the box?", typing(field(-1, 11, -5.4, 1.4)({ arrows: [{ id: "v1", a: [2.4, 0.6], b: add([2.4, 0.6], at(3, -1)), tex: `3${A}-${B}`, col: CHALK, side: 1, w: 3.6, at: 0.2, dur: 1 }, { id: "v2", a: O, b: at(6, -2), tex: `6${A}-2${B}`, col: YELLOW, side: -1, w: 3.6, at: 1, dur: 1.4 }] }, { bare: "figure" })), {
    answer: 2, calc: true, form: (_S, box) => row([atom("nl", `6${A}-2${B}`, { col: YELLOW }), op("ne", "="), box, atom("nr", `(3${A}-${B})`, { glue: true })]),
    slips: [{ v: "3", say: `That is $6-3$. We want to know what $3${A}$ is multiplied by.` }], other: `Multiply $3${A}$ by your number. It has to make $6${A}$.`,
    walk: [{ say: `$3${A}$ times what makes $6${A}$? Then see that it works for $${B}$ too.` }],
    then: S => speak(S, `It works for both $${A}$ and $${B}$. So they are parallel, and one is $2$ times as long.`), wait: 5000,
  }),
  times("p-frac", `$${V("AB")}=4${A}+2${B}$ and $${V("CD")}=6${A}+3${B}$. How many times $${V("AB")}$ is $${V("CD")}$?`, typing(field(-1, 13, -1, 6)({ arrows: [{ id: "v1", a: [0.4, 2.6], b: add([0.4, 2.6], at(4, 2)), tex: `4${A}+2${B}`, col: CHALK, side: 1, w: 3.6, at: 0.2, dur: 1 }, { id: "v2", a: [0.6, 0], b: add([0.6, 0], at(6, 3)), tex: `6${A}+3${B}`, col: YELLOW, side: -1, w: 3.6, at: 1, dur: 1.4 }] }, { bare: "figure", pts: [dot("A", 0.4, 2.6, { tex: "A", side: "w", at: -9 }), dot("B", 7.8, 4.6, { tex: "B", side: "ne", at: -9 }), dot("C", 0.6, 0, { tex: "C", side: "w", at: -9 }), dot("D", 11.7, 3, { tex: "D", side: "ne", at: -9 })] })), {
    l: V("CD"), r: V("AB"), top: 3, bot: 2, slips: [{ v: "2/3", say: "$CD$ is the longer one. So the number has to be more than $1$." }, { v: "2/1", say: `That is $6-4$. We want what $4${A}$ is multiplied by.` }],
    walk: [{ say: `Look at the numbers with $${A}$. $4$ times what makes $6$?` }, { say: "It is $\\tfrac{6}{4}$. Then make it simpler." }],
    then: S => speak(S, "The number doesn't have to be whole. $CD$ is parallel to $AB$, and one and a half times as long."),
  }),
]

// ── 2. one straight line ─────────────────────────────────────────────────

const Av: Vec = [0, 0], Bv: Vec = [2.4, 1], Cv: Vec = [7.2, 3], v2: Vec = [4.8, 2]
const L = (m: MovesSpec = {}, pts: string[] = ["A", "B"], c: Vec = Cv): Board => field(-1, 10, -3, 4.4)(m, { bare: "figure", pts: [dot("A", 0, 0, { tex: "A", side: "nw", at: -9 }), dot("B", 2.4, 1, { tex: "B", side: "nw", at: -9 }), dot("C", c[0], c[1], { tex: "C", side: "nw", at: -9 })].filter(p => pts.includes(p.id)) })
const abv = (o: Partial<ArrowSpec> = {}): ArrowSpec => ({ id: "ab", a: Av, b: Bv, tex: T1, col: CHALK, side: -1, w: 3.6, at: -9, dur: 0.01, ...o })
const right2 = (p: number, q: number, n: number, whole: string, first: string, second: string) => (Math.abs(q / p - n) < 1e-9 ? { v: "right" as const } : Math.abs(p / q - n) < 1e-9 ? { v: "wrong" as const, say: `$${first}$ comes first in the question.` } : Math.abs(q / p - n - 1) < 1e-9 ? { v: "wrong" as const, say: `That is $${first}:${whole}$. $${second}$ is only the second part of the line.` } : { v: "wrong" as const, say: `How many times $${first}$ is $${second}$?` })
const LINE: Beat[] = [
  hand("l-slide", `These two are parallel. Slide the yellow one until it begins at $B$.`, on(L({ arrows: [abv({ at: 0.2, dur: 0.9 })], tool: { k: "slide", arrow: true, name: `4${A}+2${B}`, side: -1, pts: [[1.4, -2], add([1.4, -2], v2)], want: [1, 3], at: 1.4 } })), {
    check: (S, m) => { if (m.k !== "slide" || (!m.v[0] && !m.v[1])) return null; const [p] = landed(S); return Math.hypot(p[0] - Bv[0], p[1] - Bv[1]) < 0.05 ? true : "Its beginning has to sit on $B$. Take hold of it and slide it a little more." },
    then: S => {
      settle(S, { id: "bc", tex: `4${A}+2${B}`, col: YELLOW, side: -1 })
      S.graph?.pts.push({ ...dot("C", Cv[0], Cv[1], { tex: "C", side: "nw" }), t0: S.time + 0.5 })
      also(S, { arrows: [{ id: "before", a: Av, b: [-0.96, -0.4], plain: true, dash: true, col: GREY, w: 1.8, at: 1.2, dur: 0.8 }, { id: "after", a: Cv, b: [8.88, 3.7], plain: true, dash: true, col: GREY, w: 1.8, at: 1.6, dur: 0.8 }] })
      later(S, 1.2, S2 => speak(S2, "They are parallel, and they meet at $B$. So $A$, $B$ and $C$ are on one *straight line*."))
    },
    wait: 7600, walk: [{ say: "Look at the end without the arrow head. That end goes on $B$." }],
  }),
  pickBeat("l-bend", `Now $${V("BC")}$ is $6${A}+${B}$. Is $ABC$ still a straight line?`, beside(L({ arrows: [abv(), { id: "bc", a: Bv, b: [9.2, 2], tex: `6${A}+${B}`, col: YELLOW, side: -1, w: 3.6, at: 0.3, dur: 1.4 }] }, ["A", "B", "C"], [9.2, 2])), {
    options: ["Yes", "No"], answer: 1, after: 5600, notes: { 0: `Compare the numbers. $2${A}$ to $6${A}$ is times $3$, but $${B}$ hasn't changed.` },
    then: S => also(S, { arrows: [{ id: "whole", a: Bv, b: [8.4, 3.5], plain: true, dash: true, col: GREY, w: 1.8, dur: 1.4 }] }),
    rightNote: `No. $6${A}+${B}$ isn't a number times $${T1}$. So the line bends at $B$.`,
  }),
  pickBeat("l-rails", "$AB$ and $CD$ are parallel. Does that put $A$, $B$, $C$ and $D$ on one straight line?", beside(field(-1, 9, -2.4, 4)({ arrows: [{ id: "v1", a: [0, 1], b: [4.8, 3], col: CHALK, w: 3.6, at: 0.2, dur: 1 }, { id: "v2", a: [1, -1.2], b: [8.2, 1.8], col: YELLOW, w: 3.6, at: 1, dur: 1.2 }] }, { bare: "figure", pts: [dot("A", 0, 1, { tex: "A", side: "nw", at: -9 }), dot("B", 4.8, 3, { tex: "B", side: "nw", at: -9 }), dot("C", 1, -1.2, { tex: "C", side: "sw", at: -9 }), dot("D", 8.2, 1.8, { tex: "D", side: "ne", at: -9 })] })), {
    options: ["Yes", "No"], answer: 1, after: 6200, notes: { 0: "Look at the picture. They never meet." },
    rightNote: "No. They run side by side, like train tracks. For one line, they also need a point that is on both.",
  }),
  askBoxes("l-ratio", `$${V("AB")}=${T1}$ and $${V("BC")}=4${A}+2${B}$. What is $AB:BC$?`, typing(L({ arrows: [abv(), { id: "bc", a: Bv, b: Cv, tex: `4${A}+2${B}`, col: YELLOW, side: -1, w: 3.6, at: -9, dur: 0.01 }] }, ["A", "B", "C"])), {
    n: 2, shape: "split", typed: "1\n2", answer: 1, check: (_S, [p, q]) => right2(p, q, 2, "AC", "AB", "BC"),
    form: S => row([multiBox(S, 0), op("rc", ":"), multiBox(S, 1)]),
    walk: [{ say: `$${V("BC")}$ is $2$ times $${V("AB")}$. If $AB$ is $1$ part, how many parts is $BC$?` }],
    then: S => { also(S, { arrows: [{ id: "cut", a: Av, b: Cv, plain: true, parts: 3, col: "transparent", w: 0.01, dur: 0.01 }] }); speak(S, "The number in front tells you the lengths too. $BC$ is $2$ times as long as $AB$.") }, wait: 5200,
  }),
]

// ── 3. something that is always true ─────────────────────────────────────

const X1 = `24 $ABCD$ is a quadrilateral.\n$H$, $K$, $L$ and $M$ are the midpoints of $AB$, $BC$, $CD$ and $AD$ respectively.\n$${V("AB")}=2${A}$, $${V("BC")}=2${B}$ and $${V("AD")}=2${D}$.\nExpress, as simply as possible, in terms of $${A}$ and $${B}$ or $${A}$, $${B}$ and $${D}$`
const x1 = (k: string, n: string) => `${X1}\n(${k}) $${V(n)}$`
const q4: Record<string, Vec> = { A: [0, 0.2], B: [2.2, 3.6], C: [6.4, 4.8], D: [7.2, -0.2] }
const G1: Fig = {
  box: [-1, 8.4, -1.2, 5.8], at: { ...q4, H: between(q4.A, q4.B, 0.5), K: between(q4.B, q4.C, 0.5), L: between(q4.C, q4.D, 0.5), M: between(q4.A, q4.D, 0.5) }, side: { A: "sw", B: "nw", C: "ne", D: "se", H: "nw", K: "nw", L: "e", M: "s" }, keep: ["A", "B", "C", "D", "H", "K", "L", "M"], cols: colsOf("abd"),
  lines: [{ a: "A", b: "B", v: { a: 2 }, name: `2${A}`, head: 0.75, on: ["H"] }, { a: "B", b: "C", v: { b: 2 }, name: `2${B}`, head: 0.75, nameAt: 0.84, on: ["K"] }, { a: "A", b: "D", v: { d: 2 }, name: `2${D}`, head: 0.75, on: ["M"] }, { a: "C", b: "D", on: ["L"], told: [0.25, 1, 0.78] }],
}
const K1: Known = { CD: { a: -2, b: -2, d: 2 } }
/** Any four-sided shape with its midpoints: the corners are pulled, and the midpoints go along. */
const loose: Board = S => {
  const tenth = (t: number) => Math.round(t * 10) / 10
  const pull = (x: number, y: number): Vec => [tenth(Math.min(8.6, Math.max(-0.6, x))), tenth(Math.min(5.4, Math.max(-0.8, y)))]
  field(-1.2, 9.2, -1.4, 6)({ shapes: [{ id: "out", pts: [q4.A, q4.B, q4.C, q4.D], by: ["A", "B", "C", "D"], col: GREY, fill: 0, at: 0, dur: 0.6 }, { id: "in", pts: ["H", "K", "L", "M"].map(k => G1.at[k]), by: ["H", "K", "L", "M"], col: PINK, at: 1.2, dur: 1.2 }] }, {
    bare: "figure", pts: [
      ...(["A", "B", "C", "D"] as const).map(k => grab(k, q4[k][0], q4[k][1], pull, { tex: k, side: G1.side[k], at: -9 })),
      ...([["H", "A", "B"], ["K", "B", "C"], ["L", "C", "D"], ["M", "A", "D"]] as const).map(([k, a, b]) => ({ ...dot(k, G1.at[k][0], G1.at[k][1], { tex: k, side: G1.side[k], at: 0.8 }), mid: [a, b] as [string, string] })),
    ],
    dragWant: { B: "1,5", D: "8,1.4" },
  })(S)
}
const alone = (id: string, text: string, F: Fig, name: string, v: Lin, vars: string[], o: Pick<Parameters<typeof askLin>[2], "slips" | "walk" | "then" | "wait" | "miss" | "map" | "know">): Beat =>
  askLin(id, text, { F, name, v, vars, scratch: true, wait: 3600, then: drawn(F, name), ...o })
const ALWAYS: Beat[] = [
  dragPt("q-drag", "$H$, $K$, $L$ and $M$ are midpoints. Pull the yellow corners anywhere you like.", S => { on(loose)(S); S.vals.pulled = 0 }, {
    free: true, minPlay: 6,
    live: S => { if (++S.vals.pulled === 12) later(S, 0.6, S2 => speak(S2, "However you pull it, the shape inside is a *parallelogram*. Vectors can tell us why.")) },
  }),
  ...inQuestion(x1("a", "HK"), [
    qIntro("x1-intro", on(chart(G1)({ draw: true })), { say: "This exam question is about the same shape. Let's do it together.", after: 7.5 }),
    alone("x1-hk", `Part (a). Go from $H$ to $K$. What is $${V("HK")}$?`, G1, "HK", { a: 1, b: 1 }, ["a", "b", "d"], { slips: [{ v: { a: 2, b: 2 }, say: "$H$ and $K$ are midpoints. You only go along half of each side." }], walk: [{ say: "Go from $H$ to $B$, and then to $K$. Each one is half of a side.", show: light(G1, "HBK") }] }),
    alone("x1-cd", `Part (b). What is $${V("CD")}$?`, G1, "CD", { a: -2, b: -2, d: 2 }, ["a", "b", "d"], { slips: [{ v: { a: 2, b: 2, d: 2 }, say: `$C$ to $B$ and $B$ to $A$ both go against the arrows.` }, { v: { a: 2, b: 2, d: -2 }, say: "That takes you from $D$ to $C$. Change all of the signs." }], walk: [{ say: "Go the long way round, from $C$ to $B$, to $A$, and to $D$.", show: light(G1, "CBAD") }], wait: 3400 }),
    alone("x1-ml", `Part (c). Go from $M$ to $L$. What is $${V("ML")}$, as simply as possible?`, G1, "ML", { a: 1, b: 1 }, ["a", "b", "d"], {
      know: K1, map: { tell: true }, wait: 3600, slips: [{ v: { a: 2, b: 2 }, say: "$M$ and $L$ are midpoints. You only go along half of each side." }, { v: { a: 1, b: 1, d: -1 }, say: `That is $${V("DL")}$. You go along half of $AD$ first.` }, { v: { a: -1, b: -1, d: 2 }, say: `$D$ to $L$ goes against $${V("CD")}$. So all its signs change.` }],
      walk: [{ say: `Go from $M$ to $D$. That is half of $2${D}$.`, show: light(G1, "MDL") }, { say: `Then $${V("DL")}$ is half of $${V("CD")}$, the other way. So it is $${A}+${B}-${D}$.` }],
    }),
    watch("x1-why", `$${V("HK")}$ and $${V("ML")}$ are both $${A}+${B}$. So they are parallel, and the same length.`, S => {
      on(chart(G1)({ arrows: both(G1, "HK", "ML") }))(S)
      later(S, 5.2, S2 => { also(S2, { arrows: [go(G1, "K", "L", { id: "s3", plain: true, col: PINK, w: 2.6, dur: 1 }), go(G1, "H", "M", { id: "s4", plain: true, col: PINK, w: 2.6, dur: 1 })], shapes: [{ id: "in", pts: ["H", "K", "L", "M"].map(k => G1.at[k]), col: PINK, at: 0.8, dur: 1 }] }); speak(S2, "That makes $HKLM$ a parallelogram. We never used the shape of $ABCD$, so it is always true.") })
    }, 11.6),
  ], { parts: { "x1-cd": x1("b", "CD"), "x1-ml": x1("c", "ML"), "x1-why": x1("c", "ML") }, shorts: { "x1-hk": `$H$ and $K$ are midpoints.\n(a) $${V("HK")}$`, "x1-cd": `(b) $${V("CD")}$`, "x1-ml": `$L$ and $M$ are midpoints.\n(c) $${V("ML")}$` } }),
]

// ── exam questions ───────────────────────────────────────────────────────

// s23_11 Q27
const X2 = `27 $OABC$ is a parallelogram.\n$${V("OA")}=2${A}$ and $${V("OC")}=3${C}$.\n$M$ is the midpoint of $BC$.\n$T$ is the point on $OB$ such that $OT:TB=2:1$.`
const X2_A = `(a) Find $${V("OB")}$ in terms of $${A}$ and $${C}$.`, X2_B = `(b) Express, as simply as possible, in terms of $${A}$ and $${C}$`, X2_C = "(c) Show that $ATM$ is a straight line."
const G2: Fig = {
  box: [-1, 8.8, -1, 4.8], at: { O: [0, 0], A: [1, 3.7], B: [7.6, 3.7], C: [6.6, 0], T: between([0, 0], [7.6, 3.7], 2 / 3), M: [7.1, 1.85] }, side: { O: "sw", A: "nw", B: "ne", C: "se", T: "n", M: "e" }, cols: colsOf("ac"),
  lines: [{ a: "O", b: "A", v: { a: 2 }, name: `2${A}` }, { a: "O", b: "C", v: { c: 3 }, name: `3${C}` }, { a: "A", b: "B" }, { a: "C", b: "B", on: ["M"] }, { a: "O", b: "B", on: ["T"] }],
}
// s19_22 Q10(b)
const X3 = `10 (b) $O$, $A$ and $B$ are points with $${V("OA")}=${A}$ and $${V("OB")}=${B}$.\n$P$ is the point on $OA$ such that $OP=\\tfrac{1}{3}OA$.\n$O$, $Q$ and $R$ lie on a straight line and $Q$ is the midpoint of $PB$.`
const X3_1 = `(i) Find $${V("PB")}$ in terms of $${A}$ and $${B}$.`, X3_2 = `(ii) Find $${V("OQ")}$ in terms of $${A}$ and $${B}$.\nGive your answer in its simplest form.`, X3_3 = "(iii) $QR=2OQ$.\nShow that $AR$ is parallel to $PB$."
const a3: Vec = [6.1, 4], b3: Vec = [3.4, -2.1], p3 = between(O, a3, 1 / 3), q3 = between(p3, b3, 0.5)
const G3: Fig = {
  box: [-1, 9.4, -3, 5], at: { O, A: a3, B: b3, P: p3, Q: q3, R: [q3[0] * 3, q3[1] * 3] }, side: { O: "w", A: "n", B: "s", P: "nw", Q: "ne", R: "se" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A, head: 0.62, on: ["P"] }, { a: "O", b: "B", v: { b: 1 }, name: B }, { a: "P", b: "B", on: ["Q"], told: [0.98, 1] }, { a: "O", b: "R", on: ["Q"], told: [0.7, -1] }, { a: "A", b: "R" }],
}
// w24_12 Q26
const X4 = `26 In the diagram,\n$${V("OA")}=${A}$, $${V("OB")}=2${B}$ and $AB:BC=1:3$.\n$OBD$ is a straight line.`
const X4_A = `(a) Express $${V("AB")}$ in terms of $${A}$ and $${B}$.`, X4_B = `(b) Show that $${V("OC")}=8${B}-3${A}$.`, X4_C = `(c) $${V("AD")}=k${V("OC")}$.\nFind the value of $k$.`
const a4: Vec = [-3.6, 2.8], b4: Vec = [-1.2, 3.4], c4: Vec = [6, 5.2]
const G4: Fig = {
  box: [-4.6, 7, -1, 6.1], at: { O, A: a4, B: b4, C: c4, D: add(a4, [c4[0] / 3, c4[1] / 3]) }, side: { O: "s", A: "w", B: "se", C: "ne", D: "n" }, keep: ["B"], cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 1 }, name: A, side: 1 }, { a: "O", b: "B", v: { b: 2 }, name: `2${B}`, nameAt: 0.4, side: -1 }, { a: "B", b: "D" }, { a: "A", b: "C", on: ["B"], told: [0.7, 1] }, { a: "O", b: "C" }],
}
const G4d: Fig = { ...G4, lines: [...G4.lines, { a: "A", b: "D" }] }
// s19_21 Q9(a)
const X5 = `9 (a) In the diagram, $${V("PQ")}=4${P}$, $${V("QR")}=3${Q}$ and $${V("PT")}=${P}+2${Q}$.\n$${V("QU")}=\\tfrac{2}{3}${V("QR")}$ and $${V("PT")}=\\tfrac{2}{3}${V("PS")}$.`
const X5_1 = `(i) Express, as simply as possible, in terms of $${P}$ and/or $${Q}$,`, X5_2 = "(ii) State the name of the special quadrilateral $PQRS$.\nUsing vectors, give a reason for your answer.", X5_3 = `(iii) Find, in its simplest form, the ratio $\\left|${V("PQ")}\\right| : \\left|${V("SR")}\\right|$.`
const G5: Fig = {
  box: [-1, 8.4, -0.8, 5.8], at: { P: [0, 3], Q: [6, 4.76], R: [7.2, 1.46], S: [3.45, 0.36], T: [2.3, 1.24], U: [6.8, 2.56] }, side: { P: "w", Q: "n", R: "e", S: "s", T: "s", U: "e" }, keep: ["T", "U"], cols: colsOf("pq"),
  lines: [{ a: "P", b: "Q", v: { p: 4 }, name: `4${P}` }, { a: "Q", b: "R", v: { q: 3 }, name: `3${Q}`, head: 0.4, nameAt: 0.26, on: ["U"] }, { a: "P", b: "T", v: { p: 1, q: 2 }, name: `${P}+2${Q}`, nameAt: 0.36 }, { a: "T", b: "S" }, { a: "S", b: "R" }, { a: "T", b: "U" }],
}
// w23_12 Q24
const X6 = `24 $OAB$ is a triangle.\n$P$ lies on $AB$ and $AP:PB=2:3$.\n$${V("OA")}=4${A}$ and $${V("OP")}=3${A}+2${B}$.`
const X6_A = `(a) Find, in terms of $${A}$ and $${B}$, giving your answer in its simplest form`, X6_B = `(b) $Q$ is a point on $OA$ such that $${V("QP")}$ is parallel to $${V("OB")}$.\nFind $${V("QP")}$.`
const a6: Vec = [3.4, 2.8], b6: Vec = [6.7, -1.1]
const G6: Fig = {
  box: [-1, 7.8, -2, 3.8], at: { O, A: a6, B: b6, P: between(a6, b6, 0.4) }, side: { O: "w", A: "n", B: "se", P: "ne" }, cols: colsOf("ab"),
  lines: [{ a: "O", b: "A", v: { a: 4 }, name: `4${A}` }, { a: "O", b: "P", v: { a: 3, b: 2 }, name: `3${A}+2${B}`, nameAt: 0.72, side: -1 }, { a: "A", b: "B", on: ["P"] }, { a: "O", b: "B" }],
}
const G6q: Fig = { ...G6, at: { ...G6.at, Q: between(O, a6, 0.6) }, side: { ...G6.side, Q: "nw" }, lines: [{ ...G6.lines[0], head: 0.35, on: ["Q"] }, G6.lines[2], G6.lines[3], { a: "Q", b: "P" }] }

const EXAM: Beat[] = [
  ...inQuestion(`${X2}\n${X2_A}`, [
    qIntro("x2-intro", on(chart(G2)({ draw: true })), { say: "You know how to find the vectors now. We'll do the last part together.", after: 7.5 }),
    ...tracked("finding a vector on a diagram", [
      alone("x2-ob", `Part (a). What is $${V("OB")}$?`, G2, "OB", { a: 2, c: 3 }, ["a", "c"], { walk: [{ say: `Go up to $A$, and then along to $B$. $AB$ is the same as $OC$.`, show: light(G2, "OAB") }] }),
      alone("x2-am", `Part (b)(i). What is $${V("AM")}$?`, G2, "AM", { c: 3, a: -1 }, ["a", "c"], { slips: [{ v: { c: 3, a: 1 }, say: `$B$ to $M$ goes down, against $2${A}$. So it needs a minus.` }, { v: { c: 3, a: -2 }, say: `$M$ is the midpoint. You only go down half of $2${A}$.` }], walk: [{ say: "Go along to $B$, and then down to $M$.", show: light(G2, "ABM") }] }),
      alone("x2-at", `Part (b)(ii). What is $${V("AT")}$?`, G2, "AT", { c: 2, a: -2 / 3 }, ["a", "c"], { slips: [{ v: { c: 2, a: 4 / 3 }, say: `That is $${V("OT")}$. Begin at $A$, so go back to $O$ first.` }, { v: { c: 3 / 2, a: -1 }, say: "$OT:TB=2:1$. So $OT$ is $2$ parts out of $3$, and not a half." }, { v: { c: 3, a: -2 / 3 }, say: `Take $\\tfrac{2}{3}$ of both parts of $${V("OB")}$.` }], walk: [{ say: "Go down to $O$, and then along $OB$ to $T$.", show: light(G2, "AOT") }, { say: `$OT$ is $\\tfrac{2}{3}$ of $OB$. So take $\\tfrac{2}{3}$ of $2${A}+3${C}$.` }] }),
    ]),
    times("x2-k", `Part (c). $${V("AT")}=2${C}-\\tfrac{2}{3}${A}$ and $${V("AM")}=3${C}-${A}$. What number goes in the box?`, typing(chart(G2)({ arrows: both(G2, "AM", "AT") })), {
      l: V("AT"), r: V("AM"), top: 2, bot: 3, slips: [{ v: "3/2", say: "$AT$ is the shorter one. So the number has to be less than $1$." }],
      walk: [{ say: `Look at the parts with $${C}$. $3$ times what makes $2$?` }], then: S => speak(S, `$${V("AT")}$ is a number times $${V("AM")}$. So $AT$ is parallel to $AM$.`), wait: 4800,
    }),
    pickBeat("x2-why", "Parallel lines can still be side by side. Why are these two on the same line?", beside(chart(G2)({ arrows: both(G2, "AM", "AT").map(q => ({ ...q, at: -9, dur: 0.01 })) })), {
      options: ["They are the same length", "They both begin at $A$", "$T$ is on $OB$"], answer: 1, after: 7000, notes: { 0: `$AT$ is only $\\tfrac{2}{3}$ of $AM$. Look for a point that is on both of them.`, 2: "That is true, but it doesn't help. Look for a point that is on both $AT$ and $AM$." },
      rightNote: `That is the whole proof. $${V("AT")}=\\tfrac{2}{3}${V("AM")}$ and both begin at $A$, so $ATM$ is a straight line.`,
    }),
  ], { parts: { "x2-am": `${X2}\n${X2_B}\n(i) $${V("AM")}$`, "x2-at": `${X2}\n${X2_B}\n(ii) $${V("AT")}$`, "x2-k": `${X2}\n${X2_C}`, "x2-why": `${X2}\n${X2_C}` }, shorts: { "x2-ob": X2_A, "x2-am": `$M$ is the midpoint of $BC$.\n(b)(i) $${V("AM")}$`, "x2-at": `$OT:TB=2:1$\n(b)(ii) $${V("AT")}$`, "x2-k": X2_C, "x2-why": X2_C } }),
  ...inQuestion(`${X3}\n${X3_1}`, [
    qIntro("x3-intro", on(chart(G3)({ draw: true })), { say: "In this one, you show that two lines are parallel.", after: 7.5 }),
    ...tracked("finding a vector on a diagram", [
      alone("x3-pb", `Part (i). What is $${V("PB")}$?`, G3, "PB", { b: 1, a: -1 / 3 }, ["a", "b"], { slips: [{ v: { b: 1, a: -1 }, say: "That starts at $A$. $P$ is only $\\tfrac{1}{3}$ of the way along $OA$." }, { v: { b: 1, a: 1 / 3 }, say: `$P$ to $O$ goes against the arrow. So it needs a minus.` }], walk: [{ say: "Go from $P$ back to $O$, and then to $B$.", show: light(G3, "POB") }] }),
      alone("x3-oq", `Part (ii). What is $${V("OQ")}$?`, G3, "OQ", { a: 1 / 6, b: 1 / 2 }, ["a", "b"], { know: { PB: { b: 1, a: -1 / 3 } }, map: { tell: true }, slips: [{ v: { a: -1 / 6, b: 1 / 2 }, say: `That is $${V("PQ")}$. Begin at $O$, so go along to $P$ first.` }, { v: { a: 1 / 3, b: 1 / 2 }, say: `Halve both parts of $${V("PB")}$, the $-\\tfrac{1}{3}${A}$ as well.` }], walk: [{ say: `Go from $O$ to $P$, and then along half of $PB$.`, show: light(G3, "OPQ") }, { say: `$\\tfrac{1}{3}${A}$ take away $\\tfrac{1}{6}${A}$ leaves $\\tfrac{1}{6}${A}$.` }] }),
    ]),
    alone("x3-or", `Part (iii). We'll do this together. $QR=2OQ$, so what is $${V("OR")}$?`, G3, "OR", { a: 1 / 2, b: 3 / 2 }, ["a", "b"], { know: { OR: { a: 1 / 2, b: 3 / 2 } }, wait: 3000, slips: [{ v: { a: 1 / 3, b: 1 }, say: `That is $${V("QR")}$. $OR$ is $OQ$ and $QR$ together.` }], walk: [{ say: "$OQ$ is $1$ part and $QR$ is $2$ parts. So $OR$ is $3$ times $OQ$.", show: light(G3, "OQR") }] }),
    alone("x3-ar", `Now go from $A$ to $R$. What is $${V("AR")}$?`, G3, "AR", { b: 3 / 2, a: -1 / 2 }, ["a", "b"], { know: { OR: { a: 1 / 2, b: 3 / 2 } }, map: { tell: true }, wait: 3200, slips: [{ v: { b: 3 / 2, a: 3 / 2 }, say: "$A$ to $O$ goes against the arrow. So it needs a minus." }, { v: { b: 1 / 2, a: -5 / 6 }, say: "That is $AQ$. Go all the way to $R$." }], walk: [{ say: `Go from $A$ back to $O$, and then along $OR$.`, show: light(G3, "AOQR") }] }),
    times("x3-k", `$${V("AR")}=\\tfrac{3}{2}${B}-\\tfrac{1}{2}${A}$ and $${V("PB")}=${B}-\\tfrac{1}{3}${A}$. What number goes in the box?`, typing(chart(G3)({ arrows: both(G3, "PB", "AR") })), {
      l: V("AR"), r: V("PB"), top: 3, bot: 2, slips: [{ v: "2/3", say: "$AR$ is the longer one. So the number has to be more than $1$." }],
      walk: [{ say: `Look at the parts with $${B}$. $1$ times what makes $\\tfrac{3}{2}$?` }], then: S => speak(S, `That is the whole proof. $${V("AR")}=\\tfrac{3}{2}${V("PB")}$, so $AR$ is parallel to $PB$.`), wait: 6400,
    }),
  ], { parts: { "x3-oq": `${X3}\n${X3_2}`, "x3-or": `${X3}\n${X3_3}`, "x3-ar": `${X3}\n${X3_3}`, "x3-k": `${X3}\n${X3_3}` }, shorts: { "x3-pb": `$OP=\\tfrac{1}{3}OA$\n${X3_1}`, "x3-oq": `$Q$ is the midpoint of $PB$.\n(ii) Find $${V("OQ")}$ in terms of $${A}$ and $${B}$.`, "x3-or": X3_3, "x3-ar": X3_3, "x3-k": X3_3 } }),
  ...inQuestion(`${X4}\n${X4_A}`, [
    qIntro("x4-intro", on(chart(G4)({ draw: true })), { say: "Do this one on your own.", after: 7 }),
    ...tracked("showing that a vector is right", [
      alone("x4-ab", `Part (a). What is $${V("AB")}$?`, G4, "AB", { b: 2, a: -1 }, ["a", "b"], { slips: [{ v: { a: 1, b: 2 }, say: "$A$ to $O$ goes against the arrow. So it needs a minus." }], walk: [{ say: "Go from $A$ back to $O$, and then to $B$.", show: light(G4, "AOB") }] }),
      alone("x4-ac", `Part (b). First find $${V("AC")}$. $AB:BC=1:3$, so what is it?`, G4, "AC", { b: 8, a: -4 }, ["a", "b"], { know: { AC: { b: 8, a: -4 } }, slips: [{ v: { b: 6, a: -3 }, say: `That is $${V("BC")}$. $AC$ is $1+3$ parts.` }, { v: { b: 8, a: -1 }, say: `Multiply both parts of $2${B}-${A}$.` }], walk: [{ say: `$AB$ is $1$ part and $BC$ is $3$ parts. So $AC$ is $4$ times $2${B}-${A}$.`, show: light(G4, "ABC") }] }),
      alone("x4-oc", `Now go from $O$ to $C$. Put the like terms together, and see if you get $8${B}-3${A}$.`, G4, "OC", { b: 8, a: -3 }, ["a", "b"], { know: { AC: { b: 8, a: -4 } }, map: { tell: true }, slips: [{ v: { b: 8, a: -5 }, say: `$O$ to $A$ goes along the arrow. So it is $+${A}$.` }, { v: { b: 8, a: -4 }, say: `That is $${V("AC")}$. Go from $O$ to $A$ first.` }], walk: [{ say: `$${V("OC")}=${V("OA")}+${V("AC")}$. Add $${A}$ and $8${B}-4${A}$.`, show: light(G4, "OABC") }], then: S => { drawn(G4, "OC")(S); later(S, 1.4, S2 => speak(S2, "It comes to what the question says. So you have shown it.")) }, wait: 5200 }),
    ]),
    ...tracked("one vector as a number times another", [
      times("x4-k", `Part (c). $${V("AD")}=k${V("OC")}$. What is $k$?`, typing(chart(G4d)({ arrows: both(G4d, "OC", "AD") })), {
        l: "k", r: "", top: 1, bot: 3, slips: [{ v: "3/1", say: "$AD$ is shorter than $OC$. So $k$ has to be less than $1$." }, { v: "1/4", say: `That compares $AB$ with $AC$. Compare the parts with $${A}$ in $${V("AD")}$ and $${V("OC")}$.` }],
        walk: [{ say: `To get to $D$, go from $A$ to $O$, and then up some of $${B}$. So $${V("AD")}$ has $-${A}$ in it.`, show: light(G4d, "AOBD") }, { say: `$${V("OC")}$ has $-3${A}$ in it. $-3$ times what makes $-1$?` }], wait: 4200,
        then: S => speak(S, `$-3${A}$ times $\\tfrac{1}{3}$ makes $-${A}$. So $k$ is $\\tfrac{1}{3}$.`),
      }),
    ]),
  ], { parts: { "x4-ac": `${X4}\n${X4_B}`, "x4-oc": `${X4}\n${X4_B}`, "x4-k": `${X4}\n${X4_C}` }, shorts: { "x4-ab": X4_A, "x4-ac": `$AB:BC=1:3$\n${X4_B}`, "x4-oc": X4_B, "x4-k": X4_C } }),
  ...inQuestion(`${X5}\n${X5_1}\n(a) $${V("PS")}$`, [
    qIntro("x5-intro", on(chart(G5)({ draw: true })), { say: "This one asks you to name a shape, and to say why.", after: 7.5 }),
    ...tracked("finding a vector on a diagram", [
      alone("x5-ps", `Part (i)(a). What is $${V("PS")}$?`, G5, "PS", { p: 3 / 2, q: 3 }, ["p", "q"], { know: { TS: { p: 1 / 2, q: 1 } }, slips: [{ v: { p: 2 / 3, q: 4 / 3 }, say: "$PT$ is $\\tfrac{2}{3}$ of $PS$. So $PS$ is longer than $PT$." }, { v: { p: 1 / 2, q: 1 }, say: "That is $TS$. Add on $PT$ as well." }], walk: [{ say: `$PT$ is $2$ parts out of $3$. So $1$ part is half of $${P}+2${Q}$.`, show: light(G5, "PTS") }, { say: "$PS$ is $3$ of those parts." }] }),
      alone("x5-sr", `Part (i)(b). What is $${V("SR")}$?`, G5, "SR", { p: 5 / 2 }, ["p", "q"], { know: { TS: { p: 1 / 2, q: 1 } }, slips: [{ v: { p: 11 / 2, q: 6 }, say: `$S$ to $P$ goes back. So take all of $${V("PS")}$ away.` }, { v: { p: 5 / 2, q: 6 }, say: `Going back along $PS$ takes away $3${Q}$ as well.` }], walk: [{ say: "Go from $S$ up to $P$, then to $Q$, and down to $R$.", show: light(G5, "SPQR") }, { say: `$S$ to $P$ is $-\\tfrac{3}{2}${P}-3${Q}$.` }] }),
    ]),
    ...tracked("saying why two lines are parallel", [
      pickBeat("x5-name", `Part (ii). $${V("PQ")}=4${P}$ and $${V("SR")}=\\tfrac{5}{2}${P}$. What kind of shape is $PQRS$?`, beside(chart(G5)({ arrows: both(G5, "PQ", "SR") })), {
        options: ["Parallelogram", "Trapezium", "Kite", "Rhombus"], answer: 1, after: 3000, notes: { 0: "One of them is longer than the other. Opposite sides of a parallelogram are the same length.", 2: "A kite has no parallel sides. Look at the two vectors.", 3: "All the sides of a rhombus are the same length. Look at the two vectors." },
      }),
      pickBeat("x5-why", "And what is the reason, using vectors?", beside(chart(G5)({ arrows: both(G5, "PQ", "SR").map(q => ({ ...q, at: -9, dur: 0.01 })) })), {
        options: [`$${V("PQ")}$ is longer than $${V("SR")}$`, `$${V("PQ")}$ is a number times $${V("SR")}$`, `$${V("PQ")}$ is equal to $${V("SR")}$`], answer: 1, after: 5000, notes: { 0: "That is true, but it doesn't show that they are parallel.", 2: `$4${P}$ and $\\tfrac{5}{2}${P}$ aren't equal.` },
        rightNote: `Yes. So $PQ$ is parallel to $SR$, and a trapezium has one pair of parallel sides.`,
      }),
    ]),
    ...tracked("comparing two lengths", [
      askBoxes("x5-ratio", `Part (iii). What is the ratio of $4${P}$ to $\\tfrac{5}{2}${P}$, in its simplest form?`, typing(chart(G5)({ arrows: both(G5, "PQ", "SR").map(q => ({ ...q, at: -9, dur: 0.01 })) })), {
        n: 2, shape: "split", typed: "8\n5", answer: 8, boxDec: [true, true],
        check: (_S, [p, q]) => (p === 8 && q === 5 ? { v: "right" } : Math.abs(p / q - 1.6) < 1e-9 ? { v: "notyet", say: "That is the right size. Now write it with the smallest whole numbers." } : Math.abs(q / p - 1.6) < 1e-9 ? { v: "wrong", say: "$PQ$ comes first in the question." } : { v: "wrong", say: "Double both numbers, so that the fraction goes away." }),
        form: S => row([multiBox(S, 0), op("rc", ":"), multiBox(S, 1)]), walk: [{ say: "It is $4:\\tfrac{5}{2}$. Double both sides, and there is no fraction." }],
      }),
    ]),
  ], { parts: { "x5-sr": `${X5}\n${X5_1}\n(b) $${V("SR")}$`, "x5-name": `${X5}\n${X5_2}`, "x5-why": `${X5}\n${X5_2}`, "x5-ratio": `${X5}\n${X5_3}` }, shorts: { "x5-ps": `$${V("PT")}=\\tfrac{2}{3}${V("PS")}$\n(i)(a) $${V("PS")}$`, "x5-sr": `$${V("PS")}=\\tfrac{3}{2}${P}+3${Q}$\n(i)(b) $${V("SR")}$`, "x5-name": "(ii) State the name of the special quadrilateral $PQRS$.", "x5-why": "(ii) Using vectors, give a reason for your answer.", "x5-ratio": X5_3 } }),
  ...inQuestion(`${X6}\n${X6_A}\n(i) $${V("AP")}$`, [
    qIntro("x6-intro", on(chart(G6)({ draw: true })), { say: "Here is the last one. Do it on your own too.", after: 7 }),
    ...tracked("finding a vector on a diagram", [
      alone("x6-ap", `Part (a)(i). What is $${V("AP")}$?`, G6, "AP", { b: 2, a: -1 }, ["a", "b"], { slips: [{ v: { a: 7, b: 2 }, say: `$A$ to $O$ goes against the arrow. So it is $-4${A}$.` }, { v: { a: 1, b: 2 }, say: `$3${A}$ take away $4${A}$ is $-${A}$.` }], walk: [{ say: "Go from $A$ back to $O$, and then to $P$.", show: light(G6, "AOP") }] }),
      alone("x6-ob", `Part (a)(ii). What is $${V("OB")}$?`, G6, "OB", { a: 3 / 2, b: 5 }, ["a", "b"], { know: { AB: { a: -5 / 2, b: 5 } }, slips: [{ v: { a: 5 / 2, b: 14 / 3 }, say: "$PB$ is $3$ parts and $AP$ is $2$. Work out $1$ part first." }, { v: { a: 1, b: 6 }, say: `$PB$ isn't $2$ times $AP$. It is $3$ parts to $2$.` }, { v: { a: 3 / 2, b: 3 }, say: `Take $\\tfrac{3}{2}$ of both parts of $2${B}-${A}$. Then add it to $3${A}+2${B}$.` }], walk: [{ say: "Go from $O$ to $P$, and then on to $B$.", show: light(G6, "OPB") }, { say: `$AP$ is $2$ parts and $PB$ is $3$ parts. So $PB$ is $\\tfrac{3}{2}$ of $2${B}-${A}$.` }] }),
    ]),
    ...tracked("one vector as a number times another", [
      askLin("x6-qp", `Part (b). $QP$ is parallel to $OB$. What is $${V("QP")}$?`, {
        F: G6q, name: "QP", v: { a: 3 / 5, b: 2 }, vars: ["a", "b"], work: () => [], wait: 5400, slips: [{ v: { a: 3 / 2, b: 5 }, say: "That is all of $OB$. $QP$ is shorter." }, { v: { a: 1, b: 10 / 3 }, say: "$AP$ is $2$ parts out of $5$, and not $2$ out of $3$." }, { v: { a: 9 / 10, b: 3 }, say: "Use $AP$ and $AB$. $AP$ is $2$ parts out of $5$." }],
        walk: [{ say: "Triangle $AQP$ is triangle $AOB$ made smaller. $AP$ is $2$ parts and $AB$ is $5$.", show: light(G6q, "AP") }, { say: `So $${V("QP")}$ is $\\tfrac{2}{5}$ of $\\tfrac{3}{2}${A}+5${B}$.` }],
        then: S => { drop(S, "lt*"); also(S, { arrows: both(G6q, "OB", "QP") }); later(S, 1.6, S2 => speak(S2, `$${V("QP")}=\\tfrac{2}{5}${V("OB")}$. It is a number times $${V("OB")}$, so it is parallel.`)) },
      }),
    ]),
  ], { parts: { "x6-ob": `${X6}\n${X6_A}\n(ii) $${V("OB")}$`, "x6-qp": `${X6}\n${X6_B}` }, shorts: { "x6-ap": `(a)(i) $${V("AP")}$`, "x6-ob": `$AP:PB=2:3$\n(a)(ii) $${V("OB")}$`, "x6-qp": `$AP:PB=2:3$ and $${V("OB")}=\\tfrac{3}{2}${A}+5${B}$.\n${X6_B}` } }),
]

// ── the check ────────────────────────────────────────────────────────────

/** Two parallel arrows with their vectors beside them. */
const two = (n1: string, v1: string, n2: string, v2: string, f: number): Board => {
  const d: Vec = [4, 1.5], a: Vec = [0.4, 1.8], c: Vec = [0.8, -0.6], b = add(a, d), e: Vec = add(c, [d[0] * f, d[1] * f])
  return typing(field(-1, 12.2, -1.6, 4.6)({ arrows: [{ id: "v1", a, b, tex: v1, col: CHALK, side: 1, w: 3.6, at: 0.2, dur: 1 }, { id: "v2", a: c, b: e, tex: v2, col: YELLOW, side: -1, w: 3.6, at: 1, dur: 1.4 }] }, { bare: "figure", pts: [dot("k1", a[0], a[1], { tex: n1[0], side: "w", at: -9 }), dot("k2", b[0], b[1], { tex: n1[1], side: "ne", at: -9 }), dot("k3", c[0], c[1], { tex: n2[0], side: "w", at: -9 }), dot("k4", e[0], e[1], { tex: n2[1], side: "ne", at: -9 })] }))
}
/** Three points on a line. The first piece is named above it; the whole of it is an arrow of its own just below, so its name can't be taken for the second piece's. */
const three = (ps: string, first: string, whole: string, n: number): Board => {
  const a: Vec = [0, 0], c: Vec = [8.4, 3], b = between(a, c, 1 / n)
  return typing(field(-1, 9.6, -1.8, 4)({ arrows: [{ id: "l", a, b: c, plain: true, col: GREY, w: 2.2, at: 0, dur: 0.01 }, { id: "f", a, b, tex: first, texAt: 0.2, col: YELLOW, side: 1, w: 3.6, at: 0.3, dur: 1 }, { id: "w", a, b: c, tex: whole, col: CHALK, side: -1, off: -20, w: 3.4, at: 1.3, dur: 1.4 }] }, { bare: "figure", pts: [dot("k1", 0, 0, { tex: ps[0], side: "w", at: -9 }), dot("k2", b[0], b[1], { tex: ps[1], side: "n", at: -9 }), dot("k3", 8.4, 3, { tex: ps[2], side: "ne", at: -9 })] }))
}
const ratio = (id: string, text: string, board: Board, ps: string, n: number): Beat => askBoxes(id, text, board, {
  n: 2, shape: "split", typed: `1\n${n - 1}`, answer: 1, check: (_S, [p, q]) => right2(p, q, n - 1, `${ps[0]}${ps[2]}`, ps.slice(0, 2), ps.slice(1)),
  form: S => row([multiBox(S, 0), op("rc", ":"), multiBox(S, 1)]),
  walk: [{ say: `$${ps[0]}${ps[2]}$ is $${n}$ times $${ps.slice(0, 2)}$. So the whole line is $${n}$ parts, and $${ps.slice(0, 2)}$ is $1$ of them.` }],
})
const small = (m: string, n: string, k: number): Fig => {
  const a: Vec = [2.4, 4.8], b: Vec = [8.4, 1.2]
  return { box: [-1, 9.6, -1, 5.8], at: { O, A: a, B: b, [m]: between(O, a, 1 / k), [n]: between(O, b, 1 / k) }, side: { O: "sw", A: "n", B: "e", [m]: k === 2 ? "w" : "nw", [n]: "s" }, cols: colsOf("ab"), lines: [{ a: "O", b: "A", v: { a: k }, name: `${k}${A}`, head: 0.75, on: [m] }, { a: "O", b: "B", v: { b: k }, name: `${k}${B}`, head: 0.75, on: [n] }, { a: "A", b: "B" }, { a: m, b: n }] }
}
const S1 = small("M", "N", 2), S2_ = small("P", "Q", 3)
const seen = (F: Fig, n: string, k: string) => (S: Scene) => { drop(S, "lt*"); if (S.moves?.road) putAway(S, "road"); also(S, { arrows: both(F, "AB", n) }); later(S, 1.6, S2 => speak(S2, `$${V("AB")}$ is $${k}$ times $${V(n)}$. So $${n}$ is parallel to $AB$.`)) }
const CHECK = checkUp("c", [
  pictured("one vector as a number times another", [`$${V("AB")}=4${A}-2${B}$ and $${V("CD")}=10${A}-5${B}$.`, times("c1", "What number goes in the box?", two("AB", `4${A}-2${B}`, "CD", `10${A}-5${B}`, 2.5), { l: V("CD"), r: V("AB"), top: 5, bot: 2, slips: [{ v: "2/5", say: "$CD$ is the longer one. So the number has to be more than $1$." }, { v: "6/1", say: `That is $10-4$. We want what $4${A}$ is multiplied by.` }], walk: [{ say: `$4$ times what makes $10$? It is $\\tfrac{10}{4}$, and then make it simpler.` }], wait: 3200 })],
    [`$${V("AB")}=4${A}+6${B}$ and $${V("CD")}=6${A}+9${B}$.`, times("c1-like", "One more. What number goes in the box?", two("AB", `4${A}+6${B}`, "CD", `6${A}+9${B}`, 1.5), { l: V("CD"), r: V("AB"), top: 3, bot: 2, slips: [{ v: "2/3", say: "$CD$ is the longer one. So the number has to be more than $1$." }, { v: "2/1", say: `That is $6-4$. We want what $4${A}$ is multiplied by.` }], walk: [{ say: `$4$ times what makes $6$? It is $\\tfrac{6}{4}$, and then make it simpler.` }], wait: 3200 })]),
  pictured("comparing the parts of a line", [`$PQR$ is a straight line.\n$${V("PQ")}=3${A}-${B}$ and $${V("PR")}=12${A}-4${B}$.`, ratio("c2", "What is $PQ:QR$?", three("PQR", `3${A}-${B}`, `12${A}-4${B}`, 4), "PQR", 4)],
    [`$ABC$ is a straight line.\n$${V("AB")}=2${A}+3${B}$ and $${V("AC")}=6${A}+9${B}$.`, ratio("c2-like", "One more. What is $AB:BC$?", three("ABC", `2${A}+3${B}`, `6${A}+9${B}`, 3), "ABC", 3)]),
  pictured("showing that two lines are parallel", [`$${V("OA")}=2${A}$ and $${V("OB")}=2${B}$.\n$M$ is the midpoint of $OA$, and $N$ is the midpoint of $OB$.`, alone("c3", `Find $${V("MN")}$.`, S1, "MN", { b: 1, a: -1 }, ["a", "b"], { slips: [{ v: { b: 2, a: -2 }, say: `That is $${V("AB")}$. Begin at $M$, and end at $N$.` }, { v: { b: 1, a: 1 }, say: "$M$ to $O$ goes against the arrow. So it needs a minus." }], walk: [{ say: "Go from $M$ back to $O$, and then to $N$. Each one is half of a side.", show: light(S1, "MON") }], then: seen(S1, "MN", "2"), wait: 5400 })],
    [`$${V("OA")}=3${A}$ and $${V("OB")}=3${B}$.\n$OP=\\tfrac{1}{3}OA$ and $OQ=\\tfrac{1}{3}OB$.`, alone("c3-like", `One more. Find $${V("PQ")}$.`, S2_, "PQ", { b: 1, a: -1 }, ["a", "b"], { slips: [{ v: { b: 3, a: -3 }, say: `That is $${V("AB")}$. Begin at $P$, and end at $Q$.` }, { v: { b: 1, a: 1 }, say: "$P$ to $O$ goes against the arrow. So it needs a minus." }], walk: [{ say: "Go from $P$ back to $O$, and then to $Q$. Each one is $\\tfrac{1}{3}$ of a side.", show: light(S2_, "POQ") }], then: seen(S2_, "PQ", "3"), wait: 5400 })]),
])

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, a number times a vector is always parallel to it.",
    enter: S => {
      resetBeat(S)
      room(S, false, 0)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "To show two lines are parallel, write one vector as a number times the other.",
          "That number also tells you how many times as long it is.",
          "For a straight line, the two vectors must also have a point in common.",
          "Always find both vectors first, in the same letters.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...PAR, ...LINE, ...ALWAYS, ...EXAM, ...CHECK, ...END]
const PARTS: [string, string][] = [
  ["p-twice", "Parallel vectors"],
  ["l-slide", "One straight line"],
  ["q-drag", "Always true"],
  ["x2-intro", "Exam questions"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
export type { ENode }
void ORANGE
