/**
 * Multiplying decimals (1.6). × 10, 100, 1000: ten lots of 3 strips make 3
 * wholes, and in the table every digit moves left (the student drags them;
 * empty places fill with 0). × a whole number: hops along the line, the
 * digits of 3 × 4 with one place after the point (w23_11 Q1(b) 40 × 0.3).
 * × a decimal: 0.3 × 0.3 is the area of a rectangle in the unit square, 9
 * small squares, smaller than both; then the shortcut (multiply the digits,
 * count the places after the points, slide the answer that many places).
 * Exam questions: w14_11 Q2(b), w11_11 Q1(b), s11_12 Q1(b), s20_12 Q1(a),
 * w10_11 Q1(b), s23_11 Q1(b), s18_12 Q1(b), w13_12 Q2(b); then multiply
 * first: w12_11 Q2(a), w20_11 Q1(b), s16_12 Q1(a).
 */

import { applyParts } from "../chapter"
import { atom, row, op, type ENode } from "../equation"
import { type Scene, BLUE, ORANGE, PINK, CHALK, line, lineOf, blocks, blocksOf, table, digitsOf, resetBeat, say, later, over, shifted } from "./scene"
import { type Beat, type Walk, look, watch, numRow, stack, ask, pickBeat, decTex } from "./kit"
import { startSum } from "./colsum"

// ── helpers ──────────────────────────────────────────────────────────────

const COLS = [-3, -2, -1, 0, 1, 2, 3]
/** A product written in the working: `a × b`, and `= ans` once known. */
const mulLine = (a: string, b: string, ans?: string): ENode => row([numRow("x", a), op("o", "\\times"), numRow("y", b), ...(ans ? [op("eq", "="), numRow("z", ans)] : [])])
/** The table with one number, its digits moved `shift` places left (zeros filled in breathe). */
function slid(S: Scene, num: string, shift: number, cols = COLS, o: { glow?: number | null } = {}) {
  const sh = shifted(num, shift)
  table(S, cols, [{ id: "a", digits: sh.digits, keys: sh.keys }], { glow: o.glow ?? null, pulse: sh.zeros.map(k => `a:${k}`) })
}
/** Columns wide enough for a number moved `shift` places (and the ones). */
function colsFor(num: string, shifts: number[]): number[] {
  let lo = 0, hi = 0
  const all: number[] = []
  const a = Math.min(...shifts), b = Math.max(...shifts)
  for (let s = a; s <= b; s++) all.push(...Object.keys(shifted(num, s).digits).map(Number))
  for (const k of all) { lo = Math.min(lo, k); hi = Math.max(hi, k) }
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
}
/** Digits after the point in a written number. */
const dpOf = (s: string) => (s.includes(".") ? s.split(".")[1].length : 0)

/**
 * Drag a number's digits left in the table (whole columns at a time) until
 * it has been multiplied as asked. The point stays where it is.
 */
function slideBeat(id: string, text: string, num: string, want: number, o: { rightNote?: string; after?: number } = {}): Beat {
  const cols = colsFor(num, [0, want, Math.min(3, want + 1)])
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      slid(S, num, 0, cols)
      S.table!.slide = { rows: ["a"], min: 0, max: Math.min(3, want + 1), shift: 0 }
      S.onSlide = (S2, shift, ended) => {
        if (S2.got.has("done")) return
        slid(S2, num, shift, cols)
        if (S2.table) S2.table.slide = { rows: ["a"], min: 0, max: Math.min(3, want + 1), shift }
        if (!ended) return
        if (shift === want) {
          S2.got.add("done")
          if (S2.table) S2.table.slide = null
          say(S2, o.rightNote ?? "The digits moved; the point stayed where it was.", "calm", 600)
          return
        }
        say(S2, shift < want ? `Keep going: $\\times ${10 ** want}$ moves each digit ${want} ${want === 1 ? "column" : "columns"}.` : `That's too far: $\\times ${10 ** want}$ moves each digit ${want} ${want === 1 ? "column" : "columns"}.`, "wrong", 3.6)
      }
      S.eqFn = S2 => mulLine(num, String(10 ** want), S2.got.has("done") ? fmt(Number(num) * 10 ** want) : undefined)
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: o.after ?? 2600,
  }
}
/** A product written exactly (no float noise). */
const fmt = (v: number) => {
  // the fewest places that write it exactly (up to 6: 0.9 × 0.011 is 0.0099)
  for (let p = 0; p <= 6; p++) if (Math.abs(v * 10 ** p - Math.round(v * 10 ** p)) < 1e-6) return (Math.round(v * 10 ** p) / 10 ** p).toFixed(p)
  return String(v)
}

/** Drag the rectangle's corner to make a w by h rectangle (in tenths). */
function rectBeat(id: string, text: string, w: number, h: number, from: [number, number]): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      blocks(S, "b", 1, { square: true, rows: true, rect: { w: from[0], h: from[1], drag: true } })
      sideTags(S, from[0], from[1])
      S.onRect = (S2, w2, h2, ended) => {
        if (S2.got.has("done")) return
        sideTags(S2, w2, h2)
        if (!ended) return
        if (w2 === w && h2 === h) {
          S2.got.add("done")
          const b = blocksOf(S2, "b")
          if (b?.rect) b.rect = { ...b.rect, drag: false }
          say(S2, `$${w * h}$ small squares are inside.`, "calm", 600)
          return
        }
        say(S2, `That's $0.${w2}$ wide and $0.${h2}$ tall. We want $0.${w}$ by $0.${h}$.`, "wrong", 3.6)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2400,
  }
}
/** The rectangle's width under it and its height beside it. */
function sideTags(S: Scene, w: number, h: number) {
  S.tags = [
    { key: "w", blocks: "b", under: true, v: w / 20, tex: decTex(`0.${w}`), size: 22 },
    { key: "h", blocks: "b", left: true, v: h / 20, tex: decTex(`0.${h}`), size: 22 },
  ]
}

/** The two numbers in the table, so their places can be counted. */
function factorsTable(S: Scene, a: string, b: string, pulseDp = false) {
  const ks = [a, b].flatMap(n => Object.keys(digitsOf(n)).map(Number))
  const lo = Math.min(0, ...ks), hi = Math.max(1, ...ks)
  const cols = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  const pulse: string[] = []
  if (pulseDp) for (const [id, n] of [["a", a], ["b", b]] as const) for (let k = 1; k <= dpOf(n); k++) pulse.push(`${id}:${k}`)
  table(S, cols, [{ id: "a", digits: digitsOf(a) }, { id: "b", digits: digitsOf(b) }], { pulse })
}

/**
 * A product to work out with the shortcut: the two numbers in the table,
 * and Show me how lights the steps (multiply the digits, count the places,
 * slide the point).
 */
function mulAsk(id: string, text: string, a: string, b: string, o: { slips?: { v: number; say: string }[]; digits: string } ): Beat {
  const ans = fmt(Number(a) * Number(b))
  const places = dpOf(a) + dpOf(b)
  const da = a.replace(".", "").replace(/^0+(?=\d)/, ""), db = b.replace(".", "").replace(/^0+(?=\d)/, "")
  const walk: Walk = [
    { say: `Multiply without the points: $${da} \\times ${db}$.`, tex: `${da} \\times ${db} = ${o.digits}`, show: S => factorsTable(S, a, b) },
    { say: `Count the digits after the points: $${dpOf(a)} + ${dpOf(b)} = ${places}$.`, show: S => factorsTable(S, a, b, true) },
    { say: `So the answer has $${places}$ digits after the point.`, show: S => { slid(S, o.digits, 0, colsFor(o.digits, [0, -places])); later(S, 0.8, S2 => slid(S2, o.digits, -places, colsFor(o.digits, [0, -places]))) } },
  ]
  return ask(id, text, S => { resetBeat(S); factorsTable(S, a, b) }, {
    answer: Number(ans),
    form: (_S, box) => row([numRow("x", a), op("o", "\\times"), numRow("y", b), op("eq", "="), box]),
    slips: o.slips,
    walk,
  })
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. × 10, 100, 1000 ──
  watch("x10-lots", "$0.3 \\times 10$ means $10$ lots of $0.3$.", S => {
    resetBeat(S)
    blocks(S, "b", 3, { square: true, rows: false, lit: 30 })
    S.vals.lots = 1
    over(S, 3.4, (S2, e) => { const j = Math.max(1, Math.round(e * 10)); S2.vals.lots = j; const b = blocksOf(S2, "b"); if (b) b.lit = 30 * j }, 0.6)
    S.eqFn = S2 => row([atom("n", String(S2.vals.lots ?? 1)), op("o", "\\times"), numRow("y", "0.3")])
    look(S, ["eq"])
  }, 4.4),
  watch("x10-is-3", "$30$ strips make $3$ wholes, so $0.3 \\times 10 = 3$.", S => {
    resetBeat(S)
    blocks(S, "b", 3, { square: true, rows: false, lit: 300, pulse: "whole" })
    S.eqFn = () => mulLine("0.3", "10", "3")
    look(S, ["eq"])
  }),
  watch("x10-table", "In the table, the $3$ moves one column to the left. The point stays.", S => {
    resetBeat(S)
    slid(S, "0.3", 0, [-1, 0, 1, 2])
    later(S, 1.0, S2 => slid(S2, "0.3", 1, [-1, 0, 1, 2]))
    S.eqFn = () => mulLine("0.3", "10", "3")
    look(S, ["eq"])
  }, 2.6),
  slideBeat("x10-drag", "Drag the digits of $2.45$ one column to the left.", "2.45", 1),
  slideBeat("x100-drag", "To multiply by $100$, drag $3.7$ two columns.", "3.7", 2, { rightNote: "The empty ones place gets a $0$, so it's $370$.", after: 3200 }),
  slideBeat("x1000-drag", "Now multiply $0.052$ by $1000$.", "0.052", 3, { rightNote: "Three columns to the left: $52$.", after: 3000 }),
  ask("x100-ask", "Work out $4.06 \\times 100$.", S => { resetBeat(S); slid(S, "4.06", 0, colsFor("4.06", [0, 2])) }, {
    answer: 406,
    form: (_S, box) => row([numRow("x", "4.06"), op("o", "\\times"), atom("y", "100"), op("eq", "="), box]),
    slips: [{ v: 40.6, say: "That moved the digits $1$ column. $\\times 100$ moves them $2$." }, { v: 4060, say: "That moved them $3$ columns. $\\times 100$ moves them $2$." }, { v: 46, say: "Keep the $0$: it holds the tens place." }],
    walk: [
      { say: "$\\times 100$ moves every digit $2$ columns to the left.", show: S => slid(S, "4.06", 0, colsFor("4.06", [0, 2]), { glow: 0 }) },
      { say: "Watch the digits move. The point stays where it is.", show: S => { later(S, 0.6, S2 => slid(S2, "4.06", 2, colsFor("4.06", [0, 2]))) } },
    ],
  }),

  // ── 2. × a whole number ──
  watch("hops-4", "$0.3 \\times 4$ is $4$ hops of $0.3$.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1.5, { level: 1, labels: 0 })
    l.hops = { from: 0, size: 0.3, n: 4, nD: 0, col: BLUE, count: true }
    S.eqFn = () => mulLine("0.3", "4")
    look(S, ["eq"])
  }, 3.6),
  ask("hops-ans", "Where do the $4$ hops end? What is $0.3 \\times 4$?", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1.5, { level: 1, labels: 0 })
    l.hops = { from: 0, size: 0.3, n: 4, nD: 4, col: BLUE, count: true }
  }, {
    answer: 1.2,
    form: (_S, box) => row([numRow("x", "0.3"), op("o", "\\times"), atom("y", "4"), op("eq", "="), box]),
    slips: [{ v: 0.12, say: "$4$ hops of $0.3$ go past $1$." }, { v: 12, say: "The hops end before $2$." }, { v: 0.7, say: "That adds $0.3$ and $4$. We want $4$ lots of $0.3$." }],
    walk: [
      { say: "Count the tenths: each hop is $3$ tenths.", show: S => { const l = lineOf(S, "m"); if (l?.hops) l.hops = { ...l.hops, nD: 1, n: 4 } } },
      { say: "$4$ hops of $3$ tenths is $12$ tenths.", tex: "4 \\times 3 = 12\\text{ tenths}", show: S => { const l = lineOf(S, "m"); if (l) l.only = [0, 1] } },
    ],
  }),
  watch("same-digits", "The digits are the same as in $3 \\times 4 = 12$.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1.5, { level: 1, labels: 1, only: [0, 1, 1.2] })
    l.hops = { from: 0, size: 0.3, n: 4, nD: 4, col: BLUE }
    S.eqFn = () => stack("s", row([atom("a", "3"), op("o1", "\\times"), atom("b", "4"), op("e1", "="), atom("c", "12")]), mulLine("0.3", "4", "1.2"))
    look(S, ["eq"])
  }),
  watch("one-place", "$0.3$ has $1$ digit after the point, so the answer has $1$ too.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1.5, { level: 1, labels: 1, only: [0, 1, 1.2] })
    l.hops = { from: 0, size: 0.3, n: 4, nD: 4, col: BLUE }
    S.eqFn = () => row([numRow("x", "0.3", { pulse: k => k === 1 }), op("o", "\\times"), atom("y", "4"), op("eq", "="), numRow("z", "1.2", { pulse: k => k === 1 })])
    look(S, ["eq"])
  }),
  ask("w23-q1", "Work out $40 \\times 0.3$.", S => { resetBeat(S); factorsTable(S, "40", "0.3") }, {
    answer: 12,
    form: (_S, box) => row([atom("x", "40"), op("o", "\\times"), numRow("y", "0.3"), op("eq", "="), box]),
    slips: [{ v: 120, say: "$0.3$ has $1$ digit after the point, so the answer needs $1$ too: $120$ becomes $12.0$." }, { v: 1.2, say: "$40$ lots of $0.3$ is more than $4$ lots. Count the places again." }],
    walk: [
      { say: "Multiply without the point: $40 \\times 3$.", tex: "40 \\times 3 = 120", show: S => factorsTable(S, "40", "0.3") },
      { say: "$0.3$ has $1$ digit after the point, so move $120$ one column to the right.", show: S => { slid(S, "120", 0, [-2, -1, 0, 1]); later(S, 0.8, S2 => slid(S2, "120", -1, [-2, -1, 0, 1])) } },
    ],
  }),

  // ── 3. × a decimal ──
  pickBeat("guess-033", "What do you think $0.3 \\times 0.3$ is?", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true })
    S.eqFn = () => mulLine("0.3", "0.3")
  }, {
    options: ["$0.9$", "$0.09$", "$9$"], answer: 1, guess: true, after: 2800,
  }),
  watch("rect-intro", "$0.3 \\times 0.3$ is the area of a rectangle $0.3$ wide and $0.3$ tall.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, rect: { w: 3, h: 3, drag: false } })
    sideTags(S, 3, 3)
    S.eqFn = () => mulLine("0.3", "0.3")
    look(S, ["eq"])
  }, 2.6),
  rectBeat("rect-drag", "Drag the corner to make it $0.3$ wide and $0.3$ tall.", 3, 3, [6, 5]),
  ask("count-9", "How many small squares are inside it?", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, rect: { w: 3, h: 3, drag: false } })
    sideTags(S, 3, 3)
  }, {
    answer: 9,
    slips: [{ v: 6, say: "That adds $3$ and $3$. Count the small squares: $3$ rows of $3$." }],
    walk: [
      { say: "It is $3$ small squares wide.", show: S => sideTags(S, 3, 3) },
      { say: "And $3$ rows tall.", tex: "3 \\times 3", show: S => sideTags(S, 3, 3) },
    ],
  }),
  watch("is-009", "$9$ small squares are $9$ hundredths, so $0.3 \\times 0.3 = 0.09$.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, rect: { w: 3, h: 3, drag: false } })
    sideTags(S, 3, 3)
    S.eqFn = () => mulLine("0.3", "0.3", "0.09")
    look(S, ["eq"])
  }),
  watch("smaller", "The answer is smaller than both numbers.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, rect: { w: 3, h: 3, drag: false } })
    sideTags(S, 3, 3)
    S.eqFn = () => row([numRow("z", "0.09"), op("lt", "<"), numRow("x", "0.3")])
    look(S, ["eq"])
  }),
  rectBeat("rect-42", "Now make a rectangle $0.4$ wide and $0.2$ tall.", 4, 2, [3, 3]),
  ask("w14-q2", "So what is $0.4 \\times 0.2$?", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, rect: { w: 4, h: 2, drag: false } })
    sideTags(S, 4, 2)
  }, {
    answer: 0.08,
    form: (_S, box) => row([numRow("x", "0.4"), op("o", "\\times"), numRow("y", "0.2"), op("eq", "="), box]),
    slips: [{ v: 0.8, say: "$8$ small squares are $8$ hundredths." }, { v: 8, say: "$8$ small squares are $8$ hundredths." }],
    walk: [
      { say: "Count the small squares inside.", tex: "4 \\times 2 = 8", show: S => sideTags(S, 4, 2) },
      { say: "Each small square is one hundredth.", show: S => { const b = blocksOf(S, "b"); if (b) b.pulse = "squares" } },
    ],
  }),

  // ── 4. The shortcut ──
  watch("rule-1", "Here is a quicker way. First multiply without the points: $3 \\times 3 = 9$.", S => {
    resetBeat(S)
    factorsTable(S, "0.3", "0.3")
    S.eqFn = () => stack("s", mulLine("0.3", "0.3"), row([atom("a", "3"), op("o1", "\\times"), atom("b", "3"), op("e1", "="), atom("c", "9")]))
    look(S, ["eq"])
  }, 2.6),
  watch("rule-2", "Then count the digits after the points: $1 + 1 = 2$.", S => {
    resetBeat(S)
    factorsTable(S, "0.3", "0.3", true)
    S.eqFn = () => row([numRow("x", "0.3", { pulse: k => k === 1 }), op("o", "\\times"), numRow("y", "0.3", { pulse: k => k === 1 })])
    look(S, ["eq"])
  }, 2.4),
  watch("rule-3", "So the answer has $2$ digits after the point, and the $9$ moves $2$ columns right.", S => {
    resetBeat(S)
    slid(S, "9", 0, [0, 1, 2])
    later(S, 1.0, S2 => slid(S2, "9", -2, [0, 1, 2]))
    S.eqFn = () => mulLine("0.3", "0.3", "0.09")
    look(S, ["eq"])
  }, 2.8),
  watch("rule-why", "It works because each digit after a point is one more $\\div 10$.", S => {
    resetBeat(S)
    slid(S, "9", -2, [0, 1, 2])
    S.eqFn = () => row([numRow("x", "0.3"), op("o", "\\times"), numRow("y", "0.3"), op("eq", "="), atom("a", "3 \\times 3 \\div 10 \\div 10")])
    look(S, ["eq"])
  }, 2.6),
  mulAsk("w11-q1", "Work out $0.2 \\times 0.07$.", "0.2", "0.07", { digits: "14", slips: [{ v: 0.14, say: "Count the digits after both points: $1 + 2 = 3$." }, { v: 1.4, say: "Count the digits after both points: $1 + 2 = 3$." }] }),
  mulAsk("s11-q1", "Work out $2.6 \\times 0.2$.", "2.6", "0.2", { digits: "52", slips: [{ v: 5.2, say: "Count the digits after both points: $1 + 1 = 2$." }, { v: 0.052, say: "That's $3$ places. Count again: $1 + 1 = 2$." }] }),
  mulAsk("s20-q1", "Work out $0.05 \\times 0.3$.", "0.05", "0.3", { digits: "15", slips: [{ v: 0.15, say: "Count the digits after both points: $2 + 1 = 3$." }, { v: 1.5, say: "Count the digits after both points: $2 + 1 = 3$." }] }),
  mulAsk("w10-q1b", "Work out $1.3 \\times 0.03$.", "1.3", "0.03", { digits: "39", slips: [{ v: 0.39, say: "Count the digits after both points: $1 + 2 = 3$." }, { v: 3.9, say: "Count the digits after both points: $1 + 2 = 3$." }] }),
  ask("s23-q1", "Work out $0.5^2$.", S => { resetBeat(S); factorsTable(S, "0.5", "0.5") }, {
    answer: 0.25,
    form: (_S, box) => row([atom("x", decTex("0.5") + "^2"), op("eq", "="), box]),
    slips: [{ v: 1, say: "$0.5^2$ means $0.5 \\times 0.5$, not $0.5 \\times 2$." }, { v: 2.5, say: "Count the digits after both points: $1 + 1 = 2$." }, { v: 0.1, say: "$0.5^2$ means $0.5 \\times 0.5$." }],
    walk: [
      { say: "$0.5^2$ means $0.5 \\times 0.5$.", tex: "0.5 \\times 0.5", show: S => factorsTable(S, "0.5", "0.5") },
      { say: "Multiply the digits, then count the places: $1 + 1 = 2$.", tex: "5 \\times 5 = 25", show: S => factorsTable(S, "0.5", "0.5", true) },
    ],
  }),
  mulAsk("s18-q1", "Work out $0.9 \\times 0.011$.", "0.9", "0.011", { digits: "99", slips: [{ v: 0.099, say: "Count the digits after both points: $1 + 3 = 4$." }, { v: 0.99, say: "Count the digits after both points: $1 + 3 = 4$." }] }),
  mulAsk("w13-q2", "Work out $3.01 \\times 0.02$.", "3.01", "0.02", { digits: "602", slips: [{ v: 0.602, say: "Count the digits after both points: $2 + 2 = 4$." }, { v: 6.02, say: "Count the digits after both points: $2 + 2 = 4$." }, { v: 0.0062, say: "$301 \\times 2 = 602$. Keep the $0$ in the middle." }] }),

  // ── 5. Multiply first ──
  watch("mult-first", "When there is $\\times$ and $+$, we multiply first.", S => {
    resetBeat(S)
    S.eqFn = () => row([numRow("p", "0.7"), op("pl", "+"), numRow("x", "0.2", { pulse: () => true }), op("o", "\\times", { pulse: true }), numRow("y", "0.3", { pulse: () => true })])
    factorsTable(S, "0.2", "0.3")
    look(S, ["eq"])
  }),
  mulAsk("w12-a", "Work out $0.7 + 0.2 \\times 0.3$. First, work out $0.2 \\times 0.3$.", "0.2", "0.3", { digits: "6", slips: [{ v: 0.6, say: "Count the digits after both points: $1 + 1 = 2$." }, { v: 0.27, say: "That adds first. Work out $0.2 \\times 0.3$ first." }] }),
  ask("w12-b", "Now add $0.7 + 0.06$.", S => { resetBeat(S); table(S, [0, 1, 2], [{ id: "a", digits: digitsOf("0.70") }, { id: "b", digits: digitsOf("0.06") }], { pulse: ["a:2"] }) }, {
    answer: 0.76,
    above: () => row([numRow("x", "0.2"), op("o", "\\times"), numRow("y", "0.3"), op("e0", "="), numRow("z", "0.06")]),
    form: (_S, box) => row([numRow("p", "0.7"), op("pl", "+"), numRow("q", "0.06"), op("eq", "="), box]),
    slips: [{ v: 0.13, say: "Line up the points: $0.70 + 0.06$." }, { v: 0.706, say: "Line up the points: $0.70 + 0.06$." }],
    walk: [
      { say: "Line up the points, and fill the gap with $0$.", show: S => table(S, [0, 1, 2], [{ id: "a", digits: digitsOf("0.70") }, { id: "b", digits: digitsOf("0.06") }], { pulse: ["a:2"] }) },
      { say: "Add each column from the right.", show: S => table(S, [0, 1, 2], [{ id: "a", digits: digitsOf("0.70") }, { id: "b", digits: digitsOf("0.06") }], { glow: 2 }) },
    ],
  }),
  mulAsk("w20-a", "Work out $2 - 1.2 \\times 0.3$. First, work out $1.2 \\times 0.3$.", "1.2", "0.3", { digits: "36", slips: [{ v: 3.6, say: "Count the digits after both points: $1 + 1 = 2$." }, { v: 0.24, say: "That takes away first. Work out $1.2 \\times 0.3$ first." }] }),
  {
    id: "w20-b", say: "Now work out $2 - 0.36$.",
    enter: S => {
      resetBeat(S)
      startSum(S, "−", "2", "0.36")
      S.eqFn = S2 => stack("ab", row([numRow("x", "1.2"), op("o", "\\times"), numRow("y", "0.3"), op("e0", "="), numRow("z", "0.36")]), row([atom("p", "2"), op("mi", "-"), numRow("q", "0.36"), ...(S2.input?.state === "right" ? [op("eq", "="), numRow("r", "1.64")] : [])]))
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 2400,
    walk: [
      { say: "$2$ is $2.00$, so the points line up.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = null; S.table!.pulse = [...sm.zeros] } } },
      { say: "Start on the right. Swap from the left when the top digit is too small.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = 2; S.table!.pulse = []; sm.lend = 1 } } },
    ],
  },
  {
    id: "s16-a", say: "Work out $(2.05 + 1.4) \\times 0.2$. First, work out the bracket.",
    enter: S => {
      resetBeat(S)
      startSum(S, "+", "2.05", "1.4")
      S.eqFn = S2 => row([numRow("p", "2.05"), op("pl", "+"), numRow("q", "1.4"), ...(S2.input?.state === "right" ? [op("eq", "="), numRow("r", "3.45")] : [])])
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 2400,
    walk: [
      { say: "$1.4$ is $1.40$, so the points line up.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = null; S.table!.pulse = [...sm.zeros] } } },
      { say: "Add each column, starting on the right.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = 2; S.table!.pulse = [] } } },
    ],
  },
  mulAsk("s16-b", "Now work out $3.45 \\times 0.2$.", "3.45", "0.2", { digits: "690", slips: [{ v: 6.9, say: "Count the digits after both points: $2 + 1 = 3$." }, { v: 0.069, say: "$345 \\times 2 = 690$, and $3$ places gives $0.690$." }] }),
  {
    id: "end", say: "Multiply the digits, then give the answer as many digits after the point as the question has.",
    enter: S => {
      resetBeat(S)
      factorsTable(S, "2.6", "0.2", true)
      S.eqFn = () => stack("s", row([atom("a", "26"), op("o1", "\\times"), atom("b", "2"), op("e1", "="), atom("c", "52")]), mulLine("2.6", "0.2", "0.52"))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]
void PINK
void ORANGE
void CHALK

const PARTS: [string, string][] = [
  ["x10-lots", "Multiplying by $10$, $100$ and $1000$"],
  ["hops-4", "Times a whole number"],
  ["guess-033", "Times a decimal"],
  ["rule-1", "The quick way"],
  ["mult-first", "Multiply first"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
