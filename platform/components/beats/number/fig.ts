/**
 * The figure piece of the number board: a shape from an exam question, drawn
 * as the paper draws it. Outlines with corners where the question puts them,
 * a part shaded, a part cut out of it, and a length beside each side.
 *
 * Points are in the shape's own units, y upwards (as on graph paper), so a
 * rectangle is [0, 0], [8, 0], [8, 5], [0, 5]. A side's length stands to the
 * right of its direction a → b: outside the shape when its corners go round
 * anticlockwise. A side with `arrow` is a length line with a head at each end.
 *
 * One part is lit at a time (`figLit`): an area ("card"), an area without
 * another ("card-hole"), or some of the sides. The light glides in and out.
 *
 * A part can be moved, and turned as it goes: by the board, or by the student,
 * who drags it to where it fits (`drag`). Let go near its place it settles
 * there; let go anywhere else it glides back.
 */

import { type Vec, type Rect, clamp, dist } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, isCompact, drawnBox, CHALK, YELLOW } from "./scene"

/** How far a part has gone from its own place, and how far it has turned about its middle (degrees, anticlockwise). */
export interface FMove { by: Vec; turn: number }
export interface FShape {
  id: string
  pts: Vec[]
  /** its shading's colour (none: an empty outline) */
  fill?: string
  /** it is cut out of the shape under it: nothing shows through */
  cut?: boolean
  /** a fold, or a place for something to go */
  dash?: boolean
  col?: string
  /** written in its middle */
  tex?: string
  texCol?: string
  move?: FMove
  /** the student drags it: where it fits, and where it waits until then (left out: its own place) */
  drag?: FMove & { rest?: FMove }
  t0: number
}
export interface FSide {
  id: string; a: Vec; b: Vec; tex: string; col?: string; arrow?: boolean; t0: number
  /** it belongs to this part: it goes as the part is moved away, and comes back with it */
  of?: string
}
export interface Fig {
  shapes: FShape[]
  sides: FSide[]
  x0: number; x1: number; y0: number; y1: number
  /** what is lit: an area ("card", or "card-hole" for the card without the hole) and sides */
  area: string | null
  lit: string[]
  col: string
  vis: Spring
  /** the figure that was here before, fading out where it was */
  was?: { F: Fig; t: number }
}
/** Seconds that takes. */
export const FIG_GONE = 0.4

/** Seconds the pen takes round a shape, and then its shading to come in. */
export const FIG_PEN = 1.4, FIG_FILL = 0.7
const HOME: FMove = { by: [0, 0], turn: 0 }

type Given<T> = Omit<T, "t0"> & { /** seconds until it starts (below 0: it is there already) */ at?: number }

/** Put a figure up. A part that is up already is not drawn again; a new one is. `view`: the room kept for it (left out: just round it), so that nothing shifts when a part moves. */
export function fig(S: Scene, o: { shapes: Given<FShape>[]; sides?: Given<FSide>[]; view?: [number, number, number, number] }): Fig {
  const up = S.fig && S.fig.vis.v > 0.01 ? S.fig : null
  // (another shape altogether is another figure: it comes up in a room of its own, and the one before it fades)
  const old = up && o.shapes.some(s => up.shapes.some(w => w.id === s.id)) ? up : null
  if (!old) for (const k of ["x0", "x1", "y0", "y1"]) delete S.dl[`fv:${k}`]
  const same = (p: Vec[], q: Vec[]) => p.length === q.length && p.every((v, i) => v[0] === q[i][0] && v[1] === q[i][1])
  const all = [...o.shapes.flatMap(s => s.pts), ...(o.sides ?? []).flatMap(s => [s.a, s.b])]
  const F: Fig = {
    shapes: o.shapes.map(({ at, ...s }) => ({ ...s, t0: old?.shapes.find(w => w.id === s.id && same(w.pts, s.pts))?.t0 ?? S.time + (at ?? 0.3) })),
    sides: (o.sides ?? []).map(({ at, ...s }) => ({ ...s, t0: old?.sides.find(w => w.id === s.id && w.tex === s.tex)?.t0 ?? S.time + (at ?? 0.3 + FIG_PEN) })),
    x0: o.view?.[0] ?? Math.min(...all.map(p => p[0])), x1: o.view?.[1] ?? Math.max(...all.map(p => p[0])),
    y0: o.view?.[2] ?? Math.min(...all.map(p => p[1])), y1: o.view?.[3] ?? Math.max(...all.map(p => p[1])),
    area: null, lit: [], col: YELLOW,
    vis: old ? old.vis : spring(),
    was: old ? old.was : up ? { F: { ...up, was: undefined }, t: S.time } : undefined,
  }
  F.vis.t = 1
  S.fig = F
  return F
}

/** Light one part of the figure (an area, some sides), or nothing. */
export function figLit(S: Scene, area: string | null, sides: string[] = [], col = YELLOW) {
  if (!S.fig) return
  S.fig.area = area
  S.fig.lit = sides
  S.fig.col = col
}

/** How many letters a length shows (its commands and colours left out). */
const letters = (tex: string) => tex.replace(/\\color\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+|[{}$^_]/g, "").length
const middle = (ps: Vec[]): Vec => [(Math.min(...ps.map(p => p[0])) + Math.max(...ps.map(p => p[0]))) / 2, (Math.min(...ps.map(p => p[1])) + Math.max(...ps.map(p => p[1]))) / 2]

/** Where a part is drawn now (its corners, in the figure's units): it glides from place to place. */
export function figPts(S: Scene, s: FShape): Vec[] {
  const x = S.dl[`fx:${s.id}`], y = S.dl[`fy:${s.id}`], a = S.dl[`fa:${s.id}`]
  const m: FMove = x === undefined ? s.move ?? HOME : { by: [x, y], turn: a }
  if (!m.by[0] && !m.by[1] && !m.turn) return s.pts
  const c = middle(s.pts), t = (m.turn * Math.PI) / 180, cos = Math.cos(t), sin = Math.sin(t)
  return s.pts.map(p => { const u = p[0] - c[0], v = p[1] - c[1]; return [c[0] + u * cos - v * sin + m.by[0], c[1] + u * sin + v * cos + m.by[1]] })
}

/** Where the figure is drawn: as big as fits with the lengths beside it (the room kept for it glides to a new one). */
export function figGeom(S: Scene, F0: Fig, box: Rect) {
  const F = F0 !== S.fig ? F0 : { ...F0, x0: S.dl["fv:x0"] ?? F0.x0, x1: S.dl["fv:x1"] ?? F0.x1, y0: S.dl["fv:y0"] ?? F0.y0, y1: S.dl["fv:y1"] ?? F0.y1 }
  const compact = isCompact(S)
  const sz = compact ? 17 : 22, gap = compact ? 5 : 8
  const W = box.x1 - box.x0, H = box.y1 - box.y0
  const pad = { l: 6, r: 6, t: 6, b: 6 }
  let u = 1, X0 = 0, Y0 = 0
  const lay = () => {
    u = Math.max(0.01, Math.min((W - pad.l - pad.r) / (F.x1 - F.x0 || 1), (H - pad.t - pad.b) / (F.y1 - F.y0 || 1)))
    X0 = box.x0 + pad.l + (W - pad.l - pad.r - u * (F.x1 - F.x0)) / 2
    Y0 = box.y0 + pad.t + (H - pad.t - pad.b - u * (F.y1 - F.y0)) / 2
  }
  const P = (p: Vec): Vec => [X0 + (p[0] - F.x0) * u, Y0 + (F.y1 - p[1]) * u]
  /** a length's place, and half its width and height */
  const place = (s: Pick<FSide, "a" | "b" | "tex">) => {
    const a = P(s.a), b = P(s.b)
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1
    const n: Vec = [-dy / d, dx / d]
    const hw = letters(s.tex) * sz * 0.29 + 3, hh = sz * 0.62
    const off = Math.abs(n[0]) * hw + Math.abs(n[1]) * hh + gap
    return { at: [(a[0] + b[0]) / 2 + n[0] * off, (a[1] + b[1]) / 2 + n[1] * off] as Vec, hw, hh }
  }
  // the lengths that stand outside take room from the shape: two passes settle it
  for (let k = 0; k < 3; k++) {
    lay()
    const a = P([F.x0, F.y1]), b = P([F.x1, F.y0])
    let l = 6, r = 6, t = 6, bt = 6
    for (const s of F.sides) {
      const q = place(s)
      l = Math.max(l, a[0] - (q.at[0] - q.hw) + 4); r = Math.max(r, q.at[0] + q.hw - b[0] + 4)
      t = Math.max(t, a[1] - (q.at[1] - q.hh) + 4); bt = Math.max(bt, q.at[1] + q.hh - b[1] + 4)
    }
    pad.l = Math.min(l, W * 0.3); pad.r = Math.min(r, W * 0.3); pad.t = Math.min(t, H * 0.3); pad.b = Math.min(bt, H * 0.3)
  }
  lay()
  return { sz, u, P, place }
}

/** Ease what is lit and what moves (called each frame): the light glides from one part to the next, and so does a part to its place. */
export function figStep(S: Scene, ez: (key: string, to: number, f?: number) => void) {
  const F = S.fig, mine = (k: string) => /^f[gsxyav]:/.test(k)
  if (!F) { for (const k of Object.keys(S.dl)) if (mine(k)) delete S.dl[k]; return }
  for (const k of ["x0", "x1", "y0", "y1"] as const) ez(`fv:${k}`, F[k], 0.09)
  if (F.area && S.dl[`fg:${F.area}`] === undefined) S.dl[`fg:${F.area}`] = 0
  for (const s of F.lit) if (S.dl[`fs:${s}`] === undefined) S.dl[`fs:${s}`] = 0
  for (const k of Object.keys(S.dl)) {
    if (k.startsWith("fg:")) ez(k, k === `fg:${F.area}` ? 1 : 0, 0.07)
    else if (k.startsWith("fs:")) ez(k, F.lit.includes(k.slice(3)) ? 1 : 0, 0.07)
    else if (/^f[xya]:/.test(k) && !F.shapes.some(s => s.id === k.slice(3))) delete S.dl[k]
  }
  const held = S.drag?.kind === "fig" ? S.drag.id : null
  for (const s of F.shapes) {
    if (!s.move && !s.drag && S.dl[`fx:${s.id}`] === undefined) continue
    const m = s.move ?? HOME, f = held === s.id ? 0.4 : 0.09
    // (a part starts from its own place, so its first move is seen)
    if (S.dl[`fx:${s.id}`] === undefined) { S.dl[`fx:${s.id}`] = 0; S.dl[`fy:${s.id}`] = 0; S.dl[`fa:${s.id}`] = 0 }
    ez(`fx:${s.id}`, m.by[0], f); ez(`fy:${s.id}`, m.by[1], f); ez(`fa:${s.id}`, m.turn, f)
  }
}

// ── dragging a part ──────────────────────────────────────────────────────

const inside = (p: Vec, ps: Vec[]) => { let on = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) { const [xi, yi] = ps[i], [xj, yj] = ps[j]; if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) on = !on } return on }
/** The part under a finger that can be dragged. */
export function figDown(S: Scene, p: Vec, L: Layout, touch: boolean): string | null {
  const F = S.fig
  if (!F || F.vis.t < 0.5) return null
  const g = figGeom(S, F, drawnBox(S, L, "fig"))
  const hit = F.shapes.find(s => { if (!s.drag) return false; const ps = figPts(S, s).map(g.P); return inside(p, ps) || dist(p, middle(ps)) < (touch ? 40 : 28) })
  return hit?.id ?? null
}
/** The part goes where the finger does, and turns on the way: all the way round by the time it is where it fits. */
export function figMove(S: Scene, id: string, was: Vec, by: Vec, L: Layout) {
  const F = S.fig, s = F?.shapes.find(x => x.id === id)
  if (!F || !s?.drag) return
  const { u } = figGeom(S, F, drawnBox(S, L, "fig")), to = s.drag.by, d2 = to[0] ** 2 + to[1] ** 2 || 1
  const at: Vec = [was[0] + by[0] / u, was[1] - by[1] / u]
  s.move = { by: at, turn: s.drag.turn * clamp((at[0] * to[0] + at[1] * to[1]) / d2, 0, 1) }
}
/** Let go: near enough to where it fits, it settles there. */
export function figUp(S: Scene, id: string) {
  const s = S.fig?.shapes.find(x => x.id === id)
  if (!s?.drag) return
  const to = s.drag, d = Math.hypot(to.by[0], to.by[1]), at = s.move?.by ?? [0, 0]
  const fits = Math.hypot(at[0] - to.by[0], at[1] - to.by[1]) < 0.42 * d
  s.move = fits ? { by: to.by, turn: to.turn } : to.rest ?? HOME
  if (fits) s.drag = undefined
  S.onFigDrop?.(S, id, fits)
}
/** For the tests: the middle of a part that can be dragged, and where to take it. */
export function figDrag(S: Scene, L: Layout): { id: string; from: Vec; to: Vec } | null {
  const F = S.fig, s = F?.shapes.find(x => x.drag)
  if (!F || !s?.drag) return null
  const g = figGeom(S, F, drawnBox(S, L, "fig")), c = middle(s.pts)
  return { id: s.id, from: g.P(c), to: g.P([c[0] + s.drag.by[0], c[1] + s.drag.by[1]]) }
}

/** How near a part is to where it waits (1: there; 0: carried off). */
function figNear(S: Scene, F: Fig, id: string): number {
  const s = F.shapes.find(x => x.id === id), x = S.dl[`fx:${id}`], y = S.dl[`fy:${id}`]
  if (!s || x === undefined) return 1
  const rest = s.drag?.rest?.by ?? s.move?.by ?? HOME.by
  return 1 - clamp((Math.hypot(x - rest[0], y - rest[1]) - 0.15) / 0.5, 0, 1)
}

/** The lengths beside the sides, and what is written in the parts. */
export function figLabels(S: Scene, L: Layout, out: Lab[]) {
  const F = S.fig
  if (!F || F.vis.v < 0.01) return
  const g = figGeom(S, F, drawnBox(S, L, "fig"))
  for (const s of F.shapes) if (s.tex) out.push({ key: `fig-in-${s.id}-${s.tex}`, tex: s.tex, col: s.texCol ?? s.fill ?? CHALK, at: g.P(middle(figPts(S, s))), size: g.sz * 1.1, op: F.vis.v * clamp((S.time - s.t0 - FIG_PEN + 0.2) / 0.5, 0, 1), exact: true, ghost: true })
  for (const s of F.sides) {
    const e = clamp((S.time - s.t0) / 0.5, 0, 1) * (s.of ? figNear(S, F, s.of) : 1), lit = S.dl[`fs:${s.id}`] ?? 0
    out.push({ key: `fig-${s.id}-${s.tex}`, tex: s.tex, col: s.col ?? CHALK, at: g.place(s).at, size: g.sz * (1 + 0.16 * lit), op: F.vis.v * e, exact: true, ghost: true })
  }
}
