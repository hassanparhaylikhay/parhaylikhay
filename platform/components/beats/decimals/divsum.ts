/**
 * Short division in the place value table: the number under a bracket, the
 * divisor to its left, the answer written over it one digit at a time from
 * the left. In each column: how many times does the divisor fit into what
 * is there (the digit, with what was left over from the column before)?
 * What is left over now is written small before the next digit. The
 * answer's point sits straight over the number's.
 */

import { type Scene, table, digitsOf, say, startInput } from "./scene"

export interface DivOpts {
  then?: (S: Scene) => void
  /** zeros added after the point to keep going (3 becomes 3.000): they breathe */
  zeros?: number[]
}

/** Set up `num ÷ d` as a short division, its leftmost column lit. */
export function startDiv(S: Scene, num: string, d: number, o: DivOpts = {}) {
  const dg = digitsOf(num)
  const ks = Object.keys(dg).map(Number).sort((a, b) => a - b)
  table(S, ks, [{ id: "a", digits: dg }], { pulse: (o.zeros ?? []).map(k => `a:${k}`) })
  const digits: Record<number, number> = Object.fromEntries(ks.map(k => [k, Number(dg[k])]))
  S.table!.div = { d, digits, ans: {}, at: ks[0], last: ks[ks.length - 1], rem: {}, wrongAt: -9 }
  startInput(S, { kind: "cols", answer: Number(num) / d, typed: divTyping(num, d) })
  S.colKey = (S2, key) => typeDiv(S2, key, o)
}

/** What a column of a short division wants: the digit, and what is left over. */
export function divWant(S: Scene): { q: number; r: number; value: number } | null {
  const dv = S.table?.div
  if (!dv || dv.at === null) return null
  const value = (dv.rem[dv.at] ?? 0) * 10 + (dv.digits[dv.at] ?? 0)
  return { q: Math.floor(value / dv.d), r: value % dv.d, value }
}

function typeDiv(S: Scene, key: string, o: DivOpts) {
  const dv = S.table?.div, inp = S.input
  if (!dv || !inp || dv.at === null || !/^\d$/.test(key)) return
  const w = divWant(S)!
  if (Number(key) !== w.q) {
    inp.tries++
    inp.wrongAt = S.time
    dv.wrongAt = S.time
    say(S, w.value < dv.d ? `$${dv.d}$ doesn't fit into $${w.value}$, so write $0$ here.` : `How many $${dv.d}$s fit into $${w.value}$?`, "wrong", 4.4)
    return
  }
  const k = dv.at
  dv.ans[k] = key
  S.note = null
  const next = Object.keys(dv.digits).map(Number).sort((a, b) => a - b).find(x => x > k)
  if (w.r && next !== undefined) dv.rem[next] = w.r
  if (next === undefined) {
    dv.at = null
    inp.state = "right"
    S.touched = "eq"
    S.flashGood = 1
    o.then?.(S)
    return
  }
  dv.at = next
}

/** The digits a test types to work a short division through. */
export function divTyping(num: string, d: number): string {
  const dg = digitsOf(num)
  const ks = Object.keys(dg).map(Number).sort((a, b) => a - b)
  const out: string[] = []
  let rem = 0
  for (const k of ks) {
    const v = rem * 10 + Number(dg[k])
    out.push(String(Math.floor(v / d)))
    rem = v % d
  }
  return out.join(" ")
}
