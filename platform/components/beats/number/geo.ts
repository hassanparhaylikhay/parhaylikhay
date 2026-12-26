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
import { type Turn, type TurnSpec, anglePath, begin, faceTo, hidden, turnStep } from "./turn"

export interface GSeg {
  id: string; a: string; b: string
  /** how far it goes on past each end, in the figure's units */
  over?: [number, number]
  dash?: boolean
  /** arrow marks (parallel lines) and tick marks (equal lengths), and how far along they stand (0 to 1) */
  par?: number; tick?: number; mid?: number
  /** a length beside it: on the right going from a to b, or on the left */
  tex?: string; left?: boolean
  /** a length marked beside the figure: a thin line with arrows, this many pixels out on the side its length is written */
  dim?: number
  col?: string; w?: number
  /** its marks alone: the line itself is a part of a longer one */
  only?: boolean
  t0: number
}
/** A circle, or the part of one from `from` round to `to` (degrees, anticlockwise). */
export interface GArc {
  id: string; c: string; r: number; from?: number; to?: number; dash?: boolean; col?: string; t0: number
  /** a length beside it, outside the circle (`inside`: on the other side of it), and where (degrees; left out: half way along) */
  tex?: string; inside?: boolean; mid?: number
  /** a circle seen from the side, as the base of a cone is: how tall it looks against how wide (0.25) */
  flat?: number
}
export interface GAng {
  id: string
  /** what is written in it (left out: nothing) */
  tex?: string
  col?: string
  /** a square corner */
  right?: boolean
  /** two arcs, as papers mark a second pair of equal angles */
  twice?: boolean
  /** drawn faintly: it can be found, and has no size yet */
  faint?: boolean
  /** no arc at all, only what is written */
  bare?: boolean
  t0: number
}
/** A letter or a number inside a part of the figure. */
export interface GWord { id: string; at: Vec; tex: string; col?: string }
export interface GFill { id: string; pts?: string[]; /** a sector: its centre, radius, from and to (and how flat it looks) */ sector?: { c: string; r: number; from: number; to: number; flat?: number }; col: string; op?: number; t0: number }

export interface Geo {
  at: Record<string, Vec>
  /** points whose names are written (left out: all of them) and points drawn as dots */
  names: Record<string, string>
  dots: string[]
  segs: GSeg[]; arcs: GArc[]; angs: GAng[]; fills: GFill[]; words: GWord[]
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
  /** a solid: the student can turn it */
  turn: Turn | null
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
  words?: GWord[]
  /** room kept round it, in the figure's units */
  view?: [number, number, number, number]
  /** the same figure as before keeps what is already drawn */
  key?: string
  /** a solid that can be turned (made by `solid` or `tipped`) */
  turn?: TurnSpec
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
    const m = o.at[c.c], tall = c.r * (c.flat ?? 1)
    if (c.from === undefined) { xs.push(m[0] - c.r, m[0] + c.r); ys.push(m[1] - tall, m[1] + tall) } else for (let t = c.from; t <= c.to!; t += 3) { xs.push(m[0] + c.r * Math.cos(t * RAD)); ys.push(m[1] + tall * Math.sin(t * RAD)) }
  }
  for (const s of o.segs ?? []) if (s.over) { const p = o.at[s.a], q = o.at[s.b], d = dist(p, q) || 1; for (const [e, f, k] of [[p, q, s.over[0]], [q, p, s.over[1]]] as [Vec, Vec, number][]) { xs.push(e[0] + ((e[0] - f[0]) / d) * k); ys.push(e[1] + ((e[1] - f[1]) / d) * k) } }
  let n = 0
  const t = (id: string, kind: "segs" | "arcs" | "angs" | "fills", at: number | undefined) => (old?.[kind] as { id: string; t0: number }[] | undefined)?.find(x => x.id === id)?.t0 ?? S.time + (at ?? 0.3 + 0.12 * n++)
  const names = typeof o.names === "string" ? Object.fromEntries([...o.names].map(c => [c, c])) : o.names ?? Object.fromEntries(Object.keys(o.at).filter(k => /^[A-Z]$/.test(k)).map(k => [k, k]))
  const turn = o.turn ? begin(o.turn, S.time, old?.turn) : null, room = o.turn?.look(o.turn.yaw, o.turn.pitch).box ?? o.view
  const G: Geo = {
    at: o.at, names, dots: o.dots ?? [], words: o.words ?? [],
    arcs: (o.arcs ?? []).map(({ at, ...a }, i) => ({ ...a, id: a.id ?? `c${i}`, t0: t(a.id ?? `c${i}`, "arcs", at) })),
    segs: (o.segs ?? []).map(({ at, ...s }) => ({ ...s, id: s.id ?? `${s.a}${s.b}`, t0: t(s.id ?? `${s.a}${s.b}`, "segs", at) })),
    fills: (o.fills ?? []).map(({ at, ...f }) => ({ ...f, t0: t(f.id, "fills", at) })),
    angs: (o.angs ?? []).map(({ at, ...a }) => ({ ...a, t0: t(a.id, "angs", at ?? 1.2 + 0.08 * n++) })),
    x0: room?.[0] ?? Math.min(...xs), x1: room?.[1] ?? Math.max(...xs), y0: room?.[2] ?? Math.min(...ys), y1: room?.[3] ?? Math.max(...ys),
    tap: [], onTap: null, picked: null, lit: [], col: YELLOW, trace: null, key, vis: old ? old.vis : spring(), turn,
  }
  if (turn) seenFrom(G, turn)
  G.vis.t = 1
  S.geo = G
  return G
}
/** Put a solid's points, circles and sides where they are from where it is seen now. */
function seenFrom(G: Geo, T: Turn) {
  const L = T.look(...T.drawn)
  G.at = L.at;
  [G.x0, G.x1, G.y0, G.y1] = L.box
  if (L.arcs) for (const c of G.arcs) if (L.arcs[c.id]) Object.assign(c, L.arcs[c.id])
  if (L.flat) for (const f of G.fills) if (f.sector?.flat) f.sector = { ...f.sector, flat: L.flat }
}
/** How much of a solid line there is over its dashes (0 to 1): an edge fills in as it comes to the front. */
export const solidOf = (G: Geo, s: GSeg): number => { const T = G.turn; return T ? T.seen[s.id] ?? (hidden(T, s.a, s.b) ?? s.dash ? 0 : 1) : s.dash ? 0 : 1 }
/** Light some angles, lines or fills, and trace paths over the figure (nothing: the light goes). */
export function geoLit(S: Scene, ids: string[] = [], paths?: string[][], closed?: boolean) {
  if (!S.geo) return
  S.geo.lit = ids
  S.geo.trace = paths?.length ? { paths, t0: S.time, closed } : null
  // (a triangle inside a solid: the solid turns until it can be read)
  if (S.geo.turn && closed && paths?.length === 1 && !S.drag) faceTo(S.geo.turn, paths[0], S.time)
}
/** What is written in an angle, or beside a line. */
export function geoTex(S: Scene, id: string, tex: string, col?: string) {
  const G = S.geo, a = G?.angs.find(x => x.id === id), s = G?.segs.find(x => x.id === id) ?? G?.arcs.find(x => x.id === id)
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
  ang: (id: string, tex?: string) => { r: number; at: Vec; start: number; sweep: number; v: Vec; /** on a solid: its arc (or its square corner) as it is seen from here */ path?: Vec[] }
  name: (p: string) => Vec
  len: (s: GSeg) => Vec
  arc: (c: GArc) => Vec
}
export function geoGeom(S: Scene, G: Geo, box: Rect): GeoGeom {
  const compact = isCompact(S), sz = compact ? 16 : 20, m = compact ? 20 : 28
  const long = (G.segs.some(s => s.tex) || G.arcs.some(c => c.tex && !c.inside) ? (compact ? 8 : 12) : 0) + Math.max(0, ...G.segs.map(s => (s.dim ?? 0) * 0.6))
  // (a length under the lowest line needs room of its own, or it touches what is under the figure)
  const under = G.turn ? (G.turn.pts && G.segs.some(s => s.tex) ? (compact ? 12 : 8) : 0) : G.segs.some(s => s.tex && Math.max(G.at[s.a][1], G.at[s.b][1]) - G.y0 < (G.y1 - G.y0) * 0.04) ? (compact ? 12 : 8) : 0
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
    const s = spanOf(G.at, id), v = P(s.v), depth = G.angs.filter(a => within(G.at, a.id, id)).length
    const a = G.angs.find(x => x.id === id), r0 = a?.right ? base * 0.62 : base * (1 + clamp((38 - s.size) / 38, 0, 1) * 0.7) + depth * base * 0.42
    // (on a solid it lies in its own plane, so it is seen as narrow as that is)
    const path = G.turn ? anglePath(G.turn, id, (r0 * 1.2) / u, !!a?.right)?.map((p): Vec => [v[0] + p[0] * u, v[1] - p[1] * u]) : undefined, r = path && !a?.right ? dist(v, path[12]) : r0
    // (a line through the angle: its size goes in the wider part)
    const cuts = [0, ...waysAt(id[1]).map(t => (((t - s.from) % 360) + 360) % 360).filter(t => t > 1 && t < s.size - 1).sort((x, y) => x - y), s.size]
    let k0 = 0
    for (let i = 1; i < cuts.length - 1; i++) if (cuts[i + 1] - cuts[i] > cuts[k0 + 1] - cuts[k0] + 0.5) k0 = i
    const from = s.from + cuts[k0], wide = cuts[k0 + 1] - cuts[k0]
    const mid = dirOf(from + wide / 2), t = tex ?? a?.tex ?? "", hw = chars(t) * sz * 0.27 + 1, hh = sz * 0.5
    // far enough out to be clear of the arc and of both its sides
    let d = r + reach(mid, hw, hh) + 3
    if (wide < 176) for (const e of [from, from + wide]) { const n = dirOf(e + 90); d = Math.max(d, (reach(n, hw, hh) + 2) / Math.sin((wide / 2) * RAD)) }
    d = Math.min(d, path ? r + 1.7 * sz : Math.max(base * 4.2, r + 30))
    return { r, v, start: -s.from, sweep: -s.size, at: [v[0] + mid[0] * d, v[1] + mid[1] * d] as Vec, path: path ?? undefined }
  }
  const name = (id: string): Vec => {
    const spot = G.turn?.spots[`n${id}`]
    if (spot) { const q = P(G.at[id]), n = dirOf(spot.side), k = spot.f * sz; return [q[0] + n[0] * k, q[1] + n[1] * k] }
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
    const a = P(G.at[s.a]), b = P(G.at[s.b]), d = dist(a, b) || 1, way = G.turn?.spots[s.id], k = way?.side ?? (s.left ? -1 : 1)
    const n: Vec = [(-(b[1] - a[1]) / d) * k, ((b[0] - a[0]) / d) * k], off = reach(n, chars(s.tex ?? "") * sz * 0.27 + 2, sz * 0.55) + 6 + (s.dim ?? 0)
    const f = way?.f ?? 0.5
    return [a[0] + (b[0] - a[0]) * f + n[0] * off, a[1] + (b[1] - a[1]) * f + n[1] * off]
  }
  const arc = (c: GArc): Vec => {
    const n = dirOf(c.mid ?? ((c.from ?? 0) + (c.to ?? 90)) / 2), k = c.inside ? -1 : 1, m = P(G.at[c.c]), d = c.r * u + k * (reach(n, chars(c.tex ?? "") * sz * 0.27 + 2, sz * 0.55) + 6)
    return [m[0] + n[0] * d, m[1] + n[1] * d]
  }
  return { u, sz, P, ang, name, len, arc }
}

/**
 * On a solid, from where it is seen now: each letter and each length goes where
 * it is clearest of the lines and of the others. The place it had counts for a
 * little, so nothing hops back and forth while the solid turns.
 */
function findSpots(S: Scene, G: Geo, T: Turn, box: Rect) {
  const g = geoGeom(S, G, box), sz = g.sz, lines = G.segs.filter(s => !s.dim).map(s => ({ id: s.id, a: g.P(G.at[s.a]), b: g.P(G.at[s.b]) })), taken: { at: Vec; r: number }[] = []
  const mid = g.P([(G.x0 + G.x1) / 2, (G.y0 + G.y1) / 2])
  /** how clear a place is: 1 when no line and no other word is within reach of it */
  const clear = (at: Vec, r: number, own?: string) => {
    let c = 1
    for (const l of lines) if (l.id !== own) {
      const d2 = (l.b[0] - l.a[0]) ** 2 + (l.b[1] - l.a[1]) ** 2 || 1, e = clamp(((at[0] - l.a[0]) * (l.b[0] - l.a[0]) + (at[1] - l.a[1]) * (l.b[1] - l.a[1])) / d2, 0, 1)
      c = Math.min(c, Math.hypot(at[0] - l.a[0] - (l.b[0] - l.a[0]) * e, at[1] - l.a[1] - (l.b[1] - l.a[1]) * e) / r)
    }
    for (const t of taken) c = Math.min(c, dist(at, t.at) / (r + t.r))
    return c
  }
  const turnOf = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180)
  for (const id of Object.keys(G.names)) {
    const q = g.P(G.at[id]), old = T.spots[`n${id}`], r = sz * 0.52
    let best = { side: old?.side ?? 90, f: old?.f ?? 0.9 }, top = -Infinity
    for (let t = 0; t < 360; t += 15) for (const f of [0.86, 1.15]) {
      const at: Vec = [q[0] + Math.cos(t * RAD) * f * sz, q[1] - Math.sin(t * RAD) * f * sz], out = (dist(at, mid) - dist(q, mid)) / sz
      const v = clear(at, r) + 0.16 * out - (f > 1 ? 0.08 : 0) + (old && turnOf(old.side, t) < 1 && old.f === f ? 0.12 : 0)
      if (v > top) { top = v; best = { side: t, f } }
    }
    T.spots[`n${id}`] = best
    taken.push({ at: g.name(id), r })
  }
  for (const a of G.angs) if (a.tex) taken.push({ at: g.ang(a.id).at, r: sz * (0.4 + 0.12 * Math.min(3, chars(a.tex))) })
  for (const s of G.segs) if (s.tex && !s.dim) {
    const old = T.spots[s.id], m = g.P([(G.at[s.a][0] + G.at[s.b][0]) / 2, (G.at[s.a][1] + G.at[s.b][1]) / 2]), r = sz * (0.4 + 0.12 * Math.min(3, chars(s.tex)))
    let best = old, top = -Infinity
    for (const side of [1, -1]) for (const f of [0.5, 0.4, 0.6, 0.3, 0.7]) {
      T.spots[s.id] = { side, f }
      const at = g.len(s), v = clear(at, r, s.id) + 0.1 * clamp((dist(at, mid) - dist(m, mid)) / sz, -1, 1) - Math.abs(f - 0.5) * 0.7 + (old?.side === side ? 0.1 : 0) + (old?.f === f ? 0.05 : 0) + (!old && side === (s.left ? -1 : 1) ? 0.05 : 0)
      if (v > top) { top = v; best = { side, f } }
    }
    T.spots[s.id] = best
    taken.push({ at: g.len(s), r })
  }
}

/** How far the words on the figure would run into each other in a room this big, in px. */
function crowding(S: Scene, G: Geo, box: Rect): number {
  const g = geoGeom(S, G, box), hh = g.sz * 0.42, wide = (t: string) => chars(t) * g.sz * 0.25
  const all = [
    ...G.angs.filter(a => a.tex).map(a => ({ at: g.ang(a.id).at, w: wide(a.tex!) })), ...G.segs.filter(s => s.tex).map(s => ({ at: g.len(s), w: wide(s.tex!) })),
    ...Object.entries(G.names).map(([id, t]) => ({ at: g.name(id), w: wide(t) })),
  ]
  let sum = 0
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
    const x = all[i].w + all[j].w - Math.abs(all[i].at[0] - all[j].at[0]), y = 2 * hh - Math.abs(all[i].at[1] - all[j].at[1])
    if (x > 0 && y > 0) sum += Math.min(x, y)
  }
  return sum
}
const NEED = new WeakMap<Geo, { key: string; v: number }>()
/** The height it is easy to read at on a phone: its shortest line with a length has room for the number beside it, and no two words touch. */
export function geoNeed(S: Scene): number {
  // (a solid is measured as it is first seen, so nothing moves while it turns)
  const M = S.geo!, T = M.turn, first = T?.look(T.yaw, T.pitch), G = first ? { ...M, at: { ...M.at, ...first.at }, x0: first.box[0], x1: first.box[1], y0: first.box[2], y1: first.box[3] } : M
  const key = [S.w, !!G.onTap, G.x0, G.x1, G.y0, G.y1, ...G.segs.map(s => s.id + (s.tex ?? "")), ...G.angs.map(a => a.id + (a.tex ?? ""))].join(), kept = NEED.get(M)
  if (kept?.key === key) return kept.v
  const least = linesNeed(S, G)
  let v = least, low = Infinity
  for (let h = least; h <= Math.max(least, 290); h += 12) {
    const c = crowding(S, G, { x0: 16, x1: S.w - 16, y0: 0, y1: h })
    if (c < low - 1) { low = c; v = h }
    if (c <= 0) break
  }
  NEED.set(M, { key, v })
  return v
}
function linesNeed(S: Scene, G: Geo): number {
  const least = G.onTap ? 196 : 172, w = G.x1 - G.x0 || 1, h = G.y1 - G.y0 || 1
  const short = Math.min(...G.segs.filter(s => s.tex).map(s => dist(G.at[s.a], G.at[s.b])), Infinity)
  return clamp(Math.min((44 / short) * h, ((S.w - 76) / w) * h) + 50, least, 246)
}

/** Ease what is lit (called each frame): the light glides from one part to the next. */
export function geoStep(S: Scene, L: Layout, ez: (key: string, to: number, f?: number) => void) {
  const G = S.geo
  if (!G) { for (const k of Object.keys(S.dl)) if (k.startsWith("go:")) delete S.dl[k]; return }
  const on = new Set([...G.lit, ...(G.picked ? [G.picked] : [])])
  for (const s of on) if (S.dl[`go:${s}`] === undefined) S.dl[`go:${s}`] = 0
  for (const k of Object.keys(S.dl)) if (k.startsWith("go:")) ez(k, on.has(k.slice(3)) ? 1 : 0, 0.08)
  const T = G.turn
  if (!T) return
  if (turnStep(T, S.time)) seenFrom(G, T)
  if (T.pts) findSpots(S, G, T, drawnBox(S, L, "geo"))
  for (const s of G.segs) { const to = (hidden(T, s.a, s.b) ?? !!s.dash) ? 0 : 1; T.seen[s.id] = T.seen[s.id] === undefined ? to : T.seen[s.id] + clamp(to - T.seen[s.id], -0.09, 0.09) }
}
/** Can the figure be taken hold of and turned here? */
export function geoHeld(S: Scene, p: Vec, L: Layout): boolean {
  const G = S.geo
  if (!G?.turn || G.vis.t < 0.5) return false
  const b = drawnBox(S, L, "geo"), m = S.touch ? 10 : 4
  return p[0] > b.x0 - m && p[0] < b.x1 + m && p[1] > b.y0 - m && p[1] < b.y1 + m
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
  // (on a solid a word keeps to its point or its line as it turns, and glides round it when it changes sides)
  const by = (a: string, b = a): Vec | undefined => { if (!G.turn) return undefined; const p = g.P(G.at[a]), q = g.P(G.at[b]); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }
  // (a line seen from its end has no room for its length)
  const near = (s: GSeg) => (G.turn && !s.dim ? clamp((dist(g.P(G.at[s.a]), g.P(G.at[s.b])) - 14) / 14, 0, 1) : 1)
  // (nor has an angle seen from its edge)
  const open = (id: string) => { const q = g.ang(id).path; if (!q) return 1; const v = g.ang(id).v, a = q[0], b = q[q.length - 1], w = Math.abs((a[0] - v[0]) * (b[1] - v[1]) - (a[1] - v[1]) * (b[0] - v[0])); return clamp((w / g.sz / g.sz - 0.08) / 0.12, 0, 1) }
  const first = Math.min(...G.segs.map(s => s.t0), ...G.arcs.map(s => s.t0), S.time + 9)
  for (const [id, tex] of Object.entries(G.names)) out.push({ key: `geo-n-${id}`, tex, col: CHALK, at: g.name(id), rel: by(id), size: g.sz * 0.96, op: born(first, 0.5), exact: true, ghost: true })
  for (const w of G.words) out.push({ key: `geo-w-${w.id}`, tex: w.tex, col: w.col ?? CHALK, at: g.P(w.at), size: g.sz * 0.96, op: born(first, 0.5), exact: true, ghost: true })
  for (const a of G.angs) if (a.tex) {
    const lit = S.dl[`go:${a.id}`] ?? 0
    out.push({ key: `geo-a-${a.id}-${a.tex}`, tex: a.tex, col: a.col ?? CHALK, at: g.ang(a.id).at, rel: by(a.id[1]), size: g.sz * (0.96 + 0.1 * lit), op: born(a.t0) * open(a.id), exact: true, ghost: true, fade: 0.4 })
  }
  for (const s of G.segs) if (s.tex) {
    const lit = S.dl[`go:${s.id}`] ?? 0
    out.push({ key: `geo-l-${s.id}-${s.tex}`, tex: s.tex, col: s.col ?? CHALK, at: g.len(s), rel: by(s.a, s.b), size: g.sz * (0.96 + 0.1 * lit), op: born(s.t0, GEO_PEN) * near(s), exact: true, ghost: true, fade: 0.4 })
  }
  for (const c of G.arcs) if (c.tex) {
    const lit = S.dl[`go:${c.id}`] ?? 0
    out.push({ key: `geo-c-${c.id}-${c.tex}`, tex: c.tex, col: c.col ?? CHALK, at: g.arc(c), size: g.sz * (0.96 + 0.1 * lit), op: born(c.t0, GEO_RING), exact: true, ghost: true, fade: 0.4 })
  }
}
