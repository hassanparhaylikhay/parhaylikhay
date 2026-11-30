/**
 * Adding and taking away decimals (1.6). Blocks first: carry one square of
 * strips onto another and see tenths join tenths; ten tenths make a whole;
 * 0.25 + 0.13 keeps tenths with tenths and hundredths with hundredths. The
 * mistake of lining up on the right (0.5 + 0.25 written as 0.30), then the
 * column sum in the table: points lined up, gaps filled with 0, one column
 * at a time from the right, carries moving left as ten pieces join into
 * one. Taking away: a strip broken into ten small squares when there are
 * not enough, then the same swap in the table. Exam questions: w10_11 Q1(a)
 * 35 − 27.3 and w16_12 Q1(a) 9.03 − (4.273 + 2.3).
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import { type Scene, PINK, CHALK, GREEN, BLUE, ORANGE, blocks, blocksOf, table, digitsOf, resetBeat, say, later, over, placeCol } from "./scene"
import { type Beat, type Walk, look, watch, numRow, stack, ask } from "./kit"
import { startSum, placesIn } from "./colsum"

// ── boards ───────────────────────────────────────────────────────────────

/** Two sets of blocks: `a` hundredths in the first (n wholes), `b` in the second, which can be carried onto the first. */
function twoSets(S: Scene, a: number, b: number, o: { n?: number; carry?: boolean } = {}) {
  resetBeat(S)
  blocks(S, "b", o.n ?? 1, { square: true, rows: true, lit: a, slot: 0 })
  blocks(S, "b2", 1, { square: true, rows: true, lit: b, slot: 1, dragTo: o.carry ? "b" : null })
}
/** Hundredths as the text of a number: 38 is "0.38", 130 is "1.3". */
const dec = (lit: number) => { const w = Math.floor(lit / 100), f = lit % 100; return f === 0 ? String(w) : f % 10 === 0 ? `${w}.${f / 10}` : `${w}.${String(f).padStart(2, "0")}` }

/** A sum written in the working: the question, and its answer once it is found. */
const sumLine = (a: string, opTex: string, b: string, ans?: string): ENode =>
  row([numRow("x", a), op("o", opTex), numRow("y", b), ...(ans ? [op("eq", "="), numRow("z", ans)] : [])])

/**
 * Carry the second set of blocks onto the first: they join, the number
 * shows, and the student then types it.
 */
function carryBeat(id: string, text: string, a: number, b: number, o: { n?: number; note?: string } = {}): Beat {
  return {
    id, say: text,
    enter: S => {
      twoSets(S, a, b, { n: o.n, carry: true })
      S.onBlocksDrop = S2 => {
        if (S2.got.has("done")) return
        S2.got.add("done")
        const b2 = blocksOf(S2, "b2"), b1 = blocksOf(S2, "b")
        if (b2) { b2.vis.t = 0; b2.dragTo = null }
        if (b1) b1.lit = a + b
        S2.touched = "b"
        if (o.note) say(S2, o.note, "calm", 600)
      }
      S.eqFn = S2 => sumLine(dec(a), "+", dec(b), S2.got.has("done") ? dec(a + b) : undefined)
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2800,
  }
}

/**
 * A column sum to work: `a op b`, lined up in the table, one digit at a
 * time from the right. Show me how lights the method on the table.
 */
function sumBeat(id: string, text: string, opk: "+" | "−", a: string, b: string, o: { walk?: Walk; then?: (S: Scene) => void; above?: () => ENode; zeros?: boolean } = {}): Beat {
  const opTex = opk === "+" ? "+" : "-"
  return {
    id, say: text,
    enter: S => {
      resetBeat(S)
      startSum(S, opk, a, b, { then: o.then, zeros: o.zeros })
      S.eqFn = S2 => {
        const done = S2.input?.state === "right"
        const line = sumLine(a, opTex, b, done ? String(S2.input?.answer) : undefined)
        return o.above ? stack("ab", o.above(), line) : line
      }
      look(S, ["eq", "keypad"])
    },
    done: S => S.input?.state === "right",
    advanceAfter: 2400,
    walk: o.walk ?? sumWalk(opk, a, b),
  }
}

/** The usual Show me how for a column sum: line up, fill with zeros, start on the right, carry or swap. */
function sumWalk(opk: "+" | "−", a: string, b: string): Walk {
  const p = Math.max(placesIn(a), placesIn(b))
  const steps: Walk = [
    { say: "The points are lined up, and any gap is filled with $0$.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = null; S.table!.pulse = ["a:0", "b:0", ...sm.zeros] } } },
    { say: "Start with the column on the right.", show: S => { const sm = S.table?.sum; if (sm) { sm.at = p; S.table!.pulse = [] } } },
  ]
  if (opk === "+") steps.push({ say: "If a column makes $10$ or more, write the last digit and carry the $1$ to the next column.", show: S => { if (S.table?.sum) S.table.sum.fx = { from: p, to: p - 1, t0: S.time, kind: "carry" } } })
  else steps.push({ say: "If the top digit is too small, tap the digit to its left to swap $1$ for $10$.", show: S => { if (S.table?.sum) S.table.sum.fx = { from: p - 1, to: p, t0: S.time, kind: "swap" } } })
  return steps
}

/** Right-aligned working, written the wrong way: "0.5" over "0.25" lined up on the right. */
function wrongWay(): ENode {
  const top = atom("w1", "\\phantom{+0}0.5")
  const mid = atom("w2", "+0.25")
  const ans = atom("w3", `\\phantom{+}{\\color{${PINK}}0.30}`)
  return frac("wl", stack("wt", top, mid), ans, CHALK)
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. Adding with blocks ──
  carryBeat("add-35", "Let's add $0.3 + 0.5$. Drag the second square onto the first.", 30, 50, { note: "$3$ tenths and $5$ tenths make $8$ tenths." }),
  ask("add-35-type", "So what is $0.3 + 0.5$?", S => { resetBeat(S); blocks(S, "b", 1, { square: true, rows: true, lit: 80 }) }, {
    answer: 0.8,
    form: (_S, box) => row([numRow("x", "0.3"), op("o", "+"), numRow("y", "0.5"), op("eq", "="), box]),
    slips: [{ v: 8, say: "It's $8$ tenths, less than $1$ whole." }, { v: 0.08, say: "It's $8$ strips, which is $8$ tenths." }],
    walk: [
      { say: "Count the strips: there are $8$.", show: S => { const b = blocksOf(S, "b")!; b.pulse = "strips" } },
      { say: "Each strip is a tenth.", tex: "8 \\times 0.1", show: S => { const b = blocksOf(S, "b")!; b.pulse = "strips" } },
    ],
  }),
  carryBeat("add-67", "Now let's add $0.6 + 0.7$. Drag the second square across.", 60, 70, { n: 2, note: "$10$ of the tenths fill one whole square." }),
  watch("ten-whole", "$13$ tenths is $1$ whole and $3$ tenths, so $0.6 + 0.7 = 1.3$.", S => {
    resetBeat(S)
    blocks(S, "b", 2, { square: true, rows: true, lit: 130, pulse: "whole" })
    S.eqFn = () => sumLine("0.6", "+", "0.7", "1.3")
    look(S, ["eq"])
  }, 2.6),
  carryBeat("add-2513", "Now add $0.25 + 0.13$ the same way.", 25, 13),
  watch("with-own", "Tenths join tenths, and hundredths join hundredths.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 38 })
    table(S, [0, 1, 2], [{ id: "a", digits: digitsOf("0.25") }, { id: "b", digits: digitsOf("0.13") }, { id: "c", digits: digitsOf("0.38") }], { pulse: ["c:1", "c:2"] })
    S.eqFn = () => sumLine("0.25", "+", "0.13", "0.38")
    look(S, ["eq"])
  }, 2.6),

  // ── 2. Line up the points ──
  watch("wrong", "Someone worked out $0.5 + 0.25$ like this. What went wrong?", S => {
    twoSets(S, 50, 25)
    S.eqFn = () => wrongWay()
    look(S, ["eq"])
  }, 2.6),
  watch("wrong-why", "Lined up on the right, the $5$ tenths are added as if they were $5$ hundredths.", S => {
    twoSets(S, 50, 25)
    const b = blocksOf(S, "b")
    if (b) b.pulse = "strips"
    S.eqFn = () => wrongWay()
    look(S, ["eq"])
  }, 2.6),
  watch("right-75", "The blocks show the real answer, $0.75$.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 75 })
    S.eqFn = () => sumLine("0.5", "+", "0.25", "0.75")
    look(S, ["eq"])
  }),
  watch("points", "So we line up the points, and fill the gap with a $0$.", S => {
    resetBeat(S)
    startSum(S, "+", "0.5", "0.25")
    if (S.table?.sum) S.table.sum.at = null
    S.input = null
    S.eqFn = () => sumLine("0.5", "+", "0.25")
    look(S, ["eq"])
  }, 2.6),
  sumBeat("col-075", "Now add each column, starting on the right. Type each digit.", "+", "0.5", "0.25"),
  sumBeat("col-247", "Now work out $2.47 + 1.85$.", "+", "2.47", "1.85"),
  sumBeat("col-36", "Now work out $3.6 + 4.75$.", "+", "3.6", "4.75"),
  watch("point-12", "Where is the point in $12$? A whole number has its point at the end, so $12$ is $12.00$.", S => {
    resetBeat(S)
    startSum(S, "+", "12", "3.45")
    if (S.table?.sum) S.table.sum.at = null
    S.input = null
    S.eqFn = () => sumLine("12", "+", "3.45")
    look(S, ["eq"])
  }, 2.6),
  sumBeat("col-12", "Now work out $12 + 3.45$.", "+", "12", "3.45"),

  // ── 3. Taking away with blocks ──
  {
    id: "take-83", say: "Let's work out $0.8 - 0.3$. We take $3$ strips away.",
    enter: S => {
      resetBeat(S)
      const b = blocks(S, "b", 1, { square: true, rows: true, lit: 80 })
      void b
      later(S, 1.2, S2 => { const B = blocksOf(S2, "b"); if (B) B.cells = cellsOf([["t", 5], ["x", 3]]) })
      later(S, 2.8, S2 => { const B = blocksOf(S2, "b"); if (B) { B.cells = null; B.lit = 50 } })
      S.eqFn = () => sumLine("0.8", "-", "0.3")
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.4,
  },
  ask("take-83-type", "So what is $0.8 - 0.3$?", S => { resetBeat(S); blocks(S, "b", 1, { square: true, rows: true, lit: 50 }) }, {
    answer: 0.5,
    form: (_S, box) => row([numRow("x", "0.8"), op("o", "-"), numRow("y", "0.3"), op("eq", "="), box]),
    slips: [{ v: 5, say: "It's $5$ tenths, less than $1$ whole." }, { v: 1.1, say: "That adds them. We take $0.3$ away." }],
    walk: [
      { say: "$8$ strips, take away $3$ strips.", show: S => { const B = blocksOf(S, "b")!; B.cells = cellsOf([["t", 5], ["x", 3]]) } },
      { say: "Count the strips that are left.", show: S => { const B = blocksOf(S, "b")!; B.cells = null; B.lit = 50; B.pulse = "strips" } },
    ],
  }),
  watch("take-27", "Now let's work out $0.5 - 0.27$. We need to take away $2$ strips and $7$ small squares.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 50 })
    S.eqFn = () => sumLine("0.5", "-", "0.27")
    look(S, ["eq"])
  }, 2.6),
  watch("no-squares", "But there are no small squares to take away.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 50, pulse: "strips" })
    S.eqFn = () => sumLine("0.5", "-", "0.27")
    look(S, ["eq"])
  }),
  {
    id: "break", say: "Tap one strip to break it into $10$ small squares.",
    enter: S => {
      resetBeat(S)
      blocks(S, "b", 1, { square: true, rows: true, lit: 50, pulse: "strips" })
      S.onBlockTap = (S2, _id, _w, strip) => {
        if (S2.got.has("done")) return
        if (strip > 4) { say(S2, "Tap one of the blue strips.", "wrong", 2.6); return }
        S2.got.add("done")
        S2.mem.broke = strip
        const B = blocksOf(S2, "b")!
        B.pulse = null
        B.cells = stripsWith(strip, "h")
        S2.touched = "b"
        say(S2, "$1$ tenth is $10$ hundredths.", "calm", 600)
      }
      S.eqFn = () => sumLine("0.5", "-", "0.27")
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2600,
  },
  {
    id: "take-away", say: "Now take away $7$ small squares and $2$ strips.",
    enter: S => {
      resetBeat(S)
      // the strip the student broke (the last one on a cold open)
      const k = S.mem.broke ?? 4
      blocks(S, "b", 1, { square: true, rows: true, lit: 0, cells: stripsWith(k, "h") })
      later(S, 1.0, S2 => { const b2 = blocksOf(S2, "b"); if (b2) b2.cells = takeCells(k) })
      later(S, 2.6, S2 => { const b2 = blocksOf(S2, "b"); if (b2) b2.cells = leftCells(k) })
      later(S, 3.6, S2 => { const b2 = blocksOf(S2, "b"); if (b2) { b2.cells = null; b2.lit = 23 } })
      S.eqFn = () => sumLine("0.5", "-", "0.27")
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.0,
  },
  ask("take-27-type", "So what is $0.5 - 0.27$?", S => { resetBeat(S); blocks(S, "b", 1, { square: true, rows: true, lit: 23 }) }, {
    answer: 0.23,
    form: (_S, box) => row([numRow("x", "0.5"), op("o", "-"), numRow("y", "0.27"), op("eq", "="), box]),
    slips: [{ v: 0.32, say: "That's $0.27 - 0.5$ the wrong way round in each column. Count what is left." }, { v: 0.37, say: "Count the blocks that are left." }, { v: 23, say: "It's $23$ hundredths, less than $1$ whole." }],
    walk: [
      { say: "$2$ strips are left.", show: S => { const B = blocksOf(S, "b")!; B.pulse = "strips" } },
      { say: "And $3$ small squares are left.", show: S => { const B = blocksOf(S, "b")!; B.pulse = "squares" } },
    ],
  }),

  // ── 4. Taking away in columns ──
  watch("swap-cols", "In the table, the same swap looks like this.", S => {
    resetBeat(S)
    startSum(S, "−", "0.5", "0.27")
    const sm = S.table?.sum
    if (sm) {
      sm.at = null
      later(S, 0.9, () => { sm.top[1] = 4; sm.top[2] = 10; sm.swapped[1] = "4"; sm.swapped[2] = "10"; sm.fx = { from: 1, to: 2, t0: S.time, kind: "swap" } })
    }
    S.input = null
    S.eqFn = () => sumLine("0.5", "-", "0.27")
    look(S, ["eq"])
  }, 3.0),
  sumBeat("col-527", "Now work it out in the table, from the right.", "−", "0.5", "0.27"),
  sumBeat("col-62", "Now work out $6.2 - 2.75$.", "−", "6.2", "2.75"),
  sumBeat("w10-q1", "Work out $35 - 27.3$.", "−", "35", "27.3"),
  sumBeat("w16-a", "Work out $9.03 - (4.273 + 2.3)$. Do the bracket first.", "+", "4.273", "2.3", {
    above: () => row([numRow("p", "9.03"), op("m", "-"), atom("lb", "("), numRow("q", "4.273"), op("pl", "+"), numRow("r", "2.3"), atom("rb", ")")]),
  }),
  sumBeat("w16-b", "Now take that answer away from $9.03$.", "−", "9.03", "6.573", {
    above: () => row([atom("lb", "("), numRow("q", "4.273"), op("pl", "+"), numRow("r", "2.3"), atom("rb", ")"), op("e0", "="), numRow("s", "6.573")]),
  }),
  {
    id: "end", say: "Line up the points, fill any gaps with $0$, then work from the right.",
    enter: S => {
      resetBeat(S)
      startSum(S, "+", "2.47", "1.85")
      const sm = S.table?.sum
      if (sm) { sm.ans = { 0: "4", 1: "3", 2: "2" }; sm.carry = { 0: 1, 1: 1 }; sm.at = null }
      S.input = null
      S.eqFn = () => sumLine("2.47", "+", "1.85", "4.32")
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

// ── cell pictures for taking away ────────────────────────────────────────

/** Cells from runs: [["t", 5], ["x", 3]] is 5 strips, then 3 strips being taken. */
function cellsOf(runs: [string, number][]): string {
  let s = ""
  for (const [ch, n] of runs) s += ch.repeat(n * 10)
  return s.padEnd(100, ".")
}
/** 5 strips with strip k broken into small squares. */
function stripsWith(k: number, ch: string): string {
  let s = ""
  for (let c = 0; c < 10; c++) s += c < 5 ? (c === k ? ch.repeat(10) : "t".repeat(10)) : ".........."
  return s
}
/** Taking 7 small squares from the broken strip k (its top 7) and 2 whole strips (the last two others). */
function takeCells(k: number): string {
  const others = [0, 1, 2, 3, 4].filter(c => c !== k)
  const gone = new Set(others.slice(-2))
  let s = ""
  for (let c = 0; c < 10; c++) {
    if (c >= 5) { s += ".........."; continue }
    if (c === k) { s += "hhh" + "xxxxxxx"; continue }
    s += gone.has(c) ? "x".repeat(10) : "t".repeat(10)
  }
  return s
}
/** What is left: 2 strips and 3 small squares (still in the broken strip's place). */
function leftCells(k: number): string {
  const others = [0, 1, 2, 3, 4].filter(c => c !== k)
  const keep = new Set(others.slice(0, 2))
  let s = ""
  for (let c = 0; c < 10; c++) {
    if (c === k) { s += "hhh......."; continue }
    s += keep.has(c) ? "t".repeat(10) : ".........."
  }
  return s
}
void GREEN
void BLUE
void ORANGE
void placeCol
void over

const PARTS: [string, string][] = [
  ["add-35", "Adding with blocks"],
  ["wrong", "Line up the points"],
  ["take-83", "Taking away with blocks"],
  ["swap-cols", "Taking away in columns"],
  ["w10-q1", "Exam questions"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
