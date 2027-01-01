/**
 * Shared pieces for the coordinate geometry lessons (Unit 3) on the number
 * board's coordinate plane: the plane itself, points (fixed, gliding, or
 * dragged by the student), lines through points, steps (the run across in
 * blue, the rise up or down in pink), and typed coordinates and gradients.
 *
 * Colours: x values and runs blue, y values and rises pink, points to drag
 * yellow, lines chalk, results white, green only when an answer is right.
 */

import { atom, row, op, lines, type ENode } from "../equation"
import { clamp, type Vec } from "../geometry"
import { graph, ptAt, triEnds, type GraphSpec, type GLine, type GPt, type GTri, type GArea, type Graph } from "./graph"
import { type Scene, type Verdict, type Slip, BLUE, PINK, CHALK, resetBeat, c, show as showVis, isCompact } from "./scene"
import { type Beat, type Walk, look, room, roomCol, ask, askBoxes, multiBox, fr } from "./kit"

// ── numbers and coordinates ──────────────────────────────────────────────

export const X = (t: string | number) => c(BLUE, String(t))
export const Y = (t: string | number) => c(PINK, String(t))
export const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(Number(v.toFixed(2))))
/** A number as KaTeX, a minus written as a minus sign. */
export const nm = (v: number) => (v < 0 ? `-${fmt(-v)}` : fmt(v))
/** A number in brackets when it is negative (inside a calculation). */
export const br = (v: number) => (v < 0 ? `(${nm(v)})` : nm(v))
/** (3, 2) with the x blue and the y pink. */
export const coord = (x: number, y: number) => `(${X(nm(x))}, ${Y(nm(y))})`
/** A(3, 2). */
export const named = (n: string, x: number, y: number) => `${n}\\,${coord(x, y)}`
/** What a test types for a number (a minus as "-"). */
export const typedNum = (v: number) => (v < 0 ? `-${fmt(-v)}` : fmt(v))

// ── the plane ────────────────────────────────────────────────────────────

export type Pt = Omit<GPt, "t0"> & { at?: number }
export type Line = Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number }
export type Tri = Omit<GTri, "t0"> & { at?: number }
export type Area = Omit<GArea, "t0"> & { at?: number }
export interface PlaneX {
  pts?: Pt[]; lines?: Line[]; tris?: Tri[]; areas?: Area[]
  tap?: GraphSpec["tap"]; want?: string[]; dragWant?: Record<string, string>
  /** what the axes are called (x and y) */
  xName?: string; yName?: string
  /** no axes ("axes"), or no axes and no grid ("all") */
  bare?: GraphSpec["bare"]
}
/** A coordinate plane over these ranges (whole numbers), with what is on it. */
export const plane = (x0: number, x1: number, y0: number, y1: number, step = 1) => (x: PlaneX = {}) => (S: Scene) => {
  graph(S, {
    x0, x1, y0, y1, xs: step, ys: step, xName: x.xName ?? "x", yName: x.yName ?? "y", mid: true, square: true, snap: [step, step],
    pts: x.pts, lines: x.lines, tris: x.tris, areas: x.areas, tap: x.tap, want: x.want, dragWant: x.dragWant, bare: x.bare,
  })
}

/** Typing: the plane on the left, the working over the keypad on the right (stacked on a phone). */
export const keys = (S: Scene) => { resetBeat(S); roomCol(S, 3) }
/** Picking from word chips: on a wide screen as when typing (the working in its column); on a phone no keypad room is kept, so the plane is bigger. */
export const pickRoom = (S: Scene) => { resetBeat(S); if (S.w < 760) room(S, false, 2.4); else roomCol(S, 3) }
/** Looking and dragging: the plane on its own in the middle. */
export const open = (S: Scene) => { resetBeat(S); room(S, false, 0) }
/** Working shown in its column (no keypad up). */
export const work = (f: (S: Scene) => ENode) => (S: Scene) => { S.eqFn = f; look(S, ["eq"]) }
/**
 * Lines of working whose numbers change under a finger: the equals signs stand in one column, and with `wide` (em) of
 * room kept on the right nothing moves but the numbers themselves.
 */
export const paired = (rows: { l: ENode; eq?: ENode; r: ENode[]; tick?: ENode }[], wide: number, left = 1.1): ENode =>
  lines(rows.map((q, i) => ({ l: q.l, eq: q.eq ?? op(`pq${i}`, "="), r: row(q.r, undefined, wide), tick: q.tick })), left, 0)
/** Light pieces of the working. */
export const glowEq = (...ids: string[]) => Object.assign((S: Scene) => { S.eqLit = ids }, { ids })
/** Bring the working back up (after a board helper hid it). */
export const eqOn = (S: Scene) => { if (S.eqFn) showVis(S, ["eq"]) }

// ── points, lines, steps ─────────────────────────────────────────────────

/** A point: a chalk dot that glides when it moves. */
export const dot = (id: string, x: number, y: number, o: { tex?: string; side?: Pt["side"]; col?: string; at?: number; ring?: string; pulse?: boolean; cross?: boolean; phrase?: boolean } = {}): Pt =>
  ({ id, x, y, col: o.col ?? CHALK, at: o.at ?? 0, tex: o.tex, side: o.side, ring: o.ring, pulse: o.pulse, cross: o.cross, glide: true, phrase: o.phrase })
/** A point the student drags; `snap` says where it may go. */
export const grab = (id: string, x: number, y: number, snap: (x: number, y: number) => Vec | null, o: Parameters<typeof dot>[3] = {}): Pt => ({ ...dot(id, x, y, o), drag: { snap } })

/** Whole-number points inside a box (and never on top of the points in `not`). Where the plane's grid carries on past the box's sides, so may the point. */
export const lattice = (x0: number, x1: number, y0: number, y1: number, not: Vec[] = []) => (x: number, y: number, G?: Graph): Vec | null => {
  const left = G && x0 - G.own[0] <= 1 ? G.x0 - G.own[0] : 0, right = G && G.own[1] - x1 <= 1 ? G.x1 - G.own[1] : 0
  const p: Vec = [clamp(Math.round(x), x0 + left, x1 + right), clamp(Math.round(y), y0, y1)]
  return not.some(q => q[0] === p[0] && q[1] === p[1]) ? null : p
}
/** Points p0 + k·d for whole k from k0 to k1: a point that slides along a line, clicking from one grid corner on it to the next. */
export const along = (p0: Vec, d: Vec, k0: number, k1: number) => (x: number, y: number): Vec => {
  const t = ((x - p0[0]) * d[0] + (y - p0[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)
  const k = clamp(Math.round(t), k0, k1)
  return [p0[0] + k * d[0], p0[1] + k * d[1]]
}
/** A point that only moves up and down this upright line. */
export const upDown = (x0: number, lo: number, hi: number) => (_x: number, y: number): Vec => [x0, clamp(Math.round(y), lo, hi)]

/** A straight line through two points of the plane (by id), carried on across the whole plane. */
export const thru = (id: string, a: string, b: string, o: { col?: string; at?: number; dur?: number; glow?: boolean; name?: string; dash?: boolean; w?: number; ext?: boolean } = {}): Line =>
  ({ id, pts: [], thru: [a, b], ext: o.ext ?? true, col: o.col ?? CHALK, at: o.at ?? 0.2, dur: o.dur ?? 1.2, glow: o.glow, name: o.name, dash: o.dash, w: o.w })
/** A straight line through two places, carried on across the plane. */
export const lineAB = (id: string, a: Vec, b: Vec, o: { col?: string; at?: number; dur?: number; glow?: boolean; name?: string; dash?: boolean; w?: number } = {}): Line =>
  ({ id, pts: [a, b], ext: true, col: o.col ?? CHALK, at: o.at ?? 0.2, dur: o.dur ?? 1.2, glow: o.glow, name: o.name, dash: o.dash, w: o.w })
/** The line y = mx + c across the plane. */
export const lineMC = (id: string, m: number, c0: number, o: Parameters<typeof lineAB>[3] = {}): Line => lineAB(id, [0, c0], [1, c0 + m], o)
/** An upright line x = k across the plane. */
export const lineX = (id: string, k: number, o: Parameters<typeof lineAB>[3] = {}): Line => lineAB(id, [k, 0], [k, 1], o)
/** A piece of line from a to b only. */
export const seg = (id: string, a: Vec, b: Vec, o: { col?: string; at?: number; dur?: number; glow?: boolean; name?: string; dash?: boolean; w?: number } = {}): Line =>
  ({ id, pts: [a, b], col: o.col ?? CHALK, at: o.at ?? 0.2, dur: o.dur ?? 1, glow: o.glow, name: o.name, dash: o.dash, w: o.w })

/** The right-angle mark where two lines meet at `at`: a small square along directions u and v. */
export const rightMark = (id: string, at: Vec, u: Vec, v: Vec, o: { col?: string; at?: number; lit?: boolean; s?: number } = {}): Area => {
  const n = (d: Vec): Vec => { const l = Math.hypot(d[0], d[1]) || 1; return [d[0] / l, d[1] / l] }
  const a = n(u), b = n(v), k = o.s ?? 0.42
  return { id, pts: [at, [at[0] + a[0] * k, at[1] + a[1] * k], [at[0] + (a[0] + b[0]) * k, at[1] + (a[1] + b[1]) * k], [at[0] + b[0] * k, at[1] + b[1] * k]], col: o.col ?? CHALK, at: o.at ?? 0.3, op: 0.06, lit: o.lit }
}
/** A region of the plane: where a·x + b·y + c ≥ 0 for every [a, b, c]. Grey shading by default (the side not wanted), no outline. */
export const region = (id: string, cut: [number, number, number][], o: { col?: string; op?: number; at?: number; lit?: boolean; tex?: string; labAt?: Vec } = {}): Area =>
  ({ id, pts: [], cut, col: o.col ?? "#888780", op: o.op ?? 0.24, edge: false, at: o.at ?? 0.2, lit: o.lit, tex: o.tex, labAt: o.labAt })

/** The step from one point of the plane to another (by id): the run across, then the rise. It follows them when they move. */
export const stepPts = (id: string, from: string, to: string, o: Partial<Tri> = {}): Tri =>
  ({ id, a: [0, 0], b: [0, 0], from, to, runCol: BLUE, riseCol: PINK, arrows: true, at: 0.3, ...o })
/** The step from a to b (places). */
export const stepAB = (id: string, a: Vec, b: Vec, o: Partial<Tri> = {}): Tri => ({ id, a, b, runCol: BLUE, riseCol: PINK, arrows: true, at: 0.3, ...o })

// ── typing coordinates and gradients ─────────────────────────────────────

/** ( [ ] , [ ] ) with a name before it: "A = (", or a lead of its own. */
export const coordForm = (S: Scene, lead?: string): ENode =>
  row([...(lead ? [atom("cl", lead), op("ce", "=")] : []), atom("cb0", "("), multiBox(S, 0), atom("cc", ",\\,"), multiBox(S, 1), atom("cb1", ")")], 0.06)

/**
 * Coordinates typed in two boxes. A swapped pair and a sign left off get
 * their own notes; `slip` may name another mistake (by the two numbers).
 */
export function askCoord(id: string, text: string, board0: (S: Scene) => void, o: {
  x: number; y: number
  lead?: string
  walk: Walk
  slip?: (x: number, y: number) => string | undefined
  then?: (S: Scene) => void
  above?: (S: Scene) => ENode
  dec?: boolean
  wait?: number
}): Beat {
  return askBoxes(id, text, board0, {
    n: 2, shape: "split", typed: `${typedNum(o.x)}\n${typedNum(o.y)}`, answer: o.x,
    boxNeg: [true, true], boxDec: o.dec ? [true, true] : undefined,
    check: (_S, [a, b]): Verdict => {
      const eq = (u: number, v: number) => Math.abs(u - v) < 1e-9
      if (eq(a, o.x) && eq(b, o.y)) return { v: "right" }
      // a value that is right stays in its box; the cursor goes to the other one
      const ok = eq(a, o.x) ? [0] : eq(b, o.y) ? [1] : undefined
      const own = o.slip?.(a, b)
      if (own) return { v: "wrong", say: own, ok }
      if (eq(a, o.y) && eq(b, o.x)) return { v: "wrong", say: `That is the wrong way round. The $${X("x")}$ value comes first.` }
      if (eq(Math.abs(a), Math.abs(o.x)) && eq(Math.abs(b), Math.abs(o.y))) return { v: "wrong", say: "Check the signs. Left of the $y$-axis $x$ is negative, and below the $x$-axis $y$ is negative.", ok }
      if (eq(a, o.x)) return { v: "wrong", say: `The $${X("x")}$ value is right. Check the $${Y("y")}$ value.`, ok }
      if (eq(b, o.y)) return { v: "wrong", say: `The $${Y("y")}$ value is right. Check the $${X("x")}$ value.`, ok }
      return { v: "wrong" }
    },
    form: S => coordForm(S, o.lead),
    above: o.above, walk: o.walk, then: o.then ? S => o.then!(S) : undefined, wait: o.wait,
  })
}

/** Take lines off the plane: they fade out where they were. */
export function dropLines(S: Scene, ...ids: string[]) {
  const G = S.graph, off = G?.lines.filter(l => ids.includes(l.id)) ?? []
  if (!G || !off.length) return
  G.going.push({ t: S.time, pts: [], lines: off, tris: [], areas: [], reads: [], spans: [] })
  G.lines = G.lines.filter(l => !off.includes(l))
}
/** A line of the student's own that is wrong, dashed and grey: through `at`, with gradient m. False when it is there already. */
export function drawLine(S: Scene, id: string, at: Vec, m: number, name?: string): boolean {
  const G = S.graph, pts: Vec[] = [at, [at[0] + 1, at[1] + m]]
  if (!G) return false
  const up = G.lines.find(l => l.id === id), near = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6
  if (up && near(up.pts[0], pts[0]) && near(up.pts[1], pts[1])) return false
  dropLines(S, id)
  G.lines.push({ id, pts, ext: true, col: "#888780", dash: true, t0: S.time, dur: 0.9, name })
  return true
}
/**
 * The line a wrong gradient would make, from the start of the step (or from
 * `at`): the student sees it miss the other point. What to say about it when
 * nothing else says what went wrong; null when it is too near the right one
 * to be told apart.
 */
export function drawMine(S: Scene, typed: string, m: number, at?: Vec): string | null {
  const G = S.graph, v = Number(typed.replace(/−/g, "-"))
  if (!G || !Number.isFinite(v)) return null
  const r = G.tris[0], ends = r ? triEnds(S, G, r) : null
  const from = at ?? ends?.a
  if (!from) return null
  if (Math.abs(v - m) < 0.12 * Math.max(1, Math.abs(m))) { dropLines(S, "mine"); return null }
  // (on a phone the note says it, and the plane has no room for a name)
  drawLine(S, "mine", from, v, isCompact(S) ? undefined : `gradient $${nm(v)}$`)
  // the point it should have gone through
  const near = (p: Vec, q: Vec) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6
  const other = G.pts.find(p => { if (!p.tex || !/^[A-Z]/.test(p.tex)) return false; const q = ptAt(S, p); return ends && !at ? near([q[0], q[1]], ends.b) : !near([q[0], q[1]], from) && Math.abs(q[1] - from[1] - m * (q[0] - from[0])) < 1e-6 })
  return `A line with gradient $${nm(v)}$ goes like this. It misses ${other ? `$${other.tex![0]}$` : "the other point"}.`
}

/** gradient = rise / run, the rise pink over the run blue. */
export const gradRule = (id = "gr"): ENode => row([atom(`${id}l`, "\\text{gradient}"), op(`${id}e`, "="), fr(`${id}f`, "\\text{rise}", "\\text{run}", { tcol: PINK, bcol: BLUE })])

/**
 * A gradient, typed as the division that makes it or as its value (a
 * fraction, a decimal to 2 places or better). The run over the rise, a lost
 * minus, the rise or the run on its own, and too much rounding each get
 * their own note, and the line a wrong one makes is drawn.
 */
export function askGrad(id: string, text: string, board0: (S: Scene) => void, o: {
  rise: number; run: number
  lead?: string
  form?: (S: Scene, box: ENode) => ENode
  above?: (S: Scene) => ENode
  slips?: Slip[]
  walk: Walk
  then?: (S: Scene) => void
  wait?: number
  /** where the line starts, when no step is drawn (a wrong gradient is drawn from there) */
  at?: Vec
}): Beat {
  const m = o.rise / o.run
  const auto: (Slip & { sign?: boolean })[] = []
  const add = (v: number, say: string, sign = false) => {
    if (Math.abs(v - m) < 0.0102) return
    // two slips that make the same number get the note that is true of both
    const twin = auto.find(a => !a.div && Math.abs(Number(a.v) - v) < 0.0102)
    if (twin) { if (!twin.sign) twin.say = "The gradient is the rise divided by the run. The rise goes on top."; return }
    auto.push({ v: String(Number(v.toFixed(9))), say, tol: 0.0051, sign })
  }
  if (m !== 0) add(-m, m < 0 ? "Check the sign. This line goes down, so its gradient is negative." : "Check the sign. This line goes up, so its gradient is positive.", true)
  if (o.rise !== 0) {
    // typed as a division, it is plain that it went the wrong way round
    if (Math.abs(o.run / o.rise - m) >= 0.0102) auto.push({ v: String(Number((o.run / o.rise).toFixed(9))), say: "That is the run over the rise. The rise goes on top.", tol: 0.0051, div: true })
    add(o.run / o.rise, "That is the run over the rise. The rise goes on top.")
    add(-o.run / o.rise, "The rise goes on top. Check the sign too.")
    add(o.rise, "That is the rise. Now divide it by the run.")
    add(o.run, "That is the run. Divide the rise by it.")
    // one decimal place is too few for a gradient that goes on
    if (Math.abs(m * 100 - Math.round(m * 100)) > 1e-6) auto.push({ v: m.toFixed(1), say: "That is rounded too much. Type the rise divided by the run." })
  }
  return ask(id, text, board0, {
    answer: m, calc: true, dec: true, neg: true, typed: `${typedNum(o.rise)}÷${typedNum(o.run)}`,
    accept: v => Math.abs(v - m) < 0.0051,
    slips: [...(o.slips ?? []), ...auto],
    form: o.form ?? ((_S, box) => row([atom("gq", o.lead ?? "\\text{gradient}"), op("gqe", "="), box])),
    above: o.above, walk: o.walk, wait: o.wait,
    then: S => { dropLines(S, "mine"); o.then?.(S) },
    draw: (S, typed) => drawMine(S, typed, m, o.at),
  })
}
