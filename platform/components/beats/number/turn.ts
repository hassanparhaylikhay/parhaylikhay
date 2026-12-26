/**
 * Solids the student can turn, on the number board.
 *
 * A solid's points are in space: x to the right, y away from you, z up. It is
 * seen from `yaw` round it and `pitch` above the floor (degrees), drawn as an
 * exam paper draws one: no perspective, and an edge is dashed while every
 * face it is on looks away. Dragging turns it; a triangle lit inside it turns
 * the solid until the triangle can be read.
 */

import { type Vec, RAD, DEG, clamp } from "../geometry"
import type { GArc, GeoSpec } from "./geo"

export type V3 = [number, number, number]
/** What a figure looks like from somewhere: its points on the paper and the room it takes. */
export interface Look {
  at: Record<string, Vec>
  box: [x0: number, x1: number, y0: number, y1: number]
  /** a round solid's circles, by id (how flat each is, and how far round it is drawn) */
  arcs?: Record<string, Partial<GArc>>
  /** how flat its circles are */
  flat?: number
}
export interface TurnSpec {
  yaw: number; pitch: number
  /** how far it can be tipped */
  lo: number; hi: number
  look: (yaw: number, pitch: number) => Look
  /** its points in space, and its flat faces, each by its corners */
  pts?: Record<string, V3>; faces?: string[][]
}
/** A turn that is going on by itself: from one view to another. */
interface Glide { t0: number; dur: number; from: [number, number]; to: [number, number] }
export interface Turn extends TurnSpec {
  planes: Plane[]
  /** the view asked for, and the one drawn (it follows a finger closely) */
  now: [number, number]; drawn: [number, number]
  fling: [number, number]
  glide: Glide | null
  /** where each length is (which side of its line, 1 or -1, and how far along) and each letter (which way from its point, and how far) */
  spots: Record<string, { side: number; f: number }>
  /** how solid each line is drawn (0: dashed) */
  seen: Record<string, number>
  t: number
  /** how far the student has turned it, in degrees */
  by: number
}
interface Plane { n: V3; d: number }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const between3 = (a: V3, b: V3, f = 0.5): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]

/** A direction in space, as it is drawn (y upwards). */
export function flatten(p: V3, yaw: number, pitch: number): Vec {
  const w = yaw * RAD, h = pitch * RAD
  return [p[0] * Math.cos(w) - p[1] * Math.sin(w), (p[0] * Math.sin(w) + p[1] * Math.cos(w)) * Math.sin(h) + p[2] * Math.cos(h)]
}
/** From the solid towards the eye. */
const eye = (yaw: number, pitch: number): V3 => { const w = yaw * RAD, h = pitch * RAD; return [-Math.sin(w) * Math.cos(h), -Math.cos(w) * Math.cos(h), Math.sin(h)] }

/** A solid with flat faces from its points in space. The rest is said as for any figure; `faces` left out: every line is drawn as it is given. */
export function solid(pts: Record<string, V3>, faces: string[][], spec: Omit<GeoSpec, "at" | "turn">, o: { yaw?: number; pitch?: number } = {}): GeoSpec {
  const all = Object.values(pts), lo = [0, 1, 2].map(i => Math.min(...all.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...all.map(p => p[i])))
  const c: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], R = Math.max(...all.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))), H = (hi[2] - lo[2]) / 2
  const yaw = o.yaw ?? -30, pitch = o.pitch ?? 22
  // (it turns about its middle, in a room that has space for it from every side)
  const look = (y: number, h: number): Look => {
    const tall = R * Math.abs(Math.sin(h * RAD)) + H * Math.abs(Math.cos(h * RAD))
    return { at: Object.fromEntries(Object.entries(pts).map(([k, p]) => [k, flatten(sub(p, c), y, h)])), box: [-R, R, -tall, tall] }
  }
  return { ...spec, at: look(yaw, pitch).at, turn: { yaw, pitch, lo: -89, hi: 89, look, pts, faces } }
}
/** A solid whose look depends only on how far it is tipped (cylinders, cones, balls). */
export function tipped(draw: (v: Tip) => GeoSpec, hi: number): GeoSpec {
  const base = draw({ flat: TIP, tall: 1 }), home = Math.asin(TIP) * DEG
  const look = (_: number, h: number): Look => {
    const s = draw({ flat: Math.sin(h * RAD), tall: Math.cos(h * RAD) / Math.cos(home * RAD) }), xs = Object.values(s.at).map(p => p[0]), ys = Object.values(s.at).map(p => p[1])
    for (const a of s.arcs ?? []) { const m = s.at[a.c], up = a.r * (a.flat ?? 1); xs.push(m[0] - a.r, m[0] + a.r); if (!a.flat && a.from !== undefined) { for (let t = a.from; t <= a.to!; t += 5) ys.push(m[1] + a.r * Math.sin(t * RAD)) } else ys.push(m[1] - up, m[1] + up) }
    return { at: s.at, box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], flat: Math.sin(h * RAD), arcs: Object.fromEntries((s.arcs ?? []).map(a => [a.id!, { from: a.from, to: a.to, flat: a.flat }])) }
  }
  return { ...base, turn: { yaw: 0, pitch: home, lo: 3, hi, look } }
}
/** How a round solid is tipped: how flat its circles look, and how tall it looks against how it is first drawn. */
export interface Tip { flat: number; tall: number }
export const TIP = 0.24

export function begin(o: TurnSpec, time: number, old?: Turn | null): Turn {
  const home: [number, number] = [o.yaw, o.pitch]
  // (as it comes up it turns a little by itself, so it is seen to be solid)
  const from: [number, number] = o.pts ? [o.yaw - 26, o.pitch] : [o.yaw, Math.min(o.hi, o.pitch + 12)]
  const T: Turn = old ? { ...old, ...o } : { ...o, planes: [], now: [...home], drawn: [...from], fling: [0, 0], glide: { t0: time + 0.1, dur: 2, from, to: home }, spots: {}, seen: {}, t: time, by: 0 }
  T.planes = planesOf(o)
  return T
}
function planesOf(o: TurnSpec): Plane[] {
  const P = o.pts
  if (!P || !o.faces?.length) return []
  const names = [...new Set(o.faces.flat())], mid = names.reduce<V3>((m, k) => [m[0] + P[k][0] / names.length, m[1] + P[k][1] / names.length, m[2] + P[k][2] / names.length], [0, 0, 0])
  return o.faces.map(f => { let n = unit(cross(sub(P[f[1]], P[f[0]]), sub(P[f[2]], P[f[0]]))); if (dot(n, sub(P[f[0]], mid)) < 0) n = [-n[0], -n[1], -n[2]]; return { n, d: dot(n, P[f[0]]) } })
}
/** Which of the faces a line is on look towards you. */
const facesOn = (T: Turn, a: string, b: string, view: [number, number]): boolean[] => {
  const p = T.pts?.[a], q = T.pts?.[b]
  if (!p || !q) return []
  const e = eye(...view)
  return T.planes.filter(f => Math.abs(dot(f.n, p) - f.d) < 1e-6 && Math.abs(dot(f.n, q) - f.d) < 1e-6).map(f => dot(f.n, e) > 1e-6)
}
/** Is a line hidden behind the solid? (null: it isn't on a face, and is drawn as it is given) */
export const hidden = (T: Turn, a: string, b: string): boolean | null => { const f = facesOn(T, a, b, T.drawn); return f.length ? !f.includes(true) : null }
const wrap = (d: number) => ((((d % 360) + 540) % 360) + 360) % 360 - 180
/** A triangle in the solid, lit: turn until it can be read, and no further. */
export function faceTo(T: Turn, tri: string[], time: number) {
  const P = tri.map(k => T.pts?.[k])
  if (P.length !== 3 || P.some(p => !p)) return
  const [a, b, c] = P as V3[], raw = cross(sub(b, a), sub(c, a))
  if (Math.hypot(...raw) < 1e-9) return
  let n = unit(raw)
  const from: [number, number] = [...T.drawn], to: [number, number] = [...T.drawn]
  if (dot(n, eye(...from)) < 0) n = [-n[0], -n[1], -n[2]]
  if (Math.abs(n[2]) > 0.9) {
    // lying flat: seen from higher up (or lower down)
    if (Math.abs(from[1]) < 50) to[1] = 56 * (n[2] > 0 ? 1 : -1)
  } else {
    const off = wrap(Math.atan2(-n[0], -n[1]) * DEG - from[0]), most = 22
    if (Math.abs(off) > most) to[0] = from[0] + off - Math.sign(off) * most
    if (from[1] < 12 || from[1] > 34) to[1] = 22
  }
  const far = Math.hypot(to[0] - from[0], to[1] - from[1])
  if (far < 2) return
  T.fling = [0, 0]
  T.now = [...to]
  T.glide = { t0: time, dur: clamp(far / 42, 1.1, 2), from, to }
}
/** Each frame: a glide goes on, a fling runs down, and what is drawn follows the finger. Says whether the view moved. */
export function turnStep(T: Turn, time: number): boolean {
  const dt = clamp(time - T.t, 0, 0.1), was = T.drawn
  T.t = time
  if (T.glide) {
    const { t0, dur, from, to } = T.glide, x = clamp((time - t0) / dur, 0, 1), e = x * x * (3 - 2 * x)
    T.drawn = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]
    T.now = [...T.drawn]
    if (x >= 1) T.glide = null
    return true
  }
  if (Math.hypot(...T.fling) > 0.5) {
    T.now = [T.now[0] + T.fling[0] * dt, clamp(T.now[1] + T.fling[1] * dt, T.lo, T.hi)]
    const left = Math.pow(0.9, dt * 60)
    T.fling = [T.fling[0] * left, T.fling[1] * left]
  }
  const k = 1 - Math.pow(0.62, dt * 60)
  T.drawn = [was[0] + (T.now[0] - was[0]) * k, was[1] + (T.now[1] - was[1]) * k]
  return Math.hypot(T.drawn[0] - was[0], T.drawn[1] - was[1]) > 1e-4
}
/** A finger moved this far on it, in px. */
export function turnBy(T: Turn, dx: number, dy: number) {
  const k = 0.42
  if (T.glide) { T.glide = null; T.now = [...T.drawn] }
  T.now = [T.now[0] + (T.pts ? dx * k : 0), clamp(T.now[1] + dy * k, T.lo, T.hi)]
  T.by += Math.hypot(dx, dy) * k
}

/** An angle in the solid: points along its arc (or its square corner), each a step from the corner, on the paper. `r`: how big, in the figure's units. */
export function anglePath(T: Turn, id: string, r: number, right: boolean, k = 1): Vec[] | null {
  const P = T.pts, a = P?.[id[0]], v = P?.[id[1]], c = P?.[id[2]]
  if (!a || !v || !c) return null
  const p = unit(sub(a, v)), q = unit(sub(c, v)), at = (x: V3): Vec => flatten([x[0] * r, x[1] * r, x[2] * r], ...T.drawn)
  if (right) return [at(p), at([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), at(q)]
  const size = Math.acos(clamp(dot(p, q), -1, 1)), w = unit(sub(q, [p[0] * dot(p, q), p[1] * dot(p, q), p[2] * dot(p, q)]))
  return Array.from({ length: 25 }, (_, i) => { const t = (size * k * i) / 24; return at([p[0] * Math.cos(t) + w[0] * Math.sin(t), p[1] * Math.cos(t) + w[1] * Math.sin(t), p[2] * Math.cos(t) + w[2] * Math.sin(t)]) })
}
