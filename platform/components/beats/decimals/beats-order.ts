/**
 * Comparing, ordering and rounding decimals (1.5, 1.4, 1.9). Which is
 * bigger, 0.6 or 0.45: the blocks and the line show it, then the method
 * (line up the points, fill the gaps with zeros, compare from the left).
 * Tap the bigger one; the signs < and >. Put four in order by tapping them,
 * smallest first. The recurring dot, then s07 Q5(a) (66/100, 0.6̇, 0.67,
 * 666/1000) seen on a zoomed line. Rounding to the nearest whole number on
 * the line, then to decimal places with the next-digit rule, ending on
 * s11_12 Q19(a) (0.047852 to 2 decimal places).
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, type ENode } from "../equation"
import {
  type Scene, BLUE, ORANGE, PINK, CHALK, placeCol, line, lineOf, blocks, table, digitsOf, resetBeat, say, later, addPt, addCut,
} from "./scene"
import { type Beat, look, watch, numRow, stack, ask, pickBeat, band, qPt, decTex, tapNumber, orderBeat, numsRow } from "./kit"

const fr = (id: string, top: string, bot: string, col = CHALK): ENode => frac(id, atom(`${id}t`, top, { col }), atom(`${id}b`, bot, { col }), col)
const eqOp = (id = "eq") => op(id, "=")

// ── boards ───────────────────────────────────────────────────────────────

/** Two squares side by side, lit to a and b hundredths, each with its number under it. */
function twoSquares(S: Scene, a: number, b: number, ta: string, tb: string, pulse: [null | "strips" | "squares", null | "strips" | "squares"] = [null, null]) {
  resetBeat(S)
  blocks(S, "b", 1, { square: true, rows: true, lit: a, slot: 0, pulse: pulse[0] })
  blocks(S, "b2", 1, { square: true, rows: true, lit: b, slot: 1, pulse: pulse[1] })
  S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex(ta), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex(tb), size: 26 }]
}
/** Two sets of blocks, not lit yet, for a pair of numbers to compare (n wholes each). */
function pairBoard(S: Scene, _a: number, _b: number, n: number) {
  resetBeat(S)
  blocks(S, "b", n, { square: true, rows: true, lit: 0, slot: 0 })
  blocks(S, "b2", n, { square: true, rows: true, lit: 0, slot: 1 })
}
/** The pair lit, and lined up in the table. */
function pairShow(S: Scene, a: number, b: number, n: number, nums: [string, string]) {
  blocks(S, "b", n, { square: true, rows: true, lit: a, slot: 0 })
  blocks(S, "b2", n, { square: true, rows: true, lit: b, slot: 1 })
  rowsOf(S, [0, 1, 2], nums, { glow: 1 })
}
/** Numbers in the table, one row each (ids a, b, c, ...). */
const rowsOf = (S: Scene, cols: number[], nums: string[], o: { glow?: number | null; pulse?: string[] } = {}) =>
  table(S, cols, nums.map((n, i) => ({ id: "abcdef"[i], digits: digitsOf(n) })), { glow: o.glow ?? null, pulse: o.pulse ?? [] })

/** A line with points on it, each labelled with its number (`below` puts a label under the line). */
function pointsLine(S: Scene, a: number, b: number, pts: { v: number; tex: string; below?: boolean; col?: string }[], o: { level?: number; labels?: number; only?: number[] } = {}) {
  const l = line(S, "m", a, b, { level: o.level ?? 1, labels: o.labels ?? 0, only: o.only })
  pts.forEach((p, i) => addPt(l, { id: `p${i}`, v: p.v, col: p.col ?? CHALK, tex: p.tex, below: p.below }))
  return l
}

/** Round on the line: a whole-number gap cut into tenths, with the point. */
function roundBoard(S: Scene, a: number, v: number) {
  resetBeat(S)
  const l = line(S, "m", a, a + 1, { level: 0, labels: 0 })
  addCut(l, a, a + 1, 10, BLUE)
  qPt(S, "m", v)
  const q = l.pts.find(p => p.id === "q")
  if (q) q.tex = decTex(String(v))
  return l
}

/** A number cut after the places kept, the next digit lit: "3.4 | 7". */
function cutRow(id: string, s: string, keep: number): ENode {
  const [w, f = ""] = s.split(".")
  const items: ENode[] = []
  for (let i = 0; i < w.length; i++) items.push(atom(`${id}k${-(w.length - 1 - i)}`, w[i]))
  items.push(atom(`${id}pt`, "."))
  for (let i = 0; i < f.length; i++) {
    const k = i + 1
    if (k === keep + 1) items.push(atom(`${id}cut`, "\\big|", { col: PINK }))
    items.push(atom(`${id}k${k}`, f[i], { col: k <= keep ? placeCol(k) : k === keep + 1 ? PINK : "#7a7875", pulse: k === keep + 1 }))
  }
  return row(items, 0.06)
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. Which is bigger? ──
  pickBeat("bigger", "Which is bigger, $0.6$ or $0.45$?", S => { twoSquares(S, 0, 0, "0.6", "0.45") }, {
    options: ["$0.6$", "$0.45$"], answer: 0, guess: true, after: 3400,
    then: S => twoSquares(S, 60, 45, "0.6", "0.45"),
  }),
  watch("bigger-show", "$0.6$ is $6$ strips. $0.45$ is only $4$ strips and $5$ small squares.", S => {
    twoSquares(S, 60, 45, "0.6", "0.45", ["strips", "strips"])
    look(S)
  }, 2.6),
  watch("on-line", "On the number line, $0.6$ is further along.", S => {
    resetBeat(S)
    const l = pointsLine(S, 0, 1, [{ v: 0.45, tex: decTex("0.45") }, { v: 0.6, tex: decTex("0.6") }], { labels: 0, only: [0, 1] })
    band(l, { id: "a", from: 0, to: 0.6, col: BLUE, op: 0.5 }, 0)
    look(S)
  }),
  watch("why", "Lots of people pick $0.45$, because $45$ is more than $6$.", S => {
    resetBeat(S)
    pointsLine(S, 0, 1, [{ v: 0.45, tex: decTex("0.45") }, { v: 0.6, tex: decTex("0.6") }], { labels: 0, only: [0, 1] })
    S.eqFn = () => row([atom("a", "45"), op("gt", ">"), atom("b", "6")])
    look(S, ["eq"])
  }),
  watch("line-up", "To compare them, line up the points in a table.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.6", "0.45"])
    look(S)
  }),
  watch("zero", "Fill the empty place with a $0$.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.60", "0.45"], { pulse: ["a:2"] })
    look(S)
  }),
  watch("left", "Now compare the columns from the left.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.60", "0.45"], { glow: 0 })
    later(S, 1.3, S2 => { if (S2.table) { S2.table.glow = 1; S2.table.pulse = ["a:1", "b:1"] } })
    look(S)
  }, 2.6),
  watch("decides", "$6$ tenths is more than $4$ tenths, so $0.6$ is bigger.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.60", "0.45"], { glow: 1, pulse: ["a:1"] })
    S.eqFn = () => row([numRow("x", "0.6"), op("gt", ">"), numRow("y", "0.45")])
    look(S, ["eq"])
  }),
  tapNumber("tap-1", "Tap the bigger number.", S => pairBoard(S, 30, 29, 1), {
    nums: ["0.3", "0.29"], want: 0, wrong: "Fill the gap with a $0$: $0.30$ and $0.29$. Then compare the tenths.",
    help: S => pairShow(S, 30, 29, 1, ["0.30", "0.29"]),
  }),
  tapNumber("tap-2", "Tap the bigger one.", S => pairBoard(S, 105, 150, 2), {
    nums: ["1.05", "1.5"], want: 1, wrong: "Line them up: $1.05$ and $1.50$. The tenths are $0$ and $5$.",
    help: S => pairShow(S, 105, 150, 2, ["1.05", "1.50"]),
  }),
  tapNumber("tap-3", "Tap the bigger one.", S => pairBoard(S, 69, 70, 1), {
    nums: ["0.69", "0.7"], want: 1, wrong: "Line them up: $0.69$ and $0.70$. Compare the tenths first.",
    help: S => pairShow(S, 69, 70, 1, ["0.69", "0.70"]),
  }),
  tapNumber("tap-4", "Tap the bigger one.", S => pairBoard(S, 8, 10, 1), {
    nums: ["0.08", "0.1"], want: 1, wrong: "Line them up: $0.08$ and $0.10$. The tenths are $0$ and $1$.",
    help: S => pairShow(S, 8, 10, 1, ["0.08", "0.10"]),
  }),
  watch("signs", "The sign $>$ means more than, and $<$ means less than.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.60", "0.45"])
    S.eqFn = () => stack("sg", row([numRow("x", "0.6"), op("gt", ">"), numRow("y", "0.45")]), row([numRow("z", "0.45"), op("lt", "<"), numRow("w", "0.6")]))
    look(S, ["eq"])
  }, 2.4),
  watch("wide", "The wide side of the sign faces the bigger number.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.60", "0.45"])
    S.eqFn = () => stack("sg", row([numRow("x", "0.6", { pulse: () => true }), op("gt", ">"), numRow("y", "0.45")]), row([numRow("z", "0.45"), op("lt", "<"), numRow("w", "0.6", { pulse: () => true })]))
    look(S, ["eq"])
  }),
  pickBeat("sign-pick", "Which sign goes between $0.3$ and $0.29$?", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.30", "0.29"])
    S.eqFn = () => row([numRow("x", "0.3"), { k: "box", id: "sg", tex: "", state: "idle", wrongAt: -9, slot: true }, numRow("y", "0.29")])
  }, {
    options: ["$<$", "$>$"], answer: 1,
    notes: { 0: "$0.3$ is $0.30$, which is more than $0.29$. The wide side faces the bigger number." },
    then: S => { S.eqFn = () => row([numRow("x", "0.3"), op("sg", ">"), numRow("y", "0.29")]) },
  }),

  // ── 2. Putting decimals in order ──
  {
    id: "drop", say: "Tap each number to see where it is on the line.",
    enter: S => {
      resetBeat(S)
      const l = line(S, "m", 0, 1, { level: 1, labels: 0, only: [0, 1] })
      void l
      const nums = ["0.5", "0.05", "0.55", "0.15"]
      const seen = new Set<number>()
      S.atomTaps = nums.flatMap((n, i) => [`n${i}k0`, `n${i}pt`, ...n.split(".")[1].split("").map((_, k) => `n${i}k${k + 1}`)])
      S.onAtomTap = (S2, aid) => {
        const i = Number(/^n(\d+)/.exec(aid)?.[1] ?? -1)
        if (i < 0 || seen.has(i)) return
        seen.add(i)
        const L2 = lineOf(S2, "m")!
        // close neighbours take turns above and below the line (0.05 above, 0.15 below; 0.5 above, 0.55 below)
        addPt(L2, { id: `p${i}`, v: Number(nums[i]), vD: 0, col: CHALK, tex: decTex(nums[i]), below: i === 2 || i === 3 })
        S2.touched = "m"
        if (seen.size === nums.length) S2.got.add("done")
      }
      S.eqFn = () => numsRow(nums, { pulse: i => !seen.has(i) })
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 2600,
  },
  watch("left-right", "From left to right, they go from smallest to biggest.", S => {
    resetBeat(S)
    pointsLine(S, 0, 1, [{ v: 0.05, tex: decTex("0.05") }, { v: 0.15, tex: decTex("0.15"), below: true }, { v: 0.5, tex: decTex("0.5") }, { v: 0.55, tex: decTex("0.55"), below: true }], { labels: 0, only: [0, 1] })
    S.eqFn = () => numsRow(["0.05", "0.15", "0.5", "0.55"])
    look(S, ["eq"])
  }),
  watch("table4", "In a table, line them up and fill the gaps with zeros.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.50", "0.05", "0.55", "0.15"], { pulse: ["a:2"] })
    look(S)
  }),
  orderBeat("order4", "Tap them in order, smallest first.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["0.50", "0.05", "0.55", "0.15"])
  }, {
    cards: [{ key: "a", tex: decTex("0.5"), v: 0.5 }, { key: "b", tex: decTex("0.05"), v: 0.05 }, { key: "c", tex: decTex("0.55"), v: 0.55 }, { key: "d", tex: decTex("0.15"), v: 0.15 }],
    wrong: "There is a smaller one. Compare the tenths in the table first.",
    help: S => { if (S.table) S.table.glow = 1 },
  }),

  // ── 3. Recurring decimals ──
  watch("rec", "A dot over a digit means it goes on for ever.", S => {
    recurStack(S, 1)
    S.eqFn = () => row([atom("r", "0.\\dot{6}"), eqOp(), atom("rr", "0.6666\\ldots")])
    look(S, ["eq"])
  }, 2.6),
  watch("rec-zoom", "Each time we zoom in, there is another $6$.", S => {
    recurStack(S, 3)
    S.eqFn = () => row([atom("r", "0.\\dot{6}"), eqOp(), atom("rr", "0.6666\\ldots")])
    look(S, ["eq"])
  }, 3.2),
  watch("s07", "Let's put these in order, smallest first.", S => {
    resetBeat(S)
    line(S, "m", 0.66, 0.67, { level: 3, labels: 2, only: [0.66, 0.67] })
    S.eqFn = () => row([fr("a", "66", "100"), atom("s1", "\\qquad"), atom("b", "0.\\dot{6}"), atom("s2", "\\qquad"), numRow("c", "0.67"), atom("s3", "\\qquad"), fr("d", "666", "1000")])
    look(S, ["eq"])
  }),
  ask("s07-66", "First, write $\\frac{66}{100}$ as a decimal.", S => {
    resetBeat(S)
    line(S, "m", 0.66, 0.67, { level: 3, labels: 2, only: [0.66, 0.67] })
  }, {
    answer: 0.66,
    form: (_S, box) => row([fr("a", "66", "100", ORANGE), eqOp(), box]),
    slips: [{ v: 66, say: "It's $66$ hundredths, less than $1$." }, { v: 6.6, say: "It's $66$ hundredths, less than $1$." }, { v: 0.066, say: "Hundredths need $2$ digits after the point." }],
    walk: [
      { say: "$100$ on the bottom means hundredths.", show: S => rowsOf(S, [0, 1, 2], [], { glow: 2 }) },
      { say: "Hundredths need $2$ digits after the point.", tex: "0.\\square\\square", show: S => rowsOf(S, [0, 1, 2], [], { glow: 2 }) },
    ],
  }),
  ask("s07-666", "Now write $\\frac{666}{1000}$ as a decimal.", S => {
    resetBeat(S)
    line(S, "m", 0.66, 0.67, { level: 3, labels: 2, only: [0.66, 0.67] })
  }, {
    answer: 0.666,
    form: (_S, box) => row([fr("a", "666", "1000", PINK), eqOp(), box]),
    above: () => row([fr("p", "66", "100", ORANGE), eqOp("e0"), numRow("pv", "0.66")]),
    slips: [{ v: 666, say: "It's $666$ thousandths, less than $1$." }, { v: 0.0666, say: "Thousandths need $3$ digits after the point." }, { v: 6.66, say: "It's $666$ thousandths, less than $1$." }],
    walk: [
      { say: "$1000$ on the bottom means thousandths.", show: S => rowsOf(S, [0, 1, 2, 3], [], { glow: 3 }) },
      { say: "Thousandths need $3$ digits after the point.", tex: "0.\\square\\square\\square", show: S => rowsOf(S, [0, 1, 2, 3], [], { glow: 3 }) },
    ],
  }),
  watch("s07-line", "Here they all are, on a line from $0.66$ to $0.67$.", S => {
    s07Line(S)
    look(S, ["eq"])
  }, 2.8),
  watch("s07-gap", "$0.666$ stops, but $0.\\dot{6}$ keeps going, so it is a little bigger.", S => {
    s07Line(S, true)
    look(S, ["eq"])
  }, 2.8),
  orderBeat("s07-order", "Now tap them in order, smallest first.", S => { s07Line(S) }, {
    cards: [{ key: "a", tex: "\\frac{66}{100}", v: 0.66 }, { key: "b", tex: "0.\\dot{6}", v: 2 / 3 }, { key: "c", tex: decTex("0.67"), v: 0.67 }, { key: "d", tex: "\\frac{666}{1000}", v: 0.666 }],
    wrong: "There is a smaller one. Look where each one is on the line.",
  }),

  // ── 4. Rounding to the nearest whole number ──
  {
    id: "near-27", say: "Is $2.7$ nearer to $2$ or to $3$? Tap it.",
    enter: S => {
      roundBoard(S, 2, 2.7)
      const l = lineOf(S, "m")!
      l.gaps = [{ g0: 2, g1: 2.15 }, { g0: 2.85, g1: 3 }]
      S.onLineTap = (S2, _id, v) => {
        if (S2.got.has("done")) return
        const L2 = lineOf(S2, "m")!
        band(L2, { id: "a", from: 2, to: 2.7, col: ORANGE, op: 0.55 }, 2)
        band(L2, { id: "b", from: 2.7, to: 3, col: BLUE }, 2.7)
        if (v > 2.5) { S2.got.add("done"); L2.gaps = []; say(S2, "It's only $3$ parts from $3$, but $7$ parts from $2$.", "calm", 600) }
        else say(S2, "It's $7$ parts from $2$, but only $3$ parts from $3$.", "wrong", 4)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 3000,
  },
  watch("rounds-3", "So $2.7$ to the nearest whole number is $3$.", S => {
    const l = roundBoard(S, 2, 2.7)
    band(l, { id: "b", from: 2.7, to: 3, col: BLUE })
    S.eqFn = () => row([numRow("x", "2.7"), op("to", "\\to"), atom("y", "3", { col: "#0fee89" })])
    look(S, ["eq"])
  }),
  watch("half", "$2.5$ is exactly halfway. When it is halfway, we round it up, to $3$.", S => {
    const l = roundBoard(S, 2, 2.5)
    band(l, { id: "a", from: 2, to: 2.5, col: ORANGE, op: 0.55 }, 2)
    band(l, { id: "b", from: 2.5, to: 3, col: BLUE }, 2.5)
    S.eqFn = () => row([numRow("x", "2.5"), op("to", "\\to"), atom("y", "3", { col: "#0fee89" })])
    look(S, ["eq"])
  }, 2.6),
  ask("r64", "Round $6.4$ to the nearest whole number.", S => { roundBoard(S, 6, 6.4) }, {
    answer: 6,
    slips: [{ v: 7, say: "$6.4$ is $4$ parts from $6$, but $6$ parts from $7$." }, { v: 6.4, say: "We want a whole number: no digits after the point." }],
    walk: [
      { say: "It's $4$ parts from $6$.", show: S => { const l = lineOf(S, "m")!; band(l, { id: "a", from: 6, to: 6.4, col: BLUE, count: 0.1 }, 6) } },
      { say: "And it's $6$ parts from $7$.", show: S => { const l = lineOf(S, "m")!; band(l, { id: "b", from: 6.4, to: 7, col: ORANGE, op: 0.55 }, 6.4) } },
    ],
  }),
  ask("r35", "Round $3.5$ to the nearest whole number.", S => { roundBoard(S, 3, 3.5) }, {
    answer: 4,
    slips: [{ v: 3, say: "$3.5$ is exactly halfway. When it is halfway, you round it up." }],
    walk: [
      { say: "$3.5$ is exactly halfway between $3$ and $4$.", show: S => { const l = lineOf(S, "m")!; band(l, { id: "a", from: 3, to: 3.5, col: ORANGE, op: 0.55 }, 3); band(l, { id: "b", from: 3.5, to: 4, col: BLUE }, 3.5) } },
      { say: "When it is exactly halfway, you round it up.", show: S => { const l = lineOf(S, "m")!; band(l, { id: "b", from: 3.5, to: 4, col: BLUE, pulse: true }) } },
    ],
  }),
  ask("r981", "Round $9.81$ to the nearest whole number.", S => { roundBoard(S, 9, 9.81) }, {
    answer: 10,
    slips: [{ v: 9, say: "$9.81$ is past halfway, so it is nearer to $10$." }, { v: 9.8, say: "We want a whole number: no digits after the point." }],
    walk: [
      { say: "$9.81$ is past $9.5$, the halfway mark.", show: S => { const l = lineOf(S, "m")!; addPt(l, { id: "h", v: 9.5, col: ORANGE, tex: decTex("9.5"), below: true }) } },
      { say: "So it is nearer to the next whole number.", show: S => { const l = lineOf(S, "m")!; band(l, { id: "b", from: 9.81, to: 10, col: BLUE, pulse: true }, 9.81) } },
    ],
  }),

  // ── 5. Decimal places ──
  watch("dp", "The digits after the point are called *decimal places*.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["3.47"], { pulse: ["a:1", "a:2"] })
    S.eqFn = () => numRow("n", "3.47", { pulse: k => typeof k === "number" && k >= 1 })
    look(S, ["eq"])
  }),
  watch("dp-2", "$3.47$ has $2$ decimal places.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["3.47"], { pulse: ["a:1", "a:2"] })
    S.eqFn = () => numRow("n", "3.47", { pulse: k => typeof k === "number" && k >= 1 })
    look(S, ["eq"])
  }),
  {
    id: "r347", say: "To $1$ decimal place, is $3.47$ nearer to $3.4$ or to $3.5$? Tap it.",
    enter: S => {
      resetBeat(S)
      const l = line(S, "m", 3.4, 3.5, { level: 1, labels: 1 })
      addCut(l, 3.4, 3.5, 10, ORANGE)
      qPt(S, "m", 3.47)
      const q = l.pts.find(p => p.id === "q")
      if (q) q.tex = decTex("3.47")
      l.gaps = [{ g0: 3.4, g1: 3.415 }, { g0: 3.485, g1: 3.5 }]
      S.onLineTap = (S2, _id, v) => {
        if (S2.got.has("done")) return
        const L2 = lineOf(S2, "m")!
        band(L2, { id: "a", from: 3.4, to: 3.47, col: BLUE, op: 0.55 }, 3.4)
        band(L2, { id: "b", from: 3.47, to: 3.5, col: ORANGE }, 3.47)
        if (v > 3.45) { S2.got.add("done"); L2.gaps = []; say(S2, "It's $3$ small parts from $3.5$, so $3.47$ is $3.5$ to $1$ decimal place.", "calm", 600) }
        else say(S2, "It's $7$ small parts from $3.4$, but only $3$ from $3.5$.", "wrong", 4)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 3200,
  },
  watch("next-digit", "Here is a quicker way. Look at the digit just after the place you keep.", S => {
    resetBeat(S)
    S.eqFn = () => cutRow("c", "3.47", 1)
    look(S, ["eq"])
    rowsOf(S, [0, 1, 2], ["3.47"], { pulse: ["a:2"] })
  }),
  watch("five-up", "If it is $5$ or more, you round it up. The digit you keep goes up by $1$.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["3.47"], { pulse: ["a:2"] })
    S.eqFn = () => row([cutRow("c", "3.47", 1), op("to", "\\to"), numRow("r", "3.5")])
    look(S, ["eq"])
  }),
  watch("less-stays", "If it is less than $5$, you round it down. The digit you keep stays the same.", S => {
    resetBeat(S)
    rowsOf(S, [0, 1, 2], ["4.62"], { pulse: ["a:2"] })
    S.eqFn = () => row([cutRow("c", "4.62", 1), op("to", "\\to"), numRow("r", "4.6")])
    look(S, ["eq"])
  }),
  ask("r085", "Round $0.85$ to $1$ decimal place.", S => { resetBeat(S); rowsOf(S, [0, 1, 2], ["0.85"]) }, {
    answer: 0.9, places: 1,
    above: () => cutRow("c", "0.85", 1),
    slips: [{ v: 0.8, say: "The next digit is $5$. If it is $5$ or more, you round it up." }, { v: 0.85, say: "That's $2$ decimal places. Keep just $1$." }, { v: 1, say: "That's the nearest whole number. Keep $1$ digit after the point." }],
    walk: [
      { say: "Keep $1$ digit after the point: the $8$.", show: S => rowsOf(S, [0, 1, 2], ["0.85"], { glow: 1 }) },
      { say: "The next digit is $5$, so the $8$ goes up by $1$.", show: S => rowsOf(S, [0, 1, 2], ["0.85"], { glow: 2, pulse: ["a:2"] }) },
    ],
  }),
  ask("r796", "Round $7.96$ to $1$ decimal place.", S => { resetBeat(S); rowsOf(S, [0, 1, 2], ["7.96"]) }, {
    answer: 8, places: 1, shown: "8.0",
    above: () => cutRow("c", "7.96", 1),
    slips: [{ v: 7.9, say: "The next digit is $6$, so you round it up. The $9$ goes up by $1$." }, { v: 7.1, say: "One more than $9$ tenths is $10$ tenths, which is $1$ whole." }, { v: 7.10, say: "One more than $9$ tenths is $10$ tenths, which is $1$ whole." }],
    walk: [
      { say: "The next digit is $6$, so the $9$ tenths go up by $1$.", show: S => rowsOf(S, [0, 1, 2], ["7.96"], { glow: 1, pulse: ["a:2"] }) },
      { say: "$10$ tenths make $1$ whole, so $7$ becomes $8$ and the tenths become $0$.", tex: "7.9 + 0.1 = 8.0", show: S => rowsOf(S, [0, 1, 2], ["8.0"], { glow: 1, pulse: ["a:0", "a:1"] }) },
    ],
  }),
  ask("s11-q19", "Write $0.047852$ correct to $2$ decimal places.", S => { resetBeat(S); rowsOf(S, [0, 1, 2, 3], ["0.047"]) }, {
    answer: 0.05, places: 2,
    above: () => cutRow("c", "0.047852", 2),
    slips: [
      { v: 0.04, say: "The next digit is $7$. If it is $5$ or more, you round it up." },
      { v: 0.048, say: "That's $3$ decimal places. Keep just $2$." },
      { v: 0.0, say: "Keep $2$ digits after the point: the $0$ and the $4$." },
    ],
    walk: [
      { say: "Keep $2$ digits after the point: $0.04$.", show: S => rowsOf(S, [0, 1, 2, 3], ["0.047"], { glow: 2 }) },
      { say: "The next digit is $7$, so the $4$ goes up by $1$.", show: S => rowsOf(S, [0, 1, 2, 3], ["0.047"], { glow: 3, pulse: ["a:3"] }) },
    ],
  }),
  {
    id: "end", say: "In summary, rounding looks at the next digit. If it is $5$ or more, the digit before it goes up by one.",
    enter: S => {
      resetBeat(S)
      rowsOf(S, [0, 1, 2], ["3.47", "4.62"], { pulse: ["a:2", "b:2"] })
      S.eqFn = () => stack("e", row([cutRow("c", "3.47", 1), op("t1", "\\to"), numRow("r", "3.5")]), row([cutRow("d", "4.62", 1), op("t2", "\\to"), numRow("s", "4.6")]))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

/** 0.6̇ on stacked lines: each zoom has its 6 lit (`n` lines shown). */
function recurStack(S: Scene, n: number) {
  resetBeat(S)
  const t = line(S, "t", 0, 1, { order: 0, level: 1, labels: 1, lit: { g0: 0.6, g1: 0.7 } })
  const h = line(S, "h", 0.6, 0.7, { order: 1, level: 2, labels: 1, only: [0.6, 0.7], parent: { id: "t", g0: 0.6, g1: 0.7 }, lit: { g0: 0.66, g1: 0.67 } })
  const k = line(S, "k", 0.66, 0.67, { order: 2, level: 3, labels: 2, only: [0.66, 0.67], parent: { id: "h", g0: 0.66, g1: 0.67 }, lit: { g0: 0.666, g1: 0.667 } })
  for (const l of [t, h, k]) addPt(l, { id: "q", v: 2 / 3, col: PINK })
  if (n < 2) h.vis.t = 0
  if (n < 3) k.vis.t = 0
  if (n === 3) { h.vis.t = 1; k.vis.t = 1 }
}

/** The four numbers of s07 Q5(a) on a line from 0.66 to 0.67. */
function s07Line(S: Scene, pulse = false) {
  resetBeat(S)
  const l = line(S, "m", 0.66, 0.67, { level: 3, labels: 2, only: [0.66, 0.67] })
  addPt(l, { id: "a", v: 0.66, col: CHALK, tex: "\\frac{66}{100}" })
  addPt(l, { id: "d", v: 0.666, col: CHALK, tex: "\\frac{666}{1000}", below: true, pulse })
  addPt(l, { id: "b", v: 2 / 3, col: PINK, tex: "0.\\dot{6}", pulse })
  addPt(l, { id: "c", v: 0.67, col: CHALK, tex: decTex("0.67") })
  S.eqFn = () => stack("s", row([numRow("x", "0.666"), atom("s1", "\\qquad"), atom("y", "0.6666\\ldots")]), atom("z", "\\phantom{0}"))
}

const PARTS: [string, string][] = [
  ["bigger", "Which is bigger?"],
  ["drop", "Putting decimals in order"],
  ["rec", "Decimals that go on for ever"],
  ["near-27", "Rounding to a whole number"],
  ["dp", "Rounding to decimal places"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
