/**
 * The decimals board: three pictures of the same numbers, stacked.
 *
 * 1. Number lines. A line shows a range of numbers. A gap on it can be cut
 *    into equal parts (the cuts slide to stay equal as more are added), parts
 *    can be lit and counted, points sit on it (a pink one to find, a yellow
 *    one to drag, clicking onto the ticks), and the line can zoom into one of
 *    its gaps until that gap fills it. Lines can stack, each a zoom of a gap
 *    on the one above, joined by a funnel.
 * 2. Blocks. One whole is a bar of 10 strips sitting on a number line, which
 *    can grow into a square, each strip then cut into 10 small squares. A
 *    strip is a tenth, a small square a hundredth. The student lights them
 *    by dragging over them.
 * 3. The place value table: a column for each place, a digit in each.
 *
 * Every place has one colour everywhere (ticks, blocks, columns, digits):
 * wholes white, tenths blue, hundredths orange, thousandths pink.
 *
 * The layout is in screen pixels: the board stacks what is showing (lines,
 * then blocks, then the table) in the room the phrase, the working line and
 * the keypad leave, and every part eases to its place.
 */

import { type Vec, type Rect, dist, clamp, lerp } from "../geometry"
import { createBoard, eqSet, eqStep, eqHit, extent, row, type EqBoard, type ENode } from "../equation"

export const CHALK = "#e8e6e0"
export const BLUE = "#00abfa"
export const ORANGE = "#ff822c"
export const PINK = "#ff4670"
export const YELLOW = "#fff067"
export const GREEN = "#0fee89"
export const QUIET = "#7a7875"
export const DIM = "#97958e"
export const BG = "#0d1216"

/** A place's colour. `k` is how many places after the point (0 for ones, −1 for tens). */
export const placeCol = (k: number) => (k <= 0 ? CHALK : k === 1 ? BLUE : k === 2 ? ORANGE : PINK)
export const PLACE_NAME: Record<number, string> = { [-3]: "Thousands", [-2]: "Hundreds", [-1]: "Tens", 0: "Ones", 1: "Tenths", 2: "Hundredths", 3: "Thousandths", 4: "Ten-thousandths" }

/** Exact text of a number to `dp` places (no float noise). */
export function fix(v: number, dp: number): string {
  const s = (Math.round(v * 10 ** dp) / 10 ** dp).toFixed(dp)
  return s === "-0" ? "0" : s
}
/** The fewest places (up to 3) that write v exactly. */
export function placesOf(v: number): number {
  for (let d = 0; d <= 3; d++) if (Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-7) return d
  return 3
}

/**
 * A number as KaTeX with each digit in its place's colour: "0.34" gives a
 * white 0 and point, a blue 3 and an orange 4. A string keeps its own
 * digits (trailing zeros too).
 */
export function decTex(v: number | string, dp?: number): string {
  const s = typeof v === "string" ? v : fix(v, dp ?? placesOf(v))
  const [w, f = ""] = s.split(".")
  let out = w
  if (s.includes(".")) out += "."
  for (let i = 0; i < f.length; i++) out += `{\\color{${placeCol(i + 1)}}${f[i]}}`
  return out
}
/** Words or maths in a colour. */
export const c = (col: string, tex: string) => `{\\color{${col}}${tex}}`

// ── what a board holds ───────────────────────────────────────────────────

export type Spring = { v: number; t: number }
const spring = (v = 0): Spring => ({ v, t: v })

export type VisKey = "board" | "eq" | "keypad" | "chips" | "hint" | "line"
const VIS_KEYS: VisKey[] = ["board", "eq", "keypad", "chips", "hint", "line"]

/** A gap cut into n equal parts; the cuts slide to stay equal while n grows. */
export interface Cut { g0: number; g1: number; n: number; nD: number; col: string }
/** Parts lit along a line, from `from` to `to`: a band over the line, with 1, 2, 3 written over each part `count` long. */
export interface Band { id: string; from: number; to: number; toD: number; col: string; count?: number; countCol?: string; op?: number; pulse?: boolean }
/** A point on a line: pink to find (with a "?"), or yellow to drag (clicking onto steps of `step`). */
export interface LPt {
  id: string
  v: number
  vD: number
  col: string
  /** what is written over it: a tex, "?", or "val" for its own value */
  tex?: string
  drag?: { step: number; min: number; max: number }
  /** places its value is written to */
  dp?: number
  pulse?: boolean
  /** its words sit under the line (when another point's words are close by above) */
  below?: boolean
}
export interface Gap { g0: number; g1: number }
export interface NLine {
  id: string
  /** where it sits in the stack (top first) */
  order: number
  /** the range shown, and as drawn (eased, or run by a zoom) */
  a: number
  b: number
  aD: number
  bD: number
  /** the finest ticks shown all along: 0 wholes, 1 tenths, 2 hundredths, 3 thousandths */
  level: number
  /** the finest ticks numbered (−1: none) */
  labels: number
  /** number only these */
  only?: number[]
  cuts: Cut[]
  bands: Band[]
  pts: LPt[]
  /** numbers written under the ticks are the values times this (eased, so they can grow ten times) */
  labelScale?: Spring
  /** hops along the line: n of them, each `size` long, from `from` (drawn as far as nD) */
  hops?: { from: number; size: number; n: number; nD: number; col: string; count?: boolean } | null
  /** gaps that breathe, to be tapped */
  gaps: Gap[]
  /** a gap lit (the one a line below zooms into), in its place's colour unless told */
  lit: (Gap & { col?: string }) | null
  /** the line above this one zooms into this gap: a funnel joins them */
  parent?: { id: string; g0: number; g1: number }
  vis: Spring
  /** a zoom is running the drawn range */
  zooming?: boolean
  /** where its points, bands and cuts were drawn before this beat ("pt:q", "band:c", "cut:0") */
  mem: Record<string, number>
}

/**
 * Blocks: n wholes, each 10 strips (tenths) of 10 small squares
 * (hundredths). As a bar it sits on a line from 0 to n; `sq` grows it into
 * squares in their own row. `lit` counts hundredths, strip by strip from
 * the left, each strip from the bottom up.
 */
export interface Blocks {
  id: string
  n: number
  on: string | null
  sq: Spring
  rows: Spring
  lit: number
  litD: number
  /** what a drag fills by: 10 (strips) or 1 (small squares) */
  step: number
  drag: boolean
  /** outlines in equal groups: 20 groups of 5, 25 groups of 4, or 50 groups of 2 */
  groups: "fives" | "fours" | "twos" | null
  groupsLit: number
  /** the groups lit breathe */
  groupsPulse?: boolean
  /**
   * Runs of `size` small squares, strip by strip from the left, each strip
   * from the bottom up, filled in two shades so each run shows; `shown` of
   * them (eased as it grows). Once all that fit are shown, what is left over
   * is pink (`left`).
   */
  runs: { size: number; shown: number; left: boolean } | null
  label: string | null
  vis: Spring
  /** where it sits in a row of block sets (0 first) */
  slot: number
  pulse: "strips" | "squares" | "whole" | null
  /** carried by the finger onto another set (its id), and how far it is from home (pixels, eased back) */
  dragTo: string | null
  off: Vec
  /**
   * Drawn cell by cell instead of from `lit`: one letter for each small
   * square, strip by strip from the left, each strip from the bottom up
   * ("." empty, "t" part of a tenth, "h" a hundredth, "x" being taken away,
   * "w" part of a whole). A strip of ten "t" is drawn as one strip.
   */
  cells: string | null
  /** a rectangle from the bottom-left corner of the first whole, w strips wide and h small squares tall (tenths of a side), its top-right corner dragged */
  rect: { w: number; h: number; drag: boolean } | null
}

/** One number in the table: a digit for each place it has (k: places after the point; −1 tens). */
/** One number in the table: a digit for each place it has (k: places after the point; −1 tens). `keys` names each digit, so a digit that moves to another place glides there. */
export interface TRow { id: string; digits: Record<number, string>; keys?: Record<number, string> }
export interface Table {
  cols: number[]
  rows: TRow[]
  /** a column lit */
  glow: number | null
  /** cells that breathe ("row:k") */
  pulse: string[]
  vis: Spring
  /** worked as a column sum: a sign before the second row, a rule under it, and a row for the answer */
  sum?: ColSum | null
  /** a row the student drags left or right, whole columns at a time (×10 or ÷10 each) */
  slide?: { rows: string[]; min: number; max: number; shift: number } | null
  /** worked as short division: the answer row over the number, the divisor beside the bracket */
  div?: DivSum | null
  /** the words over the columns (false: none, for a long row of places) */
  head?: boolean
  /** the last this many columns fade out to the right, as digits that go on for ever */
  fade?: number
  /** rows ("ans" for the answer row) with "…" after their last column */
  dots?: string[]
  /** words or maths to the left of a row, by row id ("ans" for the answer row): 10x, x, 9x */
  tags?: Record<string, string>
  /** tags that breathe */
  tagPulse?: string[]
  /**
   * Two numbers that go on for ever, the second taken from the first: a
   * minus before the second row, a rule under it, and the answer row (its
   * digits, and the places shown as faint zeros).
   */
  rec?: { ans: Record<number, string>; faint: number[] } | null
  /** lines joining the two rows' digits after the point, from this place on: green where they match, pink where not */
  links?: { from: number; pulse?: boolean } | null
  /** columns struck out, from `from`, as many as `n` (eased, so they go one after another) */
  struck?: { from: number; n: number } | null
  /**
   * Written as on an exam page (a column sum, a short division): no grid,
   * big digits close together, the points in one straight line. The column
   * words show only when `head` is true.
   */
  paper?: boolean
}

/**
 * Short division: the number (one table row) under a bracket, the divisor
 * to its left, the answer written over it one digit at a time from the
 * left. What is left over in a column moves on, written small before the
 * next digit.
 */
export interface DivSum {
  d: number
  digits: Record<number, number>
  ans: Record<number, string>
  at: number | null
  /** the rightmost place */
  last: number
  /** what was left over and carried into each place */
  rem: Record<number, number>
  wrongAt: number
  /** the digit just typed right, and when (a green ring blooms round it) */
  okAt?: { k: number; t: number }
  /** remainders ringed (by the place they were carried into): the same one has come back */
  rings?: number[]
  /** answer digits that breathe */
  lit?: number[]
  /**
   * A box for each remainder there can be (1 to n), under the working; a
   * box lights when its remainder comes up, and `ring` rings one that comes
   * up again. `zero` adds a dashed 0 box to the left.
   */
  boxes?: { n: number; lit: number[]; ring: number | null; zero: boolean; pulse: boolean } | null
  /** when the answer's point went straight up over the number's (null: not yet; it rises once the ones digit is written) */
  ptT: number | null
}

/**
 * A column sum being worked, one column at a time from the right. The top
 * row's digits can change when one is swapped for ten (a take-away); the
 * old digit is struck out and the new one written over it.
 */
export interface ColSum {
  op: "+" | "−"
  /** the top and bottom digits now, by place (a swapped top digit can be 10 to 19) */
  top: Record<number, number>
  bot: Record<number, number>
  /** what the top row showed before any swap */
  topWas: Record<number, string>
  /** the answer's digits written so far, by place */
  ans: Record<number, string>
  /** the place being worked on (null when it is finished) */
  at: number | null
  /** the leftmost place the answer has */
  last: number
  /** small digits carried over the top row */
  carry: Record<number, number>
  /** top digits that were swapped: what they read now */
  swapped: Record<number, string>
  /** the answer's box that shook, and when */
  wrongAt: number
  /** the digit just typed right, and when (a green ring blooms round it) */
  okAt?: { k: number; t: number }
  /** a top digit to tap to borrow from (it breathes) */
  lend: number | null
  /** what is moving now: a carried 1 lifting from under the sum to the top of the next column, or a borrowed 1 sliding across */
  fx: { from: number; to: number; t0: number; kind: "carry" | "swap" } | null
  /** the digits filled with 0 to line the points up ("a:2") */
  zeros: string[]
  /** top digits that were given a borrowed 1, written small in front of the digit (or of the digit written over it, if it had been borrowed from first) */
  got1: Record<number, "base" | "above">
  /**
   * The second number, carried by the finger until its point is under the
   * first number's point. `off` is how far it is from its place (pixels),
   * `home` where it waits. Once `done`, the sign and the rule are written.
   */
  move: { off: Vec; home: Vec; done: boolean; misses: number; doneT: number; rest?: Vec | null; locked?: boolean } | null
  /** when the zeros were written in (they fade in then); null: written from the start, Infinity: not yet */
  zeroT: number | null
  /** when the answer's point dropped straight down (null: not yet) */
  ptT: number | null
  /** a gap the student taps to fill with 0 ("a:2"): it breathes */
  gap: string | null
}

/** A number typed: one box, a fraction's two (top first; Enter moves to the bottom), or a column sum's digits one by one. */
export interface DecInput {
  kind: "num" | "frac" | "cols"
  value: string
  top: string
  bot: string
  focus: "top" | "bot"
  /** the half of a fraction that is right already: it is green as soon as it is filled in and left, and stays after a wrong answer */
  done?: "top" | "bot"
  answer: number
  state: "idle" | "wrong" | "right" | "guessed"
  tries: number
  wrongAt: number
  /** known slips: a number (or "top/bottom") and what to say */
  slips?: { v: number | string; say: string }[]
  guess?: boolean
  /** what a test types to answer it (a fraction's top, Enter, its bottom) */
  typed?: string
  /** the answer must be written with this many digits after the point (8.0, not 8) */
  places?: number
  /** any number this takes is right (a number that goes into both, of several) */
  accept?: (v: number) => boolean
  /** a fraction must be in its lowest terms (45/100 is the right size, but not yet right) */
  lowest?: boolean
  onRight?: (S: Scene) => void
  onWrong?: (S: Scene, v: number) => void
  /** a fraction the right size but not in its lowest terms: taken as a good first step, and the beat carries on from it */
  onNotLowest?: (S: Scene, top: number, bot: number) => void
}

export interface Act { dur: number; begin?: (S: Scene) => void; run?: (S: Scene, e: number, t: number) => void; end?: (S: Scene) => void }

export type Drag =
  | { kind: "pt"; line: string; pt: string; moved: number }
  | { kind: "fill"; id: string; moved: number }
  | { kind: "move"; id: string; start: Vec; off0: Vec; moved: number }
  | { kind: "row"; start: Vec; shift0: number; moved: number }
  | { kind: "corner"; id: string; moved: number }
  | { kind: "pan"; start: Vec; moved: number }
  | { kind: "atom"; id: string; p: Vec; start: Vec; moved: number }
  | { kind: "sumrow"; start: Vec; off0: Vec; moved: number }

/**
 * A fraction bar: one long bar cut into n equal parts, `lit` of them lit.
 * Dividing the top and the bottom by the same number joins the parts in
 * that many (the lines between them fade), so the lit part never moves.
 * The lines are kept for the first cut (`n0` parts), each with how
 * strongly it shows (`w`).
 */
export interface FBar { n0: number; n: number; lit: number; w: number[]; vis: Spring; pulse: boolean }

/** A piece of the working dragged over the = (cross.ts). */
export interface CrossState { pulse: Set<string>; grab: Set<string>; crossed: boolean; stage: 0 | 1; done: boolean }

/**
 * A number or word on the board. A new one starts `enter` away from its
 * place and fades in over `fade` seconds; `ease` is how quickly it follows
 * its place (per frame at 60 fps), `exact` follows it exactly (an animation
 * that sets the place itself).
 */
export interface Lab { key: string; tex: string; col: string; at: Vec; size: number; op: number; pulse?: boolean; words?: boolean; enter?: Vec; fade?: number; ease?: number; exact?: boolean }

export interface Scene {
  /** answers to choose from stand under the board: the room they take beyond one row (BeatRunner) */
  pickRoom?: number
  w: number
  h: number
  time: number
  beatStart: number

  lines: NLine[]
  blocks: Blocks[]
  table: Table | null
  fbar: FBar | null
  /** words or maths anywhere: at a value on a line (above it), over a block set, or at a screen point */
  tags: Tag[]
  /** pieces of the working that can be carried by the finger, what each looks like while carried, and what happens when one is let go */
  dragAtoms: string[]
  dragTex: Record<string, string>
  onAtomDrop: ((S: Scene, id: string, at: Vec) => void) | null
  cross: CrossState | null

  /** drawn positions of the board's parts (eased toward the layout) */
  dl: Record<string, number>

  eq: EqBoard
  eqFn: ((S: Scene) => ENode | null) | null
  eqRoom: Spring
  choice: { options: string[]; answer: number; picked: number | null; state: "idle" | "wrong" | "right" | "guessed"; wrongAt: number; guess?: boolean; onPick?: (S: Scene, k: number, right: boolean) => void } | null
  input: DecInput | null
  keyHint: string[]

  /** pieces of the working that can be tapped */
  atomTaps: string[] | null
  onAtomTap: ((S: Scene, id: string) => void) | null
  /** a tap on a line: its value there, and how much value one pixel is (for a tap near a dot) */
  onLineTap: ((S: Scene, line: string, v: number, perPx?: number) => void) | null
  onRelease: ((S: Scene, line: string, pt: string, v: number) => void) | null
  onFill: ((S: Scene, id: string, lit: number, ended: boolean) => void) | null
  /** a row of the table slid to a new shift (ended: let go) */
  onSlide: ((S: Scene, shift: number, ended: boolean) => void) | null
  /** a rectangle's corner moved (w and h in tenths; ended: let go) */
  onRect: ((S: Scene, w: number, h: number, ended: boolean) => void) | null
  /** a block set carried onto the set it was meant for */
  onBlocksDrop: ((S: Scene, id: string) => void) | null
  /** a strip of a block set tapped (which whole, which strip) */
  onBlockTap: ((S: Scene, id: string, whole: number, strip: number) => void) | null
  /** a cell of the table tapped (row id, place) */
  onCellTap: ((S: Scene, row: string, k: number) => void) | null
  /** keys for a column sum (colsum.ts) */
  colKey: ((S: Scene, key: string) => void) | null
  /** a column sum's second number let go: lined up by the points (true), or not (where it was let go, in columns and rows from its place) */
  onSumDrop: ((S: Scene, lined: boolean, cols: number, rows: number) => void) | null

  acts: Act[]
  act: { a: Act; t0: number } | null
  tick: ((S: Scene) => void) | null
  timers: { at: number; fn: (S: Scene) => void }[]
  vis: Record<VisKey, Spring>
  labs: Lab[]
  labD: Record<string, Vec>
  /** when each label first showed (for fading in) */
  labBorn: Record<string, number>
  walkTex: string | null
  drag: Drag | null
  touch: boolean
  got: Set<string>
  vals: Record<string, number>
  /** kept from beat to beat (what the student chose: which strip they broke) */
  mem: Record<string, number>
  touched: string | null
  flashGood: number
  note: { text: string; until: number; tone: "wrong" | "calm" } | null
}

export interface Tag {
  key: string
  tex: string
  col?: string
  /** above a value on a line */
  line?: string
  v?: number
  /** over (or under) a block set */
  blocks?: string
  under?: boolean
  /** beside a block set's left edge (`v` of the way up) */
  left?: boolean
  /** a screen point */
  at?: Vec
  size?: number
  dy?: number
  pulse?: boolean
  words?: boolean
}

export function createScene(): Scene {
  const vis = {} as Record<VisKey, Spring>
  for (const k of VIS_KEYS) vis[k] = spring()
  return {
    w: 0, h: 0, time: 0, beatStart: 0,
    lines: [], blocks: [], table: null, fbar: null, tags: [], dl: {}, dragAtoms: [], dragTex: {}, onAtomDrop: null, cross: null,
    eq: createBoard(), eqFn: null, eqRoom: spring(), choice: null, input: null, keyHint: [],
    atomTaps: null, onAtomTap: null, onLineTap: null, onRelease: null, onFill: null, onCellTap: null, colKey: null, onSumDrop: null, onBlocksDrop: null, onBlockTap: null, onSlide: null, onRect: null,
    acts: [], act: null, tick: null, timers: [], vis, labs: [], labD: {}, labBorn: {}, walkTex: null,
    drag: null, touch: false, got: new Set(), vals: {}, mem: {}, touched: null, flashGood: 0, note: null,
  }
}

// ── making the parts ─────────────────────────────────────────────────────

/**
 * A number line from a to b. If one with this id is there it glides to its
 * new range, and its points, bands and cuts glide on from where they were
 * drawn (`mem`).
 */
export function line(S: Scene, id: string, a: number, b: number, o: Partial<Omit<NLine, "id" | "a" | "b">> = {}): NLine {
  // one that had faded away starts afresh
  const old = S.lines.find(l => l.id === id)
  // it glides on only to a range that overlaps where it is (0.3 to 0.4 inside 0 to 1); an unrelated range starts afresh
  const overlaps = !!old && Math.min(old.bD, b) - Math.max(old.aD, a) > 0
  const was = old && old.vis.v > 0.05 && overlaps ? old : undefined
  const mem: Record<string, number> = {}
  for (const p of was?.pts ?? []) mem[`pt:${p.id}`] = p.vD
  for (const bd of was?.bands ?? []) mem[`band:${bd.id}`] = bd.toD
  was?.cuts.forEach((cu, i) => { mem[`cut:${i}`] = cu.nD })
  const L: NLine = {
    id, order: 0, a, b, aD: was?.aD ?? a, bD: was?.bD ?? b, level: 0, labels: 0, cuts: [], bands: [], pts: [], gaps: [], lit: null,
    vis: old?.vis ?? spring(0), mem, ...o,
  }
  L.vis.t = 1
  if (old) S.lines = S.lines.map(l => (l.id === id ? L : l))
  else S.lines.push(L)
  return L
}
export const lineOf = (S: Scene, id: string) => S.lines.find(l => l.id === id)
export const ptOf = (S: Scene, line0: string, id: string) => lineOf(S, line0)?.pts.find(p => p.id === id)

/** A point on a line. One that was there (by id) glides to v from where it was drawn. */
export function addPt(L: NLine, p: Omit<LPt, "vD"> & { vD?: number }) {
  L.pts = [...L.pts.filter(q => q.id !== p.id), { ...p, vD: p.vD ?? L.mem[`pt:${p.id}`] ?? p.v }]
}
/** A gap cut into n parts (it slides on from as many as it had before this beat). */
export function addCut(L: NLine, g0: number, g1: number, n: number, col: string, from?: number) {
  const i = L.cuts.length
  L.cuts.push({ g0, g1, n, nD: from ?? L.mem[`cut:${i}`] ?? n, col })
}

/**
 * Blocks: n wholes. A set with this id that is there grows or shrinks to
 * its new state (bar to square, small squares in or out, lit to lit); a new
 * one starts as it is asked. It stays on the line it sat on, so it can grow
 * from there into a square.
 */
export function blocks(S: Scene, id: string, n: number, o: {
  on?: string | null; square?: boolean; rows?: boolean; lit?: number; step?: number; drag?: boolean
  groups?: Blocks["groups"]; groupsLit?: number; groupsPulse?: boolean; runs?: Blocks["runs"]; slot?: number; pulse?: Blocks["pulse"]; dragTo?: string | null; cells?: string | null; rect?: Blocks["rect"]
} = {}): Blocks {
  const was = S.blocks.find(b => b.id === id)
  const sqT = o.square ? 1 : 0, rowT = o.rows ? 1 : 0, lit = o.lit ?? 0
  const B: Blocks = {
    id, n, on: o.on !== undefined ? o.on : was?.on ?? null,
    sq: was ? { v: was.sq.v, t: sqT } : spring(sqT), rows: was ? { v: was.rows.v, t: rowT } : spring(rowT),
    lit, litD: was ? was.litD : lit, step: o.step ?? 10, drag: !!o.drag,
    groups: o.groups ?? null, groupsLit: o.groupsLit ?? 0, groupsPulse: o.groupsPulse, runs: o.runs ?? null, label: null, vis: was?.vis ?? spring(0), slot: o.slot ?? 0, pulse: o.pulse ?? null,
    dragTo: o.dragTo ?? null, off: was ? was.off : [0, 0], cells: o.cells ?? null, rect: o.rect ?? null,
  }
  B.vis.t = 1
  if (was) S.blocks = S.blocks.map(b => (b.id === id ? B : b))
  else S.blocks.push(B)
  return B
}
export const blocksOf = (S: Scene, id: string) => S.blocks.find(b => b.id === id)

/** The table, with these columns and rows. */
export function table(S: Scene, cols: number[], rows: TRow[], o: Partial<Pick<Table, "glow" | "pulse" | "head" | "paper">> = {}): Table {
  const vis = S.table?.vis ?? spring(0)
  vis.t = 1
  S.table = { cols, rows, glow: o.glow ?? null, pulse: o.pulse ?? [], vis, head: o.head, paper: o.paper }
  return S.table
}
/**
 * The fraction bar, first cut into n0 parts, now in n (lit of them lit). One
 * that is there keeps its lines, so parts joining fade their lines out.
 */
export function fbar(S: Scene, n0: number, n: number, lit: number, o: { pulse?: boolean } = {}): FBar {
  const was = S.fbar && S.fbar.n0 === n0 && S.fbar.vis.v > 0.05 ? S.fbar : null
  const w = was ? was.w : Array.from({ length: n0 + 1 }, (_, j) => ((j * n) % n0 === 0 ? 1 : 0))
  const vis = S.fbar?.vis ?? spring(0)
  vis.t = 1
  S.fbar = { n0, n, lit, w, vis, pulse: !!o.pulse }
  return S.fbar
}

/** A number as table digits: "30.7" gives {−1: 3, 0: 0, 1: 7}. */
export function digitsOf(s: string): Record<number, string> {
  const [w, f = ""] = s.split(".")
  const out: Record<number, string> = {}
  for (let i = 0; i < w.length; i++) out[-(w.length - 1 - i)] = w[i]
  for (let i = 0; i < f.length; i++) out[i + 1] = f[i]
  return out
}

// ── layout ───────────────────────────────────────────────────────────────

export interface LineBox { y: number; x0: number; x1: number }
export interface Layout {
  compact: boolean
  phraseBottom: number
  board: Rect
  eqY: number
  /** the floor of the working's band */
  eqBottom: number
  eqSize: number
  chipsY: number
  keypadTop: number
  lineY: number
  lineSize: number
  labelSize: number
  midX: number
  /** each line's place */
  lines: Record<string, LineBox>
  /** each block set as squares: the first square's top left and its side */
  sq: Record<string, { x: number; y: number; s: number; gap: number }>
  /** the table: its left, its top, a column's width and a row's height, and the size of its digits */
  table: { x: number; y: number; colW: number; rowH: number; headH: number; pointW: number; carryH: number; signW: number; dsz: number } | null
  /** the fraction bar: its ends, its top and its height */
  fbar: { x0: number; x1: number; y: number; h: number } | null
}

const on = (S: Scene, k: VisKey) => S.vis[k].t > 0.5
export const KEY_ROWS = 2

export function layout(S: Scene): Layout {
  const { w, h } = S
  const compact = h < 700 || w < 560
  const phraseBottom = compact ? 112 : 136
  const eqSize = compact ? (w < 400 ? 24 : 27) : 34
  const lineSize = compact ? 20 : 24
  let y = h - (compact ? 80 : 94) - (S.pickRoom ?? 0)
  let keypadTop = y
  const side = compact ? 16 : 28
  if (on(S, "keypad")) { y -= KEY_ROWS * 46 + 8 + 14; keypadTop = y }
  let lineY = y
  if (S.walkTex) { lineY = y - lineSize * 0.9; y -= lineSize * 2.2 }
  let chipsY = y
  if (on(S, "chips")) { chipsY = y - 26; y -= 62 }
  let eqY = y
  const eqBottom = y
  if (on(S, "eq")) { const band = Math.max(eqSize * 2.4, S.eqRoom.v); eqY = y - band / 2; y -= band }
  const board: Rect = { x0: side, x1: w - side, y0: phraseBottom + 10, y1: Math.max(phraseBottom + 160, y - 6) }

  // what is showing, top to bottom: lines, blocks, the table
  const lines = S.lines.filter(l => l.vis.t > 0.5).sort((a, b) => a.order - b.order)
  const sets = S.blocks.filter(b => b.vis.t > 0.5 && b.sq.t > 0.5)
  const tbl = S.table && S.table.vis.t > 0.5 ? S.table : null
  const barOn = new Set(S.blocks.filter(b => b.vis.t > 0.5 && b.sq.t <= 0.5 && b.on).map(b => b.on!))

  const lineTop = compact ? 50 : 62, lineBot = compact ? 34 : 42
  const barH = compact ? 30 : 42
  const stackGap = compact ? 26 : 40
  const lineHs = lines.map(l => lineTop + lineBot + (barOn.has(l.id) ? barH : 0))
  const linesH = lineHs.reduce((s, x) => s + x, 0) + Math.max(0, lines.length - 1) * stackGap

  // a written sum or division: its own sizes, big digits close together
  // its height is worked out as if the keypad were up, so the digits never change size when it comes
  const paperH = h - phraseBottom - 10 - (compact ? 80 : 94) - (KEY_ROWS * 46 + 22) - Math.max(eqSize * 2.4, S.eqRoom.t) - 16
  const paper = S.table?.paper ? paperDims(S.table, board.x1 - board.x0, paperH, compact, w < 400) : null
  const rowH = paper ? paper.rowH : compact ? 42 : 52
  const headH = paper ? paper.headH : S.table?.head === false ? (compact ? 8 : 10) : compact ? 24 : 30
  // a column sum has room over its top row for carried digits, and a row for the answer
  const carryH = paper ? paper.carryH : tbl?.sum ? (compact ? 18 : 22) : 0
  const extraRow = tbl && (tbl.sum || tbl.div || tbl.rec) ? 1 : 0
  // a row of remainder boxes under a short division
  const boxH = tbl?.div?.boxes ? rowH * 1.25 : 0
  // room under a sum for its second number waiting to be carried into place
  const moveH = paper && tbl?.sum?.move ? rowH * 0.4 : 0
  const tableH = tbl ? headH + carryH + (tbl.rows.length + extraRow) * rowH + (extraRow ? 12 : 6) + boxH + moveH : 0

  const fb = S.fbar && S.fbar.vis.t > 0.5 ? S.fbar : null
  const fbarH = fb ? (compact ? 44 : 58) : 0

  const gap = compact ? 14 : 22
  const parts = [linesH > 0, sets.length > 0, fbarH > 0, tableH > 0].filter(Boolean).length
  const room = board.y1 - board.y0
  // room under the squares for the numbers written under them
  const labelRoom = sets.some(b => b.label) || S.tags.some(t => t.blocks && t.under) ? (compact ? 34 : 42) : 10
  const fixedH = linesH + fbarH + tableH + Math.max(0, parts - 1) * gap
  // squares: as big as fits (wholes side by side), but never huge
  const nSq = sets.reduce((s, b) => s + b.n, 0)
  // many squares in a row (a pile and six groups) sit closer together, and are never pushed off the screen
  const many = nSq > 4
  const sqGap = compact ? (many ? 7 : 18) : many ? 16 : 30
  const setGap = compact ? (many ? 20 : 34) : many ? 40 : 64
  const maxW = board.x1 - board.x0 - (nSq - 1) * sqGap - Math.max(0, sets.length - 1) * (setGap - sqGap)
  let s = sets.length ? Math.min(compact ? 260 : 360, maxW / Math.max(1, nSq), room - fixedH - labelRoom - 8) : 0
  s = Math.max(sets.length ? Math.min(60, maxW / Math.max(1, nSq)) : 0, s)
  const blocksH = sets.length ? s + labelRoom : 0
  const total = fixedH + blocksH + (sets.length && parts > 1 ? 0 : 0)
  let top = board.y0 + Math.max(0, (room - total) / 2)

  const midX = w / 2
  const lineW = Math.min(board.x1 - board.x0 - (compact ? 28 : 70), 980)
  const out: Layout["lines"] = {}
  lines.forEach((l, i) => {
    const yl = top + lineTop + (barOn.has(l.id) ? barH : 0)
    out[l.id] = { y: yl, x0: midX - lineW / 2, x1: midX + lineW / 2 }
    top += lineHs[i] + (i < lines.length - 1 ? stackGap : 0)
  })
  // a line that is going keeps its place, so it fades where it was
  for (const l of S.lines) if (!out[l.id]) out[l.id] = { y: S.dl[`ly-${l.id}`] ?? board.y0 + 80, x0: midX - lineW / 2, x1: midX + lineW / 2 }
  if (lines.length) top += gap

  const sq: Layout["sq"] = {}
  if (sets.length) {
    const totalW = nSq * s + (nSq - sets.length) * sqGap + (sets.length - 1) * setGap
    let x = midX - totalW / 2
    for (const b of [...sets].sort((p, q) => p.slot - q.slot)) {
      sq[b.id] = { x, y: top, s, gap: sqGap }
      x += b.n * s + (b.n - 1) * sqGap + setGap
    }
    top += blocksH + gap
  }
  for (const b of S.blocks) if (!sq[b.id]) sq[b.id] = { x: S.dl[`bx-${b.id}`] ?? midX - 100, y: S.dl[`by-${b.id}`] ?? board.y0 + 40, s: S.dl[`bs-${b.id}`] ?? 200, gap: sqGap }

  let fbBox: Layout["fbar"] = null
  if (S.fbar) {
    const fw = Math.min(board.x1 - board.x0 - (compact ? 8 : 60), 860)
    fbBox = { x0: midX - fw / 2, x1: midX + fw / 2, y: fb ? top : S.dl["fy"] ?? top, h: fbarH || (compact ? 44 : 58) }
    if (fb) top += fbarH + gap
  }

  let tb: Layout["table"] = null
  if (S.table && paper) {
    const P = paper
    const tw = P.colW * S.table.cols.length + P.pointW
    // the sign (or the divisor) hangs off the left and a waiting number off the right: all of it centred
    const x = midX - (tw + P.signW + P.moveW + P.endW) / 2 + P.signW
    tb = { x, y: tbl ? top : S.dl["ty"] ?? top, colW: P.colW, rowH, headH, pointW: P.pointW, carryH, signW: P.signW, dsz: P.dsz }
  } else if (S.table) {
    const T = S.table
    const cols = T.cols
    const pointW = compact ? 14 : 18
    // a sum's sign hangs off the left (or a row's tag, 10x): room for it, and the two centred together
    const signW = T.tags ? (compact ? 70 : 104) : T.sum ? (compact ? 26 : 40) : T.div ? (compact ? 40 : 60) : 0
    // room on the right for the "…" after a row that goes on for ever
    const endW = T.dots?.length ? (compact ? 24 : 34) : 0
    const colW = Math.min(T.head === false ? (compact ? 44 : 72) : compact ? 84 : 128, (board.x1 - board.x0 - pointW - signW - endW) / cols.length)
    const tw = colW * cols.length + pointW
    const dsz = Math.min(compact ? 26 : 32, colW * 0.92)
    tb = { x: midX - tw / 2 + signW / 2 - endW / 2, y: tbl ? top : S.dl["ty"] ?? top, colW, rowH, headH, pointW, carryH, signW, dsz }
  }
  return { compact, phraseBottom, board, eqY, eqBottom, eqSize, chipsY, keypadTop, lineY, lineSize, labelSize: compact ? 16 : 21, midX, lines: out, sq, table: tb, fbar: fbBox }
}

export function resize(S: Scene, w: number, h: number) { S.w = w; S.h = h }

/**
 * A written sum's or division's sizes: digits big and close together, as a
 * student writes them, shrunk until the whole fits the width. The first
 * sum of a lesson has the column words over it, so its columns are wide
 * enough for them.
 */
function paperDims(T: Table, availW: number, availH: number, compact: boolean, narrow: boolean) {
  const n = T.cols.length
  const head = T.head === true
  const hs = compact ? 11 : 14
  const longest = head ? Math.max(...T.cols.map(k => (PLACE_NAME[k] ?? "").length)) : 0
  const wordsW = head ? longest * hs * 0.6 + 12 : 0
  const divW = T.div ? String(T.div.d).length : 0
  const dims = (d: number) => {
    const colW = Math.max(d * (T.div ? 1.3 : 1.12), wordsW)
    const pointW = d * 0.42
    const signW = T.sum ? d * 1.05 : T.div ? d * (0.62 * divW + 0.75) : 0
    const moveW = T.sum?.move ? d * 1.8 : 0
    const endW = T.dots?.length ? d * 0.95 : 0
    // every sum keeps room for a waiting number in its fit, so a sum is the same size whether or not it was carried in
    return { colW, pointW, signW, moveW, endW, w: n * colW + pointW + signW + (T.sum ? d * 1.8 : 0) + endW }
  }
  const headH = head ? (compact ? 22 : 28) : 6
  // its height for a digit size: the rows, room over a sum for carries, and room for a number waiting to be carried
  const rows = T.rows.length + (T.sum || T.div ? 1 : 0)
  const tall = (d: number) => headH + 12 + d * ((T.sum ? 0.82 + 0.57 : 0) + rows * 1.42) + (T.div?.boxes ? d * 1.42 * 1.25 : 0)
  let dsz = compact ? (narrow ? 36 : 40) : 54
  while (dsz > 20 && (dims(dsz).w > availW - 8 || tall(dsz) > availH)) dsz -= 1
  return { dsz, ...dims(dsz), rowH: dsz * 1.42, headH, carryH: T.sum ? dsz * 0.82 : 0, hs }
}

/** Where things are in a written sum or division (its rows top to bottom: a division's answer row first). */
export function paperGeom(T: Table, tb: NonNullable<Layout["table"]>) {
  const colLeft = (k: number) => tb.x + T.cols.indexOf(k) * tb.colW + (k >= 1 ? tb.pointW : 0)
  const colX = (k: number) => colLeft(k) + tb.colW / 2
  const body = tb.y + tb.headH + tb.carryH
  const rowY = (i: number) => body + (i + 0.5) * tb.rowH
  // the point sits on the digits' baseline, between the ones and the tenths
  const dotDy = tb.dsz * 0.3
  const pointX = T.cols.includes(1) ? colLeft(1) - tb.pointW / 2 : T.cols.includes(0) ? colLeft(0) + tb.colW + tb.pointW / 2 : null
  const tw = T.cols.length * tb.colW + tb.pointW
  // a sum's answer sits just under its rule
  const ansY = rowY(2) + tb.rowH * 0.06
  const ruleY = body + 2 * tb.rowH + 1
  return { colLeft, colX, body, rowY, dotDy, pointX, tw, ansY, ruleY }
}
/** How far a column sum's second number is from its place (pixels). */
export const sumOff = (T: Table): Vec => T.sum?.move ? T.sum.move.off : [0, 0]

/** Where everything is drawn this frame: the layout's places, eased. */
export interface Drawn {
  lines: Record<string, LineBox>
  sq: Record<string, { x: number; y: number; s: number; gap: number }>
  table: Layout["table"]
  fbar: Layout["fbar"]
}
export function drawn(S: Scene, L: Layout): Drawn {
  const g = (k: string, v: number) => S.dl[k] ?? v
  const lines: Drawn["lines"] = {}
  for (const [id, b] of Object.entries(L.lines)) lines[id] = { y: g(`ly-${id}`, b.y), x0: g(`lx0-${id}`, b.x0), x1: g(`lx1-${id}`, b.x1) }
  const sq: Drawn["sq"] = {}
  for (const [id, b] of Object.entries(L.sq)) sq[id] = { x: g(`bx-${id}`, b.x), y: g(`by-${id}`, b.y), s: g(`bs-${id}`, b.s), gap: b.gap }
  const table = L.table ? { ...L.table, x: g("tx", L.table.x), y: g("ty", L.table.y) } : null
  const fbar = L.fbar ? { ...L.fbar, y: g("fy", L.fbar.y) } : null
  return { lines, sq, table, fbar }
}

/** The screen x of a value on a line, as drawn. */
export function xOf(S: Scene, D: Drawn, l: NLine, v: number): number {
  const b = D.lines[l.id]
  if (!b) return 0
  return b.x0 + ((v - l.aD) / (l.bD - l.aD || 1)) * (b.x1 - b.x0)
}
export function vOf(S: Scene, D: Drawn, l: NLine, x: number): number {
  const b = D.lines[l.id]
  return l.aD + ((x - b.x0) / (b.x1 - b.x0 || 1)) * (l.bD - l.aD)
}

/**
 * A block set's wholes on the screen: in a row of squares, or as bars on
 * their line, part way between as it grows.
 */
export function wholeRects(S: Scene, D: Drawn, b: Blocks): Rect[] {
  const sq = D.sq[b.id]
  const out: Rect[] = []
  const l = b.on ? lineOf(S, b.on) : null
  const lb = l ? D.lines[l.id] : null
  const barH = S.h < 700 || S.w < 560 ? 30 : 42
  const e = b.sq.v * b.sq.v * (3 - 2 * b.sq.v)
  for (let i = 0; i < b.n; i++) {
    const ox = b.off[0], oy = b.off[1]
    const sqR: Rect = { x0: sq.x + i * (sq.s + sq.gap) + ox, y0: sq.y + oy, x1: sq.x + i * (sq.s + sq.gap) + sq.s + ox, y1: sq.y + sq.s + oy }
    if (!l || !lb) { out.push(sqR); continue }
    const x0 = xOf(S, D, l, i), x1 = xOf(S, D, l, i + 1)
    const barR: Rect = { x0, x1, y0: lb.y - 5 - barH, y1: lb.y - 5 }
    out.push({ x0: lerp(barR.x0, sqR.x0, e), x1: lerp(barR.x1, sqR.x1, e), y0: lerp(barR.y0, sqR.y0, e), y1: lerp(barR.y1, sqR.y1, e) })
  }
  return out
}

/** Where a block set's rectangle has its corner on the screen. */
export function rectCorner(S: Scene, D: Drawn, b: Blocks): Vec | null {
  if (!b.rect) return null
  const r = wholeRects(S, D, b)[0]
  if (!r) return null
  return [r.x0 + (b.rect.w / 10) * (r.x1 - r.x0), r.y1 - (b.rect.h / 10) * (r.y1 - r.y0)]
}

/**
 * A number's digits moved `shift` places to the left (×10 each; a negative
 * shift moves them right, ÷10 each), with each digit keeping its key so it
 * glides, and zeros put in where the point needs them (370, 0.07). Leading
 * zeros in front of the ones fall away (0052 is 52).
 */
export function shifted(num: string, shift: number): { digits: Record<number, string>; keys: Record<number, string>; zeros: number[] } {
  const base = digitsOf(num)
  const digits: Record<number, string> = {}, keys: Record<number, string> = {}
  for (const [ks, d] of Object.entries(base)) { const k = Number(ks) - shift; digits[k] = d; keys[k] = `d${ks}` }
  // leading zeros before the ones go (but the ones digit stays)
  const ksAll = Object.keys(digits).map(Number).sort((x, y) => x - y)
  for (const k of ksAll) { if (k >= 0 || digits[k] !== "0") break; delete digits[k]; delete keys[k] }
  // trailing zeros after the point go too (2.50 shows as 2.5)
  for (const k of [...ksAll].reverse()) { if (k <= 0 || digits[k] === undefined || digits[k] !== "0") break; delete digits[k]; delete keys[k] }
  const left = Math.min(0, ...Object.keys(digits).map(Number)), right = Math.max(0, ...Object.keys(digits).map(Number))
  const zeros: number[] = []
  for (let k = left; k <= right; k++) if (digits[k] === undefined) { digits[k] = "0"; keys[k] = `z${k}`; zeros.push(k) }
  return { digits, keys, zeros }
}

/** Which hundredth a screen point is on (1-based: how many it lights), for filling by dragging. */
export function litAt(S: Scene, D: Drawn, b: Blocks, p: Vec): number {
  const R = wholeRects(S, D, b)
  if (!R.length) return 0
  if (p[0] < R[0].x0 - 6) return 0
  let i = R.findIndex(r => p[0] <= r.x1 + (R.length > 1 ? 12 : 1e9))
  if (i < 0) i = R.length - 1
  const r = R[i]
  const cw = (r.x1 - r.x0) / 10
  const col = clamp(Math.floor((p[0] - r.x0) / cw), 0, 9)
  if (b.step >= 10) return i * 100 + (col + 1) * 10
  const rh = (r.y1 - r.y0) / 10
  const rw = clamp(Math.floor((r.y1 - p[1]) / rh), 0, 9)
  return i * 100 + col * 10 + rw + 1
}

// ── labels ───────────────────────────────────────────────────────────────

export function labelWidth(tex: string, size: number): number {
  const seen = tex.replace(/\\color\{[^}]*\}/g, "").replace(/\\text\{([^}]*)\}/g, "$1").replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_\\ ]/g, "")
  return seen.length * size * 0.55
}

/** Ticks of one level on a line: their values, and how clearly they show (by how far apart they are). */
export function ticksOf(l: NLine, D: Drawn, level: number): { vs: number[]; op: number; px: number } {
  const b = D.lines[l.id]
  const step = 10 ** -level
  const px = ((b.x1 - b.x0) * step) / Math.max(1e-9, l.bD - l.aD)
  const op = clamp((px - 4) / 6, 0, 1)
  if (op <= 0) return { vs: [], op: 0, px }
  const vs: number[] = []
  const i0 = Math.ceil(l.aD / step - 1e-6), i1 = Math.floor(l.bD / step + 1e-6)
  if (i1 - i0 > 2000) return { vs: [], op: 0, px }
  for (let i = i0; i <= i1; i++) vs.push(Math.round(i * step * 1e6) / 1e6)
  return { vs, op, px }
}
/** The level of a value: 0 a whole number, 1 a tenth, 2 a hundredth, 3 a thousandth. */
export const levelOf = (v: number) => placesOf(v)

/** How strongly a table column shows: the last `fade` columns fade out to the right. */
export function tableFade(T: Table, k: number): number {
  if (!T.fade) return 1
  const i = T.cols.indexOf(k), n = T.cols.length
  const from = n - T.fade
  return i < from ? 1 : 1 - (i - from + 1) / (T.fade + 1)
}

/** How far a remainder sits left of its column's middle: clear of the digit even when columns are narrow. */
export const remDx = (tb: NonNullable<Layout["table"]>) => Math.max(tb.colW * 0.3, tb.dsz * 0.52)

/** Where a short division's remainder boxes sit (under the working, centred), and the 0 box. */
export function remBoxes(T: Table, tb: NonNullable<Layout["table"]>, bx: NonNullable<DivSum["boxes"]>) {
  const s = Math.min(tb.colW * 0.9, tb.dsz * 1.35, 46)
  const gap = s * 0.4
  const width = T.cols.length * tb.colW + tb.pointW
  const y = tb.y + tb.headH + tb.carryH + (T.rows.length + 1) * tb.rowH + 12 + (tb.rowH * 1.25 - s) / 2
  const rowW = bx.n * s + (bx.n - 1) * gap
  const x0 = tb.x + width / 2 - rowW / 2 + (bx.zero ? (s + gap * 2) / 2 : 0)
  const boxes = Array.from({ length: bx.n }, (_, j) => ({ x: x0 + j * (s + gap), y, s }))
  const zero = bx.zero ? { x: x0 - s - gap * 2, y, s } : null
  return { boxes, zero }
}

function computeLabels(S: Scene, L: Layout, D: Drawn): Lab[] {
  const out: Lab[] = []
  const size = L.labelSize
  for (const l of S.lines) {
    const op = l.vis.v * S.vis.board.v
    if (op < 0.01 || !D.lines[l.id]) continue
    const b = D.lines[l.id]
    // numbers under the ticks, each finer level only where there is room
    const taken: number[] = []
    for (let lv = 0; lv <= Math.max(0, l.labels); lv++) {
      if (l.labels < 0) break
      const t = ticksOf(l, D, lv)
      for (const v of t.vs) {
        if (levelOf(v) !== lv && !(lv === 0)) continue
        if (lv === 0 && levelOf(v) !== 0) continue
        if (l.only && !l.only.some(o => Math.abs(o - v) < 1e-7)) continue
        const x = xOf(S, D, l, v)
        if (x < b.x0 - 2 || x > b.x1 + 2) continue
        const sc = l.labelScale ? Math.round(l.labelScale.v * 1000) / 1000 : 1
        const tex = sc === 1 ? decTex(v, lv) : decTex(fix(v * sc, Math.max(0, lv - Math.round(Math.log10(sc)))), undefined)
        const wdt = labelWidth(tex, size)
        if (taken.some(tx => Math.abs(tx - x) < wdt * 0.5 + 16)) continue
        // a level's numbers show once there is room for them all
        const room = clamp((t.px - wdt - 6) / 10, 0, 1)
        const o = l.only ? 1 : room
        if (o <= 0.02) continue
        taken.push(x)
        out.push({ key: `N-${l.id}-${fix(v, 3)}`, tex, col: CHALK, at: [x, b.y + 13 + size * 0.62], size, op: op * o * t.op })
      }
    }
    // a count over each hop
    if (l.hops?.count) {
      const hp = l.hops
      for (let i = 0; i < Math.floor(hp.nD + 0.05); i++) {
        const x0 = xOf(S, D, l, hp.from + i * hp.size), x1 = xOf(S, D, l, hp.from + (i + 1) * hp.size)
        out.push({ key: `HC-${l.id}-${i}`, tex: String(i + 1), col: hp.col, at: [(x0 + x1) / 2, b.y - Math.min(30, (x1 - x0) * 0.5) - size * 0.9], size: size * 0.85, op })
      }
    }
    // counts over lit parts
    for (const bd of l.bands) {
      if (!bd.count) continue
      const n = Math.round((bd.toD - bd.from) / bd.count + 0.15)
      for (let i = 0; i < n; i++) {
        const v = bd.from + (i + 0.5) * bd.count
        out.push({ key: `C-${l.id}-${bd.id}-${i}`, tex: String(i + 1), col: bd.countCol ?? bd.col, at: [xOf(S, D, l, v), b.y - size * 1.05], size: size * 0.85, op })
      }
    }
    // what is written over the points
    for (const p of l.pts) {
      if (!p.tex) continue
      const tex = p.tex === "val" ? decTex(snapTo(p.vD, p.drag?.step ?? 10 ** -(p.dp ?? 1)), p.dp ?? placesOf(p.drag?.step ?? 0.1)) : p.tex
      const py = p.below ? b.y + 13 + (size + 2) * 0.75 : b.y - size * 1.9 - 6
      out.push({ key: `P-${l.id}-${p.id}`, tex, col: p.tex === "?" ? PINK : CHALK, at: [xOf(S, D, l, p.vD), py], size: p.tex === "?" ? size + 5 : size + 2, op, pulse: p.pulse })
    }
  }
  // the table: words over its columns, digits in its cells
  const T = S.table, tb = D.table
  if (T && tb && T.paper) paperLabels(S, L, T, tb, out)
  else if (T && tb) {
    const op = T.vis.v * S.vis.board.v
    const colX = (k: number) => {
      const i = T.cols.indexOf(k)
      const afterPoint = k >= 1 ? tb.pointW : 0
      return tb.x + i * tb.colW + afterPoint + tb.colW / 2
    }
    // the words over the columns, all one size, the longest fitting its column
    if (T.head !== false) {
      const longest = Math.max(...T.cols.map(k => (PLACE_NAME[k] ?? "").length))
      const hs = Math.min(L.compact ? 12.5 : 16, (tb.colW - 8) / (longest * 0.6))
      for (const k of T.cols) {
        out.push({ key: `H-${k}`, tex: PLACE_NAME[k] ?? "", words: true, col: placeCol(k), at: [colX(k), tb.y + tb.headH * 0.5], size: hs, op, pulse: T.glow === k })
      }
    }
    // a short division has its answer row first, over the number
    const base0 = T.div ? 1 : 0
    const rowY = (i: number) => tb.y + tb.headH + tb.carryH + (i + base0 + 0.5) * tb.rowH
    const dsz = tb.dsz
    // the last few columns fade out, as digits that go on for ever
    const fadeOf = (k: number) => tableFade(T, k)
    // struck columns (two numbers taken from each other) are greyed
    const struckAt = (i: number, k: number) => !!T.struck && i <= 1 && k >= T.struck.from && k < T.struck.from + Math.floor(T.struck.n + 1e-6)
    T.rows.forEach((r, i) => {
      for (const [ks, d] of Object.entries(r.digits)) {
        const k = Number(ks)
        if (!T.cols.includes(k)) continue
        // a zero put in to line the points up breathes; a swapped digit is struck out (and greyed)
        const sw = T.sum && i === 0 && T.sum.swapped[k] !== undefined
        const gone = struckAt(i, k)
        out.push({ key: `T-${r.id}-${r.keys?.[k] ?? k}`, tex: d, col: sw ? QUIET : placeCol(k), at: [colX(k), rowY(i)], size: dsz, op: op * fadeOf(k) * (gone ? 0.35 : 1), pulse: T.pulse.includes(`${r.id}:${k}`) || !!T.sum?.zeros.includes(`${r.id}:${k}`) || (T.sum?.lend === k && i === 0) })
      }
    })
    const last = T.cols[T.cols.length - 1]
    const ansY = rowY(T.rows.length) + 4
    // what each row is (10x, x, 9x), to its left; a minus before the second row
    for (const [rid, tex] of Object.entries(T.tags ?? {})) {
      const i = rid === "ans" ? T.rows.length : T.rows.findIndex(r => r.id === rid)
      if (i < 0) continue
      const ts = dsz * 0.92
      out.push({ key: `TG-${rid}`, tex, col: CHALK, at: [tb.x - 12 - labelWidth(tex, ts) / 2, i === T.rows.length ? ansY : rowY(i)], size: ts, op, pulse: T.tagPulse?.includes(rid) })
    }
    if (T.rec) {
      out.push({ key: "T-minus", tex: "-", col: CHALK, at: [tb.x - tb.signW + dsz * 0.3, rowY(1)], size: dsz, op })
      for (const [ks, d] of Object.entries(T.rec.ans)) {
        const k = Number(ks)
        const faint = T.rec.faint.includes(k)
        out.push({ key: `RA-${k}`, tex: d, col: faint ? QUIET : placeCol(k), at: [colX(k), ansY], size: dsz, op: op * fadeOf(k) * (faint ? 0.75 : 1) })
      }
    }
    // "…" after a row that goes on for ever
    for (const rid of T.dots ?? []) {
      const i = rid === "ans" ? (T.div ? -1 : T.rows.length) : T.rows.findIndex(r => r.id === rid)
      if (i < -1) continue
      const y = rid === "ans" ? (T.div ? rowY(-1) + 4 : ansY) : rowY(i)
      out.push({ key: `TD-${rid}`, tex: "\\ldots", col: QUIET, at: [colX(last) + tb.colW * 0.5 + dsz * 0.45, y + dsz * 0.12], size: dsz * 0.8, op })
    }
    const dv = T.div
    if (dv) {
      const small = dsz * 0.58
      out.push({ key: "T-divisor", tex: String(dv.d), col: CHALK, at: [tb.x - tb.signW * 0.55, rowY(0)], size: dsz, op })
      for (const [ks, d] of Object.entries(dv.ans)) out.push({ key: `A-${ks}`, tex: d, col: placeCol(Number(ks)), at: [colX(Number(ks)), rowY(-1) + 4], size: dsz, op: op * fadeOf(Number(ks)), pulse: dv.lit?.includes(Number(ks)) })
      for (const [ks, r] of Object.entries(dv.rem)) if (r) out.push({ key: `R-${ks}`, tex: String(r), col: placeCol(Number(ks)), at: [colX(Number(ks)) - remDx(tb), rowY(0) - dsz * 0.36], size: small, op: op * fadeOf(Number(ks)), pulse: dv.rings?.includes(Number(ks)) })
      // the remainder boxes: their numbers
      const bx = dv.boxes
      if (bx) {
        const g = remBoxes(T, tb, bx)
        g.boxes.forEach((b, j) => out.push({ key: `RB-${j + 1}`, tex: String(j + 1), col: bx.lit.includes(j + 1) ? CHALK : QUIET, at: [b.x + b.s / 2, b.y + b.s / 2], size: dsz * 0.62, op }))
        if (g.zero) out.push({ key: "RB-0", tex: "0", col: QUIET, at: [g.zero.x + g.zero.s / 2, g.zero.y + g.zero.s / 2], size: dsz * 0.62, op })
      }
    }
    const sum = T.sum
    if (sum) {
      const small = dsz * 0.58
      // what a swapped top digit reads now, over it; carried digits over the top row
      // a swapped digit's new value is written up and to the right of the struck one, clear of it
      for (const [ks, t] of Object.entries(sum.swapped)) out.push({ key: `W-${ks}`, tex: t, col: placeCol(Number(ks)), at: [colX(Number(ks)) + tb.colW * 0.2, rowY(0) - dsz * 0.95], size: small, op })
      for (const [ks, c0] of Object.entries(sum.carry)) if (c0) out.push({ key: `K-${ks}`, tex: String(c0), col: placeCol(Number(ks)), at: [colX(Number(ks)) - tb.colW * 0.3, rowY(0) - dsz * 0.78], size: small, op })
      out.push({ key: "T-sign", tex: sum.op === "+" ? "+" : "-", col: CHALK, at: [tb.x - tb.signW * 0.55, rowY(1)], size: dsz, op })
      for (const [ks, d] of Object.entries(sum.ans)) out.push({ key: `A-${ks}`, tex: d, col: placeCol(Number(ks)), at: [colX(Number(ks)), rowY(T.rows.length) + 4], size: dsz, op })
    }
  }
  // tags
  for (const t of S.tags) {
    let at: Vec | null = null
    if (t.line && t.v !== undefined) {
      const l = lineOf(S, t.line)
      if (l && D.lines[l.id]) at = [xOf(S, D, l, t.v), D.lines[l.id].y - size * 2.1 - 8 + (t.dy ?? 0)]
    } else if (t.blocks) {
      const bset = blocksOf(S, t.blocks)
      if (bset) {
        const R = wholeRects(S, D, bset)
        const x0 = R[0]?.x0 ?? 0, x1 = R[R.length - 1]?.x1 ?? 0
        // over (or under) a place along the blocks: v wholes from the left end (0.05 is the middle of the first strip)
        let x = (x0 + x1) / 2
        if (t.v !== undefined && R.length) { const i = Math.min(R.length - 1, Math.floor(t.v)), r = R[i]; x = r.x0 + (t.v - i) * (r.x1 - r.x0) }
        at = t.under ? [x, (R[0]?.y1 ?? 0) + (t.size ?? size) * 1.1 + (t.dy ?? 0)] : [x, (R[0]?.y0 ?? 0) - (t.size ?? size) * 0.95 + (t.dy ?? 0)]
        // beside the left edge, `v` of the way up
        if (t.left && R.length) { const r = R[0]; at = [r.x0 - labelWidth(t.tex, t.size ?? size) / 2 - 12, r.y1 - (t.v ?? 0.5) * (r.y1 - r.y0)] }
      }
    } else if (t.at) at = [t.at[0], t.at[1] + (t.dy ?? 0)]
    if (at) out.push({ key: `G-${t.key}`, tex: t.tex, col: t.col ?? CHALK, at, size: t.size ?? size, op: S.vis.board.v, pulse: t.pulse, words: t.words })
  }
  return out
}

/** How long a carried 1 takes to lift into place, and a borrowed 1 to slide across (seconds). */
export const CARRY_DUR = 1.8
export const SWAP_DUR = 1.9
const ease3 = (x: number) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c) }
/** How far a timed move has got (0 to 1, eased), from `a` to `b` of its time. */
export const fxPart = (t: number, a: number, b: number) => ease3((t - a) / (b - a))

/** A zero put in to line the points up: how written in it is (0 to 1). */
export function zeroShown(S: Scene, sum: ColSum): number {
  if (sum.zeroT === null) return 1
  if (!Number.isFinite(sum.zeroT)) return 0
  return clamp((S.time - sum.zeroT) / 0.9, 0, 1)
}

/**
 * A written sum or division's numbers and words: digits in their places'
 * colours, carried and borrowed 1s written small, answers dropping into
 * place as they are typed.
 */
function paperLabels(S: Scene, L: Layout, T: Table, tb: NonNullable<Layout["table"]>, out: Lab[]) {
  const op = T.vis.v * S.vis.board.v
  const G = paperGeom(T, tb)
  const { colX, rowY } = G
  const dsz = tb.dsz
  const small = dsz * 0.54
  const fadeOf = (k: number) => tableFade(T, k)
  if (T.head === true) {
    const hs = L.compact ? 11 : 14
    for (const k of T.cols) out.push({ key: `H-${k}`, tex: PLACE_NAME[k] ?? "", words: true, col: placeCol(k), at: [colX(k), tb.y + tb.headH * 0.42], size: hs, op: op * 0.75, pulse: T.glow === k })
  }
  const sum = T.sum, dv = T.div
  if (sum) {
    const off = sumOff(T)
    const fxT = sum.fx ? (S.time - sum.fx.t0) / (sum.fx.kind === "carry" ? CARRY_DUR : SWAP_DUR) : 2
    const lined = !sum.move || sum.move.done
    T.rows.forEach((r, i) => {
      const dx = i === 1 ? off[0] : 0, dy = i === 1 ? off[1] : 0
      for (const [ks, d] of Object.entries(r.digits)) {
        const k = Number(ks)
        if (!T.cols.includes(k)) continue
        const zero = sum.zeros.includes(`${r.id}:${k}`)
        const zo = zero ? zeroShown(S, sum) : 1
        if (zo <= 0) continue
        // a top digit that was borrowed from is struck out and greyed
        const gave = i === 0 && sum.swapped[k] !== undefined
        out.push({
          key: `T-${r.id}-${k}`, tex: d, col: gave ? QUIET : placeCol(k), at: [colX(k) + dx, rowY(i) + dy], size: dsz, op: op * zo * fadeOf(k),
          pulse: T.pulse.includes(`${r.id}:${k}`) || (sum.lend === k && i === 0), exact: i === 1 && !!sum.move, ...(zero ? { enter: [0, -dsz * 0.3] as Vec, fade: 0.8 } : {}),
        })
      }
    })
    // the sign, written once the numbers are lined up
    if (lined) out.push({ key: "T-sign", tex: sum.op === "+" ? "+" : "-", col: CHALK, at: [tb.x - tb.signW * 0.55, rowY(1)], size: dsz, op, fade: 0.6 })
    // help after two misses: where the second number goes, faint
    if (sum.move && !sum.move.done && sum.move.misses >= 2) {
      for (const [ks, d] of Object.entries(T.rows[1]?.digits ?? {})) {
        const k = Number(ks)
        if (sum.zeros.includes(`b:${k}`)) continue
        out.push({ key: `GH-${k}`, tex: d, col: placeCol(k), at: [colX(k), rowY(1)], size: dsz, op: op * 0.28, fade: 0.6 })
      }
    }
    // a borrowed 1, written small in front of its digit (or of the digit written over it)
    for (const [ks, where] of Object.entries(sum.got1)) {
      const k = Number(ks)
      const restAt: Vec = where === "above" ? [colX(k) - dsz * 0.2, rowY(0) - dsz * 1.02] : [colX(k) - dsz * 0.46, rowY(0) - dsz * 0.16]
      const struck = where === "base" && sum.swapped[k] !== undefined
      let at = restAt, o = 1
      const moving = sum.fx?.kind === "swap" && sum.fx.to === k && fxT < 1
      if (moving) {
        // it leaves the digit it was borrowed from and slides across
        const from: Vec = [colX(k - 1) + dsz * 0.05, rowY(0) - dsz * 0.5]
        const u = fxPart(fxT, 0.42, 0.95)
        at = [from[0] + (restAt[0] - from[0]) * u, from[1] + (restAt[1] - from[1]) * u - Math.sin(u * Math.PI) * dsz * 0.35]
        o = fxPart(fxT, 0.36, 0.46)
      }
      if (o > 0) out.push({ key: `G1-${k}`, tex: "1", col: struck ? QUIET : placeCol(k), at, size: where === "above" ? small * 0.9 : small, op: op * o, exact: moving })
    }
    // what a digit that was borrowed from reads now, written over it
    for (const [ks, t] of Object.entries(sum.swapped)) {
      const k = Number(ks)
      const moving = sum.fx?.kind === "swap" && sum.fx.from === k && fxT < 1
      const o = moving ? fxPart(fxT, 0.18, 0.42) : 1
      if (o > 0) out.push({ key: `W-${k}`, tex: t, col: placeCol(k), at: [colX(k) + (sum.got1[k] === "above" ? dsz * 0.1 : 0), rowY(0) - dsz * 1.02 + (1 - o) * dsz * 0.25], size: small, op: op * o, exact: moving })
    }
    // carried 1s: written small over the next column. A carry being made starts
    // in the answer row beside the digit just typed (the "1" of 12) and lifts up
    for (const [ks, c0] of Object.entries(sum.carry)) {
      if (!c0) continue
      const k = Number(ks)
      const restAt: Vec = [colX(k), rowY(0) - dsz * 1.02]
      const moving = sum.fx?.kind === "carry" && sum.fx.to === k && fxT < 1
      let at = restAt, size = small, o = 1
      if (moving) {
        const from: Vec = [colX(k), G.ansY]
        const u = fxPart(fxT, 0.34, 1)
        // it rises in the gap beside its column (a curve that leaves sideways and comes back over the top), so it never crosses a digit
        // out into the gap on the left, up the gap, then across over the top of its column
        const side = -tb.colW * 0.5
        const out = fxPart(u, 0, 0.25) * (1 - fxPart(u, 0.66, 1))
        at = [from[0] + side * out, from[1] + (restAt[1] - from[1]) * fxPart(u, 0.12, 0.66)]
        size = dsz + (small - dsz) * fxPart(u, 0, 0.3)
        o = fxPart(fxT, 0, 0.12)
      }
      if (o > 0) out.push({ key: `K-${k}`, tex: String(c0), col: placeCol(k), at, size, op: op * o, exact: moving })
    }
    // the answer, a digit at a time, each dropping into place
    for (const [ks, d] of Object.entries(sum.ans)) out.push({ key: `A-${ks}`, tex: d, col: placeCol(Number(ks)), at: [colX(Number(ks)), G.ansY], size: dsz, op, enter: [0, -dsz * 0.6], fade: 0.35, ease: 0.14 })
    return
  }
  if (dv) {
    out.push({ key: "T-divisor", tex: String(dv.d), col: CHALK, at: [tb.x - tb.signW * 0.52, rowY(1)], size: dsz, op })
    const r0 = T.rows[0]
    if (r0) for (const [ks, d] of Object.entries(r0.digits)) {
      const k = Number(ks)
      if (!T.cols.includes(k)) continue
      out.push({ key: `T-${r0.id}-${r0.keys?.[k] ?? k}`, tex: d, col: placeCol(k), at: [colX(k), rowY(1)], size: dsz, op: op * fadeOf(k), pulse: T.pulse.includes(`${r0.id}:${k}`) })
    }
    // the answer over the number, each digit dropping into place
    for (const [ks, d] of Object.entries(dv.ans)) out.push({ key: `A-${ks}`, tex: d, col: placeCol(Number(ks)), at: [colX(Number(ks)), rowY(0) + tb.rowH * 0.04], size: dsz, op: op * fadeOf(Number(ks)), pulse: dv.lit?.includes(Number(ks)), enter: [0, -dsz * 0.5], fade: 0.35, ease: 0.14 })
    // what is left over, written small before the next digit: it comes across from the column before
    for (const [ks, r] of Object.entries(dv.rem)) if (r) out.push({ key: `R-${ks}`, tex: String(r), col: placeCol(Number(ks)), at: [colX(Number(ks)) - remDx(tb), rowY(1) - dsz * 0.33], size: small, op: op * fadeOf(Number(ks)), pulse: dv.rings?.includes(Number(ks)), enter: [-tb.colW * 0.6, -dsz * 0.2], fade: 0.5, ease: 0.12 })
    for (const rid of T.dots ?? []) {
      const y = rid === "ans" ? rowY(0) : rowY(1)
      const last = T.cols[T.cols.length - 1]
      out.push({ key: `TD-${rid}`, tex: "\\ldots", col: QUIET, at: [colX(last) + tb.colW * 0.5 + dsz * 0.45, y + dsz * 0.12], size: dsz * 0.8, op })
    }
    const bx = dv.boxes
    if (bx) {
      const g = remBoxes(T, tb, bx)
      g.boxes.forEach((b, j) => out.push({ key: `RB-${j + 1}`, tex: String(j + 1), col: bx.lit.includes(j + 1) ? CHALK : QUIET, at: [b.x + b.s / 2, b.y + b.s / 2], size: dsz * 0.62, op }))
      if (g.zero) out.push({ key: "RB-0", tex: "0", col: QUIET, at: [g.zero.x + g.zero.s / 2, g.zero.y + g.zero.s / 2], size: dsz * 0.62, op })
    }
    return
  }
  // numbers written one under another, lined up by their points
  T.rows.forEach((r, i) => {
    for (const [ks, d] of Object.entries(r.digits)) {
      const k = Number(ks)
      if (!T.cols.includes(k)) continue
      out.push({ key: `T-${r.id}-${r.keys?.[k] ?? k}`, tex: d, col: placeCol(k), at: [colX(k), rowY(i)], size: dsz, op: op * fadeOf(k), pulse: T.pulse.includes(`${r.id}:${k}`) })
    }
  })
}

export const snapTo = (v: number, step: number) => Math.round(Math.round(v / step) * step * 1e6) / 1e6

// ── animation ────────────────────────────────────────────────────────────

function runActs(S: Scene) {
  for (let guard = 0; guard < 8; guard++) {
    if (!S.act) {
      const a = S.acts.shift()
      if (!a) return
      S.act = { a, t0: S.time }
      a.begin?.(S)
    }
    const { a, t0 } = S.act
    const t = clamp((S.time - t0) / Math.max(0.01, a.dur), 0, 1)
    a.run?.(S, t * t * (3 - 2 * t), t)
    if (t < 1) return
    S.act = null
    a.end?.(S)
  }
}

/**
 * Zoom a line into one of its gaps until the gap fills it: the gap's ends
 * travel to the line's ends, faster and faster, as a camera moving in.
 */
export function zoomInto(S: Scene, id: string, g0: number, g1: number, dur = 2.2, wait = 0.3) {
  let a0 = 0, b0 = 1
  S.acts.push({ dur: wait }, {
    dur,
    begin: S2 => { const l = lineOf(S2, id); if (!l) return; a0 = l.aD; b0 = l.bD; l.zooming = true },
    run: (S2, _e, t) => {
      const l = lineOf(S2, id)
      if (!l) return
      const s0 = b0 - a0, s1 = g1 - g0
      // the span shrinks steadily in a log scale (the same feel at every size),
      // about the one value that stays put on the screen, as a camera moving in
      const e = t * t * (3 - 2 * t)
      const span = s0 * Math.pow(s1 / s0, e)
      const phi = Math.abs(s0 - s1) < 1e-12 ? 0 : (g0 - a0) / (s0 - s1)
      const fixed = a0 + phi * s0
      l.aD = fixed - phi * span
      l.bD = l.aD + span
    },
    end: S2 => { const l = lineOf(S2, id); if (!l) return; l.a = l.aD = g0; l.b = l.bD = g1; l.zooming = false },
  })
}

export function step(S: Scene, dt: number) {
  const k = (f: number) => 1 - Math.pow(1 - f, dt * 60)
  for (const key of VIS_KEYS) {
    const s = S.vis[key]
    s.v += (s.t - s.v) * k(0.12)
    if (Math.abs(s.t - s.v) < 0.002) s.v = s.t
  }
  const sp = (s: Spring, f = 0.1) => { s.v += (s.t - s.v) * k(f); if (Math.abs(s.t - s.v) < 0.002) s.v = s.t }
  sp(S.eqRoom, 0.12)
  runActs(S)
  S.tick?.(S)

  const held = S.drag?.kind === "pt" ? S.drag : null
  for (const l of S.lines) {
    sp(l.vis, 0.12)
    // a line that moves to a new range between beats glides there gently, so the student can follow it
    if (!l.zooming) { l.aD += (l.a - l.aD) * k(0.055); l.bD += (l.b - l.bD) * k(0.055) }
    for (const cu of l.cuts) cu.nD += (cu.n - cu.nD) * k(0.16)
    if (l.hops) l.hops.nD += (l.hops.n - l.hops.nD) * k(0.06)
    if (l.labelScale) { const ls = l.labelScale; ls.v += (ls.t - ls.v) * k(0.05); if (Math.abs(ls.t - ls.v) < 0.01) ls.v = ls.t }
    for (const bd of l.bands) bd.toD += (bd.to - bd.toD) * k(0.16)
    for (const p of l.pts) p.vD = held && held.line === l.id && held.pt === p.id ? p.v : p.vD + (p.v - p.vD) * k(0.2)
  }
  for (const b of S.blocks) {
    sp(b.vis, 0.12); sp(b.sq, 0.05); sp(b.rows, 0.06)
    b.litD += (b.lit - b.litD) * k(S.drag?.kind === "fill" && S.drag.id === b.id ? 0.5 : 0.14)
    if (!(S.drag?.kind === "move" && S.drag.id === b.id)) { b.off = [b.off[0] * (1 - k(0.16)), b.off[1] * (1 - k(0.16))] }
  }
  if (S.table) { sp(S.table.vis, 0.12); if (S.table.vis.t === 0 && S.table.vis.v < 0.01) S.table = null }
  // a sum's second number not held: it settles into its place once lined up, or glides slowly back to where it waits
  const mv = S.table?.sum?.move
  if (mv && S.drag?.kind !== "sumrow") {
    const tbL = layout(S).table
    if (tbL) mv.home = [tbL.dsz * 1.8, tbL.rowH * 1.3]
    // a cold open puts it where it waits at once
    if (!mv.done && S.time - S.beatStart < 0.06 && !mv.rest) mv.off = [mv.home[0], mv.home[1]]
    const to = mv.done ? [0, 0] : mv.rest ?? mv.home
    const f = k(mv.done ? 0.2 : 0.08)
    mv.off = [mv.off[0] + (to[0] - mv.off[0]) * f, mv.off[1] + (to[1] - mv.off[1]) * f]
    if (Math.abs(mv.off[0] - to[0]) < 0.3 && Math.abs(mv.off[1] - to[1]) < 0.3) mv.off = [to[0], to[1]]
  }
  if (S.fbar) {
    const F = S.fbar
    sp(F.vis, 0.12)
    // a line stays while the parts it parts are still separate; joined parts lose theirs slowly
    for (let j = 0; j <= F.n0; j++) { const t = (j * F.n) % F.n0 === 0 ? 1 : 0; F.w[j] += (t - F.w[j]) * k(0.05) }
    if (F.vis.t === 0 && F.vis.v < 0.01) S.fbar = null
  }

  const L = layout(S)
  // ease every place toward the layout
  const ez = (key: string, v: number, f = 0.14) => { const d = S.dl[key]; S.dl[key] = d === undefined ? v : d + (v - d) * k(f) }
  for (const [id, b] of Object.entries(L.lines)) { ez(`ly-${id}`, b.y); ez(`lx0-${id}`, b.x0); ez(`lx1-${id}`, b.x1) }
  for (const [id, b] of Object.entries(L.sq)) { ez(`bx-${id}`, b.x); ez(`by-${id}`, b.y); ez(`bs-${id}`, b.s) }
  if (L.table) { ez("tx", L.table.x); ez("ty", L.table.y) }
  if (L.fbar) ez("fy", L.fbar.y)
  const D = drawn(S, L)

  let node = S.eqFn ? S.eqFn(S) : null
  let size = L.eqSize
  const fits = (n: ENode, sz: number) => extent(n, sz).w <= S.w - 48
  if (node) while (size > 14 && !fits(node, size)) size -= 1
  if (node && !fits(node, size)) node = row([node])
  let down = size * 0.5
  if (node) { const e = extent(node, size); S.eqRoom.t = e.up + e.down + size * 1.1; down = e.down } else S.eqRoom.t = 0
  S.eq.size = size
  S.eq.cx = L.midX
  // a short line sits in the middle of its band; a tall stack stands on the band's floor
  S.eq.cy = Math.min(L.eqY, L.eqBottom - down - size * 0.45)
  eqSet(S.eq, node, S.eq.goneTo)
  eqStep(S.eq, dt, S.vis.eq.v > 0.05)

  S.labs = computeLabels(S, L, D)
  // numbers follow their places gently (quicker while a finger is moving something)
  const flBase = S.drag && S.drag.kind !== "pan" ? 0.3 : 0.2
  const keep = new Set<string>()
  for (const l of S.labs) {
    keep.add(l.key)
    const dd = S.labD[l.key]
    const fl = k(l.ease ?? flBase)
    if (S.labBorn[l.key] === undefined) S.labBorn[l.key] = S.time
    S.labD[l.key] = l.exact ? [l.at[0], l.at[1]] : dd ? [dd[0] + (l.at[0] - dd[0]) * fl, dd[1] + (l.at[1] - dd[1]) * fl] : [l.at[0] + (l.enter?.[0] ?? 0), l.at[1] + (l.enter?.[1] ?? 0)]
  }
  for (const key of Object.keys(S.labD)) if (!keep.has(key)) { delete S.labD[key]; delete S.labBorn[key] }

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
  for (const key of VIS_KEYS) S.vis[key].t = keys.includes(key) ? 1 : 0
}
export function later(S: Scene, seconds: number, fn: (S: Scene) => void) { S.timers.push({ at: S.time + seconds, fn }) }
export function say(S: Scene, text: string, tone: "wrong" | "calm" = "wrong", seconds = 2.8) { S.note = { text, until: S.time + seconds, tone } }
export const over = (S: Scene, dur: number, set: (S: Scene, e: number) => void, wait = 0.4, end?: (S: Scene) => void) =>
  S.acts.push({ dur: wait }, { dur, run: (S2, e) => set(S2, e), end: S2 => { set(S2, 1); end?.(S2) } })

/**
 * Clear everything a beat sets. Lines, blocks and the table only fade (a
 * beat that wants them back keeps them, and they glide on from where they
 * were); the rest goes.
 */
export function resetBeat(S: Scene) {
  for (const l of S.lines) l.vis.t = 0
  for (const b of S.blocks) b.vis.t = 0
  if (S.table) S.table.vis.t = 0
  if (S.fbar) S.fbar.vis.t = 0
  S.tags = []
  S.dragAtoms = []
  S.dragTex = {}
  S.onAtomDrop = null
  S.cross = null
  S.eqFn = null
  S.eq.goneTo = {}
  S.choice = null
  S.input = null
  S.keyHint = []
  S.atomTaps = null
  S.onAtomTap = null
  S.onLineTap = null
  S.onRelease = null
  S.onFill = null
  S.onCellTap = null
  S.onBlocksDrop = null
  S.onBlockTap = null
  S.onSlide = null
  S.onRect = null
  S.colKey = null
  S.onSumDrop = null
  S.acts = []
  S.act = null
  S.tick = null
  S.timers = []
  S.walkTex = null
  S.drag = null
  S.got = new Set()
  S.vals = {}
  S.touched = null
  S.note = null
  for (const l of S.lines) l.zooming = false
}

/** Words to pick from (`answer` −1: any of them, a button). With `guess`, a pick that misses is "guessed", never wrong, and the right one lights up. */
export function choose(S: Scene, options: string[], answer: number, onPick?: (S: Scene, k: number, right: boolean) => void, guess = false) {
  S.choice = { options, answer, picked: null, state: "idle", wrongAt: -9, guess, onPick }
}
export function pick(S: Scene, k: number) {
  const ch = S.choice
  if (!ch || ch.state === "right" || ch.state === "guessed") return
  ch.picked = k
  if (k === ch.answer || ch.answer < 0) { ch.state = "right"; ch.onPick?.(S, k, true); return }
  if (ch.guess) { ch.state = "guessed"; ch.onPick?.(S, k, false); return }
  ch.state = "wrong"
  ch.wrongAt = S.time
  ch.onPick?.(S, k, false)
}

// ── input ────────────────────────────────────────────────────────────────

const tol = (S: Scene) => (S.touch ? 34 : 24)

/** Where a draggable point is on the screen. */
export function ptScreen(S: Scene, D: Drawn, l: NLine, p: LPt): Vec {
  return [xOf(S, D, l, p.vD), D.lines[l.id]?.y ?? 0]
}

function hereD(S: Scene): Drawn { return drawn(S, layout(S)) }

export function pointerDown(S: Scene, p: Vec, touch: boolean): boolean {
  S.touch = touch
  // a piece of the working to carry over the =
  if (S.dragAtoms.length) {
    const id = eqHit(S.eq, p, S.dragAtoms, touch ? 18 : 10)
    if (id) { S.drag = { kind: "atom", id, p, start: p, moved: 0 }; return true }
  }
  const D = hereD(S)
  // a point to drag along its line
  let best: { line: string; pt: string } | null = null, bd = Infinity
  for (const l of S.lines) {
    if (l.vis.t < 0.5) continue
    for (const q of l.pts) {
      if (!q.drag) continue
      const d = dist(p, ptScreen(S, D, l, q))
      if (d < bd) { bd = d; best = { line: l.id, pt: q.id } }
    }
  }
  if (best && bd < tol(S) + 16) { S.drag = { kind: "pt", line: best.line, pt: best.pt, moved: 0 }; return true }
  // a rectangle's corner
  for (const b of S.blocks) {
    if (!b.rect?.drag || b.vis.t < 0.5) continue
    const c0 = rectCorner(S, D, b)
    if (c0 && dist(p, c0) < tol(S) + 16) { S.drag = { kind: "corner", id: b.id, moved: 0 }; return true }
  }
  // a column sum's second number, to carry under the first
  const mv = S.table?.sum?.move
  if (mv && !mv.done && !mv.locked && S.table?.paper && D.table) {
    const box = sumRowBox(S.table, D.table)
    const pad = touch ? 26 : 14
    if (box && p[0] > box.x0 - pad && p[0] < box.x1 + pad && p[1] > box.y0 - pad && p[1] < box.y1 + pad) {
      S.drag = { kind: "sumrow", start: p, off0: [mv.off[0], mv.off[1]], moved: 0 }
      mv.rest = null
      return true
    }
  }
  // a row of digits to slide
  const sl = S.table?.slide
  if (sl && S.table) {
    const tb = D.table
    const T0 = S.table
    const idx = sl.rows.map(id => T0.rows.findIndex(r => r.id === id)).filter(i => i >= 0)
    if (tb && idx.length) {
      const y0 = tb.y + tb.headH + tb.carryH + Math.min(...idx) * tb.rowH, y1 = tb.y + tb.headH + tb.carryH + (Math.max(...idx) + 1) * tb.rowH
      const w = T0.cols.length * tb.colW + tb.pointW
      if (p[1] > y0 - tb.rowH * 0.25 && p[1] < y1 + tb.rowH * 0.25 && p[0] > tb.x - 20 && p[0] < tb.x + w + 20) { S.drag = { kind: "row", start: p, shift0: sl.shift, moved: 0 }; return true }
    }
  }
  // a set of blocks to carry onto another
  for (const b of S.blocks) {
    if (!b.dragTo || b.vis.t < 0.5) continue
    const R = wholeRects(S, D, b)
    const pad = S.touch ? 22 : 12
    if (R.some(r => p[0] >= r.x0 - pad && p[0] <= r.x1 + pad && p[1] >= r.y0 - pad && p[1] <= r.y1 + pad)) {
      S.drag = { kind: "move", id: b.id, start: p, off0: [b.off[0], b.off[1]], moved: 0 }
      return true
    }
  }
  // blocks to fill by dragging over them
  for (const b of S.blocks) {
    if (!b.drag || b.vis.t < 0.5) continue
    const R = wholeRects(S, D, b)
    const pad = S.touch ? 22 : 14
    if (R.some(r => p[0] >= r.x0 - pad && p[0] <= r.x1 + pad && p[1] >= r.y0 - pad && p[1] <= r.y1 + pad)) {
      S.drag = { kind: "fill", id: b.id, moved: 0 }
      fillTo(S, b, litAt(S, D, b, p), false)
      return true
    }
  }
  S.drag = { kind: "pan", start: p, moved: 0 }
  return true
}

function fillTo(S: Scene, b: Blocks, n: number, ended: boolean) {
  const v = clamp(n, 0, b.n * 100)
  if (v !== b.lit) { b.lit = v; S.touched = b.id }
  S.onFill?.(S, b.id, v, ended)
}

export function pointerMove(S: Scene, p: Vec) {
  const d = S.drag
  if (!d) return
  if (d.kind === "pan") { d.moved = Math.max(d.moved, dist(p, d.start)); return }
  if (d.kind === "atom") { d.p = p; d.moved = Math.max(d.moved, dist(p, d.start)); return }
  const D = hereD(S)
  if (d.kind === "fill") {
    const b = blocksOf(S, d.id)
    if (!b) return
    d.moved++
    fillTo(S, b, litAt(S, D, b, p), false)
    return
  }
  if (d.kind === "sumrow") {
    const mv = S.table?.sum?.move, tb = D.table
    if (!mv || !tb) return
    d.moved = Math.max(d.moved, dist(p, d.start))
    const off: Vec = [d.off0[0] + p[0] - d.start[0], d.off0[1] + p[1] - d.start[1]]
    // it clicks into place when its point comes near the other point
    const near = Math.abs(off[0]) < tb.colW * 0.45 && Math.abs(off[1]) < tb.rowH * 0.5
    mv.off = near ? [0, 0] : off
    S.touched = "table"
    return
  }
  if (d.kind === "row") {
    const sl = S.table?.slide, tb = D.table
    if (!sl || !tb) return
    d.moved = Math.max(d.moved, dist(p, d.start))
    // dragging left multiplies (the digits go left); a column at a time
    const s = clamp(d.shift0 + Math.round((d.start[0] - p[0]) / tb.colW), sl.min, sl.max)
    if (s !== sl.shift) { sl.shift = s; S.touched = "table"; S.onSlide?.(S, s, false) }
    return
  }
  if (d.kind === "corner") {
    const b = blocksOf(S, d.id)
    if (!b?.rect) return
    d.moved++
    const r = wholeRects(S, D, b)[0]
    const w = clamp(Math.round(((p[0] - r.x0) / (r.x1 - r.x0)) * 10), 1, 10), h = clamp(Math.round(((r.y1 - p[1]) / (r.y1 - r.y0)) * 10), 1, 10)
    if (w !== b.rect.w || h !== b.rect.h) { b.rect = { ...b.rect, w, h }; S.touched = b.id; S.onRect?.(S, w, h, false) }
    return
  }
  if (d.kind === "move") {
    const b = blocksOf(S, d.id)
    if (!b) return
    d.moved = Math.max(d.moved, dist(p, d.start))
    b.off = [d.off0[0] + p[0] - d.start[0], d.off0[1] + p[1] - d.start[1]]
    return
  }
  const l = lineOf(S, d.line), q = ptOf(S, d.line, d.pt)
  if (!l || !q?.drag) return
  d.moved++
  const raw = clamp(vOf(S, D, l, p[0]), q.drag.min, q.drag.max)
  q.v = snapTo(raw, q.drag.step)
  S.touched = `${l.id}:${q.id}`
}

export function pointerUp(S: Scene) {
  const d = S.drag
  if (!d) return
  S.drag = null
  if (d.kind === "pan") { if (d.moved <= 10) tapAt(S, d.start); return }
  if (d.kind === "atom") { if (d.moved > 10) S.onAtomDrop?.(S, d.id, d.p); return }
  if (d.kind === "fill") { const b = blocksOf(S, d.id); if (b) S.onFill?.(S, b.id, b.lit, true); return }
  if (d.kind === "row") { const sl = S.table?.slide; if (sl) S.onSlide?.(S, sl.shift, true); return }
  if (d.kind === "sumrow") {
    const mv = S.table?.sum?.move, tb = hereD(S).table
    if (!mv || !tb || d.moved < 8) return
    const lined = mv.off[0] === 0 && mv.off[1] === 0
    S.onSumDrop?.(S, lined, Math.round(mv.off[0] / tb.colW), Math.round(mv.off[1] / tb.rowH))
    return
  }
  if (d.kind === "corner") { const b = blocksOf(S, d.id); if (b?.rect) S.onRect?.(S, b.rect.w, b.rect.h, true); return }
  if (d.kind === "move") {
    const b = blocksOf(S, d.id), to = b?.dragTo ? blocksOf(S, b.dragTo) : null
    if (!b || !to) return
    if (d.moved < 10) return
    // let go over the other set (its middle within it): it is put there; anywhere else it goes back
    const D = hereD(S)
    const R = wholeRects(S, D, b), T = wholeRects(S, D, to)
    const mid: Vec = [(R[0].x0 + R[R.length - 1].x1) / 2, (R[0].y0 + R[0].y1) / 2]
    const over = T.some(r => mid[0] >= r.x0 - 30 && mid[0] <= r.x1 + 30 && mid[1] >= r.y0 - 30 && mid[1] <= r.y1 + 30)
    if (over) S.onBlocksDrop?.(S, b.id)
    return
  }
  const q = ptOf(S, d.line, d.pt)
  if (q) S.onRelease?.(S, d.line, d.pt, q.v)
}

function tapAt(S: Scene, p: Vec) {
  if (S.atomTaps && S.onAtomTap) {
    const id = eqHit(S.eq, p, S.atomTaps, S.touch ? 14 : 8)
    if (id) { S.onAtomTap(S, id); return }
  }
  if (S.onBlockTap) {
    const D = hereD(S)
    for (const b of S.blocks) {
      if (b.vis.t < 0.5) continue
      const R = wholeRects(S, D, b)
      const i = R.findIndex(r => p[0] >= r.x0 && p[0] <= r.x1 && p[1] >= r.y0 - 6 && p[1] <= r.y1 + 6)
      if (i >= 0) { const r = R[i]; S.onBlockTap(S, b.id, i, clamp(Math.floor(((p[0] - r.x0) / (r.x1 - r.x0)) * 10), 0, 9)); return }
    }
  }
  if (S.onCellTap && S.table) {
    const c0 = cellAt(S, p)
    if (c0) { S.onCellTap(S, c0.row, c0.k); return }
  }
  if (S.onLineTap) {
    const D = hereD(S)
    let best: NLine | null = null, bd = Infinity
    for (const l of S.lines) {
      if (l.vis.t < 0.5 || !D.lines[l.id]) continue
      const b = D.lines[l.id]
      const d = Math.abs(p[1] - b.y)
      if (p[0] < b.x0 - 10 || p[0] > b.x1 + 10) continue
      if (d < bd) { bd = d; best = l }
    }
    if (best && bd < (S.touch ? 56 : 46)) S.onLineTap(S, best.id, vOf(S, D, best, p[0]), vOf(S, D, best, p[0] + 1) - vOf(S, D, best, p[0]))
  }
}

/** Where a column sum's second number is drawn now (its digits' box on the screen). */
export function sumRowBox(T: Table, tb: NonNullable<Layout["table"]>, off: Vec = sumOff(T)): Rect | null {
  const r = T.rows[1]
  if (!r) return null
  const ks = Object.keys(r.digits).map(Number).filter(k => !T.sum?.zeros.includes(`b:${k}`))
  if (!ks.length) return null
  const G = paperGeom(T, tb)
  const x0 = G.colLeft(Math.min(...ks)) + off[0], x1 = G.colLeft(Math.max(...ks)) + tb.colW + off[0]
  const y = G.rowY(1) + off[1]
  return { x0, x1, y0: y - tb.rowH * 0.42, y1: y + tb.rowH * 0.42 }
}

/** The table cell under a screen point (a row's id and a place), or null. */
export function cellAt(S: Scene, p: Vec): { row: string; k: number } | null {
  const T = S.table
  const tb = drawn(S, layout(S)).table
  if (!T || !tb) return null
  const top = tb.y + tb.headH + tb.carryH + (T.div ? tb.rowH : 0)
  const i = Math.floor((p[1] - top) / tb.rowH)
  if (i < 0 || i >= T.rows.length) return null
  for (const k of T.cols) {
    const x0 = tb.x + T.cols.indexOf(k) * tb.colW + (k >= 1 ? tb.pointW : 0)
    if (p[0] >= x0 && p[0] <= x0 + tb.colW) return { row: T.rows[i].id, k }
  }
  return null
}
/** The middle of a table cell on the screen (row index; the answer row is rows.length). */
export function cellCentre(S: Scene, i: number, k: number): Vec | null {
  const T = S.table
  const tb = drawn(S, layout(S)).table
  if (!T || !tb || !T.cols.includes(k)) return null
  const x = tb.x + T.cols.indexOf(k) * tb.colW + (k >= 1 ? tb.pointW : 0) + tb.colW / 2
  return [x, tb.y + tb.headH + tb.carryH + (i + (T.div ? 1 : 0) + 0.5) * tb.rowH]
}

// ── typed answers ────────────────────────────────────────────────────────

export function startInput(S: Scene, spec: Pick<DecInput, "answer"> & Partial<DecInput>) {
  S.input = { kind: "num", value: "", top: "", bot: "", focus: "top", state: "idle", tries: 0, wrongAt: -9, ...spec }
}

export function typeKey(S: Scene, key: string) {
  const inp = S.input
  if (!inp || inp.state === "right" || inp.state === "guessed") return
  if (inp.kind === "frac") { typeFrac(S, inp, key); return }
  if (inp.kind === "cols") { S.colKey?.(S, key); return }
  if (key === "go") { checkNum(S, inp); return }
  if (key === "back") { inp.value = inp.value.slice(0, -1); inp.state = "idle"; return }
  if (inp.state === "wrong") inp.value = ""
  inp.state = "idle"
  if (key === ".") { if (!inp.value.includes(".") && inp.value.length < 7) inp.value = (inp.value || "0") + "."; return }
  if (/^\d$/.test(key) && inp.value.replace(".", "").length < 6) inp.value += key
}

/** The top or the bottom being left: right when it is the one in the answer, or a number of times the one in its simplest form. */
function leaveHalf(inp: DecInput) {
  const f = inp.focus, want = (inp.typed ?? "").split("\n").map(Number), i = f === "top" ? 0 : 1, v = Number(inp[f])
  if (inp.state !== "idle" || inp.done || !inp[f] || want.length !== 2 || !want.every(Number.isInteger)) return
  const me = want[i] / gcd(want[0], want[1])
  if (v === want[i] || v === me || (me > 1 && v > 0 && v % me === 0)) inp.done = f
}
function typeFrac(S: Scene, inp: DecInput, key: string) {
  if (key === "go") {
    const f = inp.focus
    leaveHalf(inp)
    if (f === "top" && inp.top && !inp.bot) { inp.focus = "bot"; return }
    if (!inp.top || !inp.bot) return
    const t = Number(inp.top), b = Number(inp.bot)
    if (b !== 0 && Math.abs(t / b - inp.answer) < 1e-9) {
      if (!inp.lowest || gcd(t, b) === 1) { right(S, inp); return }
      // the right size: never marked wrong; the beat goes on to make it smaller
      if (inp.onNotLowest) { inp.state = "right"; S.note = null; S.touched = "eq"; inp.onNotLowest(S, t, b); return }
      // the right size, but it can still go lower: say so (or what the beat says for this one), and the next key starts again
      inp.state = "wrong"
      inp.wrongAt = S.time
      inp.tries++
      const slip = inp.slips?.find(s => s.v === `${t}/${b}`)
      say(S, slip?.say ?? `That's the right size, but not in its lowest terms yet. What goes into both $${t}$ and $${b}$?`, "calm", 4.6)
      return
    }
    wrong(S, inp, b ? t / b : NaN, `${t}/${b}`)
    return
  }
  if (inp.state === "wrong") {
    if (inp.done !== "top") inp.top = ""
    if (inp.done !== "bot") inp.bot = ""
    inp.focus = inp.done === "top" ? "bot" : "top"
    inp.state = "idle"
  }
  const f = inp.focus
  if (inp.done === f) inp.done = undefined
  if (key === "back") {
    if (f === "bot" && !inp.bot) { inp.focus = "top"; if (inp.done !== "top") inp.top = inp.top.slice(0, -1); return }
    if (f === "bot") inp.bot = inp.bot.slice(0, -1)
    else inp.top = inp.top.slice(0, -1)
    return
  }
  if (!/^\d$/.test(key)) return
  if (f === "top" && inp.top.length < 4) inp.top += key
  if (f === "bot" && inp.bot.length < 5) inp.bot += key
}

/** Tap a fraction's box to type into it. */
export function focusBox(S: Scene, which: "top" | "bot") {
  const inp = S.input
  if (inp?.kind !== "frac" || inp.state === "right") return
  if (inp.focus !== which) leaveHalf(inp)
  inp.focus = which
}

function right(S: Scene, inp: DecInput) {
  inp.state = "right"
  S.note = null
  S.flashGood = 1
  S.touched = "eq"
  inp.onRight?.(S)
}
function wrong(S: Scene, inp: DecInput, v: number, as: string) {
  inp.tries++
  inp.state = "wrong"
  inp.wrongAt = S.time
  const slip = inp.slips?.find(s => (typeof s.v === "string" ? s.v === as : Math.abs(s.v - v) < 1e-9))
  if (slip) say(S, slip.say, "wrong", 4.6)
  inp.onWrong?.(S, v)
}

function checkNum(S: Scene, inp: DecInput) {
  if (!inp.value || inp.value === ".") return
  const v = Number(inp.value)
  if (!Number.isFinite(v)) return
  if (inp.guess) {
    const hit = Math.abs(v - inp.answer) < 1e-9
    inp.state = hit ? "right" : "guessed"
    say(S, hit ? "Spot on." : "Let's see.", "calm", 2.4)
    inp.onRight?.(S)
    return
  }
  if (inp.accept ? inp.accept(v) : Math.abs(v - inp.answer) < 1e-9) {
    const had = inp.value.includes(".") ? inp.value.split(".")[1].length : 0
    if (inp.places !== undefined && had !== inp.places) {
      // the right size, written to the wrong number of places: say so, and the next key starts again
      inp.state = "wrong"
      inp.wrongAt = S.time
      say(S, `Right size. Now write it with $${inp.places}$ ${inp.places === 1 ? "digit" : "digits"} after the point.`, "calm", 4.2)
      return
    }
    right(S, inp)
    return
  }
  wrong(S, inp, v, inp.value)
}

/** The biggest number that goes into both. */
export function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b))
  while (b) [a, b] = [b, a % b]
  return a
}

/** The keypad: digits and a point. */
export const DEC_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "back"],
  ["6", "7", "8", "9", "0", ".", "go"],
]
export const FRAC_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "back"],
  ["6", "7", "8", "9", "0", "go"],
]
export function decKeyOf(key: string): string | null {
  if (/^\d$/.test(key) || key === ".") return key
  if (key === "Backspace") return "back"
  if (key === "Enter") return "go"
  return null
}

export { dist, clamp, lerp }
