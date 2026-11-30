/**
 * Column sums for adding and taking away decimals, worked in the place
 * value table one column at a time from the right.
 *
 * The two numbers are lined up by their points; a missing place is filled
 * with a 0 (it breathes, so the student sees it was put in). The student
 * types one digit for the column that is lit, then the next column to the
 * left lights. Adding: a column that makes 10 or more writes its last digit
 * and carries 1, and ten of that column's pieces join into one and move
 * left. Taking away: a column without enough asks the student to tap the
 * digit to its left, which swaps one of its pieces for ten (struck out and
 * rewritten), and the piece moves right and breaks into ten.
 */

import {
  type Scene, type ColSum, table, digitsOf, say, startInput, fix, placesOf,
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
  /** fill the missing places with zeros (they breathe); false keeps the numbers as written, lined up by their points */
  zeros?: boolean
}

/**
 * Set up a column sum in the table: `a` over `b`, lined up by their
 * points, and the answer row waiting under the rule, its right-hand column
 * lit.
 */
export function startSum(S: Scene, op: "+" | "−", a: string, b: string, o: SumOpts = {}) {
  const p = Math.max(placesIn(a), placesIn(b))
  const aP = o.zeros === false ? a : padTo(a, p), bP = o.zeros === false ? b : padTo(b, p)
  const ans = sumText(op, aP, bP, p)
  const places = new Set<number>()
  for (const s of [aP, bP, ans]) for (const k of Object.keys(digitsOf(s))) places.add(Number(k))
  const cols = [...places].sort((x, y) => x - y)
  table(S, cols, [{ id: "a", digits: digitsOf(aP) }, { id: "b", digits: digitsOf(bP) }])
  // the zeros put in to line the points up
  const zeros: string[] = []
  for (const [id, raw, padded] of [["a", a, aP], ["b", b, bP]] as const) for (let k = placesIn(raw) + 1; k <= placesIn(padded); k++) zeros.push(`${id}:${k}`)
  // the answer's leftmost place: a leading 0 is not written (07.7 is 7.7)
  const ansD = digitsOf(ans)
  const last = Math.min(...Object.keys(ansD).map(Number))
  S.table!.sum = {
    op, top: asDigits(aP), bot: asDigits(bP), topWas: digitsOf(aP), ans: {}, at: p, last,
    carry: {}, swapped: {}, wrongAt: -9, lend: null, fx: null, zeros,
  }
  startInput(S, { kind: "cols", answer: Number(ans), typed: colTyping(op, aP, bP) })
  S.colKey = (S2, key) => typeCol(S2, key, o)
  S.onCellTap = (S2, row, k) => { if (row === "a") swapAt(S2, k) }
}

/** The digit a column wants now, or null if it has not got enough (a take-away that needs a swap first). */
export function wantAt(sum: ColSum, k: number): { d: number; total: number } | null {
  const t = sum.top[k] ?? 0, b = sum.bot[k] ?? 0, c = sum.carry[k] ?? 0
  if (sum.op === "+") { const total = t + b + c; return { d: total % 10, total } }
  if (t < b) return null
  return { d: t - b, total: t - b }
}

function typeCol(S: Scene, key: string, o: SumOpts) {
  const T = S.table, sum = T?.sum, inp = S.input
  if (!sum || !inp || sum.at === null || !/^\d$/.test(key)) return
  const k = sum.at
  const w = wantAt(sum, k)
  if (!w) {
    // not enough to take away: the digit to the left must be swapped first
    inp.tries++
    sum.wrongAt = S.time
    sum.lend = k - 1
    say(S, `There isn't enough to take $${sum.bot[k] ?? 0}$ away. Tap the digit to the left to swap $1$ of it for $10$.`, "wrong", 5)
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
      say(S, w.total >= 10 ? `Add this column: $${parts}$. Write the last digit here, and carry the $1$.` : `Add this column: $${parts}$.`, "wrong", 5)
    } else say(S, `Take away in this column: $${t} - ${b}$.`, "wrong", 5)
    return
  }
  sum.ans[k] = key
  S.note = null
  if (sum.op === "+" && w.total >= 10) {
    sum.carry[k - 1] = (sum.carry[k - 1] ?? 0) + 1
    sum.fx = { from: k, to: k - 1, t0: S.time, kind: "carry" }
  }
  const next = k - 1
  // done once the answer's leftmost digit is written (and no carry is left over)
  if (next < sum.last && !(sum.carry[next] ?? 0)) {
    sum.at = null
    inp.state = "right"
    S.touched = "eq"
    S.flashGood = 1
    o.then?.(S)
    return
  }
  sum.at = next
  if (sum.op === "−") sum.lend = wantAt(sum, next) ? null : sum.lend
}

/** The student taps a top digit to swap one of its pieces for ten in the column to its right. */
function swapAt(S: Scene, j: number) {
  const sum = S.table?.sum
  if (!sum || sum.op !== "−" || sum.at === null) return
  const k = sum.at
  if (j >= k) return
  if (wantAt(sum, k)) { say(S, "This column has enough already.", "calm", 2.6); return }
  // only the column just left of one that needs ten can give
  const needs = (x: number) => (x === k ? !wantAt(sum, k) : (sum.top[x] ?? 0) === 0 && x < k)
  if (!needs(j + 1)) { say(S, "Tap the digit just to the left of the column that needs more.", "wrong", 3.6); sum.lend = k - 1; return }
  if ((sum.top[j] ?? 0) === 0) {
    say(S, "That column has $0$. Swap from the next column to the left first.", "wrong", 4)
    sum.lend = j - 1
    return
  }
  sum.top[j] = (sum.top[j] ?? 0) - 1
  sum.top[j + 1] = (sum.top[j + 1] ?? 0) + 10
  sum.swapped[j] = String(sum.top[j])
  sum.swapped[j + 1] = String(sum.top[j + 1])
  sum.fx = { from: j, to: j + 1, t0: S.time, kind: "swap" }
  sum.lend = wantAt(sum, k) ? null : j + 1 < k ? j + 1 : k - 1
  S.note = null
  if (wantAt(sum, k)) say(S, `Now there are enough. Take away: $${sum.top[k]} - ${sum.bot[k] ?? 0}$.`, "calm", 600)
}

/**
 * What a test types to work a sum through (digits, with "s<k>" for a swap
 * tap on place k), worked out the way a student would.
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
      // swap from the left, through any zeros
      let j = k - 1
      while ((top[j] ?? 0) === 0) j--
      for (let x = j; x < k; x++) { out.push(`s${x}`); top[x] = (top[x] ?? 0) - 1; top[x + 1] = (top[x + 1] ?? 0) + 10 }
    }
    out.push(String((top[k] ?? 0) - (bot[k] ?? 0)))
  }
  if (op === "+" && carry) out.push("1")
  return out.join(" ")
}
void placesOf
