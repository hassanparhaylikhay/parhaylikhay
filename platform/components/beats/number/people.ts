/**
 * The people piece of the number board (Unit 9): one dot is one person. The
 * same dots are sorted into boxes, stand in piles, line up in order and fill
 * the bars of a chart, so the student sees where each number comes from.
 *
 * Dots, boxes, lines and labels are placed in the picture's own units, y
 * upwards; a dot has the same size everywhere. A dot that is given a new place
 * glides there (one after another, with `wait`), and a box that is given new
 * edges grows into them. What a beat leaves out fades where it was.
 *
 * The student can tap a dot or a box, carry a dot into a box, or pull a grip
 * (the edge of a bar). The handlers live on the piece, so they go with it.
 */

import { type Vec, type Rect, clamp, dist } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, smooth, isCompact, drawnBox, plainLen, layout, boxTex, boxDone, BLUE, CHALK, GREEN, QUIET } from "./scene"

export interface PDot {
  id: string
  at: Vec
  col?: string
  /** written on it, and under it (a phrase) */
  tex?: string
  word?: string
  /** how much of it is drawn (a pictogram's 0.25, 0.5, 0.75), and drawn empty as the paper has it */
  part?: number
  empty?: boolean
  /** its own size, in the picture's units */
  r?: number
  ring?: string
  /** how strongly it is drawn (else 1): the ones a step is not about are dimmed */
  op?: number
  /** crossed out */
  cross?: boolean
  /** only what is written on it, as in a printed list (a phrase, with `word`), `wide` across for a finger */
  bare?: boolean
  wide?: number
  /** it comes in here, then glides to its place (a number copied from a list) */
  start?: Vec
  /** a coin: when what is on it changes it turns over, this many half turns (an odd number) in this many seconds */
  coin?: { turns: number; secs: number }
  /** drawn as a drawing pin that landed point up, or on its side (it turns over as it falls) */
  pin?: "up" | "side"
}
export interface PBox {
  id: string
  x0: number; x1: number; y0: number; y1: number
  name?: string
  nameAt?: "bottom" | "top" | "left"
  /** a number over its top, or in its middle */
  tex?: string
  texAt?: "over" | "in"
  col?: string
  texCol?: string
  /** how strongly it is filled (else 0.08; 0: only its outline) */
  fill?: number
  edge?: boolean
  dash?: boolean
  /** the student should look at it */
  lit?: boolean
  /** drawn as a bag, open at the top */
  bag?: boolean
  /** with square corners: a part of a bar */
  square?: boolean
  /** its name in this colour, full size however narrow it is (a mark on a scale) */
  tag?: string
  /** a box of a grid: a thin edge, and what is written in it as big as the box has room for */
  cell?: boolean
  /** seconds until what is written in it comes (else with the box) */
  texWait?: number
  /** shaded with lines, as the paper shades what can't happen */
  off?: boolean
  /** the student types in it: which of the answer boxes it is, and the boxes to look along from there */
  box?: number
  along?: string[]
  /** a dice that shows this many spots; it tumbles for `roll` seconds first */
  die?: number
  roll?: number
  /** a finger can go on it: it breathes (else every box that can be tapped does) */
  breathe?: boolean
}
export interface PLine { id: string; a: Vec; b: Vec; /** not straight: through these points. What is added at its end is drawn on from where it was */ pts?: Vec[]; col?: string; w?: number; dash?: boolean; heads?: "end" | "both" }
export interface PLab { id: string; at: Vec; tex: string; col?: string; size?: number; phrase?: boolean; pulse?: boolean; /** it is written from `at` to the right (or ends there), no bigger than the dots beside it, not centred on it */ from?: "left" | "right"; /** never bigger than this many of the picture's units */ fit?: number }
/** Something to pull along: up and down, or left and right. */
export interface PGrip { at: Vec; axis: "x" | "y"; lo: number; hi: number; snap: number }

type Timing = { /** seconds until it comes, or starts to move */ wait?: number; /** seconds it takes to get there */ dur?: number }
interface DotR extends PDot { t0: number; from: Vec; m0: number; md: number; /** the colour it had before, and when it changed */ was?: string; wt?: number; /** a coin: what it showed before, and when it was turned over */ side?: string; ft?: number }
interface BoxR extends PBox { t0: number; from: [number, number, number, number]; m0: number; md: number; /** when what is in it comes, and when it was thrown */ tt: number; rt?: number }
interface LineR extends PLine { t0: number; /** how many of its points were there before */ was?: number; dur?: number }
interface LabR extends PLab { t0: number }
interface Gone { t: number; dots: DotR[]; boxes: BoxR[]; lines: LineR[]; labs: LabR[] }

export interface People {
  dots: DotR[]; boxes: BoxR[]; lines: LineR[]; labs: LabR[]
  x0: number; x1: number; y0: number; y1: number
  r: number
  tap: "dot" | "box" | null
  /** the dots that can be carried */
  drag: string[]
  /** only these can be tapped (left out: every one) */
  only?: string[]
  /** the boxes that can be tapped don't breathe one by one (there are many of them) */
  quiet?: boolean
  grip: PGrip | null
  /** what a test does next: "dot:a", "box:bus" (a tap), "a>bus" (carried there), "grip:4" */
  want?: string
  onTap?: (S: Scene, id: string) => void
  /** let go over a box (null: over none); left where it was, it glides back */
  onDrop?: (S: Scene, id: string, box: string | null) => void
  onGrip?: (S: Scene, v: number, done: boolean) => void
  vis: Spring
  going: Gone[]
}
export interface PeopleSpec {
  dots?: (PDot & Timing)[]; boxes?: (PBox & Timing)[]; lines?: (PLine & Timing)[]; labs?: (PLab & Timing)[]
  /** the part of the picture kept in view: left, right, bottom, top */
  view: [number, number, number, number]
  r?: number
  tap?: People["tap"]; quiet?: boolean; only?: string[]; drag?: string[]; grip?: PGrip; want?: string
  onTap?: People["onTap"]; onDrop?: People["onDrop"]; onGrip?: People["onGrip"]
}
/** Seconds what is taken off takes to fade. */
export const PGONE = 0.45

const lerp = (a: number, b: number, e: number) => a + (b - a) * e
/** Where a dot is now, in the picture's units. */
export function dotAt(S: Scene, d: DotR): Vec {
  if (S.drag?.kind === "people" && S.drag.what === d.id && S.dl[`pdx`] !== undefined) return [S.dl.pdx, S.dl.pdy]
  const e = smooth(clamp((S.time - d.m0) / Math.max(0.01, d.md), 0, 1))
  return [lerp(d.from[0], d.at[0], e), lerp(d.from[1], d.at[1], e)]
}
/** A box's edges now: left, right, bottom, top. */
export function boxAt(S: Scene, b: BoxR): [number, number, number, number] {
  const e = smooth(clamp((S.time - b.m0) / Math.max(0.01, b.md), 0, 1)), to = [b.x0, b.x1, b.y0, b.y1]
  return b.from.map((v, i) => lerp(v, to[i], e)) as [number, number, number, number]
}

/** Put people up. A dot (or a box) that is up already glides to its new place; the others come in. */
export function people(S: Scene, o: PeopleSpec): People {
  const old = S.people && S.people.vis.v > 0.01 ? S.people : null
  if (!old) for (const k of Object.keys(S.dl)) if (k.startsWith("pv:") || k.startsWith("po:")) delete S.dl[k]
  const T = S.time
  const dots = (o.dots ?? []).map((d): DotR => {
    const w = old?.dots.find(q => q.id === d.id)
    if (!w) return { ...d, t0: T + (d.wait ?? (d.start ? 0 : 0.25)), ...(d.start ? { from: d.start, m0: T + (d.wait ?? 0) + 0.1, md: d.dur ?? 0.8 } : { from: d.at, m0: 0, md: 0.01 }) }
    const still = w.at[0] === d.at[0] && w.at[1] === d.at[1]
    return { ...d, t0: w.t0, ...(d.coin && (w.tex !== d.tex || d.coin.turns > 1) ? { side: w.tex, ft: T } : { side: w.side, ft: w.ft }), ...(w.col !== d.col ? { was: w.col, wt: T } : { was: w.was, wt: w.wt }), ...(still ? { from: w.from, m0: w.m0, md: w.md } : { from: dotAt(S, w), m0: T + (d.wait ?? 0), md: d.dur ?? 0.9 }) }
  })
  const boxes = (o.boxes ?? []).map((b): BoxR => {
    const w = old?.boxes.find(q => q.id === b.id), own = [b.x0, b.x1, b.y0, b.y1] as [number, number, number, number]
    const rt = b.roll ? T : w?.die === b.die ? w?.rt : undefined
    if (!w) return { ...b, t0: T + (b.wait ?? 0.25), from: own, m0: 0, md: 0.01, tt: T + (b.texWait ?? 0), rt }
    const still = w.x0 === b.x0 && w.x1 === b.x1 && w.y0 === b.y0 && w.y1 === b.y1
    return { ...b, t0: w.t0, tt: w.tex === b.tex ? w.tt : w.box !== undefined ? T - 1 : T + (b.texWait ?? 0), rt, roll: b.roll ?? (rt === undefined ? undefined : w.roll), ...(still ? { from: w.from, m0: w.m0, md: w.md } : { from: boxAt(S, w), m0: T + (b.wait ?? 0), md: b.dur ?? 0.9 }) }
  })
  const lines = (o.lines ?? []).map((l): LineR => {
    const w = l.pts ? old?.lines.find(q => q.id === l.id && q.pts) : undefined
    return w && w.pts!.length === l.pts!.length ? { ...l, t0: w.t0, was: w.was } : w ? { ...l, t0: T + (l.wait ?? 0), was: w.pts!.length } : { ...l, t0: old?.lines.find(q => q.id === l.id && q.a.join() === l.a.join() && q.b.join() === l.b.join())?.t0 ?? T + (l.wait ?? 0.25) }
  })
  const labs = (o.labs ?? []).map((l): LabR => ({ ...l, t0: old?.labs.find(q => q.id === l.id)?.t0 ?? T + (l.wait ?? 0.4) }))
  const going = (old?.going ?? []).filter(g => T - g.t < PGONE)
  if (old) {
    const g: Gone = {
      t: T,
      dots: old.dots.filter(d => d.t0 < T && !dots.some(q => q.id === d.id)).map(d => ({ ...d, at: dotAt(S, d), from: dotAt(S, d) })),
      boxes: old.boxes.filter(d => d.t0 < T && !boxes.some(q => q.id === d.id)),
      lines: old.lines.filter(d => d.t0 < T && !lines.some(q => q.id === d.id)),
      labs: old.labs.filter(d => d.t0 < T && !labs.some(q => q.id === d.id)),
    }
    if (g.dots.length + g.boxes.length + g.lines.length + g.labs.length) going.push(g)
  }
  const P: People = {
    dots, boxes, lines, labs, going,
    x0: o.view[0], x1: o.view[1], y0: o.view[2], y1: o.view[3], r: o.r ?? 0.4,
    tap: o.tap ?? null, drag: o.drag ?? [], only: o.only, quiet: o.quiet, grip: o.grip ?? null, want: o.want,
    onTap: o.onTap, onDrop: o.onDrop, onGrip: o.onGrip,
    vis: old ? old.vis : spring(),
  }
  P.vis.t = 1
  S.people = P
  return P
}

/** Where the picture is drawn: as big as fits, with the names under, over or beside the boxes. */
export function peopleGeom(S: Scene, P0: People, box: Rect) {
  const P = { ...P0, x0: S.dl["pv:x0"] ?? P0.x0, x1: S.dl["pv:x1"] ?? P0.x1, y0: S.dl["pv:y0"] ?? P0.y0, y1: S.dl["pv:y1"] ?? P0.y1 }
  const compact = isCompact(S), sz = compact ? 15 : 22
  const has = (at: PBox["nameAt"]) => P.boxes.some(b => b.name && (b.nameAt ?? "bottom") === at)
  const left = has("left") ? Math.max(...P.boxes.filter(b => b.name && b.nameAt === "left").map(b => plainLen(b.name!))) * sz * 0.52 + 14 : 6
  const pad = { l: left, r: 6, t: has("top") || P.boxes.some(b => b.tex && b.texAt !== "in") ? sz * 1.6 : 6, b: has("bottom") ? sz * 1.75 : 6 }
  const W = box.x1 - box.x0 - pad.l - pad.r, H = box.y1 - box.y0 - pad.t - pad.b
  const w = P.x1 - P.x0 || 1, h = P.y1 - P.y0 || 1
  const u = Math.max(0.5, Math.min(W / w, H / h, (compact ? 21 : 30) / P.r))
  const X0 = box.x0 + pad.l + (W - u * w) / 2, Y0 = box.y0 + pad.t + (H - u * h) / 2
  return {
    u, sz, left,
    P: (p: Vec): Vec => [X0 + (p[0] - P.x0) * u, Y0 + (P.y1 - p[1]) * u],
    at: (p: Vec): Vec => [P.x0 + (p[0] - X0) / u, P.y1 - (p[1] - Y0) / u],
  }
}
export type PGeom = ReturnType<typeof peopleGeom>

const gripKey = (G: PGrip) => `pg:${G.axis}:${G.at[G.axis === "x" ? 1 : 0]}`
/** Where the grip is drawn: it glides from step to step with what it pulls. */
export const gripAt = (S: Scene, G: PGrip): Vec => { const v = S.dl[gripKey(G)] ?? G.at[G.axis === "x" ? 0 : 1]; return G.axis === "x" ? [v, G.at[1]] : [G.at[0], v] }
/** Ease the view, what is dimmed and what is carried (called each frame). */
export function peopleStep(S: Scene, ez: (key: string, to: number, f?: number) => void) {
  const P = S.people
  if (!P) { for (const k of Object.keys(S.dl)) if (/^p[vog]:|^pd[xy]$/.test(k)) delete S.dl[k]; return }
  for (const k of ["x0", "x1", "y0", "y1"] as const) ez(`pv:${k}`, P[k], 0.09)
  for (const d of P.dots) ez(`po:${d.id}`, d.op ?? 1, 0.1)
  if (P.grip) ez(gripKey(P.grip), P.grip.at[P.grip.axis === "x" ? 0 : 1], 0.35)
  const along = P.boxes.some(b => b.box !== undefined) ? alongNow(S, P) : []
  for (const b of P.boxes) {
    ez(`po:b-${b.id}`, along.includes(b.id) ? Math.max(0.34, b.fill ?? 0) : b.fill ?? 0.08, 0.1)
    if (b.off !== undefined) ez(`po:h-${b.id}`, b.off ? 1 : 0, 0.07)
  }
  if (S.drag?.kind === "people" && S.drag.p && P.drag.includes(S.drag.what)) {
    const at = peopleGeom(S, P, drawnBox(S, layout(S), "people")).at(S.drag.p)
    ez("pdx", at[0], 0.45); ez("pdy", at[1], 0.45)
  }
}

/** The boxes to look along from the one that is being typed in. */
export function alongNow(S: Scene, P: People): string[] {
  const inp = S.input
  return inp?.kind === "multi" && inp.state !== "right" ? P.boxes.find(b => b.box === inp.focus)?.along ?? [] : []
}
/** How wide a coin looks as it turns over, how far up it is (in its own size), and what it shows by then. */
export function coinNow(S: Scene, d: DotR): { w: number; up: number; tex?: string } {
  if (!d.coin || d.ft === undefined) return { w: 1, up: 0, tex: d.tex }
  const e = smooth(clamp((S.time - d.ft) / d.coin.secs, 0, 1)), a = e * d.coin.turns
  if (e >= 1) return { w: 1, up: 0, tex: d.tex }
  // (tossed, it spins too fast to read, until it lands)
  if (d.coin.turns > 1) return { w: Math.abs(Math.cos(Math.PI * a)), up: Math.sin(Math.PI * e) * 0.7, tex: a > d.coin.turns - 0.5 ? d.tex : undefined }
  // (it shows its two sides in turn, and the right one at the end)
  const left = Math.round(d.coin.turns - a), other = (t?: string) => (t === "\\text{H}" ? "\\text{T}" : "\\text{H}")
  return { w: Math.abs(Math.cos(Math.PI * a)), up: 0, tex: left % 2 ? other(d.tex) : d.tex }
}
/** Is this one of the dots that can be tapped? */
export const canTap = (P: People, d: PDot) => !d.id.startsWith("_") && (!P.only || P.only.includes(d.id))

// ── tapping, carrying, pulling ───────────────────────────────────────────

const screen = (S: Scene, P: People, L: Layout) => peopleGeom(S, P, drawnBox(S, L, "people"))
/** The dot nearest a finger (of those given). */
function dotNear(S: Scene, P: People, g: PGeom, p: Vec, reach: number, of?: string[]): string | null {
  let best: string | null = null, bd = reach
  for (const d of P.dots) {
    if (of ? !of.includes(d.id) : !canTap(P, d)) continue
    const c = g.P(dotAt(S, d))
    const q = d.wide ? Math.hypot(Math.max(0, Math.abs(p[0] - c[0]) - (d.wide * g.u) / 2), Math.max(0, Math.abs(p[1] - c[1]) - P.r * g.u)) : dist(p, c) - (d.r ?? P.r) * g.u
    if (q < bd) { bd = q; best = d.id }
  }
  return best
}
/** The box under a finger (its name counts too), or the nearest one within reach. */
function boxNear(S: Scene, P: People, g: PGeom, p: Vec, reach: number): string | null {
  let best: string | null = null, bd = reach
  for (const b of P.boxes) {
    if (b.id.startsWith("_")) continue
    const [x0, x1, y0, y1] = boxAt(S, b), a = g.P([x0, y1]), c = g.P([x1, y0])
    const at = b.name ? b.nameAt ?? "bottom" : null
    const x = [a[0] - (at === "left" ? g.left : 0), c[0]], y = [a[1] - (at === "top" ? g.sz * 1.7 : 0), c[1] + (at === "bottom" ? g.sz * 1.8 : 0)]
    const d = Math.hypot(Math.max(x[0] - p[0], 0, p[0] - x[1]), Math.max(y[0] - p[1], 0, p[1] - y[1]))
    if (d < bd) { bd = d; best = b.id }
  }
  return best
}
/** Which answer box a finger is on (-1: none). */
export function peopleBox(S: Scene, p: Vec, L: Layout): number {
  const P = S.people
  if (!P || P.vis.t < 0.5 || !P.boxes.some(b => b.box !== undefined)) return -1
  const g = screen(S, P, L), id = boxNear(S, P, g, p, 3)
  return P.boxes.find(b => b.id === id)?.box ?? -1
}
/** What a finger takes hold of: a dot to carry, or the grip. */
export function peopleDown(S: Scene, p: Vec, L: Layout, touch: boolean): string | null {
  const P = S.people
  if (!P || P.vis.t < 0.5) return null
  const g = screen(S, P, L)
  if (P.grip && dist(p, g.P(P.grip.at)) < (touch ? 38 : 28)) return "grip"
  const id = P.drag.length ? dotNear(S, P, g, p, touch ? 22 : 12, P.drag) : null
  if (id) { const at = dotAt(S, P.dots.find(d => d.id === id)!); S.dl.pdx = at[0]; S.dl.pdy = at[1] }
  return id
}
export function peopleMove(S: Scene, what: string, p: Vec, L: Layout) {
  const P = S.people
  if (what !== "grip" || !P?.grip) return
  const G = P.grip, at = screen(S, P, L).at(p), k = G.axis === "x" ? 0 : 1
  const v = clamp(Number((Math.round(at[k] / G.snap) * G.snap).toFixed(6)), G.lo, G.hi)
  if (v !== G.at[k]) { G.at = k ? [G.at[0], v] : [v, G.at[1]]; P.onGrip?.(S, v, false) }
}
/** Let go: a dot drops into the box under it. The drag is over by now, so the dot glides on from where it was let go. */
export function peopleUp(S: Scene, what: string, p: Vec | undefined, moved: number, L: Layout) {
  const P = S.people
  if (!P) return
  if (what === "grip") { if (P.grip) P.onGrip?.(S, P.grip.at[P.grip.axis === "x" ? 0 : 1], true); return }
  const d = P.dots.find(q => q.id === what)
  if (!d) return
  if (S.dl.pdx !== undefined) { d.from = [S.dl.pdx, S.dl.pdy]; d.m0 = S.time; d.md = 0.55 }
  delete S.dl.pdx; delete S.dl.pdy
  if (moved < 6 && P.tap === "dot") { P.onTap?.(S, what); return }
  if (p && moved >= 6) P.onDrop?.(S, what, boxNear(S, P, screen(S, P, L), p, 26))
}
export function peopleTap(S: Scene, p: Vec, L: Layout, touch: boolean): boolean {
  const P = S.people
  if (!P || !P.tap || P.vis.t < 0.5 || !P.onTap) return false
  const g = screen(S, P, L), id = P.tap === "dot" ? dotNear(S, P, g, p, touch ? 22 : 14) : boxNear(S, P, g, p, touch ? 16 : 10)
  if (!id) return false
  P.onTap(S, id)
  return true
}
/** Is it to be touched? Then a phone gives it all its room. */
export const peopleHeld = (S: Scene) => { const P = S.people; return !!P && P.vis.t > 0.5 && (!!P.tap || !!P.grip || P.drag.length > 0) }
/** The height a phone needs for it. */
export function peopleNeed(S: Scene): number {
  const P = S.people!, w = P.x1 - P.x0 || 1, h = P.y1 - P.y0 || 1
  const u = Math.min((S.w - 50) / w, 15 / P.r)
  return clamp(h * u + 40, 90, 230)
}
/** For the tests: what to do next, on the screen. */
export function peopleWant(S: Scene, L: Layout): { tap?: Vec; from?: Vec; to?: Vec } | null {
  const P = S.people
  if (!P || !P.want || P.vis.t < 0.5) return null
  const g = screen(S, P, L), W = P.want
  const dot = (id: string) => { const d = P.dots.find(q => q.id === id); return d ? g.P(dotAt(S, d)) : null }
  const box = (id: string) => { const b = P.boxes.find(q => q.id === id); return b ? g.P([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]) : null }
  if (W.includes(">")) { const [a, b] = W.split(">"), from = dot(a), to = box(b); return from && to ? { from, to } : null }
  const [k, id] = [W.slice(0, W.indexOf(":")), W.slice(W.indexOf(":") + 1)]
  if (k === "grip" && P.grip) { const G = P.grip, v = Number(id); return { from: g.P(G.at), to: g.P(G.axis === "x" ? [v, G.at[1]] : [G.at[0], v]) } }
  const at = k === "dot" ? dot(id) : box(id)
  return at ? { tap: at } : null
}

/** What is written: on and under the dots, the boxes' names and numbers, and the labels. */
export function peopleLabels(S: Scene, L: Layout, out: Lab[]) {
  const P = S.people
  if (!P || P.vis.v < 0.01) return
  const g = screen(S, P, L), op = P.vis.v
  const put = (set: { dots: DotR[]; boxes: BoxR[]; labs: LabR[] }, f: number, tag: string) => {
    for (const d of set.dots) {
      if (!d.tex && !d.word) continue
      const at = g.P(dotAt(S, d)), r = (d.r ?? P.r) * g.u, e = f * op * clamp((S.time - d.t0) / 0.4, 0, 1) * (S.dl[`po:${d.id}`] ?? 1)
      if (d.bare) { out.push({ key: `${tag}pd-${d.id}`, tex: d.word ?? d.tex ?? "", col: d.col ?? CHALK, at, size: Math.min(g.sz * (d.word ? 1 : isCompact(S) ? 1.12 : 1.36), P.r * g.u * 1.7), op: e * (d.cross ? 0.42 : 1), exact: true, phrase: !!d.word }); continue }
      if (d.coin) {
        const q = coinNow(S, d)
        if (q.tex && q.w > 0.3) out.push({ key: `${tag}pd-${d.id}-${q.tex}`, tex: q.tex, col: "#0d1216", at: [at[0], at[1] - q.up * r], size: r * 1.05, op: e * clamp((q.w - 0.3) / 0.5, 0, 1), exact: true })
      } else if (d.tex) out.push({ key: `${tag}pd-${d.id}`, tex: d.tex, col: d.empty || d.cross ? CHALK : "#0d1216", at, size: r * (plainLen(d.tex) > 2 ? 0.78 : 1.05), op: d.cross ? Math.max(e, 0.8 * op) : e, exact: true })
      if (d.word) out.push({ key: `${tag}pw-${d.id}`, tex: d.word, col: CHALK, at: [at[0], at[1] + r + g.sz * 0.95], size: g.sz * 1.05, op: e, exact: true, phrase: true })
    }
    // (boxes side by side have their names in one size: the longest one decides)
    const longest = new Map<string, number>()
    for (const b of set.boxes) if (b.name && !b.tag && b.nameAt !== "left") { const k = `${b.nameAt}${(b.x1 - b.x0).toFixed(3)}`; longest.set(k, Math.max(longest.get(k) ?? 0, plainLen(b.name))) }
    for (const b of set.boxes) {
      const [x0, x1, y0, y1] = boxAt(S, b), a = g.P([x0, y1]), c = g.P([x1, y0]), e = f * op * clamp((S.time - b.t0) / 0.5, 0, 1)
      if (b.name) {
        const at = b.nameAt ?? "bottom", n = plainLen(b.name)
        const size = at === "left" || b.tag ? g.sz : clamp((c[0] - a[0] + 10) / ((longest.get(`${b.nameAt}${(b.x1 - b.x0).toFixed(3)}`) ?? n) * 0.54), g.sz * 0.66, g.sz)
        const p: Vec = at === "bottom" ? [(a[0] + c[0]) / 2, c[1] + g.sz * 0.98] : at === "top" ? [(a[0] + c[0]) / 2, a[1] - g.sz * 0.9] : [a[0] - 8 - n * g.sz * 0.26, (a[1] + c[1]) / 2]
        out.push({ key: `${tag}pb-${b.id}`, tex: b.name, col: b.tag ?? (b.lit ? "#fff067" : CHALK), at: p, size, op: e, exact: true, phrase: true })
      }
      if (b.cell) {
        // (as big as the box has room for; a box that is typed in shows what is typed)
        const w = c[0] - a[0], mid: Vec = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], small = (t: string) => t.includes("\\tfrac"), fit = (t: string) => Math.min(g.sz * (small(t) ? 1.75 : 1.3), small(t) ? (c[1] - a[1]) * 0.62 : w * 0.62, ((w - 5) / Math.max(1, plainLen(`$${t}$`))) * 1.75)
        if (b.box !== undefined && S.input?.kind === "multi") {
          const inp = S.input, tex = boxTex(inp, b.box), done = boxDone(inp, b.box), was = inp.state === "wrong" && !done, sway = was ? Math.sin((S.time - inp.wrongAt) * 15) * 5 * Math.exp(-(S.time - inp.wrongAt) * 5) : 0
          if (tex) out.push({ key: `${tag}pt-${b.id}-${tex}`, tex, col: was ? QUIET : done ? GREEN : CHALK, at: [mid[0] + sway, mid[1]], size: fit(tex), op: e, exact: true })
        } else if (b.tex && S.time >= b.tt) out.push({ key: `${tag}pt-${b.id}-${b.tex}`, tex: b.tex, col: b.texCol ?? CHALK, at: mid, size: fit(b.tex), op: e * clamp((S.time - b.tt) / 0.35, 0, 1), exact: true })
        continue
      }
      if (b.tex) out.push({ key: `${tag}pt-${b.id}-${b.tex}`, tex: b.tex, col: b.texCol ?? b.col ?? BLUE, at: b.texAt === "in" ? [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2] : [(a[0] + c[0]) / 2, a[1] - g.sz * 0.85], size: g.sz * 1.15, op: e, exact: true, fade: 0.4, ghost: true })
    }
    for (const l of set.labs) {
      const size = (l.from ? Math.min(g.sz, P.r * g.u * 1.25) : g.sz) * (l.size ?? 1), fit = l.fit ? l.fit * g.u : Infinity
      out.push({ key: `${tag}pl-${l.id}-${l.tex}`, tex: l.tex, col: l.col ?? CHALK, at: g.P(l.at), edge: l.from, size: Math.min(size, fit), op: f * op * clamp((S.time - l.t0) / 0.5, 0, 1), exact: true, phrase: l.phrase, pulse: l.pulse })
    }
  }
  P.going.forEach(q => { const f = 1 - (S.time - q.t) / PGONE; if (f > 0) put(q, f, `x${q.t.toFixed(2)}`) })
  put(P, 1, "")
}

// ── places ───────────────────────────────────────────────────────────────

/** `n` places in rows of `per`, from the left, filling up from the bottom, one unit apart; `x`, `y`: the first one. */
export const stackUp = (n: number, per: number, x: number, y: number, gap = 1): Vec[] => Array.from({ length: n }, (_, i) => [x + (i % per) * gap, y + Math.floor(i / per) * gap])
/** `n` places in the middle of a box, in rows of `per` from its top. */
export function within(n: number, b: { x0: number; x1: number; y0: number; y1: number }, per: number, gap = 1): Vec[] {
  const rows = Math.ceil(n / per), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
  return Array.from({ length: n }, (_, i) => { const r = Math.floor(i / per), k = Math.min(per, n - r * per); return [cx + ((i % per) - (k - 1) / 2) * gap, cy - (r - (rows - 1) / 2) * gap] })
}
