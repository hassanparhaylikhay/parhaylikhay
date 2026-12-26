/**
 * The pie chart of the number board (Unit 9). Angles are in degrees, clockwise
 * from the top, as the papers draw them. A sector can show the people it is
 * made of (one thin slice, and one dot on the rim, for each), its name, and
 * its angle beside the centre.
 *
 * The student draws a sector as on paper: the protractor lies along the last
 * line, and they turn a new line round until it stands at the right number.
 */

import { type Vec, type Rect, clamp } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, isCompact, drawnBox, plainLen, layout, CHALK, YELLOW } from "./scene"

export interface PieSector {
  id: string
  from: number
  to: number
  col: string
  name?: string
  /** its angle, written by the centre ("60^\\circ"; "?" asks for it), with an arc (or a square corner) */
  tex?: string
  texCol?: string
  /** the people in it: a thin slice and a dot for each */
  people?: number
  lit?: boolean
  /** its shading (else 0.2; 0: only its lines) */
  fill?: number
  /** it is there in full as it comes (else it opens round from its first line) */
  open?: boolean
  /** the second of two pies side by side */
  second?: boolean
  wait?: number
}
export interface Pie {
  sectors: (PieSector & { t0: number })[]
  /** lines from the centre that are there without a sector */
  rays: { at: number; col?: string; t0: number }[]
  /** the protractor, its 0 along this line */
  pro: { at: number; t0: number } | null
  /** a spinner: its arrow turns from one angle to another and slows down as it gets there */
  arrow: { from: number; to: number; t0: number; dur: number } | null
  /** its edge is straight from one line to the next (an 8-sided spinner) */
  poly?: boolean
  /** the line the student turns: from `at`, to the nearest degree */
  hand: { at: number; lo: number; hi: number; snap: number } | null
  /** a sector can be tapped, or all of it to spin the arrow (the tap is "spin") */
  tap: boolean | "spin"
  want?: string
  onTap?: (S: Scene, id: string) => void
  onHand?: (S: Scene, at: number, done: boolean) => void
  /** (seen over again in full: every slice in turn) */
  vis: Spring
  /** what stands under each of two pies */
  titles: [string, string] | null
  /** sectors a later beat took off, fading where they were */
  going: { t: number; sectors: Pie["sectors"] }[]
}
export interface PieSpec { titles?: Pie["titles"]; sectors?: PieSector[]; rays?: { at: number; col?: string }[]; pro?: number; hand?: Pie["hand"]; arrow?: boolean; poly?: boolean; tap?: Pie["tap"]; want?: string; onTap?: Pie["onTap"]; onHand?: Pie["onHand"] }

/** Put a pie chart up. A sector that is up already turns and opens to its new angles. */
export function pie(S: Scene, o: PieSpec): Pie {
  const old = S.pie && S.pie.vis.v > 0.01 ? S.pie : null
  if (!old) for (const k of Object.keys(S.dl)) if (k.startsWith("pi:")) delete S.dl[k]
  const P: Pie = {
    sectors: (o.sectors ?? []).map(s => {
      const w = old?.sectors.find(q => q.id === s.id)
      // (a new sector opens from its first line)
      if (!w) { S.dl[`pi:a:${s.id}`] = s.from; S.dl[`pi:b:${s.id}`] = s.open ? s.to : s.from }
      return { ...s, t0: w?.t0 ?? S.time + (s.wait ?? 0.3) }
    }),
    rays: (o.rays ?? []).map(r => ({ ...r, t0: old?.rays.find(q => q.at === r.at)?.t0 ?? S.time + 0.3 })),
    pro: o.pro === undefined ? null : { at: o.pro, t0: old?.pro?.at === o.pro ? old.pro.t0 : S.time + 0.5 },
    arrow: o.arrow ? old?.arrow ?? { from: 68, to: 68, t0: 0, dur: 0.01 } : null, poly: o.poly,
    hand: o.hand ?? null, tap: o.tap ?? false, want: o.want, onTap: o.onTap, onHand: o.onHand,
    vis: old ? old.vis : spring(), titles: o.titles ?? null,
    going: (old?.going ?? []).filter(g => S.time - g.t < 0.45),
  }
  if (old) { const left = old.sectors.filter(w => w.t0 < S.time && !P.sectors.some(s => s.id === w.id)).map(w => { const [from, to] = pieEnds(S, w); return { ...w, from, to } }); if (left.length) P.going.push({ t: S.time, sectors: left }) }
  P.vis.t = 1
  S.pie = P
  return P
}

/** Spin the arrow to an angle, some full turns on from where it is. It takes `dur` seconds. */
export function spinTo(S: Scene, to: number, dur = 2.6) {
  const A = S.pie?.arrow
  if (!A) return
  const now = ((arrowAt(S, A) % 360) + 360) % 360
  S.pie!.arrow = { from: now, to: now + 720 + ((to - now) % 360 + 360) % 360, t0: S.time, dur }
}
export const arrowAt = (S: Scene, A: NonNullable<Pie["arrow"]>) => A.from + (A.to - A.from) * (1 - (1 - clamp((S.time - A.t0) / A.dur, 0, 1)) ** 3)

interface Name { at: Vec; lines: string[] }
/** A name on two lines, broken at the space nearest its middle (never inside $maths$). */
function broken(t: string): string[] | null {
  let best = -1
  for (let i = 1; i < t.length; i++) if (t[i] === " " && (t.slice(0, i).match(/\$/g)?.length ?? 0) % 2 === 0 && (best < 0 || Math.abs(plainLen(t.slice(0, i)) - plainLen(t.slice(i))) < Math.abs(plainLen(t.slice(0, best)) - plainLen(t.slice(best))))) best = i
  return best < 0 ? null : [t.slice(0, best), t.slice(best + 1)]
}
/** How far from the centre a sector's angle is written: a wide one near it, a narrow one further out. */
const angleAt = (w: number, R: number, sz: number) => (w >= 90 ? sz * 2.5 : Math.min(R * 0.62, (sz * 1.35) / Math.max(0.2, Math.sin((w * Math.PI) / 360)) + sz * 0.4))
/** Where a sector's name goes, from the centre: in the sector, clear of its lines and its angle; else outside the pie by it. null: no room at this radius. */
function nameAt(s: PieSector, sz: number, R: number, W: number, H: number, rim: number, arrow = false): Name | null {
  const w = s.to - s.from, m = (((s.from + s.to) / 2) * Math.PI) / 180, dir: Vec = [Math.sin(m), -Math.cos(m)]
  const half = (ls: string[]): Vec => [Math.max(...ls.map(plainLen)) * sz * 0.27 + 2, sz * (ls.length > 1 ? 1.15 : 0.6)]
  const one = [s.name!], two = broken(s.name!)
  const ra = angleAt(w, R, sz), ang: Vec = [dir[0] * ra, dir[1] * ra], aw = plainLen(`$${s.tex ?? ""}$`) * sz * 0.27 + 2
  const clear = (p: Vec, h: Vec) => {
    if (s.tex && s.tex !== "\\," && Math.abs(p[0] - ang[0]) < h[0] + aw && Math.abs(p[1] - ang[1]) < h[1] + sz * 0.45) return false
    if (Math.abs(p[0]) < h[0] + 6 && Math.abs(p[1]) < h[1] + 6) return false
    for (const i of [-1, 0, 1]) for (const j of [-1, 1]) {
      const x = p[0] + i * h[0], y = p[1] + j * h[1], r = Math.hypot(x, y), t = ((Math.atan2(x, -y) * 180) / Math.PI - s.from + 720) % 360
      if (r > R - 4 || t > w || Math.sin((Math.min(t, w - t, 90) * Math.PI) / 180) * r < 2) return false
    }
    return true
  }
  for (const ls of two ? [one, two] : [one]) for (const k of [...(arrow ? [0.68, 0.72, 0.64] : s.tex ? [0.7] : w > 200 ? [0.5, 0.62] : [0.62, 0.7]), 0.66, 0.74, 0.58, 0.78, 0.54, 0.82, 0.5]) {
    const p: Vec = [dir[0] * k * R, dir[1] * k * R]
    if (clear(p, half(ls))) return { at: p, lines: ls }
  }
  // outside: by the middle of its rim, never off the board, and lifted clear of the circle
  const h = half(one), out = R + rim + 7, up = dir[1] <= 0.02 ? -1 : 1
  const x = clamp(dir[0] * out + dir[0] * h[0], h[0] - W / 2, W / 2 - h[0])
  for (let y = dir[1] * (out + h[1]); Math.abs(y) + h[1] <= H / 2; y += up * 2) if (Math.hypot(Math.max(0, Math.abs(x) - h[0]), Math.max(0, Math.abs(y) - h[1])) >= R + rim + 3) return { at: [x, y], lines: one }
  return null
}
/** The middle of the pie, its radius (the largest that leaves room for every name), and where the names go. */
export function pieGeom(S: Scene, P: Pie, box0: Rect, second = false) {
  // (two pies share the room, side by side, with their names under them)
  const half = (box0.x0 + box0.x1) / 2, box: Rect = P.titles ? { x0: second ? half + 6 : box0.x0, x1: second ? box0.x1 : half - 6, y0: box0.y0, y1: box0.y1 - (isCompact(S) ? 26 : 34) } : box0
  const compact = isCompact(S), W = box.x1 - box.x0, H = box.y1 - box.y0
  const rim = P.sectors.some(s => s.people) ? 14 : 0, most = Math.max(20, Math.min(compact ? 150 : 215, H / 2 - 8 - rim, W / 2 - 8 - rim))
  const sz = P.arrow ? clamp(most * 0.15, 14, 30) : compact ? (most < 62 ? 12.5 : 14) : 18, named = P.sectors.filter(s => s.name)
  let R = most, names: Record<string, Name> = {}
  for (let r = most; r > Math.max(24, most * 0.6); r -= 2) {
    const got = named.map(s => nameAt(s, sz, r, W, H, rim, !!P.arrow))
    if (got.every(Boolean)) { R = r; names = Object.fromEntries(got.map((q, i) => [named[i].id, q!])); break }
  }
  const c: Vec = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2]
  const at = (deg: number, r: number): Vec => { const t = (deg * Math.PI) / 180; return [c[0] + r * Math.sin(t), c[1] - r * Math.cos(t)] }
  return { c, R, sz, at, compact, names }
}
/** A sector's two lines now. */
export const pieEnds = (S: Scene, s: PieSector): [number, number] => [S.dl[`pi:a:${s.id}`] ?? s.from, S.dl[`pi:b:${s.id}`] ?? s.to]

export function pieStep(S: Scene, ez: (key: string, to: number, f?: number) => void) {
  const P = S.pie
  if (!P) { for (const k of Object.keys(S.dl)) if (k.startsWith("pi:")) delete S.dl[k]; return }
  for (const s of P.sectors) if (S.time >= s.t0) { ez(`pi:a:${s.id}`, s.from, 0.07); ez(`pi:b:${s.id}`, s.to, 0.07) }
  if (P.hand) ez("pi:hand", P.hand.at, S.drag?.kind === "pie" ? 0.4 : 0.1); else delete S.dl["pi:hand"]
}

const turnOf = (c: Vec, p: Vec) => ((Math.atan2(p[0] - c[0], c[1] - p[1]) * 180) / Math.PI + 360) % 360
/** Is a finger on the line that turns? */
export function pieDown(S: Scene, p: Vec, L: Layout, touch: boolean): boolean {
  const P = S.pie
  if (!P?.hand || P.vis.t < 0.5) return false
  const g = pieGeom(S, P, drawnBox(S, L, "pie")), e = g.at(P.hand.at, g.R), u: Vec = [e[0] - g.c[0], e[1] - g.c[1]]
  const t = clamp(((p[0] - g.c[0]) * u[0] + (p[1] - g.c[1]) * u[1]) / (g.R * g.R), 0.35, 1.15)
  return Math.hypot(p[0] - g.c[0] - u[0] * t, p[1] - g.c[1] - u[1] * t) < (touch ? 30 : 22)
}
export function pieMove(S: Scene, p: Vec) {
  const P = S.pie
  if (!P?.hand) return
  const H = P.hand, g = pieGeom(S, P, drawnBox(S, layout(S), "pie"))
  // (it follows the finger round, and never jumps across the top)
  let a = turnOf(g.c, p)
  while (a - H.at > 180) a -= 360
  while (a - H.at < -180) a += 360
  const v = clamp(Math.round(a / H.snap) * H.snap, H.lo, H.hi)
  if (v !== H.at) { H.at = v; P.onHand?.(S, v, false) }
}
export function pieUp(S: Scene) { const P = S.pie; if (P?.hand) P.onHand?.(S, P.hand.at, true) }
export function pieTap(S: Scene, p: Vec, L: Layout): boolean {
  const P = S.pie
  if (!P?.tap || !P.onTap || P.vis.t < 0.5) return false
  const g = pieGeom(S, P, drawnBox(S, L, "pie"))
  if (Math.hypot(p[0] - g.c[0], p[1] - g.c[1]) > g.R + 24) return false
  if (P.tap === "spin") { P.onTap(S, "spin"); return true }
  const a = turnOf(g.c, p), s = P.sectors.find(q => [a - 360, a, a + 360].some(v => v >= q.from && v < q.to))
  if (!s) return false
  P.onTap(S, s.id)
  return true
}
export const pieHeld = (S: Scene) => !!S.pie && S.pie.vis.t > 0.5 && (S.pie.tap || !!S.pie.hand)
export const pieNeed = (S: Scene) => (S.pie!.hand ? 230 : S.pie!.sectors.some(s => s.name || s.tex) ? 176 : 150)
/** For the tests: a sector to tap ("s:apple"), or the line to turn, through the places on the way ("h:120"). */
export function pieWant(S: Scene, L: Layout): { tap?: Vec; path?: Vec[] } | null {
  const P = S.pie
  if (!P?.want || P.vis.t < 0.5) return null
  const g = pieGeom(S, P, drawnBox(S, L, "pie")), v = P.want.slice(2)
  if (P.want === "spin") return { tap: g.at(200, g.R * 0.5) }
  if (P.want.startsWith("h:") && P.hand) { const a = P.hand.at, b = Number(v), n = 24; return { path: Array.from({ length: n + 1 }, (_, i) => g.at(a + ((b - a) * i) / n, g.R * 0.95)) } }
  const s = P.sectors.find(q => q.id === v)
  return s ? { tap: g.at((s.from + s.to) / 2, g.R * 0.6) } : null
}

/** How much of the pie the protractor covers: more of a small one, so its marks can be told apart. */
export const PRO = (R: number) => (R < 146 ? 0.86 : 0.72)
/** The degrees between its small marks, and how near the right angle a line has to be to be read as right on it. */
export const proMarks = (R: number) => { const r = R * PRO(R); return r > 105 ? 1 : r > 72 ? 2 : r > 55 ? 5 : 10 }
export const proTol = (S: Scene, L: Layout) => (S.pie ? Math.max(2, Math.min(5, proMarks(pieGeom(S, S.pie, drawnBox(S, L, "pie")).R) + 1)) : 2)

/** The names, the angles by the centre, and the protractor's numbers. */
export function pieLabels(S: Scene, L: Layout, out: Lab[]) {
  const P = S.pie
  if (!P || P.vis.v < 0.01) return
  const g = pieGeom(S, P, drawnBox(S, L, "pie")), op = P.vis.v
  P.titles?.forEach((t, i) => { const h = pieGeom(S, P, drawnBox(S, L, "pie"), i === 1); out.push({ key: `pit-${i}`, tex: t, col: CHALK, at: [h.c[0], h.c[1] + h.R + h.sz * 1.3], size: h.sz * 1.05, op, exact: true, phrase: true }) })
  for (const s of P.sectors) {
    const g = pieGeom(S, P, drawnBox(S, L, "pie"), s.second)
    const [a, b] = pieEnds(S, s), m = (a + b) / 2, w = b - a, e = op * clamp((S.time - s.t0 - 0.7) / 0.5, 0, 1)
    if (s.tex) out.push({ key: `pia-${s.id}-${s.tex}`, tex: s.tex, col: s.texCol ?? CHALK, at: g.at(m, angleAt(w, g.R, g.sz)), size: g.sz * 0.98, op: e, exact: true, fade: 0.4 })
    const n = s.name ? g.names[s.id] : null
    if (n) {
      // (in the sector's own middle as it opens and turns; away while the protractor lies over it)
      const r = Math.hypot(n.at[0], n.at[1]), under = P.pro && r < g.R && (m - P.pro.at + 720) % 360 < 180 ? 1 - clamp((S.time - P.pro.t0) / 0.6, 0, 1) : 1
      const q = r < g.R ? g.at(m, r) : ([g.c[0] + n.at[0], g.c[1] + n.at[1]] as Vec)
      n.lines.forEach((t, i) => out.push({ key: `pin-${s.id}-${i}`, tex: t, col: s.lit ? YELLOW : CHALK, at: [q[0], q[1] + (i - (n.lines.length - 1) / 2) * g.sz * 1.15], size: g.sz, op: e * under, exact: true, phrase: true }))
    }
  }
  if (P.pro) {
    const e = op * clamp((S.time - P.pro.t0) / 0.6, 0, 1), r = g.R * PRO(g.R), step = r > 105 ? 10 : r > 72 ? 20 : r > 55 ? 30 : 90
    for (let d = 0; d <= 180; d += step) out.push({ key: `pip-${P.pro.at}-${d}`, tex: String(d), col: "#b9b6ad", at: g.at(P.pro.at + d, r - (g.compact ? 15 : 17)), size: g.compact ? 10.5 : step === 10 ? 11 : 12.5, op: e, exact: true })
  }
}
