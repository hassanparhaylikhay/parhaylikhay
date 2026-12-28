/**
 * Routes along a diagram (Unit 7, vector geometry).
 *
 * The lines of a diagram are roads, and its points are stops. The student puts
 * a finger on one point and goes along the roads to another. Each road has a
 * vector: along its arrow it counts as it is, against its arrow it takes a
 * minus. A road nobody has given us is shut, so the finger won't go along it.
 *
 * The way is drawn after the finger and it can be pulled back again; it glides
 * and never jumps. This file knows the roads and the way that was taken. How
 * they are drawn is in MovesView, and the beats are in route-kit.ts.
 */

import type { Vec } from "../geometry"
import type { Scene } from "./scene"

/** So many of each vector: { p: −1, q: 1 } is −p + q (written in this order). */
export type Lin = Record<string, number>
const clean = (v: Lin): Lin => Object.fromEntries(Object.entries(v).filter(([, c]) => Math.abs(c) > 1e-9))
export const addL = (...vs: Lin[]): Lin => { const out: Lin = {}; for (const v of vs) for (const [k, c] of Object.entries(v)) out[k] = (out[k] ?? 0) + c; return clean(out) }
export const timesL = (k: number, v: Lin): Lin => clean(Object.fromEntries(Object.entries(v).map(([s, c]) => [s, c * k])))
export const sameL = (a: Lin, b: Lin) => Object.keys(addL(a, timesL(-1, b))).length === 0

/** A road from a to b. `v`: the vector of the whole line it is a part of, `k`: how much of that line it is. No `v`: nobody has told us, so it is shut. */
export interface Edge {
  a: string; b: string
  v?: Lin
  k?: number
  /** the vector's name printed beside it, and the side it is on */
  name?: string
  side?: 1 | -1
  /** the line of the diagram it is a part of */
  line?: string
}
export interface RoadSpec {
  at: Record<string, Vec>
  edges: Edge[]
  /** where the way begins (left out: wherever the finger goes down first) */
  from?: string
  /** the way that is there already */
  path?: string[]
  open?: boolean
  /** (for the tests) a way that is right */
  want?: string[]
  onMove?: (S: Scene, done: boolean) => void
  /** the finger tried a road that is shut */
  onShut?: (S: Scene, e: Edge) => void
}
export interface Road {
  at: Record<string, Vec>
  edges: Edge[]
  from: string | null
  path: string[]
  /** where the finger is, between the last stop and another one */
  tip: { to: string; t: number } | null
  open: boolean
  want: string[] | null
  onMove?: RoadSpec["onMove"]
  onShut?: RoadSpec["onShut"]
  /** the stops of the way as it is drawn (it can still be longer than `path`, on its way back) */
  seq: string[]
  /** it goes along by itself, to show something */
  auto: { t0: number; dur: number; d0: number; then?: (S: Scene) => void } | null
  t0: number
}
export const roadOf = (o: RoadSpec, t0: number): Road => ({
  at: o.at, edges: o.edges, from: o.from ?? null, path: o.path ? [...o.path] : o.from ? [o.from] : [], tip: null, open: o.open ?? true, want: o.want ?? null,
  onMove: o.onMove, onShut: o.onShut, seq: o.path ? [...o.path] : o.from ? [o.from] : [], auto: null, t0,
})

// ── the way that was taken ───────────────────────────────────────────────

export const edgeOf = (R: Pick<Road, "edges">, a: string, b: string) => R.edges.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))
/** One road of the way: from a to b, `back` when that is against its arrow. `f` of its line's vector `v`. */
export interface Leg { a: string; b: string; v: Lin; f: number; back: boolean; e: Edge }
export const legsOf = (R: Pick<Road, "edges">, path: string[]): Leg[] => path.slice(1).flatMap((b, i) => {
  const a = path[i], e = edgeOf(R, a, b)
  return e ? [{ a, b, v: e.v ?? {}, f: (e.a === a ? 1 : -1) * (e.k ?? 1), back: e.a !== a, e }] : []
})
export const sumOf = (R: Pick<Road, "edges">, path: string[]): Lin => addL(...legsOf(R, path).map(l => timesL(l.f, l.v)))

const dist = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1])
const long = (R: Road, seq: string[]) => seq.slice(1).reduce((s, n, i) => s + dist(R.at[seq[i]], R.at[n]), 0)
/** The stops the way should be drawn to now, and how long that is. */
const goal = (R: Road) => {
  const end = R.path[R.path.length - 1], base = long(R, R.path)
  return R.tip && end ? { seq: [...R.path, R.tip.to], len: base + dist(R.at[end], R.at[R.tip.to]) * R.tip.t } : { seq: R.path, len: base }
}
/** The way as it is drawn now: its corners, and its end. */
export function roadLine(S: Scene, R: Road): Vec[] {
  const ps = R.seq.map(n => R.at[n]), l = S.dl["mv:road"] ?? 0
  if (!ps.length) return []
  const out: Vec[] = [ps[0]]
  let run = 0
  for (let i = 1; i < ps.length; i++) {
    const d = dist(ps[i - 1], ps[i])
    if (run + d >= l) { const u = d ? (l - run) / d : 0; if (u > 1e-4) out.push([ps[i - 1][0] + (ps[i][0] - ps[i - 1][0]) * u, ps[i - 1][1] + (ps[i][1] - ps[i - 1][1]) * u]); return out }
    out.push(ps[i]); run += d
  }
  return out
}
/** Is it drawn all the way to where it should be? */
export const roadRests = (S: Scene, R: Road) => !R.auto && Math.abs((S.dl["mv:road"] ?? 0) - goal(R).len) < 0.03 && R.seq.join() === goal(R).seq.join()

export function roadStep(S: Scene, R: Road, held: boolean, ez: (key: string, to: number, f?: number) => void) {
  const G = goal(R), at = S.dl["mv:road"] ?? 0
  if (R.auto) {
    const A = R.auto, u = Math.min(1, Math.max(0, (S.time - A.t0) / Math.max(0.01, A.dur))), e = u * u * (3 - 2 * u)
    R.seq = G.seq
    S.dl["mv:road"] = A.d0 + (G.len - A.d0) * e
    if (u >= 1) { R.auto = null; A.then?.(S) }
    return
  }
  let c = 0
  while (c < R.seq.length && c < G.seq.length && R.seq[c] === G.seq[c]) c++
  // another way than the one that is drawn: it goes back to where they part first, and then along the new one
  if (c < R.seq.length && c < G.seq.length) {
    const part = long(R, R.seq.slice(0, c))
    if (at > part + 0.02) { ez("mv:road", part, 0.4); return }
    S.dl["mv:road"] = part
    R.seq = [...G.seq]
  } else if (G.seq.length >= R.seq.length || at <= G.len + 0.02) R.seq = [...G.seq]
  ez("mv:road", G.len, held ? 0.4 : 0.2)
}
/** The way goes on (or back) to here by itself, and then this happens. */
export function driveRoad(S: Scene, R: Road, path: string[], dur: number, then?: (S: Scene) => void) {
  R.path = [...path]; R.tip = null; R.seq = [...path]
  R.auto = { t0: S.time, dur, d0: Math.min(S.dl["mv:road"] ?? 0, long(R, path)), then }
}

// ── a finger ─────────────────────────────────────────────────────────────

/** The place on the road from a to b that is nearest to here: how far along (0 to 1), and how far off. */
const onto = (a: Vec, b: Vec, w: Vec) => { const d: Vec = [b[0] - a[0], b[1] - a[1]], l2 = d[0] ** 2 + d[1] ** 2, t = l2 ? Math.min(1, Math.max(0, ((w[0] - a[0]) * d[0] + (w[1] - a[1]) * d[1]) / l2)) : 0; return { t, off: dist(w, [a[0] + d[0] * t, a[1] + d[1] * t]), len: Math.sqrt(l2) } }
const roads = (R: Road, n: string) => R.edges.filter(e => e.a === n || e.b === n).map(e => ({ e, to: e.a === n ? e.b : e.a }))
const nearest = (R: Road, w: Vec, among: string[]) => among.map(n => ({ n, d: dist(R.at[n], w) })).sort((a, b) => a.d - b.d)[0]

/** A finger down near a stop of the way (it is cut back to there), near the next stop, or on a road that leads on. */
export function roadDown(S: Scene, R: Road, w: Vec, tol: number): boolean {
  if (!R.open || R.auto) return false
  if (!R.path.length) {
    const s = nearest(R, w, Object.keys(R.at))
    if (!s || s.d > tol) return false
    R.path = [s.n]; R.seq = [s.n]; S.dl["mv:road"] = 0
    R.onMove?.(S, false)
    return true
  }
  const end = R.path[R.path.length - 1], line = roadLine(S, R), tip = line[line.length - 1]
  if (dist(w, R.at[end]) < tol || (tip && dist(w, tip) < tol)) return true
  const on = nearest(R, w, R.path)
  if (on && on.d < tol) { R.path = R.path.slice(0, R.path.indexOf(on.n) + 1); R.tip = null; R.onMove?.(S, false); return true }
  // (wherever the way may begin, it can begin again somewhere else)
  if (!R.from) { const s = nearest(R, w, Object.keys(R.at)); if (s && s.d < tol * 0.8 && !roads(R, end).some(q => q.to === s.n)) { R.path = [s.n]; R.tip = null; R.onMove?.(S, false); return true } }
  const next = roads(R, end).map(q => ({ ...q, ...onto(R.at[end], R.at[q.to], w) })).sort((a, b) => a.off - b.off)[0]
  if (!next || next.off > tol) return false
  roadMove(S, R, w)
  return true
}
let shutAt = -9
export function roadMove(S: Scene, R: Road, w: Vec) {
  if (!R.open || R.auto) return
  const was = `${R.path.join()}`
  for (let i = 0; i < 8; i++) {
    const end = R.path[R.path.length - 1], prev = R.path[R.path.length - 2], here = dist(w, R.at[end])
    // the road the finger is on: the nearest one it has gone some way along
    const best = roads(R, end).map(q => ({ ...q, ...onto(R.at[end], R.at[q.to], w) })).filter(q => q.t * q.len > 0.12).sort((a, b) => a.off - b.off)[0]
    if (!best || best.off > here) { R.tip = null; break }
    if (!best.e.v) {
      R.tip = null
      if (best.t > 0.3 && Math.abs(S.time - shutAt) > 1.2) { shutAt = S.time; R.onShut?.(S, best.e) }
      break
    }
    if (best.to === prev) {
      // back the way it came: only once it is clearly on its way back
      if (best.t * best.len < Math.min(0.45, best.len * 0.3)) { R.tip = null; break }
      R.path.pop(); R.tip = null
      continue
    }
    if (best.t > 0.9 || (1 - best.t) * best.len < 0.3) {
      if (R.path.length > 11) { R.tip = null; break }
      R.path.push(best.to); R.tip = null
      continue
    }
    R.tip = { to: best.to, t: best.t }
    break
  }
  if (R.path.join() !== was) R.onMove?.(S, false)
}
export function roadUp(S: Scene, R: Road) {
  if (!R.open) return
  // let go more than halfway along a road, it goes on to the next stop
  if (R.tip) { if (R.tip.t > 0.5) R.path.push(R.tip.to); R.tip = null }
  R.onMove?.(S, true)
}
/** For the tests: where a finger goes to take the way that is wanted. */
export function roadWant(R: Road): { path?: Vec[]; tap?: Vec } | null {
  if (!R.open || R.auto || !R.want) return null
  const w = R.want, n = R.path.length
  if (R.path.some((s, i) => s !== w[i])) return { tap: R.at[R.path[0]] }
  if (n >= w.length) return null
  const stops = w.slice(Math.max(0, n - 1)).map(s => R.at[s]), out: Vec[] = [stops[0]]
  for (let i = 1; i < stops.length; i++) for (let k = 1; k <= 8; k++) out.push([stops[i - 1][0] + ((stops[i][0] - stops[i - 1][0]) * k) / 8, stops[i - 1][1] + ((stops[i][1] - stops[i - 1][1]) * k) / 8])
  return { path: out }
}
