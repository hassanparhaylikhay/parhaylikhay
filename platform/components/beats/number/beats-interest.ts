/**
 * Interest, growth and decay (1.13 simple and compound interest, 1.17
 * exponential growth and decay), on the number board's year chart.
 *
 * A column for each year: the money put in is blue, each year's interest a
 * yellow piece stacked on top, value lost a pink ghost on the top. Simple
 * interest: the bank only ever pays on the blue, so the pieces are equal
 * (arrows + 20). Compound interest: it pays on the whole column, so each
 * piece is bigger; adding 10% makes 110%, which is × 1.1 (arrows × 1.1), and
 * n years is × 1.1ⁿ. Decay: × 0.9, the pink ghosts get smaller. When the
 * interest is small next to the start, the chart looks at just the top of
 * the columns (drawn cut with a zigzag).
 *
 * Exam questions (read from the papers, answers from the mark schemes):
 * w17_11 Q3(a) 24; s24_11 Q8 Ahmed 4120; s25_22 Q11(a) Zaya 5220;
 * s17_12 Q13(b) Anna 2%; w19_11 Q10(b) Meera 50; s23_21 Q2(d) Miguel 860;
 * w18_22 Q1(b) Kamal 1311.96; s18_21 Q2(a) Sami 109.95 or 109.96;
 * w20_22 Q1(d) Samuel and Nina 5.51 or 5.52; w25_22 Q16(a) x = 5;
 * w25_21 Q14 12 years.
 *
 * Colours: the money put in blue, interest yellow, value lost pink, results
 * white, green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode, type EBox } from "../equation"
import { type Scene, type YCol, type YSeg, type Verdict, BLUE, PINK, YELLOW, QUIET, resetBeat, years, later, groupNum } from "./scene"
import { type Beat, look, watch, room, ask, inQuestion, qIntro, withSay, tapYear, pw } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

/** The chart with room kept for the calculator pad (three rows) and a line of working. */
const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq, 3, true) }
const alone = (S: Scene) => { resetBeat(S); room(S, false, 0, 3, true) }
const n = (v: number) => groupNum(v)
const D = "\\text{\\textdollar}"
const r2 = (v: number) => Math.round(v * 100) / 100
/** Money in maths, to the cent when it has cents: $1311.96. */
const m = (v: number | string) => `${D}${typeof v === "number" ? (Number.isInteger(r2(v)) ? n(r2(v)) : groupNum(r2(v).toFixed(2))) : v}`
const words = (t: string) => `\\text{${t}}`
/** The calculator pad: digits, a point, × ÷ + −, and the power key. */
const CALC = { calc: true, dec: true, pow: true } as const
const NAME = (k: number) => (k === 0 ? "Start" : k === 1 ? "1 year" : `${k} years`)

/** A line of working: words = $ [box]. */
const moneyLine = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), atom("qd", D), box])
const pctLine = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", words(lead)), op("qe", "="), box, atom("qp", "\\%")])
const plainLine = (lead: string) => (_S: Scene, box: ENode) => row([atom("ql", lead), op("qe", "="), box])

/** Right to the cent; a near miss is "not yet" (give it to the cent). */
const cents = (ans: number, also: number[] = []) => (_S: Scene, v: number): Verdict => {
  if ([ans, ...also].some(a => Math.abs(v - a) < 0.0051)) return { v: "right" }
  if (Math.abs(v - ans) < 0.6) return { v: "notyet", say: "Nearly. Give it to the nearest cent, with two decimal places." }
  return { v: "wrong" }
}
/** Right to `dp` decimal places (or better); a rougher one is "not yet". */
const places = (exact: number, dp: number) => (_S: Scene, v: number): Verdict => {
  const unit = Math.pow(10, -dp)
  if (Math.abs(v - exact) < unit / 2 + 1e-9) return { v: "right" }
  if (Math.abs(v - exact) < unit * 6) return { v: "notyet", say: `Nearly. Give it to $${dp}$ decimal places, so it can be compared.` }
  return { v: "wrong" }
}

/**
 * Columns for a start P and what each year adds (interest yellow) or takes
 * away (value lost, a pink ghost over what is left). Column k is the last;
 * with `grow` it slides in from the one before and its new piece grows.
 */
function addCols(S: Scene, P: number, adds: number[], k: number, o: {
  grow?: boolean
  /** which columns show their value: all, the first and last, none, or all but the newest */
  tops?: "all" | "ends" | "none" | "old" | "first"
  /** write each piece's value in it ("new": all but the newest one) */
  inTex?: boolean | "old"
  names?: (i: number) => string
  fmt?: (v: number) => string
  startTex?: string
  pulse?: (i: number, j: number) => boolean
} = {}): YCol[] {
  const fmt = o.fmt ?? m
  const cols: YCol[] = []
  const decay = adds.some(a => a < 0)
  let val = P
  const at = S.time + 1.3
  for (let i = 0; i <= k; i++) {
    if (i > 0) val += adds[i - 1]
    const newest = i === k && i > 0
    const grows = newest && !!o.grow
    const texOn = (j: number) => o.inTex === true || (o.inTex === "old" && !(newest && j === i - 1))
    let segs: YSeg[]
    if (!decay) {
      segs = [
        { v: P, col: BLUE, tex: o.startTex, pulse: o.pulse?.(i, -1) },
        ...adds.slice(0, i).map((a, j): YSeg => ({ v: a, col: YELLOW, tex: texOn(j) ? n(r2(a)) : undefined, at: grows && j === i - 1 ? at : undefined, pulse: o.pulse?.(i, j) })),
      ]
    } else {
      segs = [{ v: val, col: BLUE, at: grows ? at : undefined, pulse: o.pulse?.(i, -1) }, ...(i > 0 ? [{ v: -adds[i - 1], col: PINK, gone: true, at: grows ? at : undefined, tex: texOn(i - 1) ? n(r2(-adds[i - 1])) : undefined, pulse: o.pulse?.(i, i - 1) } as YSeg] : [])]
    }
    const t = o.tops ?? "all"
    const showTop = t === "all" || (t === "ends" && (i === 0 || i === k)) || (t === "old" && !newest) || (t === "first" && i === 0)
    cols.push({ id: `c${i}`, segs, name: (o.names ?? NAME)(i), top: showTop ? fmt(val) : undefined, topAt: grows ? at + 0.9 : undefined, from: i > 0 ? `c${i - 1}` : undefined })
  }
  return cols
}
const equal = (I: number, k: number) => Array(k).fill(I) as number[]
/** Compound: the interest each year on a start P at rate r (0.1 for 10%). */
const compound = (P: number, r: number, k: number) => Array.from({ length: k }, (_, j) => P * Math.pow(1 + r, j) * r)
/** Make pieces breathe: in column `col`, these pieces (-1 is the start). */
const breatheIn = (col: string, js: number[]) => (S: Scene) => {
  // piece -1 is the start; piece k is the k-th added on top (or the ghost lost)
  for (const c of S.years?.cols ?? []) c.segs.forEach((sg, j) => { sg.pulse = c.id === col && js.includes(j - 1) })
}
/** Every yellow piece breathes (or every ghost). */
const breatheAll = (col: string) => (S: Scene) => {
  for (const c of S.years?.cols ?? []) c.segs.forEach(sg => { sg.pulse = sg.col === col })
}
const arrowsOf = (k: number, tex: string, t0 = 0, gap = 0.7) => (S: Scene) => Array.from({ length: k }, (_, i) => ({ from: `c${i}`, to: `c${i + 1}`, tex, t0: S.time + t0 + i * gap }))
const keepArrows = (k: number, tex: string) => Array.from({ length: k }, (_, i) => ({ from: `c${i}`, to: `c${i + 1}`, tex }))

// ── 1. What interest is ──────────────────────────────────────────────────

const P5 = 500, I5 = 20
const brace5 = (k: number) => [{ col: `c${k}`, lo: 0, hi: P5, tex: "4\\% \\text{ of this}" }]
const si = (k: number, o: Parameters<typeof addCols>[4] & { brace?: number; arrows?: boolean } = {}) => (S: Scene) =>
  years(S, addCols(S, P5, equal(I5, 3), k, o), { slots: 4, hi: 640, braces: o.brace !== undefined ? brace5(o.brace) : [], arrows: o.arrows ? keepArrows(k, `+${I5}`) : [] })

const INTRO: Beat[] = [
  watch("in-intro", `You put $${m(500)}$ in a bank.`, S => { keys(S); si(0)(S) }, 3.6),
  watch("in-name", "Each year, the bank adds some money for keeping it there. That money is called *interest*.", S => { keys(S); si(1, { grow: true, tops: "first" })(S) }, 5.4),
  watch("in-rate", "This bank pays $4\\%$ per year. Each year it adds $4\\%$ of the money you put in.", S => { keys(S); si(1, { tops: "first", brace: 1 })(S) }, 5.2),
  ask("in-4", `What is $4\\%$ of $${m(500)}$?`, S => { keys(S); si(1, { tops: "first", brace: 1 })(S) }, {
    ...CALC, answer: 20, form: moneyLine("Interest"),
    slips: [{ v: "4", say: "That's $4\\%$ of $100$. We have $500$." }, { v: "2000", say: "$4\\%$ is a small part of $500$. Share $500$ into $100$ first." }],
    walk: [
      { say: "$1\\%$ is $500$ shared into $100$ equal parts.", show: breatheIn("c1", [-1]) },
      { say: "$4\\%$ is four of those parts.", show: breatheIn("c1", [0]) },
    ],
    then: S => si(1, { inTex: true, brace: 1 })(S),
  }),
]

// ── 2. Simple interest ───────────────────────────────────────────────────

const SIMPLE: Beat[] = [
  watch("si-intro", "With *simple interest*, it is always $4\\%$ of the $\\text{\\textdollar}500$ you first put in.", S => { keys(S); si(1, { inTex: true, brace: 1 })(S) }, 4.8),
  tapYear("si-tap", "Year $2$ comes. Tap the money the bank pays its $4\\%$ on.", S => { keys(S); si(1, { inTex: true })(S) }, {
    right: ["c1:0"],
    notes: { "c1:1": "With simple interest, the interest itself earns nothing. Only the money put in does.", c0: "Use the money in the bank after $1$ year." },
    then: S => si(2, { inTex: true, grow: true, brace: 2 })(S),
    wait: 4200,
  }),
  ask("si-3", "Another year goes by. What is in the bank after $3$ years?", S => { keys(S); si(3, { inTex: "old", grow: true, tops: "old" })(S) }, {
    ...CALC, answer: 560, form: moneyLine("Value"),
    slips: [{ v: "60", say: "That's the interest. The bank has the $\\text{\\textdollar}500$ too." }, { v: "540", say: "That's after $2$ years. One more year of interest." }],
    walk: [
      { say: "Every year adds the same $\\text{\\textdollar}20$.", show: breatheAll(YELLOW) },
      { say: "Add three lots of $\\text{\\textdollar}20$ to the $\\text{\\textdollar}500$.", show: breatheIn("c3", [-1]) },
    ],
    then: S => si(3, { inTex: true })(S),
  }),
  watch("si-same", "The pieces are all the same size, because each one is $4\\%$ of the same $\\text{\\textdollar}500$.", S => { keys(S); si(3, { inTex: true, arrows: true })(S) }, 5),
  ask("si-int", "How much interest is that altogether?", S => { keys(S); si(3, { inTex: true, arrows: true })(S) }, {
    ...CALC, answer: 60, form: moneyLine("Interest"),
    slips: [{ v: "560", say: "That's all the money in the bank. The interest is only the yellow." }, { v: "20", say: "That's one year. There are three pieces." }],
    walk: [
      { say: "The interest is the yellow pieces.", show: breatheAll(YELLOW) },
      { say: "Each piece is $\\text{\\textdollar}20$. Count them.", show: breatheIn("c3", [0, 1, 2]) },
    ],
  }),
  watch("si-rule1", "So the interest is one year's interest, times the number of years.", S => {
    keys(S); si(3, { inTex: true, arrows: true })(S)
    S.eqFn = () => row([atom("a", words("Interest")), op("e1", "="), atom("b", "20"), op("x", "\\times"), atom("c", "3"), op("e2", "="), atom("d", "60")])
    look(S, ["eq"])
  }, 5),
  watch("si-rule2", "The *value* at the end is the money put in, plus the interest.", S => {
    keys(S); si(3, { inTex: true, arrows: true })(S)
    S.eqFn = () => row([atom("a", words("Value")), op("e1", "="), atom("b", "500"), op("x", "+"), atom("c", "60"), op("e2", "="), atom("d", "560")])
    look(S, ["eq"])
  }, 5),
]

// exam: w17_11 Q3(a)
const Q_W17 = `(a) Find the simple interest on $${m(200)}$ for $3$ years at $4\\%$ per year.`
const w17 = (k: number, o: Parameters<typeof addCols>[4] & { lo?: number; brace?: boolean } = {}) => (S: Scene) =>
  years(S, addCols(S, 200, equal(8, 3), k, o), { slots: 4, lo: o.lo ?? 0, hi: o.lo ? 228 : 260, braces: o.brace ? [{ col: `c${k}`, lo: 0, hi: 200, tex: "4\\% \\text{ of this}" }] : [] })
// exam: s24_11 Q8
const Q_S24 = `Ahmed invests $${m(4000)}$ at a rate of $1.5\\%$ per year simple interest. Calculate the value of the investment after $2$ years.`
const s24 = (k: number, o: Parameters<typeof addCols>[4] = {}) => (S: Scene) => years(S, addCols(S, 4000, equal(60, 2), k, o), { slots: 3, lo: 3870, hi: 4135 })
// exam: s25_22 Q11(a)
const Q_S25 = `(a) Zaya invests $${m(4500)}$ in a savings account. The account pays simple interest at a rate of $3.2\\%$ per year. Calculate the value of the investment at the end of $5$ years.`
const s25 = (k: number, o: Parameters<typeof addCols>[4] = {}) => (S: Scene) => years(S, addCols(S, 4500, equal(144, 5), k, { tops: "ends", ...o }), { slots: 6, lo: 3750, hi: 5280 })

const SIMPLE_X: Beat[] = [
  ...inQuestion(Q_W17, [
    qIntro("x1-intro", S => { keys(S); w17(0)(S) }),
    ask("x1-1", `What is $4\\%$ of $${m(200)}$?`, S => { keys(S); w17(1, { grow: true, tops: "first", brace: true })(S) }, {
      ...CALC, answer: 8, form: moneyLine("Interest"),
      slips: [{ v: "4", say: "That's $4\\%$ of $100$. We have $200$." }, { v: "800", say: "$4\\%$ is a small part of $200$." }],
      walk: [
        { say: "$1\\%$ of $200$ is $200$ shared into $100$.", show: breatheIn("c1", [-1]) },
        { say: "$4\\%$ is four of those.", show: breatheIn("c1", [0]) },
      ],
      then: S => w17(1, { inTex: true, tops: "first" })(S),
    }),
    watch("x1-zoom", "The interest is small, so let's look at the tops.", S => { keys(S); w17(3, { inTex: true, tops: "first", lo: 174 })(S) }, 5),
    ask("x1-3", "What is the simple interest for $3$ years?", S => { keys(S); w17(3, { inTex: true, tops: "first", lo: 174 })(S) }, {
      ...CALC, answer: 24, form: moneyLine("Interest"),
      slips: [{ v: "224", say: "That's all the money at the end. The question asks for the interest." }, { v: "8", say: "That's one year. There are $3$ years." }],
      walk: [
        { say: "The interest is the yellow pieces.", show: breatheAll(YELLOW) },
        { say: "Three pieces of $\\text{\\textdollar}8$.", show: breatheIn("c3", [0, 1, 2]) },
      ],
    }),
  ]),
  ...inQuestion(Q_S24, [
    qIntro("x2-intro", S => { keys(S); s24(0)(S) }),
    ask("x2-1", "What is the interest each year?", S => { keys(S); s24(2, { tops: "first" })(S) }, {
      ...CALC, answer: 60, form: moneyLine("Interest"),
      slips: [{ v: "40", say: "That's $1\\%$. We want $1.5\\%$." }, { v: "6000", say: "$1.5\\%$ is a small part of $4000$." }],
      walk: [
        { say: "$1\\%$ of $4000$ is $4000$ shared into $100$.", show: breatheIn("c1", [-1]) },
        { say: "$1.5\\%$ is one and a half of those.", show: breatheIn("c1", [0]) },
      ],
      then: S => s24(2, { tops: "first", inTex: true })(S),
    }),
    ask("x2-val", "What is the investment worth after $2$ years?", S => { keys(S); s24(2, { tops: "first", inTex: true })(S) }, {
      ...CALC, answer: 4120, form: moneyLine("Value"),
      slips: [{ v: "120", say: "That's the interest. The value is all the money: add it to the $\\text{\\textdollar}4000$." }, { v: "4060", say: "That's after $1$ year. There are $2$." }],
      walk: [
        { say: "Two years of interest are the yellow pieces.", show: breatheAll(YELLOW) },
        { say: "Add them to the $\\text{\\textdollar}4000$ put in.", show: breatheIn("c2", [-1]) },
      ],
      then: S => s24(2, { inTex: true })(S),
    }),
  ]),
  ...inQuestion(Q_S25, [
    qIntro("x3-intro", S => { keys(S); s25(0)(S) }),
    ask("x3-1", "What is the interest each year?", S => { keys(S); s25(5, { tops: "first" })(S) }, {
      ...CALC, answer: 144, form: moneyLine("Interest"),
      slips: [{ v: "45", say: "That's $1\\%$. We want $3.2\\%$." }],
      walk: [
        { say: "Each year it pays $3.2\\%$ of the $\\text{\\textdollar}4500$.", show: breatheIn("c1", [-1]) },
        { say: "$3.2\\%$ is $3.2$ out of every $100$.", show: breatheIn("c1", [0]), tex: "4500 \\times 3.2 \\div 100" },
      ],
      then: S => s25(5, { tops: "first", inTex: true })(S),
    }),
    ask("x3-val", "What is it worth after $5$ years?", S => { keys(S); s25(5, { tops: "first", inTex: true })(S) }, {
      ...CALC, answer: 5220, form: moneyLine("Value"),
      slips: [{ v: "720", say: "That's the interest. The value adds it to the $\\text{\\textdollar}4500$." }, { v: "4644", say: "That's after $1$ year. There are $5$." }],
      walk: [
        { say: "Five equal pieces of $\\text{\\textdollar}144$.", show: breatheAll(YELLOW) },
        { say: "Add them to the $\\text{\\textdollar}4500$ put in.", show: breatheIn("c5", [-1]) },
      ],
      then: S => s25(5, { inTex: true })(S),
    }),
  ]),
]

// ── 3. Working backwards ─────────────────────────────────────────────────

const Q_S17 = `(b) Anna invests $${m(150)}$ in an account that pays simple interest. She leaves the money in the account for $4$ years. At the end of $4$ years she has $${m(162)}$. Work out the rate of simple interest paid per year.`
/** Anna: the start and the end, the four equal pieces in the end column. */
const anna = (o: { tex?: boolean; pulse?: boolean } = {}) => (S: Scene) => years(S, [
  { id: "c0", segs: [{ v: 150, col: BLUE }], name: "Start", top: m(150) },
  { id: "c4", segs: [{ v: 150, col: BLUE }, ...equal(3, 4).map((v): YSeg => ({ v, col: YELLOW, tex: o.tex ? "3" : undefined, pulse: o.pulse }))], name: "4 years", top: m(162), from: "c0" },
], { slots: 2, lo: 137, hi: 164 })
const Q_W19 = `(b) Meera invests some money at a rate of $2\\%$ per year simple interest. How many years does it take for her investment to double in value?`
/** Meera: her money as 100%, `k` pieces of 2% on it, the dashed line where it has doubled. */
const meera = (k: number) => (S: Scene) => years(S, [
  { id: "c1", segs: [{ v: 100, col: BLUE, tex: "100\\%" }, ...equal(2, k).map((v): YSeg => ({ v, col: YELLOW }))], name: NAME(k) },
], { slots: 2, hi: 212, target: { v: 200, tex: "\\text{double}", col: QUIET } })
/** Grow Meera's column one piece at a time up to `to` pieces. */
function stackTo(S: Scene, from: number, to: number, dt: number) {
  for (let q = from + 1; q <= to; q++) later(S, 0.4 + (q - from) * dt, S2 => {
    const c = S2.years?.cols.find(x => x.id === "c1")
    if (!c) return
    c.segs.push({ v: 2, col: YELLOW })
    c.name = NAME(q)
  })
}
const Q_S23 = `(d) Miguel invests $${D}x$ in an account paying simple interest at a rate of $1.2\\%$ per year. At the end of $3$ years, he has $${m(890.96)}$ in the account. Calculate the value of $x$.`
/** Miguel: x as 100%, three pieces of 1.2% on it. */
const miguel = (o: { tex?: boolean; all?: boolean } = {}) => (S: Scene) => years(S, [
  { id: "c0", segs: [{ v: 100, col: BLUE, tex: "100\\%" }], name: "Start", top: `${D}x` },
  { id: "c3", segs: [{ v: 100, col: BLUE, tex: "100\\%" }, ...equal(1.2, 3).map((v): YSeg => ({ v, col: YELLOW, tex: o.tex ? "1.2\\%" : undefined }))], name: "3 years", top: m(890.96), from: "c0" },
], { slots: 2, lo: 96.2, hi: 104.4, braces: o.all ? [{ col: "c3", lo: 0, hi: 103.6, tex: "103.6\\%" }] : [] })

const BACK: Beat[] = [
  ...inQuestion(Q_S17, [
    qIntro("x4-intro", S => { keys(S); anna()(S) }),
    ask("x4-int", "How much interest did Anna get altogether?", S => { keys(S); anna()(S) }, {
      ...CALC, answer: 12, form: moneyLine("Interest"),
      slips: [{ v: "162", say: "That's all her money. The interest is only the yellow." }],
      walk: [
        { say: "The interest is the yellow part on top.", show: S => { anna({ pulse: true })(S) } },
        { say: "Take the $\\text{\\textdollar}150$ she put in away from $\\text{\\textdollar}162$.", show: breatheIn("c4", [-1]) },
      ],
    }),
    ask("x4-1", "That came in $4$ equal pieces. How much is one?", S => { keys(S); anna()(S) }, {
      ...CALC, answer: 3, form: moneyLine("Each year"),
      slips: [{ v: "48", say: "The $\\text{\\textdollar}12$ is shared into $4$ pieces, not times $4$." }],
      walk: [
        { say: "$\\text{\\textdollar}12$ of interest, in $4$ equal pieces.", show: breatheAll(YELLOW) },
        { say: "Share $12$ into $4$.", show: breatheIn("c4", [0]) },
      ],
      then: S => anna({ tex: true })(S),
    }),
    ask("x4-pct", "What percent of $150$ is $3$?", S => { keys(S); anna({ tex: true })(S) }, {
      ...CALC, answer: 2, form: pctLine("Rate"),
      slips: [{ v: "0.02", say: "That's the fraction. As a percent, times it by $100$." }, { v: "8", say: "Use one year's $\\text{\\textdollar}3$, not all four years." }],
      walk: [
        { say: "$1\\%$ of $150$ is $1.5$.", show: breatheIn("c4", [-1]) },
        { say: "How many lots of $1.5$ make $3$?", show: breatheIn("c4", [0]) },
      ],
    }),
  ]),
  ...inQuestion(Q_W19, [
    qIntro("x5-intro", S => { keys(S); meera(0)(S) }),
    {
      id: "x5-grow",
      say: "Each year adds $2\\%$ of what she put in.",
      enter: S => { keys(S); meera(0)(S); stackTo(S, 0, 3, 1.1); look(S) },
      cta: "", ctaAfter: 4.6,
    },
    ask("x5-ask", "To double, it needs $100\\%$ more. How many years?", S => { keys(S); meera(3)(S) }, {
      ...CALC, answer: 50, form: (_S, box) => row([box, atom("qy", words(" years"))]),
      slips: [{ v: "2", say: "Each year adds $2\\%$. How many of those make $100\\%$?" }, { v: "200", say: "We need $100\\%$ more, in steps of $2\\%$." }],
      walk: [
        { say: "Each year's piece is $2\\%$.", show: breatheIn("c1", [1]) },
        { say: "Doubling needs $100\\%$ more, up to the dashed line.", show: breatheIn("c1", [-1]) },
      ],
      then: S => stackTo(S, 3, 50, 0.05),
      wait: 4400,
    }),
  ]),
  ...inQuestion(Q_S23, [
    qIntro("x6-intro", S => { keys(S); miguel()(S) }),
    ask("x6-pct", "Three years of $1.2\\%$ is how many percent of $x$?", S => { keys(S); miguel()(S) }, {
      ...CALC, answer: 3.6, form: pctLine("Interest"),
      walk: [
        { say: "Each year's piece is $1.2\\%$ of $x$.", show: breatheIn("c3", [0]) },
        { say: "There are three of them.", show: breatheAll(YELLOW) },
      ],
      then: S => miguel({ tex: true })(S),
    }),
    ask("x6-all", `So $${m(890.96)}$ is what percent of $x$?`, S => { keys(S); miguel({ tex: true })(S) }, {
      ...CALC, answer: 103.6, form: pctLine(`${m(890.96)}`),
      slips: [{ v: "3.6", say: "That's only the interest. The blue $100\\%$ is in there too." }],
      walk: [
        { say: "The blue part is all of $x$, which is $100\\%$.", show: breatheIn("c3", [-1]) },
        { say: "Add the $3.6\\%$ on top.", show: breatheAll(YELLOW) },
      ],
      then: S => miguel({ tex: true, all: true })(S),
    }),
    ask("x6-x", `$103.6\\%$ of $x$ is $${m(890.96)}$. What is $x$?`, S => { keys(S, 3.4); miguel({ tex: true, all: true })(S) }, {
      ...CALC, answer: 860, form: plainLine("x"),
      above: () => row([atom("a1", "1.036"), op("ax", "\\times"), atom("a2", "x"), op("ae", "="), atom("a3", "890.96")]),
      slips: [{ v: "923.03", say: "That adds $3.6\\%$ on. Here the $3.6\\%$ is already in the $\\text{\\textdollar}890.96$." }],
      walk: [
        { say: "$103.6\\%$ of $x$ is $1.036 \\times x$.", show: S => { S.eqLit = ["a1", "a2"] } },
        { say: "Move $1.036$ across the $=$. Multiplying becomes dividing.", show: S => { S.eqLit = ["a1", "a3"] } },
      ],
    }),
  ]),
]

// ── 4. Compound interest ─────────────────────────────────────────────────

const P1 = 1000
const CI = compound(P1, 0.1, 3)
const ci = (k: number, o: Parameters<typeof addCols>[4] & { brace?: "whole" | "blue"; arrows?: boolean; t0?: number } = {}) => (S: Scene) => {
  const cols = addCols(S, P1, CI, k, o)
  const top = P1 + CI.slice(0, k).reduce((a, b) => a + b, 0)
  years(S, cols, {
    slots: 4, lo: 640, hi: 1400,
    braces: o.brace ? [{ col: `c${k}`, lo: 640, hi: o.brace === "whole" ? top : P1, tex: "10\\% \\text{ of this}" }] : [],
    arrows: o.arrows ? (o.t0 !== undefined ? arrowsOf(k, "\\times 1.1", o.t0, 0.9)(S) : keepArrows(k, "\\times 1.1")) : [],
  })
}
/** Ten years each way: equal pieces against growing ones. */
const tenYears = (S: Scene) => years(S, [
  { id: "sim", segs: [{ v: 1000, col: BLUE }, ...equal(100, 10).map((v): YSeg => ({ v, col: YELLOW }))], name: "Simple", top: m(2000) },
  { id: "com", segs: [{ v: 1000, col: BLUE }, ...compound(1000, 0.1, 10).map((v): YSeg => ({ v, col: YELLOW }))], name: "Compound", top: m(Math.round(1000 * Math.pow(1.1, 10))) },
], { slots: 2, hi: 2750 })

const COMPOUND: Beat[] = [
  watch("ci-intro", `Here is $${m(1000)}$ in a bank that pays $10\\%$ per year.`, S => { keys(S); ci(0)(S) }, 4),
  ask("ci-1", "What is the interest in year $1$?", S => { keys(S); ci(1, { grow: true, tops: "first", brace: "blue" })(S) }, {
    ...CALC, answer: 100, form: moneyLine("Interest"),
    walk: [
      { say: "$10\\%$ is one tenth.", show: breatheIn("c1", [-1]) },
      { say: "Share $1000$ into $10$.", show: breatheIn("c1", [0]) },
    ],
    then: S => ci(1, { inTex: true })(S),
  }),
  watch("ci-name", "This bank pays *compound interest*. Next year it pays $10\\%$ of everything in the bank, the interest too.", S => { keys(S); ci(1, { inTex: true, brace: "whole" })(S) }, 5.6),
  tapYear("ci-tap", "Tap all the money it pays $10\\%$ on in year $2$.", S => { keys(S); ci(1, { inTex: true })(S) }, {
    right: ["c1:0", "c1:1"], all: true,
    more: "That's part of it. The interest from year $1$ is in the bank too.",
    notes: { c0: "Use the money in the bank after $1$ year." },
    then: S => later(S, 0.8, ci(2, { inTex: "old", grow: true, tops: "old", brace: "whole" })),
    wait: 4400,
  }),
  ask("ci-2", "So what is the interest in year $2$?", S => { keys(S); ci(2, { inTex: "old", tops: "old" })(S) }, {
    ...CALC, answer: 110, form: moneyLine("Interest"),
    slips: [{ v: "100", say: "That's $10\\%$ of the $\\text{\\textdollar}1000$ only. This time it is $10\\%$ of all $\\text{\\textdollar}1100$." }],
    walk: [
      { say: "Everything in the bank after year $1$ is $\\text{\\textdollar}1100$.", show: breatheIn("c2", [-1, 0]) },
      { say: "$10\\%$ is one tenth of it.", show: breatheIn("c2", [1]) },
    ],
    then: S => ci(2, { inTex: true })(S),
  }),
  watch("ci-big", "This piece is bigger than the first one. The interest has earned interest too.", S => { keys(S); ci(2, { inTex: true, pulse: (i, j) => i === 2 && j === 1 })(S) }, 5),
  ask("ci-3", "What is the interest in year $3$?", S => { keys(S); ci(3, { inTex: "old", grow: true, tops: "old" })(S) }, {
    ...CALC, answer: 121, form: moneyLine("Interest"),
    slips: [{ v: "110", say: "That's last year's. This year it is $10\\%$ of $\\text{\\textdollar}1210$." }, { v: "100", say: "That's $10\\%$ of the $\\text{\\textdollar}1000$ only. Use everything in the bank." }],
    walk: [
      { say: "Everything in the bank is now $\\text{\\textdollar}1210$.", show: breatheIn("c3", [-1, 0, 1]) },
      { say: "Take one tenth of it.", show: breatheIn("c3", [2]) },
    ],
    then: S => ci(3, { inTex: true, tops: "old" })(S),
  }),
  ask("ci-tot", "So how much is in the bank after $3$ years?", S => { keys(S); ci(3, { inTex: true, tops: "old" })(S) }, {
    ...CALC, answer: 1331, form: moneyLine("Value"),
    slips: [{ v: "1300", say: "That's what simple interest would give. Add the real pieces: $100$, $110$ and $121$." }],
    walk: [
      { say: "After year $2$ there was $\\text{\\textdollar}1210$.", show: breatheIn("c3", [-1, 0, 1]) },
      { say: "Add year $3$'s piece.", show: breatheIn("c3", [2]) },
    ],
    then: S => ci(3, { inTex: true })(S),
  }),
  watch("ci-vs", "Over $10$ years the gap gets big, because compound interest adds a bigger piece every year.", S => { keys(S); tenYears(S) }, 6),
]

// ── 5. The multiplier ────────────────────────────────────────────────────

const MULT: Beat[] = [
  watch("cm-110", "Each year, the money and $10\\%$ more make $110\\%$ of it.", S => {
    keys(S)
    years(S, [
      { id: "c0", segs: [{ v: 1000, col: BLUE, tex: "100\\%" }], name: "Start", top: m(1000) },
      { id: "c1", segs: [{ v: 1000, col: BLUE, tex: "100\\%" }, { v: 100, col: YELLOW, tex: "10\\%" }], name: "1 year", top: m(1100), from: "c0" },
    ], { slots: 4, lo: 640, hi: 1400, braces: [{ col: "c1", lo: 640, hi: 1100, tex: "110\\%" }] })
  }, 5),
  watch("cm-11", "$110\\%$ of a number is $1.1$ times it, just as $85\\%$ of $800$ was $0.85 \\times 800$.", S => {
    keys(S, 3.4)
    years(S, [
      { id: "c0", segs: [{ v: 1000, col: BLUE, tex: "100\\%" }], name: "Start", top: m(1000) },
      { id: "c1", segs: [{ v: 1000, col: BLUE, tex: "100\\%" }, { v: 100, col: YELLOW, tex: "10\\%" }], name: "1 year", top: m(1100), from: "c0" },
    ], { slots: 4, lo: 640, hi: 1400, braces: [{ col: "c1", lo: 640, hi: 1100, tex: "110\\%" }] })
    S.eqFn = () => row([atom("a", "110\\%"), op("e1", "="), frac("f", atom("ft", "110"), atom("fb", "100")), op("e2", "="), atom("b", "1.1")])
    look(S, ["eq"])
  }, 6),
  watch("cm-arrows", "So each year, the money is multiplied by $1.1$. We call $1.1$ the *multiplier*.", S => { keys(S); ci(3, { inTex: true, arrows: true, t0: 0.4 })(S) }, 5.6),
  ask("cm-pow", "Three lots of $\\times 1.1$ can be written as a power of $1.1$. What is the power?", S => {
    keys(S, 3.4); ci(3, { inTex: true, arrows: true })(S)
  }, {
    ...CALC, answer: 3,
    form: (S, box) => row([atom("p0", "1000"), op("px", "\\times"), atom("pb", "1.1"), { ...(box as EBox), scale: 0.6, raise: 0.45 }]),
    above: () => row([atom("a0", "1000"), op("ax1", "\\times"), atom("a1", "1.1"), op("ax2", "\\times"), atom("a2", "1.1"), op("ax3", "\\times"), atom("a3", "1.1")]),
    slips: [{ v: "1", say: "Count the $1.1$s." }],
    walk: [
      { say: "Count the arrows: one for each year.", show: S => { S.eqLit = ["a1", "a2", "a3"] } },
      { say: "A power counts how many times a number is multiplied.", show: S => { S.eqLit = ["a1", "a2", "a3"] } },
    ],
  }),
  ask("cm-calc", "Now use the power key. What is $1000 \\times 1.1^3$?", S => { keys(S, 3.4); ci(3, { inTex: true, arrows: true, tops: "old" })(S) }, {
    ...CALC, answer: 1331, form: moneyLine("Value"),
    above: () => row([atom("a0", "1000"), op("ax", "\\times"), pw("pp", "1.1", "3")]),
    slips: [{ v: "1003.3", say: "That's $1000 + 1.1 \\times 3$. Multiply by $1.1$ three times." }, { v: "3300", say: "That's $1000 \\times 3.3$. The power means $1.1 \\times 1.1 \\times 1.1$." }],
    walk: [
      { say: "Type $1000$, then $\\times$, then $1.1$.", show: S => { S.eqLit = ["a0", "ppb"] } },
      { say: "Then the power key and $3$.", show: S => { S.eqLit = ["ppe"]; S.keyHint = ["xⁿ"] } },
    ],
    then: S => ci(3, { inTex: true, arrows: true })(S),
  }),
  watch("cm-rule", "So after any number of years, the value is the start times the multiplier to that power.", S => {
    keys(S, 3.4); ci(3, { inTex: true, arrows: true })(S)
    S.eqFn = () => row([atom("a", words("Value")), op("e1", "="), atom("b", words("start")), op("x", "\\times"), pw("c", "(\\text{multiplier})", "\\text{years}")])
    look(S, ["eq"])
  }, 6),
  ask("cm-102", "What multiplier does $2\\%$ per year give? First, what is $100\\% + 2\\%$?", S => { alone(S) }, {
    ...CALC, answer: 102, form: (_S, box) => row([atom("a", "100\\% + 2\\%"), op("e", "="), box, atom("p", "\\%")]),
    walk: [
      { say: "$100\\%$ is all the money.", show: S => { S.eqLit = ["a"] } },
      { say: "The $2\\%$ interest goes on top of it.", show: S => { S.eqLit = ["a"] } },
    ],
  }),
  ask("cm-102m", "So what is the multiplier?", S => { alone(S) }, {
    ...CALC, answer: 1.02, form: (_S, box) => row([atom("a", "102\\%"), op("e", "="), box]),
    slips: [
      { v: "1.2", say: "That's $120\\%$. $102\\%$ is $102$ hundredths." },
      { v: "0.02", say: "That's only the interest. The multiplier keeps all the money too." },
      { v: "102", say: "As a multiplier, divide by $100$." },
    ],
    walk: [
      { say: "Percent means out of $100$.", show: S => { S.eqLit = ["a"] } },
      { say: "$102\\%$ is $102$ divided by $100$.", show: S => { S.eqLit = ["a"] } },
    ],
  }),
]

// exam: w18_22 Q1(b), s18_21 Q2(a), w20_22 Q1(d)
const Q_W18 = `(b) Kamal invested $${m(1200)}$ in a savings account paying $1.8\\%$ per year compound interest. He left the money in the account for $5$ years. Calculate the amount of money in the account at the end of $5$ years. Give your answer correct to the nearest cent.`
const KAM = 1200 * Math.pow(1.018, 5)
const kam = (o: { arrows?: boolean; end?: boolean; t0?: number } = {}) => (S: Scene) =>
  years(S, addCols(S, 1200, compound(1200, 0.018, 5), 5, { tops: o.end ? "ends" : "first" }), { slots: 6, lo: 1080, hi: 1325, arrows: o.arrows ? (o.t0 !== undefined ? arrowsOf(5, "\\times 1.018", o.t0, 0.5)(S) : keepArrows(5, "\\times 1.018")) : [] })
const Q_S18 = `(a) Sami invests $${m(2000)}$ in an account paying compound interest at a rate of $1.8\\%$ per year. Calculate the total interest paid to Sami after $3$ years.`
const SAMI = 2000 * Math.pow(1.018, 3)
const sami = (o: { tops?: "first" | "ends"; pulse?: boolean } = {}) => (S: Scene) =>
  years(S, addCols(S, 2000, compound(2000, 0.018, 3), 3, { tops: o.tops ?? "first", pulse: o.pulse ? (i, j) => i === 3 && j >= 0 : undefined }), { slots: 4, lo: 1885, hi: 2125, arrows: keepArrows(3, "\\times 1.018") })
const Q_W20 = `(d) Samuel invests $${m(1500)}$ in an account paying $1.9\\%$ per year compound interest. Nina invests $${m(1500)}$ in an account paying $1.9\\%$ per year simple interest. They each leave the money in their account for $5$ years. At the end of $5$ years, how much more money does Samuel have in his account than Nina has in hers?`
const SAM = 1500 * Math.pow(1.019, 5), NINA = 1500 + 5 * 28.5
const twoCols = (o: { sam?: boolean; nina?: boolean; gap?: boolean; samTop?: boolean; ninaTop?: boolean } = {}) => (S: Scene) => years(S, [
  { id: "sam", segs: [{ v: 1500, col: BLUE }, ...(o.sam ? compound(1500, 0.019, 5).map((v): YSeg => ({ v, col: YELLOW })) : [])], name: "Samuel", top: o.samTop ? m(SAM) : o.sam ? undefined : m(1500) },
  { id: "nina", segs: [{ v: 1500, col: BLUE }, ...(o.nina ? equal(28.5, 5).map((v): YSeg => ({ v, col: YELLOW })) : [])], name: "Nina", top: o.ninaTop ? m(NINA) : o.nina ? undefined : m(1500) },
], { slots: 2, lo: 1350, hi: 1665, braces: o.gap ? [{ col: "sam", lo: NINA, hi: SAM, tex: "?" }] : [], target: o.gap ? { v: NINA, tex: "", col: QUIET } : null })

const COMPOUND_X: Beat[] = [
  ...inQuestion(Q_W18, [
    qIntro("x7-intro", S => { keys(S); kam()(S) }),
    ask("x7-m", "What is the multiplier for $1.8\\%$ more each year?", S => { keys(S); kam()(S) }, {
      ...CALC, answer: 1.018, form: plainLine(words("Multiplier")),
      slips: [{ v: "1.18", say: "That's $118\\%$. $1.8\\%$ more is $101.8\\%$." }, { v: "1.8", say: "That's $180\\%$. $1.8\\%$ more is $101.8\\%$." }, { v: "0.018", say: "That's only the interest. The multiplier keeps all the money too." }],
      walk: [
        { say: "All the money is $100\\%$. The interest adds $1.8\\%$.", show: breatheIn("c1", [-1, 0]) },
        { say: "$101.8\\%$ is $101.8$ divided by $100$.", show: breatheIn("c1", [0]) },
      ],
      then: S => kam({ arrows: true, t0: 0.3 })(S),
    }),
    ask("x7-ask", "So how much is in the account after $5$ years?", S => { keys(S); kam({ arrows: true })(S) }, {
      ...CALC, answer: r2(KAM), dp: 2, check: cents(r2(KAM)), form: moneyLine("Value"),
      slips: [{ v: "1308", say: "That's simple interest. This is compound: multiply by $1.018$ each year." }],
      walk: [
        { say: "Each year is $\\times 1.018$.", show: breatheAll(YELLOW) },
        { say: "Five years is $1.018$ to the power $5$, on the $\\text{\\textdollar}1200$.", show: breatheIn("c5", [-1]), tex: "1200 \\times 1.018^{5}" },
      ],
      then: S => kam({ arrows: true, end: true })(S),
    }),
  ]),
  ...inQuestion(Q_S18, [
    qIntro("x8-intro", S => { keys(S); sami()(S) }),
    ask("x8-val", "First, how much is in the account after $3$ years?", S => { keys(S); sami()(S) }, {
      ...CALC, answer: r2(SAMI), dp: 2, check: cents(r2(SAMI), [2109.95]), form: moneyLine("Value"),
      walk: [
        { say: "The multiplier is $1.018$, once for each year.", show: breatheAll(YELLOW) },
        { say: "Three years on the $\\text{\\textdollar}2000$.", show: breatheIn("c3", [-1]), tex: "2000 \\times 1.018^{3}" },
      ],
      then: S => sami({ tops: "ends" })(S),
    }),
    ask("x8-int", "The question wants the interest. How much?", S => { keys(S); sami({ tops: "ends" })(S) }, {
      ...CALC, answer: 109.96, dp: 2, check: cents(109.96, [109.95]), form: moneyLine("Interest"),
      slips: [{ v: "2109.96", say: "That's all the money. The interest is only the part on top." }],
      walk: [
        { say: "The interest is the yellow part.", show: breatheAll(YELLOW) },
        { say: "Take the $\\text{\\textdollar}2000$ put in away from the value.", show: breatheIn("c3", [-1]) },
      ],
      then: S => sami({ tops: "ends", pulse: true })(S),
    }),
  ]),
  ...inQuestion(Q_W20, [
    qIntro("x9-intro", S => { keys(S); twoCols()(S) }),
    ask("x9-s", "How much does Samuel have after $5$ years?", S => { keys(S); twoCols({ sam: true })(S) }, {
      ...CALC, answer: r2(SAM), dp: 2, check: cents(r2(SAM)), form: moneyLine("Samuel"),
      walk: [
        { say: "Compound: $\\times 1.019$ each year.", show: S => { const c = S.years?.cols[0]; if (c) c.pulse = true } },
        { say: "Five years of it, on the $\\text{\\textdollar}1500$.", show: S => { const c = S.years?.cols[0]; if (c) c.segs[0].pulse = true }, tex: "1500 \\times 1.019^{5}" },
      ],
      then: S => twoCols({ sam: true, samTop: true })(S),
    }),
    ask("x9-n", "How much does Nina have, with simple interest?", S => { keys(S); twoCols({ sam: true, samTop: true, nina: true })(S) }, {
      ...CALC, answer: NINA, dp: 2, check: cents(NINA), form: moneyLine("Nina"),
      slips: [{ v: "142.5", say: "That's her interest. Add it to the $\\text{\\textdollar}1500$." }],
      walk: [
        { say: "One year's interest is $1.9\\%$ of $\\text{\\textdollar}1500$.", show: S => { const c = S.years?.cols[1]; if (c) c.segs[1].pulse = true } },
        { say: "Five equal pieces, on top of the $\\text{\\textdollar}1500$.", show: S => { const c = S.years?.cols[1]; if (c) c.pulse = true } },
      ],
      then: S => twoCols({ sam: true, samTop: true, nina: true, ninaTop: true })(S),
    }),
    ask("x9-d", "How much more money does Samuel have than Nina?", S => { keys(S); twoCols({ sam: true, samTop: true, nina: true, ninaTop: true, gap: true })(S) }, {
      ...CALC, answer: 5.52, dp: 2, check: cents(5.52, [5.51]), form: moneyLine("More"),
      walk: [
        { say: "Samuel's column is taller by the gap at the top.", show: S => { const c = S.years?.cols[0]; if (c) c.pulse = true } },
        { say: "Take Nina's amount away from Samuel's.", show: S => { const c = S.years?.cols[1]; if (c) c.pulse = true } },
      ],
    }),
  ]),
]

// ── 6. Growth and decay ──────────────────────────────────────────────────

/** A town of 50 000 growing by 3% a year, seen from the top. */
const TOWN3 = compound(50000, 0.03, 5)
const townChart = (S: Scene) => years(S, addCols(S, 50000, TOWN3, 5, { tops: "ends", fmt: v => n(Math.round(v)) }), { slots: 6, lo: 41500, hi: 58600, arrows: arrowsOf(5, "\\times 1.03", 0.5, 0.6)(S) })
const CAR = [-2000, -1800, -1620]
const car = (k: number, o: Parameters<typeof addCols>[4] & { arrows?: boolean; t0?: number } = {}) => (S: Scene) =>
  years(S, addCols(S, 20000, CAR, k, o), { slots: 4, hi: 22500, arrows: o.arrows ? (o.t0 !== undefined ? arrowsOf(k, "\\times 0.9", o.t0, 0.9)(S) : keepArrows(k, "\\times 0.9")) : [] })

const DECAY: Beat[] = [
  watch("gd-intro", "Compound interest is one kind of *exponential growth*, with the same multiplier every year.", S => { keys(S); ci(3, { inTex: true, arrows: true })(S) }, 5.6),
  watch("gd-pop", "A town of $50\\,000$ people that grows by $3\\%$ a year works the same way. Its multiplier is $1.03$.", S => { keys(S); townChart(S) }, 5.6),
  watch("dc-intro", `Things can shrink too. A car is worth $${m(20000)}$, and each year it loses $10\\%$ of its value.`, S => { keys(S); car(0)(S) }, 5.4),
  ask("dc-1", "What is it worth after $1$ year?", S => { keys(S); car(1, { grow: true, tops: "first" })(S) }, {
    ...CALC, answer: 18000, form: moneyLine("Value"),
    slips: [{ v: "2000", say: "That's the value it loses. What is left?" }, { v: "22000", say: "It loses value. Take the $10\\%$ off." }],
    walk: [
      { say: "$10\\%$ of $20\\,000$ is one tenth of it.", show: breatheIn("c1", [0]) },
      { say: "Take that off.", show: breatheIn("c1", [-1]) },
    ],
    then: S => car(1, { inTex: true })(S),
  }),
  ask("dc-2", `In year $2$ it loses $10\\%$ of $${m(18000)}$. What is it worth now?`, S => { keys(S); car(2, { inTex: "old", grow: true, tops: "old" })(S) }, {
    ...CALC, answer: 16200, form: moneyLine("Value"),
    slips: [{ v: "16000", say: "That takes off $\\text{\\textdollar}2000$ again. This year's $10\\%$ is of $\\text{\\textdollar}18\\,000$." }, { v: "1800", say: "That's the value lost. What is left?" }],
    walk: [
      { say: "$10\\%$ of $18\\,000$ is one tenth of it.", show: breatheIn("c2", [0]) },
      { say: "Take that off the $\\text{\\textdollar}18\\,000$.", show: breatheIn("c2", [-1]) },
    ],
    then: S => car(2, { inTex: true })(S),
  }),
  watch("dc-small", "The piece lost is smaller each year, because it is $10\\%$ of a smaller value.", S => { keys(S); car(2, { inTex: true, pulse: (_i, j) => j >= 0 })(S) }, 5),
  watch("dc-name", "Losing value like this is called *depreciation*.", S => { keys(S); car(2, { inTex: true })(S) }, 4),
  ask("dc-mult", "Losing $10\\%$ leaves $90\\%$. What is the multiplier?", S => { keys(S); car(2, { inTex: true })(S) }, {
    ...CALC, answer: 0.9, form: plainLine(words("Multiplier")),
    slips: [{ v: "1.1", say: "That adds $10\\%$. Losing $10\\%$ leaves $90\\%$." }, { v: "0.1", say: "That's the part lost. The multiplier is the part kept." }, { v: "90", say: "As a multiplier, divide by $100$." }],
    walk: [
      { say: "What is left each year is $90\\%$.", show: breatheIn("c2", [-1]) },
      { say: "$90\\%$ is $90$ divided by $100$.", show: breatheIn("c1", [-1]) },
    ],
  }),
  watch("dc-arrows", "So each year is $\\times 0.9$. This is *exponential decay*. The value shrinks every year, but never reaches $0$.", S => { keys(S); car(3, { inTex: true, tops: "old", arrows: true, t0: 0.4 })(S) }, 6),
  ask("dc-3", "What is the car worth after $3$ years?", S => { keys(S); car(3, { inTex: "old", tops: "old", arrows: true })(S) }, {
    ...CALC, answer: 14580, form: moneyLine("Value"),
    slips: [{ v: "14000", say: "That takes $\\text{\\textdollar}2000$ off each year. Each year it is $10\\%$ of a smaller value." }],
    walk: [
      { say: "Three years of $\\times 0.9$.", show: breatheIn("c3", [-1]) },
      { say: "Use the power key on the $\\text{\\textdollar}20\\,000$.", show: breatheIn("c0", [-1]), tex: "20\\,000 \\times 0.9^{3}" },
    ],
    then: S => car(3, { inTex: true, arrows: true })(S),
  }),
]

// exam: w25_22 Q16(a)
const Q_W25B = "The population of a town decreases exponentially at a rate of $x\\%$ per year. The population of the town on $1$ January $2020$ was $120\\,000$. The population of the town on $1$ January $2023$ was $102\\,885$. (a) Find the value of $x$."
const POP = [120000, 114000, 108300, 102885]
const town = (o: { arrows?: boolean; t0?: number; pulse?: number[] } = {}) => (S: Scene) => years(S, POP.map((v, i): YCol => ({
  id: `c${i}`, segs: [{ v, col: BLUE, pulse: o.pulse?.includes(i) }], name: String(2020 + i), top: i === 0 ? "120\\,000" : i === 3 ? "102\\,885" : "?", topCol: i === 1 || i === 2 ? QUIET : undefined, faded: i === 1 || i === 2, from: i ? `c${i - 1}` : undefined,
})), { slots: 4, lo: 84000, hi: 123000, arrows: o.arrows ? (o.t0 !== undefined ? arrowsOf(3, "\\times m", o.t0, 0.8)(S) : keepArrows(3, "\\times m")) : [] })

const TOWN: Beat[] = [
  ...inQuestion(Q_W25B, [
    qIntro("y1-intro", S => { keys(S); town()(S) }),
    watch("y1-m", "Each year it is multiplied by the same number, $m$.", S => { keys(S); town({ arrows: true, t0: 0.3 })(S) }, 5),
    ask("y1-pow", "How many lots of $\\times m$ are there?", S => { keys(S); town({ arrows: true })(S) }, {
      ...CALC, answer: 3,
      form: (_S, box) => row([atom("p0", "120\\,000"), op("px", "\\times"), atom("pm", "m"), { ...(box as EBox), scale: 0.6, raise: 0.45 }, op("pe", "="), atom("p1", "102\\,885")]),
      slips: [{ v: "4", say: "Count the arrows, not the years written under the columns." }],
      walk: [
        { say: "Each arrow is one year: one more $\\times m$.", show: town({ arrows: true, pulse: [1, 2, 3] }) },
        { say: "Count the arrows from $2020$ to $2023$.", show: town({ arrows: true, pulse: [3] }) },
      ],
    }),
    ask("y1-m3", "Move $120\\,000$ across: it divides. What is $m^3$?", S => { keys(S, 3.4); town({ arrows: true })(S) }, {
      ...CALC, answer: 0.857375, form: (_S, box) => row([pw("u", "m", "3"), op("qe", "="), box]),
      above: () => row([atom("a0", "120\\,000"), op("ax", "\\times"), pw("am", "m", "3"), op("ae", "="), atom("a1", "102\\,885")]),
      slips: [{ v: "1.166", say: "That's $120\\,000 \\div 102\\,885$. Divide the other way: $102\\,885 \\div 120\\,000$." }],
      walk: [
        { say: "$120\\,000$ is multiplying $m^3$.", show: S => { S.eqLit = ["a0"] } },
        { say: "Across the $=$ it divides $102\\,885$.", show: S => { S.eqLit = ["a1"] }, tex: "102\\,885 \\div 120\\,000" },
      ],
    }),
    ask("y1-mm", "Undo the cube. What is $m$?", S => { keys(S, 3.4); town({ arrows: true })(S) }, {
      calc: true, dec: true, root: true, answer: 0.95, form: plainLine("m"),
      above: () => row([pw("w", "m", "3"), op("wq", "="), atom("wv", "0.857375")]),
      slips: [{ v: "0.285791", say: "That divides by $3$. We need the number that, multiplied by itself three times, makes it." }],
      walk: [
        { say: "Undoing a cube is a cube root.", show: S => { S.eqLit = ["wb", "we"] } },
        { say: "Use the $\\sqrt[3]{\\ }$ key.", show: S => { S.eqLit = ["wv"]; S.keyHint = ["∛"] } },
      ],
    }),
    ask("y1-x", "So $95\\%$ is left each year. What is $x$?", S => { keys(S, 3.4); town({ arrows: true })(S) }, {
      ...CALC, answer: 5, form: plainLine("x"),
      above: () => row([atom("a", "m"), op("ae", "="), atom("b", "0.95"), op("af", "="), atom("c", "95\\%")]),
      slips: [{ v: "95", say: "$95\\%$ is what is left. $x$ is the percent lost each year." }, { v: "0.05", say: "Write it as a percent: the question has $x\\%$." }],
      walk: [
        { say: "Each year $95\\%$ of the town is left.", show: S => { S.eqLit = ["c"] } },
        { say: "The rest of the $100\\%$ is lost.", show: town({ arrows: true, pulse: [0] }) },
      ],
    }),
  ]),
]

// ── 7. How many years ────────────────────────────────────────────────────

const Q_W25A = "The population of a country increases exponentially at a rate of $3.6\\%$ per year. On $1$st January $2024$ the population of the country is $5.4$ million. Calculate the number of complete years it will take for the population to reach $8$ million."
const pAt = (k: number) => 5.4 * Math.pow(1.036, k)
/** The start, then a column for each year tried; `k` columns shown, the last one's value hidden until found. */
const TRIES = [10, 11, 12]
const country = (k: number, o: { open?: boolean; grow?: boolean } = {}) => (S: Scene) => {
  const at = S.time + 1.2
  years(S, [
    { id: "c0", segs: [{ v: 5.4, col: BLUE }], name: "Start", top: "5.4" },
    ...TRIES.slice(0, k).map((t, i): YCol => {
      const last = i === k - 1
      return { id: `t${t}`, segs: [{ v: 5.4, col: BLUE }, { v: pAt(t) - 5.4, col: YELLOW, at: last && o.grow ? at : undefined }], name: `${t} years`, top: last && o.open ? undefined : r2(pAt(t)).toFixed(2), from: i ? `t${TRIES[i - 1]}` : "c0" }
    }),
  ], { slots: 4, hi: 9, target: { v: 8, tex: "8 \\text{ million}", col: PINK } })
}
const tryAsk = (k: number, say0: string, slips: { v: string; say: string }[] = []): Beat => {
  const t = TRIES[k - 1]
  return ask(`y2-${t}`, say0, S => { keys(S); country(k, { open: true, grow: true })(S) }, {
    ...CALC, answer: r2(pAt(t)), check: places(pAt(t), 2), form: (_S, box) => row([box, atom("qm", words(" million"))]),
    slips,
    walk: [
      { say: `$${t}$ years is $${t}$ lots of $\\times 1.036$.`, show: breatheIn(`t${t}`, [0]) },
      { say: "Use the power key, on the $5.4$ million.", show: breatheIn(`t${t}`, [-1]), tex: `5.4 \\times 1.036^{${t}}` },
    ],
    then: S => country(k)(S),
  })
}

const YEARS: Beat[] = [
  ...inQuestion(Q_W25A, [
    qIntro("y2-intro", S => { keys(S); country(0)(S) }),
    ask("y2-m", "What is the multiplier each year?", S => { keys(S); country(0)(S) }, {
      ...CALC, answer: 1.036, form: plainLine(words("Multiplier")),
      slips: [{ v: "1.36", say: "That's $136\\%$. $3.6\\%$ more is $103.6\\%$." }, { v: "0.036", say: "That's only the growth. The multiplier keeps all the people too." }],
      walk: [
        { say: "All the people are $100\\%$. The growth adds $3.6\\%$.", show: breatheIn("c0", [-1]) },
        { say: "$103.6\\%$ is $103.6$ divided by $100$.", show: breatheIn("c0", [-1]) },
      ],
    }),
    watch("y2-way", "Try a number of years and check it against the line.", S => { keys(S); country(0)(S) }, 5.4),
    tryAsk(1, "Try $10$ years. How many millions is that?"),
    tryAsk(2, "That's still under $8$ million. Try $11$ years."),
    tryAsk(3, "Still under. Try $12$ years."),
    ask("y2-ans", "So how many complete years does it take?", S => { keys(S); country(3)(S) }, {
      ...CALC, answer: 12, form: (_S, box) => row([box, atom("qy", words(" years"))]),
      slips: [{ v: "11", say: "After $11$ years it is still under $8$ million." }, { v: "13", say: "It has already passed $8$ million after $12$ years." }],
      walk: [
        { say: "After $11$ years it is under the dashed line.", show: breatheIn("t11", [-1, 0]) },
        { say: "After $12$ years it is over.", show: breatheIn("t12", [-1, 0]) },
      ],
    }),
  ]),
]

// ── summary ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how interest, growth and decay work.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Simple interest adds the same amount every year, which is one year's interest times the years.",
          "The value is the money put in plus the interest.",
          "Compound interest multiplies by the same number every year. $2\\%$ more is $\\times 1.02$.",
          "After $n$ years, the value is the start $\\times$ the multiplier to the power $n$.",
          "Decay works the same way. $10\\%$ less is $\\times 0.9$.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...INTRO, ...SIMPLE, ...SIMPLE_X, ...BACK, ...COMPOUND, ...MULT, ...COMPOUND_X, ...DECAY, ...TOWN, ...YEARS, ...END]

const PARTS: [string, string][] = [
  ["in-intro", "What interest is"],
  ["si-intro", "Simple interest"],
  ["x4-intro", "Working backwards"],
  ["ci-intro", "Compound interest"],
  ["cm-110", "The multiplier"],
  ["x7-intro", "Compound interest in the exam"],
  ["gd-intro", "Growth and decay"],
  ["y2-intro", "How many years?"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
