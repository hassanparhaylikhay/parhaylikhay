/**
 * Typing a line of algebra: what each key does to the line, and to the cursor
 * in it. A line holds digits, the question's letters, signs, brackets, powers
 * (x², or x^{…} from the power key), roots (√(…) and ∛(…)) and fractions. A
 * letter after a number or a bracket multiplies it, as on paper. A fraction is
 * held between marks of its own while it is typed (fracline.ts), so what is
 * typed under a line stays under it until the student comes out.
 *
 * Text only: nothing here knows about the screen.
 */

import { type Spot, type Under, DONE, FC, FN, FO, bracketed, comeOut, divide, holeAt, leaves, lowOf, openBr, partAt, powerOpen, rubMark, settled, stops, topOf } from "./fracline"

/** The pad a line is typed on, and what may go in the line. */
export interface Pad {
  vars: string[]
  /** its extra keys: "x²", "x³", "xⁿ", "÷", "×", "±", "∨" (or), "sqrt", "cbrt", "π", "sin", "cos", "tan", "sin⁻¹", "cos⁻¹", "tan⁻¹" */
  ops?: string[]
  /** a whole line of working: only the keys its pad has, and signs that join two sides (`rels`; `two` of them: −3 ≤ 3x − 2 < 7) */
  line?: boolean
  rels?: string
  two?: boolean
  /** its = is there already */
  lead?: boolean
  /** the most characters */
  room: number
  /** what the bottoms in this question hold: a key that could not belong there comes out of the fraction first */
  under?: Under
  /** one fraction is asked for: ÷ takes all of a sum onto its top */
  onTop?: boolean
  /** the student went into this top or bottom themselves, so nothing leaves it until they do */
  stay?: boolean
}
export type Typed = Spot & { stay?: boolean }

const REL = /^[=<>≤≥]$/
/** Where the last = or < or "or" is (−1: there is none). */
const lastRel = (v: string) => v.search(/[=<>≤≥∨](?=[^=<>≤≥∨]*$)/)
/** A digit cannot follow one of these. */
const SHUT = /[πa-zA-Z)²³}⟯%]$/

/** The part the cursor is in (a top, a bottom, or all of the line): what is before the cursor in it, and after it. */
function around(s: Spot) {
  const p = partAt(s.v, s.at), from = p?.from ?? 0
  return { p, from, head: s.v.slice(from, s.at), tail: s.v.slice(s.at, p?.to ?? s.v.length) }
}
const put = (s: Spot, text: string): Spot => ({ v: s.v.slice(0, s.at) + text + s.v.slice(s.at), at: s.at + text.length })
/** Is there something in the top or the bottom that the cursor is in? */
const filled = (s: Spot) => { const p = partAt(s.v, s.at); return !!p && p.to > p.from }

/** A key typed at the cursor (null: it cannot go there, and nothing changes). */
export function keyIn(o: Pad, s0: Spot, key: string): Typed | null {
  if (key === "back") return rub(s0)
  if (key === "left" || key === "right" || key === "up" || key === "down") return move(s0, key)
  if (REL.test(key) || key === "∨") return join(o, s0, key)
  let s = s0, { p, from, head, tail } = around(s)
  const go = (to: Spot) => { s = to; ({ p, from, head, tail } = around(s)) }
  // the power key again comes back down (not from a power with nothing in it)
  if (key === "xⁿ" && o.ops?.includes("xⁿ") && powerOpen(head)) return /[{+−÷.]$/.test(head) && !tail.startsWith("}") ? null : down(s)
  if (key === "÷" && !powerOpen(head)) { const d = divide(s, o.onTop); return d && { ...d, stay: filled(d) } }
  if (p?.where === "bottom" && (key === ")" || !o.stay) && leaves(s, key, o.under)) go(comeOut(s))
  // a power on a fraction is on all of it
  if (/^x[²³ⁿ]$/.test(key) && s.v[s.at - 1] === FC && plain(o, ")", key) !== null) go(bracketed(s) ?? s)
  if (s.v.replace(/[⟮⟯]/g, "").length >= o.room && !(/^[+−]$/.test(key) && /[+−]$/.test(head))) return null
  const now = plain(o, head, key)
  if (now === null) return null
  // (in the middle of a line a power or a root comes closed: what is there already stays out of it)
  const shut = !tail || now.length < head.length ? "" : now === `${head}^{` ? "}" : /^[√∛ⓢⓒⓣⓈⒸⓉ]\($/.test(now.slice(head.length)) ? ")" : ""
  return { v: s.v.slice(0, from) + now + shut + s.v.slice(s.at), at: from + now.length }
}

/** = or < or "or": the line goes on after it, so it comes out of a fraction first, and closes what is still open. */
function join(o: Pad, s0: Spot, key: string): Typed | null {
  if (!o.line) return null
  let s = s0
  const last = s.v[s.at - 1] ?? "", or = s.v.includes("∨")
  if (key === "∨") { if (or || !o.ops?.includes("∨")) return null }
  else {
    if (o.lead) return null
    // < then = is ≤, as on a keyboard; another sign takes the place of the one just typed
    if (/[<>≤≥]/.test(last) && !(key === "=" && !o.rels?.includes("≤"))) {
      const now = key === "=" ? (last === "<" ? "≤" : last === ">" ? "≥" : last) : key
      if (o.rels?.includes(now)) return { v: s.v.slice(0, s.at - 1) + now + s.v.slice(s.at), at: s.at }
    }
    // one sign is enough for a line (two, where it may have them, or either side of an "or")
    if (!o.rels?.includes(key) || (s.v.match(/[=<>≤≥]/g) ?? []).length >= (or || o.two ? 2 : 1)) return null
  }
  for (let p = partAt(s.v, s.at); p; p = partAt(s.v, s.at)) {
    // a fraction with nothing on its top or its bottom has to be filled in first
    const h = holeAt(s.v.slice(p.a, p.b))
    if (h >= 0) return { v: s.v, at: p.a + h }
    if (!DONE.test(s.v.slice(p.from, p.to))) return null
    s = comeOut(s)
  }
  if (!DONE.test(s.v.slice(0, s.at))) return null
  if (powerOpen(s.v.slice(0, s.at))) s = down(s)
  return put(s, ")".repeat(openBr(s.v.slice(lastRel(s.v.slice(0, s.at)) + 1, s.at))) + key)
}

/** Down out of the power the cursor is in, to after it. */
function down(s: Spot): Spot {
  const { tail } = around(s)
  let d = 0
  for (let i = 0; i < tail.length; i++) if (tail[i] === "{") d++; else if (tail[i] === "}" && d-- === 0) return { v: s.v, at: s.at + i + 1 }
  return put(s, "}")
}

/** What a key makes of the text before the cursor, in the part it is in (null: it cannot go there). */
function plain(o: Pad, v: string, key: string): string | null {
  const last = v.slice(-1), has = (k: string) => !!o.ops?.includes(k)
  if (o.line) {
    if (key === "×") return has("×") && DONE.test(v) && !powerOpen(v) ? `${v}×` : null
    if (key === "±") return !has("±") || powerOpen(v) ? null : /[+−±]$/.test(v) ? `${v.slice(0, -1)}±` : last !== "." && !v.includes("±") ? `${v}±` : null
    if ((key === "x²" && !has("x²")) || (key === "xⁿ" && !has("xⁿ"))) return null
    if (key === "x³") return has("x³") && !powerOpen(v) && DONE.test(v) ? `${v}^{3}` : null
  }
  // a power (a pad with xⁿ): ÷ inside it makes a fraction power
  if (key === "xⁿ" && has("xⁿ")) return !powerOpen(v) && DONE.test(v) ? `${v}^{` : null
  if (powerOpen(v)) {
    const ex = v.slice(v.lastIndexOf("^{") + 2), le = ex.slice(-1)
    if (/^\d$/.test(key)) return /[πa-zA-Z]/.test(le) ? null : v + key
    if (o.vars.includes(key)) return le === "." ? null : v + key
    if (key === "−") return ex === "" || /[\dπa-zA-Z]/.test(le) ? v + key : null
    if (key === "+") return /[\dπa-zA-Z]/.test(le) ? v + key : null
    if (key === "÷") return /[\dπa-zA-Z]/.test(le) && !ex.includes("÷") ? v + key : null
    return key === "." && pointed(ex) ? `${v}.` : null
  }
  if (/^\d$/.test(key)) return SHUT.test(v) ? null : v + key
  if (o.vars.includes(key) || (key === "π" && has("π"))) return last === "." ? null : v + key
  if (FN[key]) return last === "." || !has(key) ? null : `${v}${FN[key]}(`
  if (key === "+" || key === "−") {
    if (DONE.test(v)) return v + key
    // a sign after a sign takes its place (to change + to −, type − after it); a + on a leading − takes the − away
    if (/[+−]/.test(last)) {
      const before = v.slice(0, -1)
      return !/(^|[(÷×=<>≤≥∨])$/.test(before) ? before + key : key === "+" ? before : null
    }
    return key === "−" && (v === "" || last === "(" || (o.line && /[=<>≤≥∨÷×±]/.test(last))) ? v + key : null
  }
  if (key === "(") return last === "." ? null : `${v}(`
  if (key === ")") return DONE.test(v) && openBr(o.line ? v.slice(lastRel(v) + 1) : v) > 0 ? `${v})` : null
  if (key === "x²" || key === "xⁿ") return (o.line ? /[\dπa-zA-Z)]$/ : /[πa-zA-Z)]$/).test(v) ? `${v}²` : null
  if (key === "sqrt" || key === "√") return last === "." || !(has("sqrt") || (key === "sqrt" && !o.line)) ? null : `${v}√(`
  if (key === "cbrt" || key === "∛") return last === "." || !has("cbrt") ? null : `${v}∛(`
  // (a pad for probabilities: 30%, and .3 is typed as 0.3)
  if (key === "%") return has("%") && /\d$/.test(v) ? `${v}%` : null
  if (key === "." && has("%") && !/[\d.)%⟯]$/.test(v)) return `${v}0.`
  return key === "." && pointed(v) ? `${v}.` : null
}
/** A point can follow: the number just typed has none yet. */
const pointed = (v: string) => /\d$/.test(v) && !(v.split(/[^\d.]/).pop() ?? "").includes(".")

/** Where the bracket that ends here was opened (−1: it was not). */
function openedAt(v: string): number {
  let d = 0
  for (let i = v.length - 1; i >= 0; i--) if (v[i] === ")") d++; else if (v[i] === "(" && --d === 0) return i
  return -1
}

/** The delete key: what is just before the cursor goes. */
function rub(s: Spot): Typed | null {
  if (!s.at) return null
  const m = rubMark(s)
  if (m) return { ...m, ...(m.v === s.v ? { stay: filled(m) } : {}) }
  const { head, tail } = around(s), cut = (n: number, after = 0): Spot => ({ v: s.v.slice(0, s.at - n) + s.v.slice(s.at + after), at: s.at - n })
  // at the end of a power or a root the cursor steps into it, and nothing goes
  if (tail && (head.endsWith("}") || (head.endsWith(")") && /[√∛ⓢⓒⓣⓈⒸⓉ]/.test(head[openedAt(head) - 1] ?? "")))) return { v: s.v, at: s.at - 1 }
  // at the start of one: an empty one goes whole; a power with something in it is left as it is, and a root only loses its sign
  if (head.endsWith("^{")) return !tail ? cut(2) : tail.startsWith("}") ? cut(2, 1) : { v: s.v, at: s.at - 2 }
  if (/[√∛ⓢⓒⓣⓈⒸⓉ]\($/.test(head)) {
    let d = 1, end = -1
    for (let i = s.at; i < s.at + tail.length && end < 0; i++) if (s.v[i] === "(") d++; else if (s.v[i] === ")" && --d === 0) end = i
    return end < 0 ? cut(2) : { v: s.v.slice(0, s.at - 2) + s.v.slice(s.at, end) + s.v.slice(end + 1), at: s.at - 2 }
  }
  return cut(1)
}

/** The arrow keys: one place on, or between a top and its bottom. */
function move(s: Spot, key: "left" | "right" | "up" | "down"): Typed | null {
  const go = (at: number): Typed => { const to = settled({ v: s.v, at }); return { ...to, stay: filled(to) } }
  if (key === "up" || key === "down") {
    // (beside a fraction, into it)
    const p = partAt(s.v, s.at) ?? (s.v[s.at - 1] === FC ? partAt(s.v, s.at - 1) : s.v[s.at] === FO ? partAt(s.v, s.at + 1) : null)
    if (!p) return null
    const to = key === "up" ? (p.where === "top" ? p : topOf(p)) : p.where === "bottom" ? p : lowOf(p)
    return to.from === p.from && partAt(s.v, s.at) ? null : go(to.to)
  }
  const { head, tail } = around(s)
  // out of a power or a root that is still open at the end: it closes
  if (key === "right" && !tail && DONE.test(head)) {
    if (powerOpen(head)) return put(s, "}")
    const depth = openBr(head)
    if (depth) { let d = 0, i = head.length - 1; for (; i >= 0; i--) if (head[i] === ")") d++; else if (head[i] === "(" && d-- === 0) break; if (/[√∛ⓢⓒⓣⓈⒸⓉ]/.test(head[i - 1] ?? "")) return put(s, ")") }
  }
  const st = stops(s.v), i = st.findIndex(x => x >= s.at), to = st[(i < 0 ? st.length - 1 : i) + (key === "left" ? -1 : 1)]
  return to === undefined ? null : go(to)
}

/** The cursor put at a place (a tap): the nearest one it can stand at. */
export function placeAt(v: string, at: number): Typed {
  const st = stops(v), to = settled({ v, at: st.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a), st[0]) })
  return { ...to, stay: filled(to) }
}

/** Enter: what is still open at the end of the line, a top or a bottom is closed, as a calculator does (a bracket left open before the = is the student's to close). */
export function closed(o: Pad, s: Spot): Spot {
  const p = partAt(s.v, s.at), end = s.at === (p?.to ?? s.v.length)
  let v = settled({ v: s.v, at: -1 }).v
  if (DONE.test(v)) {
    if (powerOpen(v)) v += "}"
    const r = lastRel(v)
    if (!o.line || o.lead || r >= 0) v += ")".repeat(openBr(v.slice(r + 1)))
  }
  return { v, at: !end ? s.at : p ? partAt(v, s.at)!.to : v.length }
}
