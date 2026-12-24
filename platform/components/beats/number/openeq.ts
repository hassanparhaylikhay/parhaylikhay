/**
 * Equations and formulas on the open board: fractions, quadratics, powers with
 * the letter in them, and a letter to make the subject.
 *
 * A line is right when the same values of the letter fit it as fit the
 * question, so terms may be moved in any order and several steps done at once.
 * In a formula the other letters are given numbers, and the line has to fit at
 * all of them. A wrong line is compared with the usual mistakes made on the
 * line above it: a term that crossed and kept its sign, one term not
 * multiplied when the rest were, a division the wrong way up, one root of two,
 * and every slip of openslips.ts on either side. Nothing here draws anything.
 *
 * Simple lines with one letter (5y + 3 = 1) are read by openline.ts, which
 * knows them best.
 */

import {
  type Env, type Item, type N,
  bare, divOf, factorsOf, hasPm, hasProduct, held, isSum, itemN, itemsOf, letters, monoN, monoTex, mulOf, near, negOf, num, numTex, ofMono, parse, powOf, ratio, rootOf, same, sameLetters, small, spanOf, sumOf, termTex, tex, typed as typedOf, value,
} from "./openmath"
import { gcd, lcm, slipsOf } from "./openslips"
import { didWhat, findSlip as exprSlip, hintFor } from "./openexpr"
import { type Line as LinLine, didWhat as linDid, findSlip as linSlip, isX, readLine as readLin, stageOf, termTex as linTerm, terms as linTerms } from "./openline"
import { type Hint, type Link, type Slip, type Span, mendAt } from "./openkind"
import { type OneOff, atAnswers, inStep, oneOff, oneTerm } from "./openone"

/** An equation as two trees; `at` is where its = stands in the line. */
export interface Eq { l: N; r: N; at: number; a: number; b: number }
/** A line: one equation, or two with "or" between them. */
export interface Line { v: string; parts: Eq[] }

export function readLine(v: string): Line | { bad: string } {
  const parts: Eq[] = []
  let a = 0
  for (const u of v.split("∨")) {
    const b = a + u.length, at = v.indexOf("=", a)
    if (at < 0 || at >= b) return { bad: v.includes("∨") ? "Write an equation on both sides of the word or." : "A line has two sides, with an $=$ between them." }
    if (at === a || at === b - 1) return { bad: "Write something on both sides of the $=$." }
    if (v.slice(at + 1, b).includes("=")) return { bad: "Only one $=$ in a line." }
    const l = parse(v, a, at), r = parse(v, at + 1, b)
    if (!l || !r) return { bad: "That line isn't finished yet." }
    parts.push({ l, r, at, a, b })
    a = b + 1
  }
  return { v, parts }
}
export const eqOf = (v: string): Eq => { const q = readLine(v); if ("bad" in q) throw new Error(`not an equation: ${v}`); return q.parts[0] }
/** A line without the plus signs nobody needs: x = +3 is x = 3. */
export const bareLine = (v: string) => v.replace(/=\+/g, "=").replace(/^\+/, "").replace(/∨\+/g, "∨")

// ── what fits a line ─────────────────────────────────────────────────────

type P1 = number[]
const clean = (p: P1): P1 => { const big = Math.max(1e-12, ...p.map(Math.abs)); let n = p.length; while (n > 1 && Math.abs(p[n - 1]) < 1e-9 * big) n--; return p.slice(0, n) }
const plus = (a: P1, b: P1, s = 1): P1 => clean(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + s * (b[i] ?? 0)))
const mult = (a: P1, b: P1): P1 => { const o = Array<number>(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y })); return clean(o) }
const at1 = (p: P1, x: number) => p.reduceRight((t, c) => t * x + c, 0)

/** A tree as one polynomial over another in the letter u, the other letters given numbers (null: u is in a power or a root). */
function rat(n: N, u: string, env: Env): [P1, P1] | null {
  switch (n.k) {
    case "num": return [[n.v], [1]]
    case "var": return n.n === u ? [[0, 1], [1]] : [[env[n.n] ?? NaN], [1]]
    case "par": return rat(n.n, u, env)
    case "sum": {
      let out: [P1, P1] = [[0], [1]]
      for (const t of n.ts) {
        const q = rat(t.n, u, env), s = t.sg === 0 ? env["±"] ?? 1 : t.sg
        if (!q) return null
        const like = q[1].length === out[1].length && q[1].every((c, i) => near(c, out[1][i]))
        out = like ? [plus(out[0], q[0], s), out[1]] : [plus(mult(out[0], q[1]), mult(q[0], out[1]), s), mult(out[1], q[1])]
      }
      return out
    }
    case "mul": { let out: [P1, P1] = [[1], [1]]; for (const f of n.fs) { const q = rat(f, u, env); if (!q) return null; out = [mult(out[0], q[0]), mult(out[1], q[1])] } return out }
    case "div": { const a = rat(n.n, u, env), b = rat(n.d, u, env); return a && b && [mult(a[0], b[1]), mult(a[1], b[0])] }
    case "pow": {
      const e = letters(n.e).has(u) ? NaN : value(n.e, env)
      if (!letters(n.n).has(u)) return Number.isFinite(e) ? [[value(n, env)], [1]] : null
      const b = rat(n.n, u, env)
      if (!b || !Number.isInteger(e) || Math.abs(e) > 6) return null
      let out: [P1, P1] = [[1], [1]]
      for (let i = 0; i < Math.abs(e); i++) out = [mult(out[0], b[0]), mult(out[1], b[1])]
      return e < 0 ? [out[1], out[0]] : out
    }
    case "root": return letters(n.n).has(u) ? null : [[value(n, env)], [1]]
  }
}
const bisect = (f: (x: number) => number, a: number, b: number) => { let fa = f(a); for (let i = 0; i < 80; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm } } return (a + b) / 2 }
function rootsOf(p0: P1): number[] {
  const p = clean(p0), n = p.length - 1
  if (n < 1 || p.some(c => !Number.isFinite(c))) return []
  if (n === 1) return [-p[0] / p[1]]
  if (n === 2) { const [c, b, a] = p, D = b * b - 4 * a * c, e = 1e-9 * Math.max(b * b, Math.abs(4 * a * c)); if (D < -e) return []; const r = D < e ? 0 : Math.sqrt(D); return r ? [(-b - r) / (2 * a), (-b + r) / (2 * a)].sort((x, y) => x - y) : [-b / (2 * a)] }
  const turns = rootsOf(p.slice(1).map((c, i) => c * (i + 1))), far = 1 + Math.max(...p.map(c => Math.abs(c / p[n]))), xs = [-far, ...turns, far], out: number[] = []
  for (let i = 0; i + 1 < xs.length; i++) if (at1(p, xs[i]) * at1(p, xs[i + 1]) < 0) out.push(bisect(x => at1(p, x), xs[i], xs[i + 1]))
  for (const x of turns) if (Math.abs(at1(p, x)) < 1e-8 * far) out.push(x)
  return out.sort((a, b) => a - b)
}
const once = (xs: number[]) => xs.filter((x, i) => xs.findIndex(y => near(x, y, 1e-6)) === i).sort((a, b) => a - b)
/** Short stretches of the number line, the ones near 0 the shortest. */
const STRETCH: [number, number][] = (() => { const xs: number[] = []; for (let x = 0.0137; x < 1e5; x += x < 30 ? 0.125 : x < 400 ? 1 : x / 50) xs.push(x); const all = [...xs.map(x => -x).reverse(), ...xs]; return all.slice(1).map((b, i) => [all[i], b]) })()
/** The values of u that fit an equation. */
export function sols(q: { l: N; r: N }, u: string, env: Env = {}): number[] {
  const out: number[] = []
  for (const pm of hasPm(q.l) || hasPm(q.r) ? [1, -1] : [1]) {
    const e = { ...env, "±": pm }, A = rat(q.l, u, e), B = rat(q.r, u, e)
    if (A && B) {
      const top = plus(mult(A[0], B[1]), mult(B[0], A[1]), -1), bot = mult(A[1], B[1]), big = Math.max(...bot.map(Math.abs))
      out.push(...rootsOf(top).filter(x => Math.abs(at1(bot, x)) > 1e-7 * big))
    } else {
      // u in a power or under a root: look along the line for where the two sides meet
      const g = (x: number) => { const w = { ...e, [u]: x }; return value(q.l, w) - value(q.r, w) }
      for (const [a, b] of STRETCH) {
        const ga = g(a), gb = g(b)
        if (Number.isFinite(ga) && Number.isFinite(gb) && ga * gb < 0 && Math.abs(gb - ga) < 1e6) { const x = bisect(g, a, b); if (Math.abs(g(x)) < 1e-5 * Math.max(1, Math.abs(ga), Math.abs(gb))) out.push(x) }
      }
    }
  }
  return once(out)
}
/** Do both sides come to the same at this value of u? */
function fits(q: { l: N; r: N }, u: string, x: number, env: Env): boolean {
  return (hasPm(q.l) || hasPm(q.r) ? [1, -1] : [1]).some(pm => { const e = { ...env, [u]: x, "±": pm }; return near(value(q.l, e), value(q.r, e), 1e-6) })
}
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => near(x, b[i], 1e-6))

// ── the question ─────────────────────────────────────────────────────────

export interface Ask {
  /** the question, as it would be typed */
  eq: string
  /** the letter to find, or to make the subject */
  u: string
  /** good lines to go on with (as trees), for a slip made two steps on */
  next?: Line[]
  /** a decimal answer is wanted: to this many places, or this many figures */
  dp?: number
  sf?: number
  /** the answer may keep its roots: −5 ± √19 */
  surd?: boolean
  /** the question's own mistakes: a wrong line, and what to say about it */
  slips?: { v: string; say: string; kind?: string }[]
  /** what the question says the other letters are: they go into the formula first */
  given?: Env
  /** the answers on the page already: a hint is about the one still to find */
  found?: number[]
}
/** Is a rounded decimal wanted? */
const decimal = (A: Ask) => A.dp !== undefined || A.sf !== undefined
/** How many places this answer is wanted to (undefined: the question doesn't say). */
const placesOf = (A: Ask, s: number) => A.dp ?? (A.sf && !near(s, 0) ? Math.max(0, A.sf - 1 - Math.floor(Math.log10(Math.abs(s)) + 1e-9)) : undefined)
const howFar = (A: Ask) => (A.dp ? `$${A.dp}$ decimal places` : `$${A.sf}$ significant figures`)
/** A side with numbers in the place of these letters. */
function numbersIn(n: N, G: Env): N {
  switch (n.k) {
    case "num": return n
    case "var": return n.n in G ? { k: "num", v: G[n.n], a: n.a, b: n.b } : n
    case "sum": return { ...n, ts: n.ts.map(t => ({ ...t, n: numbersIn(t.n, G) })) }
    case "mul": return { ...n, fs: n.fs.map(f => numbersIn(f, G)) }
    case "div": return { ...n, n: numbersIn(n.n, G), d: numbersIn(n.d, G) }
    case "pow": return { ...n, n: numbersIn(n.n, G), e: numbersIn(n.e, G) }
    case "par": case "root": return { ...n, n: numbersIn(n.n, G) }
  }
}
/** Numbers for the other letters of a formula. */
const envsAt = (by: number): Env[] => [0, 1, 2].map(k => Object.fromEntries([..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((ch, i) => [ch, Number((by * (2.137 + k * 1.313 + ((i * 7) % 26) * 0.391)).toFixed(4))])))
const ENVS = envsAt(1)
const ALL = ENVS
export interface Truth { u: string; envs: Env[]; sols: number[][]; formula: boolean }
export function truthOf(eq: string, u: string): Truth {
  const q = eqOf(eq), others = [...new Set([...letters(q.l), ...letters(q.r)])].filter(l => l !== u)
  // (numbers at which there is an answer: A = 2r² + 5 has none until A is more than 5)
  const envs = others.length ? [1, 3, 9, 0.3].map(envsAt).find(es => es.every(e => sols(q, u, e).length)) ?? ENVS : [{}], all = envs.map(e => sols(q, u, e))
  return { u, envs, sols: all, formula: others.length > 0 && !all.every(s => s.length > 0 && sameSet(s, all[0])) }
}

export type Read =
  | { k: "calm"; say: string }
  | { k: "right"; v: string; say: string; done: boolean }
  | { k: "wrong"; slip: Slip; /** a wrong value on its own: it can go back into the question */ put?: number; putAt?: Span }

/** u on its own on one side, and what is on the other. */
export function alone(q: Eq, u: string): { side: N; from: number; to: number } | null {
  const isU = (n: N) => { const b = bare(n); return b.k === "var" && b.n === u }
  if (isU(q.l) && !letters(q.r).has(u)) return { side: q.r, from: q.at + 1, to: q.b }
  if (isU(q.r) && !letters(q.l).has(u)) return { side: q.l, from: q.a, to: q.at }
  return null
}
const values = (n: N, env: Env) => { const xs = (hasPm(n) ? [1, -1] : [1]).map(pm => value(n, { ...env, "±": pm })); return xs.every(Number.isFinite) ? once(xs) : [NaN] }

/** A decimal against the exact value: exact, rounded as it should be, rounded too much, or cut off. */
function closeTo(v: number, sol: number, text: string, dp?: number): "exact" | "rounded" | "long" | "short" | "cut" | null {
  if (near(v, sol)) return "exact"
  const m = /^−?\d+(?:\.(\d+))?$/.exec(text)
  if (!m || (near(sol, Math.round(sol)) && !dp)) return null
  const d = m[1]?.length ?? 0, off = Math.abs(v - sol), half = 0.5 * 10 ** -d + 1e-9
  const want = dp ?? Math.max(0, 2 - Math.floor(Math.log10(Math.abs(sol))))
  if (off <= half) return d === want ? "rounded" : d > want ? (dp ? "long" : "rounded") : d >= -Math.floor(Math.log10(Math.abs(sol)) + 1e-9) ? "short" : null
  return d >= want && off <= 10 ** -d + 1e-9 && Math.abs(v) < Math.abs(sol) ? "cut" : null
}
/** What is left to do to a value on its own (null: nothing). */
function leftAlone(n: N, text: string, A: Ask, T: Truth): string | null {
  const F = bare(n)
  const nested = (x: N): boolean => { const b = bare(x); return b.k === "div" && [b.n, b.d].some(y => hasDiv(y)) }
  if (T.formula) return nested(F) ? "Yes. There's a fraction inside a fraction, so tidy that up." : null
  if (/^−?\d+(\.\d+)?$/.test(text)) return null
  const f = /^(−?)(\d+)÷\(?(−?)(\d+)\)?$/.exec(text)
  if (f) {
    const p = Number(f[2]), q = Number(f[4]), g = gcd(p, q)
    if (p % q === 0) return `Yes. Now work out $${f[1] ? "-" : ""}${p} \\div ${f[3] ? `(-${q})` : q}$.`
    return decimal(A) ? "Yes. Now work it out as a decimal." : g > 1 ? `Yes. $${g}$ goes into both, so cancel it down.` : f[3] ? "Yes. Now tidy up the signs." : null
  }
  const roots = (x: N): N[] => { const b = bare(x); return b.k === "root" ? [b] : b.k === "sum" ? b.ts.flatMap(t => roots(t.n)) : b.k === "mul" ? b.fs.flatMap(roots) : b.k === "div" ? [...roots(b.n), ...roots(b.d)] : [] }
  const rs = roots(F), neat = rs.length === 1 && bare((rs[0] as { n: N }).n).k === "num" && !near(value(rs[0], {}), Math.round(value(rs[0], {}))) && !/×/.test(text)
  if (A.surd && neat) return null
  if (rs.length) return neat ? (hasPm(F) ? "Yes. Now work out the two answers." : "Yes. Now work it out.") : "Yes. Now work out what is under the root."
  return "Yes. Now work it out."
}
const hasDiv = (n: N): boolean => (n.k === "div" ? true : n.k === "sum" ? n.ts.some(t => hasDiv(t.n)) : n.k === "mul" ? n.fs.some(hasDiv) : n.k === "par" || n.k === "root" || n.k === "pow" ? hasDiv(n.n) : false)

// ── a simple line with one letter ────────────────────────────────────────

/** Texts made for the letter x, said about another one. */
export const relabel = (u: string) => (u === "x" ? (t: string) => t : (t: string) => t.replace(/\$[^$]*\$/g, m => m.replace(/([a-zA-Z\\]?)x(?![a-zA-Z])/g, (all, before: string) => (before ? all : u))))
/** A line openline.ts can read, its letter written as x (null: it has a fraction with the letter in it, a power, a ×). */
export function asLinear(v: string, u: string): LinLine | null {
  if (/[²³^×√±∨]/.test(v) || (u !== "x" && v.includes("x")) || [...v].some(ch => /[a-zA-Z]/.test(ch) && ch !== u)) return null
  if (new RegExp(`${u}[^=+−]*÷|÷[^=+−]*${u}|\\)÷`).test(v)) return null
  const q = readLin(v.split(u).join("x"))
  return "bad" in q || linTerms(q).some(t => !t.bracket && !isX(t) && Math.abs(t.p.x ?? 0) > 1e-9) ? null : q
}

// ── a line that is right ─────────────────────────────────────────────────

const PLAIN = "Yes. That line is right."
type Side = "l" | "r"
const flip = (s: Side): Side => (s === "l" ? "r" : "l")
const some = (t: Item) => !(bare(t.n).k === "num" && (bare(t.n) as { v: number }).v === 0)
/** A term with its sign, as it reads after it has crossed. */
export const crossed = (t: Item) => { const m = hasRoot(t.n) || hasDiv(t.n) ? null : monoN(itemN(t)); if (m && Object.values(m.e).every(p => p > 0)) { const s = monoTex({ c: -m.c, e: m.e }); return s.startsWith("-") ? s : `+${s}` } return `${t.sg < 0 ? "+" : "-"}${small(isSum(t.n) && t.n.k !== "div" ? `(${tex(bare(t.n))})` : tex(t.n))}` }
const shown = (t: Item) => { const m = hasRoot(t.n) || hasDiv(t.n) || t.sg === 0 ? null : monoN(itemN(t)); if (t.sg === 0) return `\\pm ${small(tex(t.n))}`; return m && Object.values(m.e).every(p => p > 0) ? monoTex(m) : `${t.sg < 0 ? "-" : ""}${small(tex(t.n))}` }
/** The same with the plus it is written with: +2. */
const signed = (t: Item) => { const s = shown(t); return t.s !== null && t.sg > 0 && !s.startsWith("-") ? `+${s}` : s }

/** Samples at which two expressions are compared (all the letters are given numbers). */
const factorBetween = (a: N, b: N): number | null => { const rs = ENVS.map(e => value(a, e) / value(b, e)); return rs.every(r => Number.isFinite(r) && near(r, rs[0])) ? rs[0] : null }

/** (x + 5)²: a bracket with the letter in it, squared. */
const isSquare = (n: N, u: string) => { const b = bare(n); return b.k === "pow" && isSum(b.n) && letters(b.n).has(u) && near(value(b.e, {}), 2) }
/** A square on its own, and the number it comes to (null: the line isn't that). */
function squareIs(q: Eq, u: string): { F: N & { k: "pow" }; n: number; s: Side } | null {
  for (const s of ["l", "r"] as const) {
    const F = bare(q[s]), B = q[flip(s)]
    if (F.k === "pow" && letters(F.n).has(u) && !letters(F.e).size && near(value(F.e, {}), 2) && !letters(B).size && value(B, {}) > 0) return { F, n: value(B, {}), s }
  }
  return null
}
/** Why a line has two parts: two square roots, or two brackets. */
function twoParts(P: Line, u: string): string {
  if (P.parts.length > 1) return PLAIN
  const q = P.parts[0], sq = squareIs(q, u), r = sq ? Math.sqrt(sq.n) : NaN
  if (hasPm(q.l) || hasPm(q.r)) return "Yes, one for each sign."
  if (!sq) return "Yes. One of the brackets has to be $0$."
  return near(r, Number(r.toFixed(2))) ? `Yes, the square root can be $${numTex(r)}$ or $-${numTex(r)}$.` : "Yes. There are two square roots."
}
/** What a right line did to the one above, in a few words. */
export function did(P: Eq, T: Eq, u: string, swapped = false): string {
  const a = asLinear(typedLine(P), u), b = asLinear(typedLine(T), u)
  if (a && b) {
    const open = linTerms(a).filter(t => t.bracket), flat = stageOf(b) !== "bracket"
    if (open.length > 1 && flat) return linTerms(b).length < linTerms(a).length + open.length ? "Yes. That's two steps in one line." : "Yes. Both brackets are multiplied out."
    return relabel(u)(linDid(a, b))
  }
  const said = didPower(P, T, u)
  if (said) return said
  if (same(P.l, T.r) && same(P.r, T.l) && !same(P.l, T.l) && itemsOf(P.l).length === itemsOf(T.r).length && itemsOf(P.r).length === itemsOf(T.l).length) return "Yes. The same line, the other way round."
  const zero = (n: N) => bare(n).k === "num" && near(value(n, {}), 0)
  if ((hasPm(T.l) || hasPm(T.r)) && !hasPm(P.l) && !hasPm(P.r)) return "Yes. Both square roots are there."
  // each side worked on by itself
  if (same(P.l, T.l) && same(P.r, T.r)) {
    const on = (["l", "r"] as const).filter(s => typedOf(P[s]) !== typedOf(T[s])), s: Side = on[0] ?? "l", more = hasProduct(T[s]) && !hasProduct(P[s])
    const fr = (n: N) => itemsOf(n).filter(t => hasDiv(t.n)).length
    if (fr(P[s]) > 1 && bare(T[s]).k === "div") return "Yes. That's one fraction now."
    if (more && itemsOf(T[s]).length > 1 && itemsOf(T[s]).some(t => isSquare(t.n, u))) return "Yes. The square is completed."
    if (more) return zero(T[flip(s)]) ? "Yes. That's factorised right." : `Yes. $${u}$ is outside the bracket now.`
    if (on.length > 1) return on.some(x => hasProduct(P[x])) && !on.some(x => hasProduct(T[x])) ? "Yes. Every bracket is multiplied out." : PLAIN
    const d = didWhat(P[s], T[s], "simplified"), b = itemsOf(P[s]).filter(t => hasProduct(t.n)), k = b.length === 1 && !hasProduct(T[s]) ? factorsOf(b[0].n).filter(f => !isSum(f)) : []
    if (d === PLAIN && !k.length) {
      const now = itemsOf(T[s])
      // 5 + 4 worked out, or like terms put together
      if (!letters(P[s]).size && now.length === 1 && bare(now[0].n).k === "num") return `Yes, $${small(tex(P[s]))}$ is $${small(tex(T[s]))}$.`
      if (now.length < itemsOf(P[s]).length) return "Yes. The like terms are together now."
    }
    // r(t − 5) as rt − 5r
    return d === PLAIN && k.length && factorsOf(b[0].n).filter(isSum).length === 1 ? `Yes. The $${small(tex(bare(mulOf(...k))))}$ multiplies both terms.` : d
  }
  // both sides multiplied or divided by the same thing
  const nil = (s: Side) => zero(P[s]) && zero(T[s]), k = nil("l") ? factorBetween(T.r, P.r) : factorBetween(T.l, P.l), k2 = nil("r") ? k : nil("l") ? k : factorBetween(T.r, P.r)
  if (k !== null && k2 !== null && near(k, k2) && !near(k, 1) && k > 0) return k > 1 ? `Yes. Both sides are multiplied by $${numTex(k)}$.` : `Yes. Both sides are divided by $${numTex(1 / k)}$.`
  for (const f of parts([P.l, P.r])) for (const [m, by] of [[mulOf(P.l, f), "multiplied"], [divOf(P.l, f), "divided"]] as const) if (same(m, T.l) && same(by === "multiplied" ? mulOf(P.r, f) : divOf(P.r, f), T.r)) return `Yes. Both sides are ${by} by $${tex(bare(f))}$.`
  for (const [p, name] of [[2, "squared"], [3, "cubed"]] as const) if (same(powOf(P.l, p), T.l) && same(powOf(P.r, p), T.r)) return `Yes. Both sides are ${name}.`
  const bots = bottoms(P)
  if (bots.length > 1 && same(mulOf(P.l, ...bots), T.l) && same(mulOf(P.r, ...bots), T.r)) return "Yes. That clears every fraction."
  // terms that crossed the =
  const its = { l: itemsOf(P.l), r: itemsOf(P.r) }
  const move = (s: Side) => its[s].filter(t => some(t) && !itemsOf(T[s]).some(x => same(itemN(x), itemN(t))) && itemsOf(T[flip(s)]).some(x => same(itemN(x), negOf(itemN(t)))))
  const gone = [...move("l"), ...move("r")], stay = (["l", "r"] as const).every(s => its[s].filter(t => some(t) && !gone.includes(t)).every(t => itemsOf(T[s]).some(x => same(itemN(x), itemN(t)))))
  if (gone.length && stay) return zero(T.l) || zero(T.r) ? "Yes. Now one side is $0$." : gone.length === 1 ? `Yes. The $${signed(gone[0])}$ became $${crossed(gone[0])}$.` : gone.length === 2 ? "Yes. Both of them changed sign when they crossed." : "Yes. All of them changed sign when they crossed."
  if ((zero(T.l) || zero(T.r)) && !zero(P.l) && !zero(P.r)) return "Yes. Now one side is $0$."
  // x² on both sides: it goes from both
  const twin = itemsOf(P.l).find(t => { const m = monoN(itemN(t)); return m && Object.values(m.e).some(p => p > 1) && itemsOf(P.r).some(x => same(itemN(x), itemN(t))) && ![...itemsOf(T.l), ...itemsOf(T.r)].some(x => { const n = monoN(x.n); return n && sameLetters(n, m) }) })
  if (twin) return `Yes. The $${shown(twin)}$ goes from both sides.`
  if (!swapped) { const d = did(P, { ...T, l: T.r, r: T.l }, u, true); if (d !== PLAIN) return d }
  return PLAIN
}
/** The bottoms of an equation's fractions, each of them once. */
function bottoms(q: { l: N; r: N }): N[] {
  const out: N[] = []
  for (const s of [q.l, q.r]) for (const t of itemsOf(s)) for (const f of factorsOf(t.n).map(bare)) if (f.k === "div" && !out.some(d => same(d, f.d))) out.push(bare(f.d))
  return out
}
/** The factors, bottoms and brackets a side can be multiplied or divided by. */
function parts(sides: N[]): N[] {
  const out: N[] = [], add = (n: N) => { const b = bare(n); if (b.k !== "num" && !out.some(x => same(x, b))) out.push(b) }
  for (const s of sides) for (const t of itemsOf(s)) for (const f of factorsOf(t.n).map(bare)) { if (f.k === "div") { factorsOf(bare(f.d)).forEach(add); add(f.d); factorsOf(bare(f.n)).forEach(add) } else add(f) }
  return out
}
const typedLine = (q: Eq) => `${typedOf(q.l)}=${typedOf(q.r)}`

// ── the usual mistakes on an equation ────────────────────────────────────

interface Made { l: N; r: N; kind: string; say: string; links: { at: Span; side: Side; piece?: N; to?: Side }[]; mend?: "sign" | "end"; /** about one term of the line itself */ term?: boolean }
export const WHAT: Record<string, string> = {
  sign: "a sign when a term crossed", lost: "a term that got left out", multiply: "multiplying every term", divide: "multiplying and dividing on the other side", bracket: "multiplying out a bracket",
  root: "square roots", factor: "the numbers in the brackets", zero: "making one side $0$ first", formula: "the quadratic formula", round: "rounding", power: "the index rules", fraction: "clearing the fractions", number: "working out the numbers", unlike: "like terms", square: "squaring a bracket", pair: "the four products of two brackets",
  copy: "copying a number", twice: "a term that got left behind", xterms: "adding up the like terms", oneside: "dividing both sides", stay: "a sign when a term crossed",
}
const listOf = (ts: Item[]): N => sumOf(...ts.map(itemN))
const orZero = (ts: Item[]): N => (ts.length ? listOf(ts) : num(0))
/** The letters and numbers a term multiplies u by: 4 in 4n, (t − 5) in r(t − 5). */
function moves(side: N, u: string): { f: N; rest: N }[] {
  const ts = itemsOf(side)
  if (ts.length !== 1 || !letters(side).size) return []
  const fs = factorsOf(bare(ts[0].n)), sg = ts[0].sg
  if (fs.length < 2 && sg >= 0) return []
  const m = monoN(itemN(ts[0]))
  // a number and one letter: the number goes with its sign
  if (m && Object.keys(m.e).length === 1 && !near(m.c, 1)) return [{ f: num(m.c), rest: ofMono({ c: 1, e: m.e }) }]
  return fs.map((f, i) => ({ f: i === 0 && sg < 0 ? negOf(f) : f, rest: mulOf(...fs.filter((_, j) => j !== i), ...(fs.length === 1 ? [num(1)] : [])) })).filter(x => letters(x.rest).has(u) || !letters(side).has(u))
}

export function eqSlips(q: Eq, u: string): Made[] {
  const out: Made[] = [], S: Side[] = ["l", "r"]
  const put = (s: Side, mine: N, its: N): { l: N; r: N } => (s === "l" ? { l: mine, r: its } : { l: its, r: mine }), its = { l: itemsOf(q.l), r: itemsOf(q.r) }
  // ── terms that cross
  type At = { t: Item; s: Side; i: number }
  const all: At[] = S.flatMap(s => its[s].map((t, i) => ({ t, s, i }))).filter(x => x.t.sg !== 0 && some(x.t))
  const kept = (xs: At[]) => { const side = (s: Side) => sumOf(...its[s].filter(t => !xs.some(x => x.t === t)).map(itemN), ...xs.filter(x => x.s !== s).map(x => itemN(x.t)), num(0)); return { l: side("l"), r: side("r") } }
  for (const x of all) out.push({ ...kept([x]), kind: "sign", say: `The $${shown(x.t)}$ crossed over, so it becomes $${crossed(x.t)}$.`, links: [{ at: spanOf(x.t), side: x.s, piece: itemN(x.t), to: flip(x.s) }], mend: "sign", term: true })
  all.forEach((x, i) => all.slice(i + 1).forEach(y => out.push({ ...kept([x, y]), kind: "sign", say: `The $${shown(x.t)}$ and $${shown(y.t)}$ crossed over, so both change sign.`, links: [x, y].map(z => ({ at: spanOf(z.t), side: z.s, piece: itemN(z.t), to: flip(z.s) })), mend: "sign", term: true })))
  const without = (x: At) => orZero(its[x.s].filter(t => t !== x.t))
  for (const x of all) {
    out.push({ ...put(x.s, sumOf(without(x), negOf(itemN(x.t))), q[flip(x.s)]), kind: "sign", say: `The $${shown(x.t)}$ hasn't crossed over, so it keeps its sign.`, links: [{ at: spanOf(x.t), side: x.s, piece: negOf(itemN(x.t)), to: x.s }], mend: "sign", term: true })
    if (all.length > 2) out.push({ ...put(x.s, without(x), q[flip(x.s)]), kind: "lost", say: `The $${shown(x.t)}$ is missing from your line.`, links: [{ at: spanOf(x.t), side: x.s }], term: true })
    if (all.length > 1) out.push({ ...put(x.s, q[x.s], sumOf(q[flip(x.s)], negOf(itemN(x.t)))), kind: "sign", say: `The $${shown(x.t)}$ has crossed over, so take it off the ${x.s === "l" ? "left" : "right"} side.`, links: [{ at: spanOf(x.t), side: x.s, piece: itemN(x.t), to: x.s }], mend: "end", term: true })
  }
  // ── a multiplier or a bottom that crosses
  for (const s of S) {
    const B = q[flip(s)], bs = itemsOf(B), F = bare(q[s])
    for (const { f, rest } of moves(q[s], u)) {
      const name = small(tex(bare(f).k === "sum" && !isSum(f) ? f : bare(f))), X = small(tex(rest)), at: Span = f.b > f.a ? [f.a, f.b] : [q[s].a, q[s].b], links = [{ at, side: s }], num1 = !letters(f).size
      const v = num1 ? value(f, {}) : 1
      const words = `The $${name}$ multiplies $${X}$, so it divides on the other side.`
      if (num1 && v < 0) out.push({ ...put(s, rest, divOf(B, num(-v))), kind: "divide", say: "Dividing by a negative number changes the sign.", links })
      const open = isSum(f) ? sumOf(B, negOf(itemN(itemsOf(f)[0])), ...itemsOf(f).slice(1).map(itemN)) : null
      for (const w of [sumOf(B, negOf(f)), sumOf(B, f), mulOf(B, f), ...(open ? [open] : [])]) out.push({ ...put(s, rest, w), kind: "divide", say: words, links })
      if (bare(rest).k === "var") out.push({ ...put(s, rest, divOf(f, B)), kind: "divide", say: `It's $${inBr(B)} \\div ${inBr(f)}$, not the other way up.`, links })
      if (bs.length > 1) bs.forEach((_, i) => out.push({ ...put(s, rest, sumOf(...bs.map((t, j) => (j === i ? divOf(itemN(t), f) : itemN(t))))), kind: "divide", say: `The $${name}$ divides the whole of the other side.`, links }))
    }
    // a minus on its own: −x = 7
    if (F.k === "sum" && F.ts.length === 1 && F.ts[0].sg < 0) out.push({ ...put(s, F.ts[0].n, B), kind: "sign", say: "The minus is still there. Change the sign of both sides.", links: [{ at: [q[s].a, q[s].b], side: s }] })
    if (F.k === "div") {
      const d = F.d, name = small(tex(bare(d))), links = [{ at: [d.a, d.b] as Span, side: s }], words = `The $${name}$ divides, so it multiplies on the other side.`
      for (const w of [divOf(B, d), sumOf(B, negOf(d)), sumOf(B, d)]) out.push({ ...put(s, F.n, w), kind: "divide", say: words, links })
      if (isSum(d)) out.push({ ...put(s, F.n, d), kind: "lost", say: `The $${small(tex(bare(B)))}$ multiplies $${name}$. Keep them both.`, links })
      if (bs.length > 1) bs.forEach((_, i) => out.push({ ...put(s, F.n, sumOf(...bs.map((t, j) => (j === i ? mulOf(itemN(t), d) : itemN(t))))), kind: "divide", say: `The $${name}$ multiplies the whole of the other side.`, links }))
      if (isSum(d)) itemsOf(d).forEach((_, i) => out.push({ ...put(s, F.n, sumOf(...itemsOf(d).map((t, j) => (j === i ? mulOf(B, itemN(t)) : itemN(t))))), kind: "bracket", say: `The $${small(tex(bare(B)))}$ multiplies both terms of $${name}$.`, links }))
      // a/b = c/d multiplied straight across
      const G = bare(B)
      if (G.k === "div" && s === "l") out.push({ l: mulOf(F.n, G.n), r: mulOf(F.d, G.d), kind: "fraction", say: "Each top is multiplied by the other bottom.", links }, { l: mulOf(F.n, F.d), r: mulOf(G.n, G.d), kind: "fraction", say: "Each top is multiplied by the other bottom.", links })
    }
    // a square or a root undone
    if (F.k === "pow" && near(value(F.e, {}), 2)) {
      out.push({ ...put(s, F.n, divOf(B, num(2))), kind: "root", say: "The square root undoes a square, not halving.", links: [{ at: [F.a, F.b], side: s }] })
      out.push({ ...put(s, F.n, B), kind: "root", say: "Take the square root of the other side too.", links: [{ at: [F.a, F.b], side: s }] })
      const G = bare(B), over = { kind: "root", links: [{ at: [B.a, B.b] as Span, side: flip(s) }] }
      if (G.k === "div") out.push({ ...put(s, F.n, divOf(rootOf(G.n), G.d)), ...over, say: `The root is for all of $${small(tex(G))}$, the $${small(tex(bare(G.d)))}$ as well.` }, { ...put(s, F.n, divOf(G.n, rootOf(G.d))), ...over, say: `The root is for all of $${small(tex(G))}$, the top as well.` })
      if (bs.length > 1) out.push({ ...put(s, F.n, sumOf(...bs.map(t => ({ ...rootOf(t.n) })))), ...over, say: "The root is for the whole of that side, not for each term." })
    }
    if (F.k === "root") {
      out.push({ ...put(s, F.n, mulOf(num(F.i), B)), kind: "root", say: F.i === 2 ? "Squaring undoes a square root, not doubling." : "Cubing undoes a cube root.", links: [{ at: [F.a, F.b], side: s }] })
      out.push({ ...put(s, F.n, B), kind: "root", say: `${F.i === 2 ? "Square" : "Cube"} the other side too.`, links: [{ at: [F.a, F.b], side: s }] })
      if (bs.length > 1) out.push({ ...put(s, F.n, sumOf(...bs.map(t => ({ ...powOf(itemN(t), F.i) })))), kind: "square", say: "Square the whole of that side, not each term.", links: [{ at: [B.a, B.b], side: flip(s) }] })
      const up = F.i === 2 ? "Square" : "Cube", G = bare(B), all1 = (w: N, left: N) => out.push({ ...put(s, F.n, w), kind: "root", say: `${up} all of $${small(tex(G))}$, the $${small(tex(bare(left)))}$ as well.`, links: [{ at: [B.a, B.b], side: flip(s) }] })
      if (G.k === "div") { all1(divOf(powOf(G.n, F.i), G.d), G.d); all1(divOf(G.n, powOf(G.d, F.i)), G.n) }
      if (G.k === "mul") G.fs.forEach((f, i) => all1(mulOf(...G.fs.map((g, j) => (j === i ? g : powOf(g, F.i)))), f))
      const ins = itemsOf(F.n)
      ins.forEach((t, i) => { const m = monoN(itemN(t)); if (m && !near(Math.abs(m.c), 1) && Object.keys(m.e).length) out.push({ ...put(s, sumOf(...ins.map((x, j) => (j === i ? ofMono({ c: m.c ** F.i, e: m.e }) : itemN(x)))), powOf(B, F.i)), kind: "root", say: `${up.replace(/e$/, "")}ing only takes the root off. The $${small(tex(bare(F.n)))}$ under it stays the same.`, links: [{ at: [F.a, F.b], side: s }] }) })
    }
    // a number in front of a root: it is squared too
    if (F.k === "mul") {
      const r = F.fs.map(bare).find(f => f.k === "root") as (N & { k: "root" }) | undefined, rest = F.fs.filter(f => bare(f) !== r)
      if (r && rest.length) out.push({ ...put(s, mulOf(...rest, r.n), powOf(B, r.i)), kind: "root", say: `${r.i === 2 ? "Square" : "Cube"} the $${small(tex(mulOf(...rest)))}$ as well.`, links: [{ at: [rest[0].a, rest[rest.length - 1].b], side: s }] })
    }
  }
  // ── every term multiplied to clear the fractions, except one
  const ds: N[] = []
  for (const { t } of all) for (const f of factorsOf(t.n).map(bare)) if (f.k === "div" && !ds.some(d => same(d, f.d))) ds.push(bare(f.d))
  if (ds.length) {
    const ms = ds.map(monoN), M: N[] = [mulOf(...ds), ...(ds.length > 1 ? ds : [])]
    if (ms.every(m => m && !Object.keys(m.e).length)) M.push(num(ms.reduce((a, m) => lcm(a, Math.round(m!.c)), 1)))
    const side = (m: N, miss: At | null) => (s: Side) => sumOf(...all.filter(x => x.s === s).map(x => (x === miss ? itemN(x.t) : mulOf(m, itemN(x.t)))), num(0))
    for (const m of M) {
      // (a side that is 0 stays 0)
      for (const s of S) if (!all.some(x => x.s === s)) out.push({ ...put(s, m, side(m, null)(flip(s))), kind: "multiply", say: `$0 \\times ${monoN(m) ? monoTex(monoN(m)!) : inBr(m)}$ is still $0$.`, links: [{ at: [q[s].a, q[s].b], side: s }] })
      const name = `$${small(isSum(m) ? `(${tex(bare(m))})` : ds.length > 1 && m === M[0] && ds.some(isSum) ? ds.map(d => (isSum(d) ? `(${tex(bare(d))})` : tex(d))).join("") : monoN(m) ? monoTex(monoN(m)!) : tex(m))}$`
      for (const x of all) out.push({ l: side(m, x)("l"), r: side(m, x)("r"), kind: "multiply", say: `Multiply the $${shown(x.t)}$ by ${name} as well.`, links: [{ at: spanOf(x.t), side: x.s }] })
    }
    // each top multiplied by its own bottom
    const fr = all.filter(x => factorsOf(x.t.n).some(f => bare(f).k === "div"))
    if (ds.length === 2 && fr.length === 2) {
      const D = mulOf(...ds), own = (x: At) => { const F = factorsOf(x.t.n).map(bare).find(f => f.k === "div") as N & { k: "div" }; return x.t.sg < 0 ? negOf(mulOf(F.d, F.n)) : mulOf(F.d, F.n) }
      const w = (s: Side) => sumOf(...all.filter(x => x.s === s).map(x => (fr.includes(x) ? own(x) : mulOf(D, itemN(x.t)))), num(0))
      out.push({ l: w("l"), r: w("r"), kind: "fraction", say: "Multiply each top by the other bottom, not by its own.", links: [] })
    }
  }
  // ── a slip on one side only
  for (const s of S) for (const m of [...slipsOf(q[s])].sort((x, y) => Number(/^Each number/.test(y.say)) - Number(/^Each number/.test(x.say)))) if (!m.weak && !m.term) out.push({ ...put(s, m.n, q[flip(s)]), kind: m.kind, say: m.say, links: [{ at: m.at, side: s, piece: m.piece, to: m.piece ? s : undefined }], mend: m.mend })
  return out
}

/** In brackets where it has more than one term, or starts with a minus. */
const inBr = (n: N) => { const b = bare(n), t = small(tex(b)); return isSum(b) || t.startsWith("-") ? `(${t})` : t }
/** Every term of every sum in a line. */
function allItems(n: N, out: Item[] = [], top = true): Item[] {
  if (top && n.k !== "sum") out.push({ sg: 1, n, s: null })
  switch (n.k) {
    case "sum": out.push(...n.ts); n.ts.forEach(t => allItems(t.n, out, false)); break
    case "mul": n.fs.forEach(f => allItems(f, out, false)); break
    case "div": allItems(n.n, out, bare(n.n).k !== "sum"); allItems(n.d, out, bare(n.d).k !== "sum"); break
    case "par": case "pow": case "root": allItems(n.n, out, false); break
  }
  return out
}
/** A made slip, with its pieces found in the student's line (its sides may be the other way round). */
function slipOf(m: Made, T: Eq, points: boolean): Slip {
  const find = (p: N, s: Side) => allItems(T[s]).find(t => t.sg !== 0 && same(itemN(t), p)) ?? allItems(T[flip(s)]).find(t => t.sg !== 0 && same(itemN(t), p))
  let caret: number | undefined
  const links: Link[] = m.links.map(l => {
    const it = l.piece && l.to ? find(l.piece, l.to) : undefined
    if (it && caret === undefined) caret = m.mend === "sign" ? (it.s !== null ? it.s + 1 : it.n.a) : it.n.b
    return { from: points && l.at[1] > l.at[0] ? { at: l.at } : undefined, to: it ? (spanOf(it) as Span) : undefined, sign: m.mend === "sign" && !!it && it.s !== null }
  })
  return { kind: m.kind, what: WHAT[m.kind], say: small(m.say), caret, links: links.filter(l => l.from || l.to), tex: m.links[0]?.piece ? termTex(m.links[0].piece) : undefined }
}

// ── reading a line ───────────────────────────────────────────────────────

/** Judges a line against the ones above it (the question first, all of them right). */
/** Which of the answers are on the page already, finished (their places in the list of answers). The first line is the question. */
export function foundOn(lines: string[], A: Ask, T0: Truth): Set<number> {
  const out = new Set<number>()
  if (T0.formula) return out
  for (const v of lines.slice(1)) {
    const L = readLine(v)
    if (!("bad" in L)) for (const p of L.parts) {
      const a = alone(p, A.u), text = a ? v.slice(a.from, a.to) : ""
      if (!a || leftAlone(a.side, text, A, T0)) continue
      for (const y of values(a.side, T0.envs[0])) { const i = T0.sols[0].findIndex(s => { const c = closeTo(y, s, text, placesOf(A, s)); return c === "exact" || c === "rounded" }); if (i >= 0) out.add(i) }
    }
  }
  return out
}

export function judgeEq(typed: string, lines: string[], A: Ask, T0: Truth): Read {
  const v = bareLine(typed), u = A.u, L = readLine(v)
  if ("bad" in L) return { k: "calm", say: L.bad }
  const last = lines[lines.length - 1]
  if (v === bareLine(last)) return { k: "calm", say: "That's the line above. Change one thing in it." }
  if (lines.some(l => bareLine(l) === v)) return { k: "calm", say: "That line is already there. Go on from the last one." }
  const sets = T0.envs.map(e => once(L.parts.flatMap(q => sols(q, u, e)))), S = T0.sols, all = lines.map(l => readLine(l) as Line)
  const whole = (q: Line) => T0.envs.every((e, i) => sameSet(once(q.parts.flatMap(p => sols(p, u, e))), S[i]))
  // the last line that still holds every answer: what a wrong line is compared with
  const base = [...all].reverse().find(whole) ?? all[0], P = base.parts[0], from = lines.lastIndexOf(base.v)
  const lone = L.parts.map(q => alone(q, u))
  if (L.parts.every(q => !letters(q.l).has(u) && !letters(q.r).has(u))) return sideSum(v, L, all, u) ?? { k: "wrong", slip: { kind: "lost", what: WHAT.lost, say: `The $${u}$ has gone from that line. Keep it in.`, fresh: "line" } }
  if (L.parts.length === 1 && [0.731, 2.417].every(x => T0.envs.every(e => fits(L.parts[0], u, x, e)))) return { k: "calm", say: `Both sides are the same there, so it can't tell us $${u}$.` }

  // ── u on its own
  if (lone.every(Boolean)) {
    const env = T0.envs[0], got = lone.map(a => ({ a: a!, text: v.slice(a!.from, a!.to), vs: values(a!.side, env) }))
    const marks = got.flatMap(g => g.vs.map(x => ({ ...g, x, hit: S[0].map((s, i) => ({ i, how: closeTo(x, s, g.text, placesOf(A, s)) })).find(h => h.how) })))
    // (a formula has to fit at every set of numbers)
    const ok = T0.formula ? T0.envs.every((e, i) => got.every(g => values(g.a.side, e).every(x => S[i].some(s => near(x, s, 1e-6))))) : marks.every(m => m.hit)
    if (ok && !T0.formula) {
      const bad = marks.find(m => m.hit!.how === "short" || m.hit!.how === "cut" || m.hit!.how === "long")
      if (bad?.hit!.how === "short") return { k: "calm", say: decimal(A) ? `The question asks for ${howFar(A)}.` : "That's rounded too much. Give $3$ figures, or a fraction." }
      if (bad?.hit!.how === "cut") { const s = S[0][bad.hit!.i], d = (bad.text.split(".")[1] ?? "").length; return { k: "wrong", slip: { kind: "round", what: WHAT.round, say: `Check the rounding. The next digit is $${Math.floor(Math.abs(s) * 10 ** (d + 1) + 1e-9) % 10}$.`, caret: bad.a.to } } }
      if (bad?.hit!.how === "long") return { k: "right", v, say: `Yes. Now round it to ${howFar(A)}.`, done: false }
      const left = got.map(g => leftAlone(g.a.side, g.text, A, T0)).find(Boolean)
      if (left) return { k: "right", v, say: left, done: false }
      const found = new Set([...foundOn(lines, A, T0), ...marks.map(m => m.hit!.i)])
      if (found.size < S[0].length) return { k: "right", v, say: "Yes, that's one of them. There's another one.", done: false }
      return { k: "right", v, done: true, say: S[0].length > 1 && marks.length < S[0].length ? "Yes, that's the other one." : `Yes, ${got.map(g => `$${u} = ${/^−?\d+\.\d+$/.test(g.text) ? g.text.replace("−", "-") : small(tex(g.a.side))}$`).join(" or ")}.` }
    }
    if (ok) {
      const left = got.map(g => leftAlone(g.a.side, g.text, A, T0)).find(Boolean)
      return left ? { k: "right", v, say: left, done: false } : { k: "right", v, done: true, say: `Yes, $${u}$ is on its own now.` }
    }
  } else {
    if (T0.envs.every((_, i) => sameSet(sets[i], S[i]))) return { k: "right", v, say: L.parts.length > 1 ? twoParts(base, u) : did(P, L.parts[0], u), done: false }
    // one of the two answers' own line: x − 6 = 0
    const part = T0.envs.every((_, i) => sets[i].length > 0 && sets[i].every(x => S[i].some(s => near(x, s, 1e-6))))
    if (part) {
      const split = base.parts.some(q => [q.l, q.r].some(n => hasProduct(n) || hasPm(n)))
      if (split) return { k: "right", v, say: "Yes, for one of them. Remember the other one.", done: false }
      return { k: "wrong", slip: { kind: "root", what: "losing an answer", say: S[0].some(s => near(s, 0)) ? `Dividing by $${u}$ loses an answer. Take $${u}$ out as a factor instead.` : "That gives only one of the two answers.", fresh: "line" } }
    }
  }

  // ── it does not fit: which slip was it?
  const Q = L.parts[0], one = L.parts.length === 1, sure = one ? lone[0] : null
  const put = sure && !T0.formula && !hasPm(sure.side) && Number.isFinite(value(sure.side, {})) ? { put: value(sure.side, {}), putAt: [sure.from, sure.to] as Span } : {}
  const wrong = (slip: Slip): Read => ({ k: "wrong", slip: /\^\{−/.test(A.eq + v) ? slip : { ...slip, say: overLetter(slip.say) }, ...put })
  for (const s of A.slips ?? []) { const m = readLine(s.v); if (!("bad" in m) && (m.v === v || (m.parts.length === L.parts.length && m.parts.every((p, i) => sameLine(p, L.parts[i]))))) return wrong({ kind: s.kind ?? "other", what: WHAT[s.kind ?? ""], say: s.say, ...mendAt(v, A.next?.[0]?.v) }) }
  if (inPower(P, u)) return wrong(powerSlip(P, L, u) ?? OTHER(!!sure))
  if (!T0.formula) {
    const s = base.parts.length > 1 ? onePart(base, L, u, from) : rootTaken(P, L, u) ?? (one ? besidePm(P, Q, u, S[0]) : null)
    if (s) return wrong(k0(lines, from) || base.parts.length > 1 ? s : { ...s, links: [] })
    // (the first of its two parts is not what the line is about)
    if (base.parts.length > 1) return wrong(OTHER(false))
  }
  // simple lines: openline.ts names the slip in the words made for them
  const a = asLinear(base.v, u), b = one ? asLinear(v, u) : null
  if (a && b) {
    const all2 = linTerms(a).filter(t => t.bracket).length > 1 ? eqSlips(P, u).find(m => /^Each number/.test(m.say) && alike(m, Q)) : undefined
    if (all2) return wrong({ ...slipOf(all2, Q, k0(lines, from)), links: [{ from: { k: from, at: [0, base.v.length] } }] })
    const s = linSlip(a, b), W = relabel(u), o = s?.general ? oneSlip(base.v, v) : null
    if (o) return wrong({ ...o, links: o.links?.map(l => ({ ...l, from: l.from && { k: from, at: l.from.at } })) })
    if (s) return wrong({ kind: s.kind, what: WHAT[s.kind] ?? WHAT.sign, say: W(s.say), caret: s.caret, fresh: s.fresh === "value" ? [sure!.from, sure!.to] : s.fresh, links: s.links?.map(l => ({ from: { k: from, at: [l.from.sign ?? l.from.from, l.from.to] as Span }, to: l.to && ([l.to.sign ?? l.to.from, l.to.to] as Span), sign: (s.kind === "sign" || s.kind === "stay") && !!l.to && l.to.sign !== null })), tex: s.links?.[0] ? W(`$${linTerm(s.links[0].from.p)}$`).slice(1, -1) : undefined })
  }
  const quad = quadSlip(P, L, u, S[0], T0.formula) ?? (T0.formula || !(coefs(sumOf(P.l, negOf(P.r)), u) || alone(P, u)) ? null : rootsSlip(all, L, u, A))
  if (quad) return wrong(quad)
  // a side in brackets that does not multiply out to the side above it
  for (const s of ["l", "r"] as const) for (const h of ["l", "r"] as const) if (one && same(P[flip(h)], Q[flip(s)]) && hasProduct(Q[s]) && !hasProduct(P[h]) && itemsOf(P[h]).length > 1 && !hasDiv(P[h])) return wrong(exprSlip(Q[s], P[h], "factorised"))

  // one number or one sign is all that is wrong
  const G = A.given, P1 = [P.l, P.r].map(n => (G ? numbersIn(n, G) : n)), Q1 = [Q.l, Q.r].map(n => (G ? numbersIn(n, G) : n)), ds = bottoms({ l: P1[0], r: P1[1] })
  // (what a line can be multiplied by to clear its fractions)
  const ways = ds.length > 1 ? [...(ds.every(d => !letters(d).size) ? [num(ds.reduce((a, d) => lcm(a, Math.round(value(d, {}))), 1))] : []), ...ds, mulOf(...ds)] : ds
  const off = !one || [...P1, ...Q1].some(hasPm) ? null : oneOff(P1, Q1, T0.formula ? atAnswers(T0.envs.map((e, i) => S[i].map(x => ({ ...e, [u]: x })))) : inStep(P1, ways), G ? [P.l, P.r] : P1)
  const offSlip = (o: OneOff): Slip => madeOf(k0(lines, from) ? o : { ...o, say: o.say.replace("The line above has", from ? "You had" : "The question has") }, from)
  if (off?.sure && !off.soft) return wrong(offSlip(off))

  // u on its own, and only its sign is wrong
  const minus = sure && !hasPm(sure.side) && T0.envs.every((e, i) => S[i].some(s => !near(s, 0) && near(value(sure.side, e), -s, 1e-6)))
  if (minus) return wrong(T0.formula ? { kind: "sign", what: WHAT.sign, say: "Only the sign is wrong. Check the terms that crossed over." } : { kind: "sign", what: WHAT.sign, say: "The number is right. Check its sign.", caret: sure.from + (v[sure.from] === "−" ? 1 : 0) })
  // every sign of one side the wrong way round: 5y = 3x − 10
  const has = (n: N, t: N) => itemsOf(n).some(x => same(itemN(x), t))
  for (const s of ["r", "l"] as const) if (one && !sure && itemsOf(Q[s]).length > 1 && itemsOf(Q[s]).every(t => t.sg !== 0 && (has(P[s], negOf(itemN(t))) || has(P[flip(s)], itemN(t)))) && itemsOf(Q[flip(s)]).some(some) && T0.envs.every((e, i) => sameSet(once(sols(s === "r" ? { l: Q.l, r: negOf(Q.r) } : { l: negOf(Q.l), r: Q.r }, u, e)), S[i]))) return wrong({ kind: "sign", what: WHAT.sign, say: `The signs on the ${s === "r" ? "right" : "left"} are the wrong way round.`, links: [{ to: [Q[s].a, Q[s].b] }] })

  const hits = (M: { l: N; r: N }) => T0.envs.every((e, i) => sets[i].length > 0 && sets[i].every(x => fits(M, u, x, e))) && ![0.731, 2.417].every(x => T0.envs.every(e => fits(M, u, x, e)))
  const twin = (M: { l: N; r: N }) => sameLine(M, Q)
  const mine = one ? eqSlips(P, u) : [], k = k0(lines, from)
  if (sure && !T0.formula) {
    // a number on its own: a slip in the step to it is said; one further back can only be asked about, and only if nothing else gives that number
    const all1 = mine.filter(m => twin(m) || alike(m, Q) || hits(m)), step = all1.find(m => alone({ ...P, l: m.l, r: m.r }, u))
    if (step) return wrong(slipOf(step, Q, k))
    const says = [...new Set(all1.map(m => m.say))]
    if (says.length === 1 && (all1[0].kind === "sign" || all1[0].kind === "multiply")) return wrong(asAsked(slipOf(all1[0], Q, k), all1[0]))
    return wrong(OTHER(true))
  }
  // (the sides as the student has them come first, so that the term named is the one that moved)
  const strong = mine.find(m => same(m.l, Q.l) && same(m.r, Q.r)) ?? mine.find(twin) ?? mine.find(m => CROSSED.has(m.kind) && moved(m, Q))
  if (strong) return wrong(sure ? asAsked(slipOf(strong, Q, k), strong) : slipOf(strong, Q, k))
  if (sure) {
    // a formula, several steps at once: the slip in one of the last steps, or a sign or a bracket further back
    const rows = [mine, ...(A.next ?? []).map(q => eqSlips(q.parts[0], u))].map(r => r.filter(hits)), step = (m: Made) => !!alone({ ...P, l: m.l, r: m.r }, u), likely = (m: Made) => ["sign", "bracket", "root", "divide", "square"].includes(m.kind)
    const near1 = rows.flat().find(m => likely(m) && step(m)) ?? rows.flat().find(likely) ?? rows.flat().find(step)
    if (near1) return wrong({ ...asAsked(slipOf(near1, Q, k && mine.includes(near1)), near1), ...(mine.includes(near1) ? {} : { links: [] }) })
  }
  // the same slips on the lines a good answer goes on with (about a term only if the student has it on the page)
  const page = [...itemsOf(P.l), ...itemsOf(P.r)].map(t => `$${small(shown(t))}$`)
  for (const N1 of A.next ?? []) { const m = eqSlips(N1.parts[0], u).find(x => x.kind !== "multiply" && (!x.term || page.some(t => small(x.say).includes(t))) && !sure && (twin(x) || (CROSSED.has(x.kind) && moved(x, Q)))); if (m) return wrong({ ...slipOf(m, Q, false), links: [] }) }
  // one side is as it should be: what is wrong is on the other
  const rs = (["l", "r"] as const).map(s => (one ? factorBetween(Q[s], P[s]) : null))
  for (const [i, s] of (["l", "r"] as const).entries()) {
    const r = rs[i], word = s === "l" ? "left" : "right", its = s === "l" ? "right" : "left"
    if (r === null || rs[1 - i] === r || sure) continue
    if (near(r, 1)) return wrong(exprSlip(Q[flip(s)], P[flip(s)], "simplified"))
    // one number on the other side, and it was changed: 144 ÷ 4 as 37
    const was = value(P[flip(s)], {}), is = value(Q[flip(s)], {}), up = Number.isInteger(Number(r.toFixed(6)))
    if (r > 0 && !letters(P[flip(s)]).size && !letters(Q[flip(s)]).size && !near(was, is) && itemsOf(P[flip(s)]).length === 1 && (up || Number.isInteger(Number((1 / r).toFixed(6))))) return wrong({ kind: "number", what: WHAT.number, say: `Work out $${numTex(was)} ${up ? "\\times" : "\\div"} ${numTex(up ? r : 1 / r)}$ again.`, links: [{ from: k ? { at: [P[flip(s)].a, P[flip(s)].b] } : undefined, to: [Q[flip(s)].a, Q[flip(s)].b] }] })
    if (r > 1 && Number.isInteger(Number(r.toFixed(6)))) return wrong({ kind: "multiply", what: WHAT.multiply, say: `You multiplied the ${word} by $${numTex(r)}$. Do the same to all of the ${its}.` })
    if (r < 1 && r > 0 && Number.isInteger(Number((1 / r).toFixed(6)))) return wrong({ kind: "divide", what: WHAT.divide, say: `You divided the ${word} by $${numTex(1 / r)}$. Do the same to all of the ${its}.` })
  }
  const term = one && !sure ? oneTerm(P1, Q1, ways) : null
  if (off?.soft || term || off) return wrong(offSlip((off?.soft ? off : term ?? off)!))
  if (T0.formula) { const n = withNumbers(all[0].parts[0], Q, sure?.side ?? null, u); if (n) return wrong({ kind: "other", say: n }) }
  return wrong(OTHER(!!sure))
}
/** 30x⁻¹ is written 30 over x, as in the line. */
const overLetter = (say: string) => say.replace(/(\d+(?:\.\d+)?)?([a-zA-Z])\^\{-1\}/g, (_all, n: string | undefined, l: string) => `\\tfrac{${n ?? 1}}{${l}}`)
/** One wrong number, as a slip (`k`: the line it was compared with). */
const madeOf = (o: OneOff, k?: number): Slip => ({ kind: o.kind, what: WHAT[o.kind], say: o.say, caret: o.caret, links: [{ from: o.from && { ...(k === undefined ? {} : { k }), at: o.from }, to: o.to, sign: o.sign }] })
/** The one number or sign that is wrong in a line with numbers in it (null: it isn't just one, or it can't be told where it came from). */
export function oneSlip(above: string, typed: string): Slip | null {
  const A = readLine(bareLine(above)), B = readLine(bareLine(typed))
  if ("bad" in A || "bad" in B || A.parts.length > 1 || B.parts.length > 1) return null
  const [p, q] = [A.parts[0], B.parts[0]], o = oneOff([p.l, p.r], [q.l, q.r], inStep([p.l, p.r], []))
  return o?.sure && !o.soft ? madeOf(o) : null
}
const OTHER = (lone: boolean): Slip => (lone ? { kind: "other", say: "Write the line before it, and we'll find the slip.", fresh: "line" } : { kind: "other", say: "That doesn't follow. Try one step at a time." })
/** Is the line it is compared with the last one on the page (so that its terms can be pointed at)? */
const k0 = (lines: string[], from: number) => lines.length - 1 === from
/** The same two sides (or swapped). */
export const sameLine = (a: { l: N; r: N }, b: { l: N; r: N }) => (same(a.l, b.l) && same(a.r, b.r)) || (same(a.l, b.r) && same(a.r, b.l))
/** Slips about a term that crossed: other terms may have crossed (rightly) in the same line. */
const CROSSED = new Set(["sign", "lost", "multiply"])
/** The same equation with terms moved about. */
function moved(a: { l: N; r: N }, b: { l: N; r: N }): boolean {
  if ([a.l, a.r, b.l, b.r].some(hasPm)) return false
  const d = (q: { l: N; r: N }) => ALL.map(e => value(q.l, e) - value(q.r, e)), da = d(a), db = d(b)
  if (da.every(x => near(x, da[0])) || db.every(x => near(x, db[0]))) return sameLine(a, b)
  return [1, -1].some(s => da.every((x, i) => Number.isFinite(x) && near(x, s * db[i], 1e-6)))
}
/** The same equation with terms moved about, or both sides multiplied by a number. */
function alike(a: { l: N; r: N }, b: { l: N; r: N }): boolean {
  if ([a.l, a.r, b.l, b.r].some(hasPm)) return false
  const d = (q: { l: N; r: N }) => ALL.map(e => value(q.l, e) - value(q.r, e)), da = d(a), db = d(b), rs = da.map((x, i) => x / db[i])
  if (da.every(x => near(x, da[0])) || db.every(x => near(x, db[0]))) return sameLine(a, b)
  return rs.every(r => Number.isFinite(r) && !near(r, 0) && near(r, rs[0], 1e-6))
}
/** A slip found from the answer alone is asked about, since the line it happened on was not written. */
function asAsked(s: Slip, m: Made): Slip {
  const said = m.kind === "multiply" ? small(m.say).replace(/^Multiply (.*) as well\.$/, "Did you multiply $1 as well?") : m.kind !== "sign" || !m.term ? null : m.links.length > 1 ? "Check the signs of the terms that crossed over." : /crossed over, so it/.test(m.say) ? `Did the ${/\$[^$]*\$/.exec(small(m.say))![0]} change its sign when it crossed?` : "One sign is wrong. Check each term."
  return said ? { ...s, say: said, caret: undefined, fresh: "line", links: s.links?.map(l => ({ from: l.from })) } : s
}

// ── the letter in a power: 27^k = 9, x⁶ ÷ x^m = x⁻³ ──────────────────────

const upstairs = (n: N, u: string): boolean => (n.k === "pow" ? letters(n.e).has(u) || upstairs(n.n, u) : n.k === "sum" ? n.ts.some(t => upstairs(t.n, u)) : n.k === "mul" ? n.fs.some(f => upstairs(f, u)) : n.k === "div" ? upstairs(n.n, u) || upstairs(n.d, u) : n.k === "par" || n.k === "root" ? upstairs(n.n, u) : false)
const inPower = (q: { l: N; r: N }, u: string) => upstairs(q.l, u) || upstairs(q.r, u)
/** A side as one power: its base, its index, and the indices the usual mistakes would give it. */
interface Pow { base: N; e: N; how: "" | "times" | "minus" | "plus"; wrong: { e: N; say: string }[] }
function asPow(n0: N, u: string): Pow | null {
  const n = bare(n0)
  if (n.k === "num") return { base: n, e: num(1), how: "", wrong: [] }
  if (n.k === "var") return n.n === u ? null : { base: n, e: num(1), how: "", wrong: [] }
  if (n.k === "pow") {
    const b = bare(n.n)
    if (b.k === "num" || b.k === "var") return { base: b, e: n.e, how: "", wrong: [] }
    const q = asPow(b, u)
    return q && { base: q.base, e: mulOf(q.e, n.e), how: "times", wrong: [{ e: sumOf(q.e, n.e), say: "For a power of a power, the two powers multiply." }, ...q.wrong.map(w => ({ e: mulOf(w.e, n.e), say: w.say }))] }
  }
  const two = n.k === "div" ? [n.n, n.d] : n.k === "mul" && n.fs.length === 2 ? n.fs : null
  const a = two && asPow(two[0], u), b = two && asPow(two[1], u)
  if (!a || !b || !same(a.base, b.base)) return null
  const l = tex(a.base)
  return n.k === "div"
    ? { base: a.base, e: sumOf(a.e, negOf(b.e)), how: "minus", wrong: [{ e: divOf(a.e, b.e), say: `Dividing powers of $${l}$ takes one power from the other.` }, { e: sumOf(a.e, b.e), say: "Dividing takes the powers away, it doesn't add them." }, { e: sumOf(b.e, negOf(a.e)), say: `It's the top power take away the bottom one, $${tex(a.e)} - ${tex(b.e)}$.` }] }
    : { base: a.base, e: sumOf(a.e, b.e), how: "plus", wrong: [{ e: mulOf(a.e, b.e), say: `Multiplying powers of $${l}$ adds the powers.` }] }
}
/** 27 is 3³: the smallest number it is a power of, and which power. */
const rooted = (v: number): [number, number] => { for (let p = 2; p * p <= v; p++) { let x = v, i = 0; while (x % p === 0) { x /= p; i++ } if (x === 1 && i > 1) return [p, i] } return [v, 1] }
interface Ups { a: Pow; b: Pow; /** the base both sides can have, and the power of it that each side's own base is */ p: N; i: number; j: number; q: { l: N; r: N } }
/** A line with the letter in a power, as an equation between the two powers. */
function ups(q: { l: N; r: N }, u: string): Ups | null {
  const a = asPow(q.l, u), b = asPow(q.r, u)
  if (!a || !b) return null
  const A = a.base, B = b.base
  let i = 1, j = 1, p: N = A
  if (A.k === "num" && B.k === "num") { if (!near(A.v, B.v)) { const [m, x] = rooted(A.v), [n, y] = rooted(B.v); if (m !== n) return null; i = x; j = y; p = num(m) } } else if (!same(A, B)) return null
  return { a, b, p, i, j, q: { l: i > 1 ? mulOf(num(i), a.e) : a.e, r: j > 1 ? mulOf(num(j), b.e) : b.e } }
}
function powerSlip(P: Eq, L: Line, u: string): Slip | null {
  const X = ups(P, u), Q = L.parts[0], slip = (say: string): Slip => ({ kind: "power", what: WHAT.power, say })
  if (L.parts.length > 1) return null
  // a side that is only numbers comes to something else now
  for (const s of ["l", "r"] as const) {
    if (letters(P[s]).size || letters(Q[s]).size || alone(Q, u) || !inPower(Q, u)) continue
    const was = value(P[s], {}), is = value(Q[s], {})
    if (!near(was, is) && same(P[flip(s)], Q[flip(s)])) return slip(`$${small(tex(Q[s]))}$ is $${numTex(is)}$, not $${numTex(was)}$.`)
  }
  if (!X) return null
  const t = inPower(Q, u) ? ups(Q, u) : null, T = t ? t.q : inPower(Q, u) ? null : Q
  if (!T) return null
  const { a, b, i, j, p } = X, wrong: { l: N; r: N; say: string }[] = []
  const up = (k: number, e: N) => (k > 1 ? mulOf(num(k), e) : e), plain = b.base.k === "num" && near(value(b.e, {}), 1) ? b.base.v : null, A = a.base.k === "num" ? a.base.v : null
  for (const w of a.wrong) wrong.push({ l: up(i, w.e), r: X.q.r, say: w.say })
  for (const w of b.wrong) wrong.push({ l: X.q.l, r: up(j, w.e), say: w.say })
  if (plain !== null && A !== null) {
    wrong.push({ l: a.e, r: num(plain), say: `Write $${numTex(plain)}$ as a power of $${tex(p)}$ first.` }, { l: a.e, r: num(plain / A), say: `$${small(tex(bare(P.l)))}$ isn't $${numTex(A)} \\times ${inBr(a.e)}$. The power says how many $${numTex(A)}$s multiply together.` })
    if (i === 1) for (const n of [j - 1, j + 1, j - 2, j + 2]) if (n > 0) wrong.push({ l: a.e, r: num(n), say: `$${numTex(A)}^{${n}}$ is $${numTex(A ** n)}$, not $${numTex(plain)}$.` })
  }
  if (i > 1 || j > 1) {
    if (plain === null || i > 1) wrong.push({ l: a.e, r: plain === null ? b.e : num(j), say: A !== null && b.base.k === "num" ? `The bases are $${numTex(A)}$ and $${numTex(b.base.v)}$. Make them the same first.` : "The bases have to be the same first." })
    for (const [k, e, s] of [[i, a.e, "l"], [j, b.e, "r"]] as const) if (k > 1 && letters(e).size) {
      const its = s === "l" ? X.q.r : X.q.l, w = sumOf(num(k), e), say = `$(${tex(p)}^{${k}})^{${tex(e)}}$ is $${tex(p)}^{${tex(mulOf(num(k), isSum(e) ? { k: "par", n: e, a: 0, b: 0 } : e))}}$. The two powers multiply.`
      wrong.push(s === "l" ? { l: w, r: its, say } : { l: its, r: w, say })
      // 2(n − 1) with only the first term multiplied
      if (isSum(e)) { const ts = itemsOf(e).map(itemN), h = sumOf(mulOf(num(k), ts[0]), ...ts.slice(1)); wrong.push(s === "l" ? { l: h, r: its, say: `The $${k}$ multiplies the whole power, $${tex(e)}$.` } : { l: its, r: h, say: `The $${k}$ multiplies the whole power, $${tex(e)}$.` }) }
    }
  }
  const own = alone(Q, u), got = own ? value(own.side, {}) : NaN
  const m = wrong.find(w => (own ? (() => { const s = sols(w, u); return s.length === 1 && near(s[0], got) })() : alike(w, T)))
  if (m) return slip(m.say)
  // the powers are being compared, and the slip is in that equation
  const s = eqSlips({ ...P, ...X.q }, u).find(w => (own ? alone({ ...P, l: w.l, r: w.r }, u) && sols(w, u).some(x => near(x, got)) : alike(w, T)))
  if (s) return { ...slip(small(s.say)), kind: s.kind, what: WHAT[s.kind] }
  // what the power really comes to with their number
  if (own && plain !== null && A !== null && Number.isFinite(got)) { const v = value(P.l, { [u]: got }); if (Number.isFinite(v)) return { ...slip(`With $${u} = ${small(tex(bare(own.side)))}$, $${small(tex(bare(P.l)))}$ is ${near(v, Number(v.toFixed(2))) && Math.abs(v) < 1e5 ? `$${numTex(v)}$` : v > plain ? "too big" : "too small"}${near(v, Number(v.toFixed(2))) && Math.abs(v) < 1e5 ? `, not $${numTex(plain)}$` : ""}.`), fresh: "line" } }
  return null
}
/** What a right line did to a line with the letter in a power (null: it has none). */
function didPower(P: Eq, T: Eq, u: string): string | null {
  if (!inPower(P, u)) return null
  const X = ups(P, u), Y = ups(T, u)
  const level = !!X && X.i === 1 && X.j === 1
  if (!inPower(T, u)) return level && X.a.how === "" && X.b.how === "" ? "Yes. The bases are the same, so the powers are equal." : "Yes. The powers have to be equal."
  if (X && Y && !level && Y.i === 1 && Y.j === 1) return `Yes. Both sides are powers of $${tex(Y.p)}$ now.`
  if (X && Y && X.a.how && !Y.a.how) return X.a.how === "times" ? "Yes. The two powers multiply." : X.a.how === "minus" ? "Yes. Dividing takes the powers away." : "Yes. Multiplying adds the powers."
  return PLAIN
}
/** A smaller question about a line with the letter in a power. */
function hintPower(q: Eq, u: string): Hint | null {
  const X = ups(q, u), at: Span[] = [[q.l.a, q.l.b], [q.r.a, q.r.b]]
  if (!X) return null
  const { a, b, p, i, j } = X
  if (a.base.k === "num" && b.base.k === "num" && (i > 1 || j > 1)) {
    const A = a.base.v, B = b.base.v, P0 = (p as { v: number }).v
    if (i === 1 && near(value(b.e, {}), 1)) return { k: "pick", say: `Which power of $${numTex(A)}$ is $${numTex(B)}$?`, ring: [at[1]], right: `$${A}^{${j}}$`, wrong: [...(Number.isInteger(B / A) && B / A !== j ? [{ t: `$${A}^{${B / A}}$`, say: `$${A} \\times ${B / A}$ is $${B}$, but a power multiplies $${A}$s together.` }] : []), { t: `$${A}^{${j - 1}}$`, say: `$${A}^{${j - 1}}$ is $${A ** (j - 1)}$.` }], yes: `Yes, $${A}^{${j}}$ is $${B}$.`, end: `Write $${B}$ that way in your line.` }
    const other = [A, B].find(x => x !== P0)!
    return { k: "pick", say: `Which number are $${numTex(A)}$ and $${numTex(B)}$ both powers of?`, ring: at, right: `$${P0}$`, wrong: [{ t: `$${other}$`, say: `That works for one of them. It has to work for both.` }], yes: `Yes, $${P0}$.`, end: `Write each side as a power of $${P0}$.` }
  }
  const how = [a, b].find(x => x.how)
  if (how) {
    const s = how === a ? 0 : 1
    if (how.how === "times") return { k: "pick", say: "A power of a power. What happens to the two powers?", ring: [at[s]], right: "They multiply", wrong: [{ t: "They add", say: "$(x^2)^3$ is $x^2 \\times x^2 \\times x^2$. That's $x^6$." }], yes: "Yes, they multiply.", end: "Now write your line." }
    return { k: "pick", say: `What happens to the powers when you ${how.how === "minus" ? "divide" : "multiply"}?`, ring: [at[s]], right: how.how === "minus" ? "Take one from the other" : "Add them", wrong: [how.how === "minus" ? { t: "Divide them", say: "Try $x^4 \\div x^2$ written out. Two are left." } : { t: "Multiply them", say: "Try $x^2 \\times x^3$ written out. It has five $x$s." }], yes: how.how === "minus" ? "Yes, top take away bottom." : "Yes, add them.", end: "Now write your line." }
  }
  return { k: "pick", say: `Both sides are powers of $${tex(p)}$. So what must be equal?`, ring: at, right: "The two powers", wrong: [{ t: `The $${tex(p)}$s`, say: "Those match already. Look at what is above them." }], yes: "Yes, the powers.", end: "Write an equation with only the powers in it." }
}

/** Mistakes that only quadratics have. */
function quadSlip(P: Eq, L: Line, u: string, S: number[], formula: boolean): Slip | null {
  if (formula) return null
  const slip = (kind: string, say: string, more: Partial<Slip> = {}): Slip => ({ kind, what: WHAT[kind], say, ...more })
  const zero = (n: N) => bare(n).k === "num" && near(value(n, {}), 0), s: Side | null = zero(P.r) ? "l" : zero(P.l) ? "r" : null, E = s ? bare(P[s]) : null
  const ones = L.parts.map(q => alone(q, u)), vals = ones.flatMap(a => (a ? values(a.side, {}) : []))
  if (E && ones.every(Boolean) && (E.k === "mul" || E.k === "pow")) {
    // (x − 6)(x + 5) = 0: each bracket is made 0
    const fs = factorsOf(E.k === "pow" ? E.n : E).map(bare).filter(f => letters(f).has(u))
    for (const x of vals) if (!S.some(y => near(x, y))) for (const f of fs) {
      const r = sols({ l: f, r: num(0) }, u)[0], b = tex(f), at: Span = [f.a, f.b], ts = itemsOf(f), c = ts.map(itemN).map(monoN).find(m => m && !Object.keys(m.e).length)?.c ?? 0, k = ts.map(itemN).map(monoN).find(m => m && Object.keys(m.e).length)?.c ?? 1
      if (r === undefined) continue
      // (a bracket whose own answer is there already isn't the one that went wrong)
      if (near(x, -r) && r !== 0 && !vals.some(y => near(y, r))) return slip("sign", `Put $${numTex(x)}$ into $${b}$. It doesn't make $0$.`, { links: [{ from: { at } }] })
      if (!near(k, 1) && [c, -c].some(y => near(x, y))) return slip("divide", `$${b} = 0$ still has a $${numTex(k)}$ multiplying $${u}$.`, { links: [{ from: { at } }] })
      if (!near(k, 1) && c && [k / c, -k / c].some(y => near(x, y))) return slip("divide", `$${b} = 0$ means $${monoTex({ c: k, e: { [u]: 1 } })} = ${numTex(-c)}$. Divide by the $${numTex(k)}$.`, { links: [{ from: { at } }] })
    }
  }
  // factorised, but the other side is not 0
  const other = [P.l, P.r].find(n => !letters(n).has(u)), X = other && [P.l, P.r].find(n => n !== other)
  if (!E && X && other && (bare(X).k === "mul") && factorsOf(bare(X)).filter(f => letters(f).has(u)).length > 1) {
    const c = value(other, {})
    for (const x of [...vals, ...L.parts.filter((_, i) => !ones[i]).flatMap(q => sols(q, u))]) if (factorsOf(bare(X)).some(f => letters(f).has(u) && near(value(f, { [u]: x }), c))) return slip("zero", `Two brackets can make $${numTex(c)}$ in many ways. Move the $${numTex(c)}$ first, so one side is $0$.`)
  }
  // one root of two
  for (const t of ["l", "r"] as const) {
    const F = bare(P[t]), B = P[flip(t)]
    if (F.k !== "pow" || !near(value(F.e, {}), 2) || letters(B).has(u)) continue
    if (L.parts.length === 1 && !ones[0] && sameLine(L.parts[0], { l: F.n, r: rootOf(B) })) return slip("root", "There are two square roots, so write $\\pm$ in front of it.")
  }
  return null
}

const between = (xs: number[]) => (xs[0] + xs[1]) / 2, apart = (xs: number[]) => Math.abs(xs[0] - xs[1]) / 2
/** (x − 3)² = 16, and then its root taken wrongly: the bracket was changed, or the number isn't the root of the other side. */
function rootTaken(P: Eq, L: Line, u: string): Slip | null {
  const sq = squareIs(P, u)
  if (!sq) return null
  const slip = (say: string, more: Partial<Slip>): Slip => ({ kind: "root", what: WHAT.root, say, ...more }), inner = bare(sq.F.n), n = numTex(sq.n)
  for (const q of L.parts) {
    const e: Side = letters(q.l).has(u) ? "l" : "r", d = q[flip(e)]
    if (letters(d).size || !letters(q[e]).has(u)) return null
    if (!same(q[e], inner) && !same(q[e], negOf(inner))) {
      if (alone(q, u) || !isSum(inner)) continue
      return slip(`The root of $(${tex(inner)})^2$ is $${tex(inner)}$. Keep it as it is.`, { links: [{ from: { at: [sq.F.a, sq.F.b] }, to: [q[e].a, q[e].b] }] })
    }
    for (const x of values(d, {})) if (Number.isFinite(x) && !near(x * x, sq.n, 1e-6)) {
      const X = held(numTex(x)), at = { caret: d.b, links: [{ from: { at: [P[flip(sq.s)].a, P[flip(sq.s)].b] as Span }, to: [d.a, d.b] as Span }] }
      return slip(hasRoot(d) ? `The line above has $${n}$. Check the number under your root.`
        : near(Math.abs(x), sq.n) ? `The $${n}$ needs a square root too.`
        : near(Math.abs(x), sq.n / 2) ? `That's half of $${n}$. What times itself makes $${n}$?`
        : `$${X} \\times ${X}$ is $${numTex(x * x)}$, not $${n}$.`, at)
    }
  }
  return null
}
/** x + 5 = ±√19, and then x with the 5 or the root wrong. */
function besidePm(P: Eq, Q: Eq, u: string, S: number[]): Slip | null {
  const o = alone(Q, u), e: Side = letters(P.l).has(u) ? "l" : "r", R = itemsOf(P[flip(e)]), ts = itemsOf(P[e]), c = ts.filter(t => !letters(t.n).has(u)), x = ts.filter(t => letters(t.n).has(u)), m = x.length === 1 ? monoN(itemN(x[0])) : null
  if (!o || !hasPm(o.side) || R.length !== 1 || R[0].sg !== 0 || c.length !== 1 || c[0].sg === 0 || !m || !near(m.c, 1) || S.length !== 2) return null
  const vs = values(o.side, {}), copy = (say: string, t: Item): Slip => ({ kind: "copy", what: WHAT.copy, say, links: [{ from: { at: spanOf(t) as Span } }] })
  if (vs.length !== 2) return null
  if (near(apart(vs), apart(S), 1e-6)) return near(between(vs), -between(S), 1e-6) ? { kind: "sign", what: WHAT.sign, say: `The $${signed(c[0])}$ crosses over, so it becomes $${crossed(c[0])}$.`, links: [{ from: { at: spanOf(c[0]) as Span } }] } : copy(`The line above has $${signed(c[0])}$. Check that number.`, c[0])
  return near(between(vs), between(S), 1e-6) ? copy(`The line above has $${shown(R[0])}$. Check your root.`, R[0]) : null
}
/** x − 3 = 4 or x − 3 = −4, and then one of the two solved wrongly (`k`: which line that was). */
function onePart(base: Line, L: Line, u: string, k: number): Slip | null {
  const right = base.parts.map(q => sols(q, u)), ones = L.parts.map(q => alone(q, u)), vs = ones.map(o => (o ? values(o.side, {}) : []))
  if (right.some(r => r.length !== 1) || vs.some(v => v.length !== 1 || !Number.isFinite(v[0]))) return null
  const bad = vs.findIndex(v => !right.some(r => near(r[0], v[0], 1e-6))), i = right.findIndex(r => !vs.some(v => near(v[0], r[0], 1e-6)))
  if (bad < 0 || i < 0) return null
  const q = base.parts[i], e: Side = letters(q.l).has(u) ? "l" : "r", ts = itemsOf(q[e]), x = ts.filter(t => letters(t.n).has(u)), c = ts.filter(t => !letters(t.n).has(u)), m = x.length === 1 ? monoN(itemN(x[0])) : null
  const at: Span = [ones[bad]!.from, ones[bad]!.to], slip = (kind: string, say: string): Slip => ({ kind, what: WHAT[kind], say, fresh: at, links: [{ from: { k, at: [q.a, q.b] }, to: at }] })
  const d = value(q[flip(e)], {}), n = c.length === 1 && c[0].sg !== 0 ? value(itemN(c[0]), {}) : NaN
  if (m && near(m.c, 1) && Number.isFinite(d + n)) return near(vs[bad][0], d + n, 1e-6) ? slip("sign", `The $${signed(c[0])}$ crosses over, so it becomes $${crossed(c[0])}$.`) : slip("number", `Work out $${numTex(d)} ${n > 0 ? "-" : "+"} ${numTex(Math.abs(n))}$ again.`)
  return slip("number", `Solve $${tex(q.l)} = ${tex(q.r)}$ again.`)
}

/** a, b and c, read off the last line that is a quadratic with 0 on one side, or as they are once every term is on one side (null: no line is a quadratic). `zero`: is one side 0 already? `k`: which line. */
export function abcOf(all: Line[], u: string): { abc: [number, number, number]; zero: boolean; k: number } | null {
  const nil = (n: N) => bare(n).k === "num" && near(value(n, {}), 0)
  for (let k = all.length - 1; k >= 0; k--) {
    // (0 = x² − 6x − 17 is the same as x² − 6x − 17 = 0)
    const q = all[k].parts[0], one = nil(q.l) ? q.r : nil(q.r) ? q.l : null, p = coefs(one ?? sumOf(q.l, negOf(q.r)), u)
    if (p) return { abc: !one && p[0] < 0 ? (p.map(x => -x) as [number, number, number]) : p, zero: !!one, k }
  }
  return null
}

/** A line with only numbers in it, beside the formula: b² − 4ac worked out on its own (null: it is nothing like that). */
function sideSum(v: string, L: Line, all: Line[], u: string): Read | null {
  const q = L.parts[0], p = abcOf(all, u)
  if (!p || L.parts.length > 1 || letters(q.l).size || letters(q.r).size) return null
  const [a, b, c] = p.abc, m = -4 * a * c, D = b * b + m, l = value(q.l, {}), r = value(q.r, {}), near2 = (x: number) => near(x, D)
  if (![l, r].every(Number.isFinite)) return null
  if (near2(l) && near2(r)) return { k: "right", v, say: "Yes. That goes under the root.", done: false }
  const four = `-4 \\times ${held(numTex(a))} \\times ${held(numTex(c))}`, slip = (say: string, at?: Span): Read => ({ k: "wrong", slip: { kind: "formula", what: WHAT.formula, say, ...(at ? { fresh: at, caret: at[1] } : {}) } })
  // the sum is right, and what it comes to is not
  if (near2(l) !== near2(r)) { const bad = near2(l) ? q.r : q.l, sum = near2(l) ? q.l : q.r; return slip(near(value(bad, {}), b * b - m) ? `$${four}$ is $${m > 0 ? "+" : ""}${numTex(m)}$.` : `Work out $${small(tex(sum))}$ again.`, [bad.a, bad.b]) }
  // c or b without its sign
  if ([l, r].some(x => near(x, b * b - m))) return slip(`$c$ is $${numTex(c)}$, so its sign goes in too.`)
  if ([l, r].some(x => near(x, m - b * b))) return slip(`$${held(numTex(b))}^2$ is $${numTex(b * b)}$. A square is never negative.`)
  return null
}

/** Answers from the quadratic formula with one thing wrong in it. */
function rootsSlip(all: Line[], L: Line, u: string, A: Ask): Slip | null {
  const ones = L.parts.map(q => alone(q, u))
  if (!ones.every(Boolean)) return null
  const slip = (say: string, more: Partial<Slip> = {}): Slip => ({ kind: "formula", what: WHAT.formula, say, ...more })
  const mine = ones.flatMap(o => values(o!.side, {}).map(x => ({ x, text: L.v.slice(o!.from, o!.to) })))
  const poly = abcOf(all, u)?.abc
  if (!poly) return null
  const [a, b, c] = poly, D = b * b - 4 * a * c, two = 2 * a, rooty = ones.some(o => hasRoot(o!.side))
  const right = [1, -1].map(s => (-b + s * Math.sqrt(D)) / two)
  if (mine.some(m => !Number.isFinite(m.x))) return rooty ? slip("That's the root of a negative number. Check the signs.") : null
  const fit = (x: number, s: number, text: string) => { const h = closeTo(x, s, text, placesOf(A, s)); return h !== null && h !== "short" && h !== "cut" }
  // one of the two answers is right
  const ok = mine.filter(m => right.some(s => fit(m.x, s, m.text)))
  if (ok.length && mine.length > 1 && !rooty) { const bad = mine.find(m => !ok.includes(m))!, at = ones.find(o => L.v.slice(o!.from, o!.to) === bad.text)!; return slip(`The $${numTex(ok[0].x)}$ is right. Work out the other one again.`, { fresh: [at.from, at.to] }) }
  const bT = numTex(b), four = `-4 \\times ${held(numTex(a))} \\times ${held(numTex(c))}`, m4 = -4 * a * c
  const sq = Math.sqrt(D), V: { v: (s: number) => number; say: string }[] = [
    { v: s => (b + s * sq) / two, say: `It starts with $-b$. Here $b$ is $${bT}$, so write $${numTex(-b)}$.` },
    { v: s => (-b + s * Math.sqrt(b * b - m4)) / two, say: `Under the root, $${four}$ is $${m4 > 0 ? "+" : ""}${numTex(m4)}$.` },
    { v: s => (-b + s * Math.sqrt(-b * b + m4)) / two, say: `$${held(bT)}^2$ is $${numTex(b * b)}$. A square is never negative.` },
    { v: s => -b + (s * sq) / two, say: `The $${numTex(two)}$ divides the whole top, the $${numTex(-b)}$ as well.` },
    { v: s => -b / two + s * sq, say: `The $${numTex(two)}$ divides the whole top, the root as well.` },
    { v: s => (-b + s * sq) / a, say: `The bottom is $2a$, so it's $2 \\times ${held(numTex(a))}$.` },
    { v: s => (-b + s * sq) / 2, say: `The bottom is $2a$, so it's $2 \\times ${held(numTex(a))}$.` },
    { v: s => -b + s * sq, say: `All of that is over $2a$, which is $${numTex(two)}$.` },
    { v: s => (-b + s * D) / two, say: `Take the square root of the $${numTex(D)}$.` },
    { v: s => -(-b + s * sq) / two, say: "Both signs are the wrong way round." },
  ]
  for (const w of V) {
    const vs = [1, -1].map(w.v)
    if (vs.every(Number.isFinite) && mine.every(m => vs.some(x => fit(m.x, x, m.text)))) return slip(w.say)
  }
  // −b and 2a are right: it is what stands under the root
  const inner = mine.length ? (mine[0].x * two + b) ** 2 : NaN
  if (rooty && mine.every(m => near((m.x * two + b) ** 2, inner, 1e-6))) return slip(`Work out what is under the root again, $${held(bT)}^2 ${m4 < 0 ? "-" : "+"} ${numTex(Math.abs(m4))}$.`)
  const last = alone(all[all.length - 1].parts[0], u), was = last && inPieces(last.side)
  // the formula piece by piece: −b, what is under the root, and the bottom
  const X = ones.length === 1 ? inPieces(ones[0]!.side) : null
  if (X) {
    const wants = [-b, D, two] as const, at = (n: N): Partial<Slip> => ({ caret: n.b, links: [{ to: [n.a, n.b] }] })
    for (const i of [0, 2, 1] as const) {
      const v = value(X[i], {}), w = wants[i]
      if (near(v, w)) continue
      const old = was && near(value(was[i], {}), w) ? bare(was[i]) : null
      if (old) return old.k === "num" ? { ...slip(`The line above has $${numTex(w)}$. Check that number.`, at(X[i])), kind: "copy", what: WHAT.copy } : slip(`Work out $${small(tex(old))}$ again.`, at(X[i]))
      return slip(i === 0 ? `It starts with $-b$. Here $b$ is $${bT}$, so write $${numTex(-b)}$.` : i === 2 ? `The bottom is $2a$, so it's $2 \\times ${held(numTex(a))}$.` : `Work out what is under the root again, $${held(bT)}^2 ${m4 < 0 ? "-" : "+"} ${numTex(Math.abs(m4))}$.`, at(X[i]))
    }
  }
  if (last && hasRoot(last.side)) return slip("That isn't what the line above comes to. Try it again on your calculator.")
  return null
}
/** (p ± √q) ÷ r: its p, its q and its r (null: it isn't written like that). */
function inPieces(n: N): [N, N, N] | null {
  const F = bare(n)
  if (F.k !== "div") return null
  const T = bare(F.n), ts = T.k === "sum" ? T.ts : [], root = ts.find(t => t.sg === 0 && bare(t.n).k === "root"), rest = ts.filter(t => t !== root)
  return root && rest.length === 1 && rest[0].sg !== 0 && !hasRoot(rest[0].n) && !hasRoot(F.d) ? [{ k: "sum", ts: rest, a: rest[0].s ?? rest[0].n.a, b: rest[0].n.b }, (bare(root.n) as { n: N }).n, F.d] : null
}
const hasRoot = (n: N): boolean => (n.k === "root" ? true : n.k === "sum" ? n.ts.some(t => hasRoot(t.n)) : n.k === "mul" ? n.fs.some(hasRoot) : n.k === "div" ? hasRoot(n.n) || hasRoot(n.d) : n.k === "par" || n.k === "pow" ? hasRoot(n.n) : false)

/** A wrong line of a formula tried with numbers: "With n = 2, m is 5. Yours gives n = 4.25 back." */
function withNumbers(Q: Eq, T: Eq, side: N | null, u: string): string | null {
  const dep = [Q.l, Q.r].map(bare).find(n => n.k === "var" && n.n !== u) as (N & { n: string }) | undefined
  if (!dep) return null
  const rhs = bare(Q.l).k === "var" && (bare(Q.l) as { n: string }).n === dep.n ? Q.r : Q.l, others = [...letters(rhs)].filter(l => l !== u && l !== dep.n)
  if (letters(rhs).has(dep.n) || others.length > 2) return null
  const neat = (n: number) => Number.isFinite(n) && (near(n, Number(n.toFixed(2))) || ratio(n)[1] < 12)
  for (const x of [2, 3, 4, 1, 5, 6, 7, 10]) for (const o of [[1, 2], [2, 1], [3, 1], [4, 2]]) {
    const env: Env = { [u]: x, ...Object.fromEntries(others.map((l, i) => [l, o[i]])) }, m = value(rhs, env), at = { ...env, [dep.n]: m }
    if (!neat(m)) continue
    const given = [`${u} = ${x}`, ...others.map((l, i) => `${l} = ${o[i]}`)].map(t => `$${t}$`).join(" and "), so = `Try numbers. With ${given}, $${dep.n}$ is $${numTex(m)}$.`
    if (side) { const back = value(side, at); if (neat(back) && !near(back, x)) return `${so} Yours gives $${u} = ${numTex(back)}$ back.`; continue }
    const a = value(T.l, at), b = value(T.r, at)
    if (neat(a) && neat(b) && !near(a, b)) return `${so} Your two sides are $${numTex(a)}$ and $${numTex(b)}$ then.`
  }
  return null
}

// ── what to ask a student who is stuck ───────────────────────────────────

const $ = (t: string) => `$${t}$`
/** A smaller question about the line, for the thing to do next. */
export function hintEq(v: string, A: Ask, T0: Truth): Hint | null {
  const L = readLine(v) as Line, q = L.parts[0], u = A.u, S: Side[] = ["l", "r"]
  const has = (n: N) => letters(n).has(u), zero = (n: N) => bare(n).k === "num" && near(value(n, {}), 0)
  const all = S.flatMap(s => itemsOf(q[s]).map(t => ({ t, s }))).filter(x => some(x.t))
  const quad = !T0.formula && T0.sols[0].length === 2
  if (L.parts.length > 1) return { k: "tell", say: `Solve each one for $${u}$.` }
  if (inPower(q, u)) return hintPower(q, u)
  // a sum with only numbers in it is worked out first: 3 × 5
  const prod = all.map(x => bare(x.t.n)).find(n => n.k === "mul" && !letters(n).size && v.slice(n.a, n.b).includes("×"))
  if (prod && prod.k === "mul" && prod.fs.length === 2) {
    const [a, b] = prod.fs.map(f => value(f, {})), F = numF
    return { k: "pick", say: `What is $${tex(prod)}$?`, ring: [[prod.a, prod.b]], right: $(F(a * b)), wrong: [{ t: $(F(a + b)), say: `That's $${F(a)} + ${b < 0 ? `(${F(b)})` : F(b)}$.` }, ...(a * b !== 0 ? [{ t: $(F(-a * b)), say: a < 0 && b < 0 ? "A negative times a negative is positive." : a * b < 0 ? "One of them is negative, so the answer is negative." : "Both are positive, so the answer is positive." }] : [])].filter(w => w.t !== $(F(a * b))), yes: `Yes, it's $${F(a * b)}$.`, end: "Now write the whole line." }
  }
  const own = alone(q, u)
  if (own && hasPm(own.side)) return (A.found?.length ? null : underRoot(own.side)) ?? { k: "tell", say: A.found?.length ? "You've used one of the signs. Now use the other one." : "Use the $+$ for one answer and the $-$ for the other.", ring: [[own.from, own.to]], end: A.found?.length ? "Write the other answer." : "Write one of them, then the other." }
  if (own) return { k: "tell", say: "It only has to be worked out now.", ring: [[own.from, own.to]] }

  // two numbers on the side without the letter go together before anything crosses: m/2 = 5 + 4
  const numbers = T0.formula ? undefined : S.find(x => { const ts = itemsOf(q[x]).filter(some); return ts.length > 1 && ts.every(t => t.sg !== 0 && bare(t.n).k === "num") })
  if (numbers) {
    const N1 = q[numbers], ns = itemsOf(N1).filter(some).map(t => t.sg * value(bare(t.n), {})), sum = ns.reduce((a, b) => a + b, 0), z = ns[ns.length - 1]
    const wrong = [
      { n: sum - 2 * z, say: ns.length === 2 ? `That's $${numTex(ns[0])} ${z > 0 ? "-" : "+"} ${numTex(Math.abs(z))}$.` : `Check the sign in front of the $${numTex(Math.abs(z))}$.` },
      { n: -sum, say: "The number is right. Check its sign." },
    ].filter((w, i, l) => !near(w.n, sum) && l.findIndex(x => near(x.n, w.n)) === i).map(w => ({ t: $(numTex(w.n)), say: w.say }))
    return { k: "pick", say: `What is $${small(tex(N1))}$?`, ring: [[N1.a, N1.b]], right: $(numTex(sum)), wrong, yes: `Yes, it's $${numTex(sum)}$.`, end: "Now write the whole line." }
  }

  // ── fractions first
  const fr = all.filter(x => factorsOf(x.t.n).some(f => bare(f).k === "div" && (has(f) || !T0.formula)))
  if (fr.length) {
    const bots = fr.map(x => bare((factorsOf(x.t.n).map(bare).find(f => f.k === "div") as N & { k: "div" }).d)), at = bots.map(d => [d.a, d.b] as Span), ds = bots.filter((d, i) => bots.findIndex(y => same(y, d)) === i)
    const nm = (d: N) => (isSum(d) ? `(${tex(d)})` : small(tex(d)))
    // one fraction, alone on its side
    if (fr.length === 1 && itemsOf(q[fr[0].s]).length === 1) {
      const d = nm(ds[0]), bare1 = small(tex(ds[0])), its = q[flip(fr[0].s)]
      return { k: "pick", say: `The $${bare1}$ divides. What does it do when it crosses?`, ring: at, right: "It multiplies", wrong: [{ t: "It divides", say: "It does the opposite when it crosses." }, { t: "It's taken away", say: `The $${bare1}$ isn't added on. It divides.` }], yes: "Yes, it does the opposite.", end: isSum(its) ? `Put the other side in brackets and multiply it by $${d}$.` : isSum(ds[0]) ? `Multiply the other side by $${d}$, in brackets.` : "Now write your line." }
    }
    if (fr.length === 2 && all.length === 2 && fr[0].s !== fr[1].s) return { k: "pick", say: "How do you clear both fractions at once?", ring: at, right: "Multiply each top by the other bottom", wrong: [{ t: "Multiply the two tops together", say: "Then the bottoms are still there." }], yes: "Yes. That clears both.", end: "Now write your line." }
    const ms = ds.map(monoN), nums = ms.every(m => m && !Object.keys(m.e).length)
    // m over 2, and numbers beside it: the numbers go first, and the fraction is left till last
    if (fr.length === 1 && nums && has(fr[0].t.n) && all.every(x => x.t === fr[0].t || !has(x.t.n)) && itemsOf(q[fr[0].s]).length > 1) return undo(q, u)
    // terms and fractions together: everything is multiplied by one thing
    if (nums) {
      const cs = ms.map(m => Math.round(m!.c)), l = cs.reduce((a, b) => lcm(a, b), 1), add = cs.reduce((a, b) => a + b, 0), big = Math.max(...cs)
      const wrong = [...(cs.length > 1 ? [{ t: $(`${add}`), n: add }] : []), ...(big !== l ? [{ t: $(`${big}`), n: big }] : [])].filter(w => w.n !== l).map(w => ({ t: w.t, say: `$${cs.find(c => w.n % c) ?? cs[0]}$ doesn't go into $${w.n}$.` }))
      if (!wrong.length) wrong.push({ t: $(`${l + 1}`), say: `$${l}$ doesn't go into $${l + 1}$.` })
      return { k: "pick", say: `What do you multiply every term by, to clear the fraction${fr.length > 1 ? "s" : ""}?`, ring: at, right: $(`${l}`), wrong, yes: `Yes, $${l}$.`, end: "Every term, on both sides." }
    }
    const D = ds.map(nm).join("")
    return { k: "pick", say: `What do you multiply every term by, to clear the fraction${fr.length > 1 ? "s" : ""}?`, ring: at, right: $(D), wrong: ds.length > 1 ? [{ t: $(nm(ds[0])), say: `Then the $${small(tex(ds[1]))}$ is still on the bottom.` }] : bare(ds[0]).k === "var" ? [{ t: $(small(tex(topOf(fr[0].t.n)))), say: `That's the top. The bottom is $${tex(ds[0])}$.` }] : [{ t: $(u), say: `The bottom is $${small(tex(ds[0]))}$, all of it.` }], yes: "Yes. That clears every bottom.", end: "Every term, on both sides." }
  }

  // ── a quadratic
  if (quad) {
    const s = S.find(x => zero(q[flip(x)]))
    const sq = S.find(x => bare(q[x]).k === "pow" && has(q[x]) && !has(q[flip(x)]))
    if (sq) return { k: "pick", say: "What undoes the square?", ring: [[q[sq].a, q[sq].b]], right: "A square root", wrong: [{ t: "Halving", say: "$3^2$ is $9$, and half of $9$ isn't $3$." }], yes: "Yes. There are two of them, $+$ and $-$.", end: "Now write your line, with $\\pm$." }
    const pm = S.find(x => hasPm(q[x]))
    if (pm) return A.found?.length ? { k: "tell", say: "You've used one of the signs. Now use the other one.", ring: [[q[pm].a, q[pm].b]], end: "Write the other answer." } : undo(q, u)
    // the letter is in one square and nowhere else: that is left on its own
    const only = all.filter(x => has(x.t.n)), inside = only.length === 1 ? factorsOf(only[0].t.n).map(bare).filter(has) : []
    if (inside.length === 1 && inside[0].k === "pow") { const h = undo(q, u); if (h) return h }
    if (!s) {
      // brackets are multiplied out first
      for (const x of S) if (hasProduct(q[x])) { const h = hintFor(bare(q[x]), "expanded"); if (h) return h }
      const formula = decimal(A) || A.surd
      return { k: "pick", say: `There's ${/[aefhilmnorsx]/.test(u) ? "an" : "a"} $${u}^2$ now. What should one side be?`, ring: S.map(x => [q[x].a, q[x].b] as Span), right: "$0$", wrong: [{ t: "It doesn't matter", say: formula ? "The formula only works when the other side is $0$." : "Two brackets tell you their values only when they make $0$." }], yes: `Yes, $0$. Then you can ${A.surd ? "complete the square" : formula ? "use the formula" : "find the brackets"}.`, end: "Move every term to one side." }
    }
    const E = bare(q[s])
    if (E.k === "mul" || E.k === "pow") {
      // (the bracket whose answer is not on the page yet)
      const fs = factorsOf(E.k === "pow" ? E.n : E).map(bare).filter(x => has(x) && !A.found?.some(y => near(y, sols({ l: x, r: num(0) }, u)[0] ?? NaN))), f = fs.find(isSum)
      if (!f && fs.length && A.found?.length) return { k: "pick", say: `What else makes $${tex(E)}$ equal to $0$?`, ring: [[E.a, E.b]], right: `$${u} = 0$`, wrong: [{ t: `$${u} = 1$`, say: `Put $1$ in, and it makes $${numTex(value(E, { [u]: 1 }))}$.` }], yes: `Yes. The $${u}$ in front makes it $0$.`, end: "Write that answer too." }
      if (f) {
        const r = sols({ l: f, r: num(0) }, u)[0], ms = itemsOf(f).map(itemN).map(monoN), k = ms.find(m => m && Object.keys(m.e).length)?.c ?? 1, c = ms.find(m => m && !Object.keys(m.e).length)?.c ?? 0, F = numF
        const wrong = [{ x: -r, say: `Put $${F(-r)}$ in, and it makes $${numTex(value(f, { [u]: -r }))}$.` }, ...(near(k, 1) ? [] : [{ x: -c, say: `Then $${monoTex({ c: k, e: { [u]: 1 } })}$ would be $${numTex(-c * k)}$.` }])].map(w => ({ t: `$${u} = ${F(w.x)}$`, say: w.say }))
        return { k: "pick", say: `What makes $${tex(f)}$ equal to $0$?`, ring: [[f.a, f.b]], right: `$${u} = ${F(r)}$`, wrong, yes: A.found?.length ? "Yes, so that's the other answer." : "Yes, so that's one answer.", end: A.found?.length ? "Write it under the first one." : "Write it, then find the other one." }
      }
      return null
    }
    const disc = !decimal(A) && !A.surd
    if (disc) { const h = hintFor(E, "factorised"); if (h) return h }
    if (A.surd) return hintFor(E, "square")
    const c = coefs(E, u)
    if (c) return { k: "pick", say: "Which numbers are $a$, $b$ and $c$ here?", ring: [[E.a, E.b]], right: $(c.map(numTex).join(",\\ ")), wrong: [{ t: $(c.map((x, i) => numTex(i && x < 0 ? -x : i && c.every(y => y > 0) ? -x : x)).join(",\\ ")), say: "Each number keeps the sign in front of it." }], yes: "Yes, with their signs.", end: "Put them into the formula." }
  }

  // ── brackets with the letter in them
  for (const s of S) if (hasProduct(q[s]) && itemsOf(q[s]).some(t => (hasProduct(t.n) || (bare(t.n) !== t.n && isSum(t.n))) && has(t.n))) {
    const ts = itemsOf(q[s]), only = ts.length === 1 && !has(q[flip(s)]) ? factorsOf(bare(ts[0].n)) : null
    // u(t − 5) = 2t: the bracket divides
    const b = only?.find(f => isSum(f) && !has(f))
    if (b && only) return { k: "pick", say: `The bracket multiplies $${u}$. What does it do when it crosses?`, ring: [[b.a, b.b]], right: "It divides", wrong: [{ t: "It multiplies", say: "It does the opposite when it crosses." }, { t: "It's taken away", say: `It isn't added to $${u}$. It multiplies it.` }], yes: "Yes, it does the opposite.", end: "All of it goes on the bottom." }
    const inside = T0.formula && only ? only.filter(has) : [], k = only?.filter(f => !has(f)) ?? []
    if (inside.length === 1 && isSum(inside[0]) && k.length) {
      const c = small(tex(bare(mulOf(...k))))
      return { k: "pick", say: `The $${c}$ multiplies. What does it do when it crosses?`, ring: [[k[0].a, k[k.length - 1].b]], right: "It divides", wrong: [{ t: "It multiplies", say: "It does the opposite when it crosses." }, { t: "It's taken away", say: `The $${c}$ isn't added to the bracket. It multiplies it.` }], yes: "Yes, it does the opposite.", end: "Now write your line." }
    }
    const h = hintFor(q[s], "expanded")
    if (h) return h
  }
  // ── the letter in more than one term
  const us = all.filter(x => has(x.t.n))
  // the same square on both sides: it goes
  if (!T0.formula) for (const a of us) {
    const b = a.s === "l" && us.find(x => x.s === "r" && same(itemN(x.t), itemN(a.t))), m = monoN(itemN(a.t))
    if (b && m && (m.e[u] ?? 0) === 2) { const t = small(tex(itemN(a.t))); return { k: "pick", say: `There's $${t}$ on both sides. What happens to them?`, ring: [spanOf(a.t) as Span, spanOf(b.t) as Span], right: "They cancel", wrong: [{ t: `They make $${monoTex({ c: 2 * m.c, e: m.e })}$`, say: `When one crosses, it changes sign. $${t} - ${t}$ is $0$.` }], yes: "Yes, both of them go.", end: "Write the line without them." } }
  }
  if (us.length > 1 && T0.formula) {
    if (us.some(x => x.s !== us[0].s)) return { k: "pick", say: `The $${u}$ is on both sides. What comes first?`, ring: us.map(x => spanOf(x.t) as Span), right: `Every $${u}$ term on one side`, wrong: [{ t: `Divide both sides by $${u}$`, say: "Then it's under the other terms instead." }], yes: "Yes, and the other terms on the other side.", end: "Change the sign of each one that crosses." }
    const mixed = all.find(x => x.s === us[0].s && !has(x.t.n))
    if (!mixed) return { k: "pick", say: `The $${u}$ is in ${us.length === 2 ? "two" : numTex(us.length)} terms. How do you get it in one place?`, ring: us.map(x => spanOf(x.t) as Span), right: `Take $${u}$ out as a factor`, wrong: [{ t: `Divide by $${u}$`, say: `Then the $${u}$ has gone altogether.` }], yes: `Yes. Then $${u}$ is written once.`, end: "What's left of each term goes in a bracket." }
  }
  if (us.length > 1 && !T0.formula) {
    const two = S.find(s => us.filter(x => x.s === s).length > 1)
    if (two) { const h = hintFor(q[two], "simplified"); if (h) return h }
  }
  return undo(q, u)
}
/** The top of the fraction in a term. */
const topOf = (n: N) => bare((factorsOf(n).map(bare).find(f => f.k === "div") as N & { k: "div" }).n)
/** The formula with its numbers in: what is under the root comes first (null: that is one number already). */
function underRoot(side: N): Hint | null {
  const X = inPieces(side), R = X && bare(X[1])
  if (!R || R.k === "num" || R.k !== "sum" || letters(R).size) return null
  const ts = itemsOf(R), v = value(R, {}), rest = ts.slice(1).reduce((a, t) => a + t.sg * value(t.n, {}), 0), first = v - rest
  if (![v, rest].every(Number.isFinite)) return null
  return { k: "pick", say: `What is $${small(tex(R))}$?`, ring: [[R.a, R.b]], right: `$${numTex(v)}$`, wrong: near(rest, 0) ? [] : [{ t: `$${numTex(first - rest)}$`, say: rest > 0 ? `A negative times a negative is positive, so that's $+${numTex(rest)}$.` : `That's $${numTex(first)} + ${numTex(-rest)}$. It should be $${numTex(first)} - ${numTex(-rest)}$.` }], yes: `Yes, it's $${numTex(v)}$.`, end: "Now write the line with one number under the root." }
}
/** A number as a fraction where that is neater: −3/2. */
const numF = (x: number) => { const [p, q] = ratio(x); return q > 1 && q < 20 ? `${p < 0 ? "-" : ""}\\tfrac{${Math.abs(p)}}{${q}}` : numTex(x) }
/** a, b and c of ax² + bx + c. */
export function coefs(E: N, u: string): [number, number, number] | null { const r = rat(E, u, {}); return r && r[1].length === 1 && r[0].length === 3 ? [r[0][2] / r[1][0], r[0][1] / r[1][0], r[0][0] / r[1][0]] : null }

/** The last thing done to the letter is undone first. */
function undo(q: Eq, u: string): Hint | null {
  const s: Side = letters(q.l).has(u) ? "l" : "r", F = bare(q[s]), its = itemsOf(q[flip(s)]).filter(some)
  if (letters(q[flip(s)]).has(u)) {
    const us = (["l", "r"] as const).flatMap(x => itemsOf(q[x]).filter(t => letters(t.n).has(u)).map(t => ({ t, x })))
    return { k: "tap", say: `Which $${u}$ term could cross over?`, taps: us.map(({ t }) => ({ at: spanOf(t) as Span, say: null, next: whatBecomes(t) })), yes: "Yes, that one can.", end: "Now write your line." }
  }
  if (F.k === "sum" && F.ts.length > 1) {
    const mine = F.ts.filter(t => letters(t.n).has(u)), rest = F.ts.filter(t => !letters(t.n).has(u) && some(t)), keep = mine.map(shown).join(" + ").replace(/\+ -/g, "- ")
    if (!rest.length) return null
    return {
      k: "tap", say: `What has to cross over to leave $${keep}$ alone?`, yes: "Yes, that one.", end: "Now write your line.",
      taps: [...rest.map(t => ({ at: spanOf(t) as Span, say: null, next: whatBecomes(t) })), ...mine.map(t => ({ at: spanOf(t) as Span, say: `The $${shown(t)}$ can stay. Look at what is with it.` })), ...its.map(t => ({ at: spanOf(t) as Span, say: `The $${shown(t)}$ is on the other side already.` }))],
    }
  }
  if (F.k === "pow" && !letters(F.e).has(u)) { const p = value(F.e, {}); return { k: "pick", say: near(p, 2) ? "What undoes the square?" : near(p, 3) ? "What undoes the cube?" : "What undoes the power?", ring: [[F.a, F.b]], right: near(p, 3) ? "A cube root" : "A square root", wrong: [{ t: near(p, 3) ? "Dividing by $3$" : "Halving", say: near(p, 3) ? "$2^3$ is $8$, and a third of $8$ isn't $2$." : "$3^2$ is $9$, and half of $9$ isn't $3$." }], yes: "Yes. Take it of the whole other side.", end: "Now write your line." } }
  if (F.k === "root") return { k: "pick", say: `What undoes the ${F.i === 2 ? "square" : "cube"} root?`, ring: [[F.a, F.b]], right: F.i === 2 ? "Squaring" : "Cubing", wrong: [{ t: F.i === 2 ? "Doubling" : "Multiplying by $3$", say: F.i === 2 ? "$\\sqrt{9}$ is $3$, and double $3$ isn't $9$." : "$\\sqrt[3]{8}$ is $2$, and three $2$s aren't $8$." }], yes: `Yes. ${F.i === 2 ? "Square" : "Cube"} the whole of both sides.`, end: "Now write your line." }
  const m = moves(q[s], u).find(x => letters(x.rest).has(u))
  if (m) {
    const f = small(tex(bare(m.f).k === "sum" && !isSum(m.f) ? m.f : bare(m.f))), h = f.startsWith("-") ? `(${f})` : f, at: Span = m.f.b > m.f.a ? [m.f.a, m.f.b] : [q[s].a, q[s].b]
    return { k: "pick", say: `The $${f}$ multiplies $${small(tex(m.rest))}$. What does it do when it crosses?`, ring: [at], right: $(`\\div ${h}`), wrong: [{ t: $(f.startsWith("-") ? `+${f.slice(1)}` : `-${f}`), say: `The $${f}$ isn't added to $${small(tex(m.rest))}$. It multiplies it.` }, { t: $(`\\times ${h}`), say: "It does the opposite when it crosses." }], yes: "Yes, it turns into a divide.", end: its.length > 1 ? "Divide the whole of the other side." : "Now write your line." }
  }
  return null
}
const whatBecomes = (t: Item): Hint => { const s = signed(t), c = crossed(t); return { k: "pick", say: `What does $${s}$ become when it crosses?`, ring: [spanOf(t) as Span], right: $(c), wrong: [{ t: $(/^[-+]/.test(s) ? s : `+${s}`), say: "It changes its sign when it crosses the $=$." }], yes: `Yes, it becomes $${c}$.`, end: "Now write your line." } }

