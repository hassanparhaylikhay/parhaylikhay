/**
 * The board for the sine rule (and the other two 6.3 lessons to come): a
 * triangle with no right angle needed. Its corners A, B, C go anywhere;
 * each angle and the side across from it make a pair, and a pair shares a
 * colour: a and A yellow, b and B blue, c and C red (Hassan, 29 Oct 2026:
 * green, orange and blue "don't go well together to visualise triangles").
 *
 * World units are centimetres, y UP; a view fits what the beat wants to show
 * into the room the board has, and holds still under a dragging finger.
 * `P` is where things are, `D` what is drawn, eased toward it.
 *
 * The student drags corners (free, or by a beat's own rule: turning about a
 * corner, sliding along a line), taps angles and sides, pulls a height down,
 * swings a side of fixed length until it meets a line, drags numbers off the
 * triangle into an empty rule, and makes the algebra moves on the shared
 * equation board (../equation.ts). Typed answers use the calculator
 * (../calc.ts), with SHIFT and Ans.
 */

import { type Vec, type Rect, add, sub, mul, dot, dist, lerpV, clamp, turn, DEG, RAD } from "../geometry"
import { createBoard, eqSet, eqStep, eqHit, extent, measure, row, frac, type EqBoard, type ENode, type Eqn, type Fac } from "../equation"
import { calcType, calcTex, judge, isCalculation, slipMatches, setAns, calcValue, roundedAns, ansReminder, INV_KEY } from "../calc"

export const YELLOW = "#fff067"
export const BLUE = "#00abfa"
export const RED = "#ff4670"
export const GREEN = "#0fee89"
export const CHALK = "#e8e6e0"
export const NEUTRAL = "#c9c7bf"
export const QUIET = "#7a7875"
export { DEG, RAD }

export type Corner = "A" | "B" | "C"
export const CORNERS: Corner[] = ["A", "B", "C"]
/** Each pair's colour: the angle and the side across from it. */
export const PAIR_COL: Record<Corner, string> = { A: YELLOW, B: BLUE, C: RED }
/** The side across from a corner, by its two ends. */
export const ENDS: Record<Corner, [Corner, Corner]> = { A: ["B", "C"], B: ["C", "A"], C: ["A", "B"] }

export type VisKey = "board" | "tri" | "fill" | "arcs" | "angLabs" | "sideLabs" | "letters" | "extra" | "eq" | "keypad" | "chips" | "hint" | "line" | "squares" | "bars"
const VIS_KEYS: VisKey[] = ["board", "tri", "fill", "arcs", "angLabs", "sideLabs", "letters", "extra", "eq", "keypad", "chips", "hint", "line", "squares", "bars"]
type Spring = { v: number; t: number }

/** A label laid over the board this frame. */
export interface Lab { key: string; tex: string; col: string; at: Vec; size: number; op: number; pulse?: boolean; drag?: boolean; word?: boolean }

/**
 * A bearing at a point (or any angle measured clockwise from a bearing):
 * from bearing `from`, turning clockwise through `sweep` degrees, drawn as
 * the papers draw it, past 180° too. `r` scales its radius; `grow` sweeps it in.
 */
export interface BrgArc { id: string; at: string; from: number; sweep: number; col: string; tex?: string; r?: number; pulse?: boolean; dash?: boolean; grow?: Spring; noTap?: boolean; /** its label inside its own wedge (another arc goes round it) */ inside?: boolean }

export interface Chip { id: string; tex: string; kind: "mul" | "div" | "inv"; fac: Fac }

/** How a corner follows a finger in a beat: where the finger puts it, and what it clicks onto. */
export interface DragRule {
  pt: string
  place: (S: Scene, w: Vec) => Vec
  snap?: (S: Scene, p: Vec) => Vec | null
}

/** A side of fixed length swinging about a point, clicking where it meets a line. */
export interface Swing {
  pivot: string
  len: number
  /** where it points now, degrees (0 right, 90 up) */
  ang: number
  /** where its end can land, and which of them it has landed on */
  lands: Vec[]
  landed: number[]
  /** the landings still to find (the others are done) */
  want: number[]
}

/** An empty rule being filled: which piece of the triangle each place wants, and what is there. */
export interface Fill {
  slots: { id: string; want: string; kind: "side" | "angle" }[]
  filled: Record<string, string>
  /** figure labels that can be dragged, by key, with what each stands for */
  items: Record<string, { id: string; kind: "side" | "angle"; tex: string; col: string }>
  onDrop: (S: Scene, item: string, slot: string | null, at: Vec) => void
  /** when the filled rule may move on (it may first turn round) */
  readyAt?: number
}

export interface CalcInput {
  value: string
  answer: number
  sf?: number
  dp?: number
  tries: number
  state: "idle" | "wrong" | "right" | "guessed"
  wrongAt: number
  slips?: { v: number; say: string }[]
  shift?: boolean
  fresh?: boolean
  calcOnly?: string
  /** the most characters it takes (a plain number needs few; long rows would run off a phone) */
  max?: number
  /** the keys that answer it, for test scripts */
  typed?: string
  onRight?: (S: Scene) => void
  help?: (S: Scene, tries: number) => void
}

export type Mode = "none" | "drag" | "rule" | "tapAngle" | "tapSide" | "tapPair" | "tapEq" | "solve" | "drop" | "swing" | "fill" | "tapSquare" | "tapRegion"

/** A square grown out from a side, away from the triangle (the cosine rule's Pythagoras). */
export interface Squares {
  /** which sides have one, named by the corner across */
  on: Corner[]
  /** how far each has grown, 0 to 1 */
  grow: Record<Corner, Spring>
  /** its area as written inside it, once shown */
  area: Partial<Record<Corner, (S: Scene) => string>>
  /** unit squares drawn inside a side that is a whole number long */
  grid: boolean
}

/** Bars for a² + b² and c², and the gap between them, as the board draws them. */
export interface BarSpec {
  top: { v: number; col: string; tex: string }[]
  bottom: { v: number; col: string; tex: string }[]
  /** the length the whole width stands for (fixed for a beat, so the bars move and the scale does not) */
  max: number
  /** the gap marked, with its label */
  gap: string | null
  /** a piece sliding into the gap (0 to 1), and what it says */
  fill: { t: number; tex: string } | null
  /** what each bar is called, at its left */
  names: [string, string]
}

export type Drag =
  | { kind: "corner"; pt: string }
  | { kind: "drop" }
  | { kind: "swing" }
  | { kind: "chip"; id: string; p: Vec }
  | { kind: "atom"; id: string; p: Vec }
  | { kind: "label"; key: string; p: Vec }

export interface View { cx: number; cy: number; wx: number; wy: number; u: number }

export interface Scene {
  /** answers to choose from stand under the board: the room they take beyond one row (BeatRunner) */
  pickRoom?: number
  w: number
  h: number
  time: number
  beatStart: number
  mode: Mode

  /** points in world units: A, B, C and any others a figure needs */
  P: Record<string, Vec>
  D: Record<string, Vec>
  /** the letter shown at each point (exam figures rename them) */
  names: Partial<Record<string, string>>
  frame: Rect
  frameFn: ((S: Scene) => Rect) | null
  view: View | null
  viewD: View | null

  /** pairs drawn in their colour */
  coloured: Set<Corner>
  /** angles already in their pair's colour while their side is not yet */
  angColoured: Set<Corner>
  /** what each angle and each side (named by the corner across from it) says */
  angText: Partial<Record<Corner, (S: Scene) => string | null>>
  sideText: Partial<Record<Corner, (S: Scene) => string | null>>
  /** a colour for a side or angle whatever its pair (an unknown in its pair's colour is the default) */
  pulseAng: Set<Corner>
  pulseSide: Set<Corner>
  glowSide: Set<Corner>
  glowAng: Set<Corner>
  /** light spreading from an angle across to its side */
  light: { from: Corner; since: number } | null
  /** the biggest angle and the longest side light up, live */
  biggest: "max" | "min" | null
  /** shown angles: whole degrees (adding to 180), or this many places */
  angDp: number

  /** other lines on a figure, by point names */
  extra: {
    segs: [string, string][]
    dash?: [string, string][]
    fills?: { pts: string[]; col: string; op?: number }[]
    labels?: { a: string; b: string; tex: string; col?: string; inside?: boolean }[]
    /** right-angle squares: at a point, between two others */
    rts?: { at: string; a: string; b: string }[]
    /** angle arcs at other points, with a label */
    arcs?: ExtraArc[]
    /** parallel marks (an arrowhead in the middle of a line, pointing from a to b) */
    arrows?: [string, string][]
    /** the figure's other lines faint (the student is looking at one triangle) */
    quiet?: boolean
    /** words or maths written at a point (world units), not on a line */
    texts?: { at: Vec; tex: string; col?: string; pulse?: boolean }[]
    /** North arrows at these points, printed like the papers' (the word North over the arrowhead) */
    norths?: string[]
    /** the North line carried on down past these points, dashed (to South) */
    souths?: string[]
    /** bearings and angles turned clockwise from them, at points */
    brgs?: BrgArc[]
    /** a dashed circle round a point (world radius): everywhere this far from it */
    ring?: { at: string; r: number }
  } | null
  /** a faint second triangle, through these points */
  ghost: string[] | null
  /** the line from C straight down to AB: how far it has come (1: down) */
  /** a height from a corner (C if not said) straight down to the line through the other two; its foot may land past them */
  height: { drop: number; since: number; glow: "left" | "right" | Corner | null; from?: Corner } | null
  swing: Swing | null
  squares: Squares | null
  bars: ((S: Scene) => BarSpec) | null
  /** parts of a figure the student can tap (a triangle inside it), by point names */
  regions: { id: string; pts: string[] }[] | null
  onRegion: ((S: Scene, id: string) => void) | null
  /** the region tapped, lit */
  regionLit: string | null
  /** rows on the keypad (the cosine rule's has four) */
  keyRows: number
  /** on a wide screen, the keypad sits beside the working rather than under it */
  sidePad: boolean
  /** sides whose label sits inside the triangle (outside is taken: a square, another angle) */
  sideInside: Set<Corner>
  /** only these corners get an arc (null: all three) */
  arcsOnly: Corner[] | null
  /** which way a point's letter sits from it (screen directions), where the usual place is taken */
  letterDir: Partial<Record<string, Vec>>
  /** sides whose length slid along to keep clear of another label (for the tests) */
  slid: Corner[]
  /** where along a side its label sits, from its first end (0.5 the middle) */
  sideAlong: Partial<Record<Corner, number>>
  /** a line of maths too long for the screen goes onto two lines (the cosine rule's long rows) */
  wrapEq: boolean
  /** room the equation takes (it grows for two lines) */
  eqRoom: Spring
  /** what a piece of the equation shows while carried (a whole term, not just the piece held) */
  dragTex: Record<string, string>

  movable: string[]
  rule: DragRule | null
  /** let go on a target: it stays there */
  lockOnSnap: boolean
  releaseNote: ((S: Scene) => string | null) | null

  eq: EqBoard
  eqFn: ((S: Scene) => ENode | null) | null
  alg: Eqn | null
  /** the moves being made (solve.ts) */
  solve: unknown
  chips: Chip[]
  onChip: ((S: Scene, id: string, at: Vec) => void) | null
  tapAtoms: string[]
  onAtom: ((S: Scene, id: string) => void) | null
  dragAtoms: string[]
  onAtomDrop: ((S: Scene, id: string, onto: string | null, at: Vec) => void) | null
  fill: Fill | null

  tapAngles: Corner[] | null
  onAngle: ((S: Scene, c: Corner) => void) | null
  /** a bearing arc tapped (in tapAngle mode, outside the corner's own angle) */
  onBrg: ((S: Scene, id: string) => void) | null
  tapSides: Corner[] | null
  onSide: ((S: Scene, c: Corner) => void) | null
  choice: { options: string[]; answer: number; picked: number | null; state: "idle" | "wrong" | "right" | "guessed"; wrongAt: number; guess: boolean; onPick?: (S: Scene, k: number, right: boolean) => void } | null

  tick: ((S: Scene) => void) | null
  timers: { at: number; fn: (S: Scene) => void }[]
  vis: Record<VisKey, Spring>
  labs: Lab[]
  labD: Record<string, Vec>
  walkTex: string | null
  input: CalcInput | null
  drag: Drag | null
  touch: boolean
  moved: number
  releases: number
  snapped: boolean
  locked: boolean
  got: Set<string>
  touched: { kind: "angle" | "side"; c: Corner } | { kind: "tri" } | { kind: "eq" } | null
  flashGood: number
  note: { text: string; until: number; tone: "wrong" | "calm" } | null
}

export function createScene(): Scene {
  const vis = {} as Record<VisKey, Spring>
  for (const k of VIS_KEYS) vis[k] = { v: 0, t: 0 }
  const P: Record<string, Vec> = { A: [0, 0], B: [9, 0], C: [3.2, 5] }
  return {
    w: 0, h: 0, time: 0, beatStart: 0, mode: "none",
    P, D: copyPts(P), names: {}, frame: { x0: -1, y0: -1, x1: 10, y1: 6 }, frameFn: null, view: null, viewD: null,
    coloured: new Set(), angColoured: new Set(), angText: {}, sideText: {}, pulseAng: new Set(), pulseSide: new Set(), glowSide: new Set(), glowAng: new Set(),
    light: null, biggest: null, angDp: 0, extra: null, ghost: null, height: null, swing: null,
    squares: null, bars: null, regions: null, onRegion: null, regionLit: null, keyRows: 3, sidePad: false, sideInside: new Set(), arcsOnly: null, sideAlong: {}, letterDir: {}, slid: [], wrapEq: false, eqRoom: { v: 0, t: 0 }, dragTex: {},
    movable: [], rule: null, lockOnSnap: false, releaseNote: null,
    eq: createBoard(), eqFn: null, alg: null, solve: null, chips: [], onChip: null, tapAtoms: [], onAtom: null, dragAtoms: [], onAtomDrop: null, fill: null,
    tapAngles: null, onAngle: null, onBrg: null, tapSides: null, onSide: null, choice: null,
    tick: null, timers: [], vis, labs: [], labD: {}, walkTex: null, input: null, drag: null, touch: false, moved: 0, releases: 0,
    snapped: false, locked: false, got: new Set(), touched: null, flashGood: 0, note: null,
  }
}

const copyPts = (P: Record<string, Vec>): Record<string, Vec> => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, [v[0], v[1]] as Vec]))

// ── the triangle ─────────────────────────────────────────────────────────

/** A point, true or as drawn. */
export const pt = (S: Scene, n: string, drawn = true): Vec => (drawn ? S.D[n] ?? S.P[n] : S.P[n]) ?? [0, 0]

/** The angle at a corner, degrees (true sizes). */
export function angleAt(S: Scene, c: Corner, drawn = false): number {
  const [p, q] = ENDS[c]
  const C = pt(S, c, drawn), a = sub(pt(S, p, drawn), C), b = sub(pt(S, q, drawn), C)
  const cos = dot(a, b) / Math.max(1e-9, Math.hypot(...a) * Math.hypot(...b))
  return Math.acos(clamp(cos, -1, 1)) * DEG
}

/** The side across from a corner: its length (true). */
export function sideLen(S: Scene, c: Corner, drawn = false): number {
  const [p, q] = ENDS[c]
  return dist(pt(S, p, drawn), pt(S, q, drawn))
}

/**
 * The angles as shown: whole degrees that add up to exactly 180 (the
 * largest remainders round up), or `angDp` places when a beat wants them.
 */
export function shownAngles(S: Scene): Record<Corner, number> {
  const t = CORNERS.map(c => angleAt(S, c))
  if (S.angDp > 0) {
    const f = 10 ** S.angDp
    return { A: Math.round(t[0] * f) / f, B: Math.round(t[1] * f) / f, C: Math.round(t[2] * f) / f }
  }
  const fl = t.map(Math.floor)
  let left = 180 - fl.reduce((a, b) => a + b, 0)
  const order = [0, 1, 2].sort((i, j) => (t[j] - fl[j]) - (t[i] - fl[i]))
  for (const i of order) if (left > 0) { fl[i]++; left-- }
  return { A: fl[0], B: fl[1], C: fl[2] }
}

export const angText = (S: Scene, c: Corner) => `${fmt(shownAngles(S)[c], S.angDp)}^\\circ`
export const fmt = (x: number, dp: number) => (dp > 0 ? x.toFixed(dp) : String(Math.round(x)))

/** A length for the board: never made to look whole when it is not, otherwise to `d` places. */
export function numText(x: number, d = 2): string {
  if (Math.abs(x - Math.round(x)) < 1e-6) return String(Math.round(x))
  const trim = (t: string) => t.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "")
  for (let k = d; k <= 6; k++) {
    const t = trim(x.toFixed(k))
    if (t.includes(".")) return t
  }
  return String(Math.round(x))
}
export const lenText = (S: Scene, c: Corner) => numText(sideLen(S, c), 2)

/** Whether a triangle is a fair one to show: corners in order round it, no angle or side too small. */
export function goodTri(P: Record<string, Vec>): boolean {
  const A = P.A, B = P.B, C = P.C
  const cross = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
  if (cross <= 0) return false
  for (const [p, q] of [[A, B], [B, C], [C, A]] as [Vec, Vec][]) if (dist(p, q) < 1.2) return false
  const S = { P, D: P } as unknown as Scene
  return CORNERS.every(c => angleAt(S, c) >= 10)
}

/**
 * Where a free corner settles when let go: the nearby point where all three
 * angles are whole degrees, so every side ÷ sin angle shown agrees to the
 * rounding of its side. Null if that point would not be a fair triangle on the board.
 */
function wholeDegrees(S: Scene, k: Corner): Vec | null {
  const [p, q] = ENDS[k].map(n => S.P[n]) as [Vec, Vec]
  const K = S.P[k]
  const tp = angleAt(S, ENDS[k][0]), tq = angleAt(S, ENDS[k][1])
  // which way round from p→q the corner sits
  const side = Math.sign((q[0] - p[0]) * (K[1] - p[1]) - (q[1] - p[1]) * (K[0] - p[0])) || 1
  const rot = (v: Vec, a: number): Vec => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]
  const f = S.frame
  // the whole degrees either side of each angle: the nearest that is a fair triangle on the board
  // (a corner let go at the board's edge may only fit rounded the other way)
  let best: Vec | null = null, bd = Infinity
  for (const ap of [Math.floor(tp), Math.ceil(tp)]) for (const aq of [Math.floor(tq), Math.ceil(tq)]) {
    const u = rot(sub(q, p), side * ap * RAD), v = rot(sub(p, q), -side * aq * RAD)
    // p + s·u = q + t·v
    const det = u[0] * -v[1] - u[1] * -v[0]
    if (Math.abs(det) < 1e-9) continue
    const d = sub(q, p)
    const t0 = (d[0] * -v[1] - d[1] * -v[0]) / det
    const np: Vec = [p[0] + t0 * u[0], p[1] + t0 * u[1]]
    const dd = dist(np, K)
    if (dd > 0.6 || dd >= bd || np[0] < f.x0 + 0.3 || np[0] > f.x1 - 0.3 || np[1] < f.y0 + 0.3 || np[1] > f.y1 - 0.3) continue
    if (!goodTri({ ...S.P, [k]: np })) continue
    best = np
    bd = dd
  }
  return best
}

// ── layout ───────────────────────────────────────────────────────────────

export interface Layout {
  compact: boolean
  phraseBottom: number
  board: Rect
  eqY: number
  eqSize: number
  chipsY: number
  keypadTop: number
  lineY: number
  lineSize: number
  labelSize: number
  /** the top of the bars' band */
  barsY: number
  /** where the working is centred, and how wide it can be (narrower with the keypad beside it) */
  midX: number
  eqW: number
  /** the keypad's centre, when it sits beside the working */
  keypadCx?: number
}

const on = (S: Scene, k: VisKey) => S.vis[k].t > 0.5

export function layout(S: Scene): Layout {
  const { w, h } = S
  const compact = h < 700 || w < 560
  const phraseBottom = compact ? 112 : 136
  const eqSize = compact ? (w < 400 ? 22 : 24) : 30
  const lineSize = compact ? 20 : 24
  let y = h - (compact ? 80 : 94) - (S.pickRoom ?? 0)
  let keypadTop = y
  const padH = S.keyRows * 46 + (S.keyRows - 1) * 8
  // a wide screen: the keypad beside the working, so the figure keeps its height
  const beside = S.sidePad && on(S, "keypad") && w >= 960
  const side = compact ? 16 : 28
  let midX = w / 2, eqW = w, keypadCx: number | undefined
  if (beside) {
    const padW = 7 * 46 + 6 * 8
    const x1 = w - side - 12, x0 = x1 - padW
    keypadCx = (x0 + x1) / 2
    keypadTop = y - padH - 4
    midX = (side + x0 - 36) / 2
    eqW = x0 - 36 - side
  } else if (on(S, "keypad")) { y -= padH + 14; keypadTop = y }
  let lineY = y
  if (S.walkTex) { lineY = y - lineSize * 0.9; y -= lineSize * 2.2 }
  let chipsY = y
  if (on(S, "chips")) { chipsY = y - 26; y -= 62 }
  let eqY = y
  if (on(S, "eq")) { const band = Math.max(eqSize * 3.6, S.eqRoom.v); eqY = y - band / 2; y -= band }
  let barsY = y
  if (on(S, "bars")) { const band = compact ? 74 : 92; barsY = y - band; y -= band }
  // a short phone with the keypad up keeps a smaller board rather than covering the equation
  const least = on(S, "keypad") ? 100 : 150
  const board: Rect = { x0: side, x1: beside ? side + eqW : w - side, y0: phraseBottom + 14, y1: Math.max(phraseBottom + least, y - 8) }
  return { compact, phraseBottom, board, eqY, eqSize, chipsY, keypadTop, lineY, lineSize, labelSize: compact ? 16 : 20, barsY, midX, eqW, keypadCx }
}

export const screenScale = (S: Scene) => clamp(Math.min(S.w, S.h) / 800, 0.45, 1)
export function resize(S: Scene, w: number, h: number) { S.w = w; S.h = h }

// ── world and screen ─────────────────────────────────────────────────────

export function toScreen(S: Scene, p: Vec, drawn = true): Vec {
  const v = (drawn ? S.viewD : S.view) ?? S.view
  if (!v) return [0, 0]
  return [v.cx + (p[0] - v.wx) * v.u, v.cy - (p[1] - v.wy) * v.u]
}
export function toWorld(S: Scene, q: Vec): Vec {
  const v = S.viewD ?? S.view
  if (!v) return [0, 0]
  return [v.wx + (q[0] - v.cx) / v.u, v.wy - (q[1] - v.cy) / v.u]
}
export const ptS = (S: Scene, n: string, drawn = true) => toScreen(S, pt(S, n, drawn), drawn)

/** Room for the triangle and every other point of the figure, with a margin for labels. */
export function figFrame(S: Scene, names?: string[]): Rect {
  const ns = names ?? Object.keys(S.P)
  const ps = ns.map(n => S.P[n]).filter(Boolean)
  const xs = ps.map(p => p[0]), ys = ps.map(p => p[1])
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1)
  const m = size * 0.12
  return { x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, y0: Math.min(...ys) - m, y1: Math.max(...ys) + m }
}

/** A side's square, world units: its two ends, then out away from the triangle as far as it has grown. */
export function squarePts(S: Scene, c: Corner, drawn = true): Vec[] {
  const [p, q] = ENDS[c].map(n => pt(S, n, drawn))
  const k = pt(S, c, drawn)
  const d = sub(q, p), l = Math.hypot(d[0], d[1]) || 1
  let n: Vec = [-d[1] / l, d[0] / l]
  if (dot(n, sub(k, lerpV(p, q, 0.5))) > 0) n = mul(n, -1)
  const g = S.squares?.grow[c].v ?? 1
  const out = mul(n, l * g)
  return [p, q, add(q, out), add(p, out)]
}

/** Whether a screen point is inside a polygon of screen points. */
export function inPoly(p: Vec, P: Vec[]): boolean {
  let inside = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function fitView(S: Scene, L: Layout): View {
  const f = S.frame
  const pad = Math.min(L.compact ? 30 : 46, (L.board.y1 - L.board.y0) * 0.12)
  // North arrows stand up from their points on the screen: room above for them and the word North
  const top = S.extra?.norths?.length ? northPx(S) + L.labelSize * 1.2 : 0
  const bw = L.board.x1 - L.board.x0 - 2 * pad, bh = L.board.y1 - L.board.y0 - 2 * pad - top
  const fit = (g: Rect) => Math.max(0.05, Math.min(bw / Math.max(0.05, g.x1 - g.x0), bh / Math.max(0.05, g.y1 - g.y0), 420))
  let g = f
  let u = fit(g)
  // a bearing's arc (and its label outside it) needs that much room round its point
  const arcs = S.extra?.brgs ?? []
  if (arcs.length) {
    g = { ...f }
    for (const a of arcs) {
      const p = S.P[a.at]
      if (!p) continue
      const m = Math.max(0, brgRadius(S, a) + L.labelSize * (a.inside ? 0.6 : 2.0) - pad) / u
      g = { x0: Math.min(g.x0, p[0] - m), x1: Math.max(g.x1, p[0] + m), y0: Math.min(g.y0, p[1] - m), y1: Math.max(g.y1, p[1] + m) }
    }
    u = fit(g)
  }
  return { cx: (L.board.x0 + L.board.x1) / 2, cy: (L.board.y0 + L.board.y1 + top) / 2, wx: (g.x0 + g.x1) / 2, wy: (g.y0 + g.y1) / 2, u }
}

// ── labels ───────────────────────────────────────────────────────────────

/** The middle of the triangle on screen. */
export function triMiddle(S: Scene): Vec {
  const a = ptS(S, "A"), b = ptS(S, "B"), c = ptS(S, "C")
  return [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]
}

/** Roughly how wide a short label is (what is seen, not the TeX). */
export function labelWidth(tex: string, size: number): number {
  // sin, cos and tan are three letters wide; other commands about one
  const seen = tex.replace(/\\textcolor\{[^}]*\}/g, "").replace(/\\text\{([^}]*)\}/g, "$1").replace(/\\circ/g, "o").replace(/\\(sin|cos|tan)/g, "sin").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_\\ ]/g, "")
  return seen.length * size * 0.5
}

/** The arc at a corner: its radius on screen (labels keep clear of it). */
export function arcRadius(S: Scene, c: Corner): number {
  const [p, q] = ENDS[c]
  const C = ptS(S, c)
  return Math.min(36, dist(C, ptS(S, p)) * 0.28, dist(C, ptS(S, q)) * 0.28)
}

/** Where an angle's label goes: along its bisector, clear of the arc and of both arms. */
export function angleLabelAt(S: Scene, c: Corner, size: number, tex: string): Vec {
  const [p, q] = ENDS[c]
  const C = ptS(S, c), a = ptS(S, p), b = ptS(S, q)
  const a1 = Math.atan2(a[1] - C[1], a[0] - C[0]), a2 = Math.atan2(b[1] - C[1], b[0] - C[0])
  const sw = turn(a1, a2), half = Math.abs(sw) / 2, bis = a1 + sw / 2
  const need = Math.max(size * 0.95, labelWidth(tex, size) * 0.55 + 4)
  const r = Math.max(clamp(need / Math.max(0.2, Math.sin(half)), size * 1.9, size * 4.4), arcRadius(S, c) + size * 0.9)
  return add(C, mul([Math.cos(bis), Math.sin(bis)], r))
}

/** Where a side's label goes: outside the triangle by its middle, clear by half its own size. */
export function sideLabelAt(S: Scene, c: Corner, size: number, tex: string): Vec {
  const [p, q] = ENDS[c]
  return segLabelAt(S, ptS(S, p), ptS(S, q), size, tex, triMiddle(S), S.sideInside.has(c), S.sideAlong[c] ?? 0.5)
}

function segLabelAt(S: Scene, a: Vec, b: Vec, size: number, tex: string, mid: Vec, inside: boolean, along = 0.5): Vec {
  void S
  const m = lerpV(a, b, along)
  const d = sub(b, a), l = Math.hypot(d[0], d[1]) || 1
  let n: Vec = [-d[1] / l, d[0] / l]
  if ((dot(n, sub(mid, m)) > 0) !== inside) n = mul(n, -1)
  const halfW = labelWidth(tex, size) / 2, halfH = size * 0.55
  const off = Math.max(size * 0.75 + 6, Math.abs(n[0]) * (halfW + 8) + Math.abs(n[1]) * (halfH + 7))
  return add(m, mul(n, off))
}

/** The pair colour of an angle or side, if its pair is coloured. */
export const pairCol = (S: Scene, c: Corner) => (S.coloured.has(c) ? PAIR_COL[c] : CHALK)
export const angCol = (S: Scene, c: Corner) => (S.coloured.has(c) || S.angColoured.has(c) ? PAIR_COL[c] : CHALK)

function computeLabels(S: Scene, L: Layout): Lab[] {
  const out: Lab[] = []
  const size = L.labelSize
  const big = S.biggest ? biggestCorner(S, S.biggest) : null
  if (S.vis.angLabs.v > 0.01) {
    for (const c of CORNERS) {
      const tex = S.angText[c]?.(S)
      if (!tex) continue
      out.push({ key: `ang-${c}`, tex, col: angCol(S, c), at: angleLabelAt(S, c, size, tex), size, op: S.vis.angLabs.v, pulse: S.pulseAng.has(c) || big === c, drag: !!S.fill?.items[`ang-${c}`] })
    }
  }
  if (S.vis.sideLabs.v > 0.01) {
    for (const c of CORNERS) {
      const tex = S.sideText[c]?.(S)
      if (!tex) continue
      out.push({ key: `side-${c}`, tex, col: pairCol(S, c), at: sideLabelAt(S, c, size, tex), size: size + 1, op: S.vis.sideLabs.v, pulse: S.pulseSide.has(c) || big === c, drag: !!S.fill?.items[`side-${c}`] })
    }
  }
  if (S.squares && S.vis.squares.v > 0.01) {
    for (const c of S.squares.on) {
      const tex = S.squares.area[c]?.(S)
      const g = S.squares.grow[c].v
      if (!tex || g < 0.6) continue
      const P = squarePts(S, c).map(p => toScreen(S, p))
      const m: Vec = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]
      out.push({ key: `sq-${c}`, tex, col: PAIR_COL[c], at: m, size: size + 3, op: S.vis.squares.v * clamp((g - 0.6) / 0.4, 0, 1) })
    }
  }
  // a quiet figure's other parts keep their lines (faint) but not their numbers
  if (S.extra?.labels && !S.extra.quiet && S.vis.extra.v > 0.01) {
    const mid = triMiddle(S)
    for (const e of S.extra.labels) {
      const tex = e.tex
      out.push({ key: `X-${e.a}${e.b}`, tex, col: e.col ?? CHALK, at: segLabelAt(S, ptS(S, e.a), ptS(S, e.b), size, tex, mid, !!e.inside), size, op: S.vis.extra.v, drag: !!S.fill?.items[`X-${e.a}${e.b}`] })
    }
  }
  if (S.extra?.texts && S.vis.extra.v > 0.01) {
    S.extra.texts.forEach((t, i) => out.push({ key: `XT-${i}`, tex: t.tex, col: t.col ?? CHALK, at: toScreen(S, t.at), size: size + 1, op: S.vis.extra.v, pulse: t.pulse }))
  }
  if (S.extra?.arcs && !S.extra.quiet && S.vis.extra.v > 0.01) {
    for (const g of S.extra.arcs) {
      if (!g.tex) continue
      out.push({ key: `XA-${g.at}${g.a}${g.b}`, tex: g.tex, col: g.col ?? CHALK, at: extraArcGeom(S, g, size).labelAt, size, op: S.vis.extra.v, pulse: g.pulse })
    }
  }
  if (S.vis.letters.v > 0.01) {
    const mid = triMiddle(S)
    for (const [n, letter] of Object.entries(S.names)) {
      if (!letter || !S.P[n]) continue
      const p = ptS(S, n)
      let d = S.letterDir[n] ?? sub(p, mid)
      let far = 0
      // a point with a North arrow or bearings: its letter keeps clear of the arrow, the lines and the bearings' labels
      if (!S.letterDir[n] && (S.extra?.norths?.includes(n) || S.extra?.brgs?.some(a => a.at === n))) {
        const lines = linesAt(S, n)
        const arcs = (S.extra?.brgs ?? []).filter(a => a.at === n && S.P[a.at])
        const inArcs = (b: number) => arcs.filter(a => normB(b - a.from) <= a.sweep)
        const gapTo = (b: number) => Math.min(180, ...lines.map(x => Math.abs(((b - x) % 360 + 540) % 360 - 180)))
        const want = brgOfScr(d)
        let best = want, score = -Infinity
        for (let b = 0; b < 360; b += 5) {
          // clear of every line, not inside a bearing's wedge (its label lives there), near where it would be anyway
          const v = Math.min(gapTo(b), 60) - (inArcs(b).length ? 40 : 0) - Math.abs(((b - want) % 360 + 540) % 360 - 180) * 0.15
          if (v > score) { score = v; best = b }
        }
        d = dirScr(best)
        // inside a wedge after all (bearings all the way round): out past the arcs
        if (inArcs(best).length) far = Math.max(...inArcs(best).map(a => brgRadius(S, a))) + size * 0.8
      }
      const l = Math.hypot(d[0], d[1]) || 1
      if (far) { out.push({ key: `L-${n}`, tex: letter, col: CORNERS.includes(n as Corner) && S.coloured.has(n as Corner) ? PAIR_COL[n as Corner] : CHALK, at: add(p, mul(d, far / l)), size: size + 1, op: S.vis.letters.v }); continue }
      out.push({ key: `L-${n}`, tex: letter, col: CORNERS.includes(n as Corner) && S.coloured.has(n as Corner) ? PAIR_COL[n as Corner] : CHALK, at: add(p, mul(d, (size * 0.95 + 4) / l)), size: size + 1, op: S.vis.letters.v })
    }
  }
  if (S.extra && S.vis.extra.v > 0.01) {
    // the word North at the top of each North arrow
    for (const n of S.extra.norths ?? []) {
      if (!S.P[n]) continue
      const p = ptS(S, n)
      out.push({ key: `NW-${n}`, tex: "North", col: CHALK, at: [p[0], p[1] - northPx(S) - size * 0.72], size: size - 3, op: S.vis.extra.v * 0.85, word: true })
    }
    const used: Record<string, number[]> = {}
    for (const a of S.extra.brgs ?? []) {
      if (!a.tex || !S.P[a.at]) continue
      const g = a.grow ? a.grow.v : 1
      if (g < 0.6) continue
      out.push({ key: `XB-${a.id}`, tex: a.tex, col: a.col, at: brgLabelAt(S, a, size, (used[a.at] ??= [])), size, op: S.vis.extra.v * clamp((g - 0.6) / 0.4, 0, 1), pulse: a.pulse })
    }
  }
  unclash(S, out, size)
  return out
}

// ── bearings on the figure ───────────────────────────────────────────────

/** The way a bearing points on the screen (North up, clockwise). */
export const dirScr = (b: number): Vec => [Math.sin(b * RAD), -Math.cos(b * RAD)]
const normB = (b: number) => ((b % 360) + 360) % 360
/** The bearing of a screen direction. */
const brgOfScr = (v: Vec) => normB(Math.atan2(v[0], -v[1]) * DEG)
/** How long a North arrow is on the screen. */
export const northPx = (S: Scene) => clamp(Math.min(S.w, S.h) * 0.09, 40, 70)
/** A bearing arc's radius on the screen. */
/** (it scales with the screen, so a small figure on a short screen is not swamped by its arcs) */
export const brgRadius = (S: Scene, a: BrgArc) => clamp(Math.min(S.w, S.h) * 0.048, 17, 40) * (a.r ?? 1)

/** The bearings of the lines that leave a point: its North (and South) line, the triangle's sides, the figure's lines. */
function linesAt(S: Scene, n: string): number[] {
  const p = ptS(S, n)
  const out: number[] = []
  if (S.extra?.norths?.includes(n)) out.push(0)
  if (S.extra?.souths?.includes(n)) out.push(180)
  const pairs: [string, string][] = [...CORNERS.map(c => ENDS[c] as [string, string]), ...(S.extra?.segs ?? []), ...(S.extra?.dash ?? [])]
  for (const [a, b] of pairs) {
    if (!S.P[a] || !S.P[b]) continue
    if (a === n) out.push(brgOfScr(sub(ptS(S, b), p)))
    if (b === n) out.push(brgOfScr(sub(ptS(S, a), p)))
  }
  return out
}

/**
 * Where a bearing's label goes: in the widest gap between the lines inside
 * its sweep, skipping a gap another label at that point has taken, and out
 * past its arc by as much as the gap's width needs.
 */
export function brgLabelAt(S: Scene, a: BrgArc, size: number, used: number[]): Vec {
  const C = ptS(S, a.at), r = brgRadius(S, a)
  const inside = linesAt(S, a.at).map(d => normB(d - a.from)).filter(d => d > 1 && d < a.sweep - 1).sort((x, y) => x - y)
  const cuts = [0, ...inside, a.sweep]
  const gaps = cuts.slice(1).map((y, i) => ({ mid: a.from + (cuts[i] + y) / 2, w: y - cuts[i] })).sort((x, y) => y.w - x.w)
  const free = gaps.find(g => used.every(u => Math.abs(((g.mid - u) % 360 + 540) % 360 - 180) > 24)) ?? gaps[0]
  used.push(free.mid)
  if (a.inside) return add(C, mul(dirScr(free.mid), Math.max(r * 0.62, r - size * 1.15)))
  const need = (labelWidth(a.tex ?? "", size) * 0.5 + 5) / Math.max(0.2, Math.sin((Math.min(90, free.w / 2) * Math.PI) / 180))
  return add(C, mul(dirScr(free.mid), Math.min(r + Math.max(size * 0.95, need), r + size * 2.4)))
}

/** The bearing arc under a tap, if any (only within its sweep, out to a little past its arc). */
function brgHit(S: Scene, p: Vec): string | null {
  for (const a of S.extra?.brgs ?? []) {
    if (!S.P[a.at] || a.noTap) continue
    const v = sub(p, ptS(S, a.at)), d = Math.hypot(v[0], v[1])
    if (d < 8 || d > brgRadius(S, a) + 18) continue
    if (normB(brgOfScr(v) - a.from) <= a.sweep) return a.id
  }
  return null
}

/**
 * A side's length that lands on another label (an angle, a letter) slides
 * along its side until it is clear. Labels that are clear stay in the middle.
 */
function unclash(S: Scene, out: Lab[], size: number) {
  const box = (l: Lab, at = l.at) => {
    const hw = labelWidth(l.tex, l.size) / 2 + 1, hh = l.size * 0.5
    return [at[0] - hw, at[1] - hh, at[0] + hw, at[1] + hh]
  }
  // how much two boxes overlap (0: clear)
  const hit = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]))
  // the figure's lines and arcs: a label on one of them is as bad as on another label
  const segs: [Vec, Vec][] = [...CORNERS.map(c => ENDS[c].map(n => ptS(S, n)) as [Vec, Vec]), ...[...(S.extra?.segs ?? []), ...(S.extra?.dash ?? [])].filter(([a, b]) => S.P[a] && S.P[b]).map(([a, b]) => [ptS(S, a), ptS(S, b)] as [Vec, Vec])]
  const arcs: [Vec, number][] = [
    ...CORNERS.filter(c => !S.arcsOnly || S.arcsOnly.includes(c)).map(c => [ptS(S, c), arcRadius(S, c)] as [Vec, number]),
    ...(S.extra?.arcs ?? []).map(g => { const G = extraArcGeom(S, g, size); return [G.C, G.r] as [Vec, number] }),
  ]
  const onFigure = (b: number[]) => segs.filter(([p, q]) => segHitsBox(p, q, b)).length + arcs.filter(([C, r]) => Math.hypot(clamp(C[0], b[0], b[2]) - C[0], clamp(C[1], b[1], b[3]) - C[1]) < r).length
  S.slid = []
  for (const l of out) {
    if (!l.key.startsWith("side-")) continue
    const c = l.key.slice(5) as Corner
    if (S.sideAlong[c] !== undefined) continue
    const others = out.filter(o => o !== l && o.op > 0.01).map(o => box(o))
    // only a label on another label moves; the lines and arcs then say where to
    const onLabels = (at: Vec) => others.reduce((sum, b) => sum + hit(box(l, at), b), 0)
    if (!onLabels(l.at)) continue
    const clash = (at: Vec) => onLabels(at) + onFigure(box(l, at)) * size * size
    // the least crowded place along the side wins (the middle if nothing is better)
    const [p, q] = ENDS[c]
    let best = { at: l.at, v: clash(l.at) }
    for (const t of [0.62, 0.38, 0.72, 0.28, 0.82, 0.18]) {
      const at = segLabelAt(S, ptS(S, p), ptS(S, q), size, l.tex, triMiddle(S), S.sideInside.has(c), t)
      const v = clash(at)
      if (v < best.v) best = { at, v }
      if (!v) break
    }
    if (best.at !== l.at) { l.at = best.at; S.slid.push(c) }
  }
}

/** Whether a line segment crosses a box [x0, y0, x1, y1] (Liang-Barsky). */
function segHitsBox(p: Vec, q: Vec, b: number[]): boolean {
  let t0 = 0, t1 = 1
  const d = [q[0] - p[0], q[1] - p[1]]
  const sides: [number, number][] = [[-d[0], p[0] - b[0]], [d[0], b[2] - p[0]], [-d[1], p[1] - b[1]], [d[1], b[3] - p[1]]]
  for (const [k, m] of sides) {
    if (k === 0) { if (m < 0) return false; continue }
    const t = m / k
    if (k < 0) { if (t > t1) return false; if (t > t0) t0 = t } else { if (t < t0) return false; if (t < t1) t1 = t }
  }
  return t0 <= t1
}

/** An angle arc at a point of a figure (not one of the triangle's own angles). */
export interface ExtraArc {
  at: string; a: string; b: string; tex?: string; col?: string; pulse?: boolean
  /** a bigger arc (> 1) goes round a smaller one inside it */
  scale?: number
  /** where along the arc its label sits (0.5 the middle) */
  along?: number
  /** a narrow angle: its label may go as far out as the wedge needs */
  far?: boolean
}

/** An arc at a point of a figure that is not one of the triangle's angles. */
export function extraArcGeom(S: Scene, g: ExtraArc, size: number) {
  const C = ptS(S, g.at), a = ptS(S, g.a), b = ptS(S, g.b)
  const a1 = Math.atan2(a[1] - C[1], a[0] - C[0]), a2 = Math.atan2(b[1] - C[1], b[0] - C[0])
  const sw = turn(a1, a2), along = g.along ?? 0.5, room = Math.abs(sw) * Math.min(along, 1 - along), bis = a1 + sw * along
  const r = Math.min(36, dist(C, a) * 0.28, dist(C, b) * 0.28) * (g.scale ?? 1)
  const need = Math.max(size * 0.95, labelWidth(g.tex ?? "", size) * 0.55 + 4)
  const most = g.far ? Math.max(size * 4.4, Math.min(dist(C, a), dist(C, b)) * 0.8) : size * 4.4
  const lr = Math.max(clamp(need / Math.max(0.2, Math.sin(room)), size * 1.9, most), r + size * 0.9)
  return { C, a1, sweep: sw, r, labelAt: add(C, mul([Math.cos(bis), Math.sin(bis)], lr)) }
}

/** The corner with the biggest (or smallest) angle, as shown. */
export function biggestCorner(S: Scene, which: "max" | "min"): Corner {
  const a = shownAngles(S)
  return CORNERS.reduce((best, c) => ((which === "max" ? a[c] > a[best] : a[c] < a[best]) ? c : best), "A" as Corner)
}

// ── animation ────────────────────────────────────────────────────────────

export function step(S: Scene, dt: number) {
  const k = (f: number) => 1 - Math.pow(1 - f, dt * 60)
  for (const key of VIS_KEYS) {
    const s = S.vis[key]
    s.v += (s.t - s.v) * k(0.12)
    if (Math.abs(s.t - s.v) < 0.002) s.v = s.t
  }
  if (S.squares) for (const c of S.squares.on) { const g = S.squares.grow[c]; g.v += (g.t - g.v) * k(0.07); if (Math.abs(g.t - g.v) < 0.002) g.v = g.t }
  for (const a of S.extra?.brgs ?? []) if (a.grow) { a.grow.v += (a.grow.t - a.grow.v) * k(0.06); if (Math.abs(a.grow.t - a.grow.v) < 0.002) a.grow.v = a.grow.t }
  S.eqRoom.v += (S.eqRoom.t - S.eqRoom.v) * k(0.12)
  const fp = k(S.drag ? 0.5 : 0.14)
  for (const [n, p] of Object.entries(S.P)) {
    const d = S.D[n]
    if (!d) { S.D[n] = [p[0], p[1]]; continue }
    S.D[n] = lerpV(d, p, fp)
  }
  for (const n of Object.keys(S.D)) if (!S.P[n]) delete S.D[n]
  if (S.height) S.height.drop = clamp(S.height.drop, 0, 1)

  const L = layout(S)
  if (S.frameFn && !S.drag) S.frame = S.frameFn(S)
  if (!S.drag || !S.view) S.view = fitView(S, L)
  if (!S.viewD) S.viewD = { ...S.view }
  const f = k(0.1)
  const V = S.view, W = S.viewD
  S.viewD = { cx: W.cx + (V.cx - W.cx) * f, cy: W.cy + (V.cy - W.cy) * f, wx: W.wx + (V.wx - W.wx) * f, wy: W.wy + (V.wy - W.wy) * f, u: W.u + (V.u - W.u) * f }

  let node = S.eqFn ? S.eqFn(S) : null
  let size = L.eqSize
  const fits = (n: ENode, sz: number) => extent(n, sz).w <= L.eqW - 32
  if (node && S.wrapEq) {
    // rather than going very small, a long line breaks onto two
    while (size > 19 && !fits(node, size)) size -= 1
    if (!fits(node, size)) {
      const two = wrapRow(node, L.eqSize, L.eqW - 32)
      if (two) { node = two; size = L.eqSize }
    }
  }
  if (node) while (size > 14 && !fits(node, size)) size -= 1
  // still too wide with a long calculation typed: the box scrolls like a calculator's display, showing the end
  const typed = S.input?.value ?? ""
  if (node && !fits(node, size) && typed.length > 1) {
    for (let k = 1; k < typed.length; k++) {
      const n2 = withBoxTex(node, `\\cdots ${calcTex(typed.slice(k))}`)
      if (fits(n2, size)) { node = n2; break }
    }
  }
  // two lines of maths need more room than one
  if (node) { const e = extent(node, size); S.eqRoom.t = e.up + e.down + size * 1.1 } else S.eqRoom.t = 0
  S.eq.size = size
  S.eq.cx = L.midX
  S.eq.cy = L.eqY
  eqSet(S.eq, node, S.eq.goneTo)
  eqStep(S.eq, dt, S.vis.eq.v > 0.05)
  S.tick?.(S)

  S.labs = computeLabels(S, L)
  const fl = k(S.drag ? 0.6 : 0.16)
  const keep = new Set<string>()
  for (const l of S.labs) {
    keep.add(l.key)
    const d = S.labD[l.key]
    S.labD[l.key] = d ? lerpV(d, l.at, fl) : [l.at[0], l.at[1]]
  }
  for (const key of Object.keys(S.labD)) if (!keep.has(key)) delete S.labD[key]

  if (S.timers.length) {
    const due = S.timers.filter(t => S.time >= t.at)
    S.timers = S.timers.filter(t => S.time < t.at)
    for (const t of due) t.fn(S)
  }
  S.flashGood = Math.max(0, S.flashGood - dt)
  if (S.note && S.time > S.note.until) S.note = null
}

// ── beat helpers ─────────────────────────────────────────────────────────

export function show(S: Scene, keys: VisKey[]) {
  for (const k of VIS_KEYS) S.vis[k].t = keys.includes(k) ? 1 : 0
}
export function later(S: Scene, seconds: number, fn: (S: Scene) => void) {
  S.timers.push({ at: S.time + seconds, fn })
}
export function say(S: Scene, text: string, tone: "wrong" | "calm" = "wrong", seconds = 2.8) {
  S.note = { text, until: S.time + seconds, tone }
}

export function resetBeat(S: Scene) {
  S.mode = "none"
  S.drag = null
  S.moved = 0
  S.releases = 0
  S.snapped = false
  S.locked = false
  S.frameFn = null
  S.names = { A: "A", B: "B", C: "C" }
  S.coloured = new Set()
  S.angColoured = new Set()
  S.angText = {}
  S.sideText = {}
  S.pulseAng = new Set()
  S.pulseSide = new Set()
  S.glowSide = new Set()
  S.glowAng = new Set()
  S.light = null
  S.biggest = null
  S.angDp = 0
  S.extra = null
  S.ghost = null
  S.height = null
  S.swing = null
  S.squares = null
  S.bars = null
  S.regions = null
  S.onRegion = null
  S.regionLit = null
  S.dragTex = {}
  S.sideInside = new Set()
  S.sideAlong = {}
  S.letterDir = {}
  S.arcsOnly = null
  S.movable = []
  S.rule = null
  S.lockOnSnap = false
  S.releaseNote = null
  S.eqFn = null
  S.alg = null
  S.solve = null
  S.eq.goneTo = {}
  S.eq.goneFade = {}
  S.eq.slow = null
  S.chips = []
  S.onChip = null
  S.tapAtoms = []
  S.onAtom = null
  S.dragAtoms = []
  S.onAtomDrop = null
  S.fill = null
  S.tapAngles = null
  S.onAngle = null
  S.onBrg = null
  S.tapSides = null
  S.onSide = null
  S.choice = null
  S.tick = null
  S.timers = []
  S.walkTex = null
  S.input = null
  S.got = new Set()
  S.touched = null
  S.note = null
  // points other than the triangle's belong to the beat that made them
  for (const n of Object.keys(S.P)) if (!CORNERS.includes(n as Corner)) delete S.P[n]
}

/** A label's place on screen right now (for things that fly from it). */
export const labAt = (S: Scene, key: string): Vec | undefined => (S.labD[key] ? [S.labD[key][0], S.labD[key][1]] : undefined)

export function startInput(S: Scene, spec: Omit<CalcInput, "value" | "tries" | "state" | "wrongAt">) {
  S.input = { ...spec, value: "", tries: 0, state: "idle", wrongAt: -9 }
}

/**
 * A row of maths on two lines, broken at a + or − (which starts the second
 * line) or just after the =, wherever the longer line comes out shortest.
 * Every piece keeps its id, so the line glides apart rather than jumping.
 */
function wrapRow(n: ENode, size0: number, maxW: number): ENode | null {
  if (n.k !== "row" || n.items.length < 4) return null
  let best: { cut: number; w: number } | null = null
  for (let i = 2; i < n.items.length - 1; i++) {
    const it = n.items[i]
    if (it.k !== "a" || !it.op || !["+", "-", "="].includes(it.tex)) continue
    const cut = it.tex === "=" ? i + 1 : i
    const w = Math.max(extent(row(n.items.slice(0, cut), n.gap), size0).w, extent(row(n.items.slice(cut), n.gap), size0).w)
    if (!best || w < best.w) best = { cut, w }
  }
  if (!best || best.w > maxW * 1.6) return null
  return frac("wrap", row(n.items.slice(0, best.cut), n.gap), row(n.items.slice(best.cut), n.gap), "rgba(0,0,0,0)")
}

/** The same equation with the answer box showing other text. */
function withBoxTex(n: ENode, tex: string): ENode {
  if (n.k === "box") return n.slot ? n : { ...n, tex }
  if (n.k === "row") return { ...n, items: n.items.map(i => withBoxTex(i, tex)) }
  if (n.k === "frac") return { ...n, num: withBoxTex(n.num, tex), den: withBoxTex(n.den, tex) }
  if (n.k === "paren") return { ...n, child: withBoxTex(n.child, tex) }
  return n
}

/** The answer box, for an equation's tail. */
export function boxNode(S: Scene): ENode {
  const inp = S.input
  return { k: "box", id: "box", tex: inp ? calcTex(inp.value) : "", state: inp?.state ?? "idle", wrongAt: inp?.wrongAt ?? -9 }
}

// ── input ────────────────────────────────────────────────────────────────

const tol = (S: Scene) => (S.touch ? 40 : 28)

export function distToSeg(p: Vec, a: Vec, b: Vec) {
  const ab = sub(b, a)
  const t = clamp(dot(sub(p, a), ab) / Math.max(1e-9, dot(ab, ab)), 0, 1)
  return dist(p, add(a, mul(ab, t)))
}

/** The far end of the swinging side, world units. */
export function swingEnd(S: Scene): Vec | null {
  const g = S.swing
  if (!g) return null
  const p = pt(S, g.pivot, false)
  return [p[0] + Math.cos(g.ang * RAD) * g.len, p[1] + Math.sin(g.ang * RAD) * g.len]
}

/** The corner the height comes down from. */
export const heightFrom = (S: Scene): Corner => S.height?.from ?? "C"

/** Where along its base the height lands: 0 and 1 are the base's ends, outside them it misses the side. */
export function heightT(S: Scene, drawn = true): number {
  const f = heightFrom(S)
  const [p, q] = ENDS[f]
  const A = pt(S, p, drawn), B = pt(S, q, drawn), C = pt(S, f, drawn)
  const ab = sub(B, A)
  return dot(sub(C, A), ab) / Math.max(1e-9, dot(ab, ab))
}

/** The foot of the height (world): on the line through the base, even past its ends. */
export function heightFoot(S: Scene, drawn = true): Vec {
  const [p, q] = ENDS[heightFrom(S)]
  const A = pt(S, p, drawn), B = pt(S, q, drawn)
  return add(A, mul(sub(B, A), heightT(S, drawn)))
}

/** The point the angle hit-test aims at: a little inside the corner, along its bisector. */
export function angleSpot(S: Scene, c: Corner): Vec {
  const [p, q] = ENDS[c]
  const C = ptS(S, c), a = ptS(S, p), b = ptS(S, q)
  const u = (v: Vec) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l] as Vec }
  const bis = u(add(u(sub(a, C)), u(sub(b, C))))
  return add(C, mul(bis, Math.min(34, arcRadius(S, c) + 8)))
}

/** The angle nearest a tap (its arc or its label), and how far. */
function nearestAngle(S: Scene, p: Vec): [Corner | null, number] {
  let best: Corner | null = null, bd = Infinity
  for (const c of S.tapAngles ?? CORNERS) {
    const d = Math.min(dist(p, angleSpot(S, c)), S.labD[`ang-${c}`] ? dist(p, S.labD[`ang-${c}`]) : Infinity)
    if (d < bd) { bd = d; best = c }
  }
  return [best, bd]
}

/** The side nearest a tap (the line or its label), and how far. */
function nearestSide(S: Scene, p: Vec): [Corner | null, number] {
  let best: Corner | null = null, bd = Infinity
  for (const c of S.tapSides ?? CORNERS) {
    const [a, b] = ENDS[c]
    const d = Math.min(distToSeg(p, ptS(S, a), ptS(S, b)), S.labD[`side-${c}`] ? dist(p, S.labD[`side-${c}`]) : Infinity)
    if (d < bd) { bd = d; best = c }
  }
  return [best, bd]
}

/** Is a tap inside a corner's arc (between its arms, a little past the arc)? */
function inArc(S: Scene, c: Corner, p: Vec): boolean {
  const [q1, q2] = ENDS[c]
  const C = ptS(S, c), v = sub(p, C)
  if (Math.hypot(v[0], v[1]) > arcRadius(S, c) + 14) return false
  const ang = (w: Vec) => Math.atan2(w[1], w[0])
  const a1 = ang(sub(ptS(S, q1), C)), sw = turn(a1, ang(sub(ptS(S, q2), C))), t = turn(a1, ang(v))
  return sw > 0 ? t >= 0 && t <= sw : t <= 0 && t >= sw
}

export function pointerDown(S: Scene, p: Vec, touch: boolean): boolean {
  S.touch = touch
  const L = layout(S)
  if (S.mode === "drag" || S.mode === "rule") {
    if (S.locked) return false
    const names = S.mode === "rule" && S.rule ? [S.rule.pt] : S.movable
    let best: string | null = null, bd = Infinity
    for (const n of names) { const d = dist(p, ptS(S, n)); if (d < bd) { bd = d; best = n } }
    if (best && bd < tol(S) + 16) { S.drag = { kind: "corner", pt: best }; S.touched = { kind: "tri" }; return true }
    return false
  }
  if (S.mode === "drop") {
    const top = ptS(S, heightFrom(S))
    if (dist(p, top) < tol(S) + 14) { S.drag = { kind: "drop" }; return true }
    return false
  }
  if (S.mode === "swing") {
    if (S.locked) return false
    const e = swingEnd(S)
    if (!e) return false
    const E = toScreen(S, e), Pv = ptS(S, S.swing!.pivot)
    if (dist(p, E) < tol(S) + 16 || (distToSeg(p, Pv, E) < tol(S) && dist(p, Pv) > 40)) { S.drag = { kind: "swing" }; return true }
    return false
  }
  if (S.mode === "tapAngle") {
    const [c, d] = nearestAngle(S, p)
    // a bearing's arc, unless the tap is inside a corner's own angle
    const b = S.onBrg ? brgHit(S, p) : null
    if (b && !(c && inArc(S, c, p))) { S.onBrg!(S, b); return false }
    if (c && d < tol(S) + 22) S.onAngle?.(S, c)
    return false
  }
  if (S.mode === "tapSide") {
    const [c, d] = nearestSide(S, p)
    if (c && d < tol(S)) S.onSide?.(S, c)
    return false
  }
  // a side or an angle, in either order: inside a corner's arc it is the angle, elsewhere the nearer one
  if (S.mode === "tapPair") {
    const [ac, ad] = nearestAngle(S, p), [sc, sd] = nearestSide(S, p)
    const angOk = !!ac && ad < tol(S) + 22, sideOk = !!sc && sd < tol(S)
    if (ac && angOk && (!sideOk || inArc(S, ac, p) || ad <= sd)) S.onAngle?.(S, ac)
    else if (sc && sideOk) S.onSide?.(S, sc)
    return false
  }
  if (S.mode === "tapSquare" && S.squares) {
    for (const c of S.squares.on) if (inPoly(p, squarePts(S, c).map(q => toScreen(S, q)))) { S.onSide?.(S, c); return false }
    return false
  }
  if (S.mode === "tapRegion" && S.regions) {
    for (const r of S.regions) if (inPoly(p, r.pts.map(n => ptS(S, n)))) { S.onRegion?.(S, r.id); return false }
    return false
  }
  if (S.mode === "fill" && S.fill) {
    let best: string | null = null, bd = Infinity
    for (const key of Object.keys(S.fill.items)) {
      const at = S.labD[key]
      if (!at) continue
      const d = dist(p, at)
      if (d < bd) { bd = d; best = key }
    }
    if (best && bd < tol(S) + 10) { S.drag = { kind: "label", key: best, p }; return true }
    return false
  }
  if (S.mode === "solve" || S.mode === "tapEq") {
    for (const c of chipRects(S, L)) if (inRect(p, c.r, 8)) { S.drag = { kind: "chip", id: c.id, p }; return true }
    if (S.dragAtoms.length) {
      const id = eqHit(S.eq, p, S.dragAtoms)
      if (id) { S.drag = { kind: "atom", id, p }; return true }
    }
    if (S.tapAtoms.length) {
      const id = eqHit(S.eq, p, S.tapAtoms)
      if (id) S.onAtom?.(S, id)
    }
    return false
  }
  return false
}

export function pointerMove(S: Scene, p: Vec) {
  const d = S.drag
  if (!d) return
  if (d.kind === "chip" || d.kind === "atom" || d.kind === "label") { S.moved += dist(p, d.p); d.p = p; return }
  const w = toWorld(S, p)
  if (d.kind === "corner") {
    const old = S.P[d.pt]
    let np: Vec = S.rule && S.rule.pt === d.pt ? S.rule.place(S, w) : w
    S.snapped = false
    const sn = S.rule && S.rule.pt === d.pt ? S.rule.snap?.(S, np) : null
    if (sn) { np = sn; S.snapped = true }
    // a free corner keeps the triangle a fair one (it never folds flat or turns inside out)
    if (S.mode === "drag") {
      // a free corner stays on the board and keeps the triangle a fair one (it never folds flat or turns inside out)
      const f = S.frame
      np = [clamp(np[0], f.x0 + 0.3, f.x1 - 0.3), clamp(np[1], f.y0 + 0.3, f.y1 - 0.3)]
      if (!goodTri({ ...S.P, [d.pt]: np })) return
    }
    S.moved += dist(old, np) * (S.viewD?.u ?? 30)
    S.P[d.pt] = np
    return
  }
  if (d.kind === "drop" && S.height) {
    const C = pt(S, heightFrom(S), false), H = heightFoot(S, false)
    const total = dist(C, H)
    const along = dot(sub(w, C), sub(H, C)) / Math.max(1e-9, total * total)
    S.height.drop = clamp(along, 0, 1) > 0.9 ? 1 : clamp(along, 0, 1)
    return
  }
  if (d.kind === "swing" && S.swing) {
    const g = S.swing
    const P0 = pt(S, g.pivot, false)
    let a = Math.atan2(w[1] - P0[1], w[0] - P0[0]) * DEG
    S.snapped = false
    for (const i of g.want) {
      const L = g.lands[i]
      const la = Math.atan2(L[1] - P0[1], L[0] - P0[0]) * DEG
      if (Math.abs(turn(a * RAD, la * RAD)) * DEG < 4) { a = la; S.snapped = true }
    }
    S.moved += Math.abs(turn(g.ang * RAD, a * RAD)) * g.len * (S.viewD?.u ?? 30)
    g.ang = a
  }
}

export function pointerUp(S: Scene) {
  const d = S.drag
  if (!d) return
  S.drag = null
  S.releases++
  if (d.kind === "chip") {
    const L = layout(S)
    if (d.p[1] < L.chipsY - 26) S.onChip?.(S, d.id, d.p)
    return
  }
  if (d.kind === "atom") {
    const onto = eqHit(S.eq, d.p, undefined, 6)
    S.onAtomDrop?.(S, d.id, onto && onto !== d.id ? onto : null, d.p)
    return
  }
  if (d.kind === "label") {
    const slots = S.fill?.slots.filter(s => !S.fill!.filled[s.id]).map(s => s.id) ?? []
    const onto = eqHit(S.eq, d.p, slots, 14)
    S.fill?.onDrop(S, d.key, onto, d.p)
    return
  }
  if (d.kind === "drop") {
    if (S.height && S.height.drop < 1) {
      S.height.drop = 0
      const [p, q] = ENDS[heightFrom(S)]
      say(S, `Pull it all the way down to $${S.names[p] ?? p}${S.names[q] ?? q}$.`, "calm", 3)
    }
    return
  }
  if (d.kind === "corner" && S.mode === "drag" && (CORNERS as string[]).includes(d.pt)) {
    const np = wholeDegrees(S, d.pt as Corner)
    if (np) S.P[d.pt] = np
  }
  if (S.snapped && S.lockOnSnap) {
    S.locked = true
    S.flashGood = 1
    S.note = null
    if (d.kind === "swing" && S.swing) {
      const g = S.swing, P0 = pt(S, g.pivot, false)
      const i = g.want.find(j => Math.abs(turn(g.ang * RAD, Math.atan2(g.lands[j][1] - P0[1], g.lands[j][0] - P0[0]))) < 1e-6)
      if (i !== undefined) { g.landed.push(i); g.want = g.want.filter(j => j !== i) }
    }
    return
  }
  const n = S.releaseNote?.(S)
  if (n) say(S, n, "calm", 3.2)
}

export function dragAt(S: Scene): Vec | null {
  const d = S.drag
  return d && (d.kind === "chip" || d.kind === "atom" || d.kind === "label") ? d.p : null
}

// ── chips ────────────────────────────────────────────────────────────────

export function chipRects(S: Scene, L: Layout): { id: string; r: Rect }[] {
  if (!S.chips.length) return []
  const size = L.eqSize * 0.9
  const gap = 18
  const ws = S.chips.map(c => measure(c.tex, size).w + size * 1.3)
  const total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1)
  let x = L.midX - total / 2
  const hgt = size * 1.9
  return S.chips.map((c, i) => {
    const r = { x0: x, x1: x + ws[i], y0: L.chipsY - hgt / 2, y1: L.chipsY + hgt / 2 }
    x += ws[i] + gap
    return { id: c.id, r }
  })
}

const inRect = (p: Vec, r: Rect, pad = 0) => p[0] >= r.x0 - pad && p[0] <= r.x1 + pad && p[1] >= r.y0 - pad && p[1] <= r.y1 + pad

// ── typed answers: the calculator ────────────────────────────────────────

export function typeKey(S: Scene, key: string) {
  const inp = S.input
  if (!inp || inp.state === "right" || inp.state === "guessed") return
  if (key === "go") { check(S); return }
  if (key === "SHIFT") { inp.shift = !inp.shift; return }
  if ((inp.state === "wrong" || inp.fresh) && key !== "back") inp.value = ""
  inp.fresh = false
  const k = inp.shift && INV_KEY[key] ? INV_KEY[key] : key
  inp.shift = false
  inp.value = calcType(inp.value, k, inp.max)
  inp.state = "idle"
}

function check(S: Scene) {
  const inp = S.input!
  if (!inp.value) return
  const { verdict, v } = judge(inp.value, inp.answer, { sf: inp.sf, dp: inp.dp })
  if (verdict === "error") {
    inp.tries++; inp.state = "wrong"; inp.wrongAt = S.time
    say(S, "Math ERROR. Is the fraction the right way up?", "wrong", 4.5)
    inp.help?.(S, inp.tries)
    return
  }
  if (verdict === "unfinished") { say(S, "That calculation is not finished.", "calm", 2.6); return }
  if (inp.calcOnly && !isCalculation(inp.value)) { inp.fresh = true; inp.tries++; say(S, inp.calcOnly, "calm", 3.4); return }
  if (verdict === "rough") {
    inp.fresh = true
    say(S, inp.sf ? `Nearly. Give it to $${inp.sf}$ significant figures.` : `Nearly. Give it to $${inp.dp ?? 1}$ decimal place.`, "calm", 3.4)
    return
  }
  if (verdict === "right") {
    inp.state = "right"
    // Ans is what this sum gave, as a calculator keeps it
    const val = calcValue(inp.value)
    setAns(val ?? inp.answer)
    S.note = null
    S.touched = { kind: "eq" }
    // a number typed where Ans was meant: right, and a word on why Ans is safer
    if (inp.typed?.includes("a") && !inp.value.includes("A") && isCalculation(inp.value)) say(S, "Right. Ans keeps every digit, so it's safer than typing the number.", "calm", 4)
    inp.onRight?.(S)
    return
  }
  inp.tries++
  inp.state = "wrong"
  inp.wrongAt = S.time
  inp.help?.(S, inp.tries)
  // a known slip first; else a rounded copy of Ans typed inside a calculation where Ans was
  // meant: the student cannot see its digits, so say so (never just "wrong")
  const slip = v !== null ? inp.slips?.find(s => slipMatches(inp.value, v, s.v)) : undefined
  if (slip) { say(S, slip.say, "wrong", 4.5); return }
  const rounded = inp.typed?.includes("a") && !inp.value.includes("A") && isCalculation(inp.value) ? roundedAns(inp.value) : null
  if (rounded) say(S, ansReminder(rounded), "wrong", 6)
}

// ── word choices ─────────────────────────────────────────────────────────

/** A few words to pick from. A guess is never wrong: "Spot on." or "Let's see." */
export function choose(S: Scene, options: string[], answer: number, guess = true, onPick?: (S: Scene, k: number, right: boolean) => void) {
  S.choice = { options, answer, picked: null, state: "idle", wrongAt: -9, guess, onPick }
}

export function pick(S: Scene, k: number) {
  const ch = S.choice
  if (!ch || ch.state === "right" || (ch.guess && ch.picked !== null)) return
  ch.picked = k
  if (k === ch.answer) {
    ch.state = "right"
    if (ch.onPick) ch.onPick(S, k, true)
    else say(S, ch.guess ? "Spot on." : "Yes.", "calm", 2.4)
    return
  }
  if (ch.guess) { ch.state = "guessed"; say(S, "Let's see.", "calm", 2.4); return }
  ch.state = "wrong"
  ch.wrongAt = S.time
  ch.onPick?.(S, k, false)
}

export { dist, lerpV, clamp, turn, add, sub, mul, dot }
