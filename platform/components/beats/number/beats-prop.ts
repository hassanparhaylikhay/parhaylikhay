/**
 * Proportion (2.8), on the number board.
 *
 * Directly proportional first, from pens and their cost on a double number
 * line (twice the pens, twice the cost), then the table where cost ÷ pens is
 * always 3, so y = 3x, and y = kx with the sign ∝. Inversely proportional
 * from 24 squares in rows (twice the rows, half as many in each row; rows ×
 * each row is always 24), so y = k/x. Then squares, cubes and roots (a
 * square's side doubled makes its area 4 times bigger; a cube of side 2 is 8
 * small cubes), writing the formula from the words on the algebra pad, and
 * brackets and letters.
 *
 * Every question goes the same three steps: the formula with k, the pair
 * you know put in to find k, then the formula used.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w15_11 Q9 (a) p ∝ q table, r = 11, (b) x 2, 10 / y 25, 1 → x², (c) M ∝ L³,
 * L × 2 → 8; w24_22 Q1(c) juice 125 ml $1.50, 175 ml → $2.10 (M1 1.50 ÷ 125
 * × 175); w16_11 Q6 y ∝ 1/x, y = −50 at 3, y at −10 → 15 (B1 k = −150);
 * w18_11 Q3 y ∝ x², 8 at 4, y at 3 → 4.5 (B1 k = ½); w20_11 Q5 y ∝ x³, 4 at
 * 2, y at 3 → 13½ (B1 k = ½); w23_11 Q17 y ∝ √x, 2 at 16, y at 25 → 5/2;
 * s17_12 Q12 y ∝ 1/x² table → y = 12/x², p = ±½; s24_11 Q18 p ∝ q² table
 * → a = 147, b = ±4; s22_11 Q21 y ∝ 1/(x + 1)², 2 at 3, y at 9 → 0.32;
 * w25_22 Q20 y ∝ 1/(x − 3)², 4 at 7, y at −2 → 2.56 (M1 formula, M1 put
 * in −2, A1); w24_11 Q19 x ∝ 1/√y, 2 at 16, x = 32 → y = 1/16 (B1 k = 8);
 * w19_11 Q7 y ∝ x, x = 4 at y = t, x at y = 2 → 8/t (B1 k = t/4); w19_12
 * Q10 y ∝ 1/x, x = 2 at y = t, y at 3 → 2t/3 (B1 k = 2t).
 *
 * Colours: x values blue, y values pink, k yellow, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import { type Scene, type SRow, type SHop, BLUE, YELLOW, PINK, GREEN, QUIET, resetBeat, later, say, c, dline, tiles, seq, cubes } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, askAlg, stack, inQuestion, qIntro, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const pic = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, false, eq) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
/** Lines written one after another (room for all of them kept from the start). */
function cascade(S: Scene, id: string, rs: ENode[], at = 1.4, gap = 1.6) {
  S.vals.cn = 1
  S.eqFn = S2 => lines(id, ...rs.map((r, i) => (i < (S2.vals.cn ?? 1) ? r : row([atom(`${id}g${i}`, "\\phantom{x}")]))))
  rs.slice(1).forEach((_, i) => later(S, at + i * gap, S2 => { S2.vals.cn = i + 2; eqSlow(S2.eq, 1.6, 0.3) }))
  look(S, ["eq"])
}
/** Working that is just there (no cascade). */
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const F = (id: string, t: string, b: string): ENode => frac(id, atom(`${id}t`, t), atom(`${id}b`, b))
const X = (t: string | number) => c(BLUE, String(t))
const Y = (t: string | number) => c(PINK, String(t))
const K = (t: string | number) => c(YELLOW, String(t))
const G = (t: string | number) => c(GREEN, String(t))
const words = (t: string) => `\\text{${t}}`
/** A line `left = right` from two strings. */
const eqn = (id: string, l: string, r: string, o: { lcol?: string; rcol?: string } = {}) => row([atom(`${id}l`, l, { col: o.lcol }), op(`${id}e`, "="), atom(`${id}r`, r, { col: o.rcol })])
/** `name = [box]` under the working so far. */
const boxLine = (name: string) => (_S: Scene, box: ENode) => row([atom("qn", name), op("qe", "="), box])

// the pad for a formula: k and the letter, powers, ÷ for a fraction, √ for a root
const FOPS = ["xⁿ", "÷", "sqrt"]
const PAD_NOTE = "Press $\\square^n$ to go up into a power, and press it again to come back down."

type R = Omit<SRow, "t0"> & { at?: number }
type H = Omit<SHop, "t0"> & { at?: number }
/** A table drawn as rows in columns, with ×2 hops over and under them. */
const table = (rows: R[], hopsL: H[] = [], ring: string[] = []) => (S: Scene) => { seq(S, { rows, hops: hopsL, cols: Math.max(...rows.map(r => r.cells.length)), ring }) }
const trow = (id: string, label: string, cells: (string | number | null)[], col: string, o: { at?: number; lit?: number[] } = {}): R =>
  ({ id, label, cells: cells.map(v => (v === null ? null : String(v))), col, ...o })
const hopsOn = (rowId: string, k: number, tex: string, o: { col?: string; at?: number; below?: boolean } = {}): H[] =>
  Array.from({ length: k }, (_, i) => ({ row: rowId, i, tex, col: o.col ?? YELLOW, below: o.below, at: (o.at ?? 0.3) + i * 0.4 }))

// ── 1. Directly proportional ─────────────────────────────────────────────

type Pair = { id: string; b: number; aTex: string; bTex: string; ask?: "a" | "b"; pulse?: boolean }
const pens = (pairs: Pair[], hopsIn: { from: string; to: string; tex: string }[] = []) => (S: Scene) => { dline(S, { aName: "pens", bName: "dollars", bMax: 14, pairs, hops: hopsIn }) }
const P1: Pair = { id: "p1", b: 3, aTex: "1", bTex: "3" }
const P2: Pair = { id: "p2", b: 6, aTex: "2", bTex: "6" }
const P4: Pair = { id: "p4", b: 12, aTex: "4", bTex: "12" }
const H12 = { from: "p1", to: "p2", tex: "\\times 2" }
const H24 = { from: "p2", to: "p4", tex: "\\times 2" }
const penTable = (o: { per?: number; xy?: boolean; ring?: boolean } = {}) => table([
  trow("x", o.xy ? "$x$" : "pens", [1, 2, 4], BLUE),
  trow("y", o.xy ? "$y$" : "dollars", [3, 6, 12], PINK),
  ...(o.per ? [trow("k", o.xy ? "$y \\div x$" : "per pen", [3, 3, 3].map((v, i) => (i < (o.per ?? 0) ? v : null)), YELLOW)] : []),
], [], o.ring ? ["k:0", "k:1", "k:2"] : [])
/** "y = 12 when x = 4" */
const given = (y: string | number, x: string | number) => row([atom("gy", `${Y("y")} = ${Y(y)}`), atom("gw", `\\;${words("when")}\\;`), atom("gx", `${X("x")} = ${X(x)}`)])
const pair1 = () => given(12, 4)

const DIRECT: Beat[] = [
  watch("dp-one", "One pen costs $\\text{\\textdollar}3$.", S => { pic(S, 0); pens([P1])(S) }, 4),
  watch("dp-two", "Two pens cost $\\text{\\textdollar}6$. Twice the pens, twice the cost.", S => { pic(S, 0); pens([P1, P2], [H12])(S) }, 5.4),
  ask("dp-four", "How much do four pens cost?", S => { keys(S, 2.4); pens([P1, P2, { ...P4, ask: "b" }], [H12, H24])(S) }, {
    answer: 12, calc: true,
    form: (_S, box) => row([atom("ql", words("4 pens")), op("qe", "="), atom("qd", "\\text{\\textdollar}"), box]),
    slips: [
      { v: "8", say: "Four pens is twice two pens. So it costs twice $\\text{\\textdollar}6$." },
      { v: "9", say: "That is three pens. Four pens is twice two pens." },
      { v: "24", say: "Four pens is twice two pens, so twice $\\text{\\textdollar}6$, not four times." },
    ],
    walk: [
      { say: "Four pens is twice two pens.", show: pens([P1, P2, { ...P4, ask: "b", pulse: true }], [H12, H24]) },
      { say: "So the cost is twice $\\text{\\textdollar}6$ too." },
    ],
  }),
  watch("dp-double", "When the pens double, the cost doubles too.", S => { pic(S, 0); pens([P1, P2, P4], [H12, H24])(S) }, 4.4),
  watch("dp-name", "So the cost is *directly proportional* to the number of pens.", S => { pic(S, 0); pens([P1, P2, P4], [H12, H24])(S) }, 5),
  watch("dp-zero", "$0$ pens cost $\\text{\\textdollar}0$, so both lines start at $0$.", S => { pic(S, 0); pens([P1, P2, P4], [H12, H24])(S) }, 4.6),
  watch("dp-table", "Here are the same pens and costs in a table.", S => { pic(S, 0); penTable()(S) }, 4.4),
  watch("dp-per", "Divide each cost by its number of pens. That is the cost per pen.", S => {
    pic(S, 0); penTable({ per: 1 })(S); later(S, 1.6, penTable({ per: 2 }))
  }, 6),
  ask("dp-per4", "What is the cost per pen when $4$ pens cost $\\text{\\textdollar}12$?", S => { keys(S, 2.4); penTable({ per: 2 })(S) }, {
    answer: 3, calc: true,
    form: (_S, box) => row([atom("ql", words("per pen")), op("qe", "="), atom("qd", "\\text{\\textdollar}"), box]),
    slips: [{ v: "48", say: "Per pen means divide the cost by the pens. $12 \\div 4$." }, { v: "8", say: "Per pen means divide, not take away." }],
    walk: [{ say: "$\\text{\\textdollar}12$ shared between $4$ pens.", show: penTable({ per: 2 }) }, { say: "How many $4$s make $12$?" }],
    then: penTable({ per: 3 }),
  }),
  watch("dp-always", "It is always $3$. The cost is always $3$ times the pens.", S => { pic(S, 2.4); penTable({ per: 3, ring: true })(S); show(() => row([atom("a", words("cost")), op("e", "="), atom("b", `${K(3)} \\times ${words("pens")}`)]))(S) }, 5.4),
  watch("dp-letters", "Call the pens $x$ and the cost $y$. Then $y = 3x$.", S => {
    pic(S, 2.4); penTable({ per: 3, xy: true })(S); show(() => eqn("f", Y("y"), `${K(3)}${X("x")}`))(S)
  }, 5.4),
  watch("dp-k", "For every direct proportion, $y \\div x$ stays the same. That number is called $k$.", S => {
    pic(S, 2.4); penTable({ per: 3, xy: true, ring: true })(S); show(() => eqn("f", Y("y"), `${K("k")}${X("x")}`))(S)
  }, 6),
  watch("dp-kx", "So a direct proportion is always $y = kx$. Here $k$ is $3$.", S => { alone(S); show(() => eqn("f", Y("y"), `${K("k")}${X("x")}`))(S) }, 5),
  watch("dp-sign", "The sign $\\propto$ is short for \"is proportional to\".", S => { alone(S); show(() => row([atom("a", Y("y")), op("p", "\\propto"), atom("b", X("x"))]))(S) }, 5),
  watch("dp-means", "So $y \\propto x$ means $y = kx$.", S => {
    alone(S); cascade(S, "w", [row([atom("a", Y("y")), op("p", "\\propto"), atom("b", X("x"))]), eqn("f", Y("y"), `${K("k")}${X("x")}`)], 1.4)
  }, 4.6),
  // finding k from one pair
  watch("dk-ex", "Here is an example. $y \\propto x$, and $y = 12$ when $x = 4$.", S => { alone(S); show(() => lines("w", row([atom("a", Y("y")), op("p", "\\propto"), atom("b", X("x"))]), pair1()))(S) }, 5.4),
  watch("dk-write", "Start with the formula, $y = kx$.", S => {
    alone(S); cascade(S, "w", [pair1(), eqn("f", Y("y"), `${K("k")}${X("x")}`)], 1.2)
  }, 4.4),
  watch("dk-put", "Put in $x = 4$ and $y = 12$.", S => {
    alone(S); cascade(S, "w", [pair1(), eqn("f", Y("y"), `${K("k")}${X("x")}`), eqn("s", Y(12), `${K("k")} \\times ${X(4)}`)], 0.9)
  }, 5),
  ask("dk-k", "What is $k$?", S => { keys(S) }, {
    answer: 3, calc: true, dec: true,
    above: () => eqn("s", Y(12), `${K("k")} \\times ${X(4)}`),
    form: boxLine(K("k")),
    slips: [
      { v: "48", say: "$k$ is multiplied by $4$. Divide $12$ by $4$ to undo it." },
      { v: "8", say: "$k$ is multiplied by $4$, not added to $4$. Divide." },
      { v: "0.3333333333333333", say: "Divide $12$ by $4$, not $4$ by $12$." },
    ],
    walk: [{ say: "$k$ is multiplied by $4$.", show: lit("sr") }, { say: "Divide $12$ by $4$ to undo it." }],
  }),
  watch("dk-rule", "So $y = 3x$. This formula works for every pair.", S => {
    alone(S); show(() => lines("w", eqn("f", Y("y"), `${K("k")}${X("x")}`), eqn("g", Y("y"), `${G(3)}${X("x")}`)))(S)
  }, 4.6),
  ask("dk-use", "Use it. Find $y$ when $x = 10$.", S => { keys(S) }, {
    answer: 30, calc: true,
    above: () => eqn("g", Y("y"), `3${X("x")}`),
    form: boxLine(Y("y")),
    slips: [{ v: "13", say: "$3x$ means $3 \\times x$, not $3 + x$." }, { v: "310", say: "$3x$ means $3 \\times 10$." }],
    walk: [{ say: "$3x$ means $3 \\times x$.", show: lit("gr") }, { say: "Here $x$ is $10$." }],
  }),
  ask("dk-back", "Now find $x$ when $y = 21$.", S => { keys(S) }, {
    answer: 7, calc: true,
    above: () => lines("ab", eqn("g", Y("y"), `3${X("x")}`), eqn("h", Y(21), `3${X("x")}`)),
    form: boxLine(X("x")),
    slips: [{ v: "63", say: "$x$ is multiplied by $3$. Divide $21$ by $3$." }, { v: "18", say: "$3x$ is $3 \\times x$. Divide $21$ by $3$." }],
    walk: [{ say: "Put in $y = 21$.", show: lit("hl") }, { say: "$x$ is multiplied by $3$. Divide to undo it.", show: lit("hr") }],
  }),
  // w15_11 Q9(a)
  ...inQuestion("9 (a) Given that $p$ is directly proportional to $q$, find the value of $r$.", [
    qIntro("x1-intro", S => { pic(S, 0); table([trow("p", "$p$", [27, 33], PINK), trow("q", "$q$", [9, "r"], BLUE)])(S) }),
    watch("x1-form", "$p$ is directly proportional to $q$, so $p = kq$.", S => {
      pic(S, 2.4); table([trow("p", "$p$", [27, 33], PINK), trow("q", "$q$", [9, "r"], BLUE)])(S); show(() => eqn("f", Y("p"), `${K("k")}${X("q")}`))(S)
    }, 4.8),
    ask("x1-k", "Use the pair you know. What is $k$?", S => {
      keys(S, 2.6); table([trow("p", "$p$", [27, 33], PINK, { lit: [0] }), trow("q", "$q$", [9, "r"], BLUE, { lit: [0] })])(S)
    }, {
      answer: 3, calc: true, dec: true,
      above: () => eqn("s", Y(27), `${K("k")} \\times ${X(9)}`),
      form: boxLine(K("k")),
      slips: [{ v: "243", say: "$k$ is multiplied by $9$. Divide $27$ by $9$." }, { v: "0.3333333333333333", say: "Divide $27$ by $9$, not $9$ by $27$." }],
      walk: [{ say: "Put in $p = 27$ and $q = 9$.", show: lit("sl", "sr") }, { say: "$k$ is multiplied by $9$. Divide to undo it." }],
    }),
    ask("x1-r", "So $p = 3q$. Put in $p = 33$. What is $r$?", S => {
      keys(S, 2.6); table([trow("p", "$p$", [27, 33], PINK, { lit: [1] }), trow("q", "$q$", [9, "r"], BLUE, { lit: [1] })])(S)
    }, {
      answer: 11, calc: true,
      above: () => lines("ab", eqn("g", Y("p"), `3${X("q")}`), eqn("h", Y(33), `3${X("r")}`)),
      form: boxLine(X("r")),
      slips: [{ v: "99", say: "$r$ is multiplied by $3$. Divide $33$ by $3$." }, { v: "30", say: "$3r$ means $3 \\times r$. Divide $33$ by $3$." }],
      walk: [{ say: "$33 = 3r$.", show: lit("hl", "hr") }, { say: "$r$ is multiplied by $3$. Divide to undo it." }],
    }),
  ]),
  // w24_22 Q1(c)
  ...inQuestion("(c) The cost of a fruit drink is directly proportional to the amount of juice it contains.\nA fruit drink containing $125$ ml of juice costs $\\text{\\textdollar}1.50$.\nCalculate the cost of a fruit drink containing $175$ ml of juice.", [
    qIntro("x2-intro", S => { pic(S, 0) }, { after: 6 }),
    watch("x2-form", "Call the cost $c$ and the juice $j$. Then $c = kj$.", S => { alone(S); show(() => eqn("f", Y("c"), `${K("k")}${X("j")}`))(S) }, 5),
    ask("x2-k", "Put in the drink you know. What is $k$? Use your calculator.", S => { keys(S) }, {
      answer: 0.012, calc: true, dec: true,
      above: () => eqn("s", Y("1.50"), `${K("k")} \\times ${X(125)}`),
      form: boxLine(K("k")),
      slips: [
        { v: "83.33333333333333", say: "Divide the cost by the juice, $1.50 \\div 125$, not the other way." },
        { v: "187.5", say: "$k$ is multiplied by $125$. Divide $1.50$ by $125$." },
      ],
      walk: [{ say: "Put in $c = 1.50$ and $j = 125$.", show: lit("sl", "sr") }, { say: "$k$ is multiplied by $125$. Divide to undo it." }],
    }),
    watch("x2-mean", "So each ml of juice costs $\\text{\\textdollar}0.012$.", S => { alone(S); show(() => eqn("g", Y("c"), `${G("0.012")}${X("j")}`))(S) }, 4.6),
    ask("x2-cost", "What does the drink with $175$ ml cost?", S => { keys(S) }, {
      answer: 2.1, calc: true, dec: true, dp: 2,
      above: () => eqn("g", Y("c"), `0.012${X("j")}`),
      form: (_S, box) => row([atom("qn", Y("c")), op("qe", "="), atom("qd", "\\text{\\textdollar}"), box]),
      slips: [
        { v: "14583.333333333334", say: "$0.012j$ means $0.012 \\times j$. Multiply." },
        { v: "0.6", say: "That is the cost of the extra $50$ ml only. Use all $175$ ml." },
      ],
      walk: [{ say: "$0.012j$ means $0.012 \\times j$.", show: lit("gr") }, { say: "Here $j$ is $175$." }],
    }),
    watch("x2-mark", "The cost is $\\text{\\textdollar}2.10$. Writing $1.50 \\div 125 \\times 175$ earns the method mark.", S => {
      alone(S); show(() => eqn("r", `1.50 \\div 125 \\times 175`, G("2.10")))(S)
    }, 6),
  ]),
]

// ── 2. Inversely proportional ────────────────────────────────────────────

const rowsOf = (S: Scene, r: number, o: { drag?: boolean; keys?: boolean; eq?: number } = {}) => {
  resetBeat(S); room(S, !!o.keys, o.eq ?? 0, o.keys ? 3 : undefined)
  return tiles(S, 24, r, { maxRows: 8, minRows: 2, anchor: o.drag ? "top" : "mid", sides: true, drag: o.drag })
}
const invTable = (o: { prod?: number; xy?: boolean } = {}) => table([
  trow("x", o.xy ? "$x$" : "rows", [2, 4, 8], BLUE),
  trow("y", o.xy ? "$y$" : "in a row", [12, 6, 3], PINK),
  ...(o.prod ? [trow("k", o.xy ? "$x \\times y$" : "squares", [24, 24, 24].map((v, i) => (i < (o.prod ?? 0) ? v : null)), YELLOW)] : []),
], [...hopsOn("x", 2, "\\times 2"), ...hopsOn("y", 2, "\\div 2", { col: PINK, below: true, at: 1 })])
const pairInv = () => given(8, 3)
const kOver = (x: string) => F("fr", K("k"), x)

const INVERSE: Beat[] = [
  watch("ip-24", "Here are $24$ squares in $2$ equal rows.", S => { rowsOf(S, 2) }, 4.4),
  {
    id: "ip-pull",
    say: "Pull the handle down to make $4$ equal rows.",
    enter: S => {
      rowsOf(S, 2, { drag: true })
      S.onTiles = (S2, r, ended) => { if (ended && r !== 4) say(S2, r < 4 ? "Pull it a little further down." : `That's $${r}$ rows. Push it back up to $4$.`, "calm", 3) }
      look(S)
    },
    done: S => S.tiles?.rows === 4 && S.drag?.kind !== "tiles",
    advanceAfter: 2000,
  },
  watch("ip-six", "Twice the rows, and each row has $6$, half as many.", S => { rowsOf(S, 4) }, 4.6),
  ask("ip-8", "Now make it $8$ rows. How many squares are in each row?", S => { rowsOf(S, 4, { keys: true, eq: 2.2 }) }, {
    answer: 3, calc: true,
    form: (_S, box) => row([atom("ql", words("each row")), op("qe", "="), box]),
    slips: [
      { v: "12", say: "Twice the rows means fewer in each row, not more." },
      { v: "6", say: "With $8$ rows the squares spread out more. Each row has fewer." },
      { v: "48", say: "There are still $24$ squares. $8$ rows of what make $24$?" },
    ],
    walk: [{ say: "There are still $24$ squares.", show: S => { tiles(S, 24, 4, { maxRows: 8, minRows: 2, anchor: "mid", sides: true }) } }, { say: "$8$ rows of what make $24$?" }],
    then: S => { tiles(S, 24, 8, { maxRows: 8, minRows: 2, anchor: "mid", sides: true }) },
    wait: 4200,
  }),
  watch("ip-table", "Here they are in a table.", S => { pic(S, 0); invTable()(S) }, 4.4),
  watch("ip-half", "Double the rows, and each row halves.", S => { pic(S, 0); invTable()(S) }, 4.6),
  watch("ip-name", "So the number in a row is *inversely proportional* to the number of rows.", S => { pic(S, 0); invTable()(S) }, 5.4),
  watch("ip-prod", "Multiply each pair. It is always the $24$ squares.", S => {
    pic(S, 0); invTable({ prod: 1 })(S); later(S, 1.2, invTable({ prod: 2 })); later(S, 2.2, invTable({ prod: 3 }))
  }, 6),
  watch("ip-xy", "Call the number of rows $x$, and the number in each row $y$. Then $xy = 24$.", S => {
    pic(S, 2.4); invTable({ prod: 3, xy: true })(S); show(() => eqn("f", `${X("x")}${Y("y")}`, K(24)))(S)
  }, 5.2),
  watch("ip-div", "Divide by $x$, and $y = \\frac{24}{x}$.", S => {
    pic(S, 2.8); invTable({ prod: 3, xy: true })(S); cascade(S, "w", [eqn("f", `${X("x")}${Y("y")}`, K(24)), row([atom("gl", Y("y")), op("ge", "="), F("fr", K(24), X("x"))])], 1.2)
  }, 5),
  watch("ip-k", "For every inverse proportion, $y = \\frac{k}{x}$. The $x$ goes on the bottom.", S => {
    alone(S); show(() => row([atom("gl", Y("y")), op("ge", "="), kOver(X("x"))]))(S)
  }, 5.4),
  watch("ip-sign", "With the sign, it is written $y \\propto \\frac{1}{x}$.", S => {
    alone(S); show(() => lines("w", row([atom("a", Y("y")), op("p", "\\propto"), F("o", "1", X("x"))]), row([atom("gl", Y("y")), op("ge", "="), kOver(X("x"))])))(S)
  }, 5),
  watch("ik-ex", "Here $y$ is inversely proportional to $x$, and $y = 8$ when $x = 3$.", S => { alone(S); show(() => pairInv())(S) }, 5.4),
  watch("ik-put", "Write $y = \\frac{k}{x}$, then put in $x = 3$ and $y = 8$.", S => {
    alone(S); cascade(S, "w", [pairInv(), row([atom("gl", Y("y")), op("ge", "="), kOver(X("x"))]), row([atom("sl", Y(8)), op("se", "="), F("sr", K("k"), X(3))])], 1.2)
  }, 5.6),
  ask("ik-k", "What is $k$?", S => { keys(S) }, {
    answer: 24, calc: true, dec: true,
    above: () => row([atom("sl", Y(8)), op("se", "="), F("sr", K("k"), X(3))]),
    form: boxLine(K("k")),
    slips: [
      { v: "2.6666666666666665", say: "$k$ is divided by $3$. Multiply $8$ by $3$ to undo it." },
      { v: "11", say: "$k$ is divided by $3$. Multiply $8$ by $3$." },
      { v: "5", say: "$k$ is divided by $3$. Multiply $8$ by $3$." },
    ],
    walk: [{ say: "$k$ is divided by $3$.", show: lit("sr") }, { say: "Multiply $8$ by $3$ to undo it." }],
  }),
  ask("ik-use", "So $y = \\frac{24}{x}$. Find $y$ when $x = 6$.", S => { keys(S) }, {
    answer: 4, calc: true,
    above: () => row([atom("gl", Y("y")), op("ge", "="), F("g", "24", X("x"))]),
    form: boxLine(Y("y")),
    slips: [
      { v: "144", say: "$\\frac{24}{x}$ means $24 \\div x$." },
      { v: "16", say: "This is inverse. $x$ doubled from $3$ to $6$, so $y$ halves." },
    ],
    walk: [{ say: "$\\frac{24}{x}$ means $24 \\div x$.", show: lit("g") }, { say: "Here $x$ is $6$." }],
  }),
  // w16_11 Q6
  ...inQuestion("6 $y$ is inversely proportional to $x$.\nGiven that $y = -50$ when $x = 3$, find $y$ when $x = -10$.", [
    qIntro("x3-intro", S => { alone(S) }),
    watch("x3-form", "$y$ is inversely proportional to $x$, so $y = \\frac{k}{x}$.", S => { alone(S); show(() => row([atom("gl", Y("y")), op("ge", "="), kOver(X("x"))]))(S) }, 4.4),
    ask("x3-k", "Put in $x = 3$ and $y = -50$. What is $k$?", S => { keys(S) }, {
      answer: -150, calc: true, neg: true,
      above: () => row([atom("sl", Y(-50)), op("se", "="), F("sr", K("k"), X(3))]),
      form: boxLine(K("k")),
      slips: [
        { v: "150", say: "$-50 \\times 3$ is negative." },
        { v: "−16.666666666666668", say: "$k$ is divided by $3$. Multiply $-50$ by $3$." },
      ],
      walk: [{ say: "$k$ is divided by $3$.", show: lit("sr") }, { say: "Multiply $-50$ by $3$. Keep the minus." }],
    }),
    watch("x3-mark", "Finding $k = -150$ earns one mark on its own.", S => { alone(S); show(() => row([atom("gl", Y("y")), op("ge", "="), F("g", G(-150), X("x"))]))(S) }, 4.6),
    ask("x3-y", "Now find $y$ when $x = -10$.", S => { keys(S) }, {
      answer: 15, calc: true, neg: true,
      above: () => row([atom("gl", Y("y")), op("ge", "="), F("g", "-150", X("x"))]),
      form: boxLine(Y("y")),
      slips: [
        { v: "−15", say: "A negative divided by a negative is positive." },
        { v: "1500", say: "$\\frac{-150}{x}$ means $-150 \\div x$." },
      ],
      walk: [{ say: "Put in $x = -10$.", show: lit("g") }, { say: "Both are negative. What sign does the answer have?" }],
    }),
  ]),
]

// ── 3. Squares, cubes and roots ──────────────────────────────────────────

const sqTiles = (S: Scene, n: number, o: { keys?: boolean; eq?: number; blocks?: boolean } = {}) => {
  resetBeat(S); room(S, !!o.keys, o.eq ?? 0, o.keys ? 3 : undefined)
  return sqPic(S, n, !!o.blocks)
}
/** The squares alone (for a Show me how step or a `then`: no reset). */
const sqPic = (S: Scene, n: number, withBlocks: boolean) => {
  const blocks = withBlocks && n === 4 ? [0, 1].flatMap(r => [0, 1].map(cc => ({ c0: cc * 2, c1: cc * 2 + 2, r0: r * 2, r1: r * 2 + 2, col: YELLOW, label: "4" }))) : []
  return tiles(S, n * n, n, { maxRows: 4, minRows: 4, anchor: "mid", sides: true, blocks, cap: 44 })
}
const sqTable = (o: { x2?: boolean; k?: number; xy?: boolean } = {}) => table([
  trow("x", "$x$", [1, 2, 4], BLUE),
  ...(o.x2 ? [trow("s", "$x^2$", [1, 4, 16], BLUE)] : []),
  trow("y", "$y$", [3, 12, 48], PINK),
  ...(o.k ? [trow("k", "$y \\div x^2$", [3, 3, 3].map((v, i) => (i < (o.k ?? 0) ? v : null)), YELLOW)] : []),
], o.x2 ? [] : [...hopsOn("x", 2, "\\times 2"), ...hopsOn("y", 2, "\\times 4", { col: PINK, below: true, at: 1 })])
const cubeB = (S: Scene, side: number, o: { keys?: boolean } = {}) => { resetBeat(S); room(S, !!o.keys, o.keys ? 2.4 : 0, o.keys ? 3 : undefined); cubes(S, side, side ** 3, { big: true, labs: true }) }
const yk = (rhs: string) => eqn("f", Y("y"), rhs)
const yOver = (id: string, top: string, bot: string) => row([atom(`${id}l`, Y("y")), op(`${id}e`, "="), F(`${id}r`, top, bot)])

const POWERS: Beat[] = [
  watch("sq-2", "A square with side $2$ has an area of $4$.", S => { sqTiles(S, 2) }, 4.4),
  ask("sq-4", "Double its side to $4$. How many times bigger is the area?", S => { sqTiles(S, 4, { keys: true, eq: 2.2 }) }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("ql", words("times bigger")), op("qe", "="), box]),
    slips: [
      { v: "2", say: "Count the squares. The area went from $4$ to $16$." },
      { v: "12", say: "That is how many more. How many times bigger is $16$ than $4$?" },
    ],
    walk: [{ say: "Look for the old square inside the new one.", show: S => { sqPic(S, 4, true) } }, { say: "How many of them fit?" }],
    then: S => { sqPic(S, 4, true) },
    wait: 4000,
  }),
  watch("sq-why", "The side doubled, so the area is $2^2 = 4$ times bigger.", S => { sqTiles(S, 4, { blocks: true }); room(S, false, 2.2); show(() => row([atom("a", "2^2"), op("e", "="), atom("b", G(4))]))(S) }, 5),
  watch("sq-name", "The area is proportional to the *square* of the side.", S => { sqTiles(S, 4, { blocks: true }) }, 4.6),
  watch("sq-table", "Here $y$ is directly proportional to the square of $x$. When $x$ doubles, $y$ is $4$ times bigger.", S => { pic(S, 0); sqTable()(S) }, 6.4),
  watch("sq-x2", "So square each $x$ first.", S => { pic(S, 0); sqTable({ x2: true })(S) }, 4.4),
  watch("sq-div", "Now divide each $y$ by its $x^2$. It is always $3$.", S => {
    pic(S, 0); sqTable({ x2: true, k: 1 })(S); later(S, 1.2, sqTable({ x2: true, k: 2 })); later(S, 2.2, sqTable({ x2: true, k: 3 }))
  }, 6),
  watch("sq-k", "So $y = 3x^2$. Any square proportion is $y = kx^2$.", S => {
    pic(S, 2.4); sqTable({ x2: true, k: 3 })(S); cascade(S, "w", [yk(`${K(3)}${X("x")}^2`), eqn("g", Y("y"), `${K("k")}${X("x")}^2`)], 1.8)
  }, 6),
  // w18_11 Q3
  ...inQuestion("3 $y$ is directly proportional to the square of $x$.\nGiven that $y = 8$ when $x = 4$, find $y$ when $x = 3$.", [
    qIntro("x4-intro", S => { alone(S) }),
    watch("x4-form", "Write the formula first, $y = kx^2$.", S => { alone(S); show(() => yk(`${K("k")}${X("x")}^2`))(S) }, 4.4),
    ask("x4-k", "Put in $x = 4$ and $y = 8$. What is $k$?", S => { keys(S) }, {
      answer: 0.5, calc: true, dec: true,
      above: () => eqn("s", Y(8), `${K("k")} \\times ${X(4)}^2`),
      form: boxLine(K("k")),
      slips: [
        { v: "2", say: "$4^2$ is $16$, so $k \\times 16 = 8$. Divide $8$ by $16$." },
        { v: "128", say: "$k$ is multiplied by $16$. Divide $8$ by $16$." },
        { v: "0.125", say: "Square the $4$ first. $4^2$ is $16$." },
      ],
      walk: [{ say: "$4^2$ is $16$, so $k$ is multiplied by $16$.", show: lit("sr") }, { say: "Divide $8$ by $16$ to undo it." }],
    }),
    watch("x4-mark", "So $k = \\frac{1}{2}$. Finding $k$ earns one mark on its own.", S => { alone(S); show(() => yk(`${G("\\tfrac{1}{2}")}${X("x")}^2`))(S) }, 5),
    ask("x4-y", "Now find $y$ when $x = 3$.", S => { keys(S) }, {
      answer: 4.5, calc: true, dec: true,
      above: () => yk(`\\tfrac{1}{2}${X("x")}^2`),
      form: boxLine(Y("y")),
      slips: [
        { v: "1.5", say: "Square the $3$ first. $3^2$ is $9$." },
        { v: "2.25", say: "Only $x$ is squared. It is $\\frac{1}{2} \\times 9$." },
        { v: "18", say: "$k$ is $\\frac{1}{2}$. Half of $9$." },
      ],
      walk: [{ say: "Square the $3$ first.", show: lit("fr") }, { say: "Then take half of it." }],
    }),
  ]),
  // cubes
  watch("cu-1", "Here is a cube with side $1$.", S => { cubeB(S, 1) }, 3.6),
  watch("cu-2", "Double the side to $2$, and it holds $8$ small cubes.", S => { cubeB(S, 2) }, 5),
  watch("cu-why", "The side doubled, so the volume is $2^3 = 8$ times bigger.", S => { cubeB(S, 2); room(S, false, 2.2); show(() => row([atom("a", "2^3"), op("e", "="), atom("b", G(8))]))(S) }, 5),
  watch("cu-name", "The volume is proportional to the *cube* of the side. That is $y = kx^3$.", S => { cubeB(S, 2); room(S, false, 2.2); show(() => yk(`${K("k")}${X("x")}^3`))(S) }, 5.6),
  // w15_11 Q9(c)
  ...inQuestion("(c) $M$ is directly proportional to $L^3$.\nHow many times larger is $M$ when $L$ is multiplied by $2$?", [
    qIntro("x5-intro", S => { alone(S) }),
    ask("x5-ask", "How many times larger is $M$?", S => { keys(S, 2.4) }, {
      answer: 8, calc: true,
      form: (_S, box) => row([atom("ql", words("times larger")), op("qe", "="), box]),
      slips: [
        { v: "2", say: "$M$ goes with $L^3$, not $L$. Cube the $2$." },
        { v: "6", say: "$2^3$ is $2 \\times 2 \\times 2$, not $2 \\times 3$." },
        { v: "4", say: "That is $2^2$. $M$ goes with the cube, $2^3$." },
      ],
      walk: [
        { say: "A cube with side $1$ grows to side $2$.", show: S => { cubes(S, 2, 8, { big: true, labs: true }) } },
        { say: "$M$ goes with $L^3$, so cube the $2$." },
      ],
    }),
  ]),
  // w20_11 Q5
  ...inQuestion("5 $y$ is directly proportional to the cube of $x$.\nWhen $x = 2$, $y = 4$.\nFind $y$ when $x = 3$.", [
    qIntro("x6-intro", S => { alone(S) }),
    ask("x6-k", "Write $y = kx^3$ and put in $x = 2$ and $y = 4$. What is $k$?", S => { keys(S) }, {
      answer: 0.5, calc: true, dec: true,
      above: () => lines("ab", yk(`${K("k")}${X("x")}^3`), eqn("s", Y(4), `${K("k")} \\times ${X(2)}^3`)),
      form: boxLine(K("k")),
      slips: [
        { v: "2", say: "$2^3$ is $8$, so $k \\times 8 = 4$. Divide $4$ by $8$." },
        { v: "0.6666666666666666", say: "$2^3$ is $2 \\times 2 \\times 2 = 8$." },
        { v: "32", say: "$k$ is multiplied by $8$. Divide $4$ by $8$." },
      ],
      walk: [{ say: "$2^3$ is $8$, so $k$ is multiplied by $8$.", show: lit("sr") }, { say: "Divide $4$ by $8$." }],
    }),
    ask("x6-y", "So $y = \\frac{1}{2}x^3$. Find $y$ when $x = 3$.", S => { keys(S) }, {
      answer: 13.5, calc: true, dec: true,
      above: () => yk(`\\tfrac{1}{2}${X("x")}^3`),
      form: boxLine(Y("y")),
      slips: [
        { v: "4.5", say: "That is $\\frac{1}{2} \\times 3^2$. Cube the $3$: $3^3 = 27$." },
        { v: "1.5", say: "Cube the $3$ first. $3^3 = 27$." },
        { v: "54", say: "$k$ is $\\frac{1}{2}$. Half of $27$." },
      ],
      walk: [{ say: "Cube the $3$ first.", show: lit("fr") }, { say: "Then take half of it." }],
    }),
  ]),
  // roots
  watch("rt-name", "$y$ is directly proportional to the *square root* of $x$. That is $y = k\\sqrt{x}$.", S => { alone(S); show(() => yk(`${K("k")}\\sqrt{${X("x")}}`))(S) }, 5.6),
  ...inQuestion("17 $y$ is directly proportional to the square root of $x$.\nWhen $x = 16$, $y = 2$.\nFind $y$ when $x = 25$.", [
    qIntro("x7-intro", S => { alone(S) }),
    ask("x7-k", "Put in $x = 16$ and $y = 2$. What is $k$?", S => { keys(S) }, {
      answer: 0.5, calc: true, dec: true,
      above: () => lines("ab", yk(`${K("k")}\\sqrt{${X("x")}}`), eqn("s", Y(2), `${K("k")}\\sqrt{${X(16)}}`)),
      form: boxLine(K("k")),
      slips: [
        { v: "0.125", say: "Take the square root first. $\\sqrt{16}$ is $4$." },
        { v: "2", say: "$\\sqrt{16}$ is $4$, so $k \\times 4 = 2$. Divide $2$ by $4$." },
        { v: "8", say: "$k$ is multiplied by $4$. Divide $2$ by $4$." },
      ],
      walk: [{ say: "$\\sqrt{16}$ is $4$, so $k$ is multiplied by $4$.", show: lit("sr") }, { say: "Divide $2$ by $4$." }],
    }),
    ask("x7-y", "So $y = \\frac{1}{2}\\sqrt{x}$. Find $y$ when $x = 25$.", S => { keys(S) }, {
      answer: 2.5, calc: true, dec: true,
      above: () => yk(`\\tfrac{1}{2}\\sqrt{${X("x")}}`),
      form: boxLine(Y("y")),
      slips: [
        { v: "12.5", say: "Take the square root of $25$ first. $\\sqrt{25}$ is $5$." },
        { v: "10", say: "$k$ is $\\frac{1}{2}$. Half of $5$." },
      ],
      walk: [{ say: "$\\sqrt{25}$ is $5$.", show: lit("fr") }, { say: "Then take half of it." }],
    }),
  ]),
  // inverse square
  watch("is-name", "$y$ is inversely proportional to the square of $x$. That is $y = \\frac{k}{x^2}$.", S => { alone(S); show(() => yOver("f", K("k"), `${X("x")}^2`))(S) }, 5.6),
  ...inQuestion("12 $y$ is inversely proportional to the square of $x$.\nThe table shows some values for $x$ and $y$.\n(a) Find the equation connecting $x$ and $y$.", [
    qIntro("x8-intro", S => { pic(S, 0); table([trow("x", "$x$", [2, 4, "p"], BLUE), trow("y", "$y$", [3, "\\tfrac{3}{4}", 48], PINK)])(S) }),
    ask("x8-k", "Write $y = \\frac{k}{x^2}$ and use the first pair. What is $k$?", S => {
      keys(S, 3.4); table([trow("x", "$x$", [2, 4, "p"], BLUE, { lit: [0] }), trow("y", "$y$", [3, "\\tfrac{3}{4}", 48], PINK, { lit: [0] })])(S)
    }, {
      answer: 12, calc: true, dec: true,
      above: () => row([atom("sl", Y(3)), op("se", "="), F("sr", K("k"), `${X(2)}^2`)]),
      form: boxLine(K("k")),
      slips: [
        { v: "0.75", say: "$k$ is divided by $2^2 = 4$. Multiply $3$ by $4$." },
        { v: "6", say: "Square the $2$ first. $2^2$ is $4$." },
      ],
      walk: [{ say: "$2^2$ is $4$, so $k$ is divided by $4$.", show: lit("sr") }, { say: "Multiply $3$ by $4$ to undo it." }],
    }),
    watch("x8-eq", "So $y = \\frac{12}{x^2}$. It fits the next pair too, $\\frac{12}{16} = \\frac{3}{4}$.", S => {
      pic(S, 2.8); table([trow("x", "$x$", [2, 4, "p"], BLUE), trow("y", "$y$", [3, "\\tfrac{3}{4}", 48], PINK)], [], ["y:1"])(S)
      cascade(S, "w", [yOver("f", G(12), `${X("x")}^2`), row([F("c1", "12", `${X(4)}^2`), op("ce", "="), atom("cr", G("\\tfrac{3}{4}"))])], 1.8)
    }, 6.4),
  ]),
  ...inQuestion("(b) Find the value of $p$.", [
    qIntro("x9-intro", S => { pic(S, 0); table([trow("x", "$x$", [2, 4, "p"], BLUE, { lit: [2] }), trow("y", "$y$", [3, "\\tfrac{3}{4}", 48], PINK, { lit: [2] })])(S) }, { say: "Here is part (b) of the same question." }),
    ask("x9-p2", "Put in $y = 48$. What is $p^2$?", S => { keys(S) }, {
      answer: 0.25, calc: true, dec: true,
      above: () => row([atom("sl", Y(48)), op("se", "="), F("sr", "12", `${X("p")}^2`)]),
      form: boxLine(`${X("p")}^2`),
      slips: [
        { v: "4", say: "$p^2$ is on the bottom. Move it across, so $48p^2 = 12$. Then divide by $48$." },
        { v: "576", say: "$p^2$ is dividing. Move it across, so $48p^2 = 12$." },
      ],
      walk: [{ say: "$p^2$ is dividing. Move it across, so $48p^2 = 12$.", tex: "48p^2 = 12", show: lit("sr") }, { say: "Now divide by $48$." }],
    }),
    ask("x9-p", "So what is $p$?", S => { keys(S) }, {
      answer: 0.5, calc: true, dec: true, neg: true, accept: v => Math.abs(Math.abs(v) - 0.5) < 1e-9,
      above: () => eqn("w", `${X("p")}^2`, "\\tfrac{1}{4}"),
      form: boxLine(X("p")),
      slips: [{ v: "0.0625", say: "That squares it. Take the square root of $\\frac{1}{4}$." }, { v: "0.125", say: "Take the square root of $\\frac{1}{4}$. What times itself makes $\\frac{1}{4}$?" }],
      walk: [{ say: "$p^2 = \\frac{1}{4}$. Take the square root.", show: lit("wl") }, { say: "What times itself makes $\\frac{1}{4}$?" }],
    }),
    watch("x9-pm", "So $p = \\frac{1}{2}$. The answer $-\\frac{1}{2}$ is right too, because its square is also $\\frac{1}{4}$.", S => { alone(S); show(() => eqn("q", X("p"), G("\\pm\\tfrac{1}{2}")))(S) }, 5.6),
  ]),
  // w15_11 Q9(b)
  ...inQuestion("(b) Complete the sentence below describing the relationship between $x$ and $y$.\n$y$ is inversely proportional to ......", [
    qIntro("x10-intro", S => { pic(S, 0); table([trow("x", "$x$", [2, 10], BLUE), trow("y", "$y$", [25, 1], PINK)])(S) }),
    watch("x10-try", "For inverse proportion, each pair multiplies to the same $k$. Try $x$ first.", S => {
      pic(S, 2.8); table([trow("x", "$x$", [2, 10], BLUE), trow("y", "$y$", [25, 1], PINK)])(S)
      cascade(S, "w", [eqn("a", `${X(2)} \\times ${Y(25)}`, "50"), eqn("b", `${X(10)} \\times ${Y(1)}`, c(QUIET, "10"))], 1.4)
    }, 5.6),
    ask("x10-sq", "They are not the same. Try $x^2$. What is $10^2 \\times 1$?", S => {
      keys(S, 3.2); table([trow("x", "$x$", [2, 10], BLUE), trow("y", "$y$", [25, 1], PINK)])(S)
    }, {
      answer: 100, calc: true,
      above: () => eqn("a", `${X(2)}^2 \\times ${Y(25)}`, "100"),
      form: (_S, box) => row([atom("ql", `${X(10)}^2 \\times ${Y(1)}`), op("qe", "="), box]),
      slips: [{ v: "20", say: "$10^2$ is $10 \\times 10$." }, { v: "10", say: "Square the $10$ first. $10^2$ is $100$." }],
      walk: [{ say: "$10^2$ is $10 \\times 10$.", show: lit("ql") }, { say: "Then times $1$." }],
    }),
    watch("x10-done", "Both are $100$. So $y$ is inversely proportional to $x^2$.", S => {
      alone(S); show(() => lines("w", eqn("a", `${X(2)}^2 \\times ${Y(25)}`, G(100)), eqn("b", `${X(10)}^2 \\times ${Y(1)}`, G(100))))(S)
    }, 5.4),
  ]),
  // s24_11 Q18
  ...inQuestion("18 In this table, $p$ is directly proportional to $q^2$.\nCalculate the value of $a$ and the value of $b$.", [
    qIntro("x11-intro", S => { pic(S, 0); table([trow("p", "$p$", [12, "a", 48], PINK), trow("q", "$q$", [2, 7, "b"], BLUE)])(S) }),
    ask("x11-k", "Write $p = kq^2$ and use the first pair. What is $k$?", S => {
      keys(S, 3.4); table([trow("p", "$p$", [12, "a", 48], PINK, { lit: [0] }), trow("q", "$q$", [2, 7, "b"], BLUE, { lit: [0] })])(S)
    }, {
      answer: 3, calc: true, dec: true,
      above: () => lines("ab", eqn("f", Y("p"), `${K("k")}${X("q")}^2`), eqn("s", Y(12), `${K("k")} \\times ${X(2)}^2`)),
      form: boxLine(K("k")),
      slips: [{ v: "6", say: "Square the $2$ first. $2^2$ is $4$." }, { v: "0.3333333333333333", say: "Divide $12$ by $4$, not $4$ by $12$." }, { v: "48", say: "$k$ is multiplied by $4$. Divide $12$ by $4$." }],
      walk: [{ say: "$2^2$ is $4$, so $k$ is multiplied by $4$.", show: lit("sr") }, { say: "Divide $12$ by $4$." }],
    }),
    ask("x11-a", "So $p = 3q^2$. Find $a$, when $q = 7$.", S => {
      keys(S, 3.4); table([trow("p", "$p$", [12, "a", 48], PINK, { lit: [1] }), trow("q", "$q$", [2, 7, "b"], BLUE, { lit: [1] })])(S)
    }, {
      answer: 147, calc: true,
      above: () => eqn("g", Y("p"), `3${X("q")}^2`),
      form: boxLine(Y("a")),
      slips: [{ v: "441", say: "Only $q$ is squared. It is $3 \\times 49$." }, { v: "21", say: "Square the $7$ first. $7^2$ is $49$." }],
      walk: [{ say: "Square the $7$ first.", show: lit("gr") }, { say: "Then times $3$." }],
    }),
    ask("x11-b2", "Now $p = 48$. What is $b^2$?", S => {
      keys(S, 3.4); table([trow("p", "$p$", [12, 147, 48], PINK, { lit: [2] }), trow("q", "$q$", [2, 7, "b"], BLUE, { lit: [2] })])(S)
    }, {
      answer: 16, calc: true,
      above: () => lines("ab", eqn("g", Y("p"), `3${X("q")}^2`), eqn("h", Y(48), `3${X("b")}^2`)),
      form: boxLine(`${X("b")}^2`),
      slips: [{ v: "144", say: "$b^2$ is multiplied by $3$. Divide $48$ by $3$." }, { v: "45", say: "$3b^2$ is $3 \\times b^2$. Divide $48$ by $3$." }],
      walk: [{ say: "$b^2$ is multiplied by $3$.", show: lit("hr") }, { say: "Divide $48$ by $3$." }],
    }),
    ask("x11-b", "So what is $b$?", S => { keys(S) }, {
      answer: 4, calc: true, neg: true, accept: v => Math.abs(v) === 4,
      above: () => eqn("w", `${X("b")}^2`, "16"),
      form: boxLine(X("b")),
      slips: [{ v: "8", say: "$b \\times b = 16$. $8 \\times 8$ is $64$." }, { v: "256", say: "That squares it. Take the square root of $16$." }],
      walk: [{ say: "$b^2 = 16$. Take the square root.", show: lit("wl") }, { say: "What times itself makes $16$?" }],
      then: S => { table([trow("p", "$p$", [12, 147, 48], PINK), trow("q", "$q$", [2, 7, 4], BLUE)], [], ["p:1", "q:2"])(S) },
    }),
  ]),
]

// ── 4. Writing the formula ───────────────────────────────────────────────

/** Type the formula a sentence makes: `lhs = [box]`. */
function formula(id: string, text: string, o: { lhs: string; target: string; vars: string[]; slips: { v: string; say: string }[]; walk: Walk; note?: string; board?: (S: Scene) => void; above?: () => ENode }): Beat {
  return askAlg(id, text, S => { keys(S, 2.6); o.board?.(S); if (o.note) say(S, o.note, "calm", 600) }, {
    target: o.target, vars: o.vars, algOps: FOPS, form: "any", slips: o.slips, above: o.above,
    form2: (_S, box) => row([atom("qn", Y(o.lhs)), op("qe", "="), box]),
    notes: () => "Start with $k$. Directly means $k$ times it. Inversely means $k$ over it.",
    walk: o.walk,
  })
}

const WRITE: Beat[] = [
  watch("wf-dir", "Directly proportional to something means $k$ times it.", S => {
    alone(S); show(() => lines("w", eqn("a", Y("y"), `${K("k")}${X("x")}`), eqn("b", Y("y"), `${K("k")}${X("x")}^2`), eqn("c", Y("y"), `${K("k")}\\sqrt{${X("x")}}`)))(S)
  }, 5.4),
  watch("wf-inv", "Inversely proportional to something means $k$ over it.", S => {
    alone(S); show(() => lines("w", yOver("a", K("k"), X("x")), yOver("b", K("k"), `${X("x")}^2`), yOver("c", K("k"), `\\sqrt{${X("x")}}`)))(S)
  }, 5.4),
  formula("wf-1", "$y$ is inversely proportional to the square of $x$. Type the formula.", {
    lhs: "y", target: "k÷x^{2}", vars: ["k", "x"], note: PAD_NOTE,
    slips: [
      { v: "kx^{2}", say: "That is directly proportional. Inversely means $k$ over $x^2$." },
      { v: "k÷x", say: "The square of $x$ is $x^2$." },
      { v: "x^{2}÷k", say: "$k$ goes on top, and $x^2$ on the bottom." },
    ],
    walk: [{ say: "Inversely means $k$ over it.", tex: "y = \\frac{k}{\\square}" }, { say: "What goes on the bottom is the square of $x$." }],
  }),
  formula("wf-2", "$p$ is directly proportional to the cube of $q$. Type its formula.", {
    lhs: "p", target: "kq^{3}", vars: ["k", "q"],
    slips: [
      { v: "k÷q^{3}", say: "That is inversely proportional. Directly means $k$ times $q^3$." },
      { v: "kq", say: "The cube of $q$ is $q^3$." },
      { v: "kq^{2}", say: "The cube of $q$ is $q^3$, not $q^2$." },
    ],
    walk: [{ say: "Directly means $k$ times it.", tex: "p = k\\,\\square" }, { say: "What it multiplies is the cube of $q$." }],
  }),
  formula("wf-3", "$y$ is directly proportional to the square root of $x$. Type its formula.", {
    lhs: "y", target: "k√(x)", vars: ["k", "x"], note: "Press $\\sqrt{\\phantom{x}}$ for a square root.",
    slips: [
      { v: "kx^{2}", say: "The square root of $x$ is $\\sqrt{x}$, not $x^2$." },
      { v: "k÷√(x)", say: "That is inversely proportional. Directly means $k$ times $\\sqrt{x}$." },
    ],
    walk: [{ say: "Directly means $k$ times it.", tex: "y = k\\,\\square" }, { say: "What it multiplies is the square root of $x$." }],
  }),
  formula("wf-4", "$y$ is inversely proportional to $(x + 1)^2$. Type its formula.", {
    lhs: "y", target: "k÷(x+1)^{2}", vars: ["k", "x"],
    slips: [
      { v: "k÷x^{2}+1", say: "Keep the bracket. All of $(x + 1)^2$ goes on the bottom." },
      { v: "k÷(x+1)", say: "Square the bracket. It is $(x + 1)^2$." },
      { v: "k(x+1)^{2}", say: "That is directly proportional. Inversely means $k$ over $(x + 1)^2$." },
      { v: "k÷x^{2}", say: "Keep the whole bracket, $(x + 1)^2$." },
    ],
    walk: [{ say: "Inversely means $k$ over it.", tex: "y = \\frac{k}{\\square}" }, { say: "What goes on the bottom is all of $(x + 1)^2$, bracket and all." }],
  }),
]

// ── 5. Brackets and letters ──────────────────────────────────────────────

const LETTERS: Beat[] = [
  // s22_11 Q21
  ...inQuestion("21 $y$ is inversely proportional to $(x + 1)^2$.\nGiven that $y = 2$ when $x = 3$, find $y$ when $x = 9$.", [
    qIntro("x12-intro", S => { alone(S) }),
    formula("x12-f", "Start with the formula. Type it.", {
      lhs: "y", target: "k÷(x+1)^{2}", vars: ["k", "x"],
      slips: [
        { v: "k÷x^{2}+1", say: "Keep the bracket. All of $(x + 1)^2$ goes on the bottom." },
        { v: "k÷(x+1)", say: "Square the bracket. It is $(x + 1)^2$." },
        { v: "k(x+1)^{2}", say: "Inversely means $k$ over $(x + 1)^2$." },
      ],
      walk: [{ say: "Inversely means $k$ over it." }, { say: "What goes on the bottom is $(x + 1)^2$." }],
    }),
    ask("x12-k", "Put in $x = 3$ and $y = 2$. What is $k$?", S => { keys(S) }, {
      answer: 32, calc: true, dec: true,
      above: () => row([atom("sl", Y(2)), op("se", "="), F("sr", K("k"), `(${X(3)} + 1)^2`)]),
      form: boxLine(K("k")),
      slips: [
        { v: "8", say: "Square the bracket. $(3 + 1)^2$ is $4^2 = 16$." },
        { v: "20", say: "Add first, then square. $(3 + 1)^2$ is $4^2 = 16$." },
        { v: "0.125", say: "$k$ is divided by $16$. Multiply $2$ by $16$." },
      ],
      walk: [{ say: "Work out the bracket first. $(3 + 1)^2 = 4^2 = 16$.", tex: "2 = \\frac{k}{16}", show: lit("sr") }, { say: "$k$ is divided by $16$. Multiply to undo it." }],
    }),
    ask("x12-y", "So $y = \\frac{32}{(x + 1)^2}$. Find $y$ when $x = 9$.", S => { keys(S) }, {
      answer: 0.32, calc: true, dec: true,
      above: () => yOver("g", "32", `(${X("x")} + 1)^2`),
      form: boxLine(Y("y")),
      slips: [
        { v: "3.2", say: "Square the bracket. $(9 + 1)^2$ is $100$." },
        { v: "0.39024390243902446", say: "Add first, then square. $(9 + 1)^2$ is $10^2$." },
        { v: "3200", say: "$\\frac{32}{100}$ means $32 \\div 100$." },
      ],
      walk: [{ say: "Work out the bracket first. $(9 + 1)^2 = 10^2$.", show: lit("gr") }, { say: "Then divide $32$ by it." }],
    }),
  ]),
  // w25_22 Q20
  ...inQuestion("20 $y$ is inversely proportional to $(x - 3)^2$.\n$y = 4$ when $x = 7$.\nFind the value of $y$ when $x = -2$.", [
    qIntro("x13-intro", S => { alone(S) }),
    formula("x13-f", "Start with the formula. Type it.", {
      lhs: "y", target: "k÷(x−3)^{2}", vars: ["k", "x"],
      slips: [
        { v: "k÷x^{2}−3", say: "Keep the bracket. All of $(x - 3)^2$ goes on the bottom." },
        { v: "k÷(x−3)", say: "Square the bracket. It is $(x - 3)^2$." },
        { v: "k(x−3)^{2}", say: "Inversely means $k$ over $(x - 3)^2$." },
      ],
      walk: [{ say: "Inversely means $k$ over it." }, { say: "What goes on the bottom is $(x - 3)^2$." }],
    }),
    ask("x13-k", "Put in $x = 7$ and $y = 4$. What is $k$?", S => { keys(S) }, {
      answer: 64, calc: true, dec: true,
      above: () => row([atom("sl", Y(4)), op("se", "="), F("sr", K("k"), `(${X(7)} - 3)^2`)]),
      form: boxLine(K("k")),
      slips: [{ v: "16", say: "Square the bracket. $(7 - 3)^2$ is $4^2 = 16$, then $k = 4 \\times 16$." }, { v: "0.25", say: "$k$ is divided by $16$. Multiply $4$ by $16$." }],
      walk: [{ say: "The bracket first. $(7 - 3)^2 = 4^2 = 16$.", tex: "4 = \\frac{k}{16}", show: lit("sr") }, { say: "$k$ is divided by $16$. Multiply to undo it." }],
    }),
    ask("x13-br", "Now $x = -2$. Work out the bottom first. What is $(-2 - 3)^2$?", S => { keys(S) }, {
      answer: 25, calc: true, neg: true,
      above: () => yOver("g", "64", `(${X("x")} - 3)^2`),
      form: (_S, box) => row([atom("ql", `(${X(-2)} - 3)^2`), op("qe", "="), box]),
      slips: [
        { v: "−25", say: "$(-5)^2$ is $(-5) \\times (-5)$. Two negatives make a positive." },
        { v: "1", say: "$-2 - 3$ goes further below zero, to $-5$." },
        { v: "−10", say: "Squaring means times itself. $(-5) \\times (-5)$." },
      ],
      walk: [{ say: "Inside the bracket, $-2 - 3 = -5$.", tex: "(-5)^2", show: lit("ql") }, { say: "Squared means $(-5) \\times (-5)$. Two negatives make a positive." }],
    }),
    ask("x13-y", "So what is $y$?", S => { keys(S) }, {
      answer: 2.56, calc: true, dec: true, neg: true,
      above: () => yOver("g", "64", `(${X(-2)} - 3)^2`),
      form: boxLine(Y("y")),
      slips: [{ v: "−2.56", say: "The bottom is $25$, not $-25$. A square is never negative." }, { v: "1600", say: "$\\frac{64}{25}$ means $64 \\div 25$." }],
      walk: [{ say: "The bottom is $(-5)^2 = 25$.", show: lit("gr") }, { say: "Divide $64$ by $25$." }],
    }),
    watch("x13-mark", "That is $3$ marks. One for the formula with $k$, one for putting in $x = -2$, and one for $2.56$.", S => {
      alone(S); show(() => lines("w", yOver("f", K(64), `(${X("x")} - 3)^2`), yOver("g", "64", `(${X(-2)} - 3)^2`), eqn("r", Y("y"), G("2.56"))))(S)
    }, 6),
  ]),
  // w24_11 Q19
  ...inQuestion("19 $x$ is inversely proportional to the square root of $y$.\nWhen $x = 2$, $y = 16$.\nFind $y$ when $x = 32$.", [
    qIntro("x14-intro", S => { alone(S) }),
    watch("x14-first", "Careful. Here it is $x$ that is proportional, so the formula starts with $x$.", S => { alone(S); show(() => row([atom("a", X("x")), op("e", "="), atom("b", "\\;?")]))(S) }, 5),
    askAlg("x14-f", "Type the formula.", S => { keys(S, 2.6) }, {
      target: "k÷√(y)", vars: ["k", "y"], algOps: FOPS, form: "any",
      form2: (_S, box) => row([atom("qn", X("x")), op("qe", "="), box]),
      slips: [
        { v: "k√(y)", say: "That is directly proportional. Inversely means $k$ over $\\sqrt{y}$." },
        { v: "k÷y^{2}", say: "The square root of $y$ is $\\sqrt{y}$, not $y^2$." },
        { v: "k÷y", say: "The square root of $y$ is $\\sqrt{y}$." },
      ],
      notes: () => "Start with $k$. Inversely means $k$ over the square root of $y$.",
      walk: [{ say: "Inversely means $k$ over it.", tex: "x = \\frac{k}{\\square}" }, { say: "What goes on the bottom is the square root of $y$." }],
    }),
    ask("x14-k", "Put in $x = 2$ and $y = 16$. What is $k$?", S => { keys(S) }, {
      answer: 8, calc: true, dec: true,
      above: () => row([atom("sl", X(2)), op("se", "="), F("sr", K("k"), `\\sqrt{${Y(16)}}`)]),
      form: boxLine(K("k")),
      slips: [{ v: "32", say: "Take the square root first. $\\sqrt{16}$ is $4$." }, { v: "0.5", say: "$k$ is divided by $4$. Multiply $2$ by $4$." }],
      walk: [{ say: "$\\sqrt{16}$ is $4$, so $k$ is divided by $4$.", show: lit("sr") }, { say: "Multiply $2$ by $4$." }],
    }),
    ask("x14-root", "So $x = \\frac{8}{\\sqrt{y}}$. Put in $x = 32$. What is $\\sqrt{y}$?", S => { keys(S) }, {
      answer: 0.25, calc: true, dec: true,
      above: () => row([atom("sl", X(32)), op("se", "="), F("sr", "8", `\\sqrt{${Y("y")}}`)]),
      form: boxLine(`\\sqrt{${Y("y")}}`),
      slips: [
        { v: "4", say: "$\\sqrt{y}$ is dividing. Move it across, so $32\\sqrt{y} = 8$. Then divide $8$ by $32$." },
        { v: "256", say: "$\\sqrt{y}$ is dividing. Move it across, so $32\\sqrt{y} = 8$." },
      ],
      walk: [{ say: "$\\sqrt{y}$ is dividing. Move it across.", tex: "32\\sqrt{y} = 8", show: lit("sr") }, { say: "Now divide by $32$." }],
    }),
    ask("x14-y", "So what is $y$?", S => { keys(S) }, {
      answer: 0.0625, calc: true, dec: true,
      above: () => eqn("w", `\\sqrt{${Y("y")}}`, "\\tfrac{1}{4}"),
      form: boxLine(Y("y")),
      slips: [
        { v: "0.25", say: "That is $\\sqrt{y}$. Square it to get $y$." },
        { v: "0.5", say: "Square it, don't take the root. $y = \\left(\\frac{1}{4}\\right)^2$." },
      ],
      walk: [{ say: "$\\sqrt{y}$ is $\\frac{1}{4}$.", show: lit("wl") }, { say: "Square both sides to get $y$." }],
    }),
  ]),
  // w19_11 Q7
  ...inQuestion("7 $y$ is directly proportional to $x$.\nWhen $x = 4$, $y = t$.\nFind $x$, in terms of $t$, when $y = 2$.", [
    qIntro("x15-intro", S => { alone(S) }),
    watch("x15-same", "This time $y$ is a letter, $t$. The steps are the same.", S => { alone(S); show(() => eqn("f", Y("y"), `${K("k")}${X("x")}`))(S) }, 4.8),
    askAlg("x15-k", "Put in $x = 4$ and $y = t$. What is $k$?", S => { keys(S) }, {
      target: "t÷4", vars: ["t"], algOps: ["÷"], form: "any",
      above: () => eqn("s", Y("t"), `${K("k")} \\times ${X(4)}`),
      form2: (_S, box) => row([atom("qn", K("k")), op("qe", "="), box]),
      slips: [{ v: "4t", say: "$k$ is multiplied by $4$. Divide $t$ by $4$." }, { v: "4÷t", say: "Divide $t$ by $4$, not $4$ by $t$." }],
      notes: () => "$k$ is multiplied by $4$. Divide $t$ by $4$ to undo it.",
      walk: [{ say: "$k$ is multiplied by $4$.", show: lit("sr") }, { say: "Do the opposite to $t$, and $k$ is on its own.", show: lit("sl") }],
    }),
    watch("x15-mark", "Finding $k = \\frac{t}{4}$ earns one mark on its own.", S => { alone(S); show(() => row([atom("gl", Y("y")), op("ge", "="), F("g", K("t"), "4"), atom("gx", X("x"))]))(S) }, 4.8),
    askAlg("x15-x", "Now put in $y = 2$. What is $x$?", S => { keys(S) }, {
      target: "8÷t", vars: ["t"], algOps: ["÷"], form: "any",
      above: () => row([atom("sl", Y(2)), op("se", "="), F("sr", "t", "4"), atom("sx", X("x"))]),
      form2: (_S, box) => row([atom("qn", X("x")), op("qe", "="), box]),
      slips: [
        { v: "t÷8", say: "Multiply both sides by $4$ first, so $8 = tx$. Then divide by $t$." },
        { v: "2t÷4", say: "That is $y$ times $k$. Here we need $x$, from $8 = tx$." },
        { v: "t÷2", say: "Multiply both sides by $4$, so $8 = tx$. Then divide by $t$." },
      ],
      notes: () => "Multiply both sides by $4$ to get $8 = tx$. Then divide by $t$.",
      walk: [{ say: "Multiply both sides by $4$.", tex: "8 = tx", show: lit("sr") }, { say: "$x$ is multiplied by $t$. Divide by $t$." }],
    }),
  ]),
  // w19_12 Q10
  ...inQuestion("10 $y$ is inversely proportional to $x$.\nWhen $x = 2$, $y = t$.\nFind an expression for $y$, in terms of $t$, when $x = 3$.", [
    qIntro("x16-intro", S => { alone(S) }),
    askAlg("x16-k", "Write $y = \\frac{k}{x}$ and put in $x = 2$ and $y = t$. What is $k$?", S => { keys(S) }, {
      target: "2t", vars: ["t"], algOps: ["÷"], form: "any",
      above: () => row([atom("sl", Y("t")), op("se", "="), F("sr", K("k"), X(2))]),
      form2: (_S, box) => row([atom("qn", K("k")), op("qe", "="), box]),
      slips: [{ v: "t÷2", say: "$k$ is divided by $2$. Multiply $t$ by $2$." }, { v: "2÷t", say: "$k$ is divided by $2$. Multiply $t$ by $2$." }],
      notes: () => "$k$ is divided by $2$. Multiply $t$ by $2$ to undo it.",
      walk: [{ say: "$k$ is divided by $2$.", show: lit("sr") }, { say: "Multiply $t$ by $2$." }],
    }),
    askAlg("x16-y", "So $y = \\frac{2t}{x}$. Find $y$ when $x = 3$.", S => { keys(S) }, {
      target: "2t÷3", vars: ["t"], algOps: ["÷"], form: "any",
      above: () => row([atom("gl", Y("y")), op("ge", "="), F("g", K("2t"), X("x"))]),
      form2: (_S, box) => row([atom("qn", Y("y")), op("qe", "="), box]),
      slips: [{ v: "6t", say: "$\\frac{2t}{x}$ means $2t \\div x$. Divide by $3$." }, { v: "3÷2t", say: "$2t$ stays on top, and $3$ goes on the bottom." }, { v: "2t÷6", say: "Only $x$ becomes $3$. It is $2t \\div 3$." }],
      notes: () => "Put $3$ in place of $x$. It is $2t \\div 3$.",
      walk: [{ say: "Put $3$ in place of $x$.", show: lit("g") }, { say: "$2t$ stays on top." }],
    }),
  ]),
]

// ── the end ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, every proportion question takes the same three steps.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Write the formula with $k$. Directly means $k$ times it, like $y = kx^2$. Inversely means $k$ over it, like $y = \\frac{k}{x^2}$.",
          "Put in the pair you know, and find $k$.",
          "Write the formula with that $k$, and use it.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...DIRECT, ...INVERSE, ...POWERS, ...WRITE, ...LETTERS, ...END]

const PARTS: [string, string][] = [
  ["dp-one", "Directly proportional"],
  ["ip-24", "Inversely proportional"],
  ["sq-2", "Squares, cubes and roots"],
  ["wf-dir", "Writing the formula"],
  ["x12-intro", "Brackets and letters"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
