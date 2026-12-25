/**
 * Proportion (2.8) on the open board.
 *
 * By hand first: the student finds the cost of two pens and of four on a
 * double line, sees that both double, and finds that the cost of one pen is
 * always 3. They pull 24 squares into more rows and see each row get shorter,
 * with rows × each row always 24. A square's side doubles and they count how
 * many times bigger it is; a cube's side doubles and it holds 8. The first
 * exam question of each kind is guided, a step at a time (the formula, the
 * pair that is known, k, then the formula again); the rest are done on the
 * open board, where openrule.ts reads the lines.
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w15_11 Q9 (a) r = 11, (b) x², (c) 8; w24_22 Q1(c) $2.10; w16_11 Q6 15;
 * w18_12 Q3 2, like it w17_12 Q3 ½; w18_11 Q3 4.5; s16_12 Q8 7.2, like it
 * w22_11 Q18 50; w20_11 Q5 13½, like it s18_21 (d) 62.5; w23_11 Q17 5/2;
 * s17_12 Q12(a) y = 12/x²; s24_11 Q18 a = 147, b = 4 (or −4); s22_11 Q21
 * 0.32, like it w21_12 Q23 0.2; w25_22 Q20 2.56, like it s22_12 Q15 18;
 * w24_11 Q19 1/16; w19_11 Q7 8/t; w19_12 Q10 2t/3. No paper on file has a
 * cube root in one, so that question is ours, and so is the check.
 *
 * Colours: x values blue, y values pink, k yellow, results green.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type SRow, type SHop, BLUE, YELLOW, PINK, resetBeat, say, c, dline, tiles, seq, cubes } from "./scene"
import { type Beat, type Walk, look, lit, watch, room, ask, askAlg, askBoxes, multiBox, pickBeat, stack, inQuestion, qIntro, withSay } from "./kit"
import { type Rule, ruleKind } from "./openrule"
import { checkUp, lookBack, practise } from "./open-kit"

const TOGETHER = "A past paper question. Let's do it together.", OWN = "Now one on your own.", LINES = "Start with the formula.", LIKE = "Here's one like it, with new numbers.", REAL = "Here's another past paper question like it."

// ── helpers ──────────────────────────────────────────────────────────────

const keys = (S: Scene, eq = 3.2) => { resetBeat(S); room(S, true, eq, 3) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
const pic = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, false, eq) }
const lines = (id: string, ...rs: ENode[]): ENode => rs.slice(1).reduce((acc, r, i) => stack(`${id}${i}`, acc, r), rs[0])
const show = (f: () => ENode) => (S: Scene) => { S.eqFn = () => f(); look(S, ["eq"]) }
const F = (id: string, t: string, b: string): ENode => frac(id, atom(`${id}t`, t), atom(`${id}b`, b))
const X = (t: string | number) => c(BLUE, String(t))
const Y = (t: string | number) => c(PINK, String(t))
const K = (t: string | number) => c(YELLOW, String(t))
const words = (t: string) => `\\text{${t}}`
const eqn = (id: string, l: string, r: string) => row([atom(`${id}l`, l), op(`${id}e`, "="), atom(`${id}r`, r)])
const boxLine = (name: string) => (_S: Scene, box: ENode) => row([atom("qn", name), op("qe", "="), box])
const yOver = (id: string, top: string, bot: string) => row([atom(`${id}l`, Y("y")), op(`${id}e`, "="), F(`${id}r`, top, bot)])
/** Said when the answer is in: what the student has just seen. */
const rule = (text: string) => (S: Scene) => say(S, text, "calm", 600)

type R = Omit<SRow, "t0"> & { at?: number }
type H = Omit<SHop, "t0"> & { at?: number }
const table = (rows: R[], hopsL: H[] = [], ring: string[] = []) => (S: Scene) => { seq(S, { rows, hops: hopsL, cols: Math.max(...rows.map(r => r.cells.length)), ring }) }
const trow = (id: string, label: string, cells: (string | number | null)[], col: string, o: { at?: number; lit?: number[] } = {}): R =>
  ({ id, label, cells: cells.map(v => (v === null ? null : String(v))), col, ...o })
const hopsOn = (rowId: string, k: number, tex: string, o: { col?: string; at?: number; below?: boolean } = {}): H[] =>
  Array.from({ length: k }, (_, i) => ({ row: rowId, i, tex, col: o.col ?? YELLOW, below: o.below, at: (o.at ?? 0.3) + i * 0.4 }))

// ── a proportion question for the open board ─────────────────────────────

/** What y goes with: x, its square, its cube, a root of it, or the square of a bracket with x in it. */
type To = "x" | "x²" | "x³" | "√" | "∛" | `(${string})²`
interface Prop {
  y?: string; x?: string; to: To; inv?: boolean
  /** the pair that is known (x, y), and k */
  at: [string, string]; k: string
  /** what is wanted: y when x is this; or `back`: lines of its own for x when y is this */
  want?: [x: string, y: string]
  finds?: Rule["finds"]; back?: string[]
  slips?: Rule["slips"]
  end?: string; beside?: boolean
}
const VALUE = /^(\d+(\.\d+)?|[a-z])$/
const inBr = (v: string) => (VALUE.test(v) ? v : `(${v})`)
function prop(o: Prop) {
  const y = o.y ?? "y", x = o.x ?? "x", sq = o.to.startsWith("("), n = sq ? 0 : { x: 1, "x²": 2, "x³": 3, "√": 0.5, "∛": 1 / 3 }[o.to as "x"]
  /** What y goes with, with this in the place of x. */
  const g = (v: string): string => sq ? o.to.replace("x", v) : n === 1 ? inBr(v) : n === 2 ? `${inBr(v)}²` : n === 3 ? `${inBr(v)}^{3}` : `${n === 0.5 ? "√" : "∛"}(${v})`
  const by = o.inv ? "÷" : "×", tie = o.inv ? "÷" : "", R = (t: string) => `${y}=k${tie}${t}`, $ = (t: string) => `$${t}$`
  const tex = sq ? o.to.replace("x", x).replace("²", "^2").replace("−", " - ").replace("+", " + ") : n === 1 ? x : n === 2 ? `${x}^2` : n === 3 ? `${x}^3` : n === 0.5 ? `\\sqrt{${x}}` : `\\sqrt[3]{${x}}`
  const inner = sq ? o.to.slice(0, -1).replace("x", x) : "", plain = inner.slice(1, -1)
  const wrong: NonNullable<Rule["wrong"]> = [
    o.inv ? { rule: `${y}=k${g(x)}`, say: `That's directly proportional. Inversely means $k$ over ${$(tex)}.` } : { rule: `${y}=k÷${g(x)}`, say: `That's inversely proportional. Directly means $k$ times ${$(tex)}.` },
    ...(n === 1 && !o.inv ? [{ rule: `${y}=k+${x}`, say: `Directly proportional means $k$ times $${x}$, not added.` }] : []),
    ...(n === 2 ? [
      { rule: R(x), say: `It's the square of $${x}$, so write $${x}^2$.`, put: "Square the $#$ first." },
      { rule: `${y}=k${by}(2${x})`, say: `The square of $${x}$ is $${x}^2$, not $2${x}$.`, put: "$#^2$ means $# \\times #$, not $# \\times 2$." },
      { rule: R(`√(${x})`), say: `It's the square of $${x}$, not its square root.`, put: "Square the $#$. Don't take its root." },
      { rule: `${y}=(k${tie}${x})²`, say: `Only $${x}$ is squared, not the $k$.`, put: "Only the $#$ is squared, not the other number." },
    ] : []),
    ...(n === 3 ? [
      { rule: R(x), say: `It's the cube of $${x}$, so write $${x}^3$.`, put: "Cube the $#$ first." },
      { rule: R(`${x}²`), say: `The cube of $${x}$ is $${x}^3$, not $${x}^2$.`, put: "That's $#^2$. Here it's $#^3$." },
      { rule: `${y}=k${by}(3${x})`, say: `The cube of $${x}$ is $${x}^3$, not $3${x}$.`, put: "$#^3$ means $# \\times # \\times #$." },
    ] : []),
    ...(n === 0.5 ? [
      { rule: R(x), say: `It's the square root of $${x}$, so write $\\sqrt{${x}}$.`, put: "Take the square root of $#$ first." },
      { rule: R(`${x}²`), say: `It's the square root of $${x}$, not its square.`, put: "Take the square root of $#$. Don't square it." },
      { rule: `${y}=k${by}(${x}÷2)`, say: `It's the square root of $${x}$, not half of it.`, put: "The square root of $#$ isn't half of it." },
    ] : []),
    ...(n === 1 / 3 ? [
      { rule: R(x), say: `It's the cube root of $${x}$, so write $\\sqrt[3]{${x}}$.`, put: "Take the cube root of $#$ first." },
      { rule: R(`√(${x})`), say: `It's the cube root of $${x}$, not the square root.`, put: "That's the square root. Take the cube root of $#$." },
      { rule: R(`${x}^{3}`), say: `It's the cube root of $${x}$, not its cube.`, put: "Take the cube root of $#$. Don't cube it." },
      { rule: `${y}=k${by}(${x}÷3)`, say: `It's the cube root of $${x}$, not a third of it.`, put: "The cube root of $#$ isn't a third of it." },
    ] : []),
    ...(sq ? [
      { rule: R(inner), say: "Square the bracket too.", put: "Work out the bracket, then square it." },
      { rule: R(`${x}²`), say: `Keep the whole bracket, ${$(tex)}.`, put: "Work out the whole bracket first." },
      { rule: `${y}=k${by}(${plain.replace(x, `${x}²`)})`, say: "Square the whole bracket, not only the $x$.", put: "Work out the bracket first, then square it." },
      { rule: `${y}=k${by}(${plain.replace(x, `${x}²`)}²)`, say: "Square the whole bracket at once.", put: "Work out the bracket first, then square it." },
    ] : []),
  ]
  const finds = o.finds ?? [{ u: y, at: { [x]: o.want![0] }, is: o.want![1] }]
  const kIn = /^\d+(\.\d+)?$/.test(o.k) ? o.k : o.k.includes("÷") && !o.inv ? `(${o.k})` : o.k
  const model = [R(g(x)), `${o.at[1]}=k${by}${g(o.at[0])}`, `k=${o.k}`, `${y}=${o.inv ? `${o.k}÷${g(x)}` : `${kIn}${g(x)}`}`, ...(o.back ?? (o.want ? [`${y}=${o.k}${by}${g(o.want[0])}`, `${y}=${o.want[1]}`] : []))]
  return ruleKind({
    beside: o.beside, rule: R(g(x)), is: { k: o.k }, pairs: [{ [x]: o.at[0], [y]: o.at[1] }], finds, model: model.filter((m, i) => m !== model[i - 1]), wrong, slips: o.slips, end: o.end,
    ops: n === 2 || sq ? ["x²"] : n === 3 ? ["xⁿ"] : n === 0.5 ? ["sqrt"] : n === 1 / 3 ? ["cbrt"] : [],
    parts: [
      { say: "Is it directly or inversely proportional?", right: o.inv ? "Inversely" : "Directly", wrong: [{ t: o.inv ? "Directly" : "Inversely", say: `Look for the word before "proportional".` }], yes: o.inv ? "Yes, so it's $k$ over something." : "Yes, so it's $k$ times something." },
      { say: `What is $${y}$ proportional to?`, right: $(tex), wrong: [{ t: n === 1 ? `$${x}^2$` : $(x), say: n === 1 ? `It doesn't say the square. It's only $${x}$.` : "Read the words after \"proportional to\" again." }], yes: o.inv ? `Yes, so it's $k$ over ${$(tex)}.` : `Yes, so it's $k$ times ${$(tex)}.` },
    ],
  })
}

// ── 1. Directly proportional ─────────────────────────────────────────────

type Pair = { id: string; b: number; aTex: string; bTex: string; ask?: "a" | "b"; pulse?: boolean }
const pens = (pairs: Pair[], hopsIn: { from: string; to: string; tex: string }[] = []) => (S: Scene) => { dline(S, { aName: "pens", bName: "dollars", bMax: 14, pairs, hops: hopsIn }) }
const P1: Pair = { id: "p1", b: 3, aTex: "1", bTex: "3" }, P2: Pair = { id: "p2", b: 6, aTex: "2", bTex: "6" }, P4: Pair = { id: "p4", b: 12, aTex: "4", bTex: "12" }
const H12 = { from: "p1", to: "p2", tex: "\\times 2" }, H24 = { from: "p2", to: "p4", tex: "\\times 2" }
const penTable = (o: { per?: number; xy?: boolean; ring?: boolean } = {}) => table([
  trow("x", o.xy ? "$x$" : "pens", [1, 2, 4], BLUE),
  trow("y", o.xy ? "$y$" : "dollars", [3, 6, 12], PINK),
  ...(o.per ? [trow("k", o.xy ? "$y \\div x$" : "per pen", [3, 3, 3].map((v, i) => (i < (o.per ?? 0) ? v : null)), YELLOW)] : []),
], [], o.ring ? ["k:0", "k:1", "k:2"] : [])
const cost = (n: string) => (_S: Scene, box: ENode) => row([atom("ql", words(n)), op("qe", "="), atom("qd", "\\text{\\textdollar}"), box])
const T1 = (at?: number) => table([trow("p", "$p$", [27, 33], PINK, at === undefined ? {} : { lit: [at] }), trow("q", "$q$", [9, "r"], BLUE, at === undefined ? {} : { lit: [at] })])
/** The two numbers of the pair that is known, put into the formula: [27] = k × [9]. */
const putIn = (id: string, text: string, board: (S: Scene) => void, o: { y: number; x: number; form: (a: ENode, b: ENode) => ENode; above: () => ENode; names: [string, string]; walk: Walk }): Beat =>
  askBoxes(id, text, S => { board(S) }, {
    n: 2, shape: undefined, typed: `${o.y}\n${o.x}`, answer: o.y, boxNeg: [true, true],
    check: (_S, [a, b]) => (a === o.y && b === o.x ? { v: "right" } : { v: "wrong", say: a === o.x && b === o.y ? `They're the wrong way round. $${o.names[0]}$ is on the left.` : a !== o.y ? `The left side is $${o.names[0]}$. What is it in the question?` : `This box is for $${o.names[1]}$. What is it in the question?` }),
    above: o.above, form: S => o.form(multiBox(S, 0), multiBox(S, 1)), walk: o.walk,
  })

const DIRECT: Beat[] = [
  ask("dp-two", "One pen costs $\\text{\\textdollar}3$. How much do two cost?", S => { keys(S, 2.4); pens([P1, { ...P2, ask: "b" }], [H12])(S) }, {
    answer: 6, calc: true, form: cost("2 pens"),
    slips: [{ v: "5", say: "It's another $\\text{\\textdollar}3$, not another $\\text{\\textdollar}2$." }, { v: "3", say: "That's one pen. Now there are two." }],
    walk: [{ say: "Each pen costs $\\text{\\textdollar}3$.", show: pens([{ ...P1, pulse: true }, { ...P2, ask: "b" }], [H12]) }],
  }),
  ask("dp-four", "And how much do four pens cost?", S => { keys(S, 2.4); pens([P1, P2, { ...P4, ask: "b" }], [H12, H24])(S) }, {
    answer: 12, calc: true, form: cost("4 pens"),
    slips: [
      { v: "8", say: "Four pens is twice two pens. So it costs twice $\\text{\\textdollar}6$." },
      { v: "9", say: "That is three pens. Four pens is twice two pens." },
      { v: "24", say: "Four pens is twice two pens, so twice $\\text{\\textdollar}6$, not four times." },
    ],
    walk: [{ say: "Four pens is twice two pens.", show: pens([P1, P2, { ...P4, ask: "b", pulse: true }], [H12, H24]) }],
  }),
  pickBeat("dp-double", "When the pens double, what does the cost do?", S => { pic(S, 0); pens([P1, P2, P4], [H12, H24])(S) }, {
    options: ["It doubles too", "It goes up by $2$", "It halves"], answer: 0,
    notes: { 1: "From $\\text{\\textdollar}3$ to $\\text{\\textdollar}6$, and then to $\\text{\\textdollar}12$. Look at the arrows.", 2: "More pens cost more. Look at the arrows." },
    rightNote: "So the cost is directly proportional to the pens.", after: 4800,
  }),
  ask("dp-per4", "Divide the cost by the pens. What is $12 \\div 4$?", S => { keys(S, 2.4); penTable({ per: 2 })(S) }, {
    answer: 3, calc: true, form: cost("per pen"),
    slips: [{ v: "48", say: "That's $12 \\times 4$. Here we divide." }, { v: "8", say: "That's $12 - 4$. Here we divide." }],
    walk: [{ say: "How many $4$s make $12$?", show: penTable({ per: 2 }) }],
    then: S => { penTable({ per: 3, ring: true })(S); say(S, "It's always $3$, the cost of one pen.", "calm", 600) }, wait: 4600,
  }),
  askAlg("dp-letters", "Call the pens $x$ and the cost $y$. What is $y$?", S => { keys(S, 2.6); penTable({ per: 3, xy: true })(S) }, {
    target: "3x", vars: ["x"], algOps: ["÷"], form: "any",
    slips: [{ v: "x+3", say: "The cost is $3$ times the pens. It isn't $3$ more." }, { v: "x÷3", say: "The cost is bigger than the pens. It's $3$ times them." }, { v: "12", say: "That's only for $4$ pens. Use $x$, so it works for any number." }],
    form2: boxLine(Y("y")),
    walk: [{ say: "The cost is always $3$ times the pens." }],
  }),
  watch("dp-k", "That number is called $k$. So directly proportional means $y = kx$.", S => {
    pic(S, 2.4); penTable({ per: 3, xy: true, ring: true })(S); show(() => eqn("f", Y("y"), `${K("k")}${X("x")}`))(S)
  }, 5.6),
  watch("dp-sign", "The sign $\\propto$ means \"is proportional to\". It turns into $= k$.", S => { alone(S); show(() => lines("w", row([atom("a", Y("y")), op("p", "\\propto"), atom("b", X("x"))]), eqn("f", Y("y"), `${K("k")}${X("x")}`)))(S) }, 5.4),
  // w15_11 Q9(a)
  ...inQuestion("9 (a) Given that $p$ is directly proportional to $q$, find the value of $r$.", [
    qIntro("x1-intro", S => { pic(S, 0); T1()(S) }, { say: TOGETHER }),
    pickBeat("x1-form", "Which formula does it give?", S => { pic(S, 0); T1()(S) }, {
      options: ["$p = kq$", "$p = \\dfrac{k}{q}$", "$p = q$"], answer: 0,
      notes: { 1: "Directly proportional means $k$ times $q$.", 2: "There's a number in it too. We call it $k$." },
    }),
    putIn("x1-put", "Now put in the pair you know.", S => { keys(S, 3.4); T1(0)(S) }, {
      y: 27, x: 9, names: ["p", "q"], above: () => eqn("f", Y("p"), `${K("k")}${X("q")}`),
      form: (a, b) => row([a, op("se", "="), atom("sk", K("k")), op("sx", "\\times"), b]),
      walk: [{ say: "Only the first column has both numbers.", show: T1(0) }],
    }),
    ask("x1-k", "So what is $k$?", S => { keys(S, 2.6); T1(0)(S) }, {
      answer: 3, calc: true, dec: true, above: () => eqn("s", Y(27), `${K("k")} \\times ${X(9)}`), form: boxLine(K("k")),
      slips: [{ v: "243", say: "$k$ is multiplied by $9$. Divide $27$ by $9$." }, { v: "0.3333333333333333", say: "Divide $27$ by $9$, not $9$ by $27$." }, { v: "18", say: "$k$ is multiplied by $9$, not added to it. Divide." }],
      walk: [{ say: "The $9$ multiplies $k$. Move it across, and it divides.", show: lit("sr") }],
    }),
    ask("x1-r", "So $p = 3q$. Now $p$ is $33$. What is $r$?", S => { keys(S, 2.6); T1(1)(S) }, {
      answer: 11, calc: true, above: () => lines("ab", eqn("g", Y("p"), `3${X("q")}`), eqn("h", Y(33), `3${X("r")}`)), form: boxLine(X("r")),
      slips: [{ v: "99", say: "The $3$ multiplies $r$. Divide $33$ by $3$." }, { v: "30", say: "$3r$ means $3 \\times r$. Divide $33$ by $3$." }],
      walk: [{ say: "The $3$ multiplies $r$. Move it across, and it divides.", show: lit("hr") }],
    }),
  ]),
  ...practise({
    id: "x2", say: OWN, ask: "Call the cost $c$ and the juice $j$.",
    card: "(c) The cost of a fruit drink is directly proportional to the amount of juice it contains.\nA fruit drink containing $125$ ml of juice costs $\\text{\\textdollar}1.50$.\nCalculate the cost of a fruit drink containing $175$ ml of juice.",
    kind: prop({ y: "c", x: "j", to: "x", at: ["125", "1.5"], k: "0.012", want: ["175", "2.1"] }),
  }, {
    id: "x2-like", say: LIKE, ask: "Call the cost $c$ and the petrol $p$.",
    card: "The cost of petrol is directly proportional to the amount bought.\n$12$ litres cost $\\text{\\textdollar}18$.\nCalculate the cost of $20$ litres.",
    kind: prop({ y: "c", x: "p", to: "x", at: ["12", "18"], k: "1.5", want: ["20", "30"] }),
  }),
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

const INVERSE: Beat[] = [
  {
    id: "ip-pull",
    say: "Here are $24$ squares. Pull the handle down to make $4$ rows.",
    enter: S => {
      rowsOf(S, 2, { drag: true })
      S.onTiles = (S2, r, ended) => { if (ended && r !== 4) say(S2, r < 4 ? "Pull it a little further down." : `That's $${r}$ rows. Push it back up to $4$.`, "calm", 3) }
      look(S)
    },
    done: S => S.tiles?.rows === 4 && S.drag?.kind !== "tiles",
    advanceAfter: 2400,
  },
  ask("ip-8", "Now make it $8$ rows. How many squares are in each row?", S => { rowsOf(S, 4, { keys: true, eq: 2.2 }) }, {
    answer: 3, calc: true,
    form: (_S, box) => row([atom("ql", words("each row")), op("qe", "="), box]),
    slips: [
      { v: "12", say: "Twice the rows means fewer in each row, not more." },
      { v: "6", say: "With $8$ rows the squares spread out more. Each row has fewer." },
      { v: "48", say: "There are still $24$ squares. $8$ rows of what make $24$?" },
    ],
    walk: [{ say: "There are still $24$ squares.", show: S => { tiles(S, 24, 4, { maxRows: 8, minRows: 2, anchor: "mid", sides: true }) } }],
    then: S => { tiles(S, 24, 8, { maxRows: 8, minRows: 2, anchor: "mid", sides: true }) }, wait: 4200,
  }),
  pickBeat("ip-table", "When the rows double, what does each row do?", S => { pic(S, 0); invTable()(S) }, {
    options: ["It halves", "It doubles", "It goes down by $6$"], answer: 0,
    notes: { 1: "There are more rows, so each one has fewer.", 2: "It goes down by $6$, then by $3$. Look at the pink arrows." },
    rightNote: "So each row is inversely proportional to the rows.", after: 4800,
  }),
  ask("ip-prod", "Now multiply each pair. What is $8 \\times 3$?", S => { keys(S, 2.4); invTable({ prod: 2 })(S) }, {
    answer: 24, calc: true,
    form: (_S, box) => row([atom("ql", "8 \\times 3"), op("qe", "="), box]),
    slips: [{ v: "11", say: "That's $8 + 3$. Here they multiply." }],
    walk: [{ say: "$8$ rows with $3$ in each.", show: invTable({ prod: 2 }) }],
    then: S => { invTable({ prod: 3 })(S); say(S, "It's always $24$, all the squares.", "calm", 600) }, wait: 4400,
  }),
  pickBeat("ip-xy", "So $xy = 24$. What is $y$ on its own?", S => { pic(S, 2.4); invTable({ prod: 3, xy: true })(S); show(() => eqn("f", `${X("x")}${Y("y")}`, K(24)))(S) }, {
    options: ["$\\dfrac{24}{x}$", "$24x$", "$24 - x$"], answer: 0,
    notes: { 1: "The $x$ multiplies $y$. It divides when it crosses.", 2: "The $x$ isn't added to $y$. It multiplies it." },
  }),
  watch("ip-k", "So inversely proportional means $y = \\frac{k}{x}$, with $x$ on the bottom.", S => {
    alone(S); show(() => lines("w", row([atom("a", Y("y")), op("p", "\\propto"), F("o", "1", X("x"))]), yOver("g", K("k"), X("x"))))(S)
  }, 5.6),
  // w16_11 Q6
  ...inQuestion("6 $y$ is inversely proportional to $x$.\nGiven that $y = -50$ when $x = 3$, find $y$ when $x = -10$.", [
    qIntro("x3-intro", S => { alone(S) }, { say: TOGETHER }),
    putIn("x3-put", "It's $y = \\frac{k}{x}$. Put in the pair you know.", S => { keys(S, 3.6) }, {
      y: -50, x: 3, names: ["y", "x"], above: () => yOver("f", K("k"), X("x")),
      form: (a, b) => row([a, op("se", "="), frac("sf", atom("sk", K("k")), b)]),
      walk: [{ say: "Look for the $x$ that comes with a $y$." }],
    }),
    ask("x3-k", "So what is $k$?", S => { keys(S) }, {
      answer: -150, calc: true, neg: true,
      above: () => row([atom("sl", Y(-50)), op("se", "="), F("sr", K("k"), X(3))]), form: boxLine(K("k")),
      slips: [{ v: "150", say: "$-50 \\times 3$ is negative." }, { v: "−16.666666666666668", say: "$k$ is divided by $3$. Multiply $-50$ by $3$." }],
      walk: [{ say: "The $3$ divides $k$. Move it across, and it multiplies.", show: lit("sr") }],
    }),
    ask("x3-y", "Now use it. What is $y$ when $x = -10$?", S => { keys(S) }, {
      answer: 15, calc: true, neg: true,
      above: () => row([atom("gl", Y("y")), op("ge", "="), F("g", K("-150"), X("x"))]), form: boxLine(Y("y")),
      slips: [{ v: "−15", say: "A negative divided by a negative is positive." }, { v: "1500", say: "$\\frac{-150}{x}$ means $-150 \\div x$." }],
      walk: [{ say: "Put $-10$ in the place of $x$.", show: lit("g") }],
    }),
  ]),
  ...practise({ id: "x3b", say: OWN, ask: LINES, card: "3 $y$ is inversely proportional to $x$.\nGiven that $y = 30$ when $x = \\frac{1}{3}$, find $y$ when $x = 5$.", kind: prop({ to: "x", inv: true, at: ["1÷3", "30"], k: "10", want: ["5", "2"] }) },
    { id: "x3b-like", say: REAL, card: "3 $y$ is inversely proportional to $x$.\nGiven that $y = \\frac{1}{6}$ when $x = 30$, find $y$ when $x = 10$.", kind: prop({ to: "x", inv: true, at: ["30", "1÷6"], k: "5", want: ["10", "1÷2"] }) }),
]

// ── 3. Squares, cubes and roots ──────────────────────────────────────────

const sqTiles = (S: Scene, n: number, o: { keys?: boolean; eq?: number; blocks?: boolean } = {}) => { resetBeat(S); room(S, !!o.keys, o.eq ?? 0, o.keys ? 3 : undefined); return sqPic(S, n, !!o.blocks) }
const sqPic = (S: Scene, n: number, withBlocks: boolean) => {
  const blocks = withBlocks && n === 4 ? [0, 1].flatMap(r => [0, 1].map(cc => ({ c0: cc * 2, c1: cc * 2 + 2, r0: r * 2, r1: r * 2 + 2, col: YELLOW, label: "4" }))) : []
  return tiles(S, n * n, n, { maxRows: 4, minRows: 4, anchor: "mid", sides: true, blocks, cap: 44 })
}
const sqTable = (k: number) => table([trow("x", "$x$", [1, 2, 4], BLUE), trow("s", "$x^2$", [1, 4, 16], BLUE), trow("y", "$y$", [3, 12, 48], PINK), trow("k", "$y \\div x^2$", [3, 3, 3].map((v, i) => (i < k ? v : null)), YELLOW)])
const cubeB = (S: Scene, side: number, o: { keys?: boolean } = {}) => { resetBeat(S); room(S, !!o.keys, o.keys ? 2.4 : 0, o.keys ? 3 : undefined); cubes(S, side, side ** 3, { big: true, labs: true }) }
/** Type the formula a sentence makes: `lhs = [box]`. */
function formula(id: string, text: string, o: { lhs?: string; target: string; x?: string; ops: string[]; slips: { v: string; say: string }[]; walk: Walk; note?: string }): Beat {
  return askAlg(id, text, S => { keys(S, 2.6); if (o.note) say(S, o.note, "calm", 600) }, {
    target: o.target, vars: ["k", o.x ?? "x"], algOps: o.ops, form: "any", slips: o.slips,
    form2: (_S, box) => row([atom("qn", Y(o.lhs ?? "y")), op("qe", "="), box]),
    notes: () => "Start with $k$. Directly means $k$ times it. Inversely means $k$ over it.",
    walk: o.walk,
  })
}
const T8 = table([trow("x", "$x$", [2, 4, "p"], BLUE), trow("y", "$y$", [3, "\\tfrac{3}{4}", 48], PINK)])
const T10 = table([trow("x", "$x$", [2, 10], BLUE), trow("y", "$y$", [25, 1], PINK)])
const T11 = table([trow("p", "$p$", [12, "a", 48], PINK), trow("q", "$q$", [2, 7, "b"], BLUE)])

const POWERS: Beat[] = [
  ask("sq-4", "The side doubles from $2$ to $4$. How many times bigger is it?", S => { sqTiles(S, 4, { keys: true, eq: 2.2 }) }, {
    answer: 4, calc: true,
    form: (_S, box) => row([atom("ql", words("times bigger")), op("qe", "="), box]),
    slips: [{ v: "2", say: "A square of side $2$ has $4$ squares. This one has $16$." }, { v: "12", say: "That's how many more. How many times bigger is $16$ than $4$?" }, { v: "16", say: "That's all its squares. The smaller one had $4$." }],
    walk: [{ say: "Look for the old square inside the new one.", show: S => { sqPic(S, 4, true) } }],
    then: S => { sqPic(S, 4, true); say(S, "It's $2^2$ times bigger. The area goes with the square of the side.", "calm", 600) }, wait: 5200,
  }),
  ask("sq-div", "Here $y$ goes with $x^2$. What is $48 \\div 16$?", S => { keys(S, 2.4); sqTable(2)(S) }, {
    answer: 3, calc: true,
    form: (_S, box) => row([atom("ql", "48 \\div 16"), op("qe", "="), box]),
    slips: [{ v: "12", say: "That's $48 \\div 4$. Divide by $x^2$, which is $16$." }],
    walk: [{ say: "How many $16$s make $48$?", show: sqTable(2) }],
    then: S => { sqTable(3)(S); say(S, "Always $3$ again, so $y = 3x^2$.", "calm", 600) }, wait: 4600,
  }),
  // w18_11 Q3
  ...inQuestion("3 $y$ is directly proportional to the square of $x$.\nGiven that $y = 8$ when $x = 4$, find $y$ when $x = 3$.", [
    qIntro("x4-intro", S => { alone(S) }, { say: TOGETHER }),
    formula("x4-f", "Type the formula. It starts with $k$.", {
      target: "kx²", ops: ["x²", "÷"],
      slips: [{ v: "kx", say: "It's the square of $x$, so write $x^2$." }, { v: "k÷x²", say: "Directly proportional means $k$ times $x^2$." }, { v: "x²", say: "There's a number in it too. Put $k$ in front." }, { v: "k2x", say: "The square of $x$ is $x^2$, not $2x$." }],
      walk: [{ say: "Directly means $k$ times it, and it's the square of $x$." }],
    }),
    putIn("x4-put", "Put in the pair you know.", S => { keys(S, 3.4) }, {
      y: 8, x: 4, names: ["y", "x"], above: () => eqn("f", Y("y"), `${K("k")}${X("x")}^2`),
      form: (a, b) => row([a, op("se", "="), atom("sk", K("k")), op("sx", "\\times"), row([b, atom("s2", "2", { scale: 0.62, raise: 0.5 })], 0.03)]),
      walk: [{ say: "Look for the $x$ that comes with a $y$." }],
    }),
    ask("x4-k", "$4^2$ is $16$. So what is $k$?", S => { keys(S) }, {
      answer: 0.5, calc: true, dec: true,
      above: () => lines("ab", eqn("s", Y(8), `${K("k")} \\times ${X(4)}^2`), eqn("t", Y(8), `${K("k")} \\times 16`)), form: boxLine(K("k")),
      slips: [{ v: "2", say: "$k \\times 16 = 8$, so divide $8$ by $16$." }, { v: "128", say: "$k$ is multiplied by $16$. Divide $8$ by $16$." }],
      walk: [{ say: "The $16$ multiplies $k$. Move it across, and it divides.", show: lit("tr") }],
    }),
    ask("x4-y", "Now use it. What is $y$ when $x = 3$?", S => { keys(S) }, {
      answer: 4.5, calc: true, dec: true,
      above: () => eqn("f", Y("y"), `${K("\\tfrac{1}{2}")}${X("x")}^2`), form: boxLine(Y("y")),
      slips: [{ v: "1.5", say: "Square the $3$ first. $3^2$ is $9$." }, { v: "2.25", say: "Only $x$ is squared. It is $\\frac{1}{2} \\times 9$." }, { v: "18", say: "$k$ is $\\frac{1}{2}$. Half of $9$." }, { v: "3", say: "$3^2$ is $3 \\times 3$, not $3 \\times 2$." }],
      walk: [{ say: "Square the $3$ first, then take half.", show: lit("fr") }],
    }),
  ]),
  ...practise({ id: "x4b", say: OWN, ask: LINES, card: "8 $y$ is directly proportional to the square of $x$.\nWhen $x = 10$, $y = 20$.\nFind the value of $y$ when $x = 6$.", kind: prop({ to: "x²", at: ["10", "20"], k: "0.2", want: ["6", "7.2"] }) },
    { id: "x4b-like", say: REAL, card: "18 $b$ is directly proportional to the square of $a$.\nWhen $a = 3$, $b = 18$.\nFind $b$ when $a = 5$.", kind: prop({ y: "b", x: "a", to: "x²", at: ["3", "18"], k: "2", want: ["5", "50"] }) }),
  // cubes
  ask("cu-2", "A cube's side doubles from $1$ to $2$. How many small cubes fit?", S => { cubeB(S, 2, { keys: true }) }, {
    answer: 8, calc: true,
    form: (_S, box) => row([atom("ql", words("small cubes")), op("qe", "="), box]),
    slips: [{ v: "4", say: "That's one layer. There are two." }, { v: "6", say: "Count the small cubes, not the faces. There are $4$ in each layer." }, { v: "7", say: "One is hidden at the back." }, { v: "2", say: "It's $2$ along, $2$ back and $2$ up." }],
    walk: [{ say: "There are $4$ in each layer, and two layers.", show: S => { cubes(S, 2, 8, { big: true, labs: true }) } }],
    then: rule("It's $2^3$ times bigger. The volume goes with the cube of the side."), wait: 5200,
  }),
  // w15_11 Q9(c)
  ...inQuestion("(c) $M$ is directly proportional to $L^3$.\nHow many times larger is $M$ when $L$ is multiplied by $2$?", [
    qIntro("x5-intro", S => { alone(S) }, { say: "This past paper question is the same idea." }),
    ask("x5-ask", "How many times larger is $M$?", S => { keys(S, 2.4) }, {
      answer: 8, calc: true,
      form: (_S, box) => row([atom("ql", words("times larger")), op("qe", "="), box]),
      slips: [{ v: "2", say: "$M$ goes with $L^3$, not $L$. Cube the $2$." }, { v: "6", say: "$2^3$ is $2 \\times 2 \\times 2$, not $2 \\times 3$." }, { v: "4", say: "That is $2^2$. $M$ goes with the cube, $2^3$." }],
      walk: [{ say: "A cube with side $1$ grows to side $2$.", show: S => { cubes(S, 2, 8, { big: true, labs: true }) } }],
    }),
  ]),
  ...practise({ id: "x6", say: OWN, ask: LINES, card: "5 $y$ is directly proportional to the cube of $x$.\nWhen $x = 2$, $y = 4$.\nFind $y$ when $x = 3$.", kind: prop({ to: "x³", at: ["2", "4"], k: "1÷2", want: ["3", "27÷2"] }) },
    { id: "x6-like", say: REAL, card: "(d) $b$ is directly proportional to the cube of $a$.\nGiven that $b = 4$ when $a = 2$, find $b$ when $a = 5$.", kind: prop({ y: "b", x: "a", to: "x³", at: ["2", "4"], k: "1÷2", want: ["5", "125÷2"] }) }),
  // roots
  formula("wf-3", "$y$ is directly proportional to the square root of $x$. Type its formula.", {
    target: "k√(x)", ops: ["x²", "÷", "sqrt"], note: "Press $\\sqrt{\\phantom{x}}$ for a square root.",
    slips: [{ v: "kx²", say: "The square root of $x$ is $\\sqrt{x}$, not $x^2$." }, { v: "k÷√(x)", say: "That is inversely proportional. Directly means $k$ times $\\sqrt{x}$." }, { v: "kx", say: "It's the square root of $x$, so write $\\sqrt{x}$." }],
    walk: [{ say: "Directly means $k$ times it, and it's the square root of $x$." }],
  }),
  ...practise({ id: "x7", say: OWN, ask: LINES, card: "17 $y$ is directly proportional to the square root of $x$.\nWhen $x = 16$, $y = 2$.\nFind $y$ when $x = 25$.", kind: prop({ to: "√", at: ["16", "2"], k: "1÷2", want: ["25", "5÷2"] }) },
    { id: "x7-like", say: LIKE, card: "$y$ is directly proportional to the square root of $x$.\nWhen $x = 9$, $y = 6$.\nFind $y$ when $x = 49$.", kind: prop({ to: "√", at: ["9", "6"], k: "2", want: ["49", "14"] }) }),
  ask("rt-3", "It can be a cube root too. What is $\\sqrt[3]{8}$?", S => { keys(S) }, {
    answer: 2, slips: [{ v: "4", say: "That's half of $8$. Which number, cubed, makes $8$?" }, { v: "24", say: "That's $8 \\times 3$. Which number, cubed, makes $8$?" }],
    form: (_S, box) => row([atom("ql", "\\sqrt[3]{8}"), op("qe", "="), box]),
    walk: [{ say: "Which number, cubed, makes $8$?", show: lit("ql") }],
  }),
  ...practise({ id: "x7c", say: "Now use a cube root in one.", ask: LINES, made: true, card: "$y$ is directly proportional to the cube root of $x$.\nWhen $x = 8$, $y = 6$.\nFind $y$ when $x = 125$.", kind: prop({ to: "∛", at: ["8", "6"], k: "3", want: ["125", "15"] }) },
    { id: "x7c-like", say: LIKE, card: "$y$ is directly proportional to the cube root of $x$.\nWhen $x = 27$, $y = 12$.\nFind $y$ when $x = 64$.", kind: prop({ to: "∛", at: ["27", "12"], k: "4", want: ["64", "16"] }) }),
  // inverse square
  formula("wf-1", "$y$ is inversely proportional to the square of $x$. Type the formula.", {
    target: "k÷x²", ops: ["x²", "÷"],
    slips: [{ v: "kx²", say: "That is directly proportional. Inversely means $k$ over $x^2$." }, { v: "k÷x", say: "The square of $x$ is $x^2$." }, { v: "x²÷k", say: "$k$ goes on top, and $x^2$ on the bottom." }],
    walk: [{ say: "Inversely means $k$ over it, and it's the square of $x$." }],
  }),
  ...practise({ id: "x8", say: OWN, ask: "The answer here is the formula, with its number in.", card: "12 $y$ is inversely proportional to the square of $x$.\nThe table shows some values for $x$ and $y$.\n(a) Find the equation connecting $x$ and $y$.", scene: T8, kind: prop({ to: "x²", inv: true, at: ["2", "3"], k: "12", finds: [], beside: true }) },
    { id: "x8-like", say: LIKE, card: "$y$ is inversely proportional to the square of $x$.\nWhen $x = 3$, $y = 4$.\nFind the equation connecting $x$ and $y$.", kind: prop({ to: "x²", inv: true, at: ["3", "4"], k: "36", finds: [] }) }),
  // w15_11 Q9(b)
  ...inQuestion("(b) Complete the sentence below describing the relationship between $x$ and $y$.\n$y$ is inversely proportional to ......", [
    qIntro("x10-intro", S => { pic(S, 0); T10(S) }, { say: "This one is the other way round. Let's do it together." }),
    pickBeat("x10-try", "Each pair has to multiply to the same number. Does $x$ work?", S => { pic(S, 2.8); T10(S); show(() => lines("w", eqn("a", `${X(2)} \\times ${Y(25)}`, "50"), eqn("b", `${X(10)} \\times ${Y(1)}`, "10")))(S) }, {
      options: ["No", "Yes"], answer: 0, notes: { 1: "$50$ and $10$ aren't the same." },
    }),
    ask("x10-sq", "Now try $x^2$. What is $10^2 \\times 1$?", S => { keys(S, 3.2); T10(S) }, {
      answer: 100, calc: true,
      above: () => eqn("a", `${X(2)}^2 \\times ${Y(25)}`, "100"),
      form: (_S, box) => row([atom("ql", `${X(10)}^2 \\times ${Y(1)}`), op("qe", "="), box]),
      slips: [{ v: "20", say: "$10^2$ is $10 \\times 10$." }, { v: "10", say: "Square the $10$ first. $10^2$ is $100$." }],
      walk: [{ say: "$10^2$ is $10 \\times 10$.", show: lit("ql") }],
      then: rule("Both are $100$, so it's inversely proportional to $x^2$."), wait: 4800,
    }),
  ]),
  // s24_11 Q18
  ...practise({
    id: "x11", say: "Another table, with two letters to find.", ask: "Start with the formula for $p$.", card: "18 In this table, $p$ is directly proportional to $q^2$.\nCalculate the value of $a$ and the value of $b$.", scene: T11,
    kind: prop({ y: "p", x: "q", to: "x²", at: ["2", "12"], k: "3", finds: [{ u: "a", at: { q: "7" }, is: "147" }, { u: "b", at: { p: "48" }, is: "4", also: ["−4"] }], beside: true, back: ["a=3×7²", "a=147", "48=3b²", "b²=[16]", "b=4"] }),
  }, {
    id: "x11-like", say: LIKE, card: "$p$ is directly proportional to $q^2$.\nWhen $q = 3$, $p = 18$.\nWhen $q = 5$, $p = a$.\nWhen $q = b$, $p = 72$.\nCalculate the value of $a$ and the value of $b$.",
    kind: prop({ y: "p", x: "q", to: "x²", at: ["3", "18"], k: "2", finds: [{ u: "a", at: { q: "5" }, is: "50" }, { u: "b", at: { p: "72" }, is: "6", also: ["−6"] }], back: ["a=2×5²", "a=50", "72=2b²", "b²=[36]", "b=6"] }),
  }),
]

// ── 4. Brackets and letters ──────────────────────────────────────────────

const LETTERS: Beat[] = [
  formula("wf-4", "$y$ is inversely proportional to $(x + 1)^2$. Type its formula.", {
    target: "k÷(x+1)²", ops: ["x²", "÷"],
    slips: [
      { v: "k÷x²+1", say: "Keep the bracket. All of $(x + 1)^2$ goes on the bottom." },
      { v: "k÷(x+1)", say: "Square the bracket. It is $(x + 1)^2$." },
      { v: "k(x+1)²", say: "That is directly proportional. Inversely means $k$ over $(x + 1)^2$." },
      { v: "k÷x²", say: "Keep the whole bracket, $(x + 1)^2$." },
    ],
    walk: [{ say: "What goes on the bottom is all of $(x + 1)^2$, bracket and all." }],
  }),
  ...practise({ id: "x12", say: OWN, ask: LINES, card: "21 $y$ is inversely proportional to $(x + 1)^2$.\nGiven that $y = 2$ when $x = 3$, find $y$ when $x = 9$.", kind: prop({ to: "(x+1)²", inv: true, at: ["3", "2"], k: "32", want: ["9", "0.32"] }) },
    { id: "x12-like", say: REAL, card: "23 $y$ is inversely proportional to $(x + 1)^2$.\nWhen $x = 1$, $y = 5$.\nFind $y$ when $x = 9$.", kind: prop({ to: "(x+1)²", inv: true, at: ["1", "5"], k: "20", want: ["9", "0.2"] }) }),
  ...practise({ id: "x13", say: "Watch the minus in this one.", ask: LINES, card: "20 $y$ is inversely proportional to $(x - 3)^2$.\n$y = 4$ when $x = 7$.\nFind the value of $y$ when $x = -2$.", kind: prop({ to: "(x−3)²", inv: true, at: ["7", "4"], k: "64", want: ["−2", "2.56"] }) },
    { id: "x13-like", say: REAL, card: "15 $y$ is directly proportional to $(x - 1)^2$.\nWhen $x = 5$, $y = 32$.\nFind the value of $y$ when $x = -2$.", kind: prop({ to: "(x−1)²", at: ["5", "32"], k: "2", want: ["−2", "18"] }) }),
  ...practise({
    id: "x14", say: "Here the formula starts with $x$, not $y$.", ask: "So write $x = $ something with $k$.", card: "19 $x$ is inversely proportional to the square root of $y$.\nWhen $x = 2$, $y = 16$.\nFind $y$ when $x = 32$.",
    kind: prop({ y: "x", x: "y", to: "√", inv: true, at: ["16", "2"], k: "8", finds: [{ u: "y", at: { x: "32" }, is: "1÷16" }], back: ["32=8÷√(y)", "32√(y)=8", "√(y)=[1÷4]", "y=1÷16"], slips: [{ v: "y=1÷2", say: "$\\sqrt{y}$ is $\\frac{1}{4}$, so square it. Don't take its root." }] }),
  }, {
    id: "x14-like", say: LIKE, card: "$x$ is inversely proportional to the square root of $y$.\nWhen $x = 4$, $y = 9$.\nFind $y$ when $x = 6$.",
    kind: prop({ y: "x", x: "y", to: "√", inv: true, at: ["9", "4"], k: "12", finds: [{ u: "y", at: { x: "6" }, is: "4" }], back: ["6=12÷√(y)", "6√(y)=12", "√(y)=[2]", "y=4"] }),
  }),
  // w19_11 Q7
  ...inQuestion("7 $y$ is directly proportional to $x$.\nWhen $x = 4$, $y = t$.\nFind $x$, in terms of $t$, when $y = 2$.", [
    qIntro("x15-intro", S => { alone(S) }, { say: "Here $y$ is a letter, $t$. Let's do it together." }),
    askAlg("x15-k", "$y = kx$, with $x = 4$ and $y = t$. What is $k$?", S => { keys(S) }, {
      target: "t÷4", vars: ["t"], algOps: ["÷"], form: "any",
      above: () => eqn("s", Y("t"), `${K("k")} \\times ${X(4)}`), form2: boxLine(K("k")),
      slips: [{ v: "4t", say: "The $4$ multiplies $k$. It divides when it crosses." }, { v: "4÷t", say: "Divide $t$ by $4$, not $4$ by $t$." }],
      notes: () => "The $4$ multiplies $k$. Move it across to $t$, and it divides.",
      walk: [{ say: "The $4$ multiplies $k$. Move it across, and it divides.", show: lit("sr") }],
    }),
    askAlg("x15-x", "Now $y = 2$. What is $x$?", S => { keys(S, 4) }, {
      target: "8÷t", vars: ["t"], algOps: ["÷"], form: "any",
      above: () => lines("ab", row([atom("sl", Y(2)), op("se", "="), F("sr", "t", "4"), atom("sx", X("x"))]), eqn("m", "8", `t${X("x")}`)), form2: boxLine(X("x")),
      slips: [{ v: "t÷8", say: "The $t$ multiplies $x$, so divide $8$ by $t$." }, { v: "2t÷4", say: "That is $y$ times $k$. Here we want $x$, from $8 = tx$." }, { v: "8t", say: "The $t$ multiplies $x$. It divides when it crosses." }],
      notes: () => "It's $8 = tx$. Move the $t$ across, and it divides.",
      walk: [{ say: "The $4$ moved across, so it's $8 = tx$. Now move the $t$.", show: lit("mr") }],
    }),
  ]),
  ...practise({ id: "x16", say: OWN, ask: LINES, card: "10 $y$ is inversely proportional to $x$.\nWhen $x = 2$, $y = t$.\nFind an expression for $y$, in terms of $t$, when $x = 3$.", kind: prop({ to: "x", inv: true, at: ["2", "t"], k: "2t", want: ["3", "2t÷3"] }) },
    { id: "x16-like", say: LIKE, card: "$y$ is inversely proportional to $x$.\nWhen $x = 5$, $y = t$.\nFind an expression for $y$, in terms of $t$, when $x = 2$.", kind: prop({ to: "x", inv: true, at: ["5", "t"], k: "5t", want: ["2", "5t÷2"] }) }),
]

// ── check yourself ───────────────────────────────────────────────────────

const CHECK: Beat[] = checkUp("c", [
  { id: "c1", what: "direct proportion", say: "", made: true, card: "$y$ is directly proportional to $x$.\nWhen $x = 6$, $y = 15$.\nFind $y$ when $x = 10$.", kind: prop({ to: "x", at: ["6", "15"], k: "2.5", want: ["10", "25"] }),
    like: { id: "c1-like", say: "One more with direct proportion.", card: "$y$ is directly proportional to $x$.\nWhen $x = 4$, $y = 14$.\nFind $y$ when $x = 6$.", kind: prop({ to: "x", at: ["4", "14"], k: "3.5", want: ["6", "21"] }) } },
  { id: "c2", what: "inverse proportion", say: "", made: true, card: "$p$ is inversely proportional to $q$.\nWhen $q = 5$, $p = 12$.\nFind $p$ when $q = 8$.", kind: prop({ y: "p", x: "q", to: "x", inv: true, at: ["5", "12"], k: "60", want: ["8", "7.5"] }),
    like: { id: "c2-like", say: "One more with inverse proportion.", card: "$p$ is inversely proportional to $q$.\nWhen $q = 6$, $p = 7$.\nFind $p$ when $q = 4$.", kind: prop({ y: "p", x: "q", to: "x", inv: true, at: ["6", "7"], k: "42", want: ["4", "10.5"] }) } },
  { id: "c3", what: "the square of a letter", say: "", made: true, card: "$y$ is directly proportional to the square of $x$.\nWhen $x = 3$, $y = 45$.\nFind $y$ when $x = 4$.", kind: prop({ to: "x²", at: ["3", "45"], k: "5", want: ["4", "80"] }),
    like: { id: "c3-like", say: "One more with a square.", card: "$y$ is directly proportional to the square of $x$.\nWhen $x = 2$, $y = 12$.\nFind $y$ when $x = 5$.", kind: prop({ to: "x²", at: ["2", "12"], k: "3", want: ["5", "75"] }) } },
  { id: "c4", what: "a square root", say: "", made: true, card: "$y$ is inversely proportional to the square root of $x$.\nWhen $x = 25$, $y = 6$.\nFind $y$ when $x = 9$.", kind: prop({ to: "√", inv: true, at: ["25", "6"], k: "30", want: ["9", "10"] }),
    like: { id: "c4-like", say: "One more with a square root.", card: "$y$ is inversely proportional to the square root of $x$.\nWhen $x = 16$, $y = 5$.\nFind $y$ when $x = 100$.", kind: prop({ to: "√", inv: true, at: ["16", "5"], k: "20", want: ["100", "2"] }) } },
  { id: "c5", what: "a bracket", say: "", made: true, card: "$y$ is inversely proportional to $(x - 2)^2$.\nWhen $x = 6$, $y = 3$.\nFind $y$ when $x = 0$.", kind: prop({ to: "(x−2)²", inv: true, at: ["6", "3"], k: "48", want: ["0", "12"] }),
    like: { id: "c5-like", say: "One more with a bracket.", card: "$y$ is directly proportional to $(x + 2)^2$.\nWhen $x = 1$, $y = 18$.\nFind $y$ when $x = 3$.", kind: prop({ to: "(x+2)²", at: ["1", "18"], k: "2", want: ["3", "50"] }) } },
])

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
          "The formula comes first, with $k$. Directly means $k$ times it, like $y = kx^2$. Inversely means $k$ over it, like $y = \\frac{k}{x^2}$.",
          "The pair you know goes in, and gives you $k$.",
          "The formula with that $k$ works for every other pair.",
        ],
        foot: lookBack(S) || undefined,
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...DIRECT, ...INVERSE, ...POWERS, ...LETTERS, ...CHECK, ...END]

const PARTS: [string, string][] = [
  ["dp-two", "Directly proportional"],
  ["ip-pull", "Inversely proportional"],
  ["sq-4", "Squares, cubes and roots"],
  ["wf-4", "Brackets and letters"],
  ["c1", "Check yourself"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
