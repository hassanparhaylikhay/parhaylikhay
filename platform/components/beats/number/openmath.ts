/**
 * Lines of maths as trees, for the open board.
 *
 * A typed line (3(2x−3)+5(x+2), (x+1)÷8, 5^{2}, √(5y÷3)) is read into a tree
 * whose every piece knows its place in the line. A tree can be worked out at
 * any numbers, so two lines are the same when they come to the same thing at
 * several, however they are written.
 *
 * The usual mistakes are made on the tree itself: only the first term
 * multiplied, a sign turned on one product, unlike terms put together, tops
 * and bottoms added. A student's wrong line that comes to the same as one of
 * these was made by that mistake, so the board can say which it was, about
 * the very terms the student wrote. Nothing here draws anything.
 */

import { FN_TEX } from "./fracline"

export type Env = Record<string, number>
export type N =
  | { k: "num"; v: number; a: number; b: number }
  | { k: "var"; n: string; a: number; b: number }
  /** terms added and taken away; `sg` 0 is ± */
  | { k: "sum"; ts: Item[]; a: number; b: number }
  | { k: "mul"; fs: N[]; a: number; b: number }
  | { k: "div"; n: N; d: N; a: number; b: number }
  | { k: "pow"; n: N; e: N; a: number; b: number }
  | { k: "root"; n: N; i: 2 | 3; a: number; b: number }
  | { k: "par"; n: N; a: number; b: number }
  /** sin, cos, tan or an inverse, in degrees (`f`: its character in a line, fracline.ts) */
  | { k: "fn"; f: string; n: N; a: number; b: number }
/** One term of a sum, its sign, and where that sign is written (null: none is). */
export interface Item { sg: 1 | -1 | 0; n: N; s: number | null }

const at0 = { a: 0, b: 0 }
export const num = (v: number): N => ({ k: "num", v, ...at0 })
export const sumOf = (...ns: (N | [1 | -1, N])[]): N => ({ k: "sum", ts: ns.map(n => (Array.isArray(n) ? { sg: n[0], n: n[1], s: null } : { sg: 1, n, s: null })), ...at0 })
export const mulOf = (...fs: N[]): N => (fs.length === 1 ? fs[0] : { k: "mul", fs, ...at0 })
export const divOf = (n: N, d: N): N => ({ k: "div", n, d, ...at0 })
export const powOf = (n: N, e: N | number): N => ({ k: "pow", n, e: typeof e === "number" ? num(e) : e, ...at0 })
export const negOf = (n: N): N => sumOf([-1, n])
export const rootOf = (n: N, i: 2 | 3 = 2): N => ({ k: "root", n, i, ...at0 })

// ── reading ──────────────────────────────────────────────────────────────

/** A square or a cube typed with the power key is the same as one typed with its own: x^{2} is x². */
export const raised = (v: string) => v.replace(/\^\{2\}/g, "²").replace(/\^\{3\}/g, "³")

/** Reads the part of a line from `from` to `to` (the whole of it if left out). Null while it is not finished. */
export function parse(v: string, from = 0, to = v.length): N | null {
  let i = from
  const ch = () => (i < to ? v[i] : "")
  const primary = (): N | null => {
    const a = i, c = ch()
    if (c === "(") {
      i++
      const n = expr()
      if (!n || ch() !== ")") return null
      i++
      return { k: "par", n, a, b: i }
    }
    if (c === "√" || c === "∛") {
      i++
      const n = primary()
      return n && { k: "root", n, i: c === "√" ? 2 : 3, a, b: i }
    }
    if (/\d/.test(c)) {
      const m = /^\d+(\.\d+)?/.exec(v.slice(i, to))!
      i += m[0].length
      if (ch() === ".") return null
      return { k: "num", v: Number(m[0]), a, b: i }
    }
    if (c && FN_TEX[c]) {
      i++
      const n = primary()
      return n && { k: "fn", f: c, n, a, b: i }
    }
    if (c === "π") { i++; return { k: "num", v: Math.PI, a, b: i } }
    if (/[a-z]/i.test(c)) { i++; return { k: "var", n: c, a, b: i } }
    return null
  }
  const postfix = (): N | null => {
    const a = i
    let n = primary()
    while (n) {
      const c = ch()
      if (c === "²" || c === "³") { i++; n = { k: "pow", n, e: { k: "num", v: c === "²" ? 2 : 3, a: i - 1, b: i }, a, b: i }; continue }
      if (c === "^" && v[i + 1] === "{") {
        i += 2
        const e = expr()
        if (!e || ch() !== "}") return null
        i++
        n = { k: "pow", n, e, a, b: i }
        continue
      }
      break
    }
    return n
  }
  // a minus in front of a factor (after ÷ or ×): 21 ÷ −7
  const signed = (): N | null => {
    if (ch() !== "−") return postfix()
    const a = i++, n = signed()
    return n && { k: "sum", ts: [{ sg: -1, n, s: a }], a, b: i }
  }
  // a ÷ b × c ÷ d is two fractions multiplied: after a fraction, × starts a new factor (20 × 3 ÷ 4 stays one fraction)
  const term = (): N | null => {
    const a = i, before: N[] = []
    let n = signed(), split = false
    while (n) {
      const c = ch()
      if (c === "÷") { i++; const d: N | null = signed(); if (!d) return null; n = { k: "div", n, d, a: n.a, b: i }; split = true; continue }
      const times = c === "×"
      if (times) i++
      else if (!/[\dπa-zA-Z(√∛ⓢⓒⓣⓈⒸⓉ]/.test(c) || !c) break
      const m: N | null = signed()
      if (!m) return null
      if (times && split) { before.push(n); n = m; split = false; continue }
      n = n.k === "mul" ? { k: "mul", fs: [...n.fs, m], a: n.a, b: i } : { k: "mul", fs: [n, m], a: n.a, b: i }
    }
    return n && before.length ? { k: "mul", fs: [...before, n], a, b: i } : n
  }
  function expr(): N | null {
    const a = i, ts: Item[] = []
    let sg: Item["sg"] = 1, s: number | null = null
    if (/[+−±]/.test(ch()) && ch()) { sg = ch() === "+" ? 1 : ch() === "−" ? -1 : 0; s = i++ }
    for (;;) {
      const n = term()
      if (!n) return null
      ts.push({ sg, n, s })
      if (!/[+−±]/.test(ch()) || !ch()) break
      sg = ch() === "+" ? 1 : ch() === "−" ? -1 : 0
      s = i++
    }
    return ts.length === 1 && ts[0].sg === 1 && ts[0].s === null ? ts[0].n : { k: "sum", ts, a, b: i }
  }
  if (from >= to) return null
  const out = expr()
  return out && i === to ? out : null
}

// ── working out ──────────────────────────────────────────────────────────

const RAD = Math.PI / 180
/** (cos 90 and the like come to exactly 0, as on a calculator) */
const neat = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x)
const FN_VALUE: Record<string, (x: number) => number> = {
  "ⓢ": x => neat(Math.sin(x * RAD)), "ⓒ": x => neat(Math.cos(x * RAD)), "ⓣ": x => (Math.abs(x % 180) === 90 ? NaN : neat(Math.tan(x * RAD))),
  "Ⓢ": x => Math.asin(x) / RAD, "Ⓒ": x => Math.acos(x) / RAD, "Ⓣ": x => Math.atan(x) / RAD,
}
/** What a tree comes to at these numbers (NaN where it has no value). `env["±"]` is 1 or −1. */
export function value(n: N, env: Env): number {
  switch (n.k) {
    case "num": return n.v
    case "var": return env[n.n] ?? NaN
    case "par": return value(n.n, env)
    case "sum": return n.ts.reduce((t, x) => t + (x.sg === 0 ? env["±"] ?? 1 : x.sg) * value(x.n, env), 0)
    case "mul": return n.fs.reduce((t, x) => t * value(x, env), 1)
    case "div": return value(n.n, env) / value(n.d, env)
    case "pow": { const b = value(n.n, env), e = value(n.e, env); return b < 0 && Math.abs(e * 3 - Math.round(e * 3)) < 1e-9 && !Number.isInteger(e) ? Math.pow(-Math.pow(-b, 1 / 3), Math.round(e * 3)) : Math.pow(b, e) }
    case "root": { const x = value(n.n, env); return n.i === 2 ? Math.sqrt(x) : Math.cbrt(x) }
    case "fn": return FN_VALUE[n.f](value(n.n, env))
  }
}

/** Every letter in a tree. */
export function letters(n: N, out = new Set<string>()): Set<string> {
  switch (n.k) {
    case "var": out.add(n.n); break
    case "par": case "root": case "fn": letters(n.n, out); break
    case "sum": n.ts.forEach(t => letters(t.n, out)); break
    case "mul": n.fs.forEach(f => letters(f, out)); break
    case "div": letters(n.n, out); letters(n.d, out); break
    case "pow": letters(n.n, out); letters(n.e, out); break
  }
  return out
}
export const hasPm = (n: N): boolean => (n.k === "sum" ? n.ts.some(t => t.sg === 0 || hasPm(t.n)) : n.k === "mul" ? n.fs.some(hasPm) : n.k === "div" ? hasPm(n.n) || hasPm(n.d) : n.k === "num" || n.k === "var" ? false : hasPm(n.n))

/** Numbers for the letters: ordinary ones, all different, and (for roots and powers) all positive. */
export const ENVS: Env[] = [0, 1, 2, 3, 4].map(k => Object.fromEntries([..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((ch, i) => [ch, Number((1.317 + k * 0.713 + ((i * 7) % 26) * 0.187).toFixed(4))])))
/** Bigger ones, for a root that has no value at those: the root of P − 4. */
const BIG: Env[] = ENVS.map(e => Object.fromEntries(Object.entries(e).map(([l, v]) => [l, Number((v * 5).toFixed(4))])))
export const near = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
/** The same at every number (where both have a value): the same thing, however it is written. The square of the root of P − 4 is P − 4. */
export function same(a: N, b: N, envs: Env[] = ENVS): boolean {
  let seen = 0
  for (const e of envs) {
    const x = value(a, e), y = value(b, e)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    if (!near(x, y)) return false
    seen++
  }
  return seen > 1 || (envs === ENVS && same(a, b, BIG))
}

// ── pieces ───────────────────────────────────────────────────────────────

/** A tree without the brackets round the whole of it. */
export const bare = (n: N): N => (n.k === "par" ? bare(n.n) : n)
/** The terms of a tree: its own, if it is a sum; else itself. */
export const itemsOf = (n: N): Item[] => { const b = bare(n); return b.k === "sum" ? b.ts : [{ sg: 1, n: b, s: null }] }
/** The factors of a term, products in products laid flat. */
export const factorsOf = (n: N): N[] => (n.k === "mul" ? n.fs.flatMap(factorsOf) : [n])
/** Is it a sum of two or more terms (in brackets or not)? */
export const isSum = (n: N) => { const b = bare(n); return b.k === "sum" && b.ts.length > 1 }
/** A term with its sign, as a tree. */
export const itemN = (t: Item): N => (t.sg === -1 ? negOf(t.n) : t.n)
/** Where a term is in the line, its sign with it. */
export const spanOf = (t: Item): [number, number] => [t.s ?? t.n.a, t.n.b]

/** Does it still have a bracket to multiply out: a sum times something, or a sum with a power? */
export function hasProduct(n: N): boolean {
  switch (n.k) {
    case "num": case "var": return false
    case "mul": return n.fs.some(isSum) || n.fs.some(hasProduct)
    case "pow": return (isSum(n.n) && value(n.e, {}) !== 1) || hasProduct(n.n)
    case "div": return hasProduct(n.n) || hasProduct(n.d)
    case "sum": return n.ts.some(t => hasProduct(t.n) || (bare(t.n) !== t.n && isSum(t.n)))
    case "par": case "root": case "fn": return hasProduct(n.n)
  }
}

/** A tree with one of its pieces changed for another. */
export function swap(root: N, at: N, by: N): N {
  if (root === at) return by
  switch (root.k) {
    case "num": case "var": return root
    case "par": { const n = swap(root.n, at, by); return n === root.n ? root : { ...root, n } }
    case "root": case "fn": { const n = swap(root.n, at, by); return n === root.n ? root : { ...root, n } }
    case "sum": { const ts = root.ts.map(t => { const n = swap(t.n, at, by); return n === t.n ? t : { ...t, n } }); return ts.every((t, i) => t === root.ts[i]) ? root : { ...root, ts } }
    case "mul": { const fs = root.fs.map(f => swap(f, at, by)); return fs.every((f, i) => f === root.fs[i]) ? root : { ...root, fs } }
    case "div": { const n = swap(root.n, at, by), d = swap(root.d, at, by); return n === root.n && d === root.d ? root : { ...root, n, d } }
    case "pow": { const n = swap(root.n, at, by), e = swap(root.e, at, by); return n === root.n && e === root.e ? root : { ...root, n, e } }
  }
}

// ── one term: a number times letters with powers ─────────────────────────

export interface Mono { c: number; e: Record<string, number> }
const tidy = (e: Record<string, number>) => Object.fromEntries(Object.entries(e).filter(([, p]) => Math.abs(p) > 1e-9))
/** A term as its number and its letters' powers (null: it is not one term). */
export function monoN(n: N): Mono | null {
  switch (n.k) {
    case "num": return { c: n.v, e: {} }
    case "fn": { const v = letters(n).size ? NaN : value(n, {}); return Number.isFinite(v) ? { c: v, e: {} } : null }
    case "var": return { c: 1, e: { [n.n]: 1 } }
    case "par": return monoN(n.n)
    case "root": { const m = monoN(n.n); return m && (m.c >= 0 || n.i === 3) ? { c: n.i === 2 ? Math.sqrt(m.c) : Math.cbrt(m.c), e: tidy(Object.fromEntries(Object.entries(m.e).map(([l, p]) => [l, p / n.i]))) } : null }
    case "sum": {
      if (n.ts.length > 1) return null
      const m = monoN(n.ts[0].n)
      return m && n.ts[0].sg !== 0 ? { c: m.c * n.ts[0].sg, e: m.e } : null
    }
    case "mul": case "div": {
      const parts: [N, 1 | -1][] = n.k === "mul" ? n.fs.map(f => [f, 1]) : [[n.n, 1], [n.d, -1]]
      const out: Mono = { c: 1, e: {} }
      for (const [f, s] of parts) {
        const m = monoN(f)
        if (!m || (s < 0 && m.c === 0)) return null
        out.c *= s > 0 ? m.c : 1 / m.c
        for (const [l, p] of Object.entries(m.e)) out.e[l] = (out.e[l] ?? 0) + s * p
      }
      return { c: out.c, e: tidy(out.e) }
    }
    case "pow": {
      const m = monoN(n.n), p = letters(n.e).size ? NaN : value(n.e, {})
      if (!m || !Number.isFinite(p)) return null
      const c = value({ k: "pow", n: num(m.c), e: num(p), a: 0, b: 0 }, {})
      return Number.isFinite(c) ? { c, e: tidy(Object.fromEntries(Object.entries(m.e).map(([l, q]) => [l, q * p]))) } : null
    }
  }
}
export const sameLetters = (a: Mono, b: Mono) => [...new Set([...Object.keys(a.e), ...Object.keys(b.e)])].every(l => near(a.e[l] ?? 0, b.e[l] ?? 0))
/** A term as a tree. */
export function ofMono(m: Mono): N {
  const fs: N[] = Object.entries(m.e).filter(([, p]) => Math.abs(p) > 1e-9).sort(([a], [b]) => a.localeCompare(b)).map(([l, p]) => { const x: N = { k: "var", n: l, a: 0, b: 0 }; return near(p, 1) ? x : powOf(x, num(p)) })
  return fs.length && near(m.c, 1) ? mulOf(...fs) : fs.length && near(m.c, -1) ? negOf(mulOf(...fs)) : mulOf(num(m.c), ...fs)
}

/** A tree as a polynomial: its terms by their letters ("x2y" for x²y, "" for a number). Null if it is not one (a letter underneath, a root). */
export function polyN(n: N): Map<string, Mono> | null {
  const key = (m: Mono) => Object.keys(m.e).sort().map(l => `${l}${m.e[l]}`).join("")
  const put = (M: Map<string, Mono>, m: Mono) => { const k = key(m), was = M.get(k); const c = (was?.c ?? 0) + m.c; if (Math.abs(c) < 1e-9) M.delete(k); else M.set(k, { c, e: m.e }) }
  const times = (A: Map<string, Mono>, B: Map<string, Mono>) => {
    const out = new Map<string, Mono>()
    for (const x of A.values()) for (const y of B.values()) { const e = { ...x.e }; for (const [l, p] of Object.entries(y.e)) e[l] = (e[l] ?? 0) + p; put(out, { c: x.c * y.c, e: tidy(e) }) }
    return out
  }
  const one = new Map<string, Mono>([["", { c: 1, e: {} }]])
  switch (n.k) {
    case "num": case "var": { const M = new Map<string, Mono>(), m = monoN(n)!; put(M, m); return M }
    case "par": return polyN(n.n)
    case "sum": {
      const M = new Map<string, Mono>()
      for (const t of n.ts) { const p = t.sg === 0 ? null : polyN(t.n); if (!p) return null; for (const m of p.values()) put(M, { c: m.c * t.sg, e: m.e }) }
      return M
    }
    case "mul": return n.fs.reduce<Map<string, Mono> | null>((A, f) => { const B = A && polyN(f); return A && B ? times(A, B) : null }, one)
    case "div": { const d = monoN(n.d), p = polyN(n.n); return d && p && !Object.keys(d.e).length && d.c !== 0 ? times(p, new Map([["", { c: 1 / d.c, e: {} }]])) : null }
    case "pow": {
      const p = letters(n.e).size ? NaN : value(n.e, {}), b = polyN(n.n)
      if (!b || !Number.isInteger(p) || p < 0 || p > 6) return null
      let out = one
      for (let i = 0; i < p; i++) out = times(out, b)
      return out
    }
    case "root": case "fn": { const m = monoN(n); if (!m || Object.values(m.e).some(p => !Number.isInteger(p) || p < 0)) return null; const M = new Map<string, Mono>(); put(M, m); return M }
  }
}

// ── writing ──────────────────────────────────────────────────────────────

/** A number as it is best written: −16, 7.125, or a fraction where the decimal never ends. */
export function numTex(n: number): string {
  if (near(n, Math.round(n))) return String(Math.round(n) || 0)
  if (near(n, Number(n.toFixed(4)))) return String(Number(n.toFixed(4)))
  for (let q = 2; q <= 400; q++) { const p = Math.round(n * q); if (near(p / q, n)) return `${p < 0 ? "-" : ""}\\tfrac{${Math.abs(p)}}{${q}}` }
  return String(Number(n.toPrecision(4)))
}
/** A tree as KaTeX, as the board draws it. */
export function tex(n: N): string {
  switch (n.k) {
    case "num": return n.v === Math.PI ? "\\pi" : numTex(n.v)
    case "var": return n.n
    case "par": return `(${tex(n.n)})`
    case "sum": return n.ts.map((t, i) => (t.sg === 0 ? `${i ? " " : ""}\\pm ` : t.sg < 0 ? (i ? " - " : "-") : i ? " + " : "") + (t.n.k === "sum" ? `(${tex(t.n)})` : tex(t.n))).join("")
    case "mul": return n.fs.map((f, i) => {
      const prev = n.fs[i - 1], t = f.k === "sum" ? `(${tex(f)})` : tex(f)
      return i > 0 && /^[\d-]/.test(t) && prev && /[\d)}]$/.test(tex(prev)) ? ` \\times ${t}` : t
    }).join("")
    case "div": return `\\frac{${tex(bare(n.n))}}{${tex(bare(n.d))}}`
    case "pow": { const b = n.n.k === "num" || n.n.k === "var" || n.n.k === "par" ? tex(n.n) : `(${tex(n.n)})`; return `{${b}}^{${tex(n.e)}}` }
    case "root": return n.i === 2 ? `\\sqrt{${tex(bare(n.n))}}` : `\\sqrt[3]{${tex(bare(n.n))}}`
    case "fn": return `${FN_TEX[n.f]}(${tex(bare(n.n))})`
  }
}
/** A tree as it would be typed on the board: 3(2x−3)÷4, x², 5^{−2}. */
export function typed(n: N): string {
  const wrap = (m: N) => { const b = bare(m), t = typed(b); return b.k === "num" || b.k === "var" || b.k === "root" || b.k === "fn" || (b.k === "pow" && !t.startsWith("(")) ? t : `(${t})` }
  switch (n.k) {
    case "num": return n.v === Math.PI ? "π" : String(near(n.v, Math.round(n.v)) ? Math.round(n.v) : Number(n.v.toFixed(6))).replace("-", "−")
    case "var": return n.n
    case "par": return `(${typed(n.n)})`
    case "sum": return n.ts.map((t, i) => { const u = t.n.k === "sum" ? `(${typed(t.n)})` : typed(t.n), neg = u.startsWith("−"); return t.sg === 0 ? `±${u}` : t.sg < 0 ? (neg ? (i ? "+" : "") + u.slice(1) : `−${u}`) : i && !neg ? `+${u}` : u }).join("")
    case "mul": return n.fs.map((f, i) => {
      const prev = n.fs[i - 1], t = isSum(f) ? `(${typed(bare(f))})` : typed(f)
      if (i === 0 && n.fs.length > 1 && f.k === "num" && near(Math.abs(f.v), 1) && n.fs[1].k !== "num") return f.v < 0 ? "−" : ""
      return i > 0 && prev && (/^\d/.test(t) || t.startsWith("−")) ? (t.startsWith("−") ? `×(${t})` : /[\d)}²]$/.test(typed(prev)) ? `×${t}` : t) : t
    }).join("")
    case "div": return `${wrap(n.n)}÷${wrap(n.d)}`
    case "pow": { const e = value(n.e, {}); return near(e, 1) ? wrap(n.n) : `${wrap(n.n)}${near(e, 2) ? "²" : `^{${typed(bare(n.e))}}`}` }
    case "root": return `${n.i === 2 ? "√" : "∛"}(${typed(bare(n.n))})`
    case "fn": return `${n.f}(${typed(bare(n.n))})`
  }
}
/** Small fractions, for a phrase or a line of working. */
export const small = (t: string) => t.replace(/\\frac/g, "\\tfrac")
/** In brackets when it starts with a minus: 4 × (−3). */
export const held = (t: string) => (t.startsWith("-") ? `(${t})` : t)
/** A number as a fraction in its lowest terms: 0.75 is [3, 4]. */
export const ratio = (x: number): [number, number] => { for (let q = 1; q <= 24; q++) if (near(x * q, Math.round(x * q))) return [Math.round(x * q), q]; return [x, 1] }
/** An index: 2, −3, ¾ (never 0.75). */
export const upTex = (x: number): string => { const [p, q] = ratio(x); return q === 1 ? numTex(x) : `${p < 0 ? "-" : ""}\\tfrac{${Math.abs(p)}}{${q}}` }
/** A term as KaTeX, worked out: −20, 6x. */
export const monoTex = (m: Mono): string => {
  const ls = Object.keys(m.e).sort().map(l => (near(m.e[l], 1) ? l : `${l}^{${upTex(m.e[l])}}`)).join("")
  return !ls ? numTex(m.c) : near(m.c, 1) ? ls : near(m.c, -1) ? `-${ls}` : `${numTex(m.c)}${ls}`
}
/** A term with its sign, worked out where it can be: −20, 6x, or as it is written. */
export const termTex = (n: N): string => { const m = monoN(n); return small(m && Object.values(m.e).every(p => p > 0) ? monoTex(m) : tex(n)) }
/** A term as its calculation, with the numbers in for its letters and its sign in front: −3 × (−5), (−4)². */
export function workTex(t: Item, at: Env = {}): string {
  const one = (f: N): string => {
    const b = bare(f)
    if (b.k === "var") return b.n in at ? numTex(at[b.n]) : b.n
    if (b.k === "pow") return `${held(one(b.n))}^{${small(tex(b.e))}}`
    return isSum(b) ? `(${small(tex(b))})` : small(tex(b))
  }
  const fs = factorsOf(bare(t.n)).map(one)
  return (t.sg < 0 ? "-" : "") + fs.map((f, i) => (i > 0 || t.sg < 0 ? held(f) : f)).join(" \\times ")
}
/** Terms one after another, each with its sign: 6x − 2x, −9 + 10. */
export const sumTex = (ms: Mono[]): string => ms.map((m, i) => { const t = monoTex(m); return i === 0 ? t : t.startsWith("-") ? ` - ${t.slice(1)}` : ` + ${t}` }).join("") || "0"
/** A polynomial's terms, biggest power first (and in the letters' order): 9p² − 6pq + q². */
export const polyTexN = (M: Map<string, Mono>): string => {
  const deg = (m: Mono) => Object.values(m.e).reduce((a, p) => a + p, 0), ls = [...new Set([...M.values()].flatMap(m => Object.keys(m.e)))].sort()
  return sumTex([...M.values()].sort((a, b) => deg(b) - deg(a) || ls.reduce((d, l) => d || (b.e[l] ?? 0) - (a.e[l] ?? 0), 0)))
}
