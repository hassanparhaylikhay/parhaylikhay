/**
 * The geometry piece of the number board: a figure as an exam paper draws it.
 *
 * Points have names and places in the figure's own units (y upwards). Lines,
 * circles, arcs and angles are said by the names of their points: the line
 * "AB", the angle "ABC" (its corner is the middle letter; "ABC*" is the reflex
 * one). Names and angle sizes find their own places, clear of the lines.
 *
 * A student can tap an angle or a line (`tap`), one part is lit at a time
 * (`geoLit`), and a path through some points can be traced over the figure
 * (the Z of two alternate angles, a triangle in a circle).
 */

import { type Vec, type Rect, RAD, DEG, clamp, dist } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, isCompact, drawnBox, CHALK, YELLOW } from "./scene"

export interface GSeg {
  id: string; a: string; b: string
  /** how far it goes on past each end, in the figure's units */
  over?: [number, number]
  dash?: boolean
  /** arrow marks (parallel lines) and tick marks (equal lengths), and how far along they stand (0 to 1) */
  par?: number; tick?: number; mid?: number
  /** a length beside it: on the right going from a to b, or on the left */
  tex?: string; left?: boolean
  col?: string; w?: number
  /** its marks alone: the line itself is a part of a longer one */
  only?: boolean
  t0: number
}
/** A circle, or the part of one from `from` round to `to` (degrees, anticlockwise). */
export interface GArc { id: string; c: string; r: number; from?: number; to?: number; dash?: boolean; col?: string; t0: number }
export interface GAng {
  id: string
  /** what is written in it (left out: nothing) */
  tex?: string
  col?: string
  /** a square corner */
  right?: boolean
  /** drawn faintly: it can be found, and has no size yet */
  faint?: boolean
  /** no arc at all, only what is written */
  bare?: boolean
  t0: number
}
export interface GFill { id: string; pts?: string[]; /** a sector: its centre, radius, from and to */ sector?: { c: string; r: number; from: number; to: number }; col: string; op?: number; t0: number }

export interface Geo {
  at: Record<string, Vec>
  /** points whose names are written (left out: all of them) and points drawn as dots */
  names: Record<string, string>
  dots: string[]
  segs: GSeg[]; arcs: GArc[]; angs: GAng[]; fills: GFill[]
  x0: number; x1: number; y0: number; y1: number
  /** the angles, lines or points a tap can choose */
  tap: string[]
  onTap: ((S: Scene, id: string) => void) | null
  /** the angle being worked on */
  picked: string | null
  lit: string[]
  col: string
  /** paths of points traced over the figure */
  trace: { paths: string[][]; t0: number; closed?: boolean } | null
  key: string
  vis: Spring
}
type Given<T> = Omit<T, "t0"> & { /** seconds until it is drawn */ at?: number }
export interface GeoSpec {
  at: Record<string, Vec>
  names?: Record<string, string> | string
  dots?: string[]
  segs?: (Given<Omit<GSeg, "id">> & { id?: string })[]
  arcs?: (Given<Omit<GArc, "id">> & { id?: string })[]
  angs?: Given<GAng>[]
  fills?: Given<GFill>[]
  /** room kept round it, in the figure's units */
  view?: [number, number, number, number]
  /** the same figure as before keeps what is already drawn */
  key?: string
}

/** Seconds the pen takes along a line, and round a circle. */
export const GEO_PEN = 0.9, GEO_RING = 1.4

/** Put a figure up. Lines and angles that are up already are not drawn again. */
export function geo(S: Scene, o: GeoSpec): Geo {
  const key = o.key ?? JSON.stringify(o.at)
  const old = S.geo && S.geo.vis.v > 0.01 && S.geo.key === key ? S.geo : null
  const all = Object.values(o.at)
  const xs = all.map(p => p[0]), ys = all.map(p => p[1])
  for (const c of o.arcs ?? []) {
    const m = o.at[c.c]
    if (c.from === undefined) { xs.push(m[0] - c.r, m[0] + c.r); ys.push(m[1] - c.r, m[1] + c.r) } else for (let t = c.from; t <= c.to!; t += 3) { xs.push(m[0] + c.r * Math.cos(t * RAD)); ys.push(m[1] + c.r * Math.sin(t * RAD)) }
  }
  for (const s of o.segs ?? []) if (s.over) { const p = o.at[s.a], q = o.at[s.b], d = dist(p, q) || 1; for (const [e, f, k] of [[p, q, s.over[0]], [q, p, s.over[1]]] as [Vec, Vec, number][]) { xs.push(e[0] + ((e[0] - f[0]) / d) * k); ys.push(e[1] + ((e[1] - f[1]) / d) * k) } }
  let n = 0
  const t = (id: string, kind: "segs" | "arcs" | "angs" | "fills", at: number | undefined) => (old?.[kind] as { id: string; t0: number }[] | undefined)?.find(x => x.id === id)?.t0 ?? S.time + (at ?? 0.3 + 0.12 * n++)
  const names = typeof o.names === "string" ? Object.fromEntries([...o.names].map(c => [c, c])) : o.names ?? Object.fromEntries(Object.keys(o.at).filter(k => /^[A-Z]$/.test(k)).map(k => [k, k]))
  const G: Geo = {
    at: o.at, names, dots: o.dots ?? [],
    arcs: (o.arcs ?? []).map(({ at, ...a }, i) => ({ ...a, id: a.id ?? `c${i}`, t0: t(a.id ?? `c${i}`, "arcs", at) })),
    segs: (o.segs ?? []).map(({ at, ...s }) => ({ ...s, id: s.id ?? `${s.a}${s.b}`, t0: t(s.id ?? `${s.a}${s.b}`, "segs", at) })),
    fills: (o.fills ?? []).map(({ at, ...f }) => ({ ...f, t0: t(f.id, "fills", at) })),
    angs: (o.angs ?? []).map(({ at, ...a }) => ({ ...a, t0: t(a.id, "angs", at ?? 1.2 + 0.08 * n++) })),
    x0: o.view?.[0] ?? Math.min(...xs), x1: o.view?.[1] ?? Math.max(...xs), y0: o.view?.[2] ?? Math.min(...ys), y1: o.view?.[3] ?? Math.max(...ys),
    tap: [], onTap: null, picked: null, lit: [], col: YELLOW, trace: null, key, vis: old ? old.vis : spring(),
  }
  G.vis.t = 1
  S.geo = G
  return G
}
/** Light some angles, lines or fills, and trace paths over the figure (nothing: the light goes). */
export function geoLit(S: Scene, ids: string[] = [], paths?: string[][], closed?: boolean) {
  if (!S.geo) return
  S.geo.lit = ids
  S.geo.trace = paths?.length ? { paths, t0: S.time, closed } : null
}
/** What is written in an angle, or beside a line. */
export function geoTex(S: Scene, id: string, tex: string, col?: string) {
  const G = S.geo, a = G?.angs.find(x => x.id === id), s = G?.segs.find(x => x.id === id)
  if (a) { a.tex = tex; a.faint = false; if (col) a.col = col }
  if (s) { s.tex = tex; if (col) s.col = col }
}

/** A line drawn later, while a question is being done. */
export function geoSeg(S: Scene, s: Omit<GSeg, "t0" | "id"> & { id?: string }) {
  const G = S.geo, id = s.id ?? s.a + s.b
  if (!G) return
  G.segs = [...G.segs.filter(x => x.id !== id), { ...s, id, t0: G.segs.find(x => x.id === id)?.t0 ?? S.time }]
}
/** An angle marked later, once it has been found. */
export function geoAng(S: Scene, a: Omit<GAng, "t0">) {
  const G = S.geo
  if (!G) return
  G.angs = [...G.angs.filter(x => x.id !== a.id), { ...a, t0: G.angs.find(x => x.id === a.id)?.t0 ?? S.time }]
}

// ── angles ───────────────────────────────────────────────────────────────

export const isReflex = (id: string) => id.endsWith("*")
/** The angle's corner, where it starts and how far it goes round (degrees, anticlockwise, in the figure's own units). */
export function spanOf(at: Record<string, Vec>, id: string): { v: Vec; from: number; size: number } {
  const [a, b, c] = id, v = at[b], t = (p: Vec) => Math.atan2(p[1] - v[1], p[0] - v[0]) * DEG
  const p = t(at[a]), q = t(at[c]), d = ((q - p) % 360 + 360) % 360, small = d <= 180
  return isReflex(id) === small ? { v, from: q, size: 360 - d } : { v, from: p, size: d }
}
export const sizeOf = (at: Record<string, Vec>, id: string) => spanOf(at, id).size
/** Is one angle inside another (at the same corner)? */
const within = (at: Record<string, Vec>, a: string, b: string) => {
  if (a[1] !== b[1] || a === b) return false
  const p = spanOf(at, a), q = spanOf(at, b), d = ((p.from - q.from) % 360 + 360) % 360, off = d > 359.9 ? 0 : d
  return p.size < q.size - 0.1 && off + p.size <= q.size + 0.1
}

// ── where it is drawn ────────────────────────────────────────────────────

const chars = (tex: string) => tex.replace(/\\textcolor\{[^}]*\}/g, "").replace(/\\text\{([^}]*)\}/g, "$1").replace(/\^\\circ/g, "°").replace(/\\d?frac/g, "").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}$^_ ]/g, "").length
export interface GeoGeom {
  u: number; sz: number
  P: (p: Vec) => Vec
  /** an angle's radius, and where its size is written */
  ang: (id: string, tex?: string) => { r: number; at: Vec; start: number; sweep: number; v: Vec }
  name: (p: string) => Vec
  len: (s: GSeg) => Vec
}
export function geoGeom(S: Scene, G: Geo, box: Rect): GeoGeom {
  const compact = isCompact(S), sz = compact ? 16 : 20, m = compact ? 20 : 28
  const long = G.segs.some(s => s.tex) ? (compact ? 8 : 12) : 0
  // (a length under the lowest line needs room of its own, or it touches what is under the figure)
  const under = G.segs.some(s => s.tex && Math.max(G.at[s.a][1], G.at[s.b][1]) - G.y0 < (G.y1 - G.y0) * 0.04) ? (compact ? 12 : 8) : 0
  const W = box.x1 - box.x0 - 2 * (m + long), H = box.y1 - box.y0 - 2 * (m + long * 0.5) - under
  const u = Math.max(0.01, Math.min(W / (G.x1 - G.x0 || 1), H / (G.y1 - G.y0 || 1)))
  const X = (box.x0 + box.x1) / 2 - (u * (G.x0 + G.x1)) / 2, Y = (box.y0 + box.y1 - under) / 2 + (u * (G.y0 + G.y1)) / 2
  const P = (p: Vec): Vec => [X + p[0] * u, Y - p[1] * u]
  const dirOf = (deg: number): Vec => [Math.cos(deg * RAD), -Math.sin(deg * RAD)]
  const reach = (n: Vec, hw: number, hh: number) => Math.abs(n[0]) * hw + Math.abs(n[1]) * hh
  /** which ways the lines go from a point (and how the circle passes it), in degrees round from the right */
  const waysAt = (id: string, round = false): number[] => {
    const p = G.at[id], out: number[] = []
    for (const s of G.segs) {
      const a = G.at[s.a], b = G.at[s.b], d = dist(a, b) || 1, along = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / d
      if (Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / d > 1e-6 * d + 1e-6) continue
      const lo = -(s.over?.[0] ?? 0), hi = d + (s.over?.[1] ?? 0), t = Math.atan2(b[1] - a[1], b[0] - a[0]) * DEG
      if (along > lo + 1e-6) out.push(t + 180)
      if (along < hi - 1e-6) out.push(t)
    }
    if (round) for (const c of G.arcs) { const m = G.at[c.c], d = dist(m, p); if (Math.abs(d - c.r) < 1e-3 * c.r) { const t = Math.atan2(p[1] - m[1], p[0] - m[0]) * DEG; out.push(t + 180, t + 100, t - 100) } }
    return out.map(t => ((t % 360) + 360) % 360).sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 0.5)
  }
  const base = clamp(Math.min(W, H) * 0.12, compact ? 17 : 21, compact ? 24 : 32)
  const ang = (id: string, tex?: string) => {
    const s = spanOf(G.at, id), v = P(s.v), half = s.size / 2, depth = G.angs.filter(a => within(G.at, a.id, id)).length
    const a = G.angs.find(x => x.id === id), r = a?.right ? base * 0.62 : base * (1 + clamp((38 - s.size) / 38, 0, 1) * 0.7) + depth * base * 0.42
    // (a line through the angle: its size goes in the wider part)
    const cuts = [0, ...waysAt(id[1]).map(t => (((t - s.from) % 360) + 360) % 360).filter(t => t > 1 && t < s.size - 1).sort((x, y) => x - y), s.size]
    let k0 = 0
    for (let i = 1; i < cuts.length - 1; i++) if (cuts[i + 1] - cuts[i] > cuts[k0 + 1] - cuts[k0] + 0.5) k0 = i
    const from = s.from + cuts[k0], wide = cuts[k0 + 1] - cuts[k0]
    const mid = dirOf(from + wide / 2), t = tex ?? a?.tex ?? "", hw = chars(t) * sz * 0.27 + 1, hh = sz * 0.5
    // far enough out to be clear of the arc and of both its sides
    let d = r + reach(mid, hw, hh) + 3
    if (wide < 176) for (const e of [from, from + wide]) { const n = dirOf(e + 90); d = Math.max(d, (reach(n, hw, hh) + 2) / Math.sin((wide / 2) * RAD)) }
    d = Math.min(d, Math.max(base * 4.2, r + 30))
    return { r, v, start: -s.from, sweep: -s.size, at: [v[0] + mid[0] * d, v[1] + mid[1] * d] as Vec }
  }
  const name = (id: string): Vec => {
    // in the widest gap between the lines that meet there
    const p = G.at[id], ts = waysAt(id, true)
    let best = 90, gap = -1
    ts.forEach((t, i) => { const g = (ts[(i + 1) % ts.length] - t + 360) % 360 || 360; if (g > gap + 0.5) { gap = g; best = t + g / 2 } })
    const q = P(p), here = G.angs.filter(a => a.id[1] === id && !a.right && ((t => t > 0 && t < spanOf(G.at, a.id).size)((((best - spanOf(G.at, a.id).from) % 360) + 360) % 360)))
    if (here.length) {
      // (angles all the way round: just past their arcs, close to one of the lines, clear of their sizes)
      const r = Math.max(...here.map(a => ang(a.id).r)) + 1.25 * sz, m = dirOf(best - gap / 2 + Math.asin(Math.min(1, (0.72 * sz) / r)) * DEG)
      return [q[0] + m[0] * r, q[1] + m[1] * r]
    }
    const n = dirOf(best), off = (gap >= 0 && gap < 70 ? 1.25 : 0.86) * sz
    return [q[0] + n[0] * off, q[1] + n[1] * off]
  }
  const len = (s: GSeg): Vec => {
    const a = P(G.at[s.a]), b = P(G.at[s.b]), d = dist(a, b) || 1, k = s.left ? -1 : 1
    const n: Vec = [(-(b[1] - a[1]) / d) * k, ((b[0] - a[0]) / d) * k], off = reach(n, chars(s.tex ?? "") * sz * 0.27 + 2, sz * 0.55) + 6
    const f = 0.5
    return [a[0] + (b[0] - a[0]) * f + n[0] * off, a[1] + (b[1] - a[1]) * f + n[1] * off]
  }
  return { u, sz, P, ang, name, len }
}

/** The height it is easy to read at on a phone: its shortest line with a length has room for the number beside it. */
export function geoNeed(S: Scene): number {
  const G = S.geo!, least = G.onTap ? 196 : 172, w = G.x1 - G.x0 || 1, h = G.y1 - G.y0 || 1
  const short = Math.min(...G.segs.filter(s => s.tex).map(s => dist(G.at[s.a], G.at[s.b])), Infinity)
  return clamp(Math.min((44 / short) * h, ((S.w - 76) / w) * h) + 50, least, 246)
}

/** Ease what is lit (called each frame): the light glides from one part to the next. */
export function geoStep(S: Scene, ez: (key: string, to: number, f?: number) => void) {
  const G = S.geo
  if (!G) { for (const k of Object.keys(S.dl)) if (k.startsWith("go:")) delete S.dl[k]; return }
  const on = new Set([...G.lit, ...(G.picked ? [G.picked] : [])])
  for (const s of on) if (S.dl[`go:${s}`] === undefined) S.dl[`go:${s}`] = 0
  for (const k of Object.keys(S.dl)) if (k.startsWith("go:")) ez(k, on.has(k.slice(3)) ? 1 : 0, 0.08)
}

/** The angle, line or point under a finger. */
export function geoTapped(S: Scene, p: Vec, L: Layout): string | null {
  const G = S.geo
  if (!G || !G.onTap || !G.tap.length || G.vis.t < 0.5) return null
  const g = geoGeom(S, G, drawnBox(S, L, "geo")), slack = S.touch ? 26 : 16
  let best: string | null = null, near = Infinity
  for (const id of G.tap) {
    let d = Infinity
    if (/^[A-Z]{3}\*?$/.test(id)) {
      const a = g.ang(id), q: Vec = [p[0] - a.v[0], p[1] - a.v[1]], rho = Math.hypot(q[0], q[1])
      const s = spanOf(G.at, id), t = ((Math.atan2(-q[1], q[0]) * DEG - s.from) % 360 + 360) % 360
      const off = t <= s.size ? 0 : Math.min(t - s.size, 360 - t)
      // (how far round it is out of the angle, as a length, and how far from the arc or from what is written in it)
      const out = off * RAD * Math.max(rho, 14)
      d = Math.min(out + Math.max(0, rho - a.r) * 0.8 + Math.max(0, a.r - rho) * 0.25, dist(p, a.at) * 0.9 + (off > 0 ? 6 : 0))
      if (out > slack * 0.7 && dist(p, a.at) > slack) d = Infinity
    } else if (G.segs.some(s => s.id === id)) {
      const s = G.segs.find(x => x.id === id)!, a = g.P(G.at[s.a]), b = g.P(G.at[s.b]), l = dist(a, b) || 1, e = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l, 0.08, 0.92)
      d = dist(p, [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e])
      if (s.tex) d = Math.min(d, dist(p, g.len(s)) * 0.8)
    } else if (G.at[id]) d = dist(p, g.P(G.at[id])) * 0.8
    if (d < near) { near = d; best = id }
  }
  return near <= slack * 1.7 ? best : null
}
/** For the tests: where to tap for one of its angles, lines or points. */
export function geoAt(S: Scene, L: Layout, id: string): Vec | null {
  const G = S.geo
  if (!G) return null
  const g = geoGeom(S, G, drawnBox(S, L, "geo"))
  if (/^[A-Z]{3}\*?$/.test(id)) { const a = g.ang(id), t = (a.start + a.sweep / 2) * RAD; return [a.v[0] + Math.cos(t) * a.r * 0.9, a.v[1] + Math.sin(t) * a.r * 0.9] }
  const s = G.segs.find(x => x.id === id)
  if (s) { const a = g.P(G.at[s.a]), b = g.P(G.at[s.b]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
  return G.at[id] ? g.P(G.at[id]) : null
}

/** The points' names, the angles' sizes, the lengths. */
export function geoLabels(S: Scene, L: Layout, out: Lab[]) {
  const G = S.geo
  if (!G || G.vis.v < 0.01) return
  const g = geoGeom(S, G, drawnBox(S, L, "geo")), born = (t: number, wait = 0) => G.vis.v * clamp((S.time - t - wait) / 0.45, 0, 1)
  const first = Math.min(...G.segs.map(s => s.t0), ...G.arcs.map(s => s.t0), S.time + 9)
  for (const [id, tex] of Object.entries(G.names)) out.push({ key: `geo-n-${id}`, tex, col: CHALK, at: g.name(id), size: g.sz * 0.96, op: born(first, 0.5), exact: true, ghost: true })
  for (const a of G.angs) if (a.tex) {
    const lit = S.dl[`go:${a.id}`] ?? 0
    out.push({ key: `geo-a-${a.id}-${a.tex}`, tex: a.tex, col: a.col ?? CHALK, at: g.ang(a.id).at, size: g.sz * (0.96 + 0.1 * lit), op: born(a.t0), exact: true, ghost: true, fade: 0.4 })
  }
  for (const s of G.segs) if (s.tex) {
    const lit = S.dl[`go:${s.id}`] ?? 0
    out.push({ key: `geo-l-${s.id}-${s.tex}`, tex: s.tex, col: s.col ?? CHALK, at: g.len(s), size: g.sz * (0.96 + 0.1 * lit), op: born(s.t0, GEO_PEN), exact: true, ghost: true, fade: 0.4 })
  }
}
