/**
 * The graph piece of the number board: a graph drawn as on the exam paper.
 *
 * Each axis has its own range and steps (time in minutes across, distance in
 * km up), on graph paper (minor and major lines) or as a sketch "not to
 * scale" (no grid, only the values the paper writes, `xTicks`/`yTicks`).
 * Time of day is kept in minutes after midnight and written 08 15 (`clock`).
 *
 * On it: lines drawn like a pen moving left to right (`lines`, a section can
 * be lit), points (dots or the papers' crosses, with a name beside them),
 * reading lines (dashed, up from the axis to the line and across, or the
 * other way), gradient triangles (the run along, then the rise up, each with
 * its size), shaded areas with their size inside, spans (a bracket over a
 * stretch of time: "5 minutes"), and a road over the graph: a walker moves
 * along it as the line is drawn (how far from home, or, for speed, how far
 * it has gone), so a flat line is seen standing still.
 *
 * Taps (S.onGraph): a place on the grid (snapped to `snap`), a section of a
 * line, or an area.
 */

import { type Vec, type Rect, clamp } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, isCompact, drawnBox, DIM, QUIET } from "./scene"

const CHALKISH = "#e8e6e0", GREENISH = "#0fee89"

export interface GTick { v: number; tex: string }
export interface GLine {
  id: string; pts: Vec[]; col: string; t0: number
  /** seconds the pen takes */
  dur: number
  dash?: boolean
  /** sections (between point i and i + 1) drawn lit */
  lit?: number[]
  /** its name, written past its last point */
  name?: string
  /** a line through two points of the graph (by id), drawn where they are now (a dragged point takes it along) */
  thru?: [string, string]
  /** a straight line carried on across the whole plane, past its points */
  ext?: boolean
  /** glowing: the student should look at this line */
  glow?: boolean
  /** a thicker, lighter stroke under it for a line that can be tapped */
  w?: number
}
/** A point the student can drag: `snap` says where a finger's place puts it (null: nowhere new). */
export interface GDragPt { snap?: (x: number, y: number) => Vec | null }
export interface GPt {
  id: string; x: number; y: number; col: string; t0: number; tex?: string; side?: "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"; cross?: boolean; pulse?: boolean; /** it flies down from this column of the table */ from?: number
  /** the student drags it (yellow, with a breathing halo) */
  drag?: GDragPt
  /** it glides to a new place, never jumps (a dragged point always glides) */
  glide?: boolean
  /** a ring round it: look here */
  ring?: string
  /** its label is a phrase (words with $maths$) */
  phrase?: boolean
}
/** A table of values over the graph, as the paper prints it: x along the top row, y under it. */
export interface GTable { xs: string[]; ys: (string | null)[]; /** cells (by column) waiting for a value: they breathe */ lit?: number[]; /** cells that match: they glow green */ ok?: number[]; t0: number }
/** A ruler the student turns about a point on a curve until it just touches (the tangent). */
export interface GRuler { at: Vec; m: number; want: number; /** half its length along x */ len: number; f: (x: number) => number; turn: boolean; t0: number }
/** A point dragged up and down at a fixed x (the lesson redraws the curve from it). */
export interface GHandle { x: number; y: number; lo: number; hi: number; snap: number; col: string }
export interface GRead {
  id: string; x: number; y: number; col: string; t0: number
  /** "x": up from the x axis to the point, then across to the y axis; "y": the other way */
  from: "x" | "y"
  /** the values written where it meets the axes */
  xTex?: string; yTex?: string
}
export interface GTri {
  id: string; a: Vec; b: Vec; runCol: string; riseCol: string; runTex?: string; riseTex?: string; t0: number
  /** the step between two points of the graph (by id): it follows them as they are dragged */
  from?: string; to?: string
  /** arrowheads at the end of the run and of the rise (which way each goes) */
  arrows?: boolean
  /** the run's and rise's sizes worked out from where the points are, written only while nothing is being dragged */
  auto?: boolean
  /** the labels are phrases (words with $maths$): "run", "rise $= 3$" */
  words?: boolean
  /** a faint fill under the step */
  fill?: boolean
  /** which part glows: the student should look at it */
  lit?: "run" | "rise" | "both"
  /** counted out a square at a time: seconds for each unit (the run first, then the rise), the count written as it goes */
  count?: number
  /** the right-angle mark where the run meets the rise */
  square?: boolean
}
export interface GArea { id: string; pts: Vec[]; col: string; t0: number; tex?: string; /** where its size is written (else its middle) */ labAt?: Vec; lit?: boolean }
export interface GSpan { id: string; x0: number; x1: number; y: number; col: string; tex: string; t0: number; below?: boolean }
/** A road over the graph: a walker on it moves as `line` is drawn. */
export interface GRoad { line: string; mode: "dist" | "speed"; names: [string, string]; col: string }
export interface Graph {
  x0: number; x1: number; y0: number; y1: number
  /** major steps (labels, darker lines) and minor steps (0: none) */
  xs: number; ys: number; xm: number; ym: number
  /** labels written in place of the steps */
  xTicks: GTick[] | null; yTicks: GTick[] | null
  /** the axes' names (phrases) */
  xName: string; yName: string
  sketch: boolean
  /** when it turned from graph paper into a sketch (its grid fades out) */
  skT0: number
  clock: boolean
  lines: GLine[]; pts: GPt[]; reads: GRead[]; tris: GTri[]; areas: GArea[]; spans: GSpan[]
  road: GRoad | null
  /** the axes go through the origin with their numbers beside them, x and y at the arrows' ends */
  mid: boolean
  /** what is written at the origin ("0" on graph paper, "O" on a sketch) */
  origin: string
  table: GTable | null
  /** the student draws this line by dragging along it: how far along x it has got (0 to 1) */
  trace: { line: string; u: number } | null
  ruler: GRuler | null
  handle: GHandle | null
  tap: "grid" | "line" | "area" | null
  snap: Vec
  /** what a test should tap (world points, "line:seg", area ids) */
  want?: string[]
  /** a coordinate plane: the same size for a unit both ways, a grid line every unit, the grid fading out past the last numbers */
  square: boolean
  /** when it was drawn in (its grid lines grow out from the axes) */
  born: number
  /** where a test should drag a point to (id: "x,y") */
  dragWant?: Record<string, string>
  vis: Spring
}
export type GHit = { x?: number; y?: number; line?: string; seg?: number; area?: string }

type Timed<T> = Omit<T, "t0"> & { at?: number }
export interface GraphSpec {
  x0: number; x1: number; y0: number; y1: number
  xs: number; ys: number; xm?: number; ym?: number
  xTicks?: GTick[]; yTicks?: GTick[]
  xName: string; yName: string
  sketch?: boolean; clock?: boolean
  lines?: (Omit<Timed<GLine>, "dur"> & { dur?: number })[]
  pts?: Timed<GPt>[]; reads?: Timed<GRead>[]; tris?: Timed<GTri>[]; areas?: Timed<GArea>[]; spans?: Timed<GSpan>[]
  road?: GRoad
  mid?: boolean
  origin?: string
  table?: Omit<GTable, "t0"> & { at?: number }
  trace?: string
  ruler?: Omit<GRuler, "t0" | "turn"> & { turn?: boolean; at0?: number }
  handle?: Omit<GHandle, "col"> & { col?: string }
  tap?: "grid" | "line" | "area"
  snap?: Vec
  want?: string[]
  square?: boolean
  dragWant?: Record<string, string>
}

const sameVecs = (a: Vec[], b: Vec[]) => a.length === b.length && a.every((p, i) => Math.abs(p[0] - b[i][0]) < 1e-9 && Math.abs(p[1] - b[i][1]) < 1e-9)
/** A graph. Items already up with the same id (and the same shape) keep their start time, so they are not drawn again. */
export function graph(S: Scene, o: GraphSpec): Graph {
  const old = S.graph && S.graph.vis.v > 0.01 && S.graph.x0 === o.x0 && S.graph.x1 === o.x1 && S.graph.y0 === o.y0 && S.graph.y1 === o.y1 ? S.graph : null
  const t = (at?: number) => S.time + (at ?? 0.3)
  const G: Graph = {
    x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, xs: o.xs, ys: o.ys, xm: o.xm ?? 0, ym: o.ym ?? 0,
    xTicks: o.xTicks ?? null, yTicks: o.yTicks ?? null, xName: o.xName, yName: o.yName, sketch: !!o.sketch, skT0: o.sketch && old && !old.sketch ? S.time : old?.skT0 ?? -99, clock: !!o.clock,
    // a line through points, or one that glides, is the same line while its id is
    lines: (o.lines ?? []).map(l => ({ ...l, dur: l.dur ?? 1.6, t0: old?.lines.find(x => x.id === l.id && (l.thru ? !!x.thru && x.thru.join() === l.thru.join() : sameVecs(x.pts, l.pts)))?.t0 ?? t(l.at) })),
    // a point that glides (or is dragged) is the same point wherever it now is
    pts: (o.pts ?? []).map(p => ({ ...p, t0: old?.pts.find(x => x.id === p.id && ((p.glide || p.drag) ? true : x.x === p.x && x.y === p.y))?.t0 ?? t(p.at) })),
    reads: (o.reads ?? []).map(r => ({ ...r, t0: old?.reads.find(x => x.id === r.id && x.x === r.x && x.y === r.y && x.from === r.from)?.t0 ?? t(r.at) })),
    tris: (o.tris ?? []).map(r => ({ ...r, t0: old?.tris.find(x => x.id === r.id && (r.from ? x.from === r.from && x.to === r.to : sameVecs([x.a, x.b], [r.a, r.b])))?.t0 ?? t(r.at) })),
    areas: (o.areas ?? []).map(r => ({ ...r, t0: old?.areas.find(x => x.id === r.id && sameVecs(x.pts, r.pts))?.t0 ?? t(r.at) })),
    spans: (o.spans ?? []).map(r => ({ ...r, t0: old?.spans.find(x => x.id === r.id && x.x0 === r.x0 && x.x1 === r.x1)?.t0 ?? t(r.at) })),
    road: o.road ?? null,
    mid: !!o.mid, origin: o.origin ?? (o.mid ? (o.sketch ? "O" : "0") : ""),
    table: o.table ? { ...o.table, t0: old?.table && old.table.xs.join("|") === o.table.xs.join("|") ? old.table.t0 : t(o.table.at) } : null,
    // a trace keeps how far it got while the same line is up
    trace: o.trace ? { line: o.trace, u: old?.trace?.line === o.trace ? old.trace.u : 0 } : null,
    ruler: o.ruler ? { ...o.ruler, turn: o.ruler.turn ?? true, m: old?.ruler?.turn && old.ruler.at[0] === o.ruler.at[0] && old.ruler.at[1] === o.ruler.at[1] && o.ruler.turn !== false ? old.ruler.m : o.ruler.m, t0: old?.ruler && old.ruler.at[0] === o.ruler.at[0] ? old.ruler.t0 : t(o.ruler.at0) } : null,
    handle: o.handle ? { ...o.handle, col: o.handle.col ?? "#fff067" } : null,
    tap: o.tap ?? null, snap: o.snap ?? [o.xm || o.xs, o.ym || o.ys], want: o.want,
    square: !!o.square, born: old?.square === !!o.square ? old.born : S.time, dragWant: o.dragWant,
    vis: old ? old.vis : spring(),
  }
  G.vis.t = 1
  S.graph = G
  return G
}

/** 08 15 for 495 minutes after midnight. */
export const clockTex = (m: number) => { const h = Math.floor(m / 60), mm = Math.round(m - h * 60); return `${String(h).padStart(2, "0")}\\,${String(mm).padStart(2, "0")}` }
const numTex = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(Number(v.toFixed(3))))
/** The values written along each axis. */
export function graphTicks(G: Graph): { x: GTick[]; y: GTick[] } {
  const steps = (a: number, b: number, s: number) => { const out: number[] = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) out.push(Number(v.toFixed(6))); return out }
  return {
    x: G.xTicks ?? steps(G.x0, G.x1, G.xs).map(v => ({ v, tex: G.clock ? clockTex(v) : numTex(v) })),
    y: G.yTicks ?? steps(G.y0, G.y1, G.ys).map(v => ({ v, tex: numTex(v) })),
  }
}

/** Where everything is: the plot's corners, a scale for each axis, the road and the table. */
export function graphGeom(S: Scene, G: Graph, box: Rect) {
  const compact = isCompact(S)
  const sz = compact ? 12.5 : 15
  const tk = graphTicks(G)
  const yLab = Math.max(1, ...tk.y.map(t => t.tex.replace(/\\[a-z]+|[{}]/g, "").length))
  // a short room (a small phone under a question card): the road and the axes' names go, the margins tighten;
  // with no room even then, the graph is not drawn at all (never over the card or the working)
  const tight = box.y1 - box.y0 < sz * 15
  const roadH = G.road && !tight ? sz * 3.6 : 0
  // the table of values over the plot: two rows as on the paper
  const rowH = tight ? sz * 1.75 : compact ? sz * 2.15 : sz * 2.5
  const tableH = G.table ? rowH * 2 + (tight ? sz * 0.6 : sz * 1.1) : 0
  // axes through the middle: their numbers sit beside them, so the margins only hold the x and y at the arrows
  const yInside = G.mid && G.x0 < 0, xInside = G.mid && G.y0 < 0
  const padL = yInside ? sz * 1.3 : sz * (0.62 * yLab + 1.1)
  const padR = G.mid ? sz * 2.1 : sz * (G.clock ? 2.2 : 1.6)
  const padT = (tight ? sz * 0.9 : sz * 2.2) + roadH + tableH + (G.mid ? sz * 0.5 + (tight ? sz * 1.2 + 6 : 0) : 0)
  const padB = G.mid ? (xInside ? sz * 1.0 : sz * 2.0) : tight ? sz * 1.7 : sz * 3.4
  let W = box.x1 - box.x0 - padL - padR, H = box.y1 - box.y0 - padT - padB
  let none = H < sz * 3.2
  // not too wide for its height, unless it is squeezed short (then it keeps the width, so its numbers have room)
  W = Math.max(40, tight ? W : Math.min(W, H * 2.1)); H = Math.max(1, Math.min(H, W * 1.25))
  let X0 = box.x0 + padL + (box.x1 - box.x0 - padL - padR - W) / 2
  let Y0 = box.y0 + padT + (box.y1 - box.y0 - padT - padB - H) / 2
  let ux = W / (G.x1 - G.x0), uy = H / (G.y1 - G.y0)
  if (G.square) {
    // a coordinate plane: one size of unit both ways, a whole number of pixels, every grid line on a half pixel (crisp);
    // half a unit of fading grid round the edge, the arrows and the x and y past that
    // room kept round the plane (past its fading edge): the arrow and y above, the x numbers below, the arrow and x on the right,
    // numbers of a y-axis on the left edge on the left
    const yLeft = G.x0 >= 0 ? sz * (0.62 * yLab + 0.9) : sz * 0.5
    const xLow = G.y0 >= 0 ? sz * 1.6 : sz * 0.6
    const pT = 16 + sz * 1.7, pB = xLow, pL = yLeft, pR = 16 + sz * 1.7
    const xr = G.x1 - G.x0 + G.xs, yr = G.y1 - G.y0 + G.ys
    const aw = box.x1 - box.x0 - pL - pR, ah = box.y1 - box.y0 - tableH - pT - pB
    const u = Math.max(1, Math.min(aw / xr, ah / yr, (compact ? 52 : 74) / G.xs))
    const uu = G.xs === 1 ? Math.floor(u) : u
    none = uu * G.xs < 9
    W = uu * (G.x1 - G.x0); H = uu * (G.y1 - G.y0)
    const fmx = uu * G.xs * 0.5
    X0 = Math.round(box.x0 + pL + (aw - W - 2 * fmx) / 2 + fmx) + 0.5
    Y0 = Math.round(box.y0 + tableH + pT + (ah - H - 2 * fmx) / 2 + fmx) + 0.5
    ux = uu; uy = uu
  }
  const P = (x: number, y: number): Vec => [X0 + (x - G.x0) * ux, Y0 + H - (y - G.y0) * uy]
  const at = (px: number, py: number): Vec => [G.x0 + (px - X0) / ux, G.y0 + (Y0 + H - py) / uy]
  const road = G.road && !tight ? { y: Y0 - padT + sz * 1.9, x0: X0 + sz * 0.6, x1: X0 + W - sz * 0.6 } : null
  // the table: a name column, then a column per x, as wide as the plot allows
  let table: { x0: number; labW: number; colW: number; y0: number; rowH: number; cx: (i: number) => number; cy: (r: number) => number } | null = null
  if (G.table) {
    const n = G.table.xs.length
    const widest = Math.max(1, ...G.table.xs.map(v => v.replace(/\\[a-z]+|[{}]/g, "").length), ...G.table.ys.map(v => (v ?? "").replace(/\\[a-z]+|[{}]/g, "").length))
    const labW = sz * 2.2
    const colW = Math.min(Math.max(compact ? sz * 2.4 : sz * 3.3, widest * sz * 0.7 + sz * 1.3), (Math.max(W, box.x1 - box.x0 - sz * 2) - labW) / n)
    const tw = labW + colW * n
    const x0 = (X0 + X0 + W) / 2 - tw / 2
    const y0 = G.square ? box.y0 + sz * 0.2 : Y0 - padT + (tight ? sz * 0.3 : sz * 0.6) + roadH
    table = { x0, labW, colW, y0, rowH, cx: i => x0 + labW + colW * (i + 0.5), cy: r => y0 + rowH * (r + 0.5) }
  }
  return { sz, X0, X1: X0 + W, Y0, Y1: Y0 + H, W, H, ux, uy, P, at, road, ticks: tk, tight, none, table }
}
export type GGeom = ReturnType<typeof graphGeom>

// ── points that move, lines through them, steps between them ─────────────

/** Where a point is drawn now: a gliding or dragged point eases to its place (the scene keeps it in S.dl). */
export function ptAt(S: Scene, p: GPt): Vec {
  const x = S.dl[`gpx:${p.id}`], y = S.dl[`gpy:${p.id}`]
  return (p.glide || p.drag) && x !== undefined && y !== undefined ? [x, y] : [p.x, p.y]
}
/** A point of the graph by id: where it is drawn, and where it really is (its numbers). */
export function ptById(S: Scene, G: Graph, id: string): { at: Vec; v: Vec } | null {
  const p = G.pts.find(q => q.id === id)
  return p ? { at: ptAt(S, p), v: [p.x, p.y] } : null
}
/** Nothing is being dragged, and every dragged point has settled: numbers worked out from the points can be written. */
export function graphResting(S: Scene, G: Graph): boolean {
  if (S.drag?.kind === "graph") return false
  return G.pts.every(p => { if (!(p.glide || p.drag)) return true; const [x, y] = ptAt(S, p); return Math.abs(x - p.x) < 0.04 && Math.abs(y - p.y) < 0.04 })
}
/** How far a straight line through a and b runs: across the plane and half a unit past it (where the grid fades), else from a to b. */
function extend(G: Graph, a: Vec, b: Vec): Vec[] {
  const m = G.square ? 0.5 * G.xs : 0
  const xa = G.x0 - m, xb = G.x1 + m, ya = G.y0 - m, yb = G.y1 + m
  const dx = b[0] - a[0], dy = b[1] - a[1]
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return [a, b]
  // the stretch of t (a + t(b − a)) that stays inside the box
  let t0 = -Infinity, t1 = Infinity
  for (const [d, p, lo, hi] of [[dx, a[0], xa, xb], [dy, a[1], ya, yb]] as [number, number, number, number][]) {
    if (Math.abs(d) < 1e-12) { if (p < lo || p > hi) return [a, b]; continue }
    const u0 = (lo - p) / d, u1 = (hi - p) / d
    t0 = Math.max(t0, Math.min(u0, u1)); t1 = Math.min(t1, Math.max(u0, u1))
  }
  if (!(t1 > t0)) return [a, b]
  return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]]
}
/** The points a line is drawn through now (a line through two points follows them; an `ext` line runs across the plane). */
export function linePts(S: Scene, G: Graph, l: GLine): Vec[] {
  let ps = l.pts
  if (l.thru) {
    const a = ptById(S, G, l.thru[0]), b = ptById(S, G, l.thru[1])
    ps = a && b ? [a.at, b.at] : []
  }
  if (l.ext && ps.length >= 2) return extend(G, ps[0], ps[ps.length - 1])
  return ps
}
/** A step's two corners now: from its points (as they are drawn), else its own a and b. */
export function triEnds(S: Scene, G: Graph, r: GTri): { a: Vec; b: Vec; va: Vec; vb: Vec } {
  const pa = r.from ? ptById(S, G, r.from) : null, pb = r.to ? ptById(S, G, r.to) : null
  return { a: pa?.at ?? r.a, b: pb?.at ?? r.b, va: pa?.v ?? r.a, vb: pb?.v ?? r.b }
}
/** How far a counted step has got: units of the run counted, then units of the rise. */
export function triCount(S: Scene, G: Graph, r: GTri): { run: number; rise: number; runN: number; riseN: number } {
  const { va, vb } = triEnds(S, G, r)
  const runN = Math.abs(vb[0] - va[0]), riseN = Math.abs(vb[1] - va[1]), per = r.count ?? 0.5
  const t = S.time - r.t0
  return { run: clamp(t / per, 0, runN), rise: clamp((t - runN * per - 0.35) / per, 0, riseN), runN, riseN }
}
const fmtV = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(Number(v.toFixed(2))))
/** The run's and rise's sizes written on a step: given, or (auto) worked out from where its points really are. */
export function triTexes(S: Scene, G: Graph, r: GTri): { run?: string; rise?: string } {
  if (!r.auto) return { run: r.runTex, rise: r.riseTex }
  const { va, vb } = triEnds(S, G, r)
  const run = vb[0] - va[0], rise = vb[1] - va[1]
  const n = (v: number) => (v < 0 ? `-${fmtV(-v)}` : fmtV(v))
  return { run: r.words ? (r.runTex ?? "run").replace("#", n(run)) : n(run), rise: r.words ? (r.riseTex ?? "rise").replace("#", n(rise)) : n(rise) }
}

/** How far along a line the pen is (0 to 1), and the point it has reached. */
export function penOf(S: Scene, l: GLine, g: GGeom): { e: number; at: Vec; len: number; lens: number[] } {
  const wpts = S.graph ? linePts(S, S.graph, l) : l.pts
  const scr = wpts.map(p => g.P(p[0], p[1]))
  const lens = scr.slice(1).map((p, i) => Math.hypot(p[0] - scr[i][0], p[1] - scr[i][1]))
  const len = lens.reduce((s, x) => s + x, 0)
  const e = clamp((S.time - l.t0) / Math.max(0.01, l.dur), 0, 1)
  const want = e * len
  let run = 0
  for (let i = 0; i < lens.length; i++) {
    if (run + lens[i] >= want - 1e-9) { const u = lens[i] ? (want - run) / lens[i] : 1; return { e, at: [wpts[i][0] + (wpts[i + 1][0] - wpts[i][0]) * u, wpts[i][1] + (wpts[i + 1][1] - wpts[i][1]) * u], len, lens } }
    run += lens[i]
  }
  return { e, at: wpts[wpts.length - 1] ?? [0, 0], len, lens }
}
/** The area under a polyline from its start to x (for a speed-time road). */
function areaTo(pts: Vec[], x: number) {
  let a = 0
  for (let i = 0; i + 1 < pts.length; i++) {
    const [xa, ya] = pts[i], [xb, yb] = pts[i + 1]
    if (x <= xa) break
    const xe = Math.min(x, xb), ye = xb === xa ? yb : ya + ((yb - ya) * (xe - xa)) / (xb - xa)
    a += ((ya + ye) / 2) * (xe - xa)
  }
  return a
}
/** Where the walker on the road is (0 at the start, 1 at the far end). */
export function roadAt(S: Scene, G: Graph, g: GGeom): { u: number; now: number } | null {
  const R = G.road
  const l = R && G.lines.find(x => x.id === R.line)
  if (!R || !l) return null
  const p = penOf(S, l, g)
  if (R.mode === "dist") return { u: clamp((p.at[1] - G.y0) / (G.y1 - G.y0), 0, 1), now: p.at[0] }
  const whole = areaTo(l.pts, l.pts[l.pts.length - 1][0])
  return { u: whole > 0 ? clamp(areaTo(l.pts, p.at[0]) / whole, 0, 1) : 0, now: p.at[0] }
}

/** A bracket asked for under a line that lies on the time axis goes over it instead, clear of the axis's numbers. */
export const spanBelow = (G: Graph, s: GSpan) => !!s.below && s.y > G.y0 + 1e-9
/** The numbers and words on the graph. */
export function graphLabels(S: Scene, L: Layout, out: Lab[]) {
  const G = S.graph
  if (!G || G.vis.v < 0.01) return
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  if (g.none) return
  const op = G.vis.v
  const sz = g.sz
  const fadeIn = (t0: number, d = 0.5) => clamp((S.time - t0) / d, 0, 1)
  // on a narrow graph, write every second (or third) value so they never touch; the paper's own few values always show
  const plainW = (tex: string) => tex.replace(/\\[a-z]+|[{}]/g, "").length * sz * 0.56 + 8
  const xEvery = G.xTicks ? 1 : Math.max(1, Math.ceil(Math.max(...g.ticks.x.map(t => plainW(t.tex))) / (G.xs * g.ux)))
  const yEvery = G.yTicks ? 1 : Math.max(1, Math.ceil((sz * 1.2) / (G.ys * g.uy)))
  // the paper's own values: a 0 that would touch a value next to it gives way (the 1 of a line that starts at 1 matters more)
  const crowded = (t: GTick, ts: GTick[], px: (v: number) => number, room: number) => t.v === 0 && ts.some(u => u !== t && Math.abs(px(u.v) - px(t.v)) < room)
  // where the axes are: through the origin when it is on the graph, else along the edges
  const yAxV = G.y0 <= 0 && G.y1 >= 0 ? 0 : G.y0, xAxV = G.x0 <= 0 && G.x1 >= 0 ? 0 : G.x0
  const ay = g.P(0, yAxV)[1], ax = g.P(xAxV, 0)[0]
  // axes through the origin write one 0 (or O) there, not one on each axis
  const both = G.mid && G.x0 <= 0 && G.x1 >= 0 && G.y0 <= 0 && G.y1 >= 0
  const xNumY = G.mid ? ay + sz * 1.0 : g.Y1 + sz * 1.0
  // a sketch's few values are what it is for: written clearly
  const tickCol = G.sketch ? CHALKISH : DIM, tickSz = G.sketch ? sz * 1.2 : sz
  const yNumX = (w: number) => (G.mid ? ax : g.X0) - sz * (0.45 + 0.31 * w)
  g.ticks.x.forEach((t, i) => {
    if (t.v < G.x0 - 1e-9 || t.v > G.x1 + 1e-9 || i % xEvery) return
    if (both && Math.abs(t.v) < 1e-9) return
    if (G.xTicks && crowded(t, g.ticks.x, v => g.P(v, G.y0)[0], plainW(t.tex)))  return
    out.push({ key: `gx-${t.v}`, tex: t.tex, col: tickCol, at: [g.P(t.v, G.y0)[0] + (G.mid && Math.abs(t.v - xAxV) < 1e-9 ? sz * 0.5 : 0), xNumY + (G.sketch ? sz * 0.25 : 0)], size: tickSz, op: op * 0.95, exact: true, fade: 0.4 })
  })
  g.ticks.y.forEach((t, i) => {
    if (t.v < G.y0 - 1e-9 || t.v > G.y1 + 1e-9 || i % yEvery) return
    if (both && Math.abs(t.v) < 1e-9) return
    if (G.yTicks && crowded(t, g.ticks.y, v => g.P(G.x0, v)[1], sz * 1.15)) return
    // with axes through the middle, a number just under the x-axis would sit on its numbers: it gives way (not on a sketch, whose few values matter)
    if (G.mid && !G.sketch && G.y0 < 0 && t.v < 0 && Math.abs(g.P(G.x0, t.v)[1] - ay) < sz * 1.6) return
    const w = t.tex.replace(/\\[a-z]+|[{}]/g, "").length
    out.push({ key: `gy-${t.v}`, tex: t.tex, col: tickCol, at: [yNumX(w) - (G.sketch ? sz * 0.35 : 0), g.P(G.x0, t.v)[1]], size: tickSz, op: op * 0.95, exact: true, fade: 0.4 })
  })
  const oAt: Vec = [ax - sz * 0.7, ay + sz * 0.95]
  const nearO = out.some(l => (l.key.startsWith("gy-") || l.key.startsWith("gx-")) && Math.abs(l.at[0] - oAt[0]) < sz * 1.5 && Math.abs(l.at[1] - oAt[1]) < sz * 1.15)
  if (G.origin && both && !nearO) out.push({ key: "g-o", tex: G.origin, col: DIM, at: oAt, size: sz * (G.origin === "O" ? 1.1 : 1), op: op * 0.95, exact: true, fade: 0.4 })
  if (G.mid) {
    // x and y at the arrows' ends, as the paper writes them
    const past = G.square ? g.ux * G.xs * 0.5 + 10 : 12
    out.push({ key: "g-xn", tex: G.xName, col: QUIET, at: [g.X1 + past + sz * 0.95, ay], size: sz * 1.15, op, exact: true, fade: 0.4 })
    out.push({ key: "g-yn", tex: G.yName, col: QUIET, at: [ax, g.Y0 - past - sz * 0.9], size: sz * 1.15, op, exact: true, fade: 0.4 })
  } else {
    if (!g.tight) out.push({ key: "g-xn", tex: G.xName, col: QUIET, at: [(g.X0 + g.X1) / 2, g.Y1 + sz * 2.4], size: sz * 1.05, op, phrase: true, exact: true, fade: 0.4 })
    if (!g.tight) out.push({ key: "g-yn", tex: G.yName, col: QUIET, at: [g.X0 + Math.min(sz * 0.4 * G.yName.length, (g.X1 - g.X0) / 2), g.Y0 - sz * 1.15], size: sz * 1.05, op, phrase: true, exact: true, fade: 0.4 })
  }
  // the table: names in the first column, the values in theirs
  if (G.table && g.table) {
    const T = G.table, tg = g.table
    const e = fadeIn(T.t0, 0.5)
    const tsz = sz * (isCompact(S) ? 1.08 : 1.25)
    out.push({ key: "gtb-x", tex: "x", col: QUIET, at: [tg.x0 + tg.labW / 2, tg.cy(0)], size: tsz, op: op * e, exact: true })
    out.push({ key: "gtb-y", tex: "y", col: QUIET, at: [tg.x0 + tg.labW / 2, tg.cy(1)], size: tsz, op: op * e, exact: true })
    T.xs.forEach((v, i) => out.push({ key: `gtx-${i}`, tex: v, col: CHALKISH, at: [tg.cx(i), tg.cy(0)], size: tsz, op: op * e, exact: true }))
    T.ys.forEach((v, i) => { if (v !== null) out.push({ key: `gty-${i}-${v}`, tex: v, col: T.ok?.includes(i) ? GREENISH : CHALKISH, at: [tg.cx(i), tg.cy(1)], size: tsz, op: op * e, exact: true, fade: 0.5 }) })
  }
  for (const r of G.reads) {
    // each value comes when its dashed line reaches the axis
    const e = clamp((S.time - r.t0) / 1.6, 0, 1)
    const [px, py] = g.P(r.x, r.y)
    const xDone = r.from === "x" ? 0.05 : 1, yDone = r.from === "x" ? 1 : 0.05
    if (r.xTex) out.push({ key: `gr-x${r.id}`, tex: r.xTex, col: r.col, at: [px, (G.mid ? ay + (r.y < yAxV ? -sz * 1.0 : sz * 1.0) : g.Y1 + sz * 1.0)], size: sz * 1.12, op: op * clamp((e - xDone + 0.05) / 0.1, 0, 1), exact: true })
    if (r.yTex) out.push({ key: `gr-y${r.id}`, tex: r.yTex, col: r.col, at: [(G.mid ? ax + (r.x < xAxV ? sz * (0.5 + 0.34 * r.yTex.replace(/\\[a-z]+|[{}]/g, "").length) : -sz * (0.5 + 0.34 * r.yTex.replace(/\\[a-z]+|[{}]/g, "").length)) : g.X0 - sz * (0.5 + 0.34 * r.yTex.replace(/\\[a-z]+|[{}]/g, "").length)), py], size: sz * 1.12, op: op * clamp((e - yDone + 0.05) / 0.1, 0, 1), exact: true })
  }
  const resting = graphResting(S, G)
  // a plane keeps its labels clear of each other: boxes of what is written so far
  const plainLen = (t: string) => t.replace(/\\color\{[^}]*\}/g, "").replace(/\\[a-zA-Z]+|[{}$]/g, "").length
  const boxOf = (at: Vec, t: string, size: number): [number, number, number, number] => { const w = (plainLen(t) * 0.55 + 0.5) * size, h = size * 1.3; return [at[0] - w / 2, at[1] - h / 2, at[0] + w / 2, at[1] + h / 2] }
  const hits = (b: number[], c: number[]) => b[0] < c[2] && c[0] < b[2] && b[1] < c[3] && c[1] < b[3]
  if (G.square) {
    // a y number that would touch an x number (near the origin on a small plane) gives way
    const xs = out.filter(l => /^(gx-|g-o)/.test(l.key)).map(l => boxOf(l.at, l.tex, l.size))
    for (let i = out.length - 1; i >= 0; i--) if (out[i].key.startsWith("gy-") && xs.some(c => hits(boxOf(out[i].at, out[i].tex, out[i].size), c))) out.splice(i, 1)
  }
  const ticks = G.square ? out.filter(l => /^(gx-|gy-|g-o|g-xn|g-yn)/.test(l.key)).map(l => boxOf(l.at, l.tex, l.size)) : []
  /** the first place that clears the axes' numbers and names (on a plane), else the first */
  const clear = (cands: Vec[], tex: string, size: number): Vec => {
    if (!G.square) return cands[0]
    const q = cands.find(c0 => !ticks.some(c => hits(boxOf(c0, tex, size), c))) ?? cands[0]
    // what is placed is in the way of the next one
    ticks.push(boxOf(q, tex, size))
    return q
  }
  for (const r of G.tris) {
    const ends = triEnds(S, G, r)
    const [ax, ay] = g.P(ends.a[0], ends.a[1]), [bx, by] = g.P(ends.b[0], ends.b[1])
    const e = clamp((S.time - r.t0) / 1.6, 0, 1)
    const tx = triTexes(S, G, r)
    if (r.count) {
      const k = triCount(S, G, r)
      tx.run = k.run >= 1 ? String(Math.floor(k.run + 1e-9)) : undefined
      tx.rise = k.rise >= 1 ? String(Math.floor(k.rise + 1e-9) * (ends.vb[1] < ends.va[1] ? -1 : 1)) : undefined
    }
    // worked-out sizes are written only when nothing is moving (numbers changing under a finger look cheap)
    const still = r.auto ? (resting ? 1 : 0) : 1
    // the run's size under it, or over it when it lies on the time axis (clear of the axis's numbers);
    // on a plane the run's size goes under it, unless the run lies along the x-axis (its numbers are there)
    let under = G.square ? Math.abs(ends.a[1]) > 1e-9 : by < ay && ends.a[1] > G.y0 + 1e-9
    // a run just above the x-axis would put its size on the axis's numbers: it goes over the run instead
    const axisY = g.P(0, 0)[1]
    if (G.square && under && axisY > ay && axisY - ay < sz * 2.9) under = false
    const rsz = sz * (r.words ? 1.05 : 1.15)
    if (tx.run && still && Math.abs(bx - ax) > 2) {
      const mx = (ax + bx) / 2, d = under ? sz * 1.2 : -sz * 1.2, q4 = (bx - ax) / 4
      out.push({ key: `gt-r${r.id}`, tex: tx.run, col: r.runCol, at: clear([[mx, ay + d], [mx, ay - d], [mx + q4, ay + d], [mx - q4, ay + d], [mx + q4, ay - d], [mx - q4, ay - d]], tx.run, rsz), size: rsz, op: op * still * clamp((e - 0.4) / 0.15, 0, 1), exact: true, phrase: r.words, fade: r.auto ? 0.35 : undefined })
    }
    // the rise's size outside the triangle: right of a rise on the right, left of a rise on the left
    let side = bx >= ax ? 1 : -1
    const rw = sz * ((G.square ? 0.85 : 0.7) + 0.3 * (tx.rise ?? "").replace(/\\[a-z]+|[{}$]/g, "").length)
    if (bx + side * rw * 1.6 > S.w - 6 || bx + side * rw * 1.6 < 6) side = -side
    // on a plane, a rise crossing the x-axis keeps its size off the axis's numbers
    let ly = (ay + by) / 2
    const numsY = axisY + sz
    if (G.square && Math.abs(ly - numsY) < sz * 1.3 && Math.abs(by - ay) > sz * 4.2) ly = ly < numsY ? numsY - sz * 1.35 : numsY + sz * 1.35
    if (tx.rise && still && Math.abs(by - ay) > 2) out.push({ key: `gt-u${r.id}`, tex: tx.rise, col: r.riseCol, at: clear([[bx + side * rw, ly], [bx - side * rw, ly], [bx + side * rw, ly + (by - ay) / 4], [bx + side * rw, ly - (by - ay) / 4]], tx.rise, rsz), size: rsz, op: op * still * clamp((e - 0.9) / 0.1, 0, 1), exact: true, phrase: r.words, fade: r.auto ? 0.35 : undefined })
  }
  // points' names; on a plane each takes the first side that is clear of the axes' numbers and names, the steps' sizes and other names
  const taken = G.square ? out.filter(l => /^(gx-|gy-|g-o|g-xn|g-yn|gt-|gtb|gtx|gty)/.test(l.key) && l.op > 0.01).map(l => boxOf(l.at, l.tex, l.size)) : []
  // the lines and steps drawn on a plane, as screen segments (a name should not sit across one)
  const strokes: [Vec, Vec][] = []
  if (G.square) {
    for (const l of G.lines) { const lp = linePts(S, G, l).map(q => g.P(q[0], q[1])); for (let i = 0; i + 1 < lp.length; i++) strokes.push([lp[i], lp[i + 1]]) }
    for (const r of G.tris) { const en = triEnds(S, G, r); const a0 = g.P(en.a[0], en.a[1]), c0 = g.P(en.b[0], en.a[1]), b0 = g.P(en.b[0], en.b[1]); strokes.push([a0, c0], [c0, b0]) }
  }
  for (const p of G.pts) {
    if (!p.tex) continue
    const at = ptAt(S, p)
    const [px, py] = g.P(at[0], at[1])
    const d = sz * 1.25
    // a long label (a name with its coordinates) sits further out to the side, its near edge by the point
    const offs = (t: string): Record<string, Vec> => {
      const wide = G.square ? Math.max(0, plainLen(t) - 2) * sz * 0.3 : 0
      return { n: [0, -d], s: [0, d], e: [d * 1.1 + wide, 0], w: [-d * 1.1 - wide, 0], ne: [d * 0.85 + wide, -d * 0.85], nw: [-d * 0.85 - wide, -d * 0.85], se: [d * 0.85 + wide, d * 0.85], sw: [-d * 0.85 - wide, d * 0.85] }
    }
    const want = p.side ?? "nw"
    let tex = p.tex
    let o = offs(tex)[want]
    if (G.square) {
      // the side it had last frame first (a label never hops while its side is still clear)
      const mem = sideMem.get(S) ?? new Map<string, string>()
      sideMem.set(S, mem)
      const tries = [...(mem.has(p.id) ? [mem.get(p.id)!] : []), want, "ne", "nw", "se", "sw", "e", "w", "n", "s"]
      // with no side clear, a name with its coordinates keeps just its name (the coordinates are on the card)
      const cut = tex.indexOf("\\,(")
      const texes = cut > 0 ? [tex, tex.slice(0, cut)] : [tex]
      let found = false
      // first a side that no line or step crosses either, then one clear of the other labels only
      for (const strict of [true, false]) {
        for (const t of texes) {
          const off = offs(t)
          for (const sd of tries) {
            const b = boxOf([px + off[sd][0], py + off[sd][1]], t, sz * 1.15)
            if (b[0] < 4 || b[2] > S.w - 4) continue
            if (taken.some(c => hits(b, c))) continue
            if (strict && strokes.some(([q0, q1]) => segHitsBox(q0, q1, b))) continue
            o = off[sd]; tex = t; mem.set(p.id, sd); found = true; break
          }
          if (found) break
        }
        if (found) break
      }
      taken.push(boxOf([px + o[0], py + o[1]], tex, sz * 1.15))
    }
    out.push({ key: `gp-${p.id}`, tex, col: p.drag ? "#fff067" : p.col, at: [px + o[0], py + o[1]], size: sz * 1.15, op: op * fadeIn(p.t0), exact: true, pulse: p.pulse, phrase: p.phrase })
  }
  for (const a of G.areas) {
    if (!a.tex) continue
    const c = a.labAt ? g.P(a.labAt[0], a.labAt[1]) : centroid(a.pts.map(p => g.P(p[0], p[1])))
    out.push({ key: `ga-${a.id}`, tex: a.tex, col: a.col, at: c, size: sz * 1.15, op: op * fadeIn(a.t0 + 0.4), exact: true })
  }
  for (const s of G.spans) {
    const [xa, y] = g.P(s.x0, s.y), [xb] = g.P(s.x1, s.y)
    out.push({ key: `gs-${s.id}`, tex: s.tex, col: s.col, at: [(xa + xb) / 2, y + (spanBelow(G, s) ? sz * 2.1 : -sz * 2.1)], size: sz * 1.1, op: op * fadeIn(s.t0 + 0.5), exact: true })
  }
  for (const l of G.lines) {
    if (!l.name) continue
    const lp = linePts(S, G, l)
    if (!lp.length) continue
    // a line across the plane is named just inside the grid where it leaves it (on the side it rises to)
    let last = lp[lp.length - 1]
    if (l.ext && lp.length >= 2) {
      const [a, b] = lp, m = 0.85
      const u = Math.max(0, Math.min(1, 1 - m / Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]))))
      last = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    }
    const [px, py] = g.P(last[0], last[1])
    out.push({ key: `gl-${l.id}`, tex: l.name, col: l.col, at: [G.square ? Math.min(px + sz * 1.3, g.X1 + sz * 0.6) : Math.min(px + sz * 1.6, g.X1 + sz), py - sz * 0.9], size: sz * 1.1, op: op * fadeIn(l.t0 + l.dur), phrase: true, exact: true })
  }
  if (G.road && g.road) {
    out.push({ key: "g-r0", tex: G.road.names[0], col: QUIET, at: [g.road.x0, g.road.y - sz * 1.25], size: sz * 1.15, op, phrase: true, exact: true })
    out.push({ key: "g-r1", tex: G.road.names[1], col: QUIET, at: [g.road.x1, g.road.y - sz * 1.25], size: sz * 1.15, op, phrase: true, exact: true })
  }
}
/** Does a segment pass through a box (shrunk a little, so a line only grazing its edge does not count)? */
function segHitsBox(a: Vec, b: Vec, box: number[]): boolean {
  const x0 = box[0] + 3, y0 = box[1] + 3, x1 = box[2] - 3, y1 = box[3] - 3
  let t0 = 0, t1 = 1
  const dx = b[0] - a[0], dy = b[1] - a[1]
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]] as [number, number][]) {
    if (Math.abs(p) < 1e-12) { if (q < 0) return false; continue }
    const r = q / p
    if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r)
    if (t0 > t1) return false
  }
  return true
}
/** The side each point's name last took, per scene. */
const sideMem = new WeakMap<Scene, Map<string, string>>()
const centroid = (ps: Vec[]): Vec => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]

/** A tap on the graph, if it is listening: a place on the grid, a section of a line, or an area. */
export function graphTap(S: Scene, p: Vec, L: Layout): boolean {
  const G = S.graph
  if (!G || !G.tap || !S.onGraph || G.vis.t < 0.5) return false
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  if (g.none) return false
  if (G.tap === "grid") {
    if (p[0] < g.X0 - 16 || p[0] > g.X1 + 16 || p[1] < g.Y0 - 16 || p[1] > g.Y1 + 16) return false
    const [wx, wy] = g.at(p[0], p[1])
    const x = clamp(Math.round((wx - G.x0) / G.snap[0]) * G.snap[0] + G.x0, G.x0, G.x1)
    const y = clamp(Math.round((wy - G.y0) / G.snap[1]) * G.snap[1] + G.y0, G.y0, G.y1)
    S.onGraph(S, { x: Number(x.toFixed(6)), y: Number(y.toFixed(6)) })
    return true
  }
  if (G.tap === "line") {
    let best: { line: string; seg: number; d: number } | null = null
    for (const l of G.lines) { const lp = linePts(S, G, l); for (let i = 0; i + 1 < lp.length; i++) {
      const a = g.P(lp[i][0], lp[i][1]), b = g.P(lp[i + 1][0], lp[i + 1][1])
      const d = segDist(p, a, b)
      if (d < 30 && (!best || d < best.d)) best = { line: l.id, seg: i, d }
    } }
    if (!best) return false
    S.onGraph(S, { line: best.line, seg: best.seg })
    return true
  }
  for (const a of [...G.areas].reverse()) {
    if (inPoly(p, a.pts.map(q => g.P(q[0], q[1])))) { S.onGraph(S, { area: a.id }); return true }
  }
  return false
}
const segDist = (p: Vec, a: Vec, b: Vec) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy
  const u = l2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1) : 0
  return Math.hypot(p[0] - (a[0] + u * dx), p[1] - (a[1] + u * dy))
}
function inPoly(p: Vec, ps: Vec[]) {
  let inside = false
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const [xi, yi] = ps[i], [xj, yj] = ps[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
/** The screen point of a world point (test hook). */
export function graphPoint(S: Scene, L: Layout, x: number, y: number): Vec | null {
  if (!S.graph) return null
  return graphGeom(S, S.graph, drawnBox(S, L, "graph")).P(x, y)
}

// ── curves, and the three drags ──────────────────────────────────────────

/**
 * A curve y = f(x) as pen lines: sampled finely, cut where it leaves the
 * graph by more than a little (or jumps, at an asymptote), so each piece is
 * its own line drawn in turn. Durations share `dur` by length.
 */
export function curveLines(id: string, f: (x: number) => number, o: { x0: number; x1: number; y0: number; y1: number; col: string; at?: number; dur?: number; n?: number; lit?: number[]; dash?: boolean }): (Omit<GLine, "t0" | "dur"> & { at: number; dur: number })[] {
  const n = o.n ?? 240
  // pieces run just past the edge (the plot clips them), no further, so the picture keeps to its room
  const span = o.y1 - o.y0, lo = o.y0 - span * 0.02, hi = o.y1 + span * 0.02
  const runs: Vec[][] = []
  let cur: Vec[] = []
  let prev: number | null = null
  for (let i = 0; i <= n; i++) {
    const x = o.x0 + ((o.x1 - o.x0) * i) / n
    const y = f(x)
    const okY = Number.isFinite(y) && y >= lo && y <= hi
    const jump = prev !== null && Number.isFinite(y) && Math.abs(y - prev) > span * 0.6
    if (!okY || jump) {
      if (okY && jump) { if (cur.length > 1) runs.push(cur); cur = [[x, y]] }
      else {
        // run the piece to the edge it left by, so it does not stop short
        if (cur.length && Number.isFinite(y)) cur.push([x, clamp(y, lo, hi)])
        if (cur.length > 1) runs.push(cur)
        cur = []
      }
    } else {
      if (!cur.length && prev !== null && Number.isFinite(prev) && i > 0) cur.push([o.x0 + ((o.x1 - o.x0) * (i - 1)) / n, clamp(prev, lo, hi)])
      cur.push([x, y])
    }
    prev = Number.isFinite(y) ? y : null
  }
  if (cur.length > 1) runs.push(cur)
  const lens = runs.map(r => r.length)
  const tot = lens.reduce((a, b) => a + b, 0) || 1
  const dur = o.dur ?? 2.2
  let at = o.at ?? 0.3
  return runs.map((pts, k) => {
    const d = (dur * lens[k]) / tot
    const l = { id: runs.length > 1 ? `${id}${k}` : id, pts, col: o.col, at, dur: Math.max(0.01, d), lit: o.lit, dash: o.dash }
    at += d
    return l
  })
}

/** The part of a line drawn so far by a trace: everything left of x. */
export function cutX(pts: Vec[], x: number): Vec[] {
  const out: Vec[] = []
  for (let i = 0; i < pts.length; i++) {
    if (pts[i][0] <= x) { out.push(pts[i]); continue }
    if (i > 0) { const [xa, ya] = pts[i - 1], [xb, yb] = pts[i]; out.push([x, ya + ((yb - ya) * (x - xa)) / (xb - xa || 1)]) }
    break
  }
  return out
}

/** Where a ruler is drawn: through its point, along its gradient, its two ends (world). */
export function rulerEnds(R: GRuler): [Vec, Vec] {
  const [a, b] = R.at
  return [[a - R.len, b - R.m * R.len], [a + R.len, b + R.m * R.len]]
}
/** Where a ruler cuts its curve, away from the point it turns about (none when it is the tangent). */
export function rulerCuts(R: GRuler, G: Graph): number[] {
  const out: number[] = []
  const gap = (G.x1 - G.x0) * 0.04
  const d = (x: number) => R.f(x) - (R.at[1] + R.m * (x - R.at[0]))
  const n = 400
  let px = G.x0, pd = d(px)
  for (let i = 1; i <= n; i++) {
    const x = G.x0 + ((G.x1 - G.x0) * i) / n
    const v = d(x)
    if (Number.isFinite(v) && Number.isFinite(pd) && Math.sign(v) !== Math.sign(pd) && Math.abs(v - pd) < (G.y1 - G.y0)) {
      // bisect it
      let a = px, b = x
      for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (Math.sign(d(m)) === Math.sign(d(a))) a = m; else b = m }
      const r = (a + b) / 2
      const y = R.f(r)
      // only where the ruler itself reaches
      if (Math.abs(r - R.at[0]) > gap && Math.abs(r - R.at[0]) <= R.len && y >= G.y0 && y <= G.y1) out.push(r)
    }
    px = x; pd = v
  }
  return out
}
/** A ruler touches when its gradient is the tangent's (it clicks on within a few degrees on the screen). */
export const rulerTouches = (R: GRuler) => Math.abs(R.m - R.want) < 1e-9

export type GDrag = "trace" | "ruler" | "handle" | `pt:${string}`
/** A finger down on something of the graph that can be dragged. */
export function graphDown(S: Scene, p: Vec, L: Layout, touch: boolean): GDrag | null {
  const G = S.graph
  if (!G || G.vis.t < 0.5) return null
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  if (g.none) return null
  const tol = touch ? 34 : 24
  // a point to drag: the nearest one under the finger
  {
    let best: GPt | null = null, bd = Infinity
    for (const q of G.pts) {
      if (!q.drag) continue
      const at = ptAt(S, q), s = g.P(at[0], at[1])
      const d = Math.hypot(p[0] - s[0], p[1] - s[1])
      if (d < tol + 10 && d < bd) { bd = d; best = q }
    }
    if (best) return `pt:${best.id}`
  }
  if (G.handle) {
    const h = g.P(G.handle.x, G.handle.y)
    if (Math.hypot(p[0] - h[0], p[1] - h[1]) < tol + 10 || (Math.abs(p[0] - h[0]) < tol && p[1] > g.Y0 - 10 && p[1] < g.Y1 + 10)) { handleTo(S, G, g, p); return "handle" }
  }
  if (G.ruler?.turn) {
    const [e0, e1] = rulerEnds(G.ruler).map(q => g.P(q[0], q[1]))
    const near = (q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1]) < tol + 16
    // either end, or anywhere along it away from its middle
    const c = g.P(G.ruler.at[0], G.ruler.at[1])
    if (near(e0) || near(e1) || (segDist(p, e0, e1) < tol && Math.hypot(p[0] - c[0], p[1] - c[1]) > 30)) { rulerTo(S, G, g, p); return "ruler" }
  }
  if (G.trace) {
    if (p[0] > g.X0 - 30 && p[0] < g.X1 + 30 && p[1] > g.Y0 - 40 && p[1] < g.Y1 + 40) { traceTo(S, G, g, p); return "trace" }
  }
  return null
}
export function graphMove(S: Scene, p: Vec, L: Layout, what: GDrag) {
  const G = S.graph
  if (!G) return
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  if (what.startsWith("pt:")) ptTo(S, G, g, p, what.slice(3))
  else if (what === "handle") handleTo(S, G, g, p)
  else if (what === "ruler") rulerTo(S, G, g, p)
  else traceTo(S, G, g, p)
}
/** A dragged point goes where the lesson's snap puts the finger's place (by default the nearest whole-number point on the grid). */
function ptTo(S: Scene, G: Graph, g: GGeom, p: Vec, id: string) {
  const q = G.pts.find(x => x.id === id)
  if (!q?.drag) return
  const [wx, wy] = g.at(p[0], p[1])
  const to = q.drag.snap ? q.drag.snap(wx, wy) : [clamp(Math.round(wx), G.x0, G.x1), clamp(Math.round(wy), G.y0, G.y1)] as Vec
  if (!to) return
  const x = Number(to[0].toFixed(6)), y = Number(to[1].toFixed(6))
  if (x !== q.x || y !== q.y) { q.x = x; q.y = y; S.onPtDrag?.(S, id, x, y, false) }
}
export function graphUp(S: Scene, what: GDrag) {
  const G = S.graph
  if (!G) return
  if (what.startsWith("pt:")) { const q = G.pts.find(x => x.id === what.slice(3)); if (q) S.onPtDrag?.(S, q.id, q.x, q.y, true); return }
  if (what === "handle" && G.handle) S.onGraphDrag?.(S, "handle", G.handle.y, true)
  if (what === "ruler" && G.ruler) S.onGraphDrag?.(S, "ruler", G.ruler.m, true)
  if (what === "trace" && G.trace) S.onGraphDrag?.(S, "trace", G.trace.u, true)
}
function handleTo(S: Scene, G: Graph, g: GGeom, p: Vec) {
  const H = G.handle!
  const v = clamp(Number((Math.round(g.at(p[0], p[1])[1] / H.snap) * H.snap).toFixed(6)), H.lo, H.hi)
  if (v !== H.y) { H.y = v; S.onGraphDrag?.(S, "handle", v, false) }
}
function rulerTo(S: Scene, G: Graph, g: GGeom, p: Vec) {
  const R = G.ruler!
  const c = g.P(R.at[0], R.at[1])
  const dx = p[0] - c[0], dy = p[1] - c[1]
  if (Math.hypot(dx, dy) < 12) return
  // the finger's direction on the screen, as a gradient on the graph; a nearly upright ruler is held back
  let ang = Math.atan2(-dy, dx)
  if (ang > Math.PI / 2) ang -= Math.PI
  if (ang < -Math.PI / 2) ang += Math.PI
  ang = clamp(ang, -1.45, 1.45)
  const want = Math.atan(R.want * g.uy / g.ux)
  const m = Math.abs(ang - want) < (4 * Math.PI) / 180 ? R.want : (Math.tan(ang) * g.ux) / g.uy
  if (m !== R.m) { R.m = m; S.onGraphDrag?.(S, "ruler", m, false) }
}
function traceTo(S: Scene, G: Graph, g: GGeom, p: Vec) {
  const T = G.trace!
  const l = G.lines.find(x => x.id === T.line)
  if (!l || l.pts.length < 2) return
  const xa = l.pts[0][0], xb = l.pts[l.pts.length - 1][0]
  const wx = g.at(p[0], p[1])[0]
  const u = clamp((wx - xa) / (xb - xa), 0, 1)
  // the pen follows the finger forwards only, a little at a time (a jump across the graph does not draw it)
  const step = 0.09
  if (u > T.u && u - T.u < step + 0.04) {
    T.u = u > 0.985 ? 1 : u
    S.onGraphDrag?.(S, "trace", T.u, false)
  } else if (u > T.u) { T.u = Math.min(1, T.u + step * 0.5); S.onGraphDrag?.(S, "trace", T.u, false) }
}
