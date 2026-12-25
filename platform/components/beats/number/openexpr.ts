/**
 * Lines that all equal the question, on the open board: expand and simplify,
 * factorise, algebraic fractions, indices, completing the square, and a value
 * worked out from a formula.
 *
 * The = is there already, and the student writes what comes after it. A line
 * is right when it comes to the same as the question at any numbers, so every
 * way of doing it counts. A wrong line is compared with the usual mistakes on
 * the line above it (openslips.ts); if it is none of them, the board says
 * which term is out, what the student's brackets multiply out to, or what the
 * two lines come to at one number. Nothing here draws anything.
 */

import {
  type Env, type Item, type Mono, type N,
  ENVS, bare, divOf, factorsOf, hasProduct, held, isSum, itemN, itemsOf, letters, monoN, monoTex, mulOf, near, num, numTex, ofMono, parse, polyN, polyTexN, raised, ratio, same, sameLetters, small, spanOf, sumOf, sumTex, termTex, tex, typed, value, workTex, negOf } from "./openmath"
import { type Made, gcd, lcm, negSay, slipsOf } from "./openslips"
import { type Poly, commonOf, factorLeft, factorisesMore, fracLeft } from "./poly"
import { type Begun, type Hint, type Judged, type Kind, type Slip, type Span, mendAt, modelLine, padFor } from "./openkind"

export type Form = "simplified" | "expanded" | "factorised" | "fraction" | "index" | "square" | "number" | "any"
export interface Expr {
  /** the question, as it would be typed: 3(2x−3)+5(x+2) */
  from: string
  form: Form
  /** one good way to do it, line by line; [ ] is what the student is left to write when a line is started for them */
  model: string[]
  /** how the question is drawn, when not as typed; and what stands left of its = (r, for r = 4p − 3t) */
  tex?: string
  left?: string
  /** the numbers the letters stand for (a formula to work out) */
  at?: Env
  /** extra keys (the form's own are there already) */
  ops?: string[]
  vars?: string[]
  /** mistakes of this question's own: a wrong line, and what to say about it */
  slips?: { v: string; say: string; kind?: string }[]
  /** hints of this question's own, by the line they are about (as typed; "" is any line) */
  hints?: Record<string, Hint>
  cols?: Record<string, string>
  /** the answer may be left as it is at any of these */
  also?: string[]
  /** what to say when it is done (default: Yes, it's ...) */
  end?: string
}

const OPS: Record<Form, string[]> = { simplified: ["x²"], expanded: ["x²"], factorised: ["x²"], fraction: ["x²", "÷"], index: ["xⁿ", "÷"], square: ["x²"], number: ["×", "÷"], any: ["x²", "÷"] }
/** What to check next time, after each kind of slip. */
const WHAT: Record<string, string> = {
  sign: "a sign", bracket: "multiplying out a bracket", pair: "the four products of two brackets", square: "squaring a bracket", unlike: "like terms", number: "working out the numbers", lost: "a term that got left out",
  power: "the index rules", copy: "copying the line above", fraction: "adding fractions", cancel: "cancelling", root: "a root", factor: "the numbers in the brackets", divide: "dividing",
}

// ── is it finished? ──────────────────────────────────────────────────────

const toPoly = (n: N): Poly | null => { const p = polyN(n); return p && Object.fromEntries([...p.values()].map(m => [Object.keys(m.e).sort().map(l => (m.e[l] === 1 ? l : `${l}^${m.e[l]}`)).join(""), m.c])) }
/** As the older helpers read it. */
const plain = (v: string) => raised(v).replace(/\^\{1\}/g, "")
/** A term written the long way: 1x, x × 3, xx. */
function untidy(v: string, n: N): string | null {
  if (/(^|[^\d.])1[a-zA-Z]/.test(v)) return "Write the letter on its own, without a $1$ in front."
  for (const t of itemsOf(n)) {
    const fs = factorsOf(t.n), m = monoN(t.n)
    if (!m || t.n.k === "div") continue
    if (fs.filter(f => f.k === "num").length > 1 || fs.some((f, i) => f.k === "num" && i > 0)) return `Write $${small(tex(t.n))}$ as $${monoTex(m)}$.`
    const ls = fs.filter(f => f.k === "var" || (f.k === "pow" && f.n.k === "var")).map(f => (f.k === "var" ? f.n : (f as { n: { n: string } }).n.n))
    if (new Set(ls).size < ls.length) return `Write $${small(tex(t.n))}$ as $${monoTex(m)}$.`
  }
  return null
}
const isDiv = (n: N): n is N & { k: "div" } => bare(n).k === "div"
/** Something is left to do to a line that is right (null: it is finished), said as praise and then what is still true of it. */
export function leftIn(v: string, T: N, form: Form, Q: N): string | null {
  if (form === "any") return null
  if (form === "number") return letters(T).size || (T.k !== "num" && !(T.k === "sum" && T.ts.length === 1 && T.ts[0].n.k === "num") && !loneFraction(T)) || (loneFraction(T) && cancels(T)) ? "Yes. Now work it out." : null
  if (form === "index") return indexLeft(v, T)
  if (form === "square") {
    const ts = itemsOf(T), sq = ts.filter(t => squareOf(t.n)), rest = ts.filter(t => !squareOf(t.n))
    return sq.length === 1 && rest.length <= 1 && rest.every(t => t.n.k === "num" || (loneFraction(t.n) && !cancels(t.n))) && !letters(sumOf(...rest.map(itemN), num(0))).size ? null : "Yes. Now put the numbers together."
  }
  if (form === "factorised") {
    const left = factorLeft(plain(v), toPoly(Q) ?? {})
    if (!left) return null
    return T.k === "mul" || T.k === "pow" ? "Yes. It isn't fully factorised yet." : "Yes. That line is right."
  }
  if (form === "fraction") {
    if (!isDiv(T)) { const p = polyN(T); return p && T.k !== "sum" ? null : T.k === "sum" && !hasDiv(T) && !hasProduct(T) && itemsOf(T).length === polyN(T)?.size ? null : "Yes. Now make it one fraction." }
    const F = bare(T) as N & { k: "div" }
    if (hasDiv(F.n) || hasDiv(F.d)) return "Yes. That line is right."
    if (F.n.k !== "mul" && isSum(F.n) && (hasProduct(F.n) || itemsOf(F.n).length > (polyN(F.n)?.size ?? 99))) return hasProduct(F.n) ? "Yes. The top still has brackets to multiply out." : "Yes. The top still has like terms in it."
    return cancels(T) || fracLeft(plain(v)) ? CANCELS : null
  }
  if (hasProduct(T)) return "Yes. There's still a bracket to multiply out."
  const p = polyN(T)
  if (p && itemsOf(T).length > p.size) return "Yes. There are still like terms in it."
  const u = untidy(v, T)
  return u ? `Yes. ${u}` : null
}
const hasDiv = (n: N): boolean => (n.k === "div" ? true : n.k === "sum" ? n.ts.some(t => hasDiv(t.n)) : n.k === "mul" ? n.fs.some(hasDiv) : n.k === "par" || n.k === "root" || n.k === "pow" ? hasDiv(n.n) : false)
const loneFraction = (n: N): boolean => { const b = bare(n.k === "sum" && n.ts.length === 1 ? n.ts[0].n : n); return b.k === "div" && [b.n, b.d].every(x => /^−?\d+$/.test(typed(bare(x)))) }
/** A bracket that is a factor of the top and of the bottom. */
const sharesBracket = (n: N): boolean => { const F = bare(n); return F.k === "mul" ? F.fs.some(f => bare(f).k === "div") : F.k === "div" && factorsOf(bare(F.n)).some(f => isSum(f) && factorsOf(bare(F.d)).some(g => isSum(g) && same(bare(f), bare(g)))) }
/** The number and letters that go into every term. */
const common = (n: N): Mono | null => { const p = polyN(n); if (!p) return null; const c = commonOf(toPoly(n)!), [k] = Object.keys(c); return monoN(parse(`${c[k]}${k.replace(/\^(\d+)/g, "^{$1}")}`)!) }
/** Does the same number, letter or bracket go into the top and the bottom? */
function cancels(n: N): boolean {
  const F = bare(n.k === "sum" && n.ts.length === 1 ? n.ts[0].n : n)
  if (F.k !== "div") return false
  const a = common(F.n), b = common(F.d)
  if (a && b && (gcd(Math.round(a.c), Math.round(b.c)) > 1 || Object.keys(a.e).some(l => b.e[l]))) return true
  return factorsOf(bare(F.n)).some(f => isSum(f) && factorsOf(bare(F.d)).some(g => isSum(g) && (same(bare(f), bare(g)) || same(bare(f), mulOf(num(-1), bare(g))))))
}
/** (x + p)² : the bracket that is squared, if the term is one. */
const squareOf = (n: N): N | null => { const fs = factorsOf(n), p = fs.find(f => f.k === "pow" && isSum(f.n) && near(value(f.e, {}), 2)); return p && fs.every(f => f === p || f.k === "num") ? bare((p as { n: N }).n) : null }
function indexLeft(v: string, T: N): string | null {
  const m = monoN(T)
  if (!m) return "Yes. That line is right."
  if (/\)(\^\{|²|³)/.test(v)) return "Yes. That line is right."
  if (/\^\{[^}]*[\d)][+−×][^}]*\}/.test(v)) return "Yes. Now work out the power."
  if (/(^|[^a-zA-Z\d.{])\d+(\.\d+)?(\^\{|²|³)/.test(v)) return "Yes. Now work out the number with its power."
  const out = v.replace(/\^\{[^}]*\}/g, ""), twice = [...new Set(out.match(/[a-zA-Z]/g) ?? [])].find(ch => out.split(ch).length > 2)
  if (twice) return "Yes. Each letter should come only once at the end."
  if (/[a-zA-Z]\^\{1\}/.test(v)) return "Yes. A power of $1$ is not written."
  if (/\^\{0\}/.test(v)) return "Yes. Anything to the power $0$ is $1$."
  if ((out.match(/\d+(\.\d+)?/g) ?? []).length > 1 && /×|÷/.test(out) && !loneNumbers(T)) return "Yes. Now work out the numbers."
  if (/(^|[^\d.])1[a-zA-Z]/.test(v)) return "Yes. Write the letter without a $1$ in front."
  return null
}
/** Its numbers are one fraction already in its lowest terms: x⁹ ÷ 8, 3a ÷ 4. */
const loneNumbers = (T: N) => { const F = bare(T); if (F.k === "mul") { const ns = factorsOf(F).filter(f => bare(f).k === "num" || loneFraction(f)); return ns.length === 1 && !cancels(ns[0]) && !factorsOf(F).some(f => f !== ns[0] && bare(f).k === "div") } if (F.k !== "div") return false; const a = monoN(F.n), b = monoN(F.d), one = (n: N) => factorsOf(bare(n)).filter(f => f.k === "num").length <= 1; return !!a && !!b && one(F.n) && one(F.d) && (near(b.c, 1) || gcd(Math.round(a.c), Math.round(b.c)) === 1) }

// ── a line that is right ─────────────────────────────────────────────────

const PLAIN = "Yes. That line is right.", CANCELS = "Yes. It still cancels down."
/** How many brackets a fraction (or a product of fractions) has as factors of its tops and bottoms. */
const madeOf = (n: N): number => { const F = bare(n); return (F.k === "mul" ? F.fs : [F]).reduce((a, f) => { const g = bare(f); return a + (g.k === "div" ? [g.n, g.d] : [g]).reduce((b, x) => b + (bare(x).k === "mul" || bare(x).k === "pow" ? factorsOf(bare(x)).filter(y => isSum(y) || (y.k === "pow" && isSum(y.n))).length : 0), 0) }, 0) }
/** The same for a line of algebraic fractions. */
function fractionDid(P: N, T: N): string {
  const p = bare(P), t = bare(T), one = (n: N) => n.k === "div"
  if ((p.k === "mul" || p.k === "div") && (t.k === "mul" || t.k === "div") && madeOf(t) > madeOf(p)) return "Yes. That's factorised right."
  if (p.k === "sum" && one(t)) return "Yes. That's one fraction now."
  if (p.k === "mul" && one(t) && !same((t as N & { k: "div" }).n, num(1))) return "Yes. That's one fraction now."
  return PLAIN
}
const COUNT: Record<number, string> = { 4: "four", 6: "six", 8: "eight", 9: "nine" }
/** What a right line did, in a few words. */
export function didWhat(P: N, T: N, form: Form): string {
  const products = (n: N): N[] => itemsOf(n).filter(t => hasProduct(t.n) || (bare(t.n) !== t.n && isSum(t.n))).map(t => itemN(t))
  const was = products(P), now = products(T)
  if (was.length && now.length < was.length) {
    const p = polyN(T)
    if (was.length - now.length > 1) return p && itemsOf(T).length === p.size ? "Yes. That's two steps in one line." : "Yes. Both brackets are multiplied out."
    const one = itemsOf(P).find(t => hasProduct(t.n) || (bare(t.n) !== t.n && isSum(t.n)))!, fs = factorsOf(one.n), sums = fs.filter(isSum), k = monoN(mulOf(...fs.filter(f => !isSum(f)), num(one.sg || 1)))
    if (squareOf(one.n)) return "Yes. That's the bracket times itself."
    if (sums.length === 2 && fs.length === 2) { const n = sums.reduce((a, s) => a * itemsOf(s).length, 1); return itemsOf(T).length >= n ? `Yes. All ${COUNT[n] ?? $(`${n}`)} products are there.` : "Yes. That's worked out right." }
    if (sums.length === 1 && k && !near(k.c, 1) && itemsOf(sums[0]).length === 2) return near(k.c, -1) && !Object.keys(k.e).length ? "Yes. The minus changes both signs." : `Yes. The $${monoTex(k)}$ multiplies both terms.`
  }
  // three brackets: two of them multiplied out, or the like terms inside one put together
  if (was.length === 1 && now.length === 1 && itemsOf(P).length === 1 && itemsOf(T).length === 1) {
    const a = factorsOf(bare(was[0])).filter(isSum), b = factorsOf(bare(now[0])).filter(isSum), size = (l: N[]) => l.reduce((n, s) => n + itemsOf(s).length, 0)
    if (a.length === 3 && b.length === 2) return "Yes. Two are multiplied out, and one is left."
    if (a.length === 2 && b.length === 2 && size(b) < size(a)) return "Yes. The like terms are together."
  }
  if (form === "fraction") return fractionDid(P, T)
  if (form === "factorised") {
    const p = itemsOf(P), t = itemsOf(T), brs = t.map(x => factorsOf(x.n).filter(isSum))
    if (p.length === 4 && t.length === 4 && !was.length && !now.length) { const M = t.map(x => monoN(itemN(x))); return M.every(Boolean) && partners(M as Mono[]).includes(1) ? "Yes. Now each pair shares something." : PLAIN }
    if (t.length === 2 && brs.every(x => x.length === 1)) { const [a, b2] = brs.map(x => bare(x[0])); if (same(a, b2)) return typed(a) === typed(b2) ? "Yes. Both parts have the same bracket now." : `Yes. $${tex(a)}$ and $${tex(b2)}$ are the same bracket.` }
    if (p.length === 4 && t.length === 3 && now.length === 1) return "Yes. That's one pair. Now the other two."
  }
  if (form === "index") {
    const X = bare(P), Y = bare(T)
    if (X.k === "pow" && Y.k === "pow" && !letters(X.e).size && !letters(Y.e).size) {
      const p = value(X.e, {}), q = value(Y.e, {})
      if (p < 0 && q > 0) return "Yes. It's turned over, so the index is positive now."
      if (near(p, q)) return "Yes. The bracket is simpler now."
    }
    return PLAIN
  }
  const like = (n: N) => { const ms = itemsOf(n).map(t => (t.sg === 0 ? null : monoN(itemN(t)))); return ms.every(Boolean) && ms.every((m, i) => { const j = ms.findIndex(x => sameLetters(x!, m!)); return ms.slice(j, i).every(x => sameLetters(x!, m!)) }) }
  if (!was.length && itemsOf(P).length === itemsOf(T).length && like(T) && !like(P)) return "Yes. The like terms are side by side."
  return PLAIN
}

// ── a line that is wrong ─────────────────────────────────────────────────

/** Every term of every sum in a line, and the line itself. */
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
const caretOf = (t: Item, mend?: "sign" | "end") => (mend === "sign" ? (t.s !== null ? t.s + 1 : t.n.a) : t.n.b)
/** The slip a made mistake stands for, with the term it left in the student's line. */
function slipOf(m: Made, T: N): Slip {
  const it = m.piece && allItems(T).find(t => t.sg !== 0 && same(itemN(t), m.piece!))
  return { kind: m.kind, what: WHAT[m.kind], say: small(m.say), caret: it ? caretOf(it, m.mend) : undefined, links: [{ from: { at: m.at }, to: it ? spanOf(it) : undefined, sign: m.mend === "sign" && it?.s !== null }], tex: m.piece ? termTex(m.piece) : undefined }
}

/** What a line in brackets multiplies out to, and what it should. (Two long sums: fewer words, so it stays two lines on a phone.) */
const whole = (...ms: Map<string, Mono>[]) => ms.every(M => [...M.values()].every(m => near(m.c, Math.round(m.c))))
const comesTo = (t: Map<string, Mono>, p: Map<string, Mono>) => `That ${t.size + p.size > 5 ? "makes" : "multiplies out to"} $${polyTexN(t)}$, not $${polyTexN(p)}$.`
const name = (m: Mono) => { const t = monoTex({ c: 1, e: m.e }); return Object.keys(m.e).length ? `$${t}$ term` : "number" }
/** The one term of a list that has no equal in the other, when there is just one on each side. */
function oneOut(ps: Item[], ts: Item[]): [Item, Item] | null {
  if (ps.length !== ts.length) return null
  const pu = [...ps], tu = [...ts]
  const drop = (p: Item, t: Item) => { if (pu.includes(p) && tu.includes(t) && same(itemN(t), itemN(p))) { tu.splice(tu.indexOf(t), 1); pu.splice(pu.indexOf(p), 1) } }
  ps.forEach((p, i) => drop(p, ts[i]))
  for (const p of ps) for (const t of ts) drop(p, t)
  return pu.length === 1 && tu.length === 1 ? [pu[0], tu[0]] : null
}
/** Where a line differs from the right one, when both are sums of terms. */
function byTerm(T: N, P: N): Slip | null {
  const t = polyN(T), p = polyN(P)
  if (!t || !p) return null
  const keys = [...new Set([...t.keys(), ...p.keys()])], off = keys.filter(k => !near(t.get(k)?.c ?? 0, p.get(k)?.c ?? 0))
  // (fractions of x would say what the answer comes to, in decimals: numbers in for the letters show it better)
  if (hasProduct(T) && !hasProduct(P)) return whole(t, p) ? { kind: "factor", what: WHAT.factor, say: comesTo(t, p) } : null
  // everything put together, like terms or not: 27x, 2ab
  const total = (M: Map<string, Mono>) => [...M.values()].reduce((x, m) => x + m.c, 0)
  if (t.size < p.size && near(total(t), total(p)) && off.length > 1) {
    const ts = itemsOf(P), a = ts[0], b = ts.find(x => { const m = monoN(x.n), n = monoN(a.n); return m && n && !sameLetters(m, n) })
    if (b) return { kind: "unlike", what: WHAT.unlike, say: `$${termTex(a.n)}$ and $${termTex(b.n)}$ aren't like terms, so they stay apart.`, links: [{ from: { at: spanOf(a) } }, { from: { at: spanOf(b) } }] }
  }
  if (off.length !== 1) return null
  const a = t.get(off[0]), b = p.get(off[0]), it = a && allItems(T).find(x => { const m = x.sg !== 0 ? monoN(itemN(x)) : null; return !!m && sameLetters(m, a) })
  const alike = itemsOf(P).filter(x => { const m = x.sg !== 0 ? monoN(itemN(x)) : null; return !!m && sameLetters(m, (a ?? b)!) })
  const copied = a && b && alike.length > 1 ? oneOut(alike, allItems(T).filter(x => { const m = x.sg !== 0 ? monoN(itemN(x)) : null; return !!m && sameLetters(m, a) })) : null
  if (copied) { const [q, mine] = copied; if (q.sg === mine.sg) return { kind: "copy", what: WHAT.copy, say: `The line above has $${termTex(q.n)}$, not $${termTex(mine.n)}$.`, caret: mine.n.b, links: [{ from: { at: spanOf(q) }, to: spanOf(mine) }] } }
  const links = alike.map(x => ({ from: { at: spanOf(x) as Span }, to: it ? (spanOf(it) as Span) : undefined }))
  const more = { caret: it ? it.n.b : undefined, links }
  if (a && b && near(a.c, -b.c)) return { kind: "sign", what: WHAT.sign, say: `Check the sign of your $${monoTex({ c: Math.abs(a.c), e: a.e })}$.`, ...more, caret: it ? caretOf(it, "sign") : undefined }
  if (alike.length > 1 && alike.length < 4) { const w = sumTex(alike.map(x => monoN(itemN(x))!)); return a ? { kind: "number", what: WHAT.number, say: `Work out $${w}$ again.`, ...more } : { kind: "lost", what: WHAT.lost, say: `You still need $${w}$.`, links } }
  if (!a) return { kind: "lost", what: WHAT.lost, say: alike.length ? `The $${monoTex(b!)}$ is missing from your line.` : `There's no ${name(b!)} in your line.`, links }
  if (!b) return { kind: "lost", what: WHAT.lost, say: `There shouldn't be a ${name(a)} there.`, ...more, links: it ? [{ to: spanOf(it) }] : [] }
  return { kind: "number", what: WHAT.number, say: `Your ${name(a)} isn't right. Work it out again.`, ...more }
}
/** One polynomial as another times a single term: that term, if there is one. */
function ratioOf(p: Map<string, Mono>, t: Map<string, Mono>): Mono | null {
  const deg = (m: Mono) => Object.values(m.e).reduce((a, x) => a + x, 0), by = (M: Map<string, Mono>) => [...M.values()].sort((a, b) => deg(b) - deg(a) || Object.keys(a.e).join().localeCompare(Object.keys(b.e).join()))
  const A = by(p), B = by(t), over = (x: Mono, y: Mono) => monoN(divOf(ofMono(x), ofMono(y)))!
  if (A.length !== B.length || !A.length) return null
  const q = over(A[0], B[0])
  return A.every((x, i) => { const r = over(x, B[i]); return near(r.c, q.c) && sameLetters(r, q) }) ? q : null
}
/** A line in brackets that is not the sum above it: the product that fails, or what its numbers add and multiply to. */
function inBrackets(T: N, P: N): Slip | null {
  const t = polyN(T), p = polyN(P)
  if (!t || !p) return null
  const ts = [...p.values()], slip = (say: string, more: Partial<Slip> = {}): Slip => ({ kind: "factor", what: WHAT.factor, say, ...more })
  // the same thing outside a bracket in both, and a bracket that was factorised again: x(3x − 4)(2x + 1)
  const F = factorsOf(bare(P)), G = factorsOf(bare(T)), k1 = monoN(mulOf(...F.filter(f => !isSum(f)), num(1))), k2 = monoN(mulOf(...G.filter(f => !isSum(f)), num(1)))
  if (F.filter(isSum).length === 1 && G.filter(isSum).length > 1 && k1 && k2 && sameLetters(k1, k2) && near(k1.c, k2.c) && F.length > 1) return inBrackets(mulOf(...G.filter(isSum)), bare(F.find(isSum)!))
  // everything is out by the same number or letter: it was not taken outside
  const lack = ts.length === t.size ? ratioOf(p, t) : null
  if (lack && G.some(isSum)) {
    const bareSign = near(lack.c, -1) && !Object.keys(lack.e).length, m = monoTex(lack), out = Object.keys(lack.e).length ? Object.values(lack.e).every(x => x > 0) && near(Math.abs(lack.c), 1) : Number.isInteger(lack.c)
    if (bareSign) return slip("Every sign is the other way round. Check the signs in your brackets.")
    return slip(out ? `That multiplies out to $${polyTexN(t)}$, so $${m}$ is missing outside.` : comesTo(t, p))
  }
  // each term outside a bracket, times each term in it
  for (const it of itemsOf(T)) {
    const fs = factorsOf(it.n), sums = fs.filter(isSum), k = it.sg === 0 ? null : monoN(mulOf(...fs.filter(f => !isSum(f)), num(it.sg)))
    if (sums.length !== 1 || !k || (near(k.c, 1) && !Object.keys(k.e).length) || fs.some(f => f.k === "pow" && isSum(f.n))) continue
    const ins = itemsOf(sums[0]).map(x => ({ x, m: x.sg === 0 ? null : monoN(itemN(x)) }))
    for (const { x, m } of ins) {
      const r = m && monoN(mulOf(ofMono(k), ofMono(m)))
      if (!r || ts.some(y => sameLetters(y, r) && near(y.c, r.c))) continue
      const want = ts.find(y => sameLetters(y, r))
      return slip(`$${monoTex(k)} \\times ${held(monoTex(m))}$ is $${monoTex(r)}$${want ? `, not $${monoTex(want)}$` : ". That isn't in the line above"}.`, { caret: x.n.b, links: [{ to: spanOf(x) }] })
    }
    const missing = itemsOf(T).length === 1 ? ts.find(y => !ins.some(({ m }) => { const r = m && monoN(mulOf(ofMono(k), ofMono(m))); return !!r && sameLetters(r, y) })) : undefined
    if (missing) return slip(`Nothing in your bracket makes the $${monoTex(missing)}$.`)
  }
  const fs = factorsOf(bare(T)), sums = fs.filter(isSum)
  // x² + bx + c: the two numbers have to multiply to c and add to b
  const nums = fs.length === 2 && sums.length === 2 ? sums.map(s => itemsOf(s).map(itemN)).map(q => (q.length === 2 && q[0].k === "var" ? monoN(q[1]) : null)) : []
  const b2 = ts.find(m => Object.values(m.e).join() === "2"), b1 = ts.find(m => Object.values(m.e).join() === "1"), b0 = ts.find(m => !Object.keys(m.e).length)
  if (nums.length === 2 && nums.every(m => m && !Object.keys(m.e).length) && b2 && near(b2.c, 1) && b0) {
    const [u, v] = nums.map(m => m!.c), c = b0.c, b = b1?.c ?? 0
    const links = sums.map(s => ({ to: spanOf(itemsOf(s)[1]) as Span }))
    if (!near(u * v, c)) return slip(`$${numTex(u)}$ and $${numTex(v)}$ multiply to $${numTex(u * v)}$, not $${numTex(c)}$.`, { links })
    return slip(`$${numTex(u)}$ and $${numTex(v)}$ add to $${numTex(u + v)}$, not $${numTex(b)}$.`, { links })
  }
  return (fs.length === 2 && sums.length === 2 ? fourOf(sums[0], sums[1], ts, slip) : null) ?? (whole(t, p) ? slip(comesTo(t, p)) : null)
}
/** Two brackets of two terms: which of their four products isn't in the sum above (the first two, the last two, then the two that go together). */
function fourOf(A: N, B: N, ts: Mono[], slip: (say: string, more?: Partial<Slip>) => Slip): Slip | null {
  const [a, b] = [A, B].map(s => itemsOf(s).map(x => ({ x, m: x.sg === 0 ? null : monoN(itemN(x)) })))
  if (a.length !== 2 || b.length !== 2 || [...a, ...b].some(q => !q.m)) return null
  const times = (i: number, j: number) => monoN(mulOf(ofMono(a[i].m!), ofMono(b[j].m!)))!, at = (i: number, j: number) => [a[i], b[j]].map(q => ({ to: spanOf(q.x) as Span }))
  const wanted = (r: Mono) => ts.find(y => sameLetters(y, r)), together = sameLetters(times(0, 1), times(1, 0))
  for (const [i, j] of [[0, 0], [1, 1], ...(together ? [] : [[0, 1], [1, 0]])]) {
    const r = times(i, j), w = wanted(r)
    if (w && !near(w.c, r.c)) return slip(`$${monoTex(a[i].m!)} \\times ${held(monoTex(b[j].m!))}$ is $${monoTex(r)}$, not $${monoTex(w)}$.`, { links: at(i, j) })
    if (!w) return slip(`$${monoTex(a[i].m!)} \\times ${held(monoTex(b[j].m!))}$ is $${monoTex(r)}$. That isn't in the line above.`, { links: at(i, j) })
  }
  if (!together) return null
  const u = times(0, 1), v = times(1, 0), c = u.c + v.c, w = wanted(u), own = monoTex({ c: 1, e: u.e }), links = [...at(0, 1), ...at(1, 0)]
  if (near(c, w?.c ?? 0)) return null
  return slip(w ? `Your $${own}$ terms make $${monoTex({ c, e: u.e })}$, not $${monoTex(w)}$.` : `Your $${own}$ terms make $${monoTex({ c, e: u.e })}$. There's no $${own}$ above.`, { links })
}
/** Only the inside of a factorised bracket was written: 2a − 3 for 6a − 9. */
function insideOnly(T: N, P: N): Slip | null {
  const c = common(P)
  if (!c || hasProduct(T) || (near(c.c, 1) && !Object.keys(c.e).length)) return null
  const q = divOf(P, T), m = polyN(P) && [...polyN(P)!.values()], t = polyN(T)
  if (!m || !t || m.length !== t.size) return null
  const at = ENVS.map(e => value(q, e) / value(ofMono({ c: 1, e: c.e }), e)), some = [ofMono({ c: 1, e: {} }), ofMono({ c: 1, e: c.e })]
  const ok = at.every(x => near(x, at[0])) || some.some(s => { const l = ENVS.map(e => value(q, e) / value(s, e)); return l.every(x => near(x, l[0])) })
  return ok ? { kind: "factor", what: WHAT.factor, say: "That's the inside of the bracket. What did you divide by?" } : null
}
/** (x + p)² + q that is not the line above: half of the middle number, or its sign, or what it multiplies out to. */
function squareSlip(T: N, P: N): Slip | null {
  const sq = itemsOf(T).map(t => squareOf(t.n)).find(Boolean), p = polyN(P)
  const mid = p && [...p.values()].find(m => Object.values(m.e).join() === "1"), sec = p && [...p.values()].find(m => Object.values(m.e).join() === "2")
  const u = sq ? itemsOf(sq).map(itemN).map(monoN).find(m => m && !Object.keys(m.e).length) : null
  if (!mid || !sec || !u) return null
  const half = mid.c / sec.c / 2, slip = (say: string): Slip => ({ kind: "square", what: "completing the square", say })
  if (near(u.c, half * 2)) return slip(`Half of the $${numTex(half * 2)}$ goes in the bracket.`)
  if (near(u.c, -half)) return slip(`The sign in the bracket is the sign of the $${monoTex(mid)}$.`)
  const was = itemsOf(P).map(t => squareOf(t.n)).find(Boolean)
  if (was && !same(was, sq!)) return slip(`The line above has $(${tex(was)})^2$. Keep that bracket.`)
  if (near(sec.c, 1) && !near(u.c, half)) return slip(`Half of $${numTex(half * 2)}$ isn't $${numTex(u.c)}$. Check the number in the bracket.`)
  // the bracket is right: it adds on half² of its own, which has to come off again
  const rest = itemsOf(T).filter(t => !squareOf(t.n)).map(itemN), r = rest.length ? value(sumOf(...rest), {}) : 0, last = [...p.values()].find(m => !Object.keys(m.e).length)?.c ?? 0, on = half * half, b = `$(${tex(sq!)})^2$`
  if (!near(sec.c, 1) || !near(u.c, half) || !Number.isFinite(r) || near(r, last - on)) return null
  if (near(r, last)) return slip(`${b} adds on $${numTex(on)}$ of its own. Take that away.`)
  if (near(r, last + on)) return slip(`${b} adds on $${numTex(on)}$, so take $${numTex(on)}$ away.`)
  // two numbers after the bracket: one of them is right, so it's the other one
  const ns = rest.map(n => value(n, {})), h = numTex(Math.abs(half)), signedTex = (n: number) => `${n < 0 ? "-" : "+"}${numTex(Math.abs(n))}`
  if (ns.length === 2) {
    if (ns.some(n => near(n, -on))) { const w = ns.find(n => !near(n, -on)) ?? -on; return slip(near(w, -last) ? `The line above has $${signedTex(last)}$. Check its sign.` : `The line above has $${signedTex(last)}$. Check that number.`) }
    if (ns.some(n => near(n, last))) { const w = Math.abs(ns.find(n => !near(n, last)) ?? 0); return slip(near(w, 2 * Math.abs(half)) ? `That's $2 \\times ${h}$. Square the $${h}$ instead.` : `$${h} \\times ${h}$ isn't $${numTex(w)}$. Work it out again.`) }
  }
  // the numbers are on the page already, waiting to be put together
  const before = itemsOf(P).filter(t => !squareOf(t.n)).map(itemN)
  if (was && before.length === 2) return slip(`The bracket is right. Work out $${sumTex(before.map(n => monoN(n)!))}$ again.`)
  return slip(`The bracket is right. Work out $${numTex(last)} - ${numTex(on)}$ again.`)
}

/** What the two lines come to at a number, so the student sees that they differ. */
function atNumbers(T: N, P: N, at?: Env): string | null {
  if (at) return null
  const ls = [...new Set([...letters(T), ...letters(P)])].sort()
  if (!ls.length || ls.length > 2) return null
  const tries: Env[] = ls.length === 1 ? [2, 3, 1, 4, 5, 6].map(x => ({ [ls[0]]: x })) : [[2, 1], [3, 1], [1, 2], [2, 3], [3, 2]].map(([a, b]) => ({ [ls[0]]: a, [ls[1]]: b }))
  const short = [Number.isInteger, (x: number) => near(x, Number(x.toFixed(2))), (x: number) => ratio(x)[1] <= 24 && near(x * ratio(x)[1], ratio(x)[0])]
  for (const ok of short) for (const e of tries) {
    const a = value(P, e), b = value(T, e)
    if (![a, b].every(x => Number.isFinite(x) && Math.abs(x) < 1e4 && ok(x)) || near(a, b)) continue
    const put = `With $${ls.map(l => `${l} = ${e[l]}`).join("$ and $")}$`
    return ls.length > 1 ? `${put}, yours is $${numTex(b)}$, not $${numTex(a)}$.` : `${put}, the line above is $${numTex(a)}$ but yours is $${numTex(b)}$.`
  }
  return null
}

/** Which slip made this line. `next`: the lines a good answer goes on with, for a slip made two steps on. */
export function findSlip(T: N, P: N, form: Form, E: { at?: Env; slips?: Expr["slips"]; next?: N[]; /** the line as typed, and the model's own */ v?: string; right?: string } = {}, envs: Env[] = ENVS): Slip {
  for (const s of E.slips ?? []) { const n = parse(s.v); if (n && same(n, T, envs)) return { kind: s.kind ?? "other", what: WHAT[s.kind ?? ""], say: s.say, ...(E.v ? mendAt(E.v, E.right) : {}) } }
  // one fraction from another: the top and the bottom are looked at on their own
  const F = bare(P), G = bare(T)
  if (F.k === "div" && G.k === "div") {
    const top = same(F.n, G.n, envs), bot = same(F.d, G.d, envs), part = (ok: string, a: N, b: N): Slip => { const s = findSlip(bare(b), bare(a), hasProduct(b) && !hasProduct(a) ? "factorised" : "simplified", { at: E.at }, envs); const mine = ok === "top" ? "bottom" : "top"; return { ...s, say: /^That (multiplies|makes)/.test(s.say) ? s.say.replace("That", `Your ${mine}`) : s.say.startsWith("With") ? s.say : s.say.replace(/\$|\\[a-z]+/g, "").length > 38 ? s.say.replace(/^Your (number|\$[^$]+\$ term)/, `The $1 on your ${mine}`) : `The ${ok} is right. ${s.say}` } }
    if (top && !bot) return part("top", F.d, G.d)
    if (bot && !top) return part("bottom", F.n, G.n)
  }
  // brackets the student made themselves are multiplied out for them
  // (a squared bracket with a number beside it is a completed square, whatever was asked for)
  const own = form === "square" || (form === "factorised" && T.k === "sum" && T.ts.length > 1 && T.ts.some(t => squareOf(t.n))) ? squareSlip(T, P) ?? (form === "square" ? null : inBrackets(T, P)) : form === "factorised" ? (hasProduct(T) ? inBrackets(T, P) : insideOnly(T, P)) : null
  if (own) return own
  const numbers = E.at || (!letters(T).size && !letters(P).size) ? numbersSlip(T, P, E.at) : null
  if (numbers) return numbers
  if (E.at) {
    // (more than one may fit: the one that leaves the student's other terms right)
    const all = putInSlips(P, E.at).filter(x => same(x.n, T, envs)), have = itemsOf(T).map(t => value(itemN(t), E.at!))
    const m = all.find(x => itemsOf(x.n).filter(t => letters(t.n).size).every(t => have.some(h => near(h, value(itemN(t), E.at!))))) ?? all[0]
    if (m) return slipOf(m, T)
  }
  const mine = slipsOf(P).filter(m => same(m.n, T, envs)), made = mine.find(m => !m.weak)
  if (made) return slipOf(made, T)
  // (its terms are not on the page yet, so nothing points at them)
  for (const M of E.next ?? []) { const m = slipsOf(M).find(x => !x.weak && !x.term && same(x.n, T, envs)); if (m) return { ...slipOf(m, T), links: [] } }
  if (mine.length) return slipOf(mine[0], T)
  return byTerm(T, P) ?? { kind: "other", say: atNumbers(T, P, E.at) ?? valueNote(T, P, E.at) ?? "That doesn't match the line above. Try one step at a time." }
}
/** Lines of numbers: what the student's comes to. (Never what it should be.) */
const valueNote = (T: N, P: N, at?: Env) => { const a = value(T, at ?? {}), b = value(P, at ?? {}); return !Number.isFinite(a) || !Number.isFinite(b) || (!at && letters(P).size) ? null : near(a, -b) ? "The number is right. Check its sign." : `The line above doesn't come to $${numTex(a)}$. Work it out again.` }

/**
 * A line of numbers against the line above it, term by term: a number put in
 * wrongly, a product worked out wrongly, a sign, a term left out. The terms
 * that come to the same are paired off first, so the one that is wrong is the
 * one that is talked about. (null: nothing here is sure.)
 */
function numbersSlip(T: N, P: N, at: Env = {}): Slip | null {
  const ps = itemsOf(P), ts = itemsOf(T), V = (t: Item) => value(itemN(t), at)
  if ([...ps, ...ts].some(t => t.sg === 0 || !Number.isFinite(V(t)))) return null
  const pu = new Set(ps), tu = new Set(ts)
  const pair = (p: Item, t: Item) => { if (pu.has(p) && tu.has(t) && near(V(p), V(t))) { pu.delete(p); tu.delete(t) } }
  ps.forEach((p, i) => { if (ts[i]) pair(p, ts[i]) })
  for (const p of ps) for (const t of ts) pair(p, t)
  const left = [...pu], mine = [...tu]
  if (!left.length) return null
  if (left.length === mine.length) { const p = left[0], own = ts[ps.indexOf(p)]; return termSlip(p, own && tu.has(own) ? own : mine[0], at) }
  if (!mine.length) { const p = left[0], plainOne = bare(p.n).k === "num"; return { kind: "lost", what: WHAT.lost, say: plainOne || letters(p.n).size ? `The $${termTex(p.n)}$ is missing from your line.` : `You still need $${workTex(p, at)}$.`, links: [{ from: { at: spanOf(p) } }] } }
  return mine.length === 1 ? allAtOnce(left, mine[0], at) : null
}
/** One term of a line of numbers, and what the student has for it. */
function termSlip(p: Item, t: Item, at: Env): Slip | null {
  const a = value(itemN(p), at), b = value(itemN(t), at), P = bare(p.n), T = bare(t.n), m = monoN(p.n), ls = [...letters(p.n)]
  const slip = (say: string, kind = "number", caret: number | undefined = t.n.b): Slip => ({ kind, what: WHAT[kind], say, caret, links: [{ from: { at: spanOf(p) }, to: spanOf(t), sign: kind === "sign" && t.s !== null }] })
  const sign = (say: string) => slip(say, "sign", caretOf(t, "sign")), own = value(p.n, at)
  const asIs = ls.length ? (m ? monoTex({ c: Math.abs(m.c), e: m.e }) : null) : P.k === "num" ? termTex(p.n) : workTex({ ...p, sg: 1 }, at)
  // the sign in front of it, read the other way
  if (asIs && p.sg !== t.sg && near(own, value(t.n, at))) return sign(p.sg < 0 ? `The $${asIs}$ is taken away, not added.` : `The $${asIs}$ is added, not taken away.`)
  // a fraction: its top, or its bottom
  if (P.k === "div" && T.k === "div") { const top = numbersSlip(T.n, P.n, at); return top && near(value(P.d, at), value(T.d, at)) ? top : numbersSlip(T.d, P.d, at) ?? top }
  const fs = factorsOf(T)
  if (ls.length) {
    // the letters: each one is a number times it, or a power of it
    if (!m) return null
    const c = Math.abs(m.c), one = near(c, 1), want = [...(one ? [] : [{ l: "", v: c, q: 1 }]), ...ls.map(l => ({ l, v: at[l], q: m.e[l] }))]
    const is = (w: { v: number; q: number }) => Math.pow(w.v, w.q), means = `$${asIs}$ means $${[...(one ? [] : [numTex(c)]), ...ls.map(l => monoTex({ c: 1, e: { [l]: m.e[l] } }))].join(" \\times ")}$`
    if (fs.length === want.length) {
      const wu = [...want], fu = [...fs], drop = (w: (typeof want)[0], f: N) => { if (wu.includes(w) && fu.includes(f) && near(is(w), value(f, at))) { wu.splice(wu.indexOf(w), 1); fu.splice(fu.indexOf(f), 1) } }
      want.forEach((w, i) => drop(w, fs[i]))
      for (const w of want) for (const f of fs) drop(w, f)
      if (wu.length === 1) {
        const w = wu[0], f = bare(fu[0]), x = value(f, at)
        if (!w.l) return slip(`The line above has $${asIs}$, not $${monoTex({ c: x, e: m.e })}$.`, "copy", fu[0].b)
        const base = f.k === "pow" ? value(f.n, at) : x, up = f.k === "pow" ? value(f.e, at) : 1
        if (!near(w.q, 1) && near(base, w.v) && near(up, 1)) return slip(`$${monoTex({ c: 1, e: { [w.l]: w.q } })}$ means $${w.l} \\times ${w.l}${near(w.q, 3) ? ` \\times ${w.l}` : ""}$.`, "power", fu[0].b)
        if (!near(w.q, 1) && near(base, w.v)) return slip(`The power on the $${w.l}$ is $${numTex(w.q)}$, not $${numTex(up)}$.`, "power", fu[0].b)
        if (near(base, -w.v)) return slip(w.v < 0 ? `$${w.l}$ is $${numTex(w.v)}$, so keep its minus.` : `$${w.l}$ is $${numTex(w.v)}$, not $${numTex(base)}$.`, "sign", fu[0].b)
        return slip(near(base, 0) || !Number.isFinite(base) ? `Put $${numTex(w.v)}$ where the $${w.l}$ was.` : `$${w.l}$ is $${numTex(w.v)}$, not $${numTex(base)}$.`, "copy", fu[0].b)
      }
      return slip(`${means}, and $${ls[0]}$ is $${numTex(at[ls[0]])}$.`)
    }
    if (near(a, -b)) return sign(one && ls.length === 1 && near(m.e[ls[0]], 1) ? (p.sg < 0 ? `Taking away $${numTex(at[ls[0]])}$ is the same as adding $${numTex(-at[ls[0]])}$.` : `$${ls[0]}$ is $${numTex(at[ls[0]])}$, so keep its minus.`) : `$${workTex(p, at)}$ is ${a > 0 ? "positive" : "negative"}, so check its sign.`)
    const l = ls[0], v = at[l], q = m.e[l], x = Math.abs(b)
    if (ls.length === 1 && !one && near(q, 1) && v > 0 && near(x, Number(`${numTex(c)}${numTex(v)}`))) return slip(`${means}, not $${numTex(x)}$.`)
    if (ls.length === 1 && !one && near(q, 1) && near(x, Math.abs(c + v))) return slip(`${means}, so multiply.`)
    if (ls.length === 1 && !near(q, 1) && !one && near(x, Math.abs(Math.pow(c * v, q)))) return slip(`Only the $${l}$ is ${near(q, 2) ? "squared" : "raised to the power"}, not the $${numTex(c)}$.`, "power")
    if (ls.length === 1 && !near(q, 1) && near(x, Math.abs(c * v * q))) return slip(`$${monoTex({ c: 1, e: { [l]: q } })}$ means $${l} \\times ${l}${near(q, 3) ? ` \\times ${l}` : ""}$.`, "power")
    return slip(one && near(q, 1) ? `$${l}$ is $${numTex(v)}$, not $${numTex(b * p.sg)}$.` : `$${workTex(p, at)}$ isn't $${numTex(b)}$. Work it out again.`)
  }
  if (P.k === "num" || (P.k === "sum" && P.ts.length === 1)) return near(a, -b) ? sign(negSay(p)) : T.k === "num" || T.k === "sum" ? slip(`The line above has $${termTex(p.n)}$, not $${termTex(t.n)}$.`, "copy") : null
  const work = `$${workTex(p, at)}$`, gs = factorsOf(P)
  // still a calculation: one of its numbers was copied wrongly
  if (fs.length === gs.length && (gs.length > 1 || T.k === "pow")) return slip(`The line above has ${work}, not $${workTex(t, at)}$.`, "copy")
  if (near(a, -b)) return sign(`${work} is ${a > 0 ? "positive" : "negative"}, so check its sign.`)
  if (P.k === "pow") { const base = value(P.n, at), e = value(P.e, at); if (near(Math.abs(b), Math.abs(base * e))) return slip(`${work} is $${numTex(base)} \\times ${held(numTex(base))}${near(e, 3) ? ` \\times ${held(numTex(base))}` : ""}$, not $${numTex(base)} \\times ${numTex(e)}$.`, "power") }
  if (P.k === "div" && near(b, value(P.d, at) / value(P.n, at))) return slip("The top is divided by the bottom, not the other way round.", "divide")
  if (gs.length === 2 && near(Math.abs(b), Math.abs(value(gs[0], at) + value(gs[1], at)))) return slip(`${work} isn't $${numTex(b)}$. Multiply them, don't add them.`)
  return slip(`${work} isn't $${numTex(b)}$. Work it out again.`)
}
/** Several terms put into one number that isn't theirs: a sign read wrongly, the adding done too early, or too much at once. */
function allAtOnce(ps: Item[], t: Item, at: Env): Slip | null {
  const V = (x: Item) => value(itemN(x), at), b = V(t), all = ps.reduce((n, p) => n + V(p), 0)
  const slip = (say: string, from: Item[], kind = "number"): Slip => ({ kind, what: WHAT[kind], say, caret: t.n.b, links: from.map(p => ({ from: { at: spanOf(p) }, to: spanOf(t) })) })
  const work = ps.filter(p => letters(p.n).size || !["num", "sum"].includes(bare(p.n).k))
  if (!work.length) return null
  const turned = ps.find(p => near(b, all - 2 * V(p)))
  if (turned) return termSlip(turned, { ...t, sg: 1, n: { ...num(-V(turned)), a: t.n.a, b: t.n.b } }, at)
  if (work.some(p => letters(p.n).size)) return slip("Put the numbers in first, on a line of their own.", work)
  // 3 + 5 × 2 from left to right
  const over = ps.reduce<number | null>((n, p) => { const fs = factorsOf(bare(p.n)).map(f => value(f, at)); return n === null ? V(p) : fs.slice(1).reduce((x, f) => x * f, n + p.sg * fs[0]) }, null)
  if (over !== null && near(over, b)) return slip("Multiply before you add or take away.", work)
  return slip(work.length === 1 ? `Work out $${workTex(work[0], at)}$ first. Then do the rest.` : `Work out $${workTex(work[0], at)}$ and $${workTex(work[1], at)}$ first.`, work)
}

/** Mistakes when numbers go into a formula: 4p as 45, a minus lost, a square of the wrong thing. */
function putInSlips(P: N, at: Env): Made[] {
  const ts = itemsOf(P), out: Made[] = []
  ts.forEach((t, i) => {
    const m = t.sg !== 0 ? monoN(t.n) : null, ls = m ? Object.keys(m.e) : []
    if (!m || !ls.length) return
    const add = (by: number, say: string, kind: Made["kind"] = "number") => out.push({ kind, at: spanOf(t), say, n: sumOf(...ts.map((u, j) => (j === i ? num(by) : itemN(u)))) })
    const k = m.c * t.sg, l = ls[0], v = at[l], p = m.e[l], V = held(numTex(v)), is = value(itemN(t), at), one = near(Math.abs(k), 1)
    const times = `$${monoTex({ c: Math.abs(m.c), e: m.e })}$ means $${[...(near(m.c, 1) ? [] : [numTex(m.c)]), ...ls.map(x => monoTex({ c: 1, e: { [x]: m.e[x] } }))].join(" \\times ")}$.`
    if (ls.length === 1 && near(p, 1)) {
      if (!one) { if (v >= 0 && Number.isInteger(v)) add(t.sg * Number(`${m.c}${v}`), times); add(k + v, times); add(t.sg * (m.c + v), times) }
      add(-is, v >= 0 ? (t.sg < 0 ? `The $${monoTex(m)}$ is taken away, not added.` : `The $${monoTex(m)}$ is added, not taken away.`) : one ? (k < 0 ? `Taking away $${numTex(v)}$ is the same as adding $${numTex(-v)}$.` : `$${l}$ is $${numTex(v)}$, so keep its minus.`) : `$${numTex(k)} \\times ${V}$ is ${is > 0 ? "positive" : "negative"}, so check its sign.`, "sign")
    } else if (ls.length === 1) {
      if (!one) add(t.sg * Math.pow(m.c * v, p), `Only the $${l}$ is ${near(p, 2) ? "squared" : "raised to the power"}, not the $${numTex(m.c)}$.`, "power")
      add(k * v * p, `$${monoTex({ c: 1, e: { [l]: p } })}$ means $${l} \\times ${l}${near(p, 3) ? ` \\times ${l}` : ""}$.`, "power")
      add(-is, v < 0 && near(p % 2, 0) ? `$${V}^{${numTex(p)}}$ is positive. Check the sign.` : "Check the sign of that term.", "sign")
    } else {
      if (near(Math.abs(k), 1)) { add(t.sg * Number(ls.map(x => at[x]).join("").replace(/-/g, "") || NaN), times); add(t.sg * ls.reduce((a, x) => a + at[x], 0), times) }
      add(-is, `Check the sign of $${monoTex({ c: k, e: m.e })}$.`, "sign")
    }
  })
  // 45 − 3 − 2: the same slip twice
  const twice: Made[] = [], place = (at: [number, number]) => ts.findIndex(t => spanOf(t)[0] === at[0])
  for (const x of out) for (const y of out) {
    const i = place(x.at), h = place(y.at)
    if (i < h && x.kind === y.kind) twice.push({ ...x, n: sumOf(...ts.map((u, j) => (j === i ? itemsOf(x.n)[i].n : j === h ? itemsOf(y.n)[h].n : itemN(u)))) })
  }
  return [...out, ...twice]
}

// ── what to ask a student who is stuck ───────────────────────────────────

const and = (ts: string[]) => (ts.length < 2 ? ts.join("") : `${ts.slice(0, -1).join(", ")} and ${ts[ts.length - 1]}`)
const $ = (t: string) => `$${t}$`
/** Pairs of whole numbers that multiply to c, and the pair that also adds to b. */
function twoNumbers(c: number, b: number): { right: [number, number]; wrong: [number, number][] } | null {
  const all: [number, number][] = []
  for (let u = 1; u * u <= Math.abs(c); u++) if (Number.isInteger(c / u)) all.push([c / u, u], [-c / u, -u])
  const right = all.find(([u, v]) => near(u + v, b))
  if (!right) return null
  const flip = all.find(([u, v]) => near(u + v, -b) && b !== 0), near1 = all.filter(p => p !== right && p !== flip).sort((p, q) => Math.abs(p[0] + p[1] - b) - Math.abs(q[0] + q[1] - b))
  return { right, wrong: [flip, ...near1].filter(Boolean).slice(0, 2) as [number, number][] }
}
const pairTex = ([u, v]: [number, number]) => { const [a, b] = Math.abs(u) >= Math.abs(v) ? [u, v] : [v, u]; return `$${a}$ and $${b}$` }

/** Numbers going into a formula, then its products, then what is left. */
function hintNumber(P: N, at?: Env): Hint | null {
  // (a fraction's top and bottom are looked at term by term)
  const ts = itemsOf(P).flatMap(t => { const d = bare(t.n); return d.k === "div" ? [...itemsOf(bare(d.n)), ...itemsOf(bare(d.d))] : [t] })
  const t = at ? ts.find(x => letters(x.n).size) : undefined
  if (t && at) {
    const m = monoN(t.n), ls = [...letters(t.n)]
    if (m && ls.length === 1 && !near(m.c, 1)) {
      const l = ls[0], v = at[l], p = m.e[l], up = near(p, 1) ? "" : `^${numTex(p)}`, V = up ? `${held(numTex(v))}${up}` : held(numTex(v)), other = Object.keys(at).find(x => x !== l && at[x] < 0 && letters(P).has(x))
      return { k: "pick", say: `What is $${monoTex(m)}$ when $${l} = ${numTex(v)}$?`, ring: [spanOf(t)], right: `$${numTex(m.c)} \\times ${V}$`, wrong: [{ t: v >= 0 ? `$${numTex(m.c)}${numTex(v)}$` : `$${numTex(m.c)} - ${numTex(-v)}$`, say: `$${monoTex(m)}$ means $${numTex(m.c)} \\times ${monoTex({ c: 1, e: m.e })}$.` }], yes: "Yes, they multiply.", end: v < 0 || other ? `Put $${numTex(v < 0 ? v : at[other!])}$ in a bracket when it goes in.` : "Now put the numbers into the whole line." }
    }
    return { k: "tell", say: `Write $${numTex(at[ls[0]])}$ where the $${ls[0]}$ is.`, ring: [spanOf(t)], end: "Put the other numbers in too." }
  }
  const sq = ts.map(u => ({ u, n: bare(u.n) })).find(q => q.n.k === "pow" && !letters(q.n).size)
  if (sq && sq.n.k === "pow") {
    const b = value(sq.n.n, {}), p = value(sq.n.e, {}), v = b ** p, B = held(numTex(b))
    if (Number.isInteger(p) && p > 1) return { k: "pick", say: `What is $${B}^{${p}}$?`, ring: [spanOf(sq.u)], right: $(numTex(v)), wrong: [...(near(b * p, v) ? [] : [{ t: $(numTex(b * p)), say: `That's $${B} \\times ${p}$. ${p === 2 ? "Squared means times itself." : `Here it's $${Array(Math.min(p, 4)).fill(B).join(" \\times ")}$.`}` }]), ...(b < 0 ? [{ t: $(numTex(-v)), say: v > 0 ? "A negative times a negative is positive." : "Three negatives multiplied make a negative." }] : [])].filter((w, i, all) => all.findIndex(y => y.t === w.t) === i).slice(0, 2), yes: `Yes, it's $${numTex(v)}$.`, end: "Now write the whole line." }
  }
  const F = bare(P)
  if (F.k === "div" && [F.n, F.d].every(n => /^−?[\d.]+$/.test(typed(bare(n))))) {
    const top = numTex(value(F.n, {})), bot = numTex(value(F.d, {}))
    return { k: "pick", say: `What does $${small(tex(F))}$ tell you to do?`, ring: [[F.a, F.b]], right: `$${top} \\div ${held(bot)}$`, wrong: [{ t: `$${bot} \\div ${held(top)}$`, say: "The top is the one that's divided." }], yes: "Yes, the top divided by the bottom.", end: "Now write what it comes to." }
  }
  const x = ts.filter(u => u.sg !== 0 && (u.n.k === "mul" || u.n.k === "pow")).sort((a, b) => Number(hasMinus(b)) - Number(hasMinus(a)))[0]
  if (x) {
    const fs = factorsOf(x.n), v = value(itemN(x), {}), nums = fs.map(f => value(f, {})), k = nums[0] * x.sg, sum = nums.slice(1).reduce((a, n) => a + n, k)
    if (fs.length === 2) return { k: "pick", say: `What is $${numTex(k)} \\times ${held(small(tex(bare(fs[1]))))}$?`, ring: [spanOf(x)], right: $(numTex(v)), wrong: [{ t: $(numTex(-v)), say: v > 0 ? (k < 0 ? "A negative times a negative is positive." : "Both are positive, so it's positive.") : "One of them is negative, so it's negative." }, { t: $(numTex(sum)), say: "Multiply them, don't add them." }].filter((w, i, all) => w.t !== $(numTex(v)) && all.findIndex(y => y.t === w.t) === i), yes: `Yes, it's $${numTex(v)}$.`, end: "Now write the whole line." }
    return { k: "tell", say: "Do the multiplying before the adding.", ring: [spanOf(x)] }
  }
  return hintLike(P)
}
const hasMinus = (t: Item) => t.sg < 0 || factorsOf(t.n).some(f => value(f, {}) < 0)

/** A smaller question about a line, for the thing to do next. */
export function hintFor(P: N, form: Form, slip?: Slip | null, at?: Env): Hint | null {
  const span = (n: N): Span => [n.a, n.b]
  if (form === "number") return hintNumber(P, at)
  if (form === "factorised") return hintFactor(P)
  if (form === "fraction") return hintFraction(P)
  if (form === "index") return hintIndex(P)
  if (form === "square") return hintSquare(P)
  // a bracket to multiply out
  const t = itemsOf(P).find(x => hasProduct(x.n) || (bare(x.n) !== x.n && isSum(x.n)))
  if (t && t.sg !== 0) {
    const fs = factorsOf(t.n), sums = fs.filter(isSum), sq = squareOf(t.n), rest = fs.filter(f => !isSum(f) && f.k !== "pow"), k = monoN(mulOf(...rest, num(t.sg)))
    if (sq) {
      const b = tex(sq), [u, v] = itemsOf(sq).map(x => monoTex(monoN(x.n)!)), up = (s: string) => (s.length > 1 && /[a-z]/i.test(s) ? `(${s})^2` : `${s}^2`)
      return { k: "pick", say: `What does $(${b})^2$ mean?`, ring: [spanOf(t)], right: `$(${b})(${b})$`, wrong: [{ t: `$${up(u)} ${itemsOf(sq)[1].sg < 0 ? "-" : "+"} ${up(v)}$`, say: "That squares each term. The whole bracket is squared." }, { t: `$2(${b})$`, say: "That's two of them added. Squared means times itself." }], yes: "Yes, the bracket times itself.", end: "Multiply those two brackets, then write your line." }
    }
    if (sums.length > 1) {
      // (like terms in one of them go together first: fewer products)
      const inside = sums.map(s => hintLike(s)).find(Boolean)
      if (inside) return { ...inside, end: "Put those together first. Then there's less to multiply." }
      const [A, B] = sums.map(s => itemsOf(s)), n = A.length * B.length, most = Math.max(A.length, B.length), all = A.length + B.length
      const arrows = A.flatMap(a => B.map(b => ({ from: spanOf(a) as Span, to: spanOf(b) as Span })))
      if (sums.length > 2) return { k: "pick", say: "Three brackets. What do you do first?", right: "Multiply two of them", wrong: [{ t: "Multiply all three at once", say: "That's too many products to keep track of. Take two first." }], yes: "Yes, two first. The third one waits.", end: "Keep the third bracket in your line.", arrows }
      return { k: "pick", say: "How many products do these brackets make?", ring: [spanOf(t)], right: $(`${n}`), wrong: [{ t: $(`${most}`), say: "Each term multiplies every term in the other bracket." }, ...(all === n ? [] : [{ t: $(`${all}`), say: "That's how many terms there are, not how many products." }])], yes: `Yes, ${COUNT[n] ?? $(`${n}`)} of them.`, end: "Write them all, with their signs.", arrows }
    }
    if (sums.length === 1 && k) {
      const ins = itemsOf(sums[0]).map(x => ({ x, n: itemN(x) })), ks = monoTex(k)
      // a sign that went wrong on one product: that product is asked about
      const bad = slip && slip.kind === "bracket" && slip.tex ? ins.find(q => { const m = monoN(mulOf(ofMono(k), q.n)); return !!m && monoTex({ ...m, c: -m.c }) === slip.tex }) : undefined
      if (bad && rest.length) { const r = monoN(mulOf(ofMono(k), bad.n))!; return { k: "pick", say: `What is $${ks} \\times ${held(termTex(bad.n))}$?`, ring: [span(rest[0]), spanOf(bad.x)], right: $(monoTex(r)), wrong: [{ t: $(monoTex({ ...r, c: -r.c })), say: k.c < 0 && (monoN(bad.n)?.c ?? 1) < 0 ? "A negative times a negative is positive." : "Only one of them is negative, so it's negative." }], yes: `Yes, it's $${monoTex(r)}$.` } }
      const names = ins.map(q => $(termTex(q.n))), arrows = ins.map(q => ({ from: rest.length ? ([t.s !== null && t.sg < 0 ? t.s : rest[0].a, rest[rest.length - 1].b] as Span) : ([t.s ?? t.n.a, (t.s ?? t.n.a) + 1] as Span), to: spanOf(q.x) as Span }))
      if (!rest.length) return { k: "pick", say: "What does the minus do to the bracket?", ring: [spanOf(t)], right: "It changes every sign in it", wrong: [{ t: "It changes the first sign only", say: "It takes away the whole bracket, so every term changes." }], yes: "Yes, every sign changes.", arrows }
      return { k: "pick", say: `What does the $${ks}$ multiply?`, ring: [[t.s !== null && t.sg < 0 ? t.s : rest[0].a, rest[rest.length - 1].b]], right: `The ${and(names)}`, wrong: [{ t: `Only the ${names[0]}`, say: "It multiplies everything in the bracket." }], yes: `Yes, it multiplies ${ins.length === 2 ? "both" : "them all"}.`, end: "Multiply them, then write your line.", arrows }
    }
  }
  return hintLike(P)
}
/** Like terms to put together. */
function hintLike(P: N): Hint | null {
  const ts = itemsOf(P).filter(t => t.sg !== 0).map(t => ({ t, m: monoN(itemN(t)) })).filter((x): x is { t: Item; m: Mono } => !!x.m)
  const first = ts.find(x => ts.some(y => y !== x && sameLetters(x.m, y.m)))
  if (!first) return null
  const g = ts.filter(y => sameLetters(first.m, y.m)), c = g.reduce((a, x) => a + x.m.c, 0), e = first.m.e
  const sum = sumTex(g.map(x => x.m)), mt = (n: number) => (near(n, 0) ? "$0$" : $(monoTex({ c: n, e })))
  // (all of one sign: the letters are what goes wrong; else the signs are)
  // both taken away: −9 − 7 is not 16, and not −2
  if (g.every(x => x.m.c < 0)) {
    const gap = g.length === 2 ? -Math.abs(g[0].m.c - g[1].m.c) : 0, all = g.length === 2 ? "Both are taken away" : "They're all taken away"
    return { k: "pick", say: `What is $${sum}$?`, ring: g.map(x => spanOf(x.t)), right: mt(c), wrong: [...(near(gap, 0) || near(gap, c) ? [] : [{ t: mt(gap), say: `${all}, so put them together.` }]), { t: mt(-c), say: `${all}, so it's negative.` }], yes: `Yes, it's ${mt(c)}.`, end: ts.some(y => !sameLetters(first.m, y.m)) ? "Now write the whole line." : "Now write your line." }
  }
  const mixedUp = g.some(x => x.m.c < 0), gap = !mixedUp && g.length === 2 ? Math.abs(g[0].m.c - g[1].m.c) : 0
  const other = (mixedUp ? [g.reduce((a, x) => a + Math.abs(x.m.c), 0), -c, 0] : [gap || -c]).filter((n, i, l) => !near(n, c) && l.findIndex(q => near(q, n)) === i)
  const wrong = [...(Object.keys(e).length && !mixedUp ? [{ t: $(monoTex({ c, e: Object.fromEntries(Object.entries(e).map(([l, p]) => [l, p * 2])) })), say: "The letters stay as they are. Only the numbers add." }] : []), ...other.map(n => ({ t: mt(n), say: mixedUp ? "Look at the sign in front of each one." : g.length === 2 ? "Both are positive, so add them." : "They're all positive, so add them." }))].slice(0, 2)
  const others = ts.filter(y => !sameLetters(first.m, y.m))
  return { k: "pick", say: `What is $${sum}$?`, ring: g.map(x => spanOf(x.t)), right: mt(c), wrong, yes: `Yes, it's ${mt(c)}.`, end: others.length ? "Now write the whole line." : "Now write your line." }
}

const isOne1 = (m: Mono) => near(m.c, 1) && !Object.keys(m.e).length
/** Which of the last three terms can stand beside the first, so that both pairs leave the same bracket. */
function partners(M: Mono[]): number[] {
  const inside = (a: Mono, b: Mono) => { const f = common(sumOf(ofMono(a), ofMono(b)))!, d = (m: Mono): Mono => ({ c: m.c / f.c, e: Object.fromEntries(Object.entries(m.e).map(([l, p]) => [l, p - (f.e[l] ?? 0)] as const).filter(([, p]) => p)) }); return [d(a), d(b)] }
  return [1, 2, 3].filter(q => {
    const [u, v] = [1, 2, 3].filter(x => x !== q), [a, b] = inside(M[0], M[q]), [c, d] = inside(M[u], M[v]), one = sumOf(ofMono(a), ofMono(b)), two = sumOf(ofMono(c), ofMono(d))
    return same(one, two) || same(one, negOf(two))
  })
}
/** What goes into both terms of a pair: with its minus, when the first of them has one; 1, when nothing does. */
function pairHint(a: Mono, b: Mono, ring: Span[], end: string, next?: Hint): Hint {
  const f0 = common(sumOf(ofMono(a), ofMono(b)))!, f: Mono = a.c < 0 ? { ...f0, c: -Math.abs(f0.c) } : f0, plus: Mono = { ...f, c: Math.abs(f.c) }, abs = (m: Mono): Mono => ({ ...m, c: Math.abs(m.c) }), none = isOne1(plus)
  const wrong: { t: string; say: string }[] = []
  if (a.c < 0) wrong.push({ t: $(monoTex(plus)), say: `$${monoTex(a)}$ starts with a minus, so take the minus out too.` })
  const only = [...new Set([...Object.keys(a.e), ...Object.keys(b.e)])].find(l => !(a.e[l] && b.e[l]))
  if (only) wrong.push({ t: $(monoTex({ c: a.c < 0 ? -1 : 1, e: { [only]: 1 } })), say: `There's no $${only}$ in $${monoTex(abs(a.e[only] ? b : a))}$.` })
  if (wrong.length < 2 && !none) wrong.push({ t: $("1"), say: "Look for a letter or a number that is in both." })
  if (wrong.length < 2 && none) wrong.push({ t: $(numTex(Math.max(2, Math.abs(b.c)))), say: `That doesn't go into $${monoTex(abs(a))}$.` })
  const sure = none ? (a.c < 0 ? "Only the minus comes out, so it's $-1$ times a bracket." : "They share nothing, so it's $1$ times a bracket.") : `Yes, $${monoTex(f)}$.`
  return { k: "pick", say: `What goes into both $${monoTex(a.c < 0 ? a : abs(a))}$ and $${monoTex(a.c < 0 ? b : abs(b))}$?`, ring, right: $(monoTex(f)), wrong: wrong.slice(0, 2), yes: sure, ...(next ? { next } : { end }) }
}

function hintFactor(P0: N): Hint | null {
  const P = bare(P0)
  // a product already: the bracket that still factorises
  if (P.k === "mul" || P.k === "pow") { for (const f of factorsOf(P).filter(isSum)) { const h = hintFactor(f); if (h) return h } return null }
  const ts = itemsOf(P), ms = ts.map(t => (t.sg !== 0 ? monoN(itemN(t)) : null))
  if (ts.length < 2) return null
  // two parts with the same bracket
  const parts = ts.map(t => ({ t, b: factorsOf(t.n).filter(isSum) }))
  if (parts.every(p => p.b.length === 1)) {
    const [a, b] = parts.map(p => bare(p.b[0]))
    if (parts.length === 2 && same(a, b)) return { k: "pick", say: "What is in both parts?", ring: parts.map(p => [p.b[0].a, p.b[0].b] as Span), right: $(`(${tex(a)})`), wrong: [{ t: $(monoTex(monoN(mulOf(...factorsOf(ts[0].n).filter(f => !isSum(f)), num(1)))!)), say: "That's only in the first part." }], yes: "Yes, the whole bracket is in both.", end: "Take it out. What's left goes in a second bracket." }
    const spans = parts.map(p => [p.b[0].a, p.b[0].b] as Span)
    if (parts.length === 2 && same(a, negOf(b))) return { k: "pick", say: `How is $${tex(b)}$ different from $${tex(a)}$?`, ring: spans, right: "Both signs are the other way", wrong: [{ t: "It's the same bracket", say: "The order of a take away matters. $5 - 2$ isn't $2 - 5$." }], yes: `Yes, so $${tex(b)}$ is $-(${tex(a)})$.`, end: "Write it that way. The sign in front changes too." }
    return { k: "tell", say: "The two brackets have to be the same. Check what you took out.", ring: spans }
  }
  // one pair has its bracket, and the other two terms are still loose
  const loose = ts.filter((_, i) => !parts[i].b.length), done = parts.filter(p => p.b.length === 1)
  if (ts.length === 3 && done.length === 1 && loose.length === 2) {
    const [u, v] = loose.map(t => monoN(itemN(t)))
    if (u && v) return pairHint(u, v, loose.map(t => spanOf(t)), `Its bracket has to match $(${tex(bare(done[0].b[0]))})$.`)
  }
  if (ms.some(m => !m)) return null
  const M = ms as Mono[], c = common(P)!, one = near(c.c, 1) && !Object.keys(c.e).length, texs = M.map(m => $(monoTex({ ...m, c: Math.abs(m.c) })))
  if (!one) {
    const wrong: { t: string; say: string }[] = []
    const part = [2, 3, 5, 7, 11, 13].find(d => Number.isInteger(c.c / d)), less = Object.keys(c.e).length && c.c > 1 ? { c: c.c, e: {} } : c.c > 3 && part ? { c: c.c / part, e: c.e } : null
    if (less) wrong.push({ t: $(monoTex(less)), say: "That goes into both, but something bigger does too." })
    // a letter that only one of them has, and the numbers themselves
    const extra = ts.length === 2 ? [0, 1].flatMap(i => Object.keys(M[i].e).filter(l => (M[i].e[l] ?? 0) > (M[1 - i].e[l] ?? 0) && !M[1 - i].e[l]).map(l => ({ l, no: texs[1 - i] })))[0] : undefined
    if (extra && Object.keys(c.e).length) wrong.push({ t: $(monoTex({ c: c.c, e: { ...c.e, [extra.l]: 1 } })), say: `There's no $${extra.l}$ in ${extra.no}.` })
    for (const n of [Math.min(...M.map(m => Math.abs(m.c))), Math.max(...M.map(m => Math.abs(m.c)))]) {
      const no = M.find(m => !Number.isInteger(m.c / n))
      if (no && !near(n, c.c)) wrong.push({ t: $(monoTex({ c: n, e: c.e })), say: `$${numTex(n)}$ doesn't go into $${numTex(Math.abs(no.c))}$.` })
    }
    if (!wrong.length) wrong.push({ t: $(monoTex({ c: c.c * 2, e: c.e })), say: `That doesn't go into ${texs[0]}.` })
    return { k: "pick", say: ts.length === 2 ? `What is the most that goes into both ${and(texs)}?` : "What is the most that goes into every term?", ring: ts.map(t => spanOf(t)), right: $(monoTex(c)), wrong: wrong.slice(0, 2), yes: `Yes, $${monoTex(c)}$.`, end: "It goes outside a bracket. What's left goes inside." }
  }
  if (ts.length === 4) {
    const good = partners(M), ask = (at: number, end: string, next?: Hint): Hint => pairHint(M[at], M[at + 1], [spanOf(ts[at]), spanOf(ts[at + 1])], end, next)
    if (good.includes(1)) return ask(0, "", ask(2, "Now write both pairs with a bracket."))
    if (!good.length) return { k: "tell", say: "Put the terms in pairs that share a factor.", ring: ts.map(t => spanOf(t)) }
    // the first two can't be a pair: which one goes with the first term?
    return {
      k: "tap", say: `Tap a term that shares something with $${monoTex(M[0])}$.`, yes: "Yes, those two go together.", end: "Write those two first, then the other two.",
      taps: [1, 2, 3].map(q => {
        const f = common(sumOf(ofMono(M[0]), ofMono(M[q])))!, others = [1, 2, 3].filter(x => x !== q), show = (k: number) => $(monoTex({ ...M[k], c: Math.abs(M[k].c) }))
        return { at: spanOf(ts[q]), say: good.includes(q) ? null : isOne1(f) ? `${show(0)} and ${show(q)} share nothing.` : `Those share $${monoTex(f)}$, but ${show(others[0])} and ${show(others[1])} won't give the same bracket.` }
      }),
    }
  }
  const more = factorisesMore(toPoly(P)!)
  if (more === "squares") {
    const [u, v] = M, r = (m: Mono): Mono => ({ c: Math.sqrt(Math.abs(m.c)), e: Object.fromEntries(Object.entries(m.e).map(([l, p]) => [l, p / 2])) }), big = Math.abs(v.c) > 1 ? v : u, at = big === v ? 1 : 0
    return { k: "pick", say: `What is $${monoTex({ ...big, c: Math.abs(big.c) })}$ the square of?`, ring: [spanOf(ts[at])], right: $(monoTex(r(big))), wrong: [{ t: $(monoTex({ c: Math.abs(big.c), e: r(big).e })), say: `$${numTex(Math.abs(big.c))} \\times ${numTex(Math.abs(big.c))}$ is $${numTex(big.c * big.c)}$.` }, { t: $(monoTex({ c: Math.abs(big.c) / 2, e: r(big).e })), say: "Half isn't the square root." }].filter(w => w.t !== $(monoTex(r(big)))), yes: `Yes, $${monoTex(r(big))}$.`, end: "One bracket has a $+$ and the other a $-$." }
  }
  if (more === "quadratic") {
    const sq = M.find(m => Object.values(m.e).includes(2)), mid = M.find(m => Object.keys(m.e).length && !Object.values(m.e).includes(2)), last = M.find(m => m !== sq && m !== mid)!
    if (!sq || !mid) return null
    const two = twoNumbers(sq.c * last.c, mid.c)
    if (!two) return null
    const ac = numTex(sq.c * last.c), b = numTex(mid.c)
    const why = ([u, v]: [number, number]) => (near(u * v, sq.c * last.c) ? `Those add to $${numTex(u + v)}$.` : `Those multiply to $${numTex(u * v)}$.`)
    return { k: "pick", say: `Which two numbers multiply to $${ac}$ and add to $${b}$?`, ring: ts.map(t => spanOf(t)), right: pairTex(two.right), wrong: two.wrong.map(w => ({ t: pairTex(w), say: why(w) })), yes: "Yes, those two.", end: near(sq.c, 1) ? "They go in the two brackets." : `Split the $${monoTex(mid)}$ with them, then take out factors.` }
  }
  return null
}

function hintFraction(P0: N): Hint | null {
  const P = bare(P0)
  const ts = itemsOf(P)
  if (ts.length > 1 && ts.some(t => isDiv(t.n))) {
    const ds: N[] = []
    for (const t of ts) if (isDiv(t.n)) { const d = bare((bare(t.n) as { d: N }).d); if (!ds.some(x => same(x, d))) ds.push(d) }
    const ns = ds.map(d => monoN(d)), plainN = ns.every(m => m && !Object.keys(m.e).length), at = ts.filter(t => isDiv(t.n)).map(t => { const F = bare(t.n) as N & { k: "div" }; return [F.d.a, F.d.b] as Span })
    if (ds.length === 1) {
      const m = monoN(ds[0]), one = small(tex(ds[0])), two = m ? monoTex({ ...m, c: m.c * at.length }) : `${at.length}(${one})`
      return { k: "pick", say: "The bottoms are the same now. What is the new bottom?", ring: at, right: $(one), wrong: [{ t: $(two), say: "The bottoms aren't added, only the tops." }], yes: `Yes, it stays $${one}$.`, end: "Put all the tops over it, with their signs." }
    }
    const D = ds.map(d => (isSum(d) ? `(${tex(d)})` : tex(d))), allMono = ns.every(Boolean)
    if (plainN || allMono) {
      const cs = ns.map(m => Math.round(m!.c)), l = cs.reduce((a, b) => lcm(a, b), 1), e = Object.assign({}, ...ns.map(m => m!.e)) as Record<string, number>, right = { c: l, e }
      const add = { c: cs.reduce((a, b) => a + b, 0), e }, max = { c: Math.max(...cs), e }
      return { k: "pick", say: "Which bottom will work for all of them?", ring: at, right: $(monoTex(right)), wrong: [{ t: $(monoTex(add)), say: `$${numTex(cs[0])}$ doesn't go into $${numTex(add.c)}$.` }, ...(near(max.c, l) ? [] : [{ t: $(monoTex(max)), say: `$${numTex(cs.find(x => max.c % x)!)}$ doesn't go into $${numTex(max.c)}$.` }])].filter(w => w.t !== $(monoTex(right))), yes: `Yes, $${monoTex(right)}$.`, end: "Multiply each top by what its bottom was multiplied by." }
    }
    return { k: "pick", say: "What will the bottom be when they're added?", ring: at, right: $(D.join("")), wrong: [{ t: $(D.map(d => d.replace(/^\(|\)$/g, "")).join(" + ")), say: "Bottoms aren't added. They have to be made the same." }], yes: "Yes, both of them multiplied.", end: "Multiply each top by the other bottom." }
  }
  if (P.k === "mul" && P.fs.some(isDiv)) {
    // a part that factorises comes first: what is in both can cancel then
    for (const f of P.fs.map(bare)) for (const n of f.k === "div" ? [f.n, f.d] : [f]) if (isSum(n)) { const h = hintFactor(n); if (h) return { ...h, end: h.k === "tell" ? h.end : `${h.end ?? ""} Then cancel.`.trim() } }
    return { k: "pick", say: "These two multiply. What goes over what?", ring: [[P.a, P.b]], right: "Top times top, over bottom times bottom", wrong: [{ t: "Turn one over first", say: "That's for dividing." }], yes: "Yes. Whatever is in the top and the bottom cancels.", end: "Now write your line." }
  }
  if (P.k !== "div") return null
  // one fraction divided by another
  if (isDiv(P.d)) return { k: "pick", say: "One fraction divides the other. What do you do first?", ring: [[P.a, P.b]], right: "Turn the second one over and multiply", wrong: [{ t: "Turn the first one over and multiply", say: "The first one stays as it is." }], yes: "Yes. Dividing by a fraction is multiplying by it turned over.", end: "Write that line." }
  if (hasProduct(P.n) && isSum(P.n) && P.n.k !== "mul") return hintFor(P.n, "expanded")
  const like = isSum(P.n) ? hintLike(P.n) : null
  if (like) return like
  const top = factorsOf(bare(P.n)), bot = factorsOf(bare(P.d)), both = top.filter(isSum).find(f => bot.some(g => isSum(g) && same(bare(f), bare(g))))
  if (both) { const g = bot.find(x => isSum(x) && same(bare(both), bare(x)))!; return { k: "pick", say: "What is in the top and the bottom?", ring: [[both.a, both.b], [g.a, g.b]], right: $(`(${tex(bare(both))})`), wrong: [{ t: $(monoTex(monoN(itemN(itemsOf(both)[0]))!)), say: "Only a whole bracket can cancel, not one term of it." }], yes: "Yes, so it cancels from both.", end: "Write what is left." } }
  if (cancels(P) && !isSum(P.n) && !isSum(P.d)) {
    const a = common(P.n), b = common(P.d)
    if (a && b) {
      const x = Math.round(a.c), y = Math.round(b.c), g = gcd(x, y), ls = Object.keys(a.e).filter(l => b.e[l]), no = Object.keys(a.e).find(l => !b.e[l]) ?? Object.keys(b.e).find(l => !a.e[l]), ring: Span[] = [[P.a, P.b]]
      const then = ls.length ? `Cancel the $${ls[0]}$ too, then write your line.` : "Now write your line."
      if (g > 1) {
        const less = [2, 3, 5, 7].find(d => g % d === 0 && d < g), big = [Math.min(x, y), g * 2].find(n => n !== g && (x % n || y % n))!
        return { k: "pick", say: `What is the biggest number that goes into $${x}$ and $${y}$?`, ring, right: $(`${g}`), wrong: [...(less ? [{ t: $(`${less}`), say: "That goes into both, but something bigger does too." }] : []), { t: $(`${big}`), say: `$${big}$ doesn't go into $${x % big ? x : y}$.` }], yes: `Yes, $${g}$. Divide both by it.`, end: then }
      }
      if (ls.length && no) return { k: "pick", say: "Which letter is in the top and the bottom?", ring, right: $(ls[0]), wrong: [{ t: $(no), say: `The $${no}$ is only in the ${a.e[no] ? "top" : "bottom"}.` }], yes: `Yes, so one $${ls[0]}$ cancels from each.`, end: "Now write your line." }
      if (ls.length) return { k: "tell", say: `There's an $${ls[0]}$ in the top and in the bottom.`.replace(/an \$(?![aefhilmnorsx])/, "a $"), ring }
    }
  }
  // the part that still factorises
  for (const [side, n] of [["bottom", P.d], ["top", P.n]] as const) if (isSum(n) || bare(n).k === "mul") { const h = hintFactor(n); if (h) return { ...h, end: h.end?.startsWith("Split") ? h.end.replace(", then take out factors.", ` to factorise the ${side}.`) : `Use that to factorise the ${side}.` } }
  return null
}

function hintIndex(P0: N): Hint | null {
  const P = bare(P0)
  const at: Span[] = [[P.a, P.b]]
  if (P.k === "pow") {
    const p = value(P.e, {}), e = small(tex(P.e))
    if (near(p, 0)) return { k: "pick", say: "What is anything to the power $0$?", ring: at, right: "$1$", wrong: [{ t: "$0$", say: "Each step down divides, and the last one leaves $1$." }], yes: "Yes, it's always $1$." }
    const F = bare(P.n), tb = F.k === "div" && !near(p, 0) ? [F.n, F.d].map(n => factorsOf(bare(n)).flatMap(f => [...letters(f)])) : null, both = tb?.[0].find(l => tb[1].includes(l))
    if (both) return { k: "pick", say: `$${both}$ is on the top and the bottom. What can you do first?`, ring: at, right: "Simplify the bracket", wrong: [{ t: "Add the indices", say: "Here they divide, so the indices are taken away." }], yes: "Yes, that makes the rest easier.", end: "Keep the bracket and its index for now." }
    if (p < 0) return { k: "pick", say: `What does the minus in the index do?`, ring: at, right: "It turns it over", wrong: [{ t: "It makes it negative", say: "The answer stays positive. It means one over it." }], yes: "Yes, one over it.", end: "Turn it over, then deal with the rest of the index." }
    const d = bare(P.e)
    if (d.k === "div") { const q = value(d.d, {}), r = value(d.n, {}); return { k: "pick", say: `What does the $${numTex(q)}$ in the index $${e}$ mean?`, ring: at, right: near(q, 2) ? "A square root" : near(q, 3) ? "A cube root" : `The $${numTex(q)}$th root`, wrong: [{ t: `Divide by $${numTex(q)}$`, say: "But $9^{\\tfrac{1}{2}}$ is $3$, and half of $9$ is $4.5$." }], yes: near(r, 1) ? "Yes." : `Yes. Then the $${numTex(r)}$ is an ordinary power.`, end: "Do it to the number and to each letter." } }
    return { k: "pick", say: `What does the power $${e}$ go to?`, ring: at, right: "Everything in the bracket", wrong: [{ t: "Only the letters", say: "The number is in the bracket too." }], yes: "Yes, the number and the letters.", end: "For a letter with an index, multiply the two." }
  }
  if (P.k === "div" && !itemsHavePower(P)) return { k: "pick", say: "What happens to the indices when you divide?", ring: at, right: "Take them away", wrong: [{ t: "Divide them", say: "Try $x^4 \\div x^2$ written out. Two are left." }], yes: "Yes, top take away bottom.", end: "Do the numbers, then each letter." }
  if (P.k === "mul" && P.fs.some(isDiv)) return { k: "tell", say: "Write it as one fraction first.", ring: at }
  if (P.k === "mul" || P.k === "div") {
    const inner = (P.k === "mul" ? P.fs : [P.n, P.d]).map(bare).find(f => f.k === "pow" && (f.n.k === "par" || f.n.k === "num"))
    if (inner) return hintIndex(inner)
    return { k: "pick", say: "What happens to the indices when you multiply?", ring: at, right: "Add them", wrong: [{ t: "Multiply them", say: "Try $x^2 \\times x^3$ written out. It has five $x$s." }], yes: "Yes, add them.", end: "Multiply the numbers, and add the indices." }
  }
  return null
}
const itemsHavePower = (F: N & { k: "div" }) => [F.n, F.d].some(n => factorsOf(bare(n)).some(f => f.k === "pow" && f.n.k === "par"))

function hintSquare(P: N): Hint | null {
  const ts = itemsOf(P), ms = ts.map(t => (t.sg !== 0 ? monoN(itemN(t)) : null)), mid = ms.findIndex(m => m && Object.values(m.e).join() === "1")
  if (mid >= 0) { const b = ms[mid]!.c, l = Object.keys(ms[mid]!.e)[0]; return { k: "pick", say: `What is half of the $${numTex(b)}$ in $${monoTex(ms[mid]!)}$?`, ring: [spanOf(ts[mid])], right: $(numTex(b / 2)), wrong: [{ t: $(numTex((b * b) / 4)), say: "That's half of it squared. That comes later." }, { t: $(numTex(b * 2)), say: "That's double it." }], yes: `Yes, so the bracket is $(${l} ${b < 0 ? "-" : "+"} ${numTex(Math.abs(b / 2))})^2$.`, end: "Take away what the bracket adds on." } }
  return hintLike(P)
}

// ── the kind ─────────────────────────────────────────────────────────────

/** A line without the plus sign nobody needs. */
const clean = (v: string) => v.replace(/^\+/, "")
/** The same terms, in any order. */
const sorted = (v: string) => { const n = parse(v); return n ? itemsOf(n).map(t => typed(itemN(t))).sort().join("|") : v }

export function exprKind(E: Expr): Kind {
  const Q = parse(E.from)!, vars = E.vars ?? [...letters(Q)].sort(), ops = [...new Set([...OPS[E.form], ...(E.ops ?? [])])]
  const envs = E.at ? [E.at, E.at] : ENVS, eq = (a: N, b: N) => same(a, b, envs)
  const model = E.model.map(modelLine), keys = padFor(E.form === "number" ? [] : vars, ops, "", true)
  const answer = model[model.length - 1].full
  const judge = (typed0: string, lines: string[]): Judged => {
    const v = clean(typed0), T = parse(v), last = lines[lines.length - 1], P = parse(last)!
    if (!T) return { k: "calm", say: /^[+−×÷]|[+−×÷(√.]$/.test(v) || v.split("(").length !== v.split(")").length ? "That line isn't finished yet." : "I can't read that line. Check it again." }
    if (lines.length > 1 && v === last) return { k: "calm", say: "That's the line above. Change one thing in it." }
    if (lines.includes(v)) return { k: "calm", say: lines.length > 1 ? "That line is already there. Go on from the last one." : "That's the question. Do the first step to it." }
    if (!Number.isFinite(value(T, envs[0]))) return { k: "calm", say: "Something there is divided by $0$. Check it again." }
    if (eq(T, Q)) {
      const left = E.also?.some(a => sorted(a) === sorted(v)) ? null : leftIn(v, T, E.form, Q)
      if (!left) return { k: "right", v, done: true, say: E.end ?? `Yes, it's $${small(tex(T))}$.` }
      const did = didWhat(P, T, E.form)
      // (a line that looks finished: what is left matters more than what was done)
      return { k: "right", v, done: false, say: did === PLAIN || (left === CANCELS && !sharesBracket(T)) ? left : did }
    }
    // the lines a good answer goes on with after this one
    const k = lines.length === 1 ? -1 : model.findIndex(m => sorted(m.full) === sorted(last)), next = model.slice(k >= 0 || lines.length === 1 ? k + 1 : lines.length - 1)
    return { k: "wrong", slip: findSlip(T, P, E.form, { at: E.at, slips: E.slips, next: next.map(m => parse(m.full)!), v, right: next[0]?.full }, envs) }
  }
  return {
    first: [E.from], tex: E.tex ? [E.tex] : undefined, left: E.left, lead: true, vars, ops, keys, cols: E.cols, model: model.map(m => m.full), half: [4.2, 5],
    longest: ["With $x = 2$, the line above is $17$ but yours is $13$.", `Yes, it's $${small(tex(parse(answer) ?? Q))}$.`],
    judge,
    hintOf: (lines, was) => {
      const last = lines[lines.length - 1], own = E.hints?.[last] ?? (lines.length === 1 ? E.hints?.[""] : undefined)
      if (own) return own
      const J = was ? judge(was, lines) : null
      return hintFor(parse(last)!, E.form, J?.k === "wrong" ? J.slip : null, E.at)
    },
    begin: lines => beginOf(E, model, lines),
  }
}

/** The next line, started: the model's own next line if the student is on its way, else the first product, or the like terms, of theirs. */
function beginOf(E: Expr, model: { full: string; begun: Begun }[], lines: string[]): Begun | null {
  const last = lines[lines.length - 1], at = lines.length === 1 ? -1 : model.findIndex(m => sorted(m.full) === sorted(last))
  if (lines.length === 1 || at >= 0) { const m = model[at + 1]; if (m?.begun.v) return m.begun }
  const P = parse(last)!
  if (E.form === "factorised") {
    // what goes outside, and an empty bracket after it
    const c = P.k === "sum" && itemsOf(P).length > 1 ? common(P) : null, v = c && !(near(c.c, 1) && !Object.keys(c.e).length) ? typed(ofMono(c)) : ""
    return v ? { v: `${v}()`, at: v.length + 1 } : null
  }
  if (E.form === "simplified" || E.form === "expanded") {
    const ts = itemsOf(P), i = ts.findIndex(t => hasProduct(t.n))
    if (i >= 0) {
      const fs = factorsOf(ts[i].n), sums = fs.filter(isSum), k = monoN(mulOf(...fs.filter(f => !isSum(f)), num(ts[i].sg || 1))), sq = squareOf(ts[i].n), lone = ts.length === 1 && ts[i].sg > 0
      // a bracket squared: it is written twice
      if (sq) { const b = typed(sq); return lone && fs.length === 1 ? { v: `(${b})()`, at: b.length + 3 } : null }
      if (sums.length > 1 && lone && fs.length === sums.length) {
        // like terms inside a bracket first; else the first term of one bracket times all of the next, and a third bracket kept
        const q = sums.findIndex(s => likeStart(s)), br = (s: N) => `(${typed(bare(s))})`
        if (q >= 0) { const v = `${sums.slice(0, q).map(br).join("")}(${likeStart(sums[q])}`; return { v: `${v})${sums.slice(q + 1).map(br).join("")}`, at: v.length } }
        const [A, B, ...more] = sums, made = itemsOf(B).map(t => monoN(mulOf(itemN(itemsOf(A)[0]), itemN(t))))
        if (made.some(m => !m)) return null
        const v = inARow(made as Mono[])
        return more.length ? { v: `(${v})${more.map(br).join("")}`, at: v.length + 1 } : { v }
      }
      if (sums.length !== 1 || !k) return null
      const first = monoN(mulOf(ofMono(k), itemN(itemsOf(sums[0])[0])))
      if (!first) return null
      const head = typed(sumOf(...ts.slice(0, i).map(itemN), ofMono(first))), tail = ts.slice(i + 1).map(t => { const u = typed(itemN(t)); return u.startsWith("−") ? u : `+${u}` }).join("")
      return { v: head + tail, at: tail ? head.length : undefined }
    }
    const v = likeStart(P)
    if (v) return { v }
  }
  return null
}
/** A sum with its first like terms put together, and the terms before them; what comes after is left to write (null: nothing would be left, or nothing goes together). */
function likeStart(P: N): string | null {
  const ms = itemsOf(P).map(t => monoN(itemN(t)))
  if (ms.some(m => !m)) return null
  const kinds: Mono[][] = []
  for (const m of ms as Mono[]) { const g = kinds.find(k => sameLetters(k[0], m)); if (g) g.push(m); else kinds.push([m]) }
  const q = kinds.findIndex(k => k.length > 1), sum = (k: Mono[]): Mono => ({ c: k.reduce((a, m) => a + m.c, 0), e: k[0].e })
  if (q < 0) return null
  // (the last kind is always left to the student)
  const v = kinds.slice(0, Math.min(q + 1, kinds.length - 1)).map(sum).filter(m => !near(m.c, 0))
  return v.length ? inARow(v) : null
}
/** Terms as they are typed one after another: x²−x. */
const inARow = (ms: Mono[]) => ms.map((m, i) => { const u = typed(ofMono(m)); return i && !u.startsWith("−") ? `+${u}` : u }).join("")
export { divOf }
