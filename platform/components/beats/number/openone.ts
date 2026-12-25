/**
 * A line with one thing wrong in it: one number, one sign, one letter, one term.
 *
 * Most wrong lines are right but for that. This finds the number (or the
 * sign) that would make the line follow, and then where it should have come
 * from: copied from the line above, two numbers multiplied, like terms put
 * together. So the board can point at the very place and say what to look at
 * again, without saying what should be there. If it can't tell where the
 * number comes from, it says so (`sure` is false), and a likelier mistake can
 * be looked for first. Nothing here draws anything.
 */

import {
  type Env, type Item, type Mono, type N,
  bare, factorsOf, held, isSum, itemN, itemsOf, letters, monoN, monoTex, mulOf, near, negOf, num, numTex, ratio, same, sameLetters, small, spanOf, swap, tex, value,
} from "./openmath"
import type { Span } from "./openkind"

/** An expression on its own, or the two sides of an equation. */
export type Sides = N[]
/** When a line follows from the one above, and what a number in it has to be for that. */
export interface Rule {
  /** Does this line follow? 2: it is the same equation; 1: only if it was multiplied or divided by some number; 0: no */
  holds: (M: Sides) => How
  /** `line(w)` is the line with w in that place; it changes evenly as w does */
  need: (line: (w: number) => Sides) => { w: number; how: How } | null
}
type How = 0 | 1 | 2
export interface OneOff {
  kind: "copy" | "sign" | "number" | "multiply" | "fraction"
  say: string
  /** it is known where the right one comes from */
  sure: boolean
  /** the student may have left the multiplying out, or added: a mistake that has its own words, so those come first */
  soft?: boolean
  /** the part of the line above, and the part of this one */
  from?: Span
  to: Span
  /** only the sign of it is wrong */
  sign: boolean
  caret: number
}

// ── when a line follows ──────────────────────────────────────────────────

const LETTERS = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"]
/** Numbers for every letter, to compare two lines at. */
const AT: Env[] = [0, 1, 2, 3, 4, 5].map(k => Object.fromEntries(LETTERS.map((ch, i) => [ch, Number((7.313 + k * 2.713 + ((i * 7) % 26) * 0.387).toFixed(4))])))
const close = (a: number, b: number) => near(a, b, 1e-6)
/** A number a student could write, from one that was worked out (null: it isn't one). */
const neat = (w: number): number | null => { const [p, q] = ratio(Math.round(w * 1e9) / 1e9); return close(w, Math.round(w)) ? Math.round(w) : close(w, Number(w.toFixed(3))) ? Number(w.toFixed(3)) : q > 1 && close(w, p / q) ? p / q : null }
/** One number for all of these (null: they differ). */
const agreed = (ws: number[]) => (ws.length > 1 && ws.every(w => Number.isFinite(w) && close(w, ws[0])) ? neat(ws[0]) : null)
const off = (M: Sides, e: Env) => value(M[0], e) - value(M[1], e)

/** An expression: it comes to the same as the line above. */
export const sameAs = (P: N): Rule => ({
  holds: M => (same(M[0], P) ? 2 : 0),
  need: line => { const w = agreed(AT.map(e => { const a = value(line(0)[0], e), b = value(line(1)[0], e) - a; return (value(P, e) - a) / b })); return w === null ? null : { w, how: 2 } },
})
/** A formula: it fits one of the question's own answers, whatever the other letters are (`sets`: the answers, for each choice of those). */
export const atAnswers = (sets: Env[][]): Rule => {
  const nth = Array.from({ length: Math.min(...sets.map(s => s.length)) }, (_, j) => sets.map(s => s[j]))
  return {
    holds: M => (sets.length > 1 && nth.some(es => es.every(e => close(value(M[0], e), value(M[1], e)))) && AT.some(e => !close(value(M[0], e), value(M[1], e))) ? 2 : 0),
    need: line => { for (const es of nth) { const w = agreed(es.map(e => { const a = off(line(0), e); return -a / (off(line(1), e) - a) })); if (w !== null) return { w, how: 2 } } return null },
  }
}
/**
 * An equation with numbers: its two sides differ by the same as the ones above, or by so many times it (`by`: what
 * may have been multiplied by, the bottoms of the fractions and all of them together). Any other whole number of
 * times is possible too, but a line only seldom goes that way, so what it gives is tried last.
 */
export const inStep = (P: Sides, by: N[]): Rule => {
  const Bs: N[] = [num(1), ...by], whole = (c: number) => Math.abs(c) > 0.5 && close(c, Math.round(c))
  const how = (c: number): How => (!Number.isFinite(c) || near(c, 0) ? 0 : close(Math.abs(c), 1) ? 2 : whole(c) || whole(1 / c) ? 1 : 0)
  return {
    holds: M => Math.max(...Bs.map(B => { const rs = AT.map(e => off(M, e) / (value(B, e) * off(P, e))); return rs.every(r => close(r, rs[0])) ? how(rs[0]) : 0 })) as How,
    need: line => {
      const a = AT.map(e => off(line(0), e)), b = AT.map((e, i) => off(line(1), e) - a[i])
      let best: { w: number; how: How } | null = null
      for (const B of Bs) {
        const d = AT.map(e => value(B, e) * off(P, e)), D = b[1] * d[0] - b[0] * d[1]
        if (![...a, ...b, ...d].every(Number.isFinite) || Math.abs(D) < 1e-9) continue
        const w0 = (a[0] * d[1] - a[1] * d[0]) / D, c = (a[0] + w0 * b[0]) / d[0], h = how(c), w = neat(w0)
        if (h && w !== null && (!best || h > best.how) && AT.every((_, i) => close(a[i] + w0 * b[i], c * d[i]))) best = { w, how: h }
      }
      return best
    },
  }
}

// ── the pieces of a line ─────────────────────────────────────────────────

interface Place {
  side: number
  n: N
  /** the term it is in, and the sum that term is in (null: the term is the whole side) */
  item: Item
  sum: N | null
  /** the term of the side itself */
  top: Item
  /** a change here shows in the line as it is (1), as one over it (−1), or in no simple way (0) */
  how: 1 | -1 | 0
  /** it is an index */
  up: boolean
}
/** Every number and letter of a side, and where it is. */
function places(root: N, side: number): Place[] {
  const out: Place[] = [], whole: Item = { sg: 1, n: root, s: null }
  const go = (n: N, item: Item, sum: N | null, top: Item, how: Place["how"], up: boolean) => {
    switch (n.k) {
      case "num": case "var": out.push({ side, n, item, sum, top, how, up }); break
      case "par": go(n.n, item, sum, top, how, up); break
      case "sum": n.ts.forEach(t => go(t.n, t, n, bare(root) === n ? t : top, how === 1 ? 1 : 0, up)); break
      case "mul": n.fs.forEach(f => go(f, item, sum, top, how, up)); break
      case "div": go(n.n, item, sum, top, how, up); go(n.d, item, sum, top, how === 1 ? -1 : 0, up); break
      case "pow": go(n.n, item, sum, top, 0, up); go(n.e, item, sum, top, 0, true); break
      case "root": go(n.n, item, sum, top, 0, up); break
    }
  }
  go(root, whole, null, whole, 1, false)
  return out
}
interface Piece { t: Item; side: number; /** a term of the side itself */ own: boolean; /** the sum it is in */ sum: N | null }
/** Every sum of two or more terms in a line, and every term of every sum (a side of one term is a term too, and so is a top or a bottom). */
function piecesOf(P: Sides): { sums: N[]; items: Piece[] } {
  const sums: N[] = [], items: Piece[] = []
  const go = (n: N, side: number, own: boolean) => {
    switch (n.k) {
      case "par": case "root": go(n.n, side, false); break
      case "sum": if (n.ts.length > 1) sums.push(n); n.ts.forEach(t => { items.push({ t, side, own, sum: n }); go(t.n, side, false) }); break
      case "mul": n.fs.forEach(f => go(f, side, false)); break
      case "div": for (const x of [n.n, n.d]) { if (bare(x).k !== "sum") items.push({ t: { sg: 1, n: x, s: null }, side, own: false, sum: null }); go(x, side, false) } break
      case "pow": go(n.n, side, false); break
    }
  }
  P.forEach((n, i) => { if (bare(n).k !== "sum") items.push({ t: { sg: 1, n, s: null }, side: i, own: true, sum: null }); go(bare(n), i, true) })
  return { sums, items }
}
const join = (a: Mono, b: Mono): Mono => { const e = { ...a.e }; for (const [l, q] of Object.entries(b.e)) e[l] = (e[l] ?? 0) + q; return { c: a.c * b.c, e: Object.fromEntries(Object.entries(e).filter(([, q]) => Math.abs(q) > 1e-9)) } }
interface Product {
  /** what it comes to, and how it is asked for: 3 × (−1) × 2 */
  p: Mono
  say: string
  /** the numbers that are multiplied (none: two products put together, as −3x and −x in (x − 1)(x − 3)) */
  by: [number, number] | null
  at: Span
  side: number
  /** where it comes on its side, once everything is multiplied out (−1: not on the side itself) */
  i: number
}
/** The products there are to work out in a line: 3 and 2x in 3(2x − 1), x and −3 in (x + 2)(x − 3). */
function products(items: Piece[]): Product[] {
  const out: Product[] = [], next = [0, 0], inside = (n: N) => itemsOf(n).map(t => (t.sg === 0 ? null : monoN(itemN(t)))).filter((m): m is Mono => !!m)
  const asked = (...ms: Mono[]) => ms.map((m, i) => (i ? held(monoTex(m)) : monoTex(m))).join(" \\times ")
  for (const { t, side, own } of items) {
    const put = (p: Mono, say: string, by: Product["by"], at0?: number) => { out.push({ p, say, by, at: spanOf(t), side, i: !own ? -1 : at0 ?? next[side]++ }) }
    const fs = factorsOf(t.n), squares = fs.filter(f => f.k === "pow" && isSum(f.n) && near(value(f.e, {}), 2)), sums = fs.filter(f => isSum(f)), m = t.sg === 0 ? null : monoN(mulOf(...fs.filter(f => !sums.includes(f) && !squares.includes(f)), num(1)))
    const k: Mono = { c: (m?.c ?? 0) * t.sg, e: m?.e ?? {} }, plain = near(k.c, 1) && !Object.keys(k.e).length, base = squares[0] as (N & { k: "pow" }) | undefined
    const two = !m ? null : base && squares.length === 1 && !sums.length ? [bare(base.n), bare(base.n)] : sums.length === 2 && !squares.length ? sums : null
    if (two) {
      const all = inside(two[0]).flatMap(a => inside(two[1]).map(b => ({ a, b, p: join(k, join(a, b)) }))), from = next[side]
      // (each on its own only where nothing else goes with it: 3x² and −6 in 3(x − 1)(x + 2), not its two x terms)
      for (const q of all) if (plain || all.every(o => o === q || !sameLetters(o.p, q.p))) put(q.p, plain ? asked(q.a, q.b) : asked(k, q.a, q.b), plain ? [q.a.c, q.b.c] : [k.c, q.a.c * q.b.c])
      // the two in the middle, put together
      if (all.length === 4 && sameLetters(all[1].p, all[2].p)) {
        const [x, y] = [all[1], all[2]].map(q => join(q.a, q.b)), both: Mono = { c: x.c + y.c, e: x.e }
        if (!near(both.c, 0)) put(join(k, both), plain ? sumText([x, y]) : `${monoTex(k)}(${sumText([x, y])})`, null, from + 1)
      }
    } else if (m && sums.length === 1 && !squares.length && !plain) for (const b of inside(sums[0])) put(join(k, b), asked(k, b), [k.c, b.c])
    else if (own) next[side]++
  }
  return out
}
/** Is it only numbers, with something to work out in it: 9 × 2, 5 + 4? */
const toWorkOut = (n: N): boolean => { const b = bare(n); return !letters(b).size && (b.k === "mul" || b.k === "div" || b.k === "pow" || b.k === "root" || (b.k === "sum" && (b.ts.length > 1 || toWorkOut(b.ts[0].n)))) }
const valueOf = (p: Place) => (p.n as { v: number }).v
/** Is this very number written in it? */
const written = (n: N, w: number) => places(n, 0).some(p => p.n.k === "num" && !p.up && near(valueOf(p), Math.abs(w)))

const alikeM = (a: Mono, b: Mono) => sameLetters(a, b) && near(a.c, b.c)
/** A term as it stands in its line: −1, 2x, 8 × 75. */
const shown = (t: Item) => { const m = bare(t.n).k === "div" || toWorkOut(t.n) ? null : monoN(itemN(t)); return m && Object.values(m.e).every(p => p > 0) ? monoTex(m) : `${t.sg < 0 ? "-" : ""}${small(tex(t.n))}` }
/** The same with the plus it is written with: +5. */
const signed = (t: Item) => { const s = shown(t); return t.s !== null && t.sg > 0 && !s.startsWith("-") ? `+${s}` : s }
/** The number and the letters it stands in front of: 3x, in 3x(x + 2). */
function front(p: Place): Mono | null {
  const find = (n: N): Mono | null => {
    if (n.k === "mul") { const i = n.fs.indexOf(p.n); return i >= 0 ? monoN(mulOf(p.n, ...n.fs.filter((f, j) => j > i && !isSum(f)))) : n.fs.map(find).find(Boolean) ?? null }
    if (n.k === "div") return find(n.n) ?? find(n.d)
    return n.k === "par" ? find(n.n) : n === p.n ? monoN(n) : null
  }
  return find(p.item.n)
}
const sumText = (ms: Mono[]) => ms.map((m, i) => { const t = monoTex(m); return i === 0 ? t : t.startsWith("-") ? ` - ${t.slice(1)}` : ` + ${t}` }).join("")

/**
 * The one thing wrong in `Q`, if there is only one: `P` is the line above it (`was`: as it is written, if some of its
 * letters have been given their numbers).
 * (Null: more than one thing is wrong, or nothing simple would put it right.)
 */
export function oneOff(P: Sides, Q: Sides, rule: Rule, was: Sides = P): OneOff | null {
  const above = piecesOf(P), spots = Q.flatMap((n, i) => places(n, i)), old = P.flatMap((n, i) => places(n, i)), prods = products(above.items)
  const theirs = was === P ? [] : piecesOf(was).items, own = (t: Item) => theirs.find(x => String(spanOf(x.t)) === String(spanOf(t)))?.t ?? t
  const put = (side: number, at: N, by: N): Sides => Q.map((n, i) => (i === side ? swap(n, at, by) : n))
  const inSum = (s: N, t: Item) => (s.k === "sum" ? s.ts.find(x => x.sg !== 0 && same(itemN(x), itemN(t))) : undefined)
  /** Are the two sides the other way round from the line above? (null: it can't be told) */
  const turnedOver = (M: Sides): boolean | null => { const rs = P.length > 1 ? AT.map(e => off(M, e) / off(P, e)) : [1]; return rs.every(r => r > 0) ? false : rs.every(r => r < 0) ? true : null }
  /** Is this term in the line above, where it was or (with its sign changed) across the =? */
  const stood = (t: Item, side: number, M: Sides): Piece | undefined => {
    const over = turnedOver(M)
    return over === null ? undefined : above.items.find(x => x.own && x.t.sg !== 0 && same(itemN(x.t), x.side === (over ? 1 - side : side) ? itemN(t) : negOf(itemN(t))))
  }
  /** Like terms of the line above put together, as they are once the other side's have crossed. */
  const gathered = (m: Mono, side: number, M: Sides): { say: string; at: Span; /** all of them stood on this side */ here: boolean } | null => {
    const over = turnedOver(M)
    if (over === null) return null
    const home = over ? 1 - side : side, like = above.items.flatMap(x => { const n = x.own && x.t.sg !== 0 && !toWorkOut(x.t.n) ? monoN(itemN(x.t)) : null; return n && sameLetters(n, m) && !near(n.c, 0) ? [{ x, m: x.side === home ? n : { c: -n.c, e: n.e } }] : [] }).sort((a, b) => Number(a.x.side !== home) - Number(b.x.side !== home))
    for (const xs of [like.filter(l => l.x.side === home), like]) if (xs.length > 1 && near(xs.reduce((a, l) => a + l.m.c, 0), m.c)) return { say: sumText(xs.map(l => l.m)), at: spanOf(xs[0].x.t), here: xs.every(l => l.x.side === home) }
    return null
  }
  /** The product a term should be (`mine`: that term as it is now), if no other term of the line is that product already; and how far it is from its place. */
  const productOf = (t: Item, mine: Item, side: number, own: boolean, M: Sides): { x: Product; d: number } | null => {
    const m = monoN(itemN(t)), over = turnedOver(M), home = over ? 1 - side : side
    if (!m) return null
    if (!own) { const x = prods.find(x => alikeM(x.p, m)); return x ? { x, d: 9 } : null }
    const like = prods.filter(x => x.i >= 0 && alikeM(x.side === home ? x.p : { c: -x.p.c, e: x.p.e }, m)), row = itemsOf(Q[side]), at = row.indexOf(mine)
    if (!like.length || row.filter(x => x !== mine && x.sg !== 0 && same(itemN(x), itemN(t))).length >= like.length) return null
    return like.map(x => ({ x, d: x.side === home ? Math.abs(x.i - at) : 9 })).sort((a, b) => a.d - b.d)[0]
  }
  const work = (say: string, more: Pick<OneOff, "to" | "caret"> & Partial<OneOff>): OneOff => ({ kind: "number", say: `Work out $${say}$ again.`, sure: true, sign: false, ...more })

  // ── one sign
  interface Flip { it: Item; now: Item; side: number; sum: N | null; own: boolean; M: Sides; how: How }
  const flips: Flip[] = []
  Q.forEach((root, side) => {
    const add = (it: Item, sum: N | null, own: boolean, M: Sides) => { const how = rule.holds(M); if (how) flips.push({ it, now: { ...it, sg: -it.sg as 1 | -1 }, side, sum, own, M, how }) }
    const every = (n: N) => {
      if (n.k === "sum") n.ts.forEach((t, i) => { if (t.sg !== 0) add(t, n, n === bare(root), put(side, n, { ...n, ts: n.ts.map((x, j) => (j === i ? { ...x, sg: -x.sg as 1 | -1 } : x)) })); every(t.n) })
      else if (n.k === "mul") n.fs.forEach(every)
      else if (n.k === "div") { every(n.n); every(n.d) } else if (n.k === "par" || n.k === "root" || n.k === "pow") every(n.n)
    }
    every(root)
    if (bare(root).k !== "sum") add({ sg: 1, n: root, s: null }, null, true, Q.map((q, j) => (j === side ? negOf(root) : q)))
  })
  flips.sort((a, b) => b.how - a.how)
  const signAt = (f: Flip) => ({ to: spanOf(f.it), sign: f.it.s !== null, caret: f.it.s !== null ? f.it.s + 1 : f.it.n.a })
  const wrongSign = (t: Item, f: Flip): OneOff => ({ kind: "sign", say: `The line above has $${signed(t)}$. Check its sign.`, sure: true, from: spanOf(t), ...signAt(f) })
  const oneSign = (flips: Flip[]): OneOff | null => {
    // the bracket it is in, copied with one sign changed (and not another bracket of the line above)
    for (const f of flips) {
      if (f.sum?.k !== "sum" || f.sum.ts.length < 2) continue
      const right: N = { ...f.sum, ts: f.sum.ts.map(x => (x === f.it ? f.now : x)) }, b = above.sums.find(s => same(s, right)), t = b && inSum(b, f.now)
      if (t && !above.sums.some(s => same(s, f.sum!))) return wrongSign(t, f)
    }
    // the term as it stands above, with its sign
    for (const f of flips) {
      const is = (t: Item) => above.items.find(x => x.t.sg !== 0 && same(itemN(x.t), itemN(t))), t = is(f.now)
      if (t && !is(f.it) && !(f.own && t.own && !stood(f.now, f.side, f.M))) return wrongSign(t.t, f)
    }
    const made = flips.map(f => ({ f, p: productOf(f.now, f.it, f.side, f.own, f.M) })).filter(x => x.p).sort((a, b) => a.p!.d - b.p!.d)[0]
    if (made) { const { x } = made.p!; return x.by ? { kind: "sign", say: `$${x.say}$ is ${x.p.c > 0 ? "positive" : "negative"}, so check its sign.`, sure: true, from: x.at, ...signAt(made.f) } : work(x.say, { from: x.at, ...signAt(made.f) }) }
    for (const any of [false, true]) for (const f of flips) {
      const m = monoN(itemN(f.now)), g = m && gathered(m, f.side, f.M)
      if (g && (any || g.here)) return work(g.say, { from: g.at, ...signAt(f) })
    }
    // every term multiplied by the same thing: the sign it had above
    for (const f of flips) if (f.own && letters(f.it.n).size) {
      const R = times(P, f.M), t = R && above.items.find(x => x.own && x.side === f.side && x.t.sg === f.now.sg && AT.every((e, i) => close(value(f.now.n, e), R[i] * value(x.t.n, e))))
      if (t) return wrongSign(t.t, f)
    }
    return null
  }

  // ── one number
  const found = spots.filter(p => p.n.k === "num").flatMap(p => {
    const v = valueOf(p), line = (w: number) => put(p.side, p.n, num(w)), t = p.how === -1 && !p.up ? rule.need(x => line(1 / x)) : null, up = p.how === 1 && !p.up ? rule.need(line) : null
    // (in a power, in a root, in a bracket underneath: only the numbers of the line above are tried)
    const w = p.how === 1 && !p.up ? up?.w ?? null : p.how === -1 && !p.up ? (t && !near(t.w, 0) ? neat(1 / t.w) : null) : [...new Set(old.filter(o => o.n.k === "num" && o.up === p.up).map(valueOf))].find(o => !near(o, v) && rule.holds(line(o)) === 2) ?? null
    if (w === null || near(Math.abs(w), v) || (w < 0 && p.item.s !== null)) return []
    return [{ p, v, w, own: p.item === p.top, item: { ...p.item, n: swap(p.item.n, p.n, num(w)) } as Item, sum: p.sum && swap(p.sum, p.n, num(w)), M: line(w), how: up?.how ?? t?.how ?? 2 }]
  }).sort((a, b) => b.how - a.how || Number(!Number.isInteger(a.w)) - Number(!Number.isInteger(b.w)))
  type Found = (typeof found)[number]
  const numAt = (p: Place) => ({ to: [p.n.a, p.n.b] as Span, sign: false, caret: p.n.b })
  const copied = (say: string, from: Span | undefined, p: Place, what = "number"): OneOff => ({ kind: "copy", say: `The line above has $${say}$. Check that ${what}.`, sure: true, from, ...numAt(p) })
  /** What the line above has there, if that is where the number is; if it still had to be worked out, that. */
  const fromTerm = (t: Item, f: Found) => (toWorkOut(t.n) && !toWorkOut(f.p.item.n) ? work(shown({ ...t, sg: 1 }), { from: spanOf(t), ...numAt(f.p) }) : written(t.n, f.w) ? copied(shown(own(t)), spanOf(t), f.p) : null)
  /** Was the whole line multiplied by something? */
  const grown = (M: Sides) => P.length > 1 && AT.every(e => { const r = Math.abs((value(M[0], e) - value(M[1], e)) / (value(P[0], e) - value(P[1], e))); return Number.isFinite(r) && r > 1 + 1e-6 })
  const oneNumber = (found: Found[]): OneOff | null => {
    for (const f of found) if (f.p.up) {
      const o = old.find(x => x.up && x.n.k === "num" && near(valueOf(x), f.w)), base = o && above.items.filter(x => x.t.sg !== 0 && letters(x.t.n).size && places(x.t.n, 0).some(y => y.n === o.n)).at(-1)
      if (base) return copied(shown(base.t), spanOf(base.t), f.p, "power")
    }
    // everything crossed over to the other side
    for (const f of found) if (near(f.w, 0) && f.own && P.length > 1 && bare(Q[f.p.side]) === f.p.n) {
      const zero = P.findIndex(n => bare(n).k === "num" && near(value(n, {}), 0)), over = turnedOver(f.M), R = zero >= 0 ? times(P, f.M) : null
      if (zero >= 0 && R && !near(R[0], 0) && !close(Math.abs(R[0]), 1) && close(R[0], R[1])) return { kind: "number", say: Math.abs(R[0]) < 1 && close(1 / R[0], Math.round(1 / R[0])) ? `$0 \\div ${numTex(Math.abs(1 / R[0]))}$ is still $0$.` : `$0 \\times ${numTex(Math.abs(R[0]))}$ is still $0$.`, sure: true, from: [P[zero].a, P[zero].b], ...numAt(f.p) }
      if (zero >= 0) return copied("0", [P[zero].a, P[zero].b], f.p)
      if (over !== null) return { kind: "number", say: "Nothing is left on that side, so it's $0$.", sure: true, ...numAt(f.p) }
    }
    // the bracket it is in, copied with one number changed
    for (const f of found) {
      if (f.p.up || f.sum?.k !== "sum" || f.sum.ts.length < 2) continue
      const b = above.sums.find(s => same(s, f.sum!)), t = b && inSum(b, f.item), say = t && !above.sums.some(s => same(s, f.p.sum!)) ? fromTerm(t, f) : null
      if (say) return say
    }
    // a product, or like terms, or numbers to work out
    const made = found.filter(f => !f.p.up && f.own).map(f => ({ f, p: productOf(f.item, f.p.item, f.p.side, true, f.M) })).filter(x => x.p).sort((a, b) => a.p!.d - b.p!.d)[0]
    if (made) {
      // (2 × 5 as 5, as 2 or as 7; but 1 × 3 as 4 is only worked out wrongly)
      const { x } = made.p!, [a, b] = (x.by ?? [1, 1]).map(Math.abs), v = made.f.v, left = !near(a, 1) && near(v, b), other = !near(a, 1) && !near(b, 1) && [a, a + b, Math.abs(a - b)].some(n => near(n, v))
      return work(x.say, { from: x.at, ...numAt(made.f.p), soft: left || other })
    }
    for (const any of [false, true]) for (const f of found) {
      const m = f.p.up || !f.own ? null : monoN(itemN(f.item)), g = m && gathered(m, f.p.side, f.M)
      if (g && (any || g.here)) return work(g.say, { from: g.at, ...numAt(f.p) })
    }
    // the term it is in, where it stood (when every term was multiplied, one that stands as it did only fits by chance)
    for (const f of found) {
      if (f.p.up || grown(f.M)) continue
      const t = f.own ? stood(f.item, f.p.side, f.M) : letters(f.item.n).size && !above.items.some(x => same(x.t.n, f.p.item.n)) ? above.items.find(x => x.t.sg !== 0 && same(x.t.n, f.item.n)) : undefined
      const say = t && !(f.own && stood(f.p.item, f.p.side, f.M)) ? fromTerm(t.t, f) : null
      if (say) return say
    }
    // every term multiplied by the same thing (a number that is only the same as the line above by chance is the last guess)
    for (const chance of [false, true]) for (const f of found) {
      const R = f.p.up || !f.own ? null : times(P, f.M)
      if (!R) continue
      const x = above.items.find(x => x.own && x.side === f.p.side && x.t.sg === f.item.sg && AT.every((e, i) => close(value(f.item.n, e), R[i] * value(x.t.n, e)))), F = x && bare(x.t.n), at = x && { from: spanOf(x.t), ...numAt(f.p) }
      if (!x || !F || !at) continue
      const r = R.every(x => close(x, R[0])) && close(R[0], Math.round(R[0])) ? Math.round(R[0]) : null, under = F.k === "div" ? monoN(F.d) : null
      const its = r !== null && r > 1 && near(f.w, r) && f.p.item.n.k !== "num" ? above.items.find(y => { const G = y.own ? bare(y.t.n) : null; return G?.k === "div" && !letters(G.d).size && near(value(G.d, {}), r) }) : undefined
      if (its) return copied(shown({ ...its.t, sg: 1 }), spanOf(its.t), f.p)
      if (r !== null && r > 1 && under && !Object.keys(under.e).length && near(f.w, r / under.c) && !near(under.c, 1)) return { kind: "multiply", say: `You're multiplying by $${numTex(r)}$, and $${numTex(r)} \\div ${numTex(under.c)}$ isn't $${numTex(f.v)}$.`, sure: true, ...at }
      // (in the top of a fraction: just the top)
      if (F.k === "div" && !isSum(F.n) && written(F.n, f.w)) return copied(shown({ sg: 1, n: F.n, s: null }), [F.n.a, F.n.b], f.p)
      if (written(x.t.n, f.w)) {
        if (r !== null && r > 1 && !chance && f.p.item.n.k === "num") continue
        return copied(shown(x.t), spanOf(x.t), f.p)
      }
      if (r !== null && r > 1 && !written(x.t.n, f.v)) return work(`${shown({ ...x.t, sg: 1 })} \\times ${numTex(r)}`, at)
    }
    // a term of a top whose bottom has gone
    for (const f of found) {
      if (f.p.up || !f.own || !f.sum) continue
      const mates = f.sum.k === "sum" ? f.sum.ts : [], s = above.sums.find(s => s.k === "sum" && inSum(s, f.item) && !inSum(s, f.p.item) && s.ts.every(t => mates.some(x => x.sg !== 0 && same(itemN(x), itemN(t))))), t = s && inSum(s, f.item), say = t ? fromTerm(t, f) : null
      if (say) return say
    }
    // (the biggest piece of only numbers: 9 × 2, 5 + 4)
    const pieces: N[] = [], dig = (n: N) => {
      if (toWorkOut(n)) { pieces.push(n); return }
      if (n.k === "sum") n.ts.forEach(t => dig(t.n))
      else if (n.k === "mul") { const ns = n.fs.filter(x => !letters(x).size); if (ns.length > 1 && ns.length < n.fs.length) pieces.push(mulOf(...ns)); n.fs.forEach(dig) } else if (n.k === "div") { dig(n.n); dig(n.d) } else if (n.k === "par" || n.k === "root" || n.k === "pow") dig(n.n)
    }
    P.forEach(dig)
    for (const f of found) {
      const W = f.p.up ? undefined : pieces.find(n => near(Math.abs(value(n, {})), Math.abs(f.w)))
      if (W) return work(small(tex(bare(W))), { from: W.b > W.a ? [W.a, W.b] : undefined, ...numAt(f.p) })
    }
    // every other number is as it was above, so this one was copied wrongly
    const nums = (ps: Place[]) => ps.filter(p => p.n.k === "num" && !p.up && !near(valueOf(p), 0)).map(valueOf).sort((a, b) => a - b)
    const mine = nums(spots), its = nums(old), count = (xs: number[], v: number) => xs.filter(x => near(x, v)).length
    const nearest = (f: Found) => {
      const as = old.filter(o => o.n.k === "num" && !o.up && near(valueOf(o), f.w)), m = front(f.p), want = m && { c: f.w, e: m.e }, fits = (o: Place) => { const g = front(o); return !!g && !!want && alikeM(g, want) }, o = as.find(fits) ?? as[0]
      return o && copied(fits(o) && want ? monoTex(want) : numTex(f.w), [o.n.a, o.n.b], f.p)
    }
    for (const f of found) {
      const now = f.p.up ? [] : nums(f.M.flatMap((n, i) => places(n, i))), say = now.length === its.length && now.every((x, i) => near(x, its[i])) ? nearest(f) : undefined
      if (say) return say
    }
    for (const f of found) {
      const factor = f.p.how === -1 || factorsOf(f.p.item.n).length > 1, say = !f.p.up && factor && count(mine, f.w) < count(its, f.w) && count(mine, f.v) > count(its, f.v) ? nearest(f) : undefined
      if (say) return say
    }
    return null
  }

  // ── one letter, or a square left out
  const oneLetter = (): OneOff | null => {
    for (const p of spots) if (p.n.k === "var") {
      const l = p.n.n, squared = p.up ? undefined : above.items.find(x => { const m = x.t.sg !== 0 ? monoN(x.t.n) : null; return m && near(m.e[l] ?? 0, 2) })
      if (squared && rule.holds(put(p.side, p.n, { k: "pow", n: p.n, e: num(2), a: p.n.a, b: p.n.b }))) return { kind: "copy", say: `The line above has $${shown(squared.t)}$. Keep the square.`, sure: true, from: spanOf(squared.t), ...numAt(p) }
      for (const o of new Set(old.flatMap(x => (x.n.k === "var" && x.n.n !== l ? [x.n.n] : [])))) {
        const by: N = { k: "var", n: o, a: p.n.a, b: p.n.b }
        if (!rule.holds(put(p.side, p.n, by))) continue
        const now = swap(p.item.n, p.n, by), t = above.items.find(x => x.t.sg !== 0 && same(x.t.n, now))
        if (t) return copied(shown(t.t), spanOf(t.t), p, "letter")
      }
    }
    return null
  }

  // ── only where it is can be said
  const where = (flips: Flip[], found: Found[]): OneOff | null => {
    const g = found.filter(f => !f.p.up && f.w >= 0)
    if (flips.length === 1) return { kind: "sign", say: `Only the sign of $${small(tex(bare(flips[0].it.n)))}$ is wrong.`, sure: false, ...signAt(flips[0]) }
    return !flips.length && g.length === 1 ? { kind: "number", say: `Only the $${numTex(g[0].v)}$ is wrong. Work it out again.`, sure: false, ...numAt(g[0].p) } : null
  }
  // (first what makes it the same equation, then what would only do if it had been multiplied as well)
  const [s2, s1] = [2, 1].map(h => flips.filter(f => f.how === h)), [n2, n1] = [2, 1].map(h => found.filter(f => f.how === h)), some = s2.length + n2.length > 0
  return oneSign(s2) ?? oneNumber(n2) ?? oneLetter() ?? oneSign(s1) ?? oneNumber(n1) ?? where(some ? s2 : s1, some ? n2 : n1)
}

/** What both sides were multiplied by, at each set of numbers (null: not by the same thing). */
function times(P: Sides, M: Sides): number[] | null {
  if (P.length < 2) return null
  const rs = AT.map(e => { const r = [0, 1].map(i => value(M[i], e) / value(P[i], e)).filter(Number.isFinite); return r.length && r.every(x => close(x, r[0])) ? r[0] : NaN })
  return rs.every(Number.isFinite) ? rs : null
}

/**
 * Every term is as it should be except one: the terms of the line are matched with the terms of the one above,
 * all multiplied by the same thing (`by`: what that can be, the bottoms of the fractions and all of them together).
 */
export function oneTerm(P: Sides, Q: Sides, by: N[]): OneOff | null {
  const list = (S: Sides) => S.flatMap((n, side) => itemsOf(n).filter(t => t.sg !== 0 && !near(value(t.n, AT[0]), 0)).map(t => ({ t, side }))), ps = list(P), qs = list(Q)
  if (ps.length < 3 || ps.length !== qs.length) return null
  for (const over of [false, true]) for (const K of [num(1), ...by]) {
    const fits = (p: (typeof ps)[number], q: (typeof qs)[number]) => AT.every(e => close(value(itemN(q.t), e), value(K, e) * value(itemN(p.t), e) * (p.side === (over ? 1 - q.side : q.side) ? 1 : -1)))
    const left = [...qs], odd = ps.filter(p => { const i = left.findIndex(q => fits(p, q)); if (i >= 0) left.splice(i, 1); return i < 0 })
    if (odd.length !== 1 || left.length !== 1) continue
    const p = odd[0].t, q = left[0].t, F = bare(p.n), X = small(tex(p.n)), k = `${isSum(K) ? `(${tex(bare(K))})` : tex(K)}`, at = { from: spanOf(p), to: spanOf(q), sign: false, caret: q.n.b, sure: true }
    if (near(value(K, AT[0]), 1) && near(value(K, AT[1]), 1)) return { kind: "copy", say: `The line above has $${shown(p)}$. Check that term.`, ...at }
    const cut = F.k === "div" && isSum(F.d) && K.k === "mul" && K.fs.some(f => same(f, F.d))
    return cut ? { kind: "fraction", say: `The bottom $${tex(bare((F as { d: N }).d))}$ cancels. The other bracket multiplies the $${small(tex(bare((F as { n: N }).n)))}$.`, ...at } : { kind: "multiply", say: `Multiply the $${X}$ by $${k}$ again.`, ...at }
  }
  return null
}
