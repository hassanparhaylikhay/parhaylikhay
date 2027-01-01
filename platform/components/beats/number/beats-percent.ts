/**
 * Percentages (1.13, and percentages from 1.4), on the number board.
 *
 * What a percent is: 100 squares, 9 lit is 9 out of 100, 9%, 9/100, 0.09;
 * 37 lit (rows of ten, then the rest); 0.35 is 35 hundredths. Exam: s19_11
 * Q4(a) 0.09 as a percentage. A fraction made out of 100: 3/4 is 4 groups
 * of 25 squares; s20_11 Q4(a) 11/25 is 25 groups of 4. A percent of an
 * amount: a bar of 100% cut into tenths (10%), halves of a tenth (5%) and
 * hundredths (1%). Exam: s25_13 Q15(a) 70% of 120, s14_12 Q16(b) 15% of
 * $375. One number as a percent of another: 12 out of 20 is 20 groups of 5
 * squares; s25_13 Q15(b) 8 as a percentage of 25. Increasing and decreasing:
 * the piece taken off drops away; an increase grows a new piece on the end.
 * Exam: w24_12 Q6 (laptop), w25_11 Q3 (shirt), s20_11 Q13(b) (10 by 10
 * squares, a yellow column on, a pink row off: 99%). Percentage change: the
 * change measured against the original bar. Exam: w18_11 Q4, s20_11 Q13(a),
 * w21_12 Q15, s14_12 Q16(a) (profit 40%), w20_12 Q5 (profit 400%). Finding
 * the original: the bar cut into equal blocks, the blocks left are the
 * price now. Exam: s21_12 Q17 (coat), s25_13 Q15(c) (jacket), w14_22 (iii)
 * (salary up 25%).
 *
 * Colours: what is lit blue; a piece taken off pink; a piece added on
 * yellow; results white; green only when right.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, type TBlock, type MRow, type MMark, BLUE, PINK, CHALK, YELLOW, QUIET, resetBeat, tiles, mbar, rect, later, groupNum } from "./scene"
import { type Beat, look, watch, room, ask, inQuestion, qIntro, withSay } from "./kit"

// ── helpers ──────────────────────────────────────────────────────────────

const alone = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** A picture with room kept for the keypad and a line of working. */
const keys = (S: Scene, eq = 2.4) => { resetBeat(S); room(S, true, eq) }
const n = (v: number) => groupNum(v)
const D = "\\text{\\textdollar}"
/** Money in maths: $375. */
const m = (v: number | string) => `${D}${typeof v === "number" ? n(v) : v}`
const words = (t: string) => `\\text{${t}}`
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// ── the hundred squares ──────────────────────────────────────────────────

/** Groups of the 100 squares: 4 of 25 (5 by 5), 20 of 5 (half rows), 25 of 4 (2 by 2). */
function groupsOf(k: number): { blocks: TBlock[]; sq: number[][] } {
  const w = k === 4 ? 5 : k === 20 ? 5 : 2, h = k === 4 ? 5 : k === 20 ? 1 : 2
  const per = 10 / w
  const blocks: TBlock[] = [], sq: number[][] = []
  for (let j = 0; j < k; j++) {
    const c0 = (j % per) * w, r0 = Math.floor(j / per) * h
    blocks.push({ c0, c1: c0 + w, r0, r1: r0 + h, col: CHALK })
    const s: number[] = []
    for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) s.push(r * 10 + c)
    sq.push(s)
  }
  return { blocks, sq }
}
/** 100 squares, some lit; groups outlined. */
function hundred(S: Scene, lit: number[], o: { appear?: boolean; groups?: number; litGroups?: number[]; col?: string } = {}) {
  const set = new Set(lit)
  let blocks: TBlock[] = []
  if (o.groups) {
    const G = groupsOf(o.groups)
    blocks = G.blocks.map((b, j) => ({ ...b, col: o.litGroups?.includes(j) ? BLUE : CHALK }))
    for (const j of o.litGroups ?? []) for (const i of G.sq[j]) set.add(i)
  }
  const tint = Array.from({ length: 100 }, (_, i) => (set.has(i) ? (o.col ?? BLUE) : null))
  tiles(S, 100, 10, { col: QUIET, tint, blocks, appear: o.appear, cap: 40 })
}
/** Light squares one after another (each list lit together), from `t0`, `dt` apart. */
function lightSeq(S: Scene, steps: number[][], dt = 0.12, t0 = 0.5, col = BLUE) {
  steps.forEach((ids, k) => later(S, t0 + k * dt, S2 => { const T = S2.tiles; if (T?.tint) for (const i of ids) T.tint[i] = col }))
}
/** Light whole groups one after another (outline and squares). */
function lightGroups(S: Scene, k: number, which: number[], dt = 0.45, t0 = 0.6) {
  const G = groupsOf(k)
  which.forEach((j, q) => later(S, t0 + q * dt, S2 => {
    const T = S2.tiles
    if (!T?.tint) return
    for (const i of G.sq[j]) T.tint[i] = BLUE
    if (T.blocks[j]) T.blocks[j] = { ...T.blocks[j], col: BLUE }
  }))
}
const eqRow = (...items: ENode[]) => row(items)

// ── the percent bar ──────────────────────────────────────────────────────

/** A bar of 100% cut into `parts` equal blocks; `lit` blocks lit; marks above (percent) and below (amount). */
function pbar(S: Scene, parts: number, o: { lit?: number[]; vals?: (string | null)[]; marks?: MMark[]; extra?: MRow[]; span?: number; lines?: number; col?: string } = {}) {
  const w = 100 / parts
  mbar(S, [{ id: "p", line: 0, start: 0, n: parts, w, col: o.col ?? BLUE, lit: o.lit, vals: o.vals }, ...(o.extra ?? [])], { span: o.span ?? 100, lines: o.lines ?? 1, marks: o.marks ?? [] })
}
/** The mark at the end: 100% above, the amount below. */
const ends100 = (amt: string): MMark[] => [{ line: 0, at: 100, top: "100\\%", bot: amt }]
const mk = (at: number, top?: string, bot?: string, col?: string): MMark => ({ line: 0, at, top, bot, col, botCol: col })
/** Light bar blocks one after another. */
function lightBlocks(S: Scene, which: number[], dt = 0.55, t0 = 0.6) {
  which.forEach((j, q) => later(S, t0 + q * dt, S2 => { const r = S2.mbar?.rows.find(x => x.id === "p"); if (r) r.lit = [...(r.lit ?? []), j] }))
}
/** A bar of `parts` blocks with the last `off` of them a second row: blue, then pink, then dropped below. */
function dropBar(S: Scene, parts: number, off: number, stage: 0 | 1 | 2, o: { marks?: MMark[]; keepVals?: (string | null)[]; offVals?: (string | null)[]; span?: number } = {}) {
  const w = 100 / parts
  mbar(S, [
    { id: "k", line: 0, start: 0, n: parts - off, w, col: BLUE, vals: o.keepVals },
    { id: "o", line: stage === 2 ? 1 : 0, start: (parts - off) * w, n: off, w, col: stage === 0 ? BLUE : PINK, gone: stage === 2, vals: o.offVals },
  ], { span: o.span ?? 100, lines: 2, marks: o.marks ?? [] })
}

// ── 1. What a percent is ─────────────────────────────────────────────────

const Q_S19 = "(a) Write $0.09$ as a percentage."
const Q_S20 = "(a) Write $\\dfrac{11}{25}$ as a percentage."
const NINE = range(0, 9), F37 = range(0, 37), F35 = range(0, 35)

const MEANING: Beat[] = [
  watch("pc-intro", "Here are $100$ squares.", S => { keys(S); hundred(S, [], { appear: true }) }, 4.2),
  {
    id: "pc-9",
    say: "$9$ of them are lit. That is $9$ out of $100$.",
    enter: S => { keys(S); hundred(S, []); lightSeq(S, NINE.map(i => [i]), 0.22); look(S) },
    cta: "", ctaAfter: 4.6,
  },
  watch("pc-name", "*Per cent* means out of $100$. So this is $9\\%$.", S => { keys(S); hundred(S, NINE) }, 4.4),
  watch("pc-forms", "$9\\%$ is $9$ hundredths. We can write it as $\\frac{9}{100}$ or $0.09$.", S => {
    keys(S, 3.4); hundred(S, NINE)
    S.eqFn = () => eqRow(atom("p9", "9\\%"), op("e1", "="), frac("f9", atom("f9t", "9"), atom("f9b", "100")), op("e2", "="), atom("d9", "0.09"))
    look(S, ["eq"])
  }, 5.6),
  {
    ...ask("pc-37", "Now this many are lit. What percent is that?", S => { keys(S); hundred(S, []); lightSeq(S, [range(0, 10), range(10, 20), range(20, 30), ...range(30, 37).map(i => [i])], 0.4) }, {
      answer: 37, form: (_S, box) => row([box, atom("pct", "\\%")]),
      slips: [{ v: "7", say: "Count the full rows too. Each row is $10$." }, { v: "30", say: "Count the squares after the full rows too." }],
      walk: [
        { say: "Each full row is $10$ squares. Count the full rows.", show: S => { if (S.tiles) S.tiles.rowLit = 2 } },
        { say: "Then count the squares left over in the next row.", show: S => { if (S.tiles) S.tiles.rowLit = 3 } },
      ],
    }),
  },
  watch("pc-all", "All $100$ squares make $100\\%$, the whole thing.", S => { keys(S); hundred(S, F37); lightSeq(S, [range(37, 100)], 0.1, 0.6) }, 4.4),
  watch("pc-035", "A decimal works the same way. $0.35$ is $35$ hundredths.", S => {
    keys(S, 3.4); hundred(S, []); lightSeq(S, [range(0, 10), range(10, 20), range(20, 30), range(30, 35)], 0.45)
    S.eqFn = () => eqRow(atom("d", "0.35"), op("e1", "="), frac("f", atom("ft", "35"), atom("fb", "100")))
    look(S, ["eq"])
  }, 5),
  watch("pc-035b", "$35$ hundredths is $35\\%$.", S => {
    keys(S, 3.4); hundred(S, F35)
    S.eqFn = () => eqRow(atom("d", "0.35"), op("e1", "="), frac("f", atom("ft", "35"), atom("fb", "100")), op("e2", "="), atom("p", "35\\%"))
    look(S, ["eq"])
  }, 4),
  ...inQuestion(Q_S19, [
    qIntro("x1-intro", S => { keys(S); hundred(S, []) }),
    ask("x1-ask", "How many hundredths is $0.09$? Write it as a percentage.", S => { keys(S); hundred(S, []) }, {
      answer: 9, form: (_S, box) => row([atom("q", "0.09"), op("e", "="), box, atom("pct", "\\%")]),
      slips: [
        { v: "90", say: "$0.09$ is $9$ hundredths, not $90$. Look at the digit in the hundredths place." },
        { v: "0.9", say: "A percent is out of $100$. How many hundredths is $0.09$?" },
      ],
      walk: [
        { say: "After the point come tenths, then hundredths. $0.09$ has no tenths.", show: S => { S.eqLit = ["q"] } },
        { say: "It has $9$ hundredths.", show: S => lightSeq(S, NINE.map(i => [i]), 0.12, 0.2) },
      ],
      then: S => { const T = S.tiles; if (T?.tint) for (const i of NINE) T.tint[i] = BLUE },
    }),
  ]),
  watch("pc-34", "A fraction needs to be made out of $100$. Let's try $\\frac{3}{4}$.", S => { keys(S); hundred(S, []) }, 4.4),
  watch("pc-34g", "The $100$ squares make $4$ equal groups of $25$.", S => { keys(S); hundred(S, [], { groups: 4 }) }, 4.4),
  {
    id: "pc-34l",
    say: "$\\frac{3}{4}$ is $3$ of the groups, which is $75$ squares.",
    enter: S => { keys(S); hundred(S, [], { groups: 4 }); lightGroups(S, 4, [0, 1, 2], 0.7); look(S) },
    cta: "", ctaAfter: 4.8,
  },
  watch("pc-34p", "So $\\frac{3}{4} = \\frac{75}{100} = 75\\%$.", S => {
    keys(S, 3.4); hundred(S, [], { groups: 4, litGroups: [0, 1, 2] })
    S.eqFn = () => eqRow(frac("a", atom("at", "3"), atom("ab", "4")), op("e1", "="), frac("b", atom("bt", "75"), atom("bb", "100")), op("e2", "="), atom("c", "75\\%"))
    look(S, ["eq"])
  }, 4.6),
  ...inQuestion(Q_S20, [
    qIntro("x2-intro", S => { keys(S); hundred(S, []) }),
    ask("x2-g", "To make it out of $100$, cut the squares into $25$ equal groups. How many in each?", S => { keys(S); hundred(S, [], { groups: 25 }) }, {
      calc: true, answer: 4, lead: "100 \\div 25",
      walk: [
        { say: "Here are the $25$ groups.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map(b => ({ ...b, pulse: true })) } },
        { say: "Count the squares in one of them.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map((b, j) => ({ ...b, pulse: j === 0, col: j === 0 ? YELLOW : b.col })) } },
      ],
    }),
    {
      ...ask("x2-11", "$\\frac{11}{25}$ is $11$ groups. How many squares is that?", S => { keys(S); hundred(S, [], { groups: 25 }); lightGroups(S, 25, range(0, 11), 0.3) }, {
        calc: true, answer: 44, lead: "11 \\times 4",
        slips: [{ v: "11", say: "That's the groups. Each group has $4$ squares." }],
        walk: [
          { say: "Each group has $4$ squares.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map((b, j) => ({ ...b, pulse: j === 0 })) } },
          { say: "There are $11$ lit groups.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map((b, j) => ({ ...b, pulse: j < 11 })) } },
        ],
      }),
    },
    ask("x2-ask", "So what is $\\frac{11}{25}$ as a percentage?", S => { keys(S, 3.4); hundred(S, [], { groups: 25, litGroups: range(0, 11) }) }, {
      answer: 44, form: (_S, box) => row([frac("a", atom("at", "11"), atom("ab", "25")), op("e1", "="), frac("b", atom("bt", "44"), atom("bb", "100")), op("e2", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "11", say: "$11$ out of $25$ is not $11$ out of $100$. Use the $44$ squares." }],
      walk: [
        { say: "$44$ squares out of $100$ are lit.", show: S => { S.eqLit = ["bt", "bb"] } },
        { say: "Out of $100$ is per cent.", show: S => { S.eqLit = ["bb"] } },
      ],
    }),
  ]),
]

// ── 2. A percent of an amount ────────────────────────────────────────────

const Q_S25A = "(a) Work out $70\\%$ of $120$."
const Q_S14B = `(b) The price of a computer was $${m(375)}$. In a sale, the price was reduced by $15\\%$. Calculate the reduction in the price of the computer.`
const tens = (v: string) => Array(10).fill(v)
/** The first tenth of the bar cut into ten (1% each), one of them lit; the other tenths whole. */
function onePct(S: Scene) {
  mbar(S, [
    { id: "p", line: 0, start: 0, n: 10, w: 1, col: BLUE, lit: [0] },
    { id: "q", line: 0, start: 10, n: 9, w: 10, col: BLUE },
  ], { span: 100, lines: 1, marks: [...ends100(m(200)), mk(10, "10\\%")] })
}

const OF: Beat[] = [
  watch("pa-intro", `Here is $${m(200)}$. All of it is $100\\%$.`, S => { keys(S); pbar(S, 1, { marks: ends100(m(200)) }) }, 4),
  watch("pa-10", "Cut it into $10$ equal parts. Each part is $10\\%$.", S => { keys(S); pbar(S, 10, { marks: [...ends100(m(200)), mk(10, "10\\%")] }) }, 4.6),
  ask("pa-10v", `What is $10\\%$ of $${m(200)}$?`, S => { keys(S); pbar(S, 10, { lit: [0], marks: [...ends100(m(200)), mk(10, "10\\%")] }) }, {
    calc: true, answer: 20, lead: `10\\% \\text{ of } ${m(200)}`,
    slips: [{ v: "10", say: "That's $10\\%$ of $100$. We have $200$." }, { v: "2000", say: "$10$ equal parts make $200$, so one part is smaller than $200$." }],
    walk: [
      { say: "$10$ equal parts make $200$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
      { say: "One part is $200$ shared into $10$.", show: S => { const r = S.mbar?.rows[0]; if (r) { r.pulse = false; r.lit = [0] } } },
    ],
    then: S => pbar(S, 10, { lit: [0], vals: tens("20"), marks: [...ends100(m(200)), mk(10, "10\\%")] }),
  }),
  {
    ...ask("pa-30v", `$30\\%$ is $3$ of these parts. What is $30\\%$ of $${m(200)}$?`, S => { keys(S); pbar(S, 10, { vals: tens("20"), marks: [...ends100(m(200)), mk(30, "30\\%")] }); lightBlocks(S, [0, 1, 2]) }, {
      calc: true, answer: 60, lead: `30\\% \\text{ of } ${m(200)}`,
      slips: [{ v: "30", say: "Each part is worth $20$. Add up $3$ of them." }],
      walk: [
        { say: "Each part is $20$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "Three parts are lit.", show: S => { const r = S.mbar?.rows[0]; if (r) { r.pulse = false; r.lit = [0, 1, 2] } } },
      ],
      then: S => pbar(S, 10, { lit: [0, 1, 2], vals: tens("20"), marks: [...ends100(m(200)), mk(30, "30\\%", "60")] }),
    }),
  },
  watch("pa-5", "$5\\%$ is half of $10\\%$.", S => { keys(S); pbar(S, 20, { lit: [0], marks: [...ends100(m(200)), mk(5, "5\\%")] }) }, 4.4),
  ask("pa-5v", `What is $5\\%$ of $${m(200)}$?`, S => { keys(S); pbar(S, 20, { lit: [0], marks: [...ends100(m(200)), mk(5, "5\\%")] }) }, {
    calc: true, answer: 10, lead: `5\\% \\text{ of } ${m(200)}`,
    slips: [{ v: "5", say: "$5\\%$ is half of $10\\%$. Half of $20$?" }],
    walk: [
      { say: "$10\\%$ of $200$ was $20$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0, 1] } },
      { say: "$5\\%$ is half of that.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0] } },
    ],
    then: S => pbar(S, 20, { lit: [0], marks: [...ends100(m(200)), mk(5, "5\\%", "10")] }),
  }),
  watch("pa-1", "$1\\%$ is one tenth of $10\\%$.", S => { keys(S); onePct(S) }, 4.4),
  ask("pa-1v", `What is $1\\%$ of $${m(200)}$?`, S => { keys(S); onePct(S) }, {
    calc: true, answer: 2, lead: `1\\% \\text{ of } ${m(200)}`,
    slips: [{ v: "20", say: "That's $10\\%$. $1\\%$ is a tenth of it." }, { v: "1", say: "$1\\%$ of $100$ is $1$. We have $200$." }],
    walk: [
      { say: "$10\\%$ is $20$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = range(0, 10) } },
      { say: "$1\\%$ is that shared into $10$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0] } },
    ],
  }),
  watch("pa-any", "With $10\\%$, $5\\%$ and $1\\%$ you can build any percent.", S => { keys(S); pbar(S, 10, { vals: tens("20"), marks: ends100(m(200)) }) }, 4.4),

  ...inQuestion(Q_S25A, [
    qIntro("x3-intro", S => { keys(S); pbar(S, 10, { marks: ends100("120") }) }),
    ask("x3-10", "First, what is $10\\%$ of $120$?", S => { keys(S); pbar(S, 10, { lit: [0], marks: [...ends100("120"), mk(10, "10\\%")] }) }, {
      calc: true, answer: 12, lead: "10\\% \\text{ of } 120",
      slips: [{ v: "1.2", say: "That's $1\\%$. $10\\%$ is one of the ten parts." }],
      walk: [
        { say: "$10$ equal parts make $120$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        { say: "One part is $120$ shared into $10$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = false } },
      ],
      then: S => pbar(S, 10, { lit: [0], vals: tens("12"), marks: [...ends100("120"), mk(10, "10\\%")] }),
    }),
    {
      ...ask("x3-ask", "So what is $70\\%$ of $120$?", S => { keys(S); pbar(S, 10, { vals: tens("12"), marks: [...ends100("120"), mk(70, "70\\%")] }); lightBlocks(S, range(0, 7), 0.4) }, {
        calc: true, answer: 84, lead: "70\\% \\text{ of } 120",
        slips: [{ v: "840", say: "Each part is $12$, and there are $7$ parts. Check your multiplying." }, { v: "70", say: "That's $70$ parts of $1$. Each part here is $12$." }],
        walk: [
          { say: "$70\\%$ is $7$ of the parts.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = range(0, 7) } },
          { say: "Each part is $12$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
        ],
        then: S => pbar(S, 10, { lit: range(0, 7), vals: tens("12"), marks: [...ends100("120"), mk(70, "70\\%", "84")] }),
      }),
    },
  ]),
  ...inQuestion(Q_S14B, [
    qIntro("x4-intro", S => { keys(S); pbar(S, 20, { marks: ends100(m(375)) }) }),
    ask("x4-10", "$15\\%$ is $10\\%$ and $5\\%$. What is $10\\%$ of $375$?", S => { keys(S); pbar(S, 20, { lit: [0, 1], marks: [...ends100(m(375)), mk(10, "10\\%")] }) }, {
      answer: 37.5, lead: "10\\% \\text{ of } 375", dec: true,
      slips: [{ v: "3.75", say: "That's $1\\%$. $10\\%$ is ten times bigger." }],
      walk: [
        { say: "$10\\%$ is one tenth.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0, 1] } },
        { say: "Share $375$ into $10$: the digits move one place.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
      ],
      then: S => pbar(S, 20, { lit: [0, 1], marks: [...ends100(m(375)), mk(10, "10\\%", "37.5")] }),
    }),
    ask("x4-5", "$5\\%$ is half of $10\\%$. What is $5\\%$ of $375$?", S => { keys(S); pbar(S, 20, { lit: [2], marks: [...ends100(m(375)), mk(10, "10\\%", "37.5")] }) }, {
      answer: 18.75, lead: "5\\% \\text{ of } 375", dec: true,
      walk: [
        { say: "$10\\%$ is $37.5$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0, 1] } },
        { say: "$5\\%$ is half of $37.5$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [2] } },
      ],
    }),
    ask("x4-ask", "So what is the reduction?", S => { keys(S, 3.4); pbar(S, 20, { lit: [0, 1, 2], marks: [...ends100(m(375)), mk(15, "15\\%")] }) }, {
      answer: 56.25, lead: words("Reduction"), dec: true, max: 7,
      above: () => row([atom("a10", "10\\% = 37.5"), atom("asp", "\\quad"), atom("a5", "5\\% = 18.75")]),
      slips: [{ v: "318.75", say: "That's the new price. The question asks for the reduction." }],
      walk: [
        { say: "$15\\%$ is $10\\%$ and $5\\%$ together.", show: S => { S.eqLit = ["a10", "a5"] } },
        { say: "Add $37.5$ and $18.75$.", show: S => { S.eqLit = [] } },
      ],
      then: S => pbar(S, 20, { lit: [0, 1, 2], marks: [...ends100(m(375)), mk(15, "15\\%", m(56.25))] }),
    }),
  ]),
]

// ── 3. One number as a percent of another ────────────────────────────────

const Q_S25B = "(b) Find $8$ as a percentage of $25$."

const AS: Beat[] = [
  watch("po-intro", "What percent of $20$ is $12$? First, write it as a fraction.", S => {
    keys(S, 3.4); hundred(S, [])
    S.eqFn = () => frac("a", atom("at", "12"), atom("ab", "20"))
    look(S, ["eq"])
  }, 4.6),
  watch("po-g", "To make it out of $100$, split the squares into $20$ groups of $5$.", S => {
    keys(S, 3.4); hundred(S, [], { groups: 20 })
    S.eqFn = () => frac("a", atom("at", "12"), atom("ab", "20"))
    look(S, ["eq"])
  }, 4.8),
  {
    ...ask("po-12", "$12$ of the groups are lit. How many squares is that?", S => {
      keys(S, 3.4); hundred(S, [], { groups: 20 }); lightGroups(S, 20, range(0, 12), 0.3)
    }, {
      answer: 60, form: (_S, box) => row([frac("a", atom("at", "12"), atom("ab", "20")), op("e1", "="), frac("b", box, atom("bb", "100"))]),
      slips: [{ v: "12", say: "Each group has $5$ squares. Count the squares, not the groups." }],
      walk: [
        { say: "Each group is $5$ squares.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map((b, j) => ({ ...b, pulse: j === 0 })) } },
        { say: "There are $12$ lit groups.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map((b, j) => ({ ...b, pulse: j < 12 })) } },
      ],
    }),
  },
  watch("po-60", "So $12$ is $60\\%$ of $20$.", S => {
    keys(S, 3.4); hundred(S, [], { groups: 20, litGroups: range(0, 12) })
    S.eqFn = () => eqRow(frac("a", atom("at", "12"), atom("ab", "20")), op("e1", "="), frac("b", atom("bt", "60"), atom("bb", "100")), op("e2", "="), atom("c", "60\\%"))
    look(S, ["eq"])
  }, 4.4),
  ...inQuestion(Q_S25B, [
    qIntro("x5-intro", S => { keys(S, 3.4); hundred(S, []) }),
    ask("x5-f", "Write $8$ out of $25$ as a fraction out of $100$.", S => { keys(S, 3.4); hundred(S, [], { groups: 25 }) }, {
      calc: true, answer: 32, form: (_S, box) => row([frac("a", atom("at", "8"), atom("ab", "25")), op("e1", "="), frac("b", box, atom("bb", "100"))]),
      slips: [{ v: "8", say: "Each of the $25$ groups has $4$ squares. How many squares do $8$ groups make?" }],
      walk: [
        { say: "$100$ squares make $25$ groups of $4$.", show: S => { if (S.tiles) S.tiles.blocks = S.tiles.blocks.map((b, j) => ({ ...b, pulse: j === 0 })) } },
        { say: "Light $8$ of the groups.", show: S => lightGroups(S, 25, range(0, 8), 0.25, 0.2) },
      ],
      then: S => lightGroups(S, 25, range(0, 8), 0.15, 0.1),
    }),
    ask("x5-ask", "So what is $8$ as a percentage of $25$?", S => { keys(S, 3.4); hundred(S, [], { groups: 25, litGroups: range(0, 8) }) }, {
      answer: 32, form: (_S, box) => row([frac("a", atom("at", "8"), atom("ab", "25")), op("e1", "="), frac("b", atom("bt", "32"), atom("bb", "100")), op("e2", "="), box, atom("pct", "\\%")]),
      walk: [
        { say: "$32$ out of $100$ squares are lit.", show: S => { S.eqLit = ["bt"] } },
        { say: "Out of $100$ is per cent.", show: S => { S.eqLit = ["bb"] } },
      ],
    }),
  ]),
]

// ── 4. Increasing and decreasing ─────────────────────────────────────────

const Q_W24 = `A laptop costs $${m(800)}$. In a sale, the cost is reduced by $15\\%$. Work out the cost of the laptop in the sale.`
const Q_W25 = `A shirt costs $${m(24)}$. In a sale the cost is reduced by $15\\%$. Work out the cost of the shirt in the sale.`
const Q_S20B = "(b) The length of a rectangle is increased by $10\\%$. The width of the same rectangle is decreased by $10\\%$. Find the area of the new rectangle as a percentage of the area of the original rectangle."
const bag = (stage: 0 | 1 | 2, o: { vals?: boolean; sale?: boolean } = {}) => (S: Scene) => dropBar(S, 10, 1, stage, {
  keepVals: o.vals ? Array(9).fill("4") : undefined, offVals: o.vals ? ["4"] : undefined,
  marks: [...ends100(m(40)), ...(o.sale ? [mk(90, "90\\%", m(36))] : [])],
})
/** 10% of 40 grown on the end: 110%. */
function grown(S: Scene, o: { sale?: boolean } = {}) {
  mbar(S, [
    { id: "k", line: 0, start: 0, n: 10, w: 10, col: BLUE, vals: Array(10).fill("4") },
    { id: "u", line: 0, start: 100, n: 1, w: 10, col: YELLOW, vals: ["4"] },
  ], { span: 115, lines: 2, marks: [mk(100, "100\\%", m(40)), ...(o.sale ? [mk(110, "110\\%", m(44), YELLOW)] : [])] })
}
/** The laptop: twenty blocks of 5%, the last three taken off. */
const laptop = (stage: 0 | 1 | 2, extra: MMark[] = []) => (S: Scene) => dropBar(S, 20, 3, stage, { marks: [...ends100(m(800)), ...extra] })
const shirt = (stage: 0 | 1 | 2, extra: MMark[] = []) => (S: Scene) => dropBar(S, 20, 3, stage, { marks: [...ends100(m(24)), ...extra] })
const sq10 = (S: Scene, o: Parameters<typeof rect>[3] = {}) => rect(S, 10, 10, { exact: true, grid: true, wHi: 11, hLo: 9, wTex: "10", hTex: "10", ...o })

const CHANGE: Beat[] = [
  watch("pi-intro", `A bag costs $${m(40)}$. In a sale, the price is reduced by $10\\%$.`, S => { keys(S); bag(0)(S) }, 4.4),
  ask("pi-10", `What is $10\\%$ of $${m(40)}$?`, S => { keys(S); bag(0)(S) }, {
    calc: true, answer: 4, lead: `10\\% \\text{ of } ${m(40)}`,
    walk: [
      { say: "$10$ equal parts make $40$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
      { say: "One part is $40$ shared into $10$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
    ],
    then: S => bag(0, { vals: true })(S),
  }),
  {
    id: "pi-off",
    say: "Reducing by $10\\%$ takes that part off.",
    enter: S => { keys(S); bag(0, { vals: true })(S); later(S, 1.2, bag(1, { vals: true })); later(S, 2.6, bag(2, { vals: true })); look(S) },
    cta: "", ctaAfter: 5,
  },
  ask("pi-sale", "What is the sale price?", S => { keys(S); bag(2, { vals: true })(S) }, {
    answer: 36, lead: words("Sale price"),
    slips: [{ v: "44", say: "That adds the part on. A reduction takes it off." }, { v: "4", say: "That's the part taken off. What is left?" }],
    walk: [
      { say: "The pink part has gone.", show: S => { const r = S.mbar?.rows.find(x => x.id === "o"); if (r) r.pulse = true } },
      { say: "Take $4$ away from $40$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
    ],
    then: S => bag(2, { vals: true, sale: true })(S),
  }),
  watch("pi-90", "What is left is $90\\%$ of the old price.", S => { keys(S); bag(2, { vals: true, sale: true })(S) }, 4.2),
  watch("pi-up", "An increase does the opposite. It adds a part on.", S => { keys(S); grown(S) }, 4.6),
  watch("pi-110", `After a $10\\%$ increase, the price is $110\\%$, which is $${m(44)}$.`, S => { keys(S); grown(S, { sale: true }) }, 4.8),

  ...inQuestion(Q_W24, [
    qIntro("x6-intro", S => { keys(S); laptop(0)(S) }),
    ask("x6-10", "First, what is $10\\%$ of $800$?", S => { keys(S); laptop(0, [mk(10, "10\\%")])(S) }, {
      calc: true, answer: 80, lead: "10\\% \\text{ of } 800",
      walk: [
        { say: "$10\\%$ is one tenth.", show: S => { const r = S.mbar?.rows[0]; if (r) r.lit = [0, 1] } },
        { say: "Share $800$ into $10$.", show: S => { const r = S.mbar?.rows[0]; if (r) r.pulse = true } },
      ],
    }),
    ask("x6-15", "$5\\%$ is half of $10\\%$. So what is $15\\%$ of $800$?", S => { keys(S, 3.4); laptop(1, [mk(85, "15\\%")])(S) }, {
      answer: 120, lead: "15\\% \\text{ of } 800",
      above: () => row([atom("a10", "10\\% = 80")]),
      slips: [{ v: "40", say: "That's $5\\%$. $15\\%$ is $10\\%$ and $5\\%$." }],
      walk: [
        { say: "$10\\%$ is $80$.", show: S => { S.eqLit = ["a10"] } },
        { say: "$5\\%$ is half of $80$. Add the two.", show: S => { const r = S.mbar?.rows.find(x => x.id === "o"); if (r) r.pulse = true } },
      ],
    }),
    {
      id: "x6-off",
      say: "The $15\\%$ comes off the price.",
      enter: S => { keys(S, 3.4); laptop(1)(S); later(S, 1.4, laptop(2, [mk(85, "85\\%")])); look(S) },
      cta: "", ctaAfter: 4.2,
    },
    ask("x6-ask", "So what is the cost of the laptop in the sale?", S => { keys(S, 3.4); laptop(2, [mk(85, "85\\%")])(S) }, {
      answer: 680, lead: words("Sale price"),
      above: () => row([atom("a15", "15\\% = 120")]),
      slips: [{ v: "120", say: "That's the reduction. Take it off $800$." }, { v: "920", say: "That adds it on. A reduction takes it off." }],
      walk: [
        { say: "The reduction is $120$.", show: S => { S.eqLit = ["a15"] } },
        { say: "Take $120$ away from $800$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
      ],
      then: S => laptop(2, [mk(85, "85\\%", m(680))])(S),
    }),
  ]),
  watch("pi-mult", "What is left is $85\\%$. On a calculator, $85\\%$ of $800$ is $0.85 \\times 800$.", S => {
    keys(S, 3.4); laptop(2, [mk(85, "85\\%", m(680))])(S)
    S.eqFn = () => eqRow(atom("a", "85\\% \\text{ of } 800"), op("e1", "="), atom("b", "0.85 \\times 800"), op("e2", "="), atom("c", "680"))
    look(S, ["eq"])
  }, 6),
  ...inQuestion(Q_W25, [
    qIntro("x7-intro", S => { keys(S, 3.4); shirt(0)(S) }),
    ask("x7-red", "How much is $15\\%$ of $24$? Build it from $10\\%$ and $5\\%$.", S => { keys(S, 3.4); shirt(1, [mk(85, "15\\%")])(S) }, {
      answer: 3.6, lead: words("Reduction"), dec: true,
      slips: [{ v: "2.4", say: "That's only $10\\%$. Add $5\\%$ too." }, { v: "36", say: "Check the point. $10\\%$ of $24$ is $2.4$." }],
      walk: [
        { say: "$10\\%$ of $24$ is $2.4$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "o"); if (r) r.pulse = true } },
        { say: "$5\\%$ is half of that. Add the two.", show: S => { const r = S.mbar?.rows.find(x => x.id === "o"); if (r) r.pulse = false } },
      ],
      then: S => shirt(2, [mk(85, "85\\%")])(S),
    }),
    ask("x7-ask", "So what is the cost of the shirt in the sale?", S => { keys(S, 3.4); shirt(2, [mk(85, "85\\%")])(S) }, {
      answer: 20.4, lead: words("Sale price"), dec: true,
      above: () => row([atom("a15", "15\\% = 3.60")]),
      slips: [{ v: "27.6", say: "That adds it on. A reduction takes it off." }, { v: "3.6", say: "That's the reduction. Take it off $24$." }],
      walk: [
        { say: "The reduction is $3.60$.", show: S => { S.eqLit = ["a15"] } },
        { say: "Take $3.60$ away from $24$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
      ],
      then: S => shirt(2, [mk(85, "85\\%", m("20.40"))])(S),
    }),
  ]),
  ...inQuestion(Q_S20B, [
    qIntro("x8-intro", S => { keys(S); sq10(S, { inTex: "" }) }),
    watch("x8-100", "Let's use a $10$ by $10$ rectangle. Its area is $100$ squares.", S => { keys(S); sq10(S, { inTex: "100" }) }, 4.6),
    ask("x8-w", "Increase the length by $10\\%$. What is it now?", S => { keys(S); sq10(S, { lit: ["b"] }) }, {
      answer: 11, lead: words("Length"),
      slips: [{ v: "20", say: "$10\\%$ of $10$ is $1$, not $10$." }, { v: "9", say: "The length goes up." }],
      walk: [
        { say: "$10\\%$ of $10$ is $1$.", show: S => { if (S.rect) S.rect.lit = ["b"] } },
        { say: "The length gets $1$ longer.", show: S => { if (S.rect) S.rect.sw.t = 1 } },
      ],
      then: S => sq10(S, { sw: 1, wTex: "11" }),
    }),
    ask("x8-h", "Decrease the width by $10\\%$. What is it now?", S => { keys(S); sq10(S, { sw: 1, wTex: "11", lit: ["l"] }) }, {
      answer: 9, lead: words("Width"),
      slips: [{ v: "11", say: "The width goes down." }],
      walk: [
        { say: "$10\\%$ of $10$ is $1$.", show: S => { if (S.rect) S.rect.lit = ["l"] } },
        { say: "The width gets $1$ shorter.", show: S => { if (S.rect) S.rect.sh.t = -1 } },
      ],
      then: S => sq10(S, { sw: 1, sh: -1, wTex: "11", hTex: "9" }),
    }),
    ask("x8-n", "How many squares are there now?", S => { keys(S); sq10(S, { sw: 1, sh: -1, wTex: "11", hTex: "9" }) }, {
      calc: true, answer: 99, lead: words("Area"),
      slips: [{ v: "100", say: "The new column added $9$ squares, but the lost row had $11$." }],
      walk: [
        { say: "There are $9$ rows.", show: S => { if (S.rect) S.rect.lit = ["l"] } },
        { say: "Each row has $11$ squares.", show: S => { if (S.rect) S.rect.lit = ["b"] } },
      ],
      then: S => sq10(S, { sw: 1, sh: -1, wTex: "11", hTex: "9", inTex: "99" }),
    }),
    ask("x8-ask", "So what percentage of the original area is it?", S => { keys(S); sq10(S, { sw: 1, sh: -1, wTex: "11", hTex: "9", inTex: "99" }) }, {
      answer: 99, form: (_S, box) => row([frac("a", atom("at", "99"), atom("ab", "100")), op("e", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "100", say: "Count again: $99$ out of the $100$ squares." }, { v: "1", say: "That's the part that went. We want what is left." }],
      walk: [
        { say: "The original was $100$ squares.", show: S => { S.eqLit = ["ab"] } },
        { say: "Now there are $99$ of them.", show: S => { S.eqLit = ["at"] } },
      ],
    }),
  ]),
]

// ── 5. Percentage change ─────────────────────────────────────────────────

const Q_W18 = "During one year, the mass of a child increased from $25$ kg to $30$ kg. Calculate the percentage increase in the mass."
const Q_S20A = "(a) During $2018$, the population of a village increased from $200$ to $250$. Calculate the percentage increase in population."
const Q_W21 = `During one year the value of a bicycle decreased from $${m(200)}$ to $${m(160)}$. Calculate the percentage decrease in the value of the bicycle.`
const Q_S14A = `(a) Dwayne buys a camera for $${m(90)}$. He sells the camera for $${m(126)}$. Calculate his percentage profit.`
const Q_W20 = `Sandra buys a vase for $${m(40)}$ and sells it for $${m(200)}$. Calculate her percentage profit.`
/** A change bar: the original (blue, cut into `cut` blocks) and the change added on the end (yellow), or taken off (pink). */
function changeBar(S: Scene, orig: number, change: number, o: { cut?: number; vals?: boolean; up?: boolean; drop?: boolean; pct?: boolean } = {}) {
  const cut = o.cut ?? 1
  const w = orig / cut
  const up = o.up ?? true
  const k = change / w
  // the change in blocks the same size as the original's, when it is a whole number of them
  const whole = Math.abs(k - Math.round(k)) < 1e-9 && Math.round(k) >= 1
  const lab = o.pct ? `${n(100 / cut)}\\%` : n(w)
  const rows: MRow[] = up
    ? [
        { id: "k", line: 0, start: 0, n: cut, w, col: BLUE, vals: o.vals ? Array(cut).fill(lab) : undefined },
        { id: "u", line: 0, start: orig, n: whole ? Math.round(k) : 1, w: whole ? w : change, col: YELLOW, vals: o.vals && whole ? Array(Math.round(k)).fill(lab) : undefined },
      ]
    : [
        { id: "k", line: 0, start: 0, n: (orig - change) / w, w, col: BLUE },
        { id: "o", line: o.drop ? 1 : 0, start: orig - change, n: k, w, col: PINK, gone: !!o.drop },
      ]
  const now = up ? orig + change : orig - change
  mbar(S, rows, { span: (up ? orig + change : orig) * 1.04, lines: 2, marks: [mk(orig, "", n(orig)), mk(now, "", n(now), up ? YELLOW : PINK)] })
}

const PCHANGE: Beat[] = [
  watch("pch-intro", "A plant grows from $20$ cm to $25$ cm.", S => { keys(S, 3.4); changeBar(S, 20, 5) }, 4.2),
  ask("pch-ch", "How much did it grow?", S => { keys(S, 3.4); changeBar(S, 20, 5) }, {
    answer: 5, lead: words("Change"),
    walk: [
      { say: "The yellow part is the growth.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
      { say: "Take $20$ away from $25$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = false } },
    ],
  }),
  watch("pch-cmp", "We compare the change with what it started as: $5$ out of $20$.", S => {
    keys(S, 3.4); changeBar(S, 20, 5)
    S.eqFn = () => frac("c", atom("ct", "5"), atom("cb", "20"))
    look(S, ["eq"])
  }, 4.8),
  watch("pch-fit", "$5$ fits into $20$ exactly $4$ times.", S => {
    keys(S, 3.4); changeBar(S, 20, 5, { cut: 4, vals: true })
    S.eqFn = () => frac("c", atom("ct", "5"), atom("cb", "20"))
    look(S, ["eq"])
  }, 4.6),
  ask("pch-pct", "So the growth is what percent of $20$?", S => { keys(S, 3.4); changeBar(S, 20, 5, { cut: 4, vals: true }) }, {
    calc: true, answer: 25, form: (_S, box) => row([frac("c", atom("ct", "5"), atom("cb", "20")), op("e", "="), box, atom("pct", "\\%")]),
    slips: [{ v: "5", say: "That's the change in cm. As a percent, compare it with $20$." }, { v: "4", say: "It is one of $4$ equal parts. What percent is a quarter?" }],
    walk: [
      { say: "The growth is one of $4$ equal parts.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
      { say: "One quarter of $100\\%$.", show: S => { changeBar(S, 20, 5, { cut: 4, vals: true, pct: true }) } },
    ],
    then: S => changeBar(S, 20, 5, { cut: 4, vals: true, pct: true }),
  }),
  watch("pch-rule", "On a calculator: divide the change by the original, then multiply by $100$.", S => {
    keys(S, 3.4); changeBar(S, 20, 5, { cut: 4, vals: true, pct: true })
    S.eqFn = () => eqRow(atom("pc", "\\text{Percentage change}"), op("e", "="), frac("f", atom("ft", "\\text{change}"), atom("fb", "\\text{original}")), op("x", "\\times"), atom("h", "100"))
    look(S, ["eq"])
  }, 5.6),

  ...inQuestion(Q_W18, [
    qIntro("x9-intro", S => { keys(S, 3.4); changeBar(S, 25, 5) }),
    ask("x9-ch", "How much did the mass increase?", S => { keys(S, 3.4); changeBar(S, 25, 5) }, {
      answer: 5, lead: words("Increase"), after: words(" kg"),
      walk: [
        { say: "The yellow part is the increase.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
        { say: "Take $25$ away from $30$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = false } },
      ],
      then: S => changeBar(S, 25, 5, { cut: 5, vals: true }),
    }),
    ask("x9-ask", "So what is the percentage increase?", S => { keys(S, 3.4); changeBar(S, 25, 5, { cut: 5, vals: true }) }, {
      calc: true, answer: 20, dec: false, form: (_S, box) => row([frac("c", atom("ct", "5"), atom("cb", "25")), op("x", "\\times"), atom("h", "100"), op("e", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "5", say: "That's the increase in kg. Compare it with the original $25$." }, { v: "16.7", say: "Compare with the original mass, $25$, not the new one." }],
      walk: [
        { say: "The increase is one of $5$ equal parts of $25$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
        { say: "One fifth of $100\\%$.", show: S => changeBar(S, 25, 5, { cut: 5, vals: true, pct: true }) },
      ],
      then: S => changeBar(S, 25, 5, { cut: 5, vals: true, pct: true }),
    }),
  ]),
  ...inQuestion(Q_S20A, [
    qIntro("y1-intro", S => { keys(S, 3.4); changeBar(S, 200, 50) }),
    ask("y1-ask", "What is the percentage increase in population?", S => { keys(S, 3.4); changeBar(S, 200, 50) }, {
      calc: true, answer: 25, form: (_S, box) => row([atom("pc", "\\text{Increase}"), op("e", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "50", say: "That's the increase in people. As a percent, compare it with $200$." }, { v: "20", say: "Compare with the original, $200$, not the new $250$." }],
      walk: [
        { say: "The population went up by $50$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
        { say: "Compare $50$ with the original $200$.", show: S => changeBar(S, 200, 50, { cut: 4, vals: true }) },
      ],
      then: S => changeBar(S, 200, 50, { cut: 4, vals: true, pct: true }),
    }),
  ]),
  ...inQuestion(Q_W21, [
    qIntro("y2-intro", S => { keys(S, 3.4); changeBar(S, 200, 40, { up: false }) }),
    ask("y2-ch", "By how much did the value decrease?", S => { keys(S, 3.4); changeBar(S, 200, 40, { up: false }) }, {
      answer: 40, lead: words("Decrease"),
      walk: [
        { say: "The pink part is the value lost.", show: S => { const r = S.mbar?.rows.find(x => x.id === "o"); if (r) r.pulse = true } },
        { say: "Take $160$ away from $200$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "o"); if (r) r.pulse = false } },
      ],
      then: S => changeBar(S, 200, 40, { up: false, drop: true }),
    }),
    ask("y2-ask", "So what is the percentage decrease?", S => { keys(S, 3.4); changeBar(S, 200, 40, { up: false, drop: true }) }, {
      calc: true, answer: 20, form: (_S, box) => row([frac("c", atom("ct", "40"), atom("cb", "200")), op("x", "\\times"), atom("h", "100"), op("e", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "25", say: "Compare with the original value, $200$, not $160$." }, { v: "40", say: "That's the decrease in dollars. As a percent, compare it with $200$." }],
      walk: [
        { say: "The decrease, $40$, goes on top.", show: S => { S.eqLit = ["ct"] } },
        { say: "The original, $200$, goes underneath.", show: S => { S.eqLit = ["cb"] } },
      ],
    }),
  ]),
  watch("pch-profit", "Profit is what you sell for take away what you paid.", S => { keys(S, 3.4); changeBar(S, 90, 36) }, 4.6),
  ...inQuestion(Q_S14A, [
    qIntro("y3-intro", S => { keys(S, 3.4); changeBar(S, 90, 36) }),
    ask("y3-p", "How much profit does he make?", S => { keys(S, 3.4); changeBar(S, 90, 36) }, {
      answer: 36, lead: words("Profit"),
      walk: [
        { say: "The yellow part is the profit.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
        { say: "Take $90$ away from $126$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = false } },
      ],
      then: S => changeBar(S, 90, 36, { cut: 10, vals: true }),
    }),
    ask("y3-ask", "Percentage profit compares the profit with what he paid. What is it?", S => { keys(S, 3.4); changeBar(S, 90, 36, { cut: 10, vals: true }) }, {
      calc: true, answer: 40, dec: false, form: (_S, box) => row([frac("c", atom("ct", "36"), atom("cb", "90")), op("x", "\\times"), atom("h", "100"), op("e", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "28.6", say: "Compare with what he paid, $90$, not $126$." }, { v: "36", say: "That's the profit in dollars. As a percent, compare it with $90$." }],
      walk: [
        { say: "$90$ is $10$ blocks of $9$. Each block is $10\\%$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
        { say: "How many blocks of $9$ make the profit, $36$?", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
      ],
    }),
  ]),
  ...inQuestion(Q_W20, [
    qIntro("y4-intro", S => { keys(S, 3.4); changeBar(S, 40, 160) }),
    ask("y4-p", "How much profit does she make?", S => { keys(S, 3.4); changeBar(S, 40, 160) }, {
      answer: 160, lead: words("Profit"),
      walk: [
        { say: "She paid $40$ and sold for $200$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
        { say: "Take $40$ away from $200$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = false } },
      ],
      then: S => changeBar(S, 40, 160, { vals: true }),
    }),
    ask("y4-ask", "The profit is $4$ whole lots of $40$. What is her percentage profit?", S => { keys(S, 3.4); changeBar(S, 40, 160, { vals: true }) }, {
      calc: true, answer: 400, form: (_S, box) => row([frac("c", atom("ct", "160"), atom("cb", "40")), op("x", "\\times"), atom("h", "100"), op("e", "="), box, atom("pct", "\\%")]),
      slips: [{ v: "80", say: "Compare with what she paid, $40$, not $200$." }, { v: "4", say: "Multiply by $100$ to make it a percent." }],
      walk: [
        { say: "Each block of $40$ is $100\\%$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
        { say: "The profit is $4$ of those blocks.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.pulse = true } },
      ],
    }),
    watch("y4-over", "A percent can be more than $100\\%$. Here the profit is $4$ times what she paid.", S => { keys(S, 3.4); changeBar(S, 40, 160, { vals: true }) }, 5),
  ]),
]

// ── 6. Finding the original ──────────────────────────────────────────────

const Q_S21 = `In a sale, the price of a coat is reduced by $25\\%$. The sale price is $${m(120)}$. Calculate the price of the coat before the sale.`
const Q_S25C = `(c) In a sale, the original price of a jacket is reduced by $12\\%$. The sale price of the jacket is $${m(66)}$. Calculate the original price of the jacket.`
const Q_W14 = `(iii) In $2012$ Mary had worked for Company B. When she moved from Company B to Company A, her salary increased by $25\\%$ to $${m("18\\,750")}$. Calculate her salary when she worked for Company B.`
/** A price cut into `parts` blocks; the last `off` taken off (dropped), the rest the price now. */
const back = (parts: number, off: number, o: { keep?: string; offV?: string; now: string; nowAt: string; drop?: 0 | 1 | 2; whole?: string } = { now: "", nowAt: "" }) => (S: Scene) =>
  dropBar(S, parts, off, o.drop ?? 2, {
    keepVals: o.keep ? Array(parts - off).fill(o.keep) : undefined, offVals: o.offV ? Array(off).fill(o.offV) : undefined,
    // 100% is not written over the bar when it would touch the percent left (88%)
    marks: [mk(((parts - off) / parts) * 100, o.nowAt, o.now), mk(100, off / parts >= 0.15 ? "100\\%" : undefined, o.whole ?? "?", o.whole ? CHALK : PINK)],
  })
/** The salary: four blue quarters and a yellow quarter on the end (125%). */
function salary(S: Scene, o: { vals?: string; whole?: string } = {}) {
  mbar(S, [
    { id: "k", line: 0, start: 0, n: 4, w: 25, col: BLUE, vals: o.vals ? Array(4).fill(o.vals) : undefined },
    { id: "u", line: 0, start: 100, n: 1, w: 25, col: YELLOW, vals: o.vals ? [o.vals] : undefined },
  ], { span: 128, lines: 1, marks: [mk(100, "100\\%", o.whole ?? "?", o.whole ? CHALK : PINK), mk(125, "125\\%", "18\\,750")] })
}

const ORIGINAL: Beat[] = [
  watch("pr-intro", `After a $20\\%$ reduction, a bag costs $${m(48)}$. What did it cost before?`, S => { keys(S); back(5, 1, { now: "48", nowAt: "80\\%", drop: 0 })(S) }, 5),
  {
    id: "pr-left",
    say: "The $20\\%$ came off the old price. So $48$ is the $80\\%$ that is left.",
    enter: S => { keys(S); back(5, 1, { now: "48", nowAt: "80\\%", drop: 1 })(S); later(S, 1.4, back(5, 1, { now: "48", nowAt: "80\\%", drop: 2 })); look(S) },
    cta: "", ctaAfter: 5.4,
  },
  ask("pr-one", "$4$ blocks make $48$. What is one block?", S => { keys(S); back(5, 1, { now: "48", nowAt: "80\\%" })(S) }, {
    calc: true, answer: 12, lead: words("One block"),
    slips: [{ v: "9.6", say: "That's $20\\%$ of $48$. But the $20\\%$ was of the old price, not $48$." }],
    walk: [
      { say: "There are $4$ blue blocks.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
      { say: "Share $48$ between them.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = false } },
    ],
    then: S => back(5, 1, { keep: "12", now: "48", nowAt: "80\\%" })(S),
  }),
  ask("pr-old", "The old price is all $5$ blocks. What was it?", S => { keys(S); back(5, 1, { keep: "12", offV: "12", now: "48", nowAt: "80\\%", drop: 1 })(S) }, {
    calc: true, answer: 60, lead: words("Old price"),
    slips: [{ v: "57.6", say: "Don't take $20\\%$ of $48$. Each block is $12$. Count all $5$." }, { v: "48", say: "That's the sale price. The old price is all $5$ blocks." }],
    walk: [
      { say: "Each block is $12$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
      { say: "There are $5$ blocks in the old price.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
    ],
    then: S => back(5, 1, { keep: "12", offV: "12", now: "48", nowAt: "80\\%", drop: 1, whole: "60" })(S),
  }),

  ...inQuestion(Q_S21, [
    qIntro("z1-intro", S => { keys(S); back(4, 1, { now: "120", nowAt: "75\\%", drop: 0 })(S) }),
    watch("z1-left", "$25\\%$ came off, so $120$ is the $75\\%$ that is left: $3$ quarters.", S => { keys(S); back(4, 1, { now: "120", nowAt: "75\\%" })(S) }, 5),
    ask("z1-one", "What is one quarter?", S => { keys(S); back(4, 1, { now: "120", nowAt: "75\\%" })(S) }, {
      calc: true, answer: 40, lead: words("One quarter"),
      slips: [{ v: "30", say: "That's a quarter of $120$. But $120$ is $3$ quarters, not $4$." }],
      walk: [
        { say: "$3$ blue quarters make $120$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
        { say: "Share $120$ between the $3$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = false } },
      ],
      then: S => back(4, 1, { keep: "40", now: "120", nowAt: "75\\%" })(S),
    }),
    ask("z1-ask", "So what was the price before the sale?", S => { keys(S); back(4, 1, { keep: "40", offV: "40", now: "120", nowAt: "75\\%", drop: 1 })(S) }, {
      calc: true, answer: 160, lead: words("Price before"),
      slips: [{ v: "150", say: "That adds $25\\%$ of $120$. The $25\\%$ was of the old price. Count the quarters." }, { v: "90", say: "That takes $25\\%$ off again. We want the old price, which is bigger." }],
      walk: [
        { say: "Each quarter is $40$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
        { say: "The old price is all $4$ quarters.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
      ],
      then: S => back(4, 1, { keep: "40", offV: "40", now: "120", nowAt: "75\\%", drop: 1, whole: "160" })(S),
    }),
  ]),
  ...inQuestion(Q_S25C, [
    qIntro("z2-intro", S => { keys(S); back(25, 3, { now: "66", nowAt: "88\\%", drop: 0 })(S) }),
    watch("z2-four", "Both $88\\%$ and $12\\%$ can be cut into $4\\%$ blocks. The bar is $25$ of them.", S => { keys(S); back(25, 3, { now: "66", nowAt: "88\\%", drop: 1 })(S) }, 5.4),
    ask("z2-one", "The sale price is $22$ blocks. What is one block?", S => { keys(S); back(25, 3, { now: "66", nowAt: "88\\%" })(S) }, {
      calc: true, answer: 3, lead: "66 \\div 22",
      slips: [{ v: "7.92", say: "That's $12\\%$ of $66$. The $12\\%$ was of the original price." }],
      walk: [
        { say: "$22$ blue blocks make $66$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
        { say: "Share $66$ between the $22$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = false } },
      ],
    }),
    ask("z2-ask", "So what was the original price?", S => { keys(S); back(25, 3, { now: "66", nowAt: "88\\%", drop: 1 })(S) }, {
      calc: true, answer: 75, lead: words("Original price"),
      above: () => row([atom("a1", "\\text{One block} = 3")]),
      slips: [{ v: "73.92", say: "Don't add $12\\%$ of $66$. Each block is $3$. Count all $25$." }, { v: "66", say: "That's the sale price. The original is all $25$ blocks." }],
      walk: [
        { say: "Each block is $3$.", show: S => { S.eqLit = ["a1"] } },
        { say: "The original price is all $25$ blocks.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
      ],
      then: S => back(25, 3, { now: "66", nowAt: "88\\%", drop: 1, whole: "75" })(S),
    }),
  ]),
  ...inQuestion(Q_W14, [
    qIntro("z3-intro", S => { keys(S); salary(S) }),
    watch("z3-125", "Her salary went up by $25\\%$. So $18\\,750$ is $125\\%$: $5$ quarters.", S => { keys(S); salary(S) }, 5),
    ask("z3-one", "What is one quarter?", S => { keys(S); salary(S) }, {
      calc: true, answer: 3750, lead: "18\\,750 \\div 5",
      slips: [{ v: "4687.5", say: "That shares it into $4$. $18\\,750$ is $5$ quarters." }],
      walk: [
        { say: "Four blue quarters and one yellow quarter make $18\\,750$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = true } },
        { say: "Share $18\\,750$ between the $5$.", show: S => { for (const r of S.mbar?.rows ?? []) r.pulse = false } },
      ],
      then: S => salary(S, { vals: "3750" }),
    }),
    ask("z3-ask", "Her old salary is the $4$ blue quarters. What was it?", S => { keys(S); salary(S, { vals: "3750" }) }, {
      calc: true, answer: 15000, lead: words("Old salary"),
      slips: [{ v: "14062.5", say: "Don't take $25\\%$ of $18\\,750$ off. The $25\\%$ was of her old salary. Count the quarters." }],
      walk: [
        { say: "Each quarter is $3750$.", show: S => { const r = S.mbar?.rows.find(x => x.id === "k"); if (r) r.pulse = true } },
        { say: "Her old salary is $4$ of them.", show: S => { const r = S.mbar?.rows.find(x => x.id === "u"); if (r) r.gone = true } },
      ],
      then: S => salary(S, { vals: "3750", whole: "15\\,000" }),
    }),
    watch("z3-calc", "On a calculator you can divide by $1.25$ in one step.", S => {
      keys(S, 3.4); salary(S, { vals: "3750", whole: "15\\,000" })
      S.eqFn = () => eqRow(atom("a", "18\\,750 \\div 1.25"), op("e", "="), atom("b", "15\\,000"))
      look(S, ["eq"])
    }, 5),
  ]),
]

// ── summary ──────────────────────────────────────────────────────────────

const END: Beat[] = [
  {
    id: "end",
    say: "In summary, this is how to work with percentages.",
    enter: S => {
      alone(S)
      S.card = {
        numbered: true, lit: null,
        lines: [
          "Per cent means out of $100$.",
          "Build a percent from $10\\%$, $5\\%$ and $1\\%$.",
          "A reduction takes its part off. An increase adds a part on.",
          "Percentage change is the change over the original, times $100$.",
          "To find the original, find one block, then all of them.",
        ],
      }
      look(S)
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

const BEATS_LIST: Beat[] = [...MEANING, ...OF, ...AS, ...CHANGE, ...PCHANGE, ...ORIGINAL, ...END]

const PARTS: [string, string][] = [
  ["pc-intro", "What a percent is"],
  ["pa-intro", "A percent of an amount"],
  ["po-intro", "One number as a percent of another"],
  ["pi-intro", "Increasing and decreasing"],
  ["pch-intro", "Percentage change"],
  ["pr-intro", "Finding the original"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = withSay(BEATS_LIST)
