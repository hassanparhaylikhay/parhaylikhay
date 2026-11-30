/**
 * Dividing decimals (1.6). ÷ 10, 100, 1000 moves the digits right (the
 * student drags them). ÷ a whole number is sharing: 6 strips into 3
 * groups; for 1.8 ÷ 6 the whole breaks into 10 strips first. Short
 * division with the point straight up (s23_11 Q1(a) 1234.4 ÷ 8), zeros
 * added to keep going (3 ÷ 8), and 1 ÷ 3 that never ends. ÷ a decimal:
 * how many 0.2s fit into 6, then the whole line made ten times bigger with
 * the hops unchanged, so 6 ÷ 0.2 = 60 ÷ 2. Exam questions: s14_11 Q2(b),
 * s06 Q1(b), w10_12 Q2(a), w21_12 Q6(a), w22_12 Q1(a), s14_12 Q1(b),
 * s19_11 Q1(b), w15_11 Q6(b).
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, BLUE, CHALK, line, lineOf, blocks, blocksOf, table, resetBeat, say, later, over, shifted, choose } from "./scene"
import { type Beat, type Walk, look, watch, numRow, stack, ask } from "./kit"
import { startDiv } from "./divsum"

// ── helpers ──────────────────────────────────────────────────────────────

/** A division written in the working: `a ÷ b`, and `= ans` once known. */
const divLine = (a: string, b: string, ans?: string, id = "d"): ENode => row([numRow(`${id}x`, a), op(`${id}o`, "\\div"), numRow(`${id}y`, b), ...(ans ? [op(`${id}e`, "="), numRow(`${id}z`, ans)] : [])])
/** Columns wide enough for numbers moved by the given shifts. */
function colsFor(nums: string[], shifts: number[]): number[] {
  let lo = 0, hi = 0
  const a = Math.min(...shifts), b = Math.max(...shifts)
  for (const n of nums) for (let s = a; s <= b; s++) for (const k of Object.keys(shifted(n, s).digits).map(Number)) { lo = Math.min(lo, k); hi = Math.max(hi, k) }
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
}
/** Rows of the table, each number moved `shift` places left (negative: right), zeros filled in breathing. */
function slidRows(S: Scene, nums: string[], shift: number, cols: number[], o: { glow?: number | null } = {}) {
  const pulse: string[] = []
  const rows = nums.map((n, i) => {
    const id = "ab"[i]
    const sh = shifted(n, shift)
    for (const k of sh.zeros) pulse.push(`${id}:${k}`)
    return { id, digits: sh.digits, keys: sh.keys }
  })
  table(S, cols, rows, { glow: o.glow ?? null, pulse })
}
const fmt = (v: number) => { for (let p = 0; p <= 6; p++) if (Math.abs(v * 10 ** p - Math.round(v * 10 ** p)) < 1e-6) return (Math.round(v * 10 ** p) / 10 ** p).toFixed(p); return String(v) }

/** Drag a number's digits right (whole columns) until it has been divided as asked. */
function slideRight(id: string, text: string, num: string, by: number, o: { rightNote?: string; after?: number } = {}): Beat {
  const cols = colsFor([num], [0, -by, -Math.min(3, by + 1)])
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      slidRows(S, [num], 0, cols)
      S.table!.slide = { rows: ["a"], min: -Math.min(3, by + 1), max: 0, shift: 0 }
      S.onSlide = (S2, shift, ended) => {
        if (S2.got.has("done")) return
        slidRows(S2, [num], shift, cols)
        if (S2.table) S2.table.slide = { rows: ["a"], min: -Math.min(3, by + 1), max: 0, shift }
        if (!ended) return
        if (shift === -by) {
          S2.got.add("done")
          if (S2.table) S2.table.slide = null
          say(S2, o.rightNote ?? "The digits moved right; the point stayed where it was.", "calm", 600)
          return
        }
        say(S2, -shift < by ? `Keep going: $\\div ${10 ** by}$ moves each digit ${by} ${by === 1 ? "column" : "columns"} right.` : `That's too far: $\\div ${10 ** by}$ moves each digit ${by} ${by === 1 ? "column" : "columns"}.`, "wrong", 3.6)
      }
      S.eqFn = S2 => divLine(num, String(10 ** by), S2.got.has("done") ? fmt(Number(num) / 10 ** by) : undefined)
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: o.after ?? 2600,
  }
}

/** Cells for n wholes: strips per whole (a list), the rest empty. */
const stripsCells = (per: number[]) => per.map(s => "t".repeat(s * 10).padEnd(100, ".")).join("")
/** Deal `total` strips from the pile into `groups` groups, one at a time round the groups. */
function deal(S: Scene, total: number, groups: number, pileWholes: number, dur = 3.2) {
  const each = total / groups
  over(S, dur, (S2, e) => {
    const given = Math.round(e * total)
    const per = Array.from({ length: groups }, (_, g) => Math.floor(given / groups) + (g < given % groups ? 1 : 0))
    const pile = blocksOf(S2, "p"), gs = blocksOf(S2, "g")
    const left = total - given
    if (pile) pile.cells = stripsCells(Array.from({ length: pileWholes }, (_, w) => Math.max(0, Math.min(10, left - w * 10))))
    if (gs) gs.cells = stripsCells(per)
    void each
  }, 0.5)
}

/** A short division to work, one digit at a time from the left. */
function divBeat(id: string, text: string, num: string, d: number, o: { zeros?: number[]; above?: () => ENode; walk?: Walk } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      startDiv(S, num, d, { zeros: o.zeros })
      S.eqFn = S2 => {
        const done = S2.input?.state === "right"
        const shown = num.includes(".") ? num.replace(/\.?0+$/, "") : num
        const line0 = divLine(shown, String(d), done ? fmt(Number(num) / d) : undefined)
        return o.above ? stack("ab", o.above(), line0) : line0
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 2600,
    walk: o.walk ?? [
      { say: "Start with the column on the left.", show: S => { const dv = S.table?.div; if (dv) S.table!.glow = null } },
      { say: `In each column, ask how many $${d}$s fit. What is left over goes in front of the next digit.`, show: S => { const dv = S.table?.div; if (dv && dv.at !== null) dv.rem = { ...dv.rem } } },
    ],
  }
}

/**
 * Make the divisor whole: tap × 10, and both numbers' digits move one
 * column left, until the divisor has no digits after the point.
 */
function scaleBeat(id: string, text: string, a: string, b: string): Beat {
  const need = b.includes(".") ? b.split(".")[1].length : 0
  const cols = colsFor([a, b], [0, need])
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      slidRows(S, [a, b], 0, cols)
      S.vals.k = 0
      const arm = (S2: Scene) => choose(S2, ["$\\times 10$"], -1, S3 => {
        const k = (S3.vals.k ?? 0) + 1
        S3.vals.k = k
        slidRows(S3, [a, b], k, cols)
        S3.touched = "eq"
        if (k >= need) { S3.got.add("done"); S3.choice = null; say(S3, `Now it's $${fmt(Number(a) * 10 ** need)} \\div ${fmt(Number(b) * 10 ** need)}$, and the answer is the same.`, "calm", 600); return }
        say(S3, `$${fmt(Number(b) * 10 ** k)}$ still has a digit after the point.`, "calm", 2.6)
        arm(S3)
      })
      arm(S)
      S.eqFn = S2 => {
        const k = S2.vals.k ?? 0
        return divLine(fmt(Number(a) * 10 ** k), fmt(Number(b) * 10 ** k))
      }
      look(S, ["eq", "chips"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2800,
  }
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. ÷ 10, 100, 1000 ──
  watch("d10", "Dividing by $10$ moves every digit one column to the right.", S => {
    resetBeat(S)
    slidRows(S, ["3"], 0, [-1, 0, 1, 2])
    later(S, 1.0, S2 => slidRows(S2, ["3"], -1, [-1, 0, 1, 2]))
    S.eqFn = () => divLine("3", "10", "0.3")
    look(S, ["eq"])
  }, 2.6),
  slideRight("d10-drag", "Drag the digits of $45.6$ one column to the right.", "45.6", 1),
  slideRight("d100-drag", "Now divide $7$ by $100$.", "7", 2, { rightNote: "The empty places get zeros: $0.07$.", after: 3200 }),
  ask("d1000", "Work out $52 \\div 1000$.", S => { resetBeat(S); slidRows(S, ["52"], 0, colsFor(["52"], [0, -3])) }, {
    answer: 0.052,
    form: (_S, box) => row([atom("x", "52"), op("o", "\\div"), atom("y", "1000"), op("eq", "="), box]),
    slips: [{ v: 0.52, say: "That moved the digits $2$ columns. $\\div 1000$ moves them $3$." }, { v: 5.2, say: "That moved the digits $1$ column. $\\div 1000$ moves them $3$." }],
    walk: [
      { say: "$\\div 1000$ moves every digit $3$ columns to the right.", show: S => slidRows(S, ["52"], 0, colsFor(["52"], [0, -3]), { glow: 0 }) },
      { say: "Watch them move. The empty places fill with zeros.", show: S => { later(S, 0.6, S2 => slidRows(S2, ["52"], -3, colsFor(["52"], [0, -3]))) } },
    ],
  }),

  // ── 2. Sharing ──
  watch("share-6", "$0.6 \\div 3$ means sharing $6$ strips between $3$ groups.", S => {
    resetBeat(S)
    blocks(S, "p", 1, { square: true, rows: false, cells: stripsCells([6]), slot: 0 })
    blocks(S, "g", 3, { square: true, rows: false, cells: stripsCells([0, 0, 0]), slot: 1 })
    deal(S, 6, 3, 1)
    S.eqFn = () => divLine("0.6", "3")
    look(S, ["eq"])
  }, 4.2),
  ask("share-6-ask", "Each group has $2$ strips. So what is $0.6 \\div 3$?", S => {
    resetBeat(S)
    blocks(S, "p", 1, { square: true, rows: false, cells: stripsCells([0]), slot: 0 })
    blocks(S, "g", 3, { square: true, rows: false, cells: stripsCells([2, 2, 2]), slot: 1 })
  }, {
    answer: 0.2,
    form: (_S, box) => row([numRow("x", "0.6"), op("o", "\\div"), atom("y", "3"), op("eq", "="), box]),
    slips: [{ v: 2, say: "Each group has $2$ strips, and a strip is a tenth." }, { v: 0.02, say: "A strip is a tenth, not a hundredth." }],
    walk: [
      { say: "Look at one group: $2$ strips.", show: S => { const g = blocksOf(S, "g"); if (g) g.pulse = "strips" } },
      { say: "A strip is one tenth.", tex: "2 \\times 0.1", show: S => { const g = blocksOf(S, "g"); if (g) g.pulse = "strips" } },
    ],
  }),
  watch("share-18", "Now let's work out $1.8 \\div 6$. There is $1$ whole and $8$ strips to share.", S => {
    resetBeat(S)
    blocks(S, "p", 2, { square: true, rows: false, lit: 180, slot: 0 })
    S.eqFn = () => divLine("1.8", "6")
    look(S, ["eq"])
  }),
  {
    id: "break-whole", say: "Tap the whole square to break it into $10$ strips.",
    enter: S => {
      resetBeat(S)
      blocks(S, "p", 2, { square: true, rows: false, lit: 180, slot: 0, pulse: "whole" })
      S.onBlockTap = (S2, _id, whole) => {
        if (S2.got.has("done")) return
        if (whole !== 0) { say(S2, "Tap the white square: the whole one.", "wrong", 2.6); return }
        S2.got.add("done")
        const p = blocksOf(S2, "p")!
        p.pulse = null
        p.cells = stripsCells([10, 8])
        S2.touched = "p"
        say(S2, "$1$ whole is $10$ tenths, so now there are $18$ strips.", "calm", 600)
      }
      S.eqFn = () => divLine("1.8", "6")
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2800,
  },
  watch("share-18-deal", "Now share the $18$ strips between $6$ groups.", S => {
    resetBeat(S)
    blocks(S, "p", 2, { square: true, rows: false, cells: stripsCells([10, 8]), slot: 0 })
    blocks(S, "g", 6, { square: true, rows: false, cells: stripsCells([0, 0, 0, 0, 0, 0]), slot: 1 })
    deal(S, 18, 6, 2, 4.2)
    S.eqFn = () => divLine("1.8", "6")
    look(S, ["eq"])
  }, 5.2),
  ask("share-18-ask", "So what is $1.8 \\div 6$?", S => {
    resetBeat(S)
    blocks(S, "p", 2, { square: true, rows: false, cells: stripsCells([0, 0]), slot: 0 })
    blocks(S, "g", 6, { square: true, rows: false, cells: stripsCells([3, 3, 3, 3, 3, 3]), slot: 1 })
  }, {
    answer: 0.3,
    form: (_S, box) => row([numRow("x", "1.8"), op("o", "\\div"), atom("y", "6"), op("eq", "="), box]),
    slips: [{ v: 3, say: "Each group has $3$ strips, and a strip is a tenth." }, { v: 0.03, say: "A strip is a tenth, not a hundredth." }],
    walk: [
      { say: "$18$ tenths shared between $6$ groups.", tex: "18 \\div 6 = 3", show: S => { const g = blocksOf(S, "g"); if (g) g.pulse = null } },
      { say: "Each group has $3$ strips, and a strip is a tenth.", show: S => { const g = blocksOf(S, "g"); if (g) g.pulse = "strips" } },
    ],
  }),

  // ── 3. Short division ──
  watch("bus", "For bigger numbers, use short division. The answer's point goes straight up.", S => {
    resetBeat(S)
    startDiv(S, "8.4", 4)
    S.input = null
    if (S.table?.div) S.table.div.at = null
    S.eqFn = () => divLine("8.4", "4")
    look(S, ["eq"])
  }, 2.6),
  divBeat("bus-84", "Work out $8.4 \\div 4$, one digit at a time from the left.", "8.4", 4),
  divBeat("bus-75", "Now work out $7.5 \\div 3$.", "7.5", 3),
  divBeat("s23-q1", "Work out $1234.4 \\div 8$.", "1234.4", 8),
  watch("pad", "For $3 \\div 8$, write $3$ as $3.000$. The extra zeros let us keep going.", S => {
    resetBeat(S)
    startDiv(S, "3.000", 8, { zeros: [1, 2, 3] })
    S.input = null
    if (S.table?.div) S.table.div.at = null
    S.eqFn = () => divLine("3", "8")
    look(S, ["eq"])
  }, 2.6),
  divBeat("bus-38", "Now work out $3 \\div 8$.", "3.000", 8, { zeros: [1, 2, 3] }),
  watch("third", "$1 \\div 3$ never stops, because there is always $1$ left over. We write it as $0.\\dot{3}$.", S => {
    resetBeat(S)
    startDiv(S, "1.000", 3, { zeros: [1, 2, 3] })
    S.input = null
    const dv = S.table?.div
    if (dv) { dv.at = null; dv.ans = { 0: "0", 1: "3", 2: "3", 3: "3" }; dv.rem = { 1: 1, 2: 1, 3: 1 } }
    S.eqFn = () => row([numRow("x", "1"), op("o", "\\div"), atom("y", "3"), op("eq", "="), atom("z", "0.333\\ldots"), op("e2", "="), atom("w", "0.\\dot{3}")])
    look(S, ["eq"])
  }, 2.8),

  // ── 4. Dividing by a decimal ──
  watch("fit", "$6 \\div 0.2$ asks how many $0.2$s fit into $6$.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1, { level: 1, labels: 1, only: [0, 0.2, 1] })
    l.hops = { from: 0, size: 0.2, n: 5, nD: 0, col: BLUE, count: true }
    S.eqFn = () => divLine("6", "0.2")
    look(S, ["eq"])
  }, 3.4),
  watch("five", "$5$ of them fit into each whole.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1, { level: 1, labels: 1, only: [0, 0.2, 1] })
    l.hops = { from: 0, size: 0.2, n: 5, nD: 5, col: BLUE, count: true }
    S.eqFn = () => divLine("6", "0.2")
    look(S, ["eq"])
  }),
  watch("thirty", "So $6$ wholes hold $6 \\times 5 = 30$ of them.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 6, { level: 0, labels: 0 })
    l.hops = { from: 0, size: 0.2, n: 30, nD: 5, col: BLUE }
    S.eqFn = () => divLine("6", "0.2", "30")
    look(S, ["eq"])
  }, 3.2),
  watch("bigger", "Now make every number $10$ times bigger. The hops stay the same, so there are still $30$.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 6, { level: 0, labels: 0 })
    l.hops = { from: 0, size: 0.2, n: 30, nD: 30, col: BLUE }
    l.labelScale = { v: 1, t: 1 }
    later(S, 0.8, S2 => { const L2 = lineOf(S2, "m"); if (L2?.labelScale) L2.labelScale.t = 10 })
    S.eqFn = S2 => { const big = (lineOf(S2, "m")?.labelScale?.v ?? 1) > 5; return big ? divLine("60", "2", "30") : divLine("6", "0.2", "30") }
    look(S, ["eq"])
  }, 3.2),
  watch("same", "So $6 \\div 0.2 = 60 \\div 2$. Multiplying both by $10$ keeps the answer the same.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 6, { level: 0, labels: 0 })
    l.hops = { from: 0, size: 0.2, n: 30, nD: 30, col: BLUE }
    l.labelScale = { v: 10, t: 10 }
    S.eqFn = () => stack("s", divLine("6", "0.2", "30", "a"), divLine("60", "2", "30", "b"))
    look(S, ["eq"])
  }, 2.6),
  watch("rule", "So we multiply both numbers by $10$ until we divide by a whole number.", S => {
    resetBeat(S)
    slidRows(S, ["6", "0.2"], 1, colsFor(["6", "0.2"], [0, 1]))
    S.eqFn = () => divLine("60", "2")
    look(S, ["eq"])
  }),
  scaleBeat("s14-scale", "Work out $18 \\div 0.2$. Tap $\\times 10$ until $0.2$ is a whole number.", "18", "0.2"),
  ask("s14-q2", "Now work out $180 \\div 2$.", S => { resetBeat(S); slidRows(S, ["18", "0.2"], 1, colsFor(["18", "0.2"], [0, 1])) }, {
    answer: 90,
    above: () => divLine("18", "0.2", undefined, "p"),
    form: (_S, box) => row([atom("x", "180"), op("o", "\\div"), atom("y", "2"), op("eq", "="), box]),
    slips: [{ v: 9, say: "Half of $180$ is $90$." }, { v: 900, say: "Half of $180$ is $90$." }],
    walk: [
      { say: "$180 \\div 2$ is half of $180$.", show: S => slidRows(S, ["18", "0.2"], 1, colsFor(["18", "0.2"], [0, 1]), { glow: 0 }) },
      { say: "Half of $18$ is $9$, so half of $180$ is ten times that.", tex: "18 \\div 2 = 9", show: S => slidRows(S, ["18", "0.2"], 1, colsFor(["18", "0.2"], [0, 1]), { glow: -1 }) },
    ],
  }),
  scaleBeat("s06-scale", "Work out $5.6 \\div 0.08$. Tap $\\times 10$ until $0.08$ is whole.", "5.6", "0.08"),
  ask("s06-q1", "Now work out $560 \\div 8$.", S => { resetBeat(S); slidRows(S, ["5.6", "0.08"], 2, colsFor(["5.6", "0.08"], [0, 2])) }, {
    answer: 70,
    above: () => divLine("5.6", "0.08", undefined, "p"),
    form: (_S, box) => row([atom("x", "560"), op("o", "\\div"), atom("y", "8"), op("eq", "="), box]),
    slips: [{ v: 7, say: "$56 \\div 8 = 7$, so $560 \\div 8$ is ten times that." }, { v: 700, say: "$56 \\div 8 = 7$, so $560 \\div 8$ is ten times that." }],
    walk: [
      { say: "Start with $56 \\div 8$.", tex: "56 \\div 8 = 7", show: S => slidRows(S, ["5.6", "0.08"], 2, colsFor(["5.6", "0.08"], [0, 2]), { glow: -1 }) },
      { say: "$560$ is ten times $56$, so the answer is ten times as big.", show: S => slidRows(S, ["5.6", "0.08"], 2, colsFor(["5.6", "0.08"], [0, 2]), { glow: 0 }) },
    ],
  }),
  scaleBeat("w10-scale", "Work out $6.3 \\div 0.09$. Make $0.09$ whole first.", "6.3", "0.09"),
  ask("w10-q2", "Now work out $630 \\div 9$.", S => { resetBeat(S); slidRows(S, ["6.3", "0.09"], 2, colsFor(["6.3", "0.09"], [0, 2])) }, {
    answer: 70,
    above: () => divLine("6.3", "0.09", undefined, "p"),
    form: (_S, box) => row([atom("x", "630"), op("o", "\\div"), atom("y", "9"), op("eq", "="), box]),
    slips: [{ v: 7, say: "$63 \\div 9 = 7$, so $630 \\div 9$ is ten times that." }, { v: 700, say: "$63 \\div 9 = 7$, so $630 \\div 9$ is ten times that." }],
    walk: [
      { say: "Start with $63 \\div 9$.", tex: "63 \\div 9 = 7", show: S => slidRows(S, ["6.3", "0.09"], 2, colsFor(["6.3", "0.09"], [0, 2]), { glow: -1 }) },
      { say: "$630$ is ten times $63$.", show: S => slidRows(S, ["6.3", "0.09"], 2, colsFor(["6.3", "0.09"], [0, 2]), { glow: 0 }) },
    ],
  }),
  scaleBeat("w21-scale", "Work out $69 \\div 0.3$. Make $0.3$ whole first.", "69", "0.3"),
  divBeat("w21-q6", "Now work out $690 \\div 3$.", "690", 3, { above: () => divLine("69", "0.3", undefined, "p") }),
  scaleBeat("w22-scale", "Work out $80 \\div 0.02$. Make $0.02$ whole first.", "80", "0.02"),
  ask("w22-q1", "Now work out $8000 \\div 2$.", S => { resetBeat(S); slidRows(S, ["80", "0.02"], 2, colsFor(["80", "0.02"], [0, 2])) }, {
    answer: 4000,
    above: () => divLine("80", "0.02", undefined, "p"),
    form: (_S, box) => row([atom("x", "8000"), op("o", "\\div"), atom("y", "2"), op("eq", "="), box]),
    slips: [{ v: 400, say: "Half of $8000$ is $4000$." }, { v: 40, say: "Half of $8000$ is $4000$." }],
    walk: [
      { say: "$8000 \\div 2$ is half of $8000$.", show: S => slidRows(S, ["80", "0.02"], 2, colsFor(["80", "0.02"], [0, 2]), { glow: -3 }) },
      { say: "Half of $8$ thousands is $4$ thousands.", tex: "8 \\div 2 = 4", show: S => slidRows(S, ["80", "0.02"], 2, colsFor(["80", "0.02"], [0, 2]), { glow: -3 }) },
    ],
  }),
  scaleBeat("s14b-scale", "Work out $0.018 \\div 0.06$. Make $0.06$ whole first.", "0.018", "0.06"),
  divBeat("s14b-q1", "Now work out $1.8 \\div 6$.", "1.8", 6, { above: () => divLine("0.018", "0.06", undefined, "p") }),

  // ── 5. More exam questions ──
  watch("div-first", "In $1 + 0.6 \\div 0.02$, we divide first.", S => {
    resetBeat(S)
    S.eqFn = () => row([atom("p", "1"), op("pl", "+"), numRow("x", "0.6", { pulse: () => true }), op("o", "\\div", { pulse: true }), numRow("y", "0.02", { pulse: () => true })])
    slidRows(S, ["0.6", "0.02"], 0, colsFor(["0.6", "0.02"], [0, 2]))
    look(S, ["eq"])
  }),
  scaleBeat("s19-scale", "Make $0.02$ whole first.", "0.6", "0.02"),
  ask("s19-a", "So what is $60 \\div 2$?", S => { resetBeat(S); slidRows(S, ["0.6", "0.02"], 2, colsFor(["0.6", "0.02"], [0, 2])) }, {
    answer: 30,
    form: (_S, box) => row([atom("x", "60"), op("o", "\\div"), atom("y", "2"), op("eq", "="), box]),
    slips: [{ v: 3, say: "Half of $60$ is $30$." }],
    walk: [
      { say: "$60 \\div 2$ is half of $60$.", show: S => slidRows(S, ["0.6", "0.02"], 2, colsFor(["0.6", "0.02"], [0, 2]), { glow: -1 }) },
      { say: "Half of $6$ tens is $3$ tens.", tex: "6 \\div 2 = 3", show: S => slidRows(S, ["0.6", "0.02"], 2, colsFor(["0.6", "0.02"], [0, 2]), { glow: -1 }) },
    ],
  }),
  ask("s19-q1", "Now add the $1$. What is $1 + 0.6 \\div 0.02$?", S => { resetBeat(S); slidRows(S, ["0.6", "0.02"], 2, colsFor(["0.6", "0.02"], [0, 2])) }, {
    answer: 31,
    above: () => row([numRow("x", "0.6"), op("o", "\\div"), numRow("y", "0.02"), op("e0", "="), atom("z", "30")]),
    form: (_S, box) => row([atom("p", "1"), op("pl", "+"), atom("q", "30"), op("eq", "="), box]),
    slips: [{ v: 30, say: "Don't forget to add the $1$." }, { v: 1.3, say: "The division gave $30$, not $0.3$." }],
    walk: [
      { say: "The division gave $30$.", show: S => slidRows(S, ["0.6", "0.02"], 2, colsFor(["0.6", "0.02"], [0, 2])) },
      { say: "Now add the $1$ in front.", tex: "1 + 30", show: S => slidRows(S, ["0.6", "0.02"], 2, colsFor(["0.6", "0.02"], [0, 2]), { glow: 0 }) },
    ],
  }),
  watch("w15-given", "We are told $538 \\times 210 = 112\\,980$.", S => {
    resetBeat(S)
    slidRows(S, ["112.98"], 0, colsFor(["112.98"], [0]))
    S.eqFn = () => stack("g", row([atom("a", "538"), op("x", "\\times"), atom("b", "210"), op("e", "="), atom("c", "112\\,980")]), divLine("112.98", "210"))
    look(S, ["eq"])
  }),
  watch("w15-link", "$112.98$ is $112\\,980 \\div 1000$, so the answer is $538 \\div 1000$.", S => {
    resetBeat(S)
    slidRows(S, ["538"], 0, colsFor(["538"], [0, -3]))
    later(S, 0.9, S2 => slidRows(S2, ["538"], -3, colsFor(["538"], [0, -3])))
    S.eqFn = () => stack("g", row([atom("a", "112\\,980"), op("x", "\\div"), atom("b", "210"), op("e", "="), atom("c", "538")]), divLine("112.98", "210"))
    look(S, ["eq"])
  }, 2.8),
  ask("w15-q6", "So what is $112.98 \\div 210$?", S => { resetBeat(S); slidRows(S, ["538"], 0, colsFor(["538"], [0, -3])) }, {
    answer: 0.538,
    above: () => row([atom("a", "112\\,980"), op("x", "\\div"), atom("b", "210"), op("e", "="), atom("c", "538")]),
    form: (_S, box) => row([numRow("x", "112.98"), op("o", "\\div"), atom("y", "210"), op("eq", "="), box]),
    slips: [{ v: 5.38, say: "$112.98$ is $112\\,980 \\div 1000$, so divide $538$ by $1000$." }, { v: 53.8, say: "$112.98$ is $112\\,980 \\div 1000$, so divide $538$ by $1000$." }, { v: 538, say: "$112.98$ is $1000$ times smaller than $112\\,980$." }],
    walk: [
      { say: "$112.98$ is $112\\,980$ divided by $1000$.", show: S => slidRows(S, ["538"], 0, colsFor(["538"], [0, -3]), { glow: 0 }) },
      { say: "So divide $538$ by $1000$ too: $3$ columns right.", show: S => { later(S, 0.6, S2 => slidRows(S2, ["538"], -3, colsFor(["538"], [0, -3]))) } },
    ],
  }),
  {
    id: "end", say: "To divide by a decimal, multiply both by $10$ until it is whole, then divide.",
    enter: S => {
      resetBeat(S)
      slidRows(S, ["5.6", "0.08"], 2, colsFor(["5.6", "0.08"], [0, 2]))
      S.eqFn = () => stack("s", divLine("5.6", "0.08", undefined, "a"), divLine("560", "8", "70", "b"))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]
void CHALK
void frac

const PARTS: [string, string][] = [
  ["d10", "Dividing by $10$, $100$ and $1000$"],
  ["share-6", "Sharing"],
  ["bus", "Short division"],
  ["fit", "Dividing by a decimal"],
  ["div-first", "More exam questions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
