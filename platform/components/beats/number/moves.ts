/**
 * The moves piece of the number board (Unit 7): shapes on the coordinate
 * plane, and the things a student's hand does to them.
 *
 * Every paper since 2021 says "You may use tracing paper", so that is the
 * tool here. The shape is traced onto a sheet, and the sheet is slid
 * (a translation), folded over along the mirror line (a reflection) or turned
 * about a pin (a rotation). Tracing paper can't change the size of a shape, so
 * an enlargement is light instead: a lamp at the centre, and each corner
 * pulled along its own ray (through the lamp and out the other side when the
 * scale factor is negative).
 *
 * A sheet can also lie loose ("free"): it is slid by the paper itself, turned
 * by one corner and turned over by one edge, all with the same hand. What it
 * took to make it fit says which transformation it is.
 *
 * The hand can also hold an arrow (a vector): by its tip, which stretches it
 * ("tip"), by the whole of it, which slides it ("slide"), or along its own line,
 * which makes it so many times as long ("grow"). Or it draws one from nothing.
 * And on a diagram, whose lines are roads, a finger goes along them from one
 * point to another (routes.ts).
 *
 * The sheet follows the finger and clicks into place, and it glides there: it
 * never jumps. What a beat leaves out fades where it was. Everything is in the
 * plane's own units, drawn over S.graph (graph.ts), y upwards; a turn is
 * measured anticlockwise, so 90° clockwise is −90.
 */

import { type Vec, clamp } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, smooth, isCompact, drawnBox, BLUE, PINK, YELLOW, CHALK } from "./scene"
import { type GGeom, graphGeom, ptById, viewOf } from "./graph"
import { type Road, type RoadSpec, legsOf, roadDown, roadLine, roadMove, roadOf, roadStep, roadUp, roadWant } from "./routes"

// ── the four transformations ─────────────────────────────────────────────

export type Line2 = [Vec, Vec]
export type Motion =
  | { k: "slide"; v: Vec }
  | { k: "turn"; c: Vec; deg: number }
  | { k: "flip"; m: Line2 }
  | { k: "grow"; c: Vec; f: number }

const rad = (deg: number) => (deg * Math.PI) / 180
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]]
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]]
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k]
const len = (a: Vec) => Math.hypot(a[0], a[1])
const lerp = (a: number, b: number, e: number) => a + (b - a) * e
const tidy = (v: number) => { const r = Math.round(v * 1e6) / 1e6; return Object.is(r, -0) ? 0 : r }
export const turnBy = (p: Vec, c: Vec, deg: number): Vec => { const [x, y] = sub(p, c), a = rad(deg), k = Math.cos(a), s = Math.sin(a); return [c[0] + x * k - y * s, c[1] + x * s + y * k] }
/** A mirror as a point on it, the way along it, and the way straight out of it (to its left). */
export const axisOf = (m: Line2) => { const d = sub(m[1], m[0]), l = len(d) || 1, u: Vec = [d[0] / l, d[1] / l]; return { a: m[0], u, n: [-u[1], u[0]] as Vec } }
/** How far out of the mirror a point is (with a sign for the side it is on). */
export const outOf = (m: Line2, p: Vec) => { const { a, n } = axisOf(m), q = sub(p, a); return q[0] * n[0] + q[1] * n[1] }
export const flipOver = (p: Vec, m: Line2): Vec => { const { n } = axisOf(m), d = outOf(m, p); return [p[0] - 2 * d * n[0], p[1] - 2 * d * n[1]] }
/** Where a transformation takes a point. */
export function goes(M: Motion, p: Vec): Vec {
  const q = M.k === "slide" ? add(p, M.v) : M.k === "turn" ? turnBy(p, M.c, M.deg) : M.k === "flip" ? flipOver(p, M.m) : add(M.c, mul(sub(p, M.c), M.f))
  return [tidy(q[0]), tidy(q[1])]
}
export const allGo = (M: Motion, pts: Vec[]) => pts.map(p => goes(M, p))
const near = (a: Vec, b: Vec, e = 1e-4) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e
/** The same shape in the same place, whichever corner it starts from. */
export const samePlace = (a: Vec[], b: Vec[]) => a.length === b.length && a.every(p => b.some(q => near(p, q))) && b.every(p => a.some(q => near(p, q)))
export const middle = (ps: Vec[]): Vec => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]
/** The middle of the shape itself (an L's corners are not evenly spread). */
export function heart(ps: Vec[]): Vec {
  let A = 0, x = 0, y = 0
  ps.forEach((p, i) => { const q = ps[(i + 1) % ps.length], k = p[0] * q[1] - q[0] * p[1]; A += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k })
  return Math.abs(A) < 1e-9 ? middle(ps) : [x / (3 * A), y / (3 * A)]
}

// ── what is on the plane ─────────────────────────────────────────────────

export interface MShape {
  id: string
  pts: Vec[]
  col?: string
  /** its letter, in its middle */
  name?: string
  nameAt?: Vec
  /** the names of its corners, written outside them */
  corners?: (string | null)[]
  dash?: boolean
  fill?: number
  /** how strongly it is drawn (else 1) */
  op?: number
  /** its edge glows: look at it */
  lit?: boolean
  /** corners to look at (ringed), in yellow unless `ringCol` says */
  ring?: number[]
  ringCol?: string
  /** it is left by the tracing paper: it comes all at once, with a soft flash, not drawn by a pen */
  print?: boolean
  /** its corners marked with dots */
  dots?: boolean
  /** drawn as a line, not closed */
  open?: boolean
  /** which of its edges are lit */
  edges?: number[]
  /** it is the image of this shape in the mirror, wherever the mirror is pulled */
  flip?: string
  /** it is where this shape would land, turned this much about the pin, wherever the pin is pulled */
  spin?: { of: string; deg: number }
  /** it is the enlargement of this shape from the lamp, wherever the lamp is pulled */
  grown?: { of: string; f: number }
  /** its corners are these points of the plane (by id): a corner that is dragged takes the shape along */
  by?: string[]
}
/** A vector: an arrow from a to b (places, or points of the plane by id, which it follows). */
export interface MArrow {
  id: string
  a: Vec | string; b: Vec | string
  col?: string
  /** its name, on this side of it (1: to the left of the way it goes) */
  tex?: string
  side?: 1 | -1
  dash?: boolean
  w?: number
  lit?: boolean
  op?: number
  /** the head goes in the middle of it (a road of a diagram), or this far along it, and not at its end. Its name goes there too. */
  mid?: boolean | number
  /** its name goes this far along it (else beside its middle, or its head) */
  texAt?: number
  /** no head: a plain line */
  plain?: boolean
  /** pixels it is moved over to its left, so two arrows on one line can both be seen */
  off?: number
  /** it is cut into this many equal parts: a small mark across it at each cut */
  parts?: number
}
/** The way a corner travels round the pin. */
export interface MArc { id: string; c: Vec; from: Vec; deg: number; col?: string; lit?: boolean; tex?: string; r?: number }
/** A ray of light from the lamp through a corner and on (to `to` times as far; below 0 it goes back through the lamp). */
export interface MRay { id: string; c: Vec; /** it starts at the lamp as it is now, wherever it is pulled */ live?: boolean; thru: Vec; to: number; col?: string; lit?: boolean; /** a small mark at 1, 2, 3 times as far */ count?: boolean; dash?: boolean; w?: number }
/** From a corner to its image, straight through the mirror: both halves are marked the same length. */
export interface MTie { id: string; a: Vec; b: Vec; col?: string; lit?: boolean; /** marked: equal halves, and the right angle */ marks?: boolean; /** how far each half is, written beside it */ tex?: string; /** b is the image of a in the mirror, wherever the mirror is pulled, and each half has its number of squares when the mirror rests */ flip?: boolean; /** it starts at this point of the plane, wherever it is dragged */ by?: string }
/** Words or a number at a place, pushed this many letters' height to the right and up. */
export interface MTag { id: string; p: Vec; tex: string; col?: string; by?: Vec; phrase?: boolean; size?: number }

type Timing = { /** seconds until it comes */ at?: number; /** seconds it takes to be drawn */ dur?: number }
interface R { t0: number; dur: number }
type ShapeR = MShape & R & { from: Vec[]; m0: number }
type ArrowR = MArrow & R
type ArcR = MArc & R
type RayR = MRay & R
type TieR = MTie & R
type TagR = MTag & R
interface Gone { t: number; shapes: ShapeR[]; arrows: ArrowR[]; arcs: ArcR[]; rays: RayR[]; ties: TieR[]; tags: TagR[] }

/** How a loose sheet lies: slid this far, turned this much, and turned over or not. */
export interface Loose { v: Vec; n: number; over: number }
/** What the hand holds: the traced sheet (or the light), how far it has got, and what is drawn as it goes. */
export interface Tool {
  k: "slide" | "turn" | "fold" | "grow" | "free" | "tip"
  /** a loose sheet: is it turned over (0 or 1, and between while it is turned)? */
  over: number
  /** a loose sheet: what the hand can do with it (it always slides) */
  can: ("turn" | "over")[]
  /** the shape it is traced from */
  pts: Vec[]
  /** the pin, or the lamp */
  c: Vec
  /** the mirror */
  m: Line2
  /** where it is going: how far slid; or degrees turned, how far folded over (0 to 1), how many times as big */
  v: Vec
  n: number
  open: boolean
  /** a turn clicks in at each of these degrees, an enlargement at each of these steps */
  snap: number
  lo: number; hi: number
  /** the sheet of tracing paper is drawn (an enlargement has none) */
  sheet: boolean
  /** the traced copy's colour */
  col: string
  /** the way each corner has come is drawn (all of them, or only this corner's) */
  trail: boolean | number
  /** a slide: the step this corner makes, across and up, with its numbers when it rests */
  step: number | null
  /** its reading written beside it once it rests (90°, × 2) */
  tell: boolean
  /** (for the tests, and the hints) where it should end up */
  want: Vec | number | Loose | null
  /** the shape is drawn on the paper with a pen, once the paper is down */
  trace: boolean
  /** it is not a shape but the way to a point: across from the pin (blue), then up or down (pink), with the number of squares of each */
  way: boolean
  /** an arrow drawn on the paper from the pin, straight up: it shows how far the paper has turned. When its drawing starts */
  hand: number | null
  /** it is an arrow (pts: where it starts, where it ends), not a shape on a sheet */
  arrow: boolean
  /** the arrow's own run (blue) and rise (pink) are drawn, with their numbers when it rests */
  arm: boolean
  /** the arrow's name, beside it (with how many times as long, when it is stretched) */
  name: string | null
  side: 1 | -1 | "up" | null
  /** "tip": the student draws the arrow: it starts where the finger goes down (or at a first tap, and ends at a second) */
  draw: boolean
  from: Vec | null
  /** it moves by itself, to show something */
  auto: { t0: number; dur: number; v0: Vec; n0: number; o0: number; then?: (S: Scene) => void } | null
  /** moved by the student; `done`: let go, and where it clicked in */
  onMove?: (S: Scene, done: boolean) => void
  t0: number
}
/** A pin (or a lamp) on the plane, and a mirror: the student may be able to move them. */
export interface MPin { at: Vec; kind: "pin" | "lamp" | "pencil"; /** a clock's face round it, this big: its hand turns with the paper, or goes round by itself (degrees, over so many seconds) */ clock?: { r: number; to?: number; dur?: number; t0: number }; /** the way a pencil leans (degrees from straight up), so it doesn't cover the shapes */ lean?: number; drag: boolean; want: Vec | null; name?: string; onDrop?: (S: Scene, at: Vec, done: boolean) => void; t0: number }
export interface MMirror { m: Line2; col: string; name?: string; drag: ((p: Vec) => Line2) | null; want: Vec | null; glow: boolean; dash: boolean; onDrop?: (S: Scene, m: Line2, done: boolean) => void; t0: number; dur: number }

export interface Moves {
  shapes: ShapeR[]; arrows: ArrowR[]; arcs: ArcR[]; rays: RayR[]; ties: TieR[]; tags: TagR[]
  tool: Tool | null
  /** the way a finger takes along the lines of a diagram */
  road: Road | null
  pin: MPin | null
  mirror: MMirror | null
  /** the shapes that can be tapped, and what a test taps */
  tap: string[] | null
  tapWant?: string
  onTap?: (S: Scene, id: string) => void
  vis: Spring
  going: Gone[]
  /** the tool, pin and mirror that were up before, fading */
  oldTool: { T: Tool; t: number; pose: number[] } | null
  oldRoad: { line: Vec[]; t: number } | null
  oldPin: { P: MPin; t: number } | null
  oldMirror: { M: MMirror; t: number } | null
}
export interface MovesSpec {
  shapes?: (MShape & Timing)[]; arrows?: (MArrow & Timing)[]; arcs?: (MArc & Timing)[]; rays?: (MRay & Timing)[]; ties?: (MTie & Timing)[]; tags?: (MTag & Timing)[]
  tool?: { k: Tool["k"]; pts: Vec[]; c?: Vec; m?: Line2; v?: Vec; n?: number; open?: boolean; snap?: number; lo?: number; hi?: number; sheet?: boolean; col?: string; trail?: boolean | number; step?: number; tell?: boolean; trace?: boolean; way?: boolean; /** seconds until the arrow on the paper is drawn */ hand?: number; want?: Vec | number | Loose; can?: Tool["can"]; over?: number; arrow?: boolean; arm?: boolean; name?: string; side?: 1 | -1 | "up"; draw?: boolean; onMove?: Tool["onMove"]; at?: number }
  road?: RoadSpec
  pin?: { at: Vec; kind?: MPin["kind"]; clock?: { r: number; to?: number; dur?: number; wait?: number }; drag?: boolean; want?: Vec; name?: string; onDrop?: MPin["onDrop"]; wait?: number }
  mirror?: { m: Line2; col?: string; name?: string; drag?: (p: Vec) => Line2; want?: Vec; glow?: boolean; dash?: boolean; onDrop?: MMirror["onDrop"]; wait?: number; dur?: number }
  tap?: string[]; tapWant?: string; onTap?: Moves["onTap"]
}
/** Seconds what is taken off takes to fade. */
export const MGONE = 0.45

const sameVec = (a: Vec | string, b: Vec | string) => (typeof a === "string" || typeof b === "string" ? a === b : near(a, b))
/** the tool that is already up is the same one while it does the same thing to the same shape from the same place */
const sameTool = (a: Tool, b: { k: Tool["k"]; pts: Vec[]; c: Vec; m: Line2 }) => a.k === b.k && samePlace(a.pts, b.pts) && (a.k === "slide" || (a.k === "fold" ? near(a.m[0], b.m[0]) && near(a.m[1], b.m[1]) : near(a.c, b.c)))
const rest = (k: Tool["k"]) => (k === "grow" ? 1 : 0)

/** Put shapes, a tool, a pin or a mirror on the plane. What is up already keeps its place in time; a shape given new corners glides to them. */
export function moves(S: Scene, o: MovesSpec): Moves {
  const old = S.moves && S.moves.vis.v > 0.01 ? S.moves : null, T = S.time
  const timed = <X extends { id: string }>(xs: (X & Timing)[] | undefined, was: (X & R)[] | undefined, same: (a: X, b: X) => boolean, dur: number): (X & R)[] =>
    (xs ?? []).map(x => { const w = was?.find(q => q.id === x.id && same(q, x)); return { ...x, t0: w ? w.t0 : T + (x.at ?? 0.25), dur: x.dur ?? dur } })
  const shapes = (o.shapes ?? []).map((s): ShapeR => {
    const w = old?.shapes.find(q => q.id === s.id && q.pts.length === s.pts.length)
    if (!w) return { ...s, t0: T + (s.at ?? 0.25), dur: s.dur ?? (s.print ? 0.5 : 1.2), from: s.pts, m0: -99 }
    const still = w.pts.every((p, i) => near(p, s.pts[i]))
    return { ...s, t0: w.t0, dur: w.dur, ...(still ? { from: w.from, m0: w.m0 } : { from: shapeAt(S, w), m0: T + (s.at ?? 0) }) }
  })
  const arrows = timed<MArrow>(o.arrows, old?.arrows, (a, b) => sameVec(a.a, b.a) && sameVec(a.b, b.b), 1.1)
  const arcs = timed<MArc>(o.arcs, old?.arcs, (a, b) => near(a.c, b.c) && near(a.from, b.from) && a.deg === b.deg, 1.4)
  const rays = timed<MRay>(o.rays, old?.rays, (a, b) => near(a.c, b.c) && near(a.thru, b.thru) && a.to === b.to, 1.3)
  const ties = timed<MTie>(o.ties, old?.ties, (a, b) => near(a.a, b.a) && near(a.b, b.b), 1.2)
  const tags = timed<MTag>(o.tags, old?.tags, () => true, 0.5)
  const going = (old?.going ?? []).filter(g => T - g.t < MGONE)
  if (old) {
    const left = <X extends { id: string; t0: number }>(was: X[], now: { id: string; t0: number }[]) => was.filter(x => T > x.t0 && !now.some(q => q.id === x.id && q.t0 === x.t0))
    const g: Gone = { t: T, shapes: left(old.shapes, shapes).map(s => ({ ...s, pts: shapeAt(S, s), from: shapeAt(S, s), m0: -99 })), arrows: left(old.arrows, arrows), arcs: left(old.arcs, arcs), rays: left(old.rays, rays), ties: left(old.ties, ties), tags: left(old.tags, tags) }
    if (g.shapes.length + g.arrows.length + g.arcs.length + g.rays.length + g.ties.length + g.tags.length) going.push(g)
  }
  const q = o.tool
  let tool: Tool | null = null
  if (q) {
    const arrow = q.arrow ?? q.k === "tip"
    const c = q.c ?? (q.k === "free" ? hub(q.pts) : arrow ? q.pts[0] : [0, 0]), m: Line2 = q.m ?? [[0, 0], [0, 1]], was = old?.tool && sameTool(old.tool, { k: q.k, pts: q.pts, c, m }) ? old.tool : null
    tool = {
      // (an arrow that starts as a dot has both ends in one place: two ends all the same)
      k: q.k, pts: q.k === "tip" ? q.pts.map((p): Vec => [p[0], p[1]]) : q.pts, c, m, v: q.v ?? was?.v ?? (q.k === "tip" ? sub(q.pts[1], q.pts[0]) : [0, 0]), n: q.n ?? was?.n ?? rest(q.k), over: q.over ?? was?.over ?? 0, can: q.can ?? ["turn", "over"], open: q.open ?? true, snap: q.snap ?? (q.k === "grow" ? 0.5 : 90), lo: q.lo ?? (q.k === "grow" ? (arrow ? -3 : 0.5) : q.k === "free" ? -3600 : -360), hi: q.hi ?? (q.k === "grow" ? 3 : q.k === "free" ? 3600 : 360),
      arrow, arm: q.arm ?? false, name: q.name ?? null, side: q.side ?? null, draw: q.draw ?? false, from: null, sheet: q.sheet ?? (q.k !== "grow" && !arrow), col: q.col ?? YELLOW, trail: q.trail ?? false, step: q.step ?? null, tell: q.tell ?? false, trace: q.trace ?? was?.trace ?? false, way: q.way ?? was?.way ?? false, hand: was?.hand ?? (q.hand === undefined ? null : T + q.hand), want: q.want ?? null, auto: null, onMove: q.onMove, t0: was ? was.t0 : T + (q.at ?? 0.3),
    }
    if (!was) { S.dl["mv:x"] = tool.v[0]; S.dl["mv:y"] = tool.v[1]; S.dl["mv:n"] = tool.n; S.dl["mv:o"] = tool.over; S.dl["mv:gt"] = tool.can.includes("turn") ? 1 : 0; S.dl["mv:go"] = tool.can.includes("over") ? 1 : 0 }
  }
  // (the way that is up already stays, when it is the same one)
  const wasLong = S.dl["mv:road"] ?? 0
  const same = !!o.road && !!old?.road && !!o.road.path && o.road.path.join() === old.road.path.join(), road = o.road ? roadOf(o.road, same ? old!.road!.t0 : T) : null
  if (road && !same) S.dl["mv:road"] = road.path.slice(1).reduce((l, n, i) => l + len(sub(road.at[n], road.at[road.path[i]])), 0)
  const pin: MPin | null = o.pin ? { at: o.pin.at, kind: o.pin.kind ?? "pin", clock: o.pin.clock ? { r: o.pin.clock.r, to: o.pin.clock.to, dur: o.pin.clock.dur, t0: old?.pin?.clock && old.pin.clock.to === o.pin.clock.to ? old.pin.clock.t0 : T + (o.pin.clock.wait ?? 0.8) } : undefined, drag: !!o.pin.drag, want: o.pin.want ?? null, name: o.pin.name, onDrop: o.pin.onDrop, t0: old?.pin && old.pin.kind === (o.pin.kind ?? "pin") ? old.pin.t0 : T + (o.pin.wait ?? 0.3) } : null
  if (pin && !old?.pin) { S.dl["mv:cx"] = pin.at[0]; S.dl["mv:cy"] = pin.at[1] }
  const om = o.mirror
  const mirror: MMirror | null = om ? {
    m: om.m, col: om.col ?? CHALK, name: om.name, drag: om.drag ?? null, want: om.want ?? null, glow: !!om.glow, dash: om.dash ?? true, onDrop: om.onDrop,
    t0: old?.mirror && (om.drag || old.mirror.drag || (near(old.mirror.m[0], om.m[0]) && near(old.mirror.m[1], om.m[1]))) ? old.mirror.t0 : T + (om.wait ?? 0.3), dur: om.dur ?? 1.2,
  } : null
  if (mirror && !(old?.mirror && mirror.t0 === old.mirror.t0)) mirror.m.forEach((p, i) => { S.dl[`mv:m${i}x`] = p[0]; S.dl[`mv:m${i}y`] = p[1] })
  const M: Moves = {
    shapes, arrows, arcs, rays, ties, tags, tool, road, pin, mirror, tap: o.tap ?? null, tapWant: o.tapWant, onTap: o.onTap,
    vis: old ? old.vis : spring(), going,
    oldTool: old?.tool && !(tool && tool.t0 === old.tool.t0) && T > old.tool.t0 ? { T: old.tool, t: T, pose: poseNow(S, old.tool) } : old?.oldTool ?? null,
    oldRoad: old?.road && !same ? { line: roadLine0(S, old.road, wasLong), t: T } : old?.oldRoad ?? null,
    oldPin: old?.pin && !pin ? { P: { ...old.pin, at: pinAt(S, old) }, t: T } : old?.oldPin ?? null,
    oldMirror: old?.mirror && !(mirror && mirror.t0 === old.mirror.t0) ? { M: { ...old.mirror, m: mirrorAt(S, old) }, t: T } : old?.oldMirror ?? null,
  }
  M.vis.t = 1
  if (pin) pin.lean = old?.pin && near(old.pin.at, pin.at) && old.pin.kind === pin.kind ? old.pin.lean ?? leanOf(M, pin.at) : leanOf(M, pin.at)
  S.moves = M
  return M
}
/** Which way a pencil held here leans: the way it covers least of the shapes (from the right hand if it can). */
export function leanOf(M: Moves, at: Vec): number {
  const all = M.shapes.map(s => s.pts), hits = (deg: number) => {
    let n = 0
    for (let t = 0.4; t < 2.8; t += 0.2) { const q: Vec = [at[0] + Math.sin(rad(deg)) * t, at[1] + Math.cos(rad(deg)) * t]; n += all.filter(ps => (ps.length > 2 && inPoly(q, ps)) || ps.some(p => len(sub(p, q)) < 0.3)).length }
    return n
  }
  return [148, 32, -32, -148].map((d, i) => ({ d, n: hits(d) + i * 0.1 })).sort((a, b) => a.n - b.n)[0].d
}

/** Add to what is up (or put another in the place of one with the same id), keeping the rest as it is. */
export function also(S: Scene, o: Pick<MovesSpec, "shapes" | "arrows" | "arcs" | "rays" | "ties" | "tags">) {
  const M = S.moves
  if (!M) return
  const T = S.time
  const put = <X extends { id: string }>(list: (X & R)[], xs: (X & Timing)[] | undefined, dur: number) => { for (const x of xs ?? []) { const i = list.findIndex(q => q.id === x.id), y = { ...x, t0: T + (x.at ?? 0), dur: x.dur ?? dur }; if (i >= 0) list[i] = { ...y, t0: list[i].t0 }; else list.push(y) } }
  for (const s of o.shapes ?? []) {
    const i = M.shapes.findIndex(q => q.id === s.id), w = M.shapes[i]
    if (!w) M.shapes.push({ ...s, t0: T + (s.at ?? 0), dur: s.dur ?? (s.print ? 0.5 : 1.2), from: s.pts, m0: -99 })
    else M.shapes[i] = { ...s, t0: w.t0, dur: w.dur, ...(w.pts.length === s.pts.length && w.pts.every((p, k) => near(p, s.pts[k])) ? { from: w.from, m0: w.m0 } : { from: shapeAt(S, w), m0: T + (s.at ?? 0) }) }
  }
  put<MArrow>(M.arrows, o.arrows, 1.1); put<MArc>(M.arcs, o.arcs, 1.4); put<MRay>(M.rays, o.rays, 1.3); put<MTie>(M.ties, o.ties, 1.2); put<MTag>(M.tags, o.tags, 0.5)
}
/** Take these off again: they fade where they are. */
export function drop(S: Scene, ...ids: string[]) {
  const M = S.moves
  if (!M) return
  const cut = <X extends { id: string }>(xs: X[]) => xs.filter(x => ids.some(id => (id.endsWith("*") ? x.id.startsWith(id.slice(0, -1)) : x.id === id)))
  const g: Gone = { t: S.time, shapes: cut(M.shapes).map(s => ({ ...s, pts: shapeAt(S, s), from: shapeAt(S, s), m0: -99 })), arrows: cut(M.arrows), arcs: cut(M.arcs), rays: cut(M.rays), ties: cut(M.ties), tags: cut(M.tags) }
  if (!(g.shapes.length + g.arrows.length + g.arcs.length + g.rays.length + g.ties.length + g.tags.length)) return
  M.going.push(g)
  const keep = <X extends { id: string }>(xs: X[], out: { id: string }[]) => xs.filter(x => !out.some(q => q.id === x.id))
  M.shapes = keep(M.shapes, g.shapes); M.arrows = keep(M.arrows, g.arrows); M.arcs = keep(M.arcs, g.arcs); M.rays = keep(M.rays, g.rays); M.ties = keep(M.ties, g.ties); M.tags = keep(M.tags, g.tags)
}
/** A way as it was drawn, this long. */
function roadLine0(S: Scene, R: Road, l: number): Vec[] { const now = S.dl["mv:road"]; S.dl["mv:road"] = l; const ps = roadLine(S, R); if (now === undefined) delete S.dl["mv:road"]; else S.dl["mv:road"] = now; return ps }
/** Put the tool (or the pin, the mirror, or the way along a diagram) away: it fades where it is. */
export function putAway(S: Scene, ...what: ("tool" | "pin" | "mirror" | "road")[]) {
  const M = S.moves
  if (!M) return
  if (what.includes("road") && M.road) { M.oldRoad = { line: roadLine(S, M.road), t: S.time }; M.road = null }
  if (what.includes("tool") && M.tool) { M.oldTool = { T: M.tool, t: S.time, pose: poseNow(S, M.tool) }; M.tool = null }
  if (what.includes("pin") && M.pin) { M.oldPin = { P: { ...M.pin, at: pinAt(S, M) }, t: S.time }; M.pin = null }
  if (what.includes("mirror") && M.mirror) { M.oldMirror = { M: { ...M.mirror, m: mirrorAt(S, M) }, t: S.time }; M.mirror = null }
}
/** The sheet moves by itself to here, slowly, and then this happens. */
export function perform(S: Scene, to: { v?: Vec; n?: number; over?: number }, dur = 1.8, then?: (S: Scene) => void, wait = 0) {
  const T = S.moves?.tool
  if (!T) return
  T.auto = { t0: S.time + wait, dur, v0: [S.dl["mv:x"] ?? T.v[0], S.dl["mv:y"] ?? T.v[1]], n0: S.dl["mv:n"] ?? T.n, o0: S.dl["mv:o"] ?? T.over, then }
  if (to.over !== undefined) T.over = to.over
  if (to.v) T.v = to.v
  if (to.n !== undefined) T.n = to.n
}
/** The sheet goes back to where it was traced. */
export const goBack = (S: Scene, dur = 0.9, then?: (S: Scene) => void, wait = 0) => { const T = S.moves?.tool; if (T) perform(S, T.k === "slide" ? { v: [0, 0] } : T.k === "tip" ? { v: sub(T.pts[1], T.pts[0]) } : T.k === "free" ? { v: [0, 0], n: 0, over: 0 } : { n: rest(T.k) }, dur, then, wait) }

// ── where things are now ─────────────────────────────────────────────────

/** A shape's corners as drawn now (gliding to new places). */
export function shapeAt(S: Scene, s: ShapeR): Vec[] {
  if (s.by && S.graph) { const G = S.graph; return s.by.map((id, i) => ptById(S, G, id)?.at ?? s.pts[i]) }
  if (s.flip && S.moves?.mirror) { const of = S.moves.shapes.find(q => q.id === s.flip), m = mirrorAt(S, S.moves); if (of) return shapeAt(S, of).map(p => flipOver(p, m)) }
  if (s.spin && S.moves?.pin) { const of = S.moves.shapes.find(q => q.id === s.spin!.of), c = pinAt(S, S.moves), deg = s.spin.deg; if (of) return shapeAt(S, of).map(p => turnBy(p, c, deg)) }
  if (s.grown && S.moves?.pin) { const of = S.moves.shapes.find(q => q.id === s.grown!.of), c = pinAt(S, S.moves), f = s.grown.f; if (of) return shapeAt(S, of).map(p => add(c, mul(sub(p, c), f))) }
  const e = smooth(clamp((S.time - s.m0) / 0.9, 0, 1))
  return e >= 1 || s.from.length !== s.pts.length ? s.pts : s.pts.map((p, i) => [lerp(s.from[i][0], p[0], e), lerp(s.from[i][1], p[1], e)])
}
/** Where a ray starts: the lamp as it is drawn now, for one that follows it. */
export const rayFrom = (S: Scene, r: MRay): Vec => (r.live && S.moves?.pin ? pinAt(S, S.moves) : r.c)
export const pinAt = (S: Scene, M: Moves): Vec => [S.dl["mv:cx"] ?? M.pin?.at[0] ?? 0, S.dl["mv:cy"] ?? M.pin?.at[1] ?? 0]
export const mirrorAt = (S: Scene, M: Moves): Line2 => [0, 1].map(i => [S.dl[`mv:m${i}x`] ?? M.mirror?.m[i][0] ?? 0, S.dl[`mv:m${i}y`] ?? M.mirror?.m[i][1] ?? 0]) as Line2
/** Where a tie ends: the image of its corner in the mirror as it is drawn now. */
export const tieStart = (S: Scene, t: MTie): Vec => (t.by && S.graph ? ptById(S, S.graph, t.by)?.at ?? t.a : t.a)
export const tieEnd = (S: Scene, t: MTie): Vec => (t.flip && S.moves?.mirror ? flipOver(tieStart(S, t), mirrorAt(S, S.moves)) : t.b)
/** Has the mirror stopped where it was let go? */
const mirrorRests = (S: Scene) => { const M = S.moves; if (!M?.mirror || S.drag?.kind === "moves" || S.drag?.kind === "graph") return false; const m = mirrorAt(S, M); return M.mirror.m.every((p, i) => near(p, m[i], 0.03)) }
/** How far the tool has got, as drawn: slid across, slid up, and its number. */
export const poseNow = (S: Scene, T: Tool): number[] => [S.dl["mv:x"] ?? T.v[0], S.dl["mv:y"] ?? T.v[1], S.dl["mv:n"] ?? T.n, S.dl["mv:o"] ?? T.over]
/** The pin (or the mirror) a tool uses, as it is drawn now: one the student moves takes it along. */
const toolC = (S: Scene, T: Tool, M: Moves | null): Vec => (M?.pin && M.tool === T ? pinAt(S, M) : T.c)
const toolM = (S: Scene, T: Tool, M: Moves | null): Line2 => (M?.mirror && M.tool === T ? mirrorAt(S, M) : T.m)

/** The middle of a loose sheet: the point of the grid nearest the middle of the shape, so its corners always land on the grid. */
export const hub = (pts: Vec[]): Vec => { const h = heart(pts); return [Math.round(h[0]), Math.round(h[1])] }
/** Half the width and half the height of a loose sheet. */
const halfOf = (T: Pick<Tool, "pts" | "c">): Vec => [Math.max(...T.pts.map(p => Math.abs(p[0] - T.c[0]))) + 1.05, Math.max(...T.pts.map(p => Math.abs(p[1] - T.c[1]))) + 1.05]
/** Where a point that was traced on a loose sheet is, once it lies like this. */
export const looseGo = (c: Vec, at: Loose, p: Vec): Vec => { const q = turnBy([at.over > 0.5 ? -(p[0] - c[0]) : p[0] - c[0], p[1] - c[1]], [0, 0], at.n); return [tidy(c[0] + at.v[0] + q[0]), tidy(c[1] + at.v[1] + q[1])] }

/** How long the arrow on the paper is. */
export const HAND = 2.2
/** The sheet's own corners, where it was traced (before it moves): round the shape, and round the pin of a turn; a sheet to fold is hinged on the mirror. */
export function sheetOf(T: Tool, c: Vec, m: Line2): Vec[] {
  const pad = 0.85
  if (T.k === "free") { const [w, h] = halfOf(T), [x, y] = T.c; return [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]] }
  if (T.k === "fold") {
    const { a, u } = axisOf(m), side = Math.sign(outOf(m, middle(T.pts))) || 1, n = mul(axisOf(m).n, side)
    const ss = T.pts.map(p => { const q = sub(p, a); return q[0] * u[0] + q[1] * u[1] }), far = Math.max(...T.pts.map(p => outOf(m, p) * side)) + pad
    const s0 = Math.min(...ss) - pad, s1 = Math.max(...ss) + pad, at = (s: number, d: number): Vec => add(add(a, mul(u, s)), mul(n, d))
    // (a shape the mirror cuts through: the sheet reaches past it on both sides, and turns over about it)
    const low = Math.min(...T.pts.map(p => outOf(m, p) * side)), d0 = low < -0.01 ? low - pad : 0
    return [at(s0, d0), at(s1, d0), at(s1, far), at(s0, far)]
  }
  const ps = T.k === "turn" ? [...T.pts, c, ...(T.hand === null ? [] : [[c[0], c[1] + HAND] as Vec])] : T.pts
  const x0 = Math.min(...ps.map(p => p[0])) - pad, x1 = Math.max(...ps.map(p => p[0])) + pad, y0 = Math.min(...ps.map(p => p[1])) - pad, y1 = Math.max(...ps.map(p => p[1])) + pad
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
}
/** Where a point that was traced is now, on the moving sheet. A fold comes up off the page, so it is seen in perspective. */
export function carried(S: Scene, T: Tool, pose: number[], c: Vec, m: Line2): (p: Vec) => Vec {
  const [x, y, n] = pose
  if (T.k === "slide") return p => [p[0] + x, p[1] + y]
  if (T.k === "tip") return p => (p === T.pts[1] ? [T.pts[0][0] + x, T.pts[0][1] + y] : p)
  if (T.k === "turn") return p => turnBy(p, c, n)
  if (T.k === "grow") return p => add(c, mul(sub(p, c), n))
  if (T.k === "free") {
    // turned over about its own middle: one edge comes up off the page and goes across to the other side
    const th = Math.PI * clamp(pose[3] ?? 0, 0, 1), [w, h] = halfOf(T), D = 3.4 * Math.max(2 * w, 2 * h, 3), lift = w * Math.sin(th)
    return p => { const d = sub(p, T.c), k = D / (D - (lift - d[0] * Math.sin(th))); return add([T.c[0] + x, T.c[1] + y], turnBy([d[0] * Math.cos(th) * k, d[1] * k], [0, 0], n)) }
  }
  const { a, u, n: out } = axisOf(m), th = Math.PI * clamp(n, 0, 1), sh = sheetOf(T, c, m), edge = middle(sh.slice(0, 2)), mid = sub(edge, mul(out, outOf(m, edge))), D = 3.4 * Math.max(len(sub(sh[1], sh[0])), len(sub(sh[2], sh[1])), 3)
  void a
  return p => {
    const d = outOf(m, p), z = Math.abs(d) * Math.sin(th), foot = sub(p, mul(out, d)), q = add(foot, mul(out, d * Math.cos(th))), k = D / (D - z)
    void u
    return add(mid, mul(sub(q, mid), k))
  }
}
/** Has the sheet stopped (and is nobody holding it)? Then what it reads can be written. */
export function toolRests(S: Scene): boolean {
  const T = S.moves?.tool
  // (the way to a point that is about to be pulled out: its numbers are there before it goes)
  if (T?.auto && T.way && T.k === "grow" && S.time < T.auto.t0) return true
  if (!T || T.auto || S.drag?.kind === "moves") return !T
  const [x, y, n, o] = poseNow(S, T)
  return Math.abs(o - T.over) < 0.02 && Math.abs(x - T.v[0]) < 0.03 && Math.abs(y - T.v[1]) < 0.03 && Math.abs(n - T.n) < (T.k === "turn" || T.k === "free" ? 0.8 : 0.02)
}
/** The motion the tool has made, once it has clicked into place. */
export const motionOf = (S: Scene): Motion | null => { const M = S.moves, T = M?.tool; return !M || !T ? null : T.k === "free" ? (T.over > 0.5 ? { k: "flip", m: [[T.c[0], 0], [T.c[0], 1]] } : T.n % 360 ? { k: "turn", c: T.c, deg: T.n } : { k: "slide", v: T.v }) : T.k === "slide" || T.k === "tip" ? { k: "slide", v: T.v } : T.k === "turn" ? { k: "turn", c: M.pin?.at ?? T.c, deg: T.n } : T.k === "grow" ? { k: "grow", c: M.pin?.at ?? T.c, f: T.n } : { k: "flip", m: M.mirror?.m ?? T.m } }
/** Where the traced shape has ended up. */
export const landed = (S: Scene): Vec[] => { const T = S.moves?.tool, m = motionOf(S); if (T?.k === "free") return T.pts.map(p => looseGo(T.c, T, p)); if (T?.k === "tip") return [T.pts[0], add(T.pts[0], T.v)]; return !T || !m || (T.k === "fold" && T.n < 0.5) ? T?.pts ?? [] : allGo(m, T.pts) }

/** Where the yellow grips are, on the sheet as it was traced: one to slide, fold or turn it by, or every corner of a shape to be pulled. */
export function grips(T: Tool, c: Vec, m: Line2): Vec[] {
  if (T.k === "tip") return [T.pts[1]]
  if (T.arrow && T.k === "slide") return [middle(T.pts)]
  // (a corner at the lamp itself never moves; the way to a point is pulled by the point)
  if (T.k === "grow") return (T.way ? T.pts.slice(-1) : T.pts).filter(p => !near(p, c))
  const sh = sheetOf(T, c, m)
  // (a loose sheet: the corner that turns it, and the middle of the edge that turns it over)
  if (T.k === "free") return [...(T.can.includes("turn") ? [sh[2]] : []), ...(T.can.includes("over") ? [middle([sh[0], sh[3]])] : [])]
  // (held by a corner of the paper, the one nearest the middle of the plane: the shape and its letter stay in sight)
  if (T.k === "slide") return [[sh[1], sh[2], sh[0], sh[3]].reduce((a, b) => (len(b) < len(a) - 0.01 ? b : a))]
  if (T.k === "fold") return [middle([sh[2], sh[3]])]
  return [[...sh].sort((p, q) => len(sub(q, c)) - len(sub(p, c)))[0]]
}

// ── moving on ────────────────────────────────────────────────────────────

export function movesStep(S: Scene, ez: (key: string, to: number, f?: number) => void) {
  if (S.graph?.square) { ez("pl:axes", S.graph.bare ? 0 : 1, 0.12); ez("pl:grid", S.graph.bare === "all" || S.graph.bare === "figure" ? 0 : 1, 0.12) }
  const M = S.moves
  if (!M) { for (const k of Object.keys(S.dl)) if (k.startsWith("mv:")) delete S.dl[k]; return }
  const T = M.tool, held = S.drag?.kind === "moves"
  if (T) {
    if (T.k === "free") { ez("mv:gt", T.can.includes("turn") ? 1 : 0, 0.1); ez("mv:go", T.can.includes("over") ? 1 : 0, 0.1) }
    if (T.auto) {
      const A = T.auto, e = smooth(clamp((S.time - A.t0) / Math.max(0.01, A.dur), 0, 1))
      S.dl["mv:x"] = lerp(A.v0[0], T.v[0], e); S.dl["mv:y"] = lerp(A.v0[1], T.v[1], e); S.dl["mv:n"] = lerp(A.n0, T.n, e); S.dl["mv:o"] = lerp(A.o0, T.over, e)
      if (S.time >= A.t0 + A.dur) { T.auto = null; A.then?.(S) }
    } else {
      const f = held ? 0.34 : 0.17
      ez("mv:x", T.v[0], f); ez("mv:y", T.v[1], f); ez("mv:n", T.n, f); ez("mv:o", T.over, held ? 0.34 : 0.12)
    }
  }
  if (M.road) roadStep(S, M.road, held, ez)
  if (M.pin?.clock) { const C = M.pin.clock; if (C.to !== undefined) S.dl["mv:clk"] = C.to * smooth(clamp((S.time - C.t0) / (C.dur ?? 5), 0, 1)); else S.dl["mv:clk"] = S.dl["mv:n"] ?? 0 }
  if (M.pin) { ez("mv:cx", M.pin.at[0], held ? 0.34 : 0.17); ez("mv:cy", M.pin.at[1], held ? 0.34 : 0.17) }
  if (M.mirror) M.mirror.m.forEach((p, i) => { ez(`mv:m${i}x`, p[0], held ? 0.34 : 0.17); ez(`mv:m${i}y`, p[1], held ? 0.34 : 0.17) })
  if (M.mirror) { const r = mirrorRests(S) ? 1 : 0; ez("mv:mr", r, r ? 0.14 : 0.4) }
  const tell = T?.tell || T?.way || T?.arm || T?.step !== null ? (toolRests(S) ? 1 : 0) : 0
  ez("mv:tell", tell, tell ? 0.12 : 0.3)
  if (T?.arrow && T.name) ez("mv:wide", wideOf(T.k === "grow" ? timesTex(T.n, T.name) : T.name), 0.2)
  for (const A of M.arrows) ez(`mv:op:${A.id}`, A.op ?? 1, 0.1)
  for (const k of Object.keys(S.dl)) if (k.startsWith("mv:op:") && !M.arrows.some(A => `mv:op:${A.id}` === k)) delete S.dl[k]
  // (what follows a motion may have put the arrow away, so it is read again)
  if (S.moves?.tool?.arrow) { const T = S.moves.tool, [p, q] = landed(S), s = T.side === "up" ? (q[0] < p[0] ? -1 : 1) : T.side ?? ((q[0] - p[0]) * (q[1] - p[1]) < 0 ? -1 : 1); if (S.dl["mv:side"] === undefined) S.dl["mv:side"] = s; else ez("mv:side", s, 0.14) }
}

// ── a finger ─────────────────────────────────────────────────────────────

const inPoly = (p: Vec, ps: Vec[]) => {
  let inside = false
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) { const [xi, yi] = ps[i], [xj, yj] = ps[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside }
  return inside
}
export function movesGeom(S: Scene, L: Layout): GGeom | null {
  const G = S.graph
  if (!G || !G.square || G.vis.v < 0.01) return null
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  return g.none ? null : g
}
const live = (S: Scene) => { const M = S.moves; return M && M.vis.t > 0.5 ? M : null }
/** Can something of it be dragged? */
export const movesHeld = (S: Scene) => { const M = live(S); return !!M && ((!!M.tool?.open && !M.tool.auto) || !!M.road?.open || !!M.pin?.drag || !!M.mirror?.drag || !!M.tap) }

let hold: { part?: "turn" | "over" | "slide"; from?: Vec; a?: number; n0?: number; off?: Vec; d0?: number; i?: number; last?: number } = {}
/** A finger down: on the pin, the mirror, or the sheet (anywhere on it). */
export function movesDown(S: Scene, p: Vec, L: Layout, touch: boolean): "pin" | "mirror" | "tool" | "road" | null {
  const M = live(S), g = M && movesGeom(S, L)
  if (!M || !g) return null
  const w = g.at(p[0], p[1]), tol = (touch ? 36 : 24) / g.ux
  if (M.pin?.drag && S.time > M.pin.t0 && len(sub(w, pinAt(S, M))) < Math.max(tol, 0.7)) return "pin"
  if (M.road && roadDown(S, M.road, w, (touch ? 34 : 26) / g.ux)) return "road"
  const T = M.tool
  if (M.mirror?.drag && Math.abs(outOf(mirrorAt(S, M), w)) < Math.max(tol, 0.6) && inView(S, g, p)) return "mirror"
  if (!T?.open || T.auto || S.time < T.t0) return null
  const c = toolC(S, T, M), m = toolM(S, T, M), pose = poseNow(S, T), at = carried(S, T, pose, c, m)
  hold = {}
  if (T.k === "tip") {
    const tip = at(T.pts[1])
    if (T.draw) {
      if (!inView(S, g, p)) return null
      const G = S.graph!, q: Vec = [clamp(Math.round(w[0]), G.x0, G.x1), clamp(Math.round(w[1]), G.y0, G.y1)]
      // what was drawn before fades where it was, and a new arrow starts here
      if (!T.from && len(T.v) > 0.1) M.going.push({ t: S.time, shapes: [], arrows: [{ id: "was", a: T.pts[0], b: tip, col: T.col, t0: -9, dur: 0.01 }], arcs: [], rays: [], ties: [], tags: [] })
      const from = T.from && !near(T.from, q) ? T.from : q
      T.pts = [from, [from[0], from[1]]]; T.v = [q[0] - from[0], q[1] - from[1]]
      S.dl["mv:x"] = 0; S.dl["mv:y"] = 0
      hold = { off: [0, 0] }
      return "tool"
    }
    const a = T.pts[0], d = sub(tip, a), l2 = d[0] ** 2 + d[1] ** 2, s = l2 ? clamp(((w[0] - a[0]) * d[0] + (w[1] - a[1]) * d[1]) / l2, 0, 1) : 1
    // (held anywhere along its second half, the tip keeps its distance from the finger)
    if (len(sub(w, tip)) > Math.max(tol, 0.8) && !(s > 0.5 && len(sub(w, add(a, mul(d, s)))) < Math.max(tol * 0.7, 0.5))) return null
    hold = { off: sub(w, tip) }
    return "tool"
  }
  if (T.k === "grow") {
    // the nearest corner under the finger (or the nearest to a finger on the shape)
    const gs = grips(T, c, m), cs = gs.map(at), d = cs.map(q => len(sub(w, q))), i = d.indexOf(Math.min(...d))
    if (i < 0 || (d[i] > Math.max(tol, 0.6) && !inPoly(w, T.pts.map(at)))) return null
    // (held by the shape, the corner keeps its distance from the finger)
    hold = { i: T.pts.indexOf(gs[i]), off: sub(cs[i], w) }
    return "tool"
  }
  if (T.k === "free") {
    // the nearer grip under the finger, or else the paper itself
    const gs = grips(T, c, m).map(at), d = gs.map(q => len(sub(w, q))), i = d.indexOf(Math.min(...d, 99)), mid = add(T.c, [pose[0], pose[1]])
    const part = i >= 0 && d[i] < Math.max(tol, 0.7) ? (T.can.includes("turn") && i === 0 ? "turn" : "over") : inPoly(w, sheetOf(T, c, m).map(at)) ? "slide" : null
    if (!part) return null
    const q = turnBy(sub(w, mid), [0, 0], -pose[2])
    hold = part === "slide" ? { part, off: sub(w, [pose[0], pose[1]]) } : part === "turn" ? { part, from: w, a: Math.atan2(w[1] - mid[1], w[0] - mid[0]), n0: pose[2], last: 0 } : { part, from: w, d0: Math.max(0.8, Math.abs(q[0])) }
    return "tool"
  }
  const sh = sheetOf(T, c, m).map(at), grip = grips(T, c, m).map(at)[0]
  const on = inPoly(w, sh) || len(sub(w, grip)) < Math.max(tol, 0.8) || inPoly(w, T.pts.map(at))
  if (T.k === "fold") {
    // anywhere on the side the sheet lies on is good enough: it is one big flap
    const d = outOf(m, w), side = Math.sign(outOf(m, middle(T.pts))) || 1, lies = pose[2] > 0.5 ? -side : side
    if (!on && !(Math.sign(d) === lies && inView(S, g, p) && Math.abs(d) < 7)) return null
    hold = { d0: Math.max(0.8, Math.abs(d)), n0: side }
    return "tool"
  }
  if (!on) return null
  if (T.k === "slide") { hold = { off: sub(w, [pose[0], pose[1]]) }; return "tool" }
  if (len(sub(w, c)) < 0.35) return null
  hold = { a: Math.atan2(w[1] - c[1], w[0] - c[0]), n0: pose[2], last: 0 }
  return "tool"
}
const inView = (S: Scene, g: GGeom, p: Vec) => { void S; return p[0] > g.X0 - 20 && p[0] < g.X1 + 20 && p[1] > g.Y0 - 20 && p[1] < g.Y1 + 20 }
export function movesMove(S: Scene, what: "pin" | "mirror" | "tool" | "road", p: Vec, L: Layout) {
  const M = live(S), g = M && movesGeom(S, L), G = S.graph
  if (!M || !g || !G) return
  const w = g.at(p[0], p[1])
  if (what === "road") { if (M.road) roadMove(S, M.road, w); return }
  if (what === "pin" && M.pin) {
    const at: Vec = [clamp(Math.round(w[0]), G.x0, G.x1), clamp(Math.round(w[1]), G.y0, G.y1)]
    if (!near(at, M.pin.at)) { M.pin.at = at; if (M.tool) { M.tool.auto = null; M.tool.c = at; M.tool.n = rest(M.tool.k) } M.pin.onDrop?.(S, at, false) }
    return
  }
  if (what === "mirror" && M.mirror?.drag) {
    const m = M.mirror.drag(w)
    if (!near(m[0], M.mirror.m[0]) || !near(m[1], M.mirror.m[1])) { M.mirror.m = m; if (M.tool) M.tool.m = m; M.mirror.onDrop?.(S, m, false) }
    return
  }
  const T = M.tool
  if (!T) return
  if (T.k === "tip" && hold.off) {
    const a = T.pts[0], q: Vec = [clamp(Math.round(w[0] - hold.off[0]), G.x0, G.x1), clamp(Math.round(w[1] - hold.off[1]), G.y0, G.y1)], v = sub(q, a)
    if (!near(v, T.v) && (T.draw || len(v) > 0.1)) { T.v = v; T.onMove?.(S, false) }
    return
  }
  if (T.k === "free" && hold.part === "over") {
    const q = turnBy(sub(w, add(T.c, T.v)), [0, 0], -T.n)
    if (hold.from && len(sub(w, hold.from)) < 0.2) return
    hold.from = undefined
    const o = Math.acos(clamp(-q[0] / (hold.d0 ?? 1), -1, 1)) / Math.PI
    if (o !== T.over) { T.over = o; T.onMove?.(S, false) }
    return
  }
  if ((T.k === "slide" || (T.k === "free" && hold.part === "slide")) && hold.off) {
    // (some of it always stays on the plane)
    const v: Vec = [Math.round(w[0] - hold.off[0]), Math.round(w[1] - hold.off[1])], h = T.k === "free" ? T.c : heart(T.pts)
    const to: Vec = [clamp(v[0], Math.ceil(G.x0 - h[0]), Math.floor(G.x1 - h[0])), clamp(v[1], Math.ceil(G.y0 - h[1]), Math.floor(G.y1 - h[1]))]
    if (!near(to, T.v)) { T.v = to; T.onMove?.(S, false) }
    return
  }
  if ((T.k === "turn" || (T.k === "free" && hold.part === "turn")) && hold.a !== undefined) {
    const c = T.k === "free" ? add(T.c, T.v) : T.c
    if (len(sub(w, c)) < 0.3) return
    // the angle goes on past half a turn: it is added up a little at a time
    let d = Math.atan2(w[1] - c[1], w[0] - c[0]) - hold.a - (hold.last ?? 0)
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    hold.last = (hold.last ?? 0) + d
    const raw = clamp((hold.n0 ?? 0) + (hold.last * 180) / Math.PI, T.lo, T.hi), click = Math.round(raw / T.snap) * T.snap
    const n = Math.abs(raw - click) < 7 ? click : raw
    if (n !== T.n) { T.n = n; T.onMove?.(S, false) }
    return
  }
  if (T.k === "fold" && hold.d0 !== undefined) {
    const d = outOf(T.m, w) * (hold.n0 ?? 1), n = Math.acos(clamp(d / hold.d0, -1, 1)) / Math.PI
    if (n !== T.n) { T.n = n; T.onMove?.(S, false) }
    return
  }
  if (T.k === "grow" && hold.i !== undefined) {
    const c = T.c, r = sub(T.pts[hold.i], c), l2 = r[0] ** 2 + r[1] ** 2
    if (!l2) return
    const q = sub(add(w, hold.off ?? [0, 0]), c), raw = clamp((q[0] * r[0] + q[1] * r[1]) / l2, T.lo, T.hi), click = Math.round(raw / T.snap) * T.snap
    // (the finger can go anywhere along the ray; it clicks in near each step)
    // (an arrow goes from step to step, so its numbers are always whole ones)
    const n = T.arrow ? (Math.abs(click) < 1e-9 ? T.n : tidy(click)) : Math.abs(raw - click) < T.snap * 0.22 && click !== 0 ? click : raw
    if (n !== T.n) { T.n = n; T.onMove?.(S, false) }
  }
}
export function movesUp(S: Scene, what: "pin" | "mirror" | "tool" | "road") {
  const M = S.moves
  if (!M) return
  if (what === "road") { if (M.road) roadUp(S, M.road); return }
  if (what === "pin" && M.pin) { M.pin.onDrop?.(S, M.pin.at, true); return }
  if (what === "mirror" && M.mirror) { M.mirror.onDrop?.(S, M.mirror.m, true); return }
  const T = M.tool
  if (!T) return
  if (T.k === "tip" && T.draw) {
    // a tap marks where the arrow starts; the next one is where it ends
    if (len(T.v) < 0.1) { T.from = T.pts[0]; return }
    T.from = null
  }
  // let go, it clicks into the nearest place
  if (T.k === "turn" || T.k === "free") T.n = clamp(Math.round(T.n / T.snap) * T.snap, T.lo, T.hi)
  // (a tap on the edge turns the paper over as well)
  if (T.k === "free") T.over = hold.part === "over" && hold.from ? (T.over > 0.5 ? 0 : 1) : T.over > 0.5 ? 1 : 0
  if (T.k === "fold") T.n = T.n > 0.5 ? 1 : 0
  if (T.k === "grow") { let n = Math.round(T.n / T.snap) * T.snap; if (Math.abs(n) < 1e-9) n = T.n < 0 || T.lo > 0 ? Math.sign(T.n) * T.snap || T.snap : T.snap; T.n = tidy(clamp(n, T.lo, T.hi)) }
  T.onMove?.(S, true)
}
/** A tap on a shape that can be tapped. */
export function movesTap(S: Scene, p: Vec, L: Layout): boolean {
  const M = live(S), g = M && movesGeom(S, L)
  if (!M?.tap || !M.onTap || !g) return false
  const w = g.at(p[0], p[1])
  const hit = M.shapes.filter(s => M.tap!.includes(s.id) && (inPoly(w, s.pts) || s.pts.some(q => len(sub(q, w)) < 14 / g.ux))).sort((a, b) => len(sub(heart(a.pts), w)) - len(sub(heart(b.pts), w)))[0]
  if (hit) { M.onTap(S, hit.id); return true }
  // an arrow, or a line: the nearest one under the finger
  const px = (a: Vec, b: Vec) => { const d = sub(b, a), l2 = d[0] ** 2 + d[1] ** 2, t = l2 ? clamp(((w[0] - a[0]) * d[0] + (w[1] - a[1]) * d[1]) / l2, 0, 1) : 0; return len(sub(w, add(a, mul(d, t)))) * g.ux }
  const line = M.arrows.filter(a => M.tap!.includes(a.id)).map(a => { const e = arrowEnds(S, a); return { id: a.id, d: e ? px(e[0], e[1]) : 999 } }).sort((a, b) => a.d - b.d)[0]
  if (!line || line.d > (S.touch ? 26 : 18)) return false
  M.onTap(S, line.id)
  return true
}

/** For the tests: what a finger should do next. */
export function movesWant(S: Scene, L: Layout): { tap?: Vec; path?: Vec[] } | null {
  const M = live(S), g = M && movesGeom(S, L)
  if (!M || !g || S.got.has("moved")) return null
  const P = (q: Vec) => g.P(q[0], q[1])
  if (M.tap && M.tapWant) { const s = M.shapes.find(q => q.id === M.tapWant), a = M.arrows.find(q => q.id === M.tapWant), e = a && arrowEnds(S, a); return s ? { tap: P(heart(s.pts)) } : e ? { tap: P([lerp(e[0][0], e[1][0], 0.4), lerp(e[0][1], e[1][1], 0.4)]) } : null }
  const along = (a: Vec, b: Vec, n = 14) => Array.from({ length: n + 1 }, (_, i) => P([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]))
  if (M.pin?.drag && M.pin.want && !near(M.pin.at, M.pin.want)) return { path: along(M.pin.at, M.pin.want) }
  if (M.mirror?.drag && M.mirror.want) { const { a, u } = axisOf(M.mirror.m), q = sub(M.mirror.want, a), s = q[0] * u[0] + q[1] * u[1], from = add(a, mul(u, s)); if (len(sub(from, M.mirror.want)) > 0.2) return { path: along(from, M.mirror.want) } }
  if (M.road) { const w = roadWant(M.road); if (w) return { ...(w.tap ? { tap: P(w.tap) } : {}), ...(w.path ? { path: w.path.map(P) } : {}) } }
  const T = M.tool
  if (!T?.open || T.auto || T.want === null) return null
  const at = carried(S, T, [T.v[0], T.v[1], T.n, T.over], T.c, T.m), gr = grips(T, T.c, T.m)
  if (T.k === "free") {
    const w = T.want as Loose, mid = add(T.c, T.v)
    if (w.over !== T.over && T.can.includes("over")) { const g0 = gr[gr.length - 1]; return { path: along(at(g0), at([2 * T.c[0] - g0[0], g0[1]]), 24) } }
    const turnLeft = (((w.n - T.n) % 360) + 540) % 360 - 180
    if (Math.abs(turnLeft) > 1 && T.can.includes("turn")) { const g0 = at(gr[0]); return { path: Array.from({ length: 25 }, (_, i) => P(turnBy(g0, mid, (turnLeft * i) / 24))) } }
    return near(w.v, T.v) ? null : { path: along(mid, add(T.c, w.v)) }
  }
  if (T.k === "tip") {
    const w = T.want as Vec, G = S.graph!
    if (near(w, T.v)) return null
    if (!T.draw) return { path: along(add(T.pts[0], T.v), add(T.pts[0], w)) }
    // (anywhere it fits on the grid)
    const from: Vec = [w[0] >= 0 ? G.x0 + 1 : G.x1 - 1, w[1] >= 0 ? G.y0 + 1 : G.y1 - 1]
    return { path: along(from, add(from, w)) }
  }
  if (T.k === "slide") { const w = T.want as Vec; return near(w, T.v) ? null : { path: along(at(gr[0]), add(gr[0], w)) } }
  const w = T.want as number
  if (Math.abs(w - T.n) < 1e-6) return null
  if (T.k === "turn") return { path: Array.from({ length: 25 }, (_, i) => P(turnBy(gr[0], T.c, lerp(T.n, w, i / 24)))) }
  if (T.k === "fold") return { path: along(at(gr[0]), w > 0.5 ? flipOver(gr[0], T.m) : gr[0], 24) }
  const far = [...gr].sort((p, q) => len(sub(q, T.c)) - len(sub(p, T.c)))[0]
  return { path: along(at(far), add(T.c, mul(sub(far, T.c), w)), 24) }
}

/** Where the number of a step goes along it: its middle, but clear of the numbers that stand under the x-axis (or left of the y-axis). */
const clearMid = (a: number, b: number) => {
  const m = (a + b) / 2, lo = Math.min(a, b), hi = Math.max(a, b)
  if (m > -1.05 && m < 0.2) { if (hi >= 1) return 0.62; if (lo <= -2) return -1.5 }
  return m
}

/** How far the letter of a shape goes from its middle: clear of the numbers along the axes, and still inside the shape. */
const spots = new WeakMap<Vec[], Vec>()
const nameOff = (ps: Vec[]): Vec => {
  const was = spots.get(ps)
  if (was) return was
  const h = heart(ps), bad = (q: Vec) => (q[1] > -1.08 && q[1] < 0.22) || (q[0] > -1.02 && q[0] < 0.22)
  let off: Vec = [0, 0]
  if (ps.length > 2 && bad(h)) for (const r of [0.34, 0.2]) {
    const all: Vec[] = []
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const q: Vec = [h[0] + i / 4, h[1] + j / 4]; if (!bad(q) && [[r, r], [r, -r], [-r, r], [-r, -r]].every(d => inPoly([q[0] + d[0], q[1] + d[1]], ps))) all.push([i / 4, j / 4]) }
    if (all.length) { off = all.reduce((a, b) => (len(b) < len(a) ? b : a)); break }
  }
  spots.set(ps, off)
  return off
}

/** An arm of the way to a point: blue when it goes across, pink when it goes up or down. */
export const armCol = (a: Vec, b: Vec) => (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? BLUE : PINK)
/** Which side of an arm its number goes: off the axis it lies on (clear of the axis's own numbers), else the side its other arm does not go to. */
export const beside = (a: Vec, b: Vec, other: Vec): Vec => {
  const flat = Math.abs(a[1] - b[1]) < 0.02, up = Math.abs(a[0] - b[0]) < 0.02
  if (flat && Math.abs(a[1]) < 0.02) return [0, 1]
  if (up && Math.abs(a[0]) < 0.02) return [1, 0]
  const l = len(other)
  if (l > 1e-6) return [other[0] / l, other[1] / l]
  return flat ? [0, 1] : [1, 0]
}
/** The middle of an arm, clear of the numbers of an axis it crosses. */
export const armMid = (a: Vec, b: Vec): Vec => [Math.abs(a[1] - b[1]) < 0.02 && Math.abs(a[1]) > 0.02 ? clearMid(a[0], b[0]) : (a[0] + b[0]) / 2, Math.abs(a[0] - b[0]) < 0.02 && Math.abs(a[0]) > 0.02 ? clearMid(a[1], b[1]) : (a[1] + b[1]) / 2]

// ── its words ────────────────────────────────────────────────────────────

const numTex = (v: number) => { const r = Math.round(v * 100) / 100; return r < 0 ? `-${-r}` : String(r) }
/** A scale factor as the paper writes it. */
export const factorTex = (f: number): string => {
  const s = f < 0 ? "-" : "", a = Math.abs(f)
  for (const d of [1, 2, 3, 4, 5]) { const n = a * d; if (Math.abs(n - Math.round(n)) < 1e-6) return d === 1 ? `${s}${Math.round(n)}` : `${s}\\tfrac{${Math.round(n)}}{${d}}` }
  return numTex(f)
}
/** So many times a vector: 2a, −a, ½a. */
export const timesTex = (f: number, name: string) => (Math.abs(f - 1) < 1e-6 ? name : Math.abs(f + 1) < 1e-6 ? `-${name}` : `${factorTex(Math.round(f * 100) / 100)}${name}`)
/** How wide a name is, in ems of its own size: letters, numbers and signs, with commands and braces left out. */
export const wideOf = (tex: string) => {
  const flat = tex.replace(/\\t?frac\{([^}]*)\}\{([^}]*)\}/g, (_m, p: string, q: string) => (p.length > q.length ? p : q)).replace(/\\[a-zA-Z]+/g, "").replace(/[{}\s$]/g, "")
  return [...flat].reduce((w, ch) => w + (/[+\-=]/.test(ch) ? 1.2 : /[a-zA-Z]/.test(ch) ? 0.62 : 0.5), 0) - (/^-/.test(flat) ? 0.42 : 0)
}
/** How far from a line the middle of a name goes, so that no part of it touches the line: a wide name goes further from a steep one. */
const clearBy = (n: Vec, tex: string, sz: number) => Math.max(sz * 1.05, (Math.abs(n[0]) * wideOf(tex) * 0.5 + Math.abs(n[1]) * (/over/.test(tex) ? 0.75 : 0.42) + 0.42) * sz * 1.1)
/** An arrow's own strength, as it fades up or down to it. */
export const arrowOp = (S: Scene, A: MArrow) => S.dl[`mv:op:${A.id}`] ?? A.op ?? 1
export function arrowEnds(S: Scene, A: MArrow): [Vec, Vec] | null {
  const G = S.graph, at = (q: Vec | string): Vec | null => (typeof q === "string" ? (G ? ptById(S, G, q)?.at ?? null : null) : q)
  const a = at(A.a), b = at(A.b)
  return a && b ? [a, b] : null
}
export function movesLabels(S: Scene, L: Layout, out: Lab[]) {
  const M = S.moves, g = M && movesGeom(S, L), G = S.graph
  if (!M || M.vis.v < 0.01 || !g || !G) return
  const V = viewOf(S, G), op = M.vis.v * G.vis.v, sz = g.sz * (isCompact(S) ? 1.12 : 1.2)
  const P = (q: Vec) => g.P(q[0], q[1]), ap = (t0: number, d = 0.5) => clamp((S.time - t0) / d, 0, 1)
  const midOf = G.bare ? (a: number, b: number) => (a + b) / 2 : clearMid
  const inside = (q: Vec) => q[0] > V.x0 - 0.7 && q[0] < V.x1 + 0.7 && q[1] > V.y0 - 0.7 && q[1] < V.y1 + 0.7
  for (const s of M.shapes) {
    const ps = shapeAt(S, s), k = op * (s.op ?? 1), t = s.t0 + (s.print ? 0.1 : s.dur * 0.7)
    if (s.name) { const h = s.nameAt ?? add(heart(ps), G.bare || s.flip || s.spin || s.grown || s.by ? [0, 0] : nameOff(s.pts)); if (inside(h)) out.push({ key: `ms-${s.id}`, tex: s.name, col: s.col ?? BLUE, at: P(h), size: sz * 1.15, op: k * ap(t), exact: true, fade: 0.4 }) }
    s.corners?.forEach((c, i) => {
      if (!c) return
      const o = outward(ps, i), q = P(ps[i])
      out.push({ key: `mc-${s.id}-${i}`, tex: c, col: s.col ?? BLUE, at: [q[0] + o[0] * sz * 1.05, q[1] - o[1] * sz * 1.05], size: sz, op: k * ap(t), exact: true, fade: 0.4 })
    })
  }
  for (const A of M.arrows) {
    if (!A.tex) continue
    const e = arrowEnds(S, A)
    if (!e) continue
    const a = P(e[0]), b = P(e[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 8) continue
    const n: Vec = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], d = (A.side ?? 1) * clearBy(n, A.tex, sz) + (A.off ?? 0)
    const upright = Math.abs(e[0][0] - e[1][0]) < 1e-6, flat = Math.abs(e[0][1] - e[1][1]) < 1e-6, at = A.texAt ?? (typeof A.mid === "number" ? A.mid : null), h = at !== null ? P(add(e[0], mul(sub(e[1], e[0]), at))) : P([flat ? midOf(e[0][0], e[1][0]) : (e[0][0] + e[1][0]) / 2, upright ? midOf(e[0][1], e[1][1]) : (e[0][1] + e[1][1]) / 2])
    out.push({ key: `ma-${A.id}`, tex: A.tex, col: A.col ?? CHALK, at: [h[0] + n[0] * d, h[1] + n[1] * d], size: sz * 1.08, op: op * arrowOp(S, A) * ap(A.t0 + A.dur * 0.6), exact: true, fade: 0.4 })
  }
  if (M.road) for (const [i, l] of legsOf(M.road, M.road.path).entries()) {
    if (!l.back || !l.e.name) continue
    const a = P(M.road.at[l.e.a]), b = P(M.road.at[l.e.b]), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: Vec = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d], tex = /.[+-]/.test(l.e.name) ? `-(${l.e.name})` : `-${l.e.name}`, k = -(l.e.side ?? 1) * clearBy(n, tex, sz)
    out.push({ key: `mrd-${i}-${l.a}${l.b}`, tex, col: YELLOW, at: [(a[0] + b[0]) / 2 + n[0] * k, (a[1] + b[1]) / 2 + n[1] * k], size: sz * 1.12, op, exact: true, fade: 0.3 })
  }
  for (const r of M.arcs) {
    if (!r.tex) continue
    const mid = turnBy(r.from, r.c, r.deg / 2), o = sub(mid, r.c), l = len(o) || 1, k = r.r ?? 1, q = P(add(r.c, mul(o, k)))
    out.push({ key: `mr-${r.id}`, tex: r.tex, col: r.col ?? CHALK, at: [q[0] + (o[0] / l) * sz * 1.2, q[1] - (o[1] / l) * sz * 1.2], size: sz, op: op * ap(r.t0 + r.dur * 0.6), exact: true, fade: 0.4 })
  }
  for (const t of M.ties) {
    const from = tieStart(S, t), end = tieEnd(S, t), far = len(sub(end, from)) / 2, tex = t.tex ?? (t.flip && far > 0.4 ? numTex(Math.round(far * 100) / 100) : "")
    if (!tex) continue
    const mid = middle([from, end])
    ;[from, end].forEach((q, i) => {
      const a = P(q), b = P(mid), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, up: Vec = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? [0, -1] : [1, 0]
      void l
      const flat = Math.abs(q[1] - mid[1]) < 1e-3, upright = Math.abs(q[0] - mid[0]) < 1e-3, h = P([flat ? clearMid(q[0], mid[0]) : (q[0] + mid[0]) / 2, upright ? clearMid(q[1], mid[1]) : (q[1] + mid[1]) / 2])
      out.push({ key: `mt-${t.id}-${i}`, tex, col: t.col ?? CHALK, at: [h[0] + up[0] * sz * 0.85, h[1] + up[1] * sz * 0.85], size: sz, op: op * ap(t.t0 + t.dur) * (t.flip ? S.dl["mv:mr"] ?? 0 : 1), exact: true, fade: 0.4 })
    })
  }
  for (const t of M.tags) { const q = P(t.p); out.push({ key: `mg-${t.id}`, tex: t.tex, col: t.col ?? CHALK, at: [q[0] + (t.by?.[0] ?? 0) * sz, q[1] - (t.by?.[1] ?? 0) * sz], size: sz * (t.size ?? 1), op: op * ap(t.t0), exact: true, phrase: t.phrase, fade: 0.4 }) }
  const mi = M.mirror
  if (mi?.name) {
    // its name at the end of it that has more room (a mirror is named where it leaves the grid)
    const [a, b] = acrossView(V, mirrorAt(S, M)), up = a[1] > b[1] + 0.01 || (Math.abs(a[1] - b[1]) < 0.01 && a[0] > b[0]) ? a : b, q = P(up), flat = Math.abs(a[1] - b[1]) < 0.01
    out.push({ key: "mm-name", tex: mi.name, col: mi.col === CHALK ? "#c9c7bf" : mi.col, at: flat ? [q[0] - sz * 1.5, q[1] + (up[1] < -0.2 && up[1] > -1.9 ? 1 : -0.95) * sz] : up[0] < Math.max(a[0], b[0]) - 0.01 ? [q[0] + sz * 2.9, q[1] - sz * 0.3] : Math.abs(a[0] - b[0]) < 0.01 && up[0] > -3.2 && up[0] < -0.2 ? [q[0] - sz * 1.9, q[1] + sz * 1.1] : [q[0] + sz * 1.9, q[1] + sz * 1.1], size: sz, op: op * ap(mi.t0 + mi.dur * 0.7) * (mi.drag ? S.dl["mv:mr"] ?? 0 : 1), exact: true, fade: 0.4 })
  }
  if (M.pin?.name) { const q = P(pinAt(S, M)); out.push({ key: "mp-name", tex: M.pin.name, col: M.pin.kind === "lamp" ? YELLOW : CHALK, at: [q[0] - sz * 1.1, q[1] + sz * 1.05], size: sz, op: op * ap(M.pin.t0), exact: true, fade: 0.4 }) }
  const T = M.tool
  if (M.pin?.clock) {
    const C = M.pin.clock, c = pinAt(S, M), big = C.r * g.ux > 70
    if (big) for (const [t, x, y] of [["12", 0, 1], ["3", 1, 0], ["6", 0, -1], ["9", -1, 0]] as [string, number, number][]) out.push({ key: `mk-${t}`, tex: t, col: CHALK, at: P([c[0] + x * C.r * 0.76, c[1] + y * C.r * 0.76]), size: sz * 1.1, op: op * 0.8 * ap(M.pin.t0), exact: true, fade: 0.4 })
  }
  if (T?.way) {
    const e = S.dl["mv:tell"] ?? 0, at = carried(S, T, poseNow(S, T), toolC(S, T, M), toolM(S, T, M)), ps = T.pts.map(at)
    if (e > 0.01) ps.slice(1).forEach((b, i) => {
      const a = ps[i], other = i ? sub(ps[1], ps[0]) : ps[2] ? sub(ps[1], ps[2]) : [0, 0] as Vec, n = Math.round(len(sub(T.pts[i + 1], T.pts[i])) * (T.k === "grow" ? Math.abs(poseNow(S, T)[2]) : 1) * 10) / 10
      const q = beside(a, b, other), h = P(armMid(a, b))
      out.push({ key: `mw-${i}`, tex: numTex(n), col: armCol(T.pts[i], T.pts[i + 1]), at: [h[0] + q[0] * sz * 0.95, h[1] - q[1] * sz * 0.95], size: sz * 1.1, op: op * e, exact: true })
    })
  }
  if (T?.arrow) {
    const e = S.dl["mv:tell"] ?? 0, at = carried(S, T, poseNow(S, T), toolC(S, T, M), toolM(S, T, M)), [p, q] = T.pts.map(at), a = P(p), b = P(q), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const [p1, q1] = landed(S), dx = Math.round(q1[0] - p1[0]), dy = Math.round(q1[1] - p1[1]), s = S.dl["mv:side"] ?? 1, off = S.dl["mv:wide"] === undefined ? sz * 1.1 : Math.max(sz * 1.1, ((Math.abs(b[1] - a[1]) / l) * S.dl["mv:wide"] * 0.5 + (Math.abs(b[0] - a[0]) / l) * 0.42 + 0.42) * sz * 1.15)
    if (T.name && l > 8) out.push({ key: "mv-name", tex: T.k === "grow" ? timesTex(T.n, T.name) : T.name, col: T.col, at: [(a[0] + b[0]) / 2 + ((b[1] - a[1]) / l) * s * off, (a[1] + b[1]) / 2 - ((b[0] - a[0]) / l) * s * off], size: sz * 1.15, op: op * ap(T.t0), exact: true, fade: 0.25 })
    if (T.arm && e > 0.01) {
      const h = P([midOf(p1[0], q1[0]), midOf(p1[1], q1[1])])
      if (dx) out.push({ key: "mv-run", tex: numTex(dx), col: BLUE, at: [h[0], a[1] + (dy > 0 ? 1 : -1) * sz * 0.95], size: sz * 1.1, op: op * e, exact: true })
      if (dy) out.push({ key: "mv-rise", tex: numTex(dy), col: PINK, at: [b[0] + (dx >= 0 ? 1 : -1) * sz * 0.95, h[1]], size: sz * 1.1, op: op * e, exact: true })
    }
  }
  if (T && !T.arrow && (T.tell || T.step !== null)) {
    const e = S.dl["mv:tell"] ?? 0, c = toolC(S, T, M), pose = poseNow(S, T), at = carried(S, T, pose, c, toolM(S, T, M))
    if (T.k === "slide" && T.step !== null && e > 0.01) {
      const p = T.pts[T.step], [dx, dy] = T.v, a = P(p), b = P(add(p, T.v)), h = P([clearMid(p[0], p[0] + dx), clearMid(p[1], p[1] + dy)])
      if (dx) out.push({ key: "mv-run", tex: numTex(dx), col: BLUE, at: [h[0], a[1] + (dy > 0 ? 1 : -1) * sz * 0.95], size: sz * 1.1, op: op * e, exact: true })
      if (dy) out.push({ key: "mv-rise", tex: numTex(dy), col: PINK, at: [b[0] + (dx >= 0 ? 1 : -1) * sz * 0.95, h[1]], size: sz * 1.1, op: op * e, exact: true })
    }
    if (T.k === "turn" && T.tell && Math.abs(T.n) > 1) {
      const q = P(c), side = Math.sign(middle(T.pts)[1] - c[1]) || 1
      out.push({ key: "mv-deg", tex: `${numTex(Math.abs(T.n))}^{\\circ}`, col: YELLOW, at: [q[0] - sz * 1.4, q[1] + side * sz * 1.3], size: sz * 1.15, op: op * e, exact: true })
    }
    if (T.k === "grow" && T.tell) {
      const far = [...T.pts].sort((p, q) => len(sub(q, c)) - len(sub(p, c)))[0], q = P(at(far)), o = sub(far, c), l = len(o) || 1, s = Math.sign(T.n) || 1
      out.push({ key: "mv-fac", tex: `\\times ${factorTex(T.n)}`, col: YELLOW, at: [q[0] + (s * o[0] / l) * sz * 1.7, q[1] - (s * o[1] / l) * sz * 1.5], size: sz * 1.1, op: op * e, exact: true })
    }
  }
}
/** Which way is out of a shape at one of its corners. */
export function outward(ps: Vec[], i: number): Vec {
  const p = ps[i], a = ps[(i + ps.length - 1) % ps.length], b = ps[(i + 1) % ps.length], h = heart(ps)
  const un = (q: Vec): Vec => { const l = len(q) || 1; return [q[0] / l, q[1] / l] }
  const s = add(un(sub(p, a)), un(sub(p, b)))
  // (at a corner that goes in, out is the other way)
  const o = len(s) < 0.2 ? sub(p, h) : s, t = un(o)
  return ps.length > 2 && inPoly(add(p, mul(t, 0.12)), ps) ? mul(t, -1) : t
}
/** Where a line crosses the plane in view, from edge to edge (half a step past the last grid line, where the grid has faded). */
export function acrossView(V: { x0: number; x1: number; y0: number; y1: number }, m: Line2): Line2 {
  const { a, u } = axisOf(m), pad = 0.5
  let t0 = -1e6, t1 = 1e6
  for (const [d, p, lo, hi] of [[u[0], a[0], V.x0 - pad, V.x1 + pad], [u[1], a[1], V.y0 - pad, V.y1 + pad]] as [number, number, number, number][]) {
    if (Math.abs(d) < 1e-9) continue
    const q0 = (lo - p) / d, q1 = (hi - p) / d
    t0 = Math.max(t0, Math.min(q0, q1)); t1 = Math.min(t1, Math.max(q0, q1))
  }
  return [add(a, mul(u, t0)), add(a, mul(u, t1))]
}
export { toolC, toolM }
