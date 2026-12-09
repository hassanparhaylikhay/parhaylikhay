/**
 * Column sums for adding and taking away decimals, written as on an exam
 * page: one number under the other with the points in a straight line, a
 * rule, and the answer under it, worked one column at a time from the
 * right.
 *
 * The second number can start away from its place, for the student to
 * carry under the first: it clicks in when the points line up. A missing
 * place gets a 0, written in (or tapped in). The column being worked glows
 * softly and the student types its digit, which drops into place.
 * Adding: a column that makes 10 or more writes its last digit, and the 1
 * lifts from beside it to the top of the next column. Taking away: a
 * column without enough asks the student to tap the digit to its left;
 * that digit is crossed out and written one less, and a small 1 slides
 * across in front of the top digit (0 reads 10).
 */

import {
  type Scene, type ColSum, table, digitsOf, say, startInput, fix, layout, later, clamp, drawn, sumRowBox,
} from "./scene"

/** Places after the point a written number has ("35" 0, "27.3" 1). */
export const placesIn = (s: string) => (s.includes(".") ? s.split(".")[1].length : 0)
/** A number written with `p` places after the point (zeros added). */
export function padTo(s: string, p: number): string {
  if (p === 0) return s
  const [w, f = ""] = s.split(".")
  return `${w}.${f.padEnd(p, "0")}`
}
const asDigits = (s: string): Record<number, number> => Object.fromEntries(Object.entries(digitsOf(s)).map(([k, d]) => [Number(k), Number(d)]))

/** The answer to a column sum, written to `p` places, worked in whole numbers of the smallest place (no float noise). */
export function sumText(op: "+" | "−", a: string, b: string, p: number): string {
  const A = Math.round(Number(a) * 10 ** p), B = Math.round(Number(b) * 10 ** p)
  const R = op === "+" ? A + B : A - B
  return fix(R / 10 ** p, p)
}

export interface SumOpts {
  /** say something of its own for a wrong digit (else the general help) */
  help?: (S: Scene, k: number, sum: ColSum) => string | null
  then?: (S: Scene) => void
  /**
   * The zeros that line the points up: written from the start ("show"),
   * written in once the numbers are lined up ("later"), tapped in by the
   * student ("tap"), or not yet written ("hide").
   */
  zeros?: "show" | "later" | "tap" | "hide"
  /** the second number starts away from its place, and the student carries it under the first */
  drag?: boolean
  /** it waits away from its place but can't be carried yet (a beat that only shows the sum) */
  locked?: boolean
  /** typing starts at once (true), once the numbers are lined up ("after"), or not in this beat (false) */
  type?: boolean | "after"
  /** the column words over the sum (only the first sum of a lesson) */
  head?: boolean
}

/** Where the second number waits before it is carried into place: down and to the right (pixels). */
function homeOf(S: Scene): [number, number] {
  const tb = S.w > 0 ? layout(S).table : null
  return tb ? [tb.dsz * 1.8, tb.rowH * 1.3] : [70, 80]
}

/**
 * Set up a column sum: `a` over `b`, lined up by their points (or `b`
 * waiting to be carried there), and the answer to be written under the
 * rule, its right-hand column glowing.
 */
export function startSum(S: Scene, op: "+" | "−", a: string, b: string, o0: SumOpts = {}) {
  // a number still to be carried into place can't be worked yet: the typing waits for it
  const o: SumOpts = { ...o0, type: o0.drag && o0.type !== false ? "after" : o0.type ?? true }
  const p = Math.max(placesIn(a), placesIn(b))
  const aP = padTo(a, p), bP = padTo(b, p)
  const ans = sumText(op, aP, bP, p)
  const places = new Set<number>()
  for (const s of [aP, bP, ans]) for (const k of Object.keys(digitsOf(s))) places.add(Number(k))
  const cols = [...places].sort((x, y) => x - y)
  table(S, cols, [{ id: "a", digits: digitsOf(aP) }, { id: "b", digits: digitsOf(bP) }], { paper: true, head: o.head === true })
  // the zeros put in to line the points up
  const zeros: string[] = []
  for (const [id, raw, padded] of [["a", a, aP], ["b", b, bP]] as const) for (let k = placesIn(raw) + 1; k <= placesIn(padded); k++) zeros.push(`${id}:${k}`)
  // the answer's leftmost place: a leading 0 is not written (07.7 is 7.7)
  const last = Math.min(...Object.keys(digitsOf(ans)).map(Number))
  const zm = o.zeros ?? "show"
  const home = homeOf(S)
  S.table!.sum = {
    op, top: asDigits(aP), bot: asDigits(bP), topWas: digitsOf(aP), ans: {}, at: null, last,
    carry: {}, swapped: {}, wrongAt: -9, lend: null, fx: null, zeros, got1: {},
    move: o.drag ? { off: home, home, done: false, misses: 0, doneT: -9, locked: !!o.locked } : null,
    zeroT: zm === "show" || !zeros.length ? null : Infinity,
    ptT: null,
    gap: zm === "tap" && zeros.length ? zeros[0] : null,
  }
  S.input = null
  S.colKey = null
  S.onCellTap = null
  if (zm === "tap") {
    S.onCellTap = (S2, row, k) => {
      const sm = S2.table?.sum
      if (!sm?.gap) return
      if (!sm.zeros.includes(`${row}:${k}`)) {
        const [rid, ks] = sm.gap.split(":"), before = S2.table?.rows.find(r => r.id === rid)?.digits[Number(ks) - 1]
        say(S2, before ? `Tap the empty place after the $${before}$.` : "Tap the empty place.", "wrong", 2.6)
        return
      }
      sm.gap = null
      sm.zeroT = S2.time
      S2.touched = "table"
      S2.got.add("zero")
    }
  }
  if (o.drag) {
    S.onSumDrop = (S2, lined, cols2, rows) => {
      const sm = S2.table?.sum, mv = sm?.move
      if (!sm || !mv) return
      if (lined) { lineUp(S2, o); return }
      mv.misses++
      const ends = placesIn(a) - placesIn(b)
      // let go in the right row: it stays there, a whole number of columns out, so the student sees it is wrong
      if (rows === 0 && cols2 !== 0) {
        const tb = drawn(S2, layout(S2)).table
        const T = S2.table!
        const box = tb ? sumRowBox(T, tb, [cols2 * tb.colW, 0]) : null
        // only where it is all on the screen; otherwise it goes back to where it waits
        if (tb && box && box.x0 > 14 && box.x1 < S2.w - 14) mv.rest = [cols2 * tb.colW, 0]
      }
      if (rows === 0 && cols2 === ends) say(S2, "Line up the points, not the ends.", "wrong", 4)
      else if (rows === 0) say(S2, "Put its point right under the other point.", "wrong", 4)
      else say(S2, `Put it right under $${a}$, point under point.`, "wrong", 4)
    }
  } else if (o.type !== false && o.type !== "after") beginTyping(S, o)
  if (!o.drag && zm === "later") S.table!.sum.zeroT = S.time + 0.9
}

/** The numbers lined up: the sign and the rule are written, the gaps get zeros, and the typing starts. */
export function lineUp(S: Scene, o: SumOpts = {}, now = false) {
  const sm = S.table?.sum, mv = sm?.move
  if (!sm || !mv || mv.done) return
  mv.done = true
  mv.doneT = S.time
  mv.rest = null
  S.touched = "table"
  S.got.add("lined")
  const zm = o.zeros ?? "show"
  const gaps = sm.zeros.length > 0
  if (gaps && zm === "later") sm.zeroT = S.time + (now ? 0 : 0.7)
  if (zm === "tap" && gaps) sm.zeroT = Infinity
  if (!now) say(S, gaps && zm === "later" ? `The points are lined up. The ${sm.zeros.length > 1 ? "gaps get zeros" : "gap gets a $0$"}.` : "The points are lined up.", "calm", 3)
  if (o.type === "after") {
    if (now) beginTyping(S, o, false)
    else later(S, gaps && zm === "later" ? 2.0 : 1.2, S2 => beginTyping(S2, o))
  }
}

/** The answer row waits for its right-hand digit; the keypad comes up. */
export function beginTyping(S: Scene, o: SumOpts = {}, keypad = true) {
  const sm = S.table?.sum
  if (!sm) return
  const p = Math.max(...Object.keys(sm.top).map(Number))
  sm.at = p
  const a = rowText(sm.topWas), b = rowText(digitsAsText(sm.bot))
  startInput(S, { kind: "cols", answer: Number(sumText(sm.op, a, b, p)), typed: colTyping(sm.op, a, b) })
  S.colKey = (S2, key) => typeCol(S2, key, o)
  S.onCellTap = (S2, row, k) => { if (row === "a") swapAt(S2, k) }
  if (keypad) S.vis.keypad.t = 1
}
const digitsAsText = (d: Record<number, number>): Record<number, string> => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, String(v)]))
/** A row's digits back as a written number ("2.47"). */
function rowText(d: Record<number, string>): string {
  const ks = Object.keys(d).map(Number).sort((x, y) => x - y)
  let s = ""
  for (const k of ks) { if (k === 1) s += "."; s += d[k] }
  if (!ks.some(k => k <= 0)) s = "0" + s
  return s
}

/** The digit a column wants now, or null if it has not got enough (a take-away that needs a borrow first). */
export function wantAt(sum: ColSum, k: number): { d: number; total: number } | null {
  const t = sum.top[k] ?? 0, b = sum.bot[k] ?? 0, c = sum.carry[k] ?? 0
  if (sum.op === "+") { const total = t + b + c; return { d: total % 10, total } }
  if (t < b) return null
  return { d: t - b, total: t - b }
}

/** The nearest digit to the left of column k that has something to lend. */
function lenderFor(sum: ColSum, k: number): number {
  let j = k - 1
  while (j > -9 && (sum.top[j] ?? 0) === 0) j--
  return j
}

function typeCol(S: Scene, key: string, o: SumOpts) {
  const T = S.table, sum = T?.sum, inp = S.input
  if (!sum || !inp || sum.at === null || !/^\d$/.test(key)) return
  const k = sum.at
  const w = wantAt(sum, k)
  if (!w) {
    // not enough to take away: borrow from the left first
    inp.tries++
    sum.wrongAt = S.time
    const j = lenderFor(sum, k)
    sum.lend = j
    const t = sum.top[k] ?? 0, b = sum.bot[k] ?? 0
    say(S, j === k - 1
      ? `We can't take $${b}$ from $${t}$. Tap the $${sum.top[j]}$ to borrow $1$ from it.`
      : `We can't take $${b}$ from $${t}$, and the next digit is $0$. Tap the $${sum.top[j]}$ to borrow from it first.`, "wrong", 6)
    return
  }
  if (Number(key) !== w.d) {
    inp.tries++
    inp.wrongAt = S.time
    sum.wrongAt = S.time
    const own = o.help?.(S, k, sum)
    if (own) { say(S, own, "wrong", 5); return }
    const t = sum.top[k] ?? 0, b = sum.bot[k] ?? 0, c = sum.carry[k] ?? 0
    if (sum.op === "+") {
      const parts = `${t} + ${b}${c ? ` + ${c}` : ""}`
      say(S, w.total >= 10 ? `Add this column: $${parts}$. It makes $10$ or more, so write the last digit here and carry the $1$.` : `Add this column: $${parts}$.`, "wrong", 5)
    } else say(S, `Take away in this column: $${t} - ${b}$.`, "wrong", 5)
    return
  }
  sum.ans[k] = key
  sum.okAt = { k, t: S.time }
  S.note = null
  // the tenths are written: the answer's point drops straight down
  if (k === 1) sum.ptT = S.time
  if (sum.op === "+" && w.total >= 10) {
    sum.carry[k - 1] = (sum.carry[k - 1] ?? 0) + 1
    sum.fx = { from: k, to: k - 1, t0: S.time, kind: "carry" }
  }
  const next = k - 1
  // done once the answer's leftmost digit is written (and no carry is left over)
  if (next < sum.last && !(sum.carry[next] ?? 0)) {
    sum.at = null
    inp.state = "right"
    S.touched = "table"
    S.flashGood = 1
    o.then?.(S)
    return
  }
  sum.at = next
  if (sum.op === "−") sum.lend = null
}

/** The student taps a top digit to borrow 1 from it for the column to its right. */
export function swapAt(S: Scene, j: number) {
  const sum = S.table?.sum
  if (!sum || sum.op !== "−" || sum.at === null) return
  const k = sum.at
  if (j >= k) { say(S, "Borrow from a digit to the left.", "wrong", 3); return }
  if (wantAt(sum, k)) { say(S, "This column has enough already.", "calm", 2.6); return }
  // only the digit just left of a column that needs more can give
  const needs = (x: number) => (x === k ? !wantAt(sum, k) : (sum.top[x] ?? 0) === 0 && x < k)
  if (!needs(j + 1)) { say(S, "Tap the digit just to the left of the column that needs more.", "wrong", 3.6); sum.lend = lenderFor(sum, k); return }
  if ((sum.top[j] ?? 0) === 0) {
    say(S, "That's a $0$, so it has nothing to lend. Borrow from the digit to its left first.", "wrong", 4.4)
    sum.lend = lenderFor(sum, j + 1)
    return
  }
  sum.top[j] = (sum.top[j] ?? 0) - 1
  sum.top[j + 1] = (sum.top[j + 1] ?? 0) + 10
  sum.swapped[j] = String(sum.top[j])
  // the 1 goes in front of the digit, or in front of the one written over it if it was borrowed from already
  sum.got1[j + 1] = sum.swapped[j + 1] !== undefined ? "above" : "base"
  sum.fx = { from: j, to: j + 1, t0: S.time, kind: "swap" }
  sum.lend = wantAt(sum, k) ? null : j + 1 < k ? j + 1 : lenderFor(sum, k)
  S.touched = "table"
  S.note = null
  if (wantAt(sum, k)) say(S, `Now it's $${sum.top[k]} - ${sum.bot[k] ?? 0}$.`, "calm", 600)
}

/**
 * What a test types to work a sum through (digits, with "s<k>" for a
 * borrowing tap on place k), worked out the way a student would.
 */
export function colTyping(op: "+" | "−", a: string, b: string): string {
  const p = Math.max(placesIn(a), placesIn(b))
  const top = asDigits(padTo(a, p)), bot = asDigits(padTo(b, p))
  const ans = sumText(op, padTo(a, p), padTo(b, p), p)
  const last = Math.min(...Object.keys(digitsOf(ans)).map(Number))
  const out: string[] = []
  let carry = 0
  for (let k = p; k >= last; k--) {
    if (op === "+") {
      const s = (top[k] ?? 0) + (bot[k] ?? 0) + carry
      out.push(String(s % 10))
      carry = s >= 10 ? 1 : 0
      continue
    }
    if ((top[k] ?? 0) < (bot[k] ?? 0)) {
      // borrow from the left, through any zeros
      let j = k - 1
      while ((top[j] ?? 0) === 0) j--
      for (let x = j; x < k; x++) { out.push(`s${x}`); top[x] = (top[x] ?? 0) - 1; top[x + 1] = (top[x + 1] ?? 0) + 10 }
    }
    out.push(String((top[k] ?? 0) - (bot[k] ?? 0)))
  }
  if (op === "+" && carry) out.push("1")
  return out.join(" ")
}

/** A sum shown already worked (nothing to type): every answer digit, carry and borrow written. */
export function sumShown(S: Scene, op: "+" | "−", a: string, b: string, o: { head?: boolean } = {}) {
  startSum(S, op, a, b, { type: false, head: o.head })
  const sm = S.table!.sum!
  const p = Math.max(placesIn(a), placesIn(b))
  for (const tok of colTyping(op, a, b).split(" ")) {
    if (tok.startsWith("s")) {
      const j = Number(tok.slice(1))
      sm.top[j] -= 1
      sm.top[j + 1] += 10
      sm.swapped[j] = String(sm.top[j])
      sm.got1[j + 1] = sm.swapped[j + 1] !== undefined ? "above" : "base"
      continue
    }
    const k = sm.at ?? p
    const w = wantAt(sm, k)
    sm.ans[k] = tok
    if (op === "+" && w && w.total >= 10) sm.carry[k - 1] = (sm.carry[k - 1] ?? 0) + 1
    sm.at = k - 1
  }
  sm.at = null
  sm.ptT = p > 0 ? -9 : null
  return sm
}
void clamp
