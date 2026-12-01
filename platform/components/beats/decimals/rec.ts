/**
 * Recurring decimals in the place value table. A number like 0.1444… is
 * written along a row that runs to the right edge, fading, with "…" after
 * it. A copy of it lifts off and slides left a column at a time (× 10
 * each); lines join the two rows' digits after the point, green where they
 * match and pink where they don't; once they match, taking the bottom from
 * the top strikes the matching columns out one after another, faster and
 * faster, leaving only what is in front of them.
 */

import { type Scene, type TRow, PINK, table, later, clamp } from "./scene"

/** x = whole.pre(rep repeating): 0.1444… is { whole: "0", pre: "1", rep: "4" }. */
export interface RecQ { whole: string; pre: string; rep: string }

/** The columns: tens to the seventh place. */
export const REC_COLS = [-1, 0, 1, 2, 3, 4, 5, 6, 7]

/** The letter x, pink (the unknown). */
export const X = `{\\color{${PINK}}x}`
/** What a copy slid `shift` places is: x, 10x, 100x. */
export const tagOf = (shift: number) => (shift === 0 ? X : `${10 ** shift}${X}`)

/** The digit of the number at place j (0 the ones, 1 the tenths), going on for ever. */
export function digitAt(q: RecQ, j: number): string | undefined {
  if (j <= 0) {
    const i = q.whole.length - 1 + j
    return i >= 0 ? q.whole[i] : undefined
  }
  if (j <= q.pre.length) return q.pre[j - 1]
  return q.rep[(j - q.pre.length - 1) % q.rep.length]
}

/**
 * The number as a table row, `shift` places to the left (× 10 each), across
 * the columns, each digit keyed by its own place in the number so it glides.
 * Zeros in front of the ones fall away.
 */
export function recRow(id: string, q: RecQ, shift: number): TRow {
  const digits: Record<number, string> = {}, keys: Record<number, string> = {}
  let lead = true
  for (const k of REC_COLS) {
    const j = k + shift
    const d = digitAt(q, j)
    if (d === undefined) continue
    if (lead && k < 0 && d === "0") continue
    lead = false
    digits[k] = d
    keys[k] = `d${j}`
  }
  return { id, digits, keys }
}

/** The number written out, slid `shift` places: "4.444" for 0.4̇ slid one place (to `places` after the point). */
export function recText(q: RecQ, shift: number, places = 4): string {
  let w = ""
  for (let j = -(q.whole.length - 1); j <= shift; j++) w += digitAt(q, j) ?? ""
  w = w.replace(/^0+(?=\d)/, "")
  let f = ""
  for (let j = shift + 1; j <= shift + places; j++) f += digitAt(q, j)
  return `${w}.${f}`
}

/**
 * From which place after the point every digit of the two rows matches, to
 * the end (null: they don't match at the end, so they never line up).
 */
export function lineFrom(a: TRow, b: TRow): number | null {
  let from: number | null = null
  for (let k = REC_COLS[REC_COLS.length - 1]; k >= 1; k--) {
    if (a.digits[k] === undefined || a.digits[k] !== b.digits[k]) break
    from = k
  }
  return from
}

export interface RecOpts {
  /** a copy over x, slid this many places (none: x alone) */
  copy?: number
  /** say which row is which (10x, x) */
  tags?: boolean
  /** a tag that breathes */
  tagPulse?: string[]
  /** lines between the rows' digits ("pulse": breathing) */
  links?: boolean | "pulse"
  /** take the bottom from the top: a minus, a rule and the answer row */
  minus?: boolean
  /** what is left (its digits show in the answer row): "4", "1.3" */
  diff?: string
  /** how many columns are struck out (all of them: Infinity) */
  struck?: number
  /** the answer row's tag (9x) */
  ansTag?: string
  /** the x row's digits breathe from this place on */
  pulseFrom?: number
}

/** The table for a recurring decimal: x, and a copy of it slid along. */
export function recBoard(S: Scene, q: RecQ, o: RecOpts = {}) {
  const a = recRow("a", q, 0)
  const rows = o.copy !== undefined ? [recRow("b", q, o.copy), a] : [a]
  const pulse = o.pulseFrom !== undefined ? REC_COLS.filter(k => k >= o.pulseFrom!).map(k => `a:${k}`) : []
  const T = table(S, REC_COLS, rows, { pulse })
  T.head = false
  T.fade = 3
  T.dots = rows.map(r => r.id)
  if (o.tags) {
    T.tags = { a: X }
    if (o.copy !== undefined) T.tags.b = tagOf(o.copy)
    if (o.ansTag) T.tags.ans = o.ansTag
    T.tagPulse = o.tagPulse
  }
  const from = rows.length === 2 ? lineFrom(rows[0], rows[1]) : null
  if (o.links && o.copy) T.links = { from: from ?? 1, pulse: o.links === "pulse" }
  if (o.minus) {
    const last = REC_COLS[REC_COLS.length - 1]
    const ans: Record<number, string> = {}
    const faint: number[] = []
    const st = from ?? 1
    const struck = o.struck ?? 0
    if (o.diff) {
      const [w, f = ""] = o.diff.split(".")
      for (let i = 0; i < w.length; i++) ans[-(w.length - 1 - i)] = w[i]
      for (let i = 0; i < f.length; i++) ans[i + 1] = f[i]
      // zeros under the struck columns
      for (let k = st; k <= last && k < st + Math.floor(struck + 1e-6); k++) if (ans[k] === undefined) { ans[k] = "0"; faint.push(k) }
    }
    T.rec = { ans, faint }
    if (o.diff && struck >= last - st + 1) T.dots = [...T.dots, "ans"]
    if (struck > 0) T.struck = { from: st, n: struck }
  }
  return T
}

/**
 * Strike out the matching columns one after another, faster and faster,
 * zeros appearing under them, then "…".
 */
export function strikeAll(S: Scene, q: RecQ, o: RecOpts, dur = 2.6, wait = 0.5) {
  const cols = REC_COLS.filter(k => k >= 1).length
  S.acts.push({ dur: wait }, {
    dur,
    run: (S2, _e, t) => recBoard(S2, q, { ...o, struck: clamp(Math.pow(t, 1.7) * (cols + 0.01), 0, cols) }),
    end: S2 => recBoard(S2, q, { ...o, struck: Infinity }),
  })
}

/**
 * The copy appears by lifting off x: the x row moves down and the copy's
 * digits start where x's were.
 */
export function liftCopy(S: Scene, q: RecQ, o: RecOpts, at = 0.6) {
  recBoard(S, q, { ...o, copy: undefined })
  later(S, at, S2 => {
    const before: Record<string, [number, number]> = {}
    for (const [key, p] of Object.entries(S2.labD)) if (key.startsWith("T-a-")) before[key] = p
    recBoard(S2, q, o)
    for (const [key, p] of Object.entries(before)) S2.labD[`T-b-${key.slice(4)}`] = [p[0], p[1]]
    if (S2.labD["TG-a"]) S2.labD["TG-b"] = [...S2.labD["TG-a"]]
  })
}
