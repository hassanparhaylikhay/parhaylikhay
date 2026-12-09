/**
 * Short division, written as on an exam page: the number under a bracket, the
 * divisor to its left, the answer written over it one digit at a time from
 * the left. In each column: how many times does the divisor fit into what
 * is there (the digit, with what was left over from the column before)?
 * What is left over now is written small before the next digit. Once the
 * ones are written, the answer's point rises straight up over the number's.
 */

import { type Scene, table, digitsOf, say, startInput, resetBeat } from "./scene"

export interface DivOpts {
  then?: (S: Scene) => void
  /** zeros added after the point to keep going (3 becomes 3.000): they breathe */
  zeros?: number[]
  /** the student works only up to this place (the rest is there for the division to run on by itself later) */
  stopAt?: number
}

/** Set up `num ÷ d` as a short division, its leftmost column lit. */
export function startDiv(S: Scene, num: string, d: number, o: DivOpts = {}) {
  const dg = digitsOf(num)
  const ks = Object.keys(dg).map(Number).sort((a, b) => a - b)
  table(S, ks, [{ id: "a", digits: dg }], { pulse: (o.zeros ?? []).map(k => `a:${k}`), paper: true })
  const digits: Record<number, number> = Object.fromEntries(ks.map(k => [k, Number(dg[k])]))
  const last = o.stopAt ?? ks[ks.length - 1]
  S.table!.div = { d, digits, ans: {}, at: ks[0], last, rem: {}, wrongAt: -9, ptT: null }
  startInput(S, { kind: "cols", answer: Number(num) / d, typed: divTyping(num, d, last) })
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
  dv.okAt = { k, t: S.time }
  S.note = null
  // the ones are written: the point goes straight up
  if (k === 0) dv.ptT = S.time
  // what is left over is written before the next digit (even past where the student stops)
  const nx = Object.keys(dv.digits).map(Number).sort((a, b) => a - b).find(x => x > k)
  if (w.r && nx !== undefined) {
    dv.rem[nx] = w.r
    // the first time something is left over, say where it goes
    if (!S.got.has("remNote")) {
      S.got.add("remNote")
      const times = w.q === 1 ? "once" : w.q === 2 ? "twice" : `$${w.q}$ times`
      say(S, w.q === 0
        ? `$${dv.d}$ doesn't go into $${w.value}$, so write $0$. The $${w.value}$ goes in front of the next digit.`
        : `$${dv.d}$ goes into $${w.value}$ ${times}, with $${w.r}$ left over. The $${w.r}$ goes in front of the next digit.`, "calm", 6)
    }
  }
  const next = nx !== undefined && nx <= dv.last ? nx : undefined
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

/** The digits a test types to work a short division through (up to place `upto`). */
export function divTyping(num: string, d: number, upto = Infinity): string {
  const dg = digitsOf(num)
  const ks = Object.keys(dg).map(Number).sort((a, b) => a - b).filter(k => k <= upto)
  const out: string[] = []
  let rem = 0
  for (const k of ks) {
    const v = rem * 10 + Number(dg[k])
    out.push(String(Math.floor(v / d)))
    rem = v % d
  }
  return out.join(" ")
}

/** The division worked up to place `upto`: the answer's digits so far, and what is left over before each next digit. */
export function workTo(S: Scene, upto: number) {
  const dv = S.table?.div
  if (!dv) return
  const ks = Object.keys(dv.digits).map(Number).sort((a, b) => a - b)
  dv.ans = {}
  dv.rem = {}
  // past the ones, the answer has its point (rising now if this is the ones)
  if (upto >= 0 && dv.ptT === null) dv.ptT = upto === 0 ? S.time : -9
  if (upto < 0) dv.ptT = null
  let r = 0
  for (const k of ks) {
    if (k > upto) break
    const v = r * 10 + dv.digits[k]
    dv.ans[k] = String(Math.floor(v / dv.d))
    r = v % dv.d
    const nx = ks.find(x => x > k)
    if (r && nx !== undefined) dv.rem[nx] = r
  }
}

/**
 * The division runs on by itself, a column every `per` seconds, from place
 * `from` to place `to`. `each` runs after each column (to light a box).
 */
export function runDiv(S: Scene, from: number, to: number, o: { per?: number; wait?: number; each?: (S: Scene, k: number) => void; then?: (S: Scene) => void } = {}) {
  const per = o.per ?? 1.0
  S.acts.push({ dur: o.wait ?? 0.5 })
  for (let k = from; k <= to; k++) {
    S.acts.push({ dur: per, begin: S2 => { workTo(S2, k); const dv = S2.table?.div; if (dv) { dv.at = null; dv.last = Math.max(dv.last, k) } o.each?.(S2, k) } })
  }
  if (o.then) S.acts.push({ dur: 0.01, end: S2 => o.then?.(S2) })
}

/** What is left over before each place, for a number divided by d: rem[k] is carried into place k. */
export function remsOf(num: string, d: number): Record<number, number> {
  const dg = digitsOf(num)
  const ks = Object.keys(dg).map(Number).sort((a, b) => a - b)
  const out: Record<number, number> = {}
  let r = 0
  for (const k of ks) {
    r = (r * 10 + Number(dg[k])) % d
    const nx = ks.find(x => x > k)
    if (nx !== undefined) out[nx] = r
  }
  return out
}

/**
 * A division shown already worked up to `upto` (nothing to type): `rings`
 * ring remainders, `lit` answer digits breathe, and one that goes on for
 * ever (`more`) fades out to the right with "…" (`fade` alone: fading,
 * without the "…" yet).
 */
export function divShown(S: Scene, num: string, d: number, upto: number, o: { rings?: number[]; lit?: number[]; more?: boolean; fade?: boolean } = {}) {
  resetBeat(S)
  startDiv(S, num, d)
  S.input = null
  S.colKey = null
  workTo(S, upto)
  const T = S.table!, dv = T.div!
  dv.at = null
  // no empty answer boxes ahead of what has been worked
  dv.last = upto
  dv.rings = o.rings
  dv.lit = o.lit
  T.fade = (o.fade ?? o.more) ? 2 : 0
  if (o.more) T.dots = ["a", "ans"]
  return dv
}
