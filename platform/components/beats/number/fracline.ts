/**
 * How a fraction is typed in a line of algebra.
 *
 * ÷ draws the line: the term before the cursor goes on top of it, and the
 * cursor goes under it. Whatever is typed next stays under the line until the
 * student comes out (÷ again, the right arrow, a tap beside the fraction, an
 * equals sign). With nothing before it, ÷ gives an empty fraction, and the
 * cursor starts on the top. While the bottom is still empty, ÷ again takes all
 * of the sum onto the top (5x + 7/□ becomes (5x + 7)/□), and once more gives
 * it back.
 *
 * While it is being typed, a fraction is held between marks of its own,
 * ⟮top⟯÷⟮bottom⟯, so there is never a doubt about what is under the line, and
 * a bracket the student types is always theirs (`loosen`). Everything that
 * reads an answer gets it as it has always been written, with brackets only
 * where they are needed: 10y²÷(15y) (`flat`).
 *
 * Text only: nothing here knows about the screen.
 */

/** The marks round the top and the bottom of a fraction being typed. */
export const FO = "⟮"
export const FC = "⟯"
/** Between the top and the bottom. The cursor steps over it in one go. */
const BAR = `${FC}÷${FO}`

/** sin, cos, tan and their inverses are one character each in a line, and a bracket always follows: sin(40) is ⓢ(40). */
export const FN: Record<string, string> = { sin: "ⓢ", cos: "ⓒ", tan: "ⓣ", "sin⁻¹": "Ⓢ", "cos⁻¹": "Ⓒ", "tan⁻¹": "Ⓣ" }
/** How each of them is written. */
export const FN_TEX: Record<string, string> = { "ⓢ": "\\sin", "ⓒ": "\\cos", "ⓣ": "\\tan", "Ⓢ": "\\sin^{-1}", "Ⓒ": "\\cos^{-1}", "Ⓣ": "\\tan^{-1}" }
/** A line written with their names, as it is held: 12×sin⁻¹(…). */
export const fnLine = (v: string) => v.replace(/(sin|cos|tan)(⁻¹)?(?=\()/g, m => FN[m])

/** What a bracket belongs to, with no brackets of its own needed: a root, or a sin. */
export const HEADS = "√∛ⓢⓒⓣⓈⒸⓉ"

/** A line and the cursor in it (`at` is a place between two characters: 0 is the start). */
export interface Spot { v: string; at: number }

const REL = /[=<>≤≥∨]/
/** A line can stop, or go on with a sign, after one of these. */
export const DONE = /[\dπa-zA-Z)²³}⟯%]$/

/** Is a power still open (xⁿ pressed, not yet closed)? */
export const powerOpen = (v: string) => (v.match(/\^\{/g) ?? []).length > (v.match(/\}/g) ?? []).length
/** Brackets opened and not closed. */
export const openBr = (v: string) => Math.max(0, (v.match(/\(/g) ?? []).length - (v.match(/\)/g) ?? []).length)
/** What is still open at the end of a part, closed: a power, then brackets (a root's too). */
const closers = (v: string) => `${powerOpen(v) ? "}" : ""}${")".repeat(openBr(v))}`

// ── where the cursor is ──────────────────────────────────────────────────

/** The top or the bottom of a fraction: from just after its ⟮ to just before its ⟯. `a`, `b`: the whole fraction, marks and all. */
export interface Part { from: number; to: number; where: "top" | "bottom"; a: number; b: number }

const matchFrom = (v: string, open: number) => { let d = 0; for (let i = open; i < v.length; i++) { if (v[i] === FO) d++; else if (v[i] === FC && --d === 0) return i } return v.length }
const matchBack = (v: string, close: number) => { let d = 0; for (let i = close; i >= 0; i--) { if (v[i] === FC) d++; else if (v[i] === FO && --d === 0) return i } return 0 }

/** The top or the bottom that the cursor is in (null: it is in neither). */
export function partAt(v: string, at: number): Part | null {
  let d = 0
  for (let i = at - 1; i >= 0; i--) {
    if (v[i] === FC) d++
    else if (v[i] === FO) {
      if (d > 0) { d--; continue }
      const to = matchFrom(v, i)
      return v[i - 1] === "÷" ? { from: i + 1, to, where: "bottom", a: matchBack(v, i - 2), b: to + 1 } : { from: i + 1, to, where: "top", a: i, b: matchFrom(v, to + 2) + 1 }
    }
  }
  return null
}
/** The bottom of the same fraction, and its top. */
export const lowOf = (p: Part): Part => ({ from: p.to + BAR.length, to: p.b - 1, where: "bottom", a: p.a, b: p.b })
export const topOf = (p: Part): Part => ({ from: p.a + 1, to: p.from - BAR.length, where: "top", a: p.a, b: p.b })

/** The places the cursor stops: after each character, but ^{ and √( and ⟯÷⟮ are one step each. */
export function stops(v: string): number[] {
  const out = [0]
  for (let i = 0; i < v.length;) {
    i += v.startsWith(BAR, i) ? BAR.length : v.startsWith("^{", i) || (HEADS.includes(v[i]) && v[i + 1] === "(") ? 2 : 1
    out.push(i)
  }
  return out
}

/** The first place that still has to be filled: a top, a bottom, a power or a root with nothing in it (−1: there is none). */
export function holeAt(v: string): number {
  const m = /⟮⟯|\^\{\}|[√∛ⓢⓒⓣⓈⒸⓉ]\(\)/.exec(v)
  return m ? m.index + (m[0] === FO + FC ? 1 : 2) : -1
}

/** Every top and bottom that the cursor is not in, with nothing left open in it. */
export function settled(s: Spot): Spot {
  let { v, at } = s
  for (let i = v.length - 1; i >= 0; i--) {
    if (v[i] !== FO) continue
    const to = matchFrom(v, i)
    if (at > i && at <= to) continue
    // (a fraction inside it has been closed already)
    const add = closers(v.slice(i + 1, to))
    if (!add) continue
    v = v.slice(0, to) + add + v.slice(to)
    if (at > to) at += add.length
  }
  return { v, at }
}

/** Out of the fraction the cursor is in, to its right. What was left open in it is closed. */
export function comeOut(s: Spot): Spot {
  const p = partAt(s.v, s.at)
  if (!p) return s
  const add = closers(s.v.slice(p.from, p.to))
  return settled({ v: s.v.slice(0, p.to) + add + s.v.slice(p.to), at: p.b + add.length })
}

// ── reading a line back from the cursor ──────────────────────────────────

const shuts = (c: string) => c === ")" || c === "}" || c === FC
const opens = (c: string) => c === "(" || c === "{" || c === FO

/** Where the region that ends at the cursor starts: after the bracket, the root, the = or the mark that opens it. */
function regionFrom(v: string, at: number): number {
  let d = 0
  for (let i = at - 1; i >= 0; i--) {
    if (shuts(v[i])) d++
    else if (opens(v[i])) { if (d-- === 0) return i + 1 }
    else if (d === 0 && REL.test(v[i])) return i + 1
  }
  return 0
}
/** Is the sign at `i` one that joins two terms, or stands in front of the first (and not −4 in 3 × −4)? */
const joins = (v: string, i: number) => /[+−±]/.test(v[i]) && !/[×÷]/.test(v[i - 1] ?? "")
/** Where the term just before the cursor starts. A sign before it is not part of it, and nor is a fraction. */
function termFrom(v: string, from: number, at: number): number {
  let d = 0
  for (let i = at - 1; i >= from; i--) {
    if (d === 0 && v[i] === FC) return v[i + 1] === "×" ? i + 2 : i + 1
    if (shuts(v[i])) d++
    else if (opens(v[i])) d--
    else if (d === 0 && joins(v, i)) return i + 1
  }
  return from
}
/** What one pair of brackets round all of it holds (null: there is no such pair). */
function inside(t: string): string | null {
  if (t[0] !== "(" || t[t.length - 1] !== ")") return null
  let d = 0
  for (let i = 0; i < t.length; i++) if (t[i] === "(") d++; else if (t[i] === ")" && --d === 0 && i < t.length - 1) return null
  return t.slice(1, -1)
}
/** Where the sign of a sum's last term is (−1: it is one term). */
function lastSign(t: string): number {
  let d = 0
  for (let i = t.length - 1; i > 0; i--) {
    if (shuts(t[i])) d++
    else if (opens(t[i])) d--
    else if (d === 0 && joins(t, i)) return i
  }
  return -1
}
const isSum = (t: string) => lastSign(t) > 0

// ── the ÷ key ────────────────────────────────────────────────────────────

/**
 * The ÷ key. On the top it goes down to the bottom; on the bottom it comes out
 * of the fraction; right after a fraction it goes back into the bottom. Else a
 * line is drawn under the term before the cursor (`all`: under all of the sum),
 * or an empty fraction is put in where there is no term. Null: nothing to do.
 */
export function divide(s: Spot, all = false): Spot | null {
  const { v, at } = s, p = partAt(v, at)
  if (p?.where === "top") {
    const add = closers(v.slice(p.from, p.to))
    return { v: v.slice(0, p.to) + add + v.slice(p.to), at: lowOf(p).to + add.length }
  }
  // (after an open bracket on the bottom, a number gets its own line: k over (1/3))
  const own = p && /\([\dπa-zA-Z.]+$/.exec(v.slice(p.from, at))
  if (p && !own) return p.to > p.from ? comeOut(s) : regrow(v, p)
  if (v[at - 1] === FC) return { v, at: at - 1 }
  if (v[at - 1] === ".") return null
  const from = regionFrom(v, at), region = v.slice(from, at)
  const start = all && DONE.test(region) && isSum(region) && !region.includes(FC) ? from : termFrom(v, from, at), t = v.slice(start, at)
  if (!DONE.test(t)) return { v: v.slice(0, at) + FO + BAR + FC + v.slice(at), at: at + 1 }
  const head = v.slice(0, start) + FO + (inside(t) ?? t) + BAR
  return { v: head + FC + v.slice(at), at: head.length }
}
/** ÷ under an empty line: the top takes all of the sum before it, or gives it back. */
function regrow(v: string, low: Part): Spot | null {
  const up = topOf(low), top = v.slice(up.from, up.to), from = regionFrom(v, up.a), before = v.slice(from, up.a), rest = v.slice(low.b)
  const put = (pre: string, on: string): Spot => { const head = v.slice(0, from) + pre + FO + on + BAR; return { v: head + FC + rest, at: head.length } }
  if (/[+−±]$/.test(before) && !before.includes(FC)) return put("", before + (isSum(top) && before.endsWith("−") ? `(${top})` : top))
  const cut = isSum(top) ? lastSign(top) : top[0] === "−" ? 0 : -1
  return cut < 0 ? null : put(before + top.slice(0, cut + 1), top.slice(cut + 1))
}
/** A line has just been drawn under the last term of a sum: ÷ again would take the rest of it onto the top. */
export function canGrow(s: Spot): boolean {
  const p = partAt(s.v, s.at)
  if (p?.where !== "bottom" || p.to > p.from) return false
  const before = s.v.slice(regionFrom(s.v, p.a), p.a)
  return /[\dπa-zA-Z)²³}][+−±]$/.test(before) && !before.includes(FC)
}

// ── the delete key ───────────────────────────────────────────────────────

/**
 * Delete at one of a fraction's own marks (null: it is not at one). An empty
 * bottom goes with its line, and the top is left as it was; else the cursor
 * only steps over the mark, as it does at the edge of a power.
 */
export function rubMark(s: Spot): Spot | null {
  const { v, at } = s
  if (v[at - 1] === FC) return { v, at: at - 1 }
  if (v[at - 1] !== FO) return null
  const p = partAt(v, at)!, up = p.where === "top" ? p : topOf(p), low = p.where === "top" ? lowOf(p) : p
  if (p.to > p.from) return { v, at: p.where === "top" ? p.a : up.to }
  const left = v.slice(up.from, up.to) + v.slice(low.from, low.to)
  // (a sum keeps to itself, in brackets, where it would run into what is beside it)
  const own = isSum(left) && (/[−×\dπa-zA-Z)²³}⟯]/.test(v[p.a - 1] ?? "") || /[×\dπa-zA-Z(√∛ⓢⓒⓣⓈⒸⓉ²³^⟮]/.test(v[p.b] ?? "")) ? `(${left})` : left
  return { v: v.slice(0, p.a) + own + v.slice(p.b), at: p.where === "top" ? p.a : p.a + own.length }
}

/** A power on a whole fraction needs brackets round it: (3/4)². The line with them in it (null: no fraction ends at the cursor). */
export function bracketed(s: Spot): Spot | null {
  if (s.v[s.at - 1] !== FC) return null
  const p = partAt(s.v, s.at - 1)!
  return { v: `${s.v.slice(0, p.a)}(${s.v.slice(p.a, p.b)})${s.v.slice(p.b)}`, at: s.at + 2 }
}

// ── the way it is typed, from the way it is written ──────────────────────

/** A line, and where each place in the old one went. */
export interface Moved { v: string; map: number[] }
const unmoved = (v: string): Moved => ({ v, map: Array.from({ length: v.length + 1 }, (_, i) => i) })

/**
 * A line as it is typed: every ÷ gets its marks (one in a power stays as it
 * is). What was on its top and its bottom stays there: 10y²÷(15y) is
 * ⟮10y²⟯÷⟮15y⟯, and 3÷4x is ⟮3⟯÷⟮4⟯x.
 */
export function loosen(v: string): Moved {
  if (!v.includes("÷")) return unmoved(v)
  // read as the board reads it: the top is all of the term so far, the bottom is one factor
  const bars: { a: number; k: number; b: number }[] = []
  let i = 0
  const primary = () => {
    const c = v[i] ?? ""
    if (c && HEADS.includes(c)) { i++; primary(); return }
    if (c === "(" || c === FO) {
      i++
      line(c === "(" ? ")" : FC)
      if (v[i] === (c === "(" ? ")" : FC)) i++
      if (c === FO && v.startsWith(`÷${FO}`, i)) { i += 2; line(FC); if (v[i] === FC) i++ }
      return
    }
    if (/\d/.test(c)) { while (/[\d.%]/.test(v[i] ?? "")) i++; return }
    if (/[πa-zA-Z]/.test(c)) i++
  }
  const factor = () => {
    while (v[i] === "−") i++
    primary()
    for (;;) {
      if (v[i] === "²" || v[i] === "³") i++
      else if (v.startsWith("^{", i)) { const e = v.indexOf("}", i); i = e < 0 ? v.length : e + 1 }
      else return
    }
  }
  const term = () => {
    let a = i, split = false
    if (v[i] !== "÷") factor()
    for (;;) {
      const c = v[i] ?? ""
      if (c === "÷") { const k = i++; factor(); bars.push({ a, k, b: i }); split = true }
      else if (c === "×") { i++; if (split) { a = i; split = false } factor() }
      else if (c && /[\dπa-zA-Z(√∛ⓢⓒⓣⓈⒸⓉ⟮]/.test(c)) factor()
      else return
    }
  }
  function line(end: string) {
    while (i < v.length && v[i] !== end) { const was = i; if (/[+−±=<>≤≥∨]/.test(v[i])) i++; else term(); if (i === was) i++ }
  }
  line("")
  if (!bars.length) return unmoved(v)
  const open: number[] = Array(v.length + 1).fill(0), close = [...open], hole = [...open], as: Record<number, string> = {}
  for (const { a, k, b } of bars) for (const [x, y] of [[a, k], [k + 1, b]]) {
    if (x === y) hole[x]++
    // (one pair of brackets round all of it does the marks' job)
    else if (inside(v.slice(x, y)) !== null && !as[x]) { as[x] = FO; as[y - 1] = FC }
    else { open[x]++; close[y]++ }
  }
  let out = ""
  const map: number[] = []
  for (let p = 0; p <= v.length; p++) {
    // a place at the end of a top or a bottom is in it, and so is one at its start
    const was = out.length
    out += FC.repeat(close[p])
    map.push(hole[p] ? out.length + 1 : open[p] ? out.length + open[p] : was)
    out += (FO + FC).repeat(hole[p]) + FO.repeat(open[p])
    if (p < v.length) out += as[p] ?? v[p]
  }
  // (a place between a mark and the ÷ is not one the cursor stops at)
  const at = stops(out)
  return { v: out, map: map.map(m => (at.includes(m) ? m : out[m - 1] === FC ? Math.max(...at.filter(x => x < m)) : Math.min(...at.filter(x => x > m)))) }
}

// ── the way it is written, from the way it is typed ──────────────────────

/** One factor and nothing else (a number, a letter, a root or a bracket, with its power): under a line it needs no brackets. */
function oneFactor(t: string): boolean {
  let i = 0
  while (t[i] && HEADS.includes(t[i])) i++
  if (t[i] === "(") {
    let d = 0
    for (; i < t.length; i++) if (t[i] === "(") d++; else if (t[i] === ")" && --d === 0) { i++; break }
  } else if (/\d/.test(t[i] ?? "")) { while (/[\d.%]/.test(t[i] ?? "")) i++ } else if (/[πa-zA-Z]/.test(t[i] ?? "")) i++
  else return false
  for (;;) {
    if (t[i] === "²" || t[i] === "³") i++
    else if (t.startsWith("^{", i)) { const e = t.indexOf("}", i); i = e < 0 ? t.length : e + 1 }
    else return i === t.length
  }
}
/** Is there a ÷ in it that is not in a power or a bracket? */
function hasBar(t: string): boolean {
  let d = 0
  for (const c of t) if (shuts(c)) d--; else if (opens(c)) d++; else if (d === 0 && c === "÷") return true
  return false
}

/** The line as it is written along: the marks become brackets where they are needed, and go where they are not. */
export function tighten(v: string): Moved {
  if (!v.includes(FO)) return unmoved(v)
  const map: number[] = Array(v.length + 1).fill(-1)
  let out = ""
  /** A top or a bottom, in brackets if it needs them (its own, if the student typed some, do not count). */
  const part = (a0: number, b0: number, needs: (t: string) => boolean) => {
    let a = a0, b = b0, t = flat(v.slice(a, b))
    map[a] = out.length
    for (let u = inside(t); u !== null && v[a] === "("; u = inside(t)) { t = u; map[++a] = out.length; b-- }
    const br = t !== "" && needs(t)
    if (br) out += "("
    run(a, b)
    for (let k = b; k <= b0; k++) map[k] = out.length
    if (br) out += ")"
  }
  const run = (from: number, to: number) => {
    // what a ÷ written here would take with it as its top: nothing yet (a term has just started), or a fraction
    let none = true, split = false
    for (let i = from; i < to;) {
      map[i] = out.length
      const c = v[i]
      if (c !== FO) {
        out += c
        if (REL.test(c) || (/[+−±]/.test(c) && !/[×÷]/.test(v[i - 1] ?? ""))) { none = true; split = false }
        else if (c === "×") { if (split) none = true; split = false }
        else if (c === "(" || c === "{") {
          // a bracket or a power is a line of its own
          let d = 0, e = i
          for (; e < to; e++) if (opens(v[e])) d++; else if (shuts(v[e]) && --d === 0) break
          run(i + 1, e)
          i = e
          none = false
          continue
        } else none = false
        i++
        continue
      }
      const up = matchFrom(v, i), low = up + 2, end = matchFrom(v, low)
      // it would run into what is beside it: a number, a letter or a power of its own
      const all = !none || /[\d²³^]/.test(v[end + 1] ?? "")
      if (all) out += "("
      part(i + 1, up, t => isSum(t) || hasBar(t) || (t[0] === "−" && /[+−±×÷]/.test(v[i - 1] ?? "")))
      map[up + 1] = out.length
      out += "÷"
      map[low] = out.length
      part(low + 1, end, t => !oneFactor(t))
      if (all) out += ")"
      else split = true
      none = false
      i = end + 1
    }
    map[to] = out.length
  }
  run(0, v.length)
  return { v: out, map }
}
/** The line as it is written along. */
export function flat(v: string): string { return v.includes(FO) ? tighten(v).v : v }

// ── what may be under a line ─────────────────────────────────────────────

/**
 * What the bottoms in this question hold: `number` (y = −½x + 7: one number,
 * and anything else comes after the fraction), and if not, whether one holds a
 * sum, or a ×. A key that could not belong there comes out of the bottom first.
 */
export interface Under { number?: boolean; sum?: boolean; times?: boolean }

/** Read off the lines a question may be answered with. */
export function underOf(lines: (string | undefined)[]): Under {
  const out: Under = { sum: false, times: false }
  for (const l of lines) {
    const v = l ? loosen(l).v : ""
    for (let i = 1; i < v.length; i++) if (v[i] === FO && v[i - 1] === "÷") {
      const t = v.slice(i + 1, matchFrom(v, i))
      if (isSum(t)) out.sum = true
      if (t.includes("×")) out.times = true
    }
  }
  return out
}

/** Does this key come out of the bottom before it is typed? Only where it could not belong there. */
export function leaves(s: Spot, key: string, u: Under = { sum: true, times: true }): boolean {
  const p = partAt(s.v, s.at)
  if (p?.where !== "bottom" || s.at !== p.to) return false
  const t = s.v.slice(p.from, p.to)
  if (powerOpen(t) || openBr(t) || !DONE.test(t)) return false
  // (a bracket that was opened before the fraction: it closes round it)
  if (key === ")") return s.v[regionFrom(s.v, p.a) - 1] === "("
  if (u.number && /^[\d.]+$/.test(t)) return !/^[\d.]$/.test(key)
  if (key === "×") return !u.times
  // (or the student has put a bracket of their own round all of it: 3 ÷ (x − 4) + …)
  return (key === "+" || key === "−") && (!u.sum || inside(t) !== null)
}

// ── parts of a line taken out, and the keys that type one ────────────────

/**
 * Parts of a line (places in it as it is written, `flatLine`) taken out of it
 * as it is typed (`v`). A top or a bottom that loses all it had stays, to be
 * filled again. The cursor is left where the first part was.
 */
export function cutOut(flatLine: string, v: string, parts: [number, number][]): Spot {
  const typed = flat(v) === flatLine ? v : loosen(flatLine).v, { map } = tighten(typed), cuts = [...parts].sort((a, b) => b[0] - a[0])
  let out = typed, at = 0
  for (const [a, b] of cuts) {
    let x = map.lastIndexOf(a), y = map.indexOf(b)
    if (y < x) [x, y] = [map.indexOf(a), map.lastIndexOf(b)]
    // (its marks stay where they are)
    while (out[x] === FO && y > x + 1 && matchFrom(out, x) === y - 1) { x++; y-- }
    let d = 0, whole = x >= 0 && y >= x
    for (const c of out.slice(x, y)) if (c === FO) d++; else if (c === FC && --d < 0) whole = false
    if (!whole || d) {
      const w = cuts.reduce((u, [p, q]) => u.slice(0, p) + u.slice(q), flatLine), m = loosen(w)
      return { v: m.v, at: m.map[cuts[cuts.length - 1][0]] }
    }
    out = out.slice(0, x) + out.slice(y)
    at = x
  }
  return { v: out, at }
}

/** The keys that type a line, one after the other (÷ again comes out of a bottom that more follows). The tests type with these. */
export function keysOf(line: string): string {
  const { v } = loosen(line)
  let out = ""
  for (let i = 0; i < v.length; i++) {
    if (v[i] !== FO && v[i] !== FC) { out += v[i]; continue }
    const p = v[i] === FO ? partAt(v, i + 1)! : partAt(v, i)!
    if (p.where === "bottom") {
      // (a fraction on the bottom goes in brackets, and the closing one comes out of it)
      const own = hasBar(v.slice(p.from, p.to)), deep = v[i + 1] === FC || v[i + 1] === ")"
      if (own) out += v[i] === FO ? "(" : ")"
      if (v[i] === FC && i + 1 < v.length && !deep) out += "÷"
      continue
    }
    // (a sum, or a fraction, goes in brackets, so that ÷ takes all of it)
    const top = v.slice(p.from, p.to)
    if (isSum(top) || hasBar(top) || (top[0] === "−" && out !== "")) out += v[i] === FO ? "(" : ")"
  }
  return out
}
