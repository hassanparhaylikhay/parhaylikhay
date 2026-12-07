/**
 * What a decimal is (1.4), for a student meeting decimals properly for the
 * first time. A point between 2 and 3 has no whole-number name, so the gap
 * is cut into 10 and the point is "2 wholes and 4 parts": 2.4. Tenths on a
 * bar; the place value table; zoom into a tenth for hundredths, the bar
 * grows into a square of small squares; zoom again for thousandths, found
 * one place at a time on three stacked lines; saying a decimal; decimals as
 * fractions and back (s25_13 Q1(a), s05 Q1(a), s14_11 Q8(b), s25_13 Q1(b)).
 *
 * Colours: wholes white, tenths blue, hundredths orange, thousandths pink,
 * the same on the lines, the blocks, the table and every digit.
 */

import { applyParts } from "../chapter"
import { atom, row, op, frac, eqSlow, type ENode } from "../equation"
import {
  type Scene, BLUE, ORANGE, PINK, CHALK, line, lineOf, blocks, blocksOf, table, digitsOf, resetBeat, say, later, over, zoomInto, fix, addPt, addCut, clamp,
} from "./scene"
import { type Beat, look, watch, numRow, stack, ask, askFrac, pickBeat, tapDigit, band, qPt, decTex } from "./kit"

// ── small helpers ────────────────────────────────────────────────────────

/** Hundredths lit, as a number to read: 130 is "1.3", 7 is "0.07". */
const dec = (lit: number) => fix(lit / 100, lit % 10 ? 2 : lit % 100 ? 1 : 0)
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
/** A fraction in one colour. */
const fr = (id: string, top: string, bot: string, col = CHALK): ENode => frac(id, atom(`${id}t`, top, { col }), atom(`${id}b`, bot, { col }), col)
const eqOp = (id = "eq") => op(id, "=")

// ── boards ───────────────────────────────────────────────────────────────

/** Part 1: a line from 0 to 3 (or the range given), the gap from 2 to 3 cut into `cut` parts, and the pink point. */
function p1(S: Scene, o: { a?: number; b?: number; cut?: number; q?: number | null; level?: number } = {}) {
  resetBeat(S)
  const l = line(S, "m", o.a ?? 0, o.b ?? 3, { level: o.level ?? 0, labels: 0 })
  if (o.cut) addCut(l, 2, 3, o.cut, BLUE)
  if (o.q !== null) qPt(S, "m", o.q ?? 2.4)
  return l
}

/** Tenths: a line from 0 to n with the bar of blocks sitting on it. */
function barBoard(S: Scene, o: { n?: number; lit?: number; drag?: boolean; only?: number[] | null; pulse?: "strips" | "whole" | null } = {}) {
  resetBeat(S)
  const n = o.n ?? 1
  const l = line(S, "m", 0, n, { level: 1, labels: o.only === null ? 0 : 1, only: o.only === null ? undefined : o.only ?? Array.from({ length: n + 1 }, (_, i) => i) })
  blocks(S, "b", n, { on: "m", lit: o.lit ?? 0, drag: o.drag, pulse: o.pulse ?? null })
  return l
}

/** The square: one whole of 10 strips of 10 small squares. */
function sqBoard(S: Scene, o: { lit?: number; step?: number; drag?: boolean; rows?: boolean; groups?: "fives" | "fours" | null; groupsLit?: number; pulse?: "strips" | "squares" | "whole" | null } = {}) {
  resetBeat(S)
  return blocks(S, "b", 1, { square: true, rows: o.rows ?? true, lit: o.lit ?? 0, step: o.step ?? 1, drag: o.drag, groups: o.groups ?? null, groupsLit: o.groupsLit ?? 0, pulse: o.pulse ?? null })
}

/** The table, with one number in it. */
const tableOf = (S: Scene, cols: number[], num: string, o: { glow?: number | null; pulse?: string[] } = {}) => table(S, cols, [{ id: "a", digits: digitsOf(num) }], { glow: o.glow ?? null, pulse: o.pulse ?? [] })

/** The three stacked lines for thousandths: 0 to 1, a tenth, a hundredth. */
function stackBoard(S: Scene, o: { show?: number; t?: number; h?: number; k?: number } = {}) {
  resetBeat(S)
  return stackParts(S, o)
}
/** The stacked lines, without clearing the board (the ones past `show` stay hidden, ready to come in). */
function stackParts(S: Scene, o: { show?: number; t?: number; h?: number; k?: number } = {}) {
  const shown = o.show ?? 3
  const tv = o.t ?? 0.3, hv = o.h ?? 0.34
  const t = line(S, "t", 0, 1, { order: 0, level: 1, labels: 1, lit: shown > 1 ? { g0: tv, g1: tv + 0.1 } : null })
  const h = line(S, "h", tv, tv + 0.1, { order: 1, level: 2, labels: 1, only: [tv, tv + 0.1].map(v => Math.round(v * 10) / 10), parent: { id: "t", g0: tv, g1: tv + 0.1 }, lit: shown > 2 ? { g0: hv, g1: hv + 0.01 } : null })
  const k = line(S, "k", hv, hv + 0.01, { order: 2, level: 3, labels: 2, only: [hv, hv + 0.01].map(v => Math.round(v * 100) / 100), parent: { id: "h", g0: hv, g1: hv + 0.01 } })
  if (shown < 2) h.vis.t = 0
  if (shown < 3) k.vis.t = 0
  return { t, h, k }
}

// ── beat makers ──────────────────────────────────────────────────────────

/**
 * Tap the parts from `from` up to the point, one part a tap: each tap lights
 * the next part, counted 1, 2, 3 as they go, and the part after it breathes.
 * A tap on the point itself (its edge too) counts as up to it.
 */
function countBeat(id: string, text: string, board0: (S: Scene) => void, o: { from: number; step: number; want: number; col: string }): Beat {
  const part = (j: number) => ({ g0: o.from + j * o.step, g1: o.from + (j + 1) * o.step })
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const l = lineOf(S, "m")!
      l.gaps = [part(0)]
      S.vals.counted = 0
      S.onLineTap = (S2, _id, v, perPx = 0) => {
        if (S2.got.has("done")) return
        const L2 = lineOf(S2, "m")!
        // the point is a dot, not a line: a tap anywhere on it is at the point
        const slack = Math.abs(perPx) * (S2.touch ? 22 : 14)
        if (v < o.from - slack) { say(S2, `Start counting from $${decTex(o.from)}$.`, "wrong", 3); return }
        if (v > o.from + o.want * o.step + slack) { say(S2, "That's past the point. Count only up to it.", "wrong", 3.4); return }
        const j = (S2.vals.counted ?? 0) + 1
        S2.vals.counted = j
        band(L2, { id: "c", from: o.from, to: o.from + j * o.step, col: o.col, count: o.step }, L2.bands.find(b => b.id === "c")?.toD ?? o.from)
        S2.touched = "m"
        if (j === o.want) { S2.got.add("done"); L2.gaps = []; say(S2, `$${o.want}$ parts.`, "calm", 600) }
        else { L2.gaps = [part(j)]; say(S2, "Keep going, one part at a time, up to the point.", "calm", 2.6) }
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2200,
  }
}

/** Light the blocks by dragging over them until they show `want` hundredths; the number shows as it changes. */
function makeBeat(id: string, text: string, board0: (S: Scene) => void, o: { want: number; notes?: Record<number, string>; rightNote?: string; then?: (S: Scene) => void; table?: number[]; after?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      const b = blocksOf(S, "b")!
      b.drag = true
      const sync = (S2: Scene) => { const bb = blocksOf(S2, "b"); if (bb && o.table) tableOf(S2, o.table, dec(bb.lit), { pulse: S2.table?.pulse ?? [] }) }
      sync(S)
      S.onFill = (S2, _id, lit, ended) => {
        sync(S2)
        if (!ended || S2.got.has("done")) return
        if (lit === o.want) {
          S2.got.add("done")
          const bb = blocksOf(S2, "b")
          if (bb) bb.drag = false
          if (o.rightNote) say(S2, o.rightNote, "calm", 600)
          else S2.note = null
          o.then?.(S2)
          return
        }
        say(S2, o.notes?.[lit] ?? `That's $${decTex(dec(lit))}$. We want $${decTex(dec(o.want))}$.`, "wrong", 3.6)
      }
      S.eqFn = S2 => numRow("mk", dec(blocksOf(S2, "b")?.lit ?? 0))
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: o.after ?? 2000,
  }
}
/** Drag the yellow point along the line to `want` (it clicks onto steps of `step`). */
function putBeat(id: string, text: string, board0: (S: Scene) => void, o: { want: number; dp: number; note?: (v: number) => string | null; rightNote?: string; after?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      board0(S)
      S.onRelease = (S2, _l, _p, v) => {
        if (S2.got.has("done")) return
        if (near(v, o.want)) {
          S2.got.add("done")
          const pt = lineOf(S2, "m")?.pts.find(p => p.id === "h")
          if (pt) { pt.drag = undefined; pt.col = CHALK; pt.tex = "val"; pt.dp = o.dp }
          say(S2, o.rightNote ?? `That's $${decTex(fix(v, o.dp))}$.`, "calm", 600)
          return
        }
        say(S2, o.note?.(v) ?? `That's $${decTex(fix(v, o.dp))}$.`, "wrong", 3.8)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: o.after ?? 2000,
  }
}
/** A yellow point to drag along line "m". */
const handle = (S: Scene, v: number, step: number, min: number, max: number) => {
  const l = lineOf(S, "m")
  if (l) addPt(l, { id: "h", v, col: CHALK, drag: { step, min, max } })
}

// ── the beats ────────────────────────────────────────────────────────────

const BEATS_LIST: Beat[] = [
  // ── 1. Between two whole numbers ──
  watch("between", "This point is between $2$ and $3$.", S => {
    const l = p1(S)
    l.lit = { g0: 2, g1: 3, col: CHALK }
    look(S)
  }),
  pickBeat("which", "Is it $2$ or $3$?", S => {
    const l = p1(S)
    l.lit = { g0: 2, g1: 3, col: CHALK }
  }, {
    options: ["$2$", "$3$", "Neither"], answer: 2,
    notes: { 0: "It's past $2$.", 1: "It hasn't reached $3$ yet." },
    rightNote: "It's more than $2$, but less than $3$.", after: 3000,
  }),
  {
    id: "cut", say: "Tap the gap from $2$ to $3$ to cut it into $10$ equal parts.",
    enter: S => {
      const l = p1(S, { cut: 1 })
      l.gaps = [{ g0: 2, g1: 3 }]
      S.onLineTap = (S2, _id, v) => {
        const L2 = lineOf(S2, "m")!
        const cu = L2.cuts[0]
        if (!cu || cu.n >= 10) return
        if (v < 2 || v > 3) { say(S2, "Tap between $2$ and $3$.", "wrong", 2.6); return }
        cu.n++
        S2.touched = "m"
        if (cu.n >= 10) { L2.gaps = []; S2.got.add("cut"); say(S2, "$10$ equal parts.", "calm", 600) }
        else say(S2, `$${cu.n}$ parts`, "calm", 600)
      }
      look(S)
    },
    done: S => S.got.has("cut"),
    advanceAfter: 2000,
  },
  watch("why10", "We use $10$ parts, because we count in tens.", S => { p1(S, { cut: 10 }); look(S) }),
  watch("closer", "Let's look closer.", S => {
    p1(S, { cut: 10 })
    zoomInto(S, "m", 2, 3, 2.2, 0.4)
    look(S)
  }, 3.0),
  countBeat("count", "Count the parts from $2$ up to the point.", S => { p1(S, { a: 2, b: 3, cut: 10 }) }, { from: 2, step: 0.1, want: 4, col: BLUE }),
  watch("two-and-four", "So the point is $2$ wholes and $4$ parts out of $10$.", S => {
    const l = p1(S, { a: 2, b: 3, cut: 10 })
    band(l, { id: "c", from: 2, to: 2.4, col: BLUE })
    band(l, { id: "w", from: 0, to: 2, col: CHALK, op: 0.9 }, 0)
    zoomInto(S, "m", 0, 3, 1.8, 0.2)
    S.eqFn = () => row([atom("nk0", "2"), frac("nf", atom("nk1", "4", { col: BLUE }), atom("nd", "10", { col: BLUE }), BLUE)], 0.12)
    look(S, ["eq"])
  }, 2.8),
  watch("write", "We write this as $2.4$.", S => {
    const l = p1(S, { cut: 10 })
    band(l, { id: "w", from: 0, to: 2, col: CHALK, op: 0.9 })
    band(l, { id: "c", from: 2, to: 2.4, col: BLUE })
    S.eqFn = () => numRow("n", "2.4")
    eqSlow(S.eq, 1.6)
    look(S, ["eq"])
  }),
  watch("point", "The dot is called the *decimal point*.", S => {
    const l = p1(S, { cut: 10 })
    band(l, { id: "w", from: 0, to: 2, col: CHALK, op: 0.9 })
    band(l, { id: "c", from: 2, to: 2.4, col: BLUE })
    S.eqFn = () => numRow("n", "2.4", { pulse: k => k === "pt" })
    look(S, ["eq"])
  }),
  watch("before-after", "Wholes go before the point. Parts go after it.", S => {
    const l = p1(S, { cut: 10 })
    band(l, { id: "w", from: 0, to: 2, col: CHALK, op: 0.9 })
    band(l, { id: "c", from: 2, to: 2.4, col: BLUE })
    // the wholes, then the parts, one at a time with the phrase
    S.vals.side = 0
    later(S, 1.9, S2 => { S2.vals.side = 1 })
    S.eqFn = S2 => numRow("n", "2.4", { pulse: k => k === (S2.vals.side ? 1 : 0) })
    look(S, ["eq"])
  }, 3.2),
  ask("where-now", "Where is the point now?", S => {
    p1(S, { a: 2, b: 3, cut: 10, q: 2.7 })
  }, {
    answer: 2.7,
    slips: [
      { v: 7, say: "That's the parts. Write the wholes first, then the point." },
      { v: 0.7, say: "There are $2$ wholes before the point." },
      { v: 27, say: "Put a point between the wholes and the parts." },
      { v: 2.3, say: "Count from $2$, not back from $3$." },
      { v: 3.7, say: "It hasn't reached $3$. Start from $2$." },
    ],
    walk: [
      { say: "It's past $2$, so there are $2$ wholes.", tex: `2.\\,{\\color{${BLUE}}?}`, show: S => { const l = lineOf(S, "m")!; zoomInto(S, "m", 0, 3, 1.4, 0); band(l, { id: "w", from: 0, to: 2, col: CHALK, op: 0.9, pulse: true }, 0) } },
      { say: "Now count the parts from $2$ up to the point.", show: S => { const l = lineOf(S, "m")!; l.bands = []; zoomInto(S, "m", 2, 3, 1.2, 0); over(S, 2.2, (S2, e) => { const L2 = lineOf(S2, "m")!; band(L2, { id: "c", from: 2, to: 2 + Math.round(e * 7) / 10, col: BLUE, count: 0.1 }) }, 1.4) } },
    ],
  }),
  watch("cut-all", "Every gap can be cut the same way.", S => {
    const l = p1(S, { cut: 10, q: null })
    addCut(l, 0, 1, 10, BLUE, 1)
    addCut(l, 1, 2, 10, BLUE, 1)
    look(S)
  }, 2.6),
  putBeat("put-21", "Drag the yellow point to $2.1$.", S => {
    p1(S, { level: 1, q: null })
    handle(S, 0.5, 0.1, 0, 3)
  }, { want: 2.1, dp: 1, note: v => near(v, 1.2) ? "That's $1.2$. Find $2$ first, then go $1$ part along." : `That's $${decTex(fix(v, 1))}$. Find $2$ first, then go $1$ part along.` }),
  putBeat("put-15", "Now drag it to $1.5$.", S => {
    p1(S, { level: 1, q: null })
    handle(S, 2.1, 0.1, 0, 3)
  }, { want: 1.5, dp: 1, note: v => `That's $${decTex(fix(v, 1))}$. Find $1$ first, then go $5$ parts along.` }),
  putBeat("put-08", "Now drag it to $0.8$.", S => {
    p1(S, { level: 1, q: null })
    handle(S, 1.5, 0.1, 0, 3)
  }, { want: 0.8, dp: 1, rightNote: "There are no wholes, so a $0$ goes before the point.", after: 3400, note: v => `That's $${decTex(fix(v, 1))}$. Start at $0$ and go $8$ parts along.` }),

  // ── 2. Tenths ──
  watch("tenth", "One part out of $10$ is called one *tenth*.", S => {
    barBoard(S, { lit: 10 })
    S.tags = [{ key: "t", blocks: "b", v: 0.05, tex: "\\frac{1}{10}", col: BLUE, size: 24 }]
    look(S)
  }),
  watch("tenth-01", "We write one tenth as $0.1$.", S => {
    barBoard(S, { lit: 10, only: [0, 0.1, 1] })
    S.tags = [{ key: "t", blocks: "b", v: 0.05, tex: "\\frac{1}{10}", col: BLUE, size: 24 }]
    S.eqFn = () => row([fr("f", "1", "10", BLUE), eqOp(), numRow("n", "0.1")])
    look(S, ["eq"])
  }),
  watch("no-wholes", "The $0$ in front means there are no wholes.", S => {
    barBoard(S, { lit: 10, only: [0, 0.1, 1] })
    S.eqFn = () => numRow("n", "0.1", { pulse: k => k === 0 })
    look(S, ["eq"])
  }),
  watch("count-tenths", "Let's count in tenths.", S => {
    const l = barBoard(S, { lit: 10, only: [0, 0.1, 1] })
    void l
    S.vals.j = 1
    over(S, 4.2, (S2, e) => {
      const j = clamp(1 + Math.floor(e * 8.999), 1, 9)
      if (j === S2.vals.j && e < 1) return
      S2.vals.j = j
      const L2 = lineOf(S2, "m")!
      L2.only = [0, ...Array.from({ length: j }, (_, i) => Math.round((i + 1)) / 10), 1]
      const b = blocksOf(S2, "b")!
      b.lit = j * 10
    }, 0.6)
    S.eqFn = S2 => numRow("n", `0.${S2.vals.j ?? 1}`)
    look(S, ["eq"])
  }, 5.4),
  pickBeat("after-09", "What comes after $0.9$?", S => {
    barBoard(S, { lit: 90, only: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] })
    S.eqFn = () => numRow("n", "0.9")
  }, {
    options: ["$0.10$", "$1$"], answer: 1, guess: true, after: 4200,
    then: (S, k) => {
      const b = blocksOf(S, "b")
      if (b) b.lit = 100
      S.eqFn = () => numRow("n", "1")
      if (k === 0) say(S, "$0.10$ is the same as $0.1$. Ten tenths fill the whole bar, and that's $1$.", "calm", 600)
    },
  }),
  watch("ten-tenths", "$10$ tenths make $1$ whole.", S => {
    barBoard(S, { lit: 100, pulse: "whole" })
    S.eqFn = () => row([fr("f", "10", "10", BLUE), eqOp(), numRow("n", "1")])
    look(S, ["eq"])
  }),
  makeBeat("make-06", "Drag over the bar to make $0.6$.", S => { barBoard(S, { lit: 0 }) }, { want: 60 }),
  makeBeat("make-03", "Now make $0.3$.", S => { barBoard(S, { lit: 60 }) }, { want: 30 }),
  makeBeat("make-13", "Here are two bars. Make $1.3$.", S => { barBoard(S, { n: 2, lit: 30 }) }, {
    want: 130, notes: { 30: "That's $0.3$. $1.3$ needs $1$ whole bar first.", 13: "That's not it." },
  }),
  watch("is-13", "$1.3$ is $1$ whole and $3$ tenths.", S => {
    barBoard(S, { n: 2, lit: 130 })
    S.eqFn = () => numRow("n", "1.3", { pulse: k => k !== "pt" })
    look(S, ["eq"])
  }),

  // ── 3. The place value table ──
  watch("table", "In a *place value table*, each digit has its own column.", S => {
    barBoard(S, { n: 2, lit: 130 })
    tableOf(S, [0, 1], "1.3")
    look(S)
  }, 2.6),
  watch("tens", "Tens go in front of the ones, as in whole numbers.", S => {
    resetBeat(S)
    tableOf(S, [-1, 0, 1], "21.3", { glow: -1 })
    look(S)
  }),
  watch("read-213", "$21.3$ is $2$ tens, $1$ one and $3$ tenths.", S => {
    resetBeat(S)
    tableOf(S, [-1, 0, 1], "21.3", { pulse: ["a:-1", "a:0", "a:1"] })
    S.eqFn = () => numRow("n", "21.3")
    look(S, ["eq"])
  }),
  tapDigit("tap-tenths", "Tap the tenths digit in $46.8$.", S => { resetBeat(S) }, {
    num: "46.8", want: 1,
    notes: { 0: "That's the ones digit. Tenths are the first digit after the point.", [-1]: "That's the tens digit. Tenths are the first digit after the point." },
    then: S => { tableOf(S, [-1, 0, 1], "46.8", { glow: 1 }) },
  }),
  ask("read-307", "What number is this?", S => {
    resetBeat(S)
    tableOf(S, [-1, 0, 1], "30.7")
  }, {
    answer: 30.7,
    slips: [
      { v: 37, say: "There are no ones, but the $0$ must stay in the ones place." },
      { v: 3.7, say: "There are no ones, but the $0$ must stay in the ones place." },
      { v: 3.07, say: "The $3$ is in the tens column." },
      { v: 307, say: "Put the point between the ones and the tenths." },
    ],
    walk: [
      { say: "Start from the left: $3$ tens and $0$ ones.", show: S => { tableOf(S, [-1, 0, 1], "30.7", { pulse: ["a:-1", "a:0"] }) } },
      { say: "Then the point, then $7$ tenths.", show: S => { tableOf(S, [-1, 0, 1], "30.7", { glow: 1, pulse: ["a:1"] }) } },
    ],
  }),

  // ── 4. Hundredths ──
  watch("between-34", "This point is between $0.3$ and $0.4$.", S => {
    resetBeat(S)
    const l = line(S, "m", 0, 1, { level: 1, labels: 1 })
    l.lit = { g0: 0.3, g1: 0.4 }
    qPt(S, "m", 0.34)
    look(S)
  }),
  {
    id: "zoom-34", say: "Tap the gap to zoom in.",
    enter: S => {
      resetBeat(S)
      const l = line(S, "m", 0, 1, { level: 1, labels: 1 })
      l.gaps = [{ g0: 0.3, g1: 0.4 }]
      qPt(S, "m", 0.34)
      S.onLineTap = (S2, _id, v) => {
        if (S2.got.has("tapped")) return
        if (v < 0.3 || v > 0.4) { say(S2, "Tap the gap between $0.3$ and $0.4$.", "wrong", 3); return }
        S2.got.add("tapped")
        const L2 = lineOf(S2, "m")!
        L2.gaps = []
        S2.touched = "m"
        zoomInto(S2, "m", 0.3, 0.4, 2.4, 0)
        later(S2, 2.6, S3 => S3.got.add("zoomed"))
      }
      look(S)
    },
    done: S => S.got.has("zoomed"),
    advanceAfter: 900,
  },
  watch("cut-h", "Let's cut it into $10$ again.", S => {
    resetBeat(S)
    const l = line(S, "m", 0.3, 0.4, { level: 1, labels: 1 })
    addCut(l, 0.3, 0.4, 1, ORANGE, 1)
    qPt(S, "m", 0.34)
    over(S, 1.8, (S2, e) => { const c0 = lineOf(S2, "m")?.cuts[0]; if (c0) c0.n = 1 + Math.round(e * 9) }, 0.5)
    look(S)
  }, 2.8),
  watch("hundredth", "Each small part is one *hundredth*.", S => {
    resetBeat(S)
    const l = line(S, "m", 0.3, 0.4, { level: 2, labels: 1 })
    qPt(S, "m", 0.34)
    band(l, { id: "c", from: 0.3, to: 0.31, col: ORANGE }, 0.3)
    S.tags = [{ key: "h", line: "m", v: 0.305, tex: "\\frac{1}{100}", col: ORANGE, size: 26 }]
    S.eqFn = () => row([fr("f", "1", "100", ORANGE), eqOp(), numRow("n", "0.01")])
    look(S, ["eq"])
  }),
  watch("ten-h", "Ten hundredths make one tenth.", S => {
    resetBeat(S)
    const l = line(S, "m", 0.3, 0.4, { level: 2, labels: 1 })
    band(l, { id: "c", from: 0.3, to: 0.31, col: ORANGE, count: 0.01 }, 0.31)
    over(S, 2.4, (S2, e) => {
      const L2 = lineOf(S2, "m")!
      const j = 1 + Math.round(e * 9)
      band(L2, { id: "c", from: 0.3, to: 0.3 + j / 100, col: ORANGE, count: 0.01 })
    }, 0.6, S2 => later(S2, 0.7, S3 => {
      const L3 = lineOf(S3, "m")!
      band(L3, { id: "c", from: 0.3, to: 0.4, col: BLUE })
      S3.eqFn = () => row([fr("f", "10", "100", ORANGE), eqOp(), fr("g", "1", "10", BLUE)])
    }))
    S.eqFn = null
    look(S, ["eq"])
  }, 4.2),
  countBeat("count-h", "Count the small parts from $0.3$ up to the point.", S => {
    resetBeat(S)
    line(S, "m", 0.3, 0.4, { level: 2, labels: 1 })
    qPt(S, "m", 0.34)
  }, { from: 0.3, step: 0.01, want: 4, col: ORANGE }),
  watch("is-034", "We write $3$ tenths and $4$ hundredths as $0.34$.", S => {
    resetBeat(S)
    const l = line(S, "m", 0.3, 0.4, { level: 2, labels: 1 })
    qPt(S, "m", 0.34)
    band(l, { id: "c", from: 0.3, to: 0.34, col: ORANGE, count: 0.01 })
    S.eqFn = () => numRow("n", "0.34")
    look(S, ["eq"])
  }),
  watch("zoom-out", "Here is $0.34$ on the whole line again.", S => {
    resetBeat(S)
    const l = line(S, "m", 0.3, 0.4, { level: 1, labels: 1 })
    addCut(l, 0.3, 0.4, 10, ORANGE)
    qPt(S, "m", 0.34)
    band(l, { id: "t", from: 0, to: 0.3, col: BLUE }, 0)
    band(l, { id: "c", from: 0.3, to: 0.34, col: ORANGE })
    zoomInto(S, "m", 0, 1, 2.0, 0.3)
    S.eqFn = () => numRow("n", "0.34")
    look(S, ["eq"])
  }, 3.0),
  watch("to-square", "Let's take a bar of $10$ tenths and turn it into a square.", S => {
    resetBeat(S)
    line(S, "m", 0, 1, { level: 1, labels: 1, only: [0, 1] })
    blocks(S, "b", 1, { on: "m", lit: 0 })
    later(S, 0.7, S2 => {
      const l = lineOf(S2, "m")
      if (l) l.vis.t = 0
      blocks(S2, "b", 1, { square: true, lit: 0 })
    })
    later(S, 2.4, S2 => { blocks(S2, "b", 1, { square: true, rows: true, lit: 0 }) })
    look(S)
  }, 3.6),
  watch("strip", "Each strip is one tenth.", S => {
    sqBoard(S, { lit: 10, pulse: "strips" })
    S.tags = [{ key: "s", blocks: "b", v: 0.05, tex: "0.1", col: BLUE, size: 24 }]
    look(S)
  }),
  watch("small-square", "Each small square is one hundredth.", S => {
    sqBoard(S, { lit: 1, pulse: "squares" })
    S.tags = [{ key: "q", blocks: "b", v: 0.05, under: true, tex: "0.01", col: ORANGE, size: 24 }]
    look(S)
  }),
  ask("how-many", "How many small squares make the whole square?", S => { sqBoard(S, { lit: 0 }) }, {
    answer: 100,
    slips: [{ v: 10, say: "That's one strip. There are $10$ strips." }],
    walk: [
      { say: "One strip has $10$ small squares.", show: S => { const b = blocksOf(S, "b")!; b.lit = 10; b.pulse = "strips" } },
      { say: "There are $10$ strips of $10$.", show: S => { const b = blocksOf(S, "b")!; b.lit = 99; b.pulse = "strips" } },
    ],
  }),
  watch("hundred", "So $100$ hundredths make $1$ whole.", S => {
    sqBoard(S, { lit: 100, pulse: "whole" })
    S.eqFn = () => row([fr("f", "100", "100", ORANGE), eqOp(), numRow("n", "1")])
    look(S, ["eq"])
  }),
  watch("034-sq", "$0.34$ is $3$ strips and $4$ small squares.", S => {
    sqBoard(S, { lit: 34 })
    tableOf(S, [0, 1, 2], "0.34")
    S.eqFn = () => numRow("n", "0.34")
    look(S, ["eq"])
  }),
  makeBeat("make-025", "Drag over the square to make $0.25$.", S => { sqBoard(S, { lit: 0 }) }, {
    want: 25, table: [0, 1, 2],
    notes: { 52: "That's $0.52$, with $5$ strips. $0.25$ is $2$ strips and $5$ small squares." },
  }),
  makeBeat("make-007", "Now make $0.07$.", S => { sqBoard(S, { lit: 25 }) }, {
    want: 7, table: [0, 1, 2], after: 3400,
    notes: { 70: "That's $7$ strips, which is $0.7$. We want $7$ small squares." },
    rightNote: "There are no strips, so the tenths digit is $0$.",
    then: S => { if (S.table) S.table.pulse = ["a:1"] },
  }),
  pickBeat("07-007", "Is $0.7$ the same as $0.07$?", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 0, slot: 0 })
    blocks(S, "b2", 1, { square: true, rows: true, lit: 0, slot: 1 })
    S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex("0.7"), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex("0.07"), size: 26 }]
  }, {
    options: ["Yes", "No"], answer: 1, guess: true, after: 3600,
    then: S => {
      blocks(S, "b", 1, { square: true, rows: true, lit: 70, slot: 0 })
      blocks(S, "b2", 1, { square: true, rows: true, lit: 7, slot: 1 })
      S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex("0.7"), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex("0.07"), size: 26 }]
    },
  }),
  watch("07-vs", "$0.7$ is $7$ strips. $0.07$ is only $7$ small squares.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 70, slot: 0, pulse: "strips" })
    blocks(S, "b2", 1, { square: true, rows: true, lit: 7, slot: 1, pulse: "squares" })
    S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex("0.7"), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex("0.07"), size: 26 }]
    look(S)
  }, 2.6),
  pickBeat("05-050", "Are $0.5$ and $0.50$ the same?", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 0, slot: 0 })
    blocks(S, "b2", 1, { square: true, rows: true, lit: 0, slot: 1 })
    S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex("0.5"), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex("0.50"), size: 26 }]
  }, {
    options: ["Yes", "No"], answer: 0, guess: true, after: 3600,
    then: S => {
      blocks(S, "b", 1, { square: true, rows: true, lit: 50, slot: 0 })
      blocks(S, "b2", 1, { square: true, rows: true, lit: 50, slot: 1 })
      S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex("0.5"), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex("0.50"), size: 26 }]
    },
  }),
  watch("050-same", "They are the same, because $5$ tenths is $50$ hundredths.", S => {
    resetBeat(S)
    blocks(S, "b", 1, { square: true, rows: true, lit: 50, slot: 0, pulse: "strips" })
    blocks(S, "b2", 1, { square: true, rows: true, lit: 50, slot: 1, pulse: "strips" })
    S.tags = [{ key: "x", blocks: "b", under: true, tex: decTex("0.5"), size: 26 }, { key: "y", blocks: "b2", under: true, tex: decTex("0.50"), size: 26 }]
    look(S)
  }, 2.6),
  {
    id: "put-058", say: "Drag the yellow point to $0.58$.",
    enter: S => {
      resetBeat(S)
      line(S, "m", 0, 1, { level: 1, labels: 1 })
      handle(S, 0.2, 0.1, 0, 1)
      S.onRelease = (S2, _l, _p, v) => {
        if (S2.got.has("done")) return
        const L2 = lineOf(S2, "m")!
        if (!S2.got.has("in")) {
          if (near(v, 0.5) || near(v, 0.6)) {
            S2.got.add("in")
            say(S2, "Now find $0.58$ between $0.5$ and $0.6$.", "calm", 600)
            L2.level = 2
            L2.only = [0.5, 0.6]
            zoomInto(S2, "m", 0.5, 0.6, 2.0, 0.2)
            const h = L2.pts.find(p => p.id === "h")
            if (h) h.drag = { step: 0.01, min: 0.5, max: 0.6 }
            return
          }
          say(S2, "$0.58$ is between $0.5$ and $0.6$. Go there first.", "wrong", 3.6)
          return
        }
        if (near(v, 0.58)) {
          S2.got.add("done")
          const h = L2.pts.find(p => p.id === "h")
          if (h) { h.drag = undefined; h.tex = "val"; h.dp = 2 }
          say(S2, "That's $0.58$.", "calm", 600)
          return
        }
        say(S2, `That's $${decTex(fix(v, 2))}$. Count $8$ small parts from $0.5$.`, "wrong", 3.6)
      }
      look(S)
    },
    done: S => S.got.has("done"),
    advanceAfter: 2200,
  },

  // ── 5. Thousandths ──
  watch("stack", "Let's zoom in once more.", S => {
    stackBoard(S, { show: 1 })
    later(S, 0.6, S2 => { stackParts(S2, { show: 2 }) })
    later(S, 1.4, S2 => {
      const { k } = stackParts(S2, { show: 3 })
      k.level = 2
      k.cuts = [{ g0: 0.34, g1: 0.35, n: 1, nD: 1, col: PINK }]
    })
    over(S, 1.6, (S2, e) => { const c0 = lineOf(S2, "k")?.cuts[0]; if (c0) c0.n = 1 + Math.round(e * 9) }, 2.2)
    later(S, 4.0, S2 => { const K = lineOf(S2, "k"); if (K) { K.level = 3; K.cuts = [] } })
    look(S)
  }, 4.4),
  watch("thousandth", "Each tiny part is one *thousandth*.", S => {
    const { k } = stackBoard(S)
    band(k, { id: "c", from: 0.34, to: 0.341, col: PINK }, 0.34)
    S.tags = [{ key: "k", line: "k", v: 0.3405, tex: "\\frac{1}{1000}", col: PINK, size: 20 }]
    S.eqFn = () => row([fr("f", "1", "1000", PINK), eqOp(), numRow("n", "0.001")])
    look(S, ["eq"])
  }),
  watch("ten-k", "Ten thousandths make one hundredth.", S => {
    const { k } = stackBoard(S)
    band(k, { id: "c", from: 0.34, to: 0.341, col: PINK, count: 0.001 }, 0.341)
    over(S, 2.4, (S2, e) => {
      const K = lineOf(S2, "k")!
      band(K, { id: "c", from: 0.34, to: 0.34 + (1 + Math.round(e * 9)) / 1000, col: PINK, count: 0.001 })
    }, 0.6, S2 => later(S2, 0.7, S3 => {
      const K = lineOf(S3, "k")!
      band(K, { id: "c", from: 0.34, to: 0.35, col: ORANGE })
      S3.eqFn = () => row([fr("f", "10", "1000", PINK), eqOp(), fr("g", "1", "100", ORANGE)])
    }))
    look(S, ["eq"])
  }, 4.2),
  watch("find-intro", "Let's put $0.347$ on these lines, one digit at a time.", S => {
    stackBoard(S)
    S.eqFn = () => numRow("n", "0.347")
    look(S, ["eq"])
  }),
  putStack("find-3", "Start with the tenths, and drag the point to $0.3$.", 1, { want: 0.3, step: 0.1, line: "t", from: 0.7, min: 0, max: 0.9 }),
  putStack("find-34", "Next come the hundredths. Drag this point to $0.34$.", 2, { want: 0.34, step: 0.01, line: "h", from: 0.3, min: 0.3, max: 0.39 }),
  putStack("find-347", "Last come the thousandths. Drag this point to $0.347$.", 3, { want: 0.347, step: 0.001, line: "k", from: 0.34, min: 0.34, max: 0.349 }),
  watch("table-k", "Thousandths get their own column too.", S => {
    const { t, h, k } = stackBoard(S)
    addPt(t, { id: "p", v: 0.3, col: BLUE })
    addPt(h, { id: "p", v: 0.34, col: ORANGE })
    addPt(k, { id: "p", v: 0.347, col: PINK })
    tableOf(S, [0, 1, 2, 3], "0.347", { glow: 3 })
    look(S)
  }, 2.6),
  tapDigit("tap-h", "Tap the hundredths digit in $5.268$.", S => { resetBeat(S) }, {
    num: "5.268", want: 2,
    notes: { 0: "That's the ones digit.", 1: "That's the tenths digit. Hundredths are the second digit after the point.", 3: "That's the thousandths digit. Hundredths are the second digit after the point." },
    then: S => { tableOf(S, [0, 1, 2, 3], "5.268", { glow: 2 }) },
  }),
  ask("worth-6", "How much is the $6$ worth?", S => {
    resetBeat(S)
    tableOf(S, [0, 1, 2, 3], "5.268", { pulse: ["a:2"] })
  }, {
    answer: 0.06,
    above: () => numRow("w", "5.268", { pulse: k => k === 2 }),
    slips: [
      { v: 6, say: "It's in the hundredths column, so it's worth less than $1$." },
      { v: 60, say: "It's in the hundredths column, so it's worth less than $1$." },
      { v: 0.6, say: "That's $6$ tenths. This $6$ is in the hundredths column." },
      { v: 0.006, say: "That's $6$ thousandths. This $6$ is the second digit after the point." },
    ],
    walk: [
      { say: "The $6$ is in the hundredths column.", show: S => { tableOf(S, [0, 1, 2, 3], "5.268", { glow: 2, pulse: ["a:2"] }) } },
      { say: "On its own, it is $0$ ones, $0$ tenths and $6$ hundredths.", show: S => { table(S, [0, 1, 2, 3], [{ id: "a", digits: digitsOf("5.268") }, { id: "z", digits: { 0: "0", 1: "0", 2: "6" } }], { glow: 2, pulse: ["z:0", "z:1"] }) } },
    ],
  }),

  // ── 6. Saying a decimal ──
  watch("say-245", "We say $2.45$ as two point four five.", S => {
    resetBeat(S)
    tableOf(S, [0, 1, 2], "2.45")
    S.vals.say = 0
    const order: (number | "pt")[] = [0, "pt", 1, 2]
    const tickSay = (S2: Scene) => { S2.vals.say = ((S2.vals.say ?? 0) + 1) % 5; later(S2, 0.85, tickSay) }
    later(S, 0.6, tickSay)
    S.eqFn = S2 => numRow("n", "2.45", { pulse: k => order[(S2.vals.say ?? 0) - 1] === k })
    look(S, ["eq"])
  }, 3.6),
  watch("one-by-one", "After the point, we say each digit on its own.", S => {
    resetBeat(S)
    tableOf(S, [0, 1, 2], "2.45", { pulse: ["a:1", "a:2"] })
    S.eqFn = () => numRow("n", "2.45", { pulse: k => k === 1 || k === 2 })
    look(S, ["eq"])
  }),
  pickBeat("say-307", "How do we say $0.307$?", S => {
    resetBeat(S)
    tableOf(S, [0, 1, 2, 3], "0.307")
    S.eqFn = () => numRow("n", "0.307")
  }, {
    options: ["zero point three hundred and seven", "zero point three zero seven"], answer: 1,
    notes: { 0: "After the point, say each digit on its own." },
  }),

  // ── 7. Decimals as fractions ──
  watch("f-03", "$0.3$ is $3$ tenths, so it is $\\frac{3}{10}$.", S => {
    sqBoard(S, { lit: 30 })
    S.eqFn = () => row([numRow("n", "0.3"), eqOp(), fr("f", "3", "10", BLUE)])
    look(S, ["eq"])
  }),
  watch("f-30", "$3$ strips are $30$ small squares.", S => {
    sqBoard(S, { lit: 30, pulse: "strips" })
    S.eqFn = () => row([fr("f", "3", "10", BLUE), eqOp(), fr("g", "30", "100", ORANGE)])
    look(S, ["eq"])
  }),
  watch("f-034", "So $0.34$ is $34$ small squares, which is $\\frac{34}{100}$.", S => {
    sqBoard(S, { lit: 34, pulse: "squares" })
    S.eqFn = () => row([numRow("n", "0.34"), eqOp(), fr("g", "34", "100", ORANGE)])
    look(S, ["eq"])
  }),
  watch("f-0347", "In the same way, $0.347$ is $\\frac{347}{1000}$.", S => {
    resetBeat(S)
    tableOf(S, [0, 1, 2, 3], "0.347")
    S.eqFn = () => row([numRow("n", "0.347"), eqOp(), fr("h", "347", "1000", PINK)])
    look(S, ["eq"])
  }),
  watch("zeros-1", "With $1$ digit after the point, the bottom is $10$.", S => {
    resetBeat(S)
    S.eqFn = () => threeLines(1)
    look(S, ["eq"])
  }),
  watch("zeros-23", "With $2$ digits it is $100$, and with $3$ it is $1000$.", S => {
    resetBeat(S)
    S.eqFn = () => threeLines(23)
    look(S, ["eq"])
  }),
  askFrac("s25-007", "Write $0.07$ as a fraction.", S => {
    resetBeat(S)
    tableOf(S, [0, 1, 2], "0.07")
  }, {
    answer: 0.07, lead: decTex("0.07"), typed: "7\n100",
    slips: [
      { v: "7/10", say: "$0.07$ has $2$ digits after the point, so it is hundredths." },
      { v: "7/1000", say: "$2$ digits after the point means $100$ on the bottom." },
      { v: "70/100", say: "That's $0.7$. Seven hundredths is $7$ over $100$." },
    ],
    walk: [
      { say: "Count the digits after the point: there are $2$.", show: S => { tableOf(S, [0, 1, 2], "0.07", { pulse: ["a:1", "a:2"] }) } },
      { say: "$2$ digits means hundredths, so $100$ goes on the bottom.", tex: "\\frac{?}{100}", show: S => { tableOf(S, [0, 1, 2], "0.07", { glow: 2 }) } },
    ],
  }),
  watch("other-way", "Let's go the other way, and write $\\frac{13}{20}$ as a decimal.", S => {
    sqBoard(S, { lit: 0 })
    S.eqFn = () => fr("f", "13", "20")
    look(S, ["eq"])
  }, 2.6),
  watch("need-100", "Let's make the bottom $100$, so that it is in hundredths.", S => {
    sqBoard(S, { lit: 0 })
    S.eqFn = () => row([fr("f", "13", "20"), eqOp(), frac("g", { k: "box", id: "gt", tex: "", state: "idle", wrongAt: -9, slot: true }, atom("gb", "100", { col: ORANGE }), ORANGE)])
    look(S, ["eq"])
  }, 2.6),
  watch("groups-20", "Let's cut the square into $20$ equal groups.", S => {
    sqBoard(S, { groups: "fives" })
    S.eqFn = () => fr("f", "13", "20")
    look(S, ["eq"])
  }),
  ask("x5", "How many small squares are in each group?", S => { sqBoard(S, { groups: "fives" }) }, {
    answer: 5,
    form: (_S, box) => row([atom("a", "20"), op("x", "\\times"), box, eqOp(), atom("c", "100", { col: ORANGE })]),
    slips: [
      { v: 20, say: "That's how many groups there are. Count the small squares in one group." },
      { v: 10, say: "That's a whole strip. A group is half a strip." },
    ],
    walk: [
      { say: "Each group is half a strip.", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 1 } },
      { say: "A whole strip has $10$ small squares.", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 2 } },
    ],
  }),
  watch("13-groups", "$\\frac{13}{20}$ is $13$ of the $20$ groups.", S => {
    sqBoard(S, { groups: "fives", groupsLit: 0 })
    over(S, 2.6, (S2, e) => { const b = blocksOf(S2, "b"); if (b) b.groupsLit = Math.round(e * 13) }, 0.5)
    S.eqFn = () => fr("f", "13", "20")
    look(S, ["eq"])
  }, 3.6),
  ask("13x5", "How many small squares is that?", S => { sqBoard(S, { groups: "fives", groupsLit: 13 }) }, {
    answer: 65,
    form: (_S, box) => row([atom("a", "13"), op("x", "\\times"), atom("b", "5"), eqOp(), box]),
    slips: [
      { v: 18, say: "That's $13 + 5$. We need $13$ groups of $5$, which is $13 \\times 5$." },
      { v: 13, say: "That's the groups. Each group has $5$ small squares." },
    ],
    walk: [
      { say: "Each group has $5$ small squares.", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 13 } },
      { say: "$10$ groups make $50$. Then $3$ more groups make $15$.", tex: "50 + 15", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 10 } },
    ],
  }),
  watch("is-65-100", "So $\\frac{13}{20}$ is the same as $\\frac{65}{100}$.", S => {
    sqBoard(S, { lit: 65 })
    S.eqFn = () => row([fr("f", "13", "20"), eqOp(), fr("g", "65", "100", ORANGE)])
    look(S, ["eq"])
  }),
  ask("s05-1320", "So what is $\\frac{13}{20}$ as a decimal?", S => { sqBoard(S, { lit: 65 }) }, {
    answer: 0.65,
    form: (_S, box) => row([fr("f", "13", "20"), eqOp(), fr("g", "65", "100", ORANGE), op("e2", "="), box]),
    slips: [
      { v: 65, say: "It's $65$ hundredths, so it's less than $1$." },
      { v: 6.5, say: "It's $65$ hundredths, so it's less than $1$." },
      { v: 0.065, say: "Hundredths need $2$ digits after the point." },
      { v: 0.13, say: "Make the bottom $100$ first: it's $65$ hundredths." },
    ],
    walk: [
      { say: "$65$ small squares are $6$ strips and $5$ small squares.", show: S => { const b = blocksOf(S, "b")!; b.pulse = "strips" } },
      { say: "That's $6$ tenths and $5$ hundredths.", show: S => { const b = blocksOf(S, "b")!; b.pulse = "squares"; table(S, [0, 1, 2], [{ id: "a", digits: { 0: "0", 1: "6", 2: "5" } }], { pulse: ["a:1", "a:2"] }) } },
    ],
  }),
  watch("8-25", "Now let's write $\\frac{8}{25}$ as a decimal.", S => {
    sqBoard(S, { lit: 0 })
    S.eqFn = () => fr("f", "8", "25")
    look(S, ["eq"])
  }),
  watch("groups-25", "This time we cut the square into $25$ equal groups.", S => {
    sqBoard(S, { groups: "fours" })
    S.eqFn = () => fr("f", "8", "25")
    look(S, ["eq"])
  }),
  ask("x4", "How many small squares are in each group?", S => { sqBoard(S, { groups: "fours" }) }, {
    answer: 4,
    form: (_S, box) => row([atom("a", "25"), op("x", "\\times"), box, eqOp(), atom("c", "100", { col: ORANGE })]),
    slips: [{ v: 25, say: "That's how many groups there are. Count the small squares in one group." }],
    walk: [
      { say: "Look at one group.", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 1 } },
      { say: "It is $2$ small squares across and $2$ up.", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 1 } },
    ],
  }),
  ask("8x4", "How many small squares are in $8$ groups of $4$?", S => { sqBoard(S, { groups: "fours", groupsLit: 8 }) }, {
    answer: 32,
    form: (_S, box) => row([atom("a", "8"), op("x", "\\times"), atom("b", "4"), eqOp(), box]),
    slips: [{ v: 12, say: "That's $8 + 4$. We need $8$ groups of $4$, which is $8 \\times 4$." }],
    walk: [
      { say: "Each lit group has $4$ small squares.", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 8 } },
      { say: "Count the small squares in fours.", tex: "4, 8, 12, \\ldots", show: S => { over(S, 2.4, (S2, e) => { const b = blocksOf(S2, "b"); if (b) b.groupsLit = Math.max(1, Math.round(e * 8)) }, 0.2) } },
    ],
  }),
  ask("s14-825", "So what is $\\frac{8}{25}$ as a decimal?", S => { sqBoard(S, { lit: 32 }) }, {
    answer: 0.32,
    form: (_S, box) => row([fr("f", "8", "25"), eqOp(), fr("g", "32", "100", ORANGE), op("e2", "="), box]),
    slips: [
      { v: 32, say: "It's $32$ hundredths, so it's less than $1$." },
      { v: 3.2, say: "It's $32$ hundredths, so it's less than $1$." },
      { v: 0.8, say: "Make the bottom $100$ first: it's $32$ hundredths." },
      { v: 0.08, say: "Make the bottom $100$ first: it's $32$ hundredths." },
    ],
    walk: [
      { say: "$32$ small squares are $3$ strips and $2$ small squares.", show: S => { const b = blocksOf(S, "b")!; b.pulse = "strips" } },
      { say: "That's $3$ tenths and $2$ hundredths.", show: S => { const b = blocksOf(S, "b")!; b.pulse = "squares"; table(S, [0, 1, 2], [{ id: "a", digits: { 0: "0", 1: "3", 2: "2" } }], { pulse: ["a:1", "a:2"] }) } },
    ],
  }),
  ask("s25-1625", "Now write $\\frac{16}{25}$ as a decimal.", S => { sqBoard(S, { groups: "fours", groupsLit: 0 }) }, {
    answer: 0.64,
    form: (_S, box) => row([fr("f", "16", "25"), eqOp(), box]),
    slips: [
      { v: 0.16, say: "Make the bottom $100$ first." },
      { v: 64, say: "It's $64$ hundredths, so it's less than $1$." },
      { v: 6.4, say: "It's $64$ hundredths, so it's less than $1$." },
      { v: 0.4, say: "Make the bottom $100$ first: $16$ groups of $4$." },
    ],
    walk: [
      { say: "$25$ groups of $4$ make $100$, so each group is $4$ small squares.", tex: "25 \\times 4 = 100", show: S => { const b = blocksOf(S, "b")!; b.groupsLit = 1 } },
      { say: "$\\frac{16}{25}$ is $16$ groups of $4$.", tex: "16 \\times 4", show: S => { over(S, 2.4, (S2, e) => { const b = blocksOf(S2, "b"); if (b) b.groupsLit = Math.max(1, Math.round(e * 16)) }, 0.2) } },
    ],
  }),

  // ── the end ──
  {
    id: "end", say: "Each place is worth $10$ of the place to its right.",
    enter: S => {
      resetBeat(S)
      tableOf(S, [-1, 0, 1, 2, 3], "21.347")
      const ln = (id: string, big: string, small: string) => row([numRow(`${id}a`, big), eqOp(`${id}e`), atom(`${id}t`, "10"), op(`${id}x`, "\\times"), numRow(`${id}b`, small)])
      S.eqFn = () => stack("s1", ln("p", "1", "0.1"), stack("s2", ln("q", "0.1", "0.01"), ln("r", "0.01", "0.001")))
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

/** The three lines 0.3 = 3/10, 0.34 = 34/100, 0.347 = 347/1000, stacked; `which` says what breathes (1: the first line's digit and 10; 23: the others'). */
function threeLines(which: number): ENode {
  const l1 = row([numRow("a", "0.3", { pulse: k => which === 1 && k === 1 }), eqOp("e1"), fr("fa", "3", "10", BLUE)])
  const l2 = row([numRow("b", "0.34", { pulse: k => which === 23 && typeof k === "number" && k >= 1 }), eqOp("e2"), fr("fb", "34", "100", ORANGE)])
  const l3 = row([numRow("c", "0.347", { pulse: k => which === 23 && typeof k === "number" && k >= 1 }), eqOp("e3"), fr("fc", "347", "1000", PINK)])
  return stack("s1", l1, stack("s2", l2, l3))
}

/** Find one digit of 0.347 on the stacked lines: drag this line's point onto it. */
function putStack(id: string, text: string, shown: number, o: { want: number; step: number; line: string; from: number; min: number; max: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      const { t, h } = stackBoard(S, { show: shown })
      if (shown > 1) addPt(t, { id: "p", v: 0.3, col: BLUE })
      if (shown > 2) addPt(h, { id: "p", v: 0.34, col: ORANGE })
      const l = lineOf(S, o.line)!
      addPt(l, { id: "h", v: o.from, col: CHALK, drag: { step: o.step, min: o.min, max: o.max } })
      // only the lines found so far are lit and joined
      if (shown === 1) t.lit = null
      if (shown === 2) h.lit = null
      const dp = shown
      S.onRelease = (S2, lid, _p, v) => {
        if (S2.got.has("done") || lid !== o.line) return
        if (near(v, o.want)) {
          S2.got.add("done")
          const p = lineOf(S2, o.line)?.pts.find(q => q.id === "h")
          if (p) { p.drag = undefined; p.col = [BLUE, ORANGE, PINK][shown - 1] }
          say(S2, `That's $${decTex(fix(v, dp))}$.`, "calm", 600)
          return
        }
        say(S2, `That's $${decTex(fix(v, dp))}$.`, "wrong", 3)
      }
      S.eqFn = () => numRow("n", "0.347", { pulse: k => k === shown })
      look(S, ["eq"])
    },
    done: S => S.got.has("done"),
    advanceAfter: 1900,
  }
}

const PARTS: [string, string][] = [
  ["between", "Between two whole numbers"],
  ["tenth", "Tenths"],
  ["table", "The place value table"],
  ["between-34", "Hundredths"],
  ["stack", "Thousandths"],
  ["say-245", "Saying a decimal"],
  ["f-03", "Decimals as fractions"],
  ["other-way", "Fractions as decimals"],
]
applyParts(BEATS_LIST, PARTS)

export const BEATS = BEATS_LIST
