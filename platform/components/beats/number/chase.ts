/**
 * What can be worked out in an angle figure, and why.
 *
 * A figure is said once: its points, which of them are on one straight line,
 * which lines are parallel, the circle and what is on it, the equal lengths.
 * From that every fact between its angles is found: these two are alternate,
 * these three are a triangle's, this one is at the centre and that one at the
 * circumference. So an angle can be found in any order and by any rule that
 * works, a reason can be checked, and a wrong answer can be read: the two were
 * added and never taken from 180, the alternate angles were made to add up to
 * 180, only one of the equal angles was taken away.
 *
 * Nothing here draws anything.
 */

import { type Vec, RAD, dist, cross, sub, dot } from "../geometry"
import { isReflex, sizeOf, spanOf } from "./geo"

export type RuleId =
  | "vert" | "line" | "point" | "parts"
  | "alt" | "corr" | "coint"
  | "tri" | "iso" | "equi" | "ext" | "poly"
  | "semi" | "centre" | "same" | "cyc" | "tan" | "altseg" | "tans" | "mid" | "chords"

/** Σ (number × angle) = sum. */
export interface Fact { rule: RuleId; terms: [number, string][]; sum: number; /** the shape to trace: paths through points */ trace?: string[][]; closed?: boolean }

export interface AngleFig {
  at: Record<string, Vec>
  /** points on one straight line, in order: "AEB" */
  lines: string[]
  /** parallel lines, each by two of its points going the same way */
  par?: [string, string][]
  /** a circle: its centre (if it is marked) and the points on it */
  circle?: { c?: string; on: string }
  /** a tangent, by its line and the point where it touches: ["PTQ", "T"] */
  tan?: [string, string][]
  /** the middle of a chord, by its line and the middle: ["AMB", "M"] */
  mid?: [string, string][]
  /** equal lengths: ["AB", "AC"] */
  eq?: string[][]
  /** shapes with four sides or more whose angle sum may be used, corners in order */
  poly?: string[]
  /** the angles that are talked about */
  angles: string[]
}

const deg = (at: Record<string, Vec>, v: string, p: string) => ((Math.atan2(at[p][1] - at[v][1], at[p][0] - at[v][0]) / RAD) % 360 + 360) % 360
const close = (a: number, b: number, by = 0.02) => { const d = Math.abs((((a - b) % 360) + 540) % 360 - 180); return Math.abs(d) < by }

/** Every fact between the angles of a figure. */
export function factsOf(F: AngleFig): Fact[] {
  const { at, angles } = F, out: Fact[] = [], seen = new Set<string>()
  const put = (f: Fact) => {
    const k = `${f.rule}:${f.terms.map(([n, id]) => `${n}${id}`).sort().join()}`
    if (!seen.has(k)) { seen.add(k); out.push(f) }
  }
  const S = Object.fromEntries(angles.map(id => [id, spanOf(at, id)]))
  /** The listed angle at `v` from the way to `p` to the way to `q` (the one under 180°, or the reflex one). */
  const angle = (p: string, v: string, q: string, reflex = false): string | null => {
    const a = deg(at, v, p), b = deg(at, v, q)
    return angles.find(id => id[1] === v && isReflex(id) === reflex && ((close(deg(at, v, id[0]), a) && close(deg(at, v, id[2]), b)) || (close(deg(at, v, id[0]), b) && close(deg(at, v, id[2]), a)))) ?? null
  }
  const joined = (p: string, q: string) => F.lines.some(l => l.includes(p) && l.includes(q))
  const corners = [...new Set(angles.map(id => id[1]))]

  // ── at one point ──
  for (const v of corners) {
    const here = angles.filter(id => id[1] === v)
    // angles laid side by side from one way round to another
    const tile = (from: number, left: number, got: string[], all: string[][]) => {
      if (left < 0.02) { if (got.length > 1) all.push(got); return all }
      for (const id of here) if (!got.includes(id) && close(S[id].from, from) && S[id].size <= left + 0.02) tile(from + S[id].size, left - S[id].size, [...got, id], all)
      return all
    }
    for (const l of F.lines) {
      const i = l.indexOf(v)
      if (i <= 0 || i >= l.length - 1) continue
      for (const [p, q] of [[l[0], l[l.length - 1]], [l[l.length - 1], l[0]]]) for (const t of tile(deg(at, v, p), 180, [], [])) put({ rule: "line", terms: t.map(id => [1, id]), sum: 180, trace: [[p, v, q]] })
    }
    for (const from of here.map(id => S[id].from)) for (const t of tile(from, 360, [], [])) put({ rule: "point", terms: t.map(id => [1, id]), sum: 360 })
    for (const id of here) for (const t of tile(S[id].from, S[id].size, [], [])) if (!t.includes(id)) put({ rule: "parts", terms: [[1, id], ...t.map(x => [-1, x] as [number, string])], sum: 0 })
    for (const a of here) for (const b of here) if (a < b && !isReflex(a) && !isReflex(b)) {
      const straight = (p: string, q: string) => close(deg(at, v, p) + 180, deg(at, v, q)) && F.lines.some(l => l.includes(p) && l.includes(v) && l.includes(q))
      if ((straight(a[0], b[0]) && straight(a[2], b[2])) || (straight(a[0], b[2]) && straight(a[2], b[0]))) put({ rule: "vert", terms: [[1, a], [-1, b]], sum: 0 })
    }
  }

  // ── parallel lines and a line across them ──
  for (const [m, n] of F.par ?? []) {
    const L1 = F.lines.find(l => l.includes(m[0]) && l.includes(m[1]))!, L2 = F.lines.find(l => l.includes(n[0]) && l.includes(n[1]))!
    // (each line's points in order, going the same way)
    const way = (l: string, p: string) => (l.indexOf(p[0]) < l.indexOf(p[1]) ? l : [...l].reverse().join(""))
    const A = way(L1, m), B = way(L2, n)
    for (const T of F.lines) if (T !== L1 && T !== L2) {
      const v = [...T].find(p => A.includes(p)), w = [...T].find(p => B.includes(p))
      if (!v || !w) continue
      const ends = (l: string, p: string, s: 1 | -1) => (s > 0 ? l.slice(l.indexOf(p) + 1).slice(-1) : l.slice(0, l.indexOf(p)).slice(0, 1))
      const beyond = (p: string, q: string) => { const i = T.indexOf(p), j = T.indexOf(q); return j < i ? T.slice(0, j).slice(0, 1) : T.slice(j + 1).slice(-1) }
      for (const s of [1, -1] as const) {
        const p1 = ends(A, v, s), p2 = ends(B, w, s), o2 = ends(B, w, s === 1 ? -1 : 1)
        const in1 = p1 && angle(p1, v, w)
        if (in1) {
          const c = p2 && angle(p2, w, v), z = o2 && angle(o2, w, v)
          if (c) put({ rule: "coint", terms: [[1, in1], [1, c]], sum: 180, trace: [[p1, v, w, p2]] })
          if (z) put({ rule: "alt", terms: [[1, in1], [-1, z]], sum: 0, trace: [[p1, v, w, o2]] })
          const far = beyond(v, w), f = p2 && far && angle(p2, w, far)
          if (f) put({ rule: "corr", terms: [[1, in1], [-1, f]], sum: 0, trace: [[far, w, v, p1], [w, p2]] })
        }
        const in2 = p2 && angle(p2, w, v)
        if (in2) {
          const far = beyond(w, v), f = p1 && far && angle(p1, v, far)
          if (f) put({ rule: "corr", terms: [[1, in2], [-1, f]], sum: 0, trace: [[far, v, w, p2], [v, p1]] })
        }
      }
    }
  }

  // ── triangles ──
  const pts = Object.keys(at)
  const eqs = [...(F.eq ?? [])]
  if (F.circle?.c) eqs.push([...F.circle.on].filter(p => joined(F.circle!.c!, p)).map(p => F.circle!.c! + p))
  // (the two tangents from a point are equal)
  for (const [i, [l, t]] of (F.tan ?? []).entries()) for (const [l2, t2] of (F.tan ?? []).slice(i + 1)) for (const p of l) if (p !== t && p !== t2 && l2.includes(p)) eqs.push([`${p}${t}`, `${p}${t2}`])
  const same = (a: string, b: string) => eqs.some(g => g.some(s => s === a || s === a[1] + a[0]) && g.some(s => s === b || s === b[1] + b[0]))
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    const [p, q, r] = [pts[i], pts[j], pts[k]]
    if (!joined(p, q) || !joined(q, r) || !joined(p, r) || Math.abs(cross(sub(at[q], at[p]), sub(at[r], at[p]))) < 1e-6) continue
    const T = [p, q, r], A = T.map((v, n) => angle(T[(n + 1) % 3], v, T[(n + 2) % 3])), trace = [[p, q, r]]
    if (A.every(Boolean)) put({ rule: "tri", terms: A.map(a => [1, a!]), sum: 180, trace, closed: true })
    const sides = T.map((v, n) => T[(n + 1) % 3] + T[(n + 2) % 3])
    if (same(sides[0], sides[1]) && same(sides[1], sides[2])) { for (const a of A) if (a) put({ rule: "equi", terms: [[1, a]], sum: 60, trace, closed: true }) }
    else for (let n = 0; n < 3; n++) {
      // the sides that meet at corner n are equal: so are the angles at the other two
      const b = (n + 1) % 3, c = (n + 2) % 3
      if (!same(T[n] + T[b], T[n] + T[c])) continue
      const [x, y, z] = [A[b], A[c], A[n]], rule: RuleId = F.circle && (F.tan ?? []).length > 1 && (F.tan ?? []).some(([l, t]) => l.includes(T[n]) && t === T[b]) && (F.tan ?? []).some(([l, t]) => l.includes(T[n]) && t === T[c]) ? "tans" : "iso"
      if (x && y) put({ rule, terms: [[1, x], [-1, y]], sum: 0, trace, closed: true })
      for (const base of [x, y]) if (base && z) put({ rule, terms: [[2, base], [1, z]], sum: 180, trace, closed: true })
    }
    // a side carried on: the angle outside is the two far ones together
    for (let n = 0; n < 3; n++) for (const [f, o] of [[(n + 1) % 3, (n + 2) % 3], [(n + 2) % 3, (n + 1) % 3]]) {
      const l = F.lines.find(x => x.includes(T[f]) && x.includes(T[n]))!, a = l.indexOf(T[f]), b = l.indexOf(T[n]), past = b > a ? l[b + 1] : l[b - 1]
      const e = past && angle(past, T[n], T[o])
      if (e && A[f] && A[o]) put({ rule: "ext", terms: [[1, e], [-1, A[f]!], [-1, A[o]!]], sum: 0, trace, closed: true })
    }
  }
  for (const P of F.poly ?? []) {
    const n = P.length, A = [...P].map((v, i) => angle(P[(i + n - 1) % n], v, P[(i + 1) % n]))
    if (A.every(Boolean)) put({ rule: "poly", terms: A.map(a => [1, a!]), sum: (n - 2) * 180, trace: [[...P]], closed: true })
  }

  // ── circles ──
  const C = F.circle
  if (C) {
    const on = [...C.on], O = C.c
    /** which side of the line xy a point is on */
    const side = (x: string, y: string, p: string) => Math.sign(cross(sub(at[y], at[x]), sub(at[p], at[x])))
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
      const x = on[i], y = on[j], through = !!O && F.lines.some(l => l.includes(x) && l.includes(O) && l.includes(y)) && Math.abs(cross(sub(at[y], at[x]), sub(at[O], at[x]))) < 1e-6
      const rims = on.filter(p => p !== x && p !== y).map(p => ({ p, a: angle(x, p, y) })).filter((r): r is { p: string; a: string } => !!r.a && joined(x, r.p) && joined(y, r.p))
      for (const { p, a } of rims) {
        if (through) put({ rule: "semi", terms: [[1, a]], sum: 90, trace: [[x, p, y]], closed: true })
        else if (O) {
          const minor = side(x, y, p) === side(x, y, O), c = angle(x, O, y, !minor)
          if (c) put({ rule: "centre", terms: [[1, c], [-2, a]], sum: 0, trace: [[x, O, y], [x, p, y]] })
        }
        for (const r of rims) if (r.p > p) put(side(x, y, p) === side(x, y, r.p)
          ? { rule: "same", terms: [[1, a], [-1, r.a]], sum: 0, trace: [[x, p, y], [x, r.p, y]] }
          : { rule: "cyc", terms: [[1, a], [1, r.a]], sum: 180, trace: [[x, p, y, r.p]], closed: true })
      }
      // the tangent at x, and the chord from x to y
      for (const [l, t] of F.tan ?? []) for (const [x0, y0] of [[x, y], [y, x]]) if (t === x0) for (const u of [l[0], l[l.length - 1]]) if (u !== t) {
        const a = angle(u, t, y0)
        if (a) for (const { p, a: b } of rims) if (side(x0, y0, p) !== side(x0, y0, u)) put({ rule: "altseg", terms: [[1, a], [-1, b]], sum: 0, trace: [[u, t, y0], [x0, p, y0]] })
      }
    }
    // a radius (or a diameter) and the tangent where it ends
    // the centre and the middle of a chord
    if (O) for (const [l, m] of F.mid ?? []) for (const u of [l[0], l[l.length - 1]]) { const a = angle(O, m, u); if (a) put({ rule: "mid", terms: [[1, a]], sum: 90, trace: [[O, m, u]] }) }
    // equal chords, and their angles at the centre
    if (O) for (const g of F.eq ?? []) for (const [i, p] of g.entries()) for (const q of g.slice(i + 1)) {
      const at2 = (c: string) => ([...c].every(x => on.includes(x)) ? angle(c[0], O, c[1]) : null), a = at2(p), b = at2(q)
      if (a && b) put({ rule: "chords", terms: [[1, a], [-1, b]], sum: 0, trace: [[p[0], O, p[1]], [q[0], O, q[1]]] })
    }
    if (O) for (const [l, t] of F.tan ?? []) for (const u of [l[0], l[l.length - 1]]) if (u !== t) { const a = angle(O, t, u); if (a) put({ rule: "tan", terms: [[1, a]], sum: 90, trace: [[O, t, u]] }) }
  }
  return out
}

/** Do the angles as drawn fit a fact? (The tests check every fact of every figure.) */
export const holds = (F: AngleFig, f: Fact) => Math.abs(f.terms.reduce((n, [k, id]) => n + k * sizeOf(F.at, id), 0) - f.sum) < 0.05
/** What a fact says one of its angles is, from the others. */
export const solveFor = (f: Fact, id: string, v: (id: string) => number): number => { const me = f.terms.find(t => t[1] === id)!; return (f.sum - f.terms.reduce((n, t) => (t === me ? n : n + t[0] * v(t[1])), 0)) / me[0] }

/** Facts that give this angle now, the plainest first. */
const PLAIN: RuleId[] = ["vert", "alt", "corr", "same", "altseg", "tan", "mid", "semi", "chords", "centre", "coint", "cyc", "line", "equi", "iso", "tans", "tri", "ext", "poly", "point", "parts"]
export const gives = (fs: Fact[], known: Set<string>, id: string) => fs.filter(f => f.terms.some(t => t[1] === id) && f.terms.every(t => t[1] === id || known.has(t[1]))).sort((a, b) => PLAIN.indexOf(a.rule) - PLAIN.indexOf(b.rule))

/**
 * The shortest way from what is known to the angle that is wanted: each step an
 * angle and the fact that gives it. `like`: rules to go by where there is a choice.
 */
export function wayTo(fs: Fact[], known: Set<string>, want: string, like: RuleId[] = []): { id: string; f: Fact }[] | null {
  const ids = [...new Set(fs.flatMap(f => f.terms.map(t => t[1])))]
  /** work backwards from a target, `left` steps at most */
  const go = (have: Set<string>, left: number): { id: string; f: Fact }[] | null => {
    const last = pick(gives(fs, have, want))
    if (last) return [{ id: want, f: last }]
    if (left <= 1) return null
    let best: { id: string; f: Fact }[] | null = null, score = Infinity
    for (const id of ids) if (!have.has(id)) {
      const f = pick(gives(fs, have, id))
      if (!f) continue
      const rest = go(new Set([...have, id]), (best ? best.length : left) - 1)
      const cost = rest ? rest.length * 10 + rest.concat({ id, f }).reduce((n, s) => n + (like.includes(s.f.rule) ? 0 : 1 + PLAIN.indexOf(s.f.rule) / 40), 0) : Infinity
      if (rest && cost < score) { best = [{ id, f }, ...rest]; score = cost }
    }
    return best
  }
  const pick = (all: Fact[]) => all.find(f => like.includes(f.rule)) ?? all[0]
  for (let n = 1; n <= 5; n++) { const w = go(known, n); if (w) return w }
  return null
}

/** Is a point inside the smaller angle at v? (For figures made in a lesson.) */
export const facing = (at: Record<string, Vec>, v: string, p: string, q: string) => dot(sub(at[p], at[v]), sub(at[q], at[v])) > 0 && dist(at[p], at[v]) > 0

// ── making figures ───────────────────────────────────────────────────────

/** A point `r` from `c`, `t` degrees round from the right. */
export const polar = (c: Vec, r: number, t: number): Vec => [c[0] + r * Math.cos(t * RAD), c[1] + r * Math.sin(t * RAD)]
/** Points on a circle round (0, 0) of radius 1, each by its degrees. */
export const onCircle = (o: Record<string, number>): Record<string, Vec> => Object.fromEntries(Object.entries(o).map(([k, t]) => [k, polar([0, 0], 1, t)]))
/** Where the line through a and b meets the line through c and d. */
export function meetOf(a: Vec, b: Vec, c: Vec, d: Vec): Vec {
  const r = sub(b, a), s = sub(d, c), k = cross(sub(c, a), s) / cross(r, s)
  return [a[0] + r[0] * k, a[1] + r[1] * k]
}
/** The third corner of a triangle on the base a → b (to its left), with these angles at a and at b. */
export function cornerOf(a: Vec, b: Vec, A: number, B: number): Vec {
  const base = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD
  return meetOf(a, polar(a, 1, base + A), b, polar(b, 1, base + 180 - B))
}
