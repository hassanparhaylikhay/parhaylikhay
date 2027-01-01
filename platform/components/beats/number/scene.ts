/**
 * The number board, for Unit 1 (factors, primes, HCF and LCM, fractions).
 *
 * A board holds one or two pictures at a time, stacked (or side by side on
 * a wide screen), over a line of working and the keypad:
 *
 * - tiles: squares that flow into equal rows (a factor makes a rectangle);
 * - grid: a number square, 1 to 50, with numbers crossed out and ringed;
 * - trees: factor trees, drawn as on paper, primes ringed;
 * - venn: two circles with prime factors in them;
 * - hops: number lines with hops along them (multiples);
 * - bars: fraction bars, cut into equal parts, parts lit;
 * - area: a square cut both ways (multiplying fractions);
 * - dots: dots falling into equal groups (a fraction of an amount);
 * - cubes: small cubes stacking into a big one;
 * - ptable: a table of prime powers, lined up by prime.
 *
 * Everything eases to its place; numbers are KaTeX laid over the SVG.
 * Colours: the first number blue, the second pink, yellow for lines, rings
 * and what to touch, green only when an answer is right, results white.
 */

import { type Vec, type Rect, dist, clamp } from "../geometry"
import { createBoard, eqSeen, eqSet, eqStep, eqHit, caretAt, extent, row, measure, type EqBoard, type ENode } from "../equation"
import { phraseHeight, noteHeight, cardTextHeight, choicesHeight, sentenceHeight, sentenceWide } from "../textsize"
import type { Sent } from "./sentence"
import { type Graph, type GHit, type GDrag, graphGeom, widen, graphLabels, graphTap, graphDown, graphMove, graphUp, lineNear, stepLines, type LinePick } from "./graph"
import { type Fig, figDown, figLabels, figMove, figStep, figUp } from "./fig"
import { type Geo, geoHeld, geoLabels, geoNeed, geoStep, geoTapped } from "./geo"
import type { People } from "./people"
import type { Moves } from "./moves"
import { type DTable, dtableNeed } from "./dtable"
import type { Pie } from "./pie"
import { statBox, statDown, statHeld, statLabels, statMove, statNeed, statStep, statTap, statUp } from "./stats"
import { turnBy } from "./turn"
import type { Page } from "./openboard"
import { type Spot, type Under, FC, FN_TEX, FO, canGrow, cutOut, holeAt, loosen, openBr, partAt, powerOpen, tighten } from "./fracline"
import { type Pad, type Typed, closed, keyIn, placeAt } from "./typeline"

export const CHALK = "#e8e6e0"
export const BLUE = "#00abfa"
export const PINK = "#ff4670"
export const YELLOW = "#fff067"
export const ORANGE = "#ff822c"
export const GREEN = "#0fee89"
export const QUIET = "#7a7875"
export const DIM = "#97958e"
export const BG = "#0d1216"
export const GRID = "#2a2e31"

/** Maths in a colour. */
export const c = (col: string, tex: string) => `{\\color{${col}}${tex}}`

export type Spring = { v: number; t: number }
export const spring = (v = 0): Spring => ({ v, t: v })

/** An exam question on the board, as on the paper. */
export interface Question {
  text: string
  born: number
  /** what each of its steps says: its card sits under the tallest of them, so it never moves from step to step */
  say?: string | string[]
  /** the phrases of the step it is on now (its own, and those of Show me how): a folded card sits right under them */
  own?: string[]
  /** what its card keeps where there is no room for all of it */
  short?: string
  /** it is ours, not a printed one: its card says "Practice question" */
  made?: boolean
  /** its first frame: the student has not read it yet, so it shows whole */
  first?: boolean
  /** how much of it shows (layout decides, on a small screen, once for each step): 0 all, 1 the shorter form, 2 one line */
  form?: number
  /** `form` has been settled for the step it is on (within a step it only gives more way) */
  set?: boolean
  /** the one line was tapped: the whole question is open over the board */
  open?: boolean
}

export type VisKey = "board" | "eq" | "keypad" | "chips" | "hint" | "line"
const VIS_KEYS: VisKey[] = ["board", "eq", "keypad", "chips", "hint", "line"]

// ── the pictures ─────────────────────────────────────────────────────────

/** Squares in equal rows. Pulled down by the yellow handle under them, they flow into more rows; a row that does not fill leaves squares over (pink). */
export interface Tiles {
  n: number
  rows: number
  /** the most rows the handle can make */
  maxRows: number
  col: string
  /** each square's drawn top-left on the screen (eased toward its place) */
  atD: (Vec | null)[]
  drag: boolean
  /** the rectangle's outline (while the rows come out exact) */
  edge: Spring
  /** the counts on its sides: rows on the left, how many in a row on top */
  sides: boolean | "rows"
  pulse: "rows" | "per" | null
  /** a quarter turn (0 to 1) */
  turn: Spring
  /** top: grows down from the top of its room (it is being pulled); mid: in the middle */
  anchor: "top" | "mid"
  /** the fewest rows it will be in (sets how wide it can get, so its squares are as big as fit) */
  minRows: number
  /** scene time the squares start to appear, one after another */
  appear: number
  /** a row outlined in yellow (to count it) */
  rowLit: number | null
  /** a colour for each square (else `col`) */
  tint: (string | null)[] | null
  /** blocks of squares outlined, by column and row (from c0 to c1, r0 to r1, end not included), with a label in the middle */
  blocks: TBlock[]
  /** the sides written in parts (10 and 3 along each side of 13 × 13) */
  split: number[] | null
  /** what each part of a split side says instead of its count (√5) */
  splitTex: string[] | null
  /** the biggest a square may be drawn (default 54 px, 40 on a small screen): a few big squares */
  cap: number | null
  /** what the side counts say instead of the counts (7 × 10) */
  sideTex: string | null
  vis: Spring
}
export interface TBlock { c0: number; c1: number; r0: number; r1: number; col: string; label?: string; pulse?: boolean; t0?: number }

/** A number square. */
export interface NumGrid {
  from: number
  to: number
  cols: number
  /** value → scene time it was crossed out */
  cross: Record<number, number>
  /** value → scene time it was ringed */
  ring: Record<number, number>
  /** value → colour of a tapped answer */
  lit: Record<number, string>
  /** values that breathe (to be tapped) */
  pulse: number[]
  tap: boolean
  vis: Spring
}

/** One number in a factor tree. */
export interface TNode {
  id: string
  v: number
  kids: [string, string] | null
  /** scene time it appeared (its branch draws down to it) */
  born: number
  /** scene time it was ringed (a prime) */
  ring?: number
  pulse?: boolean
  col?: string
}
export interface Trees {
  roots: string[]
  nodes: Record<string, TNode>
  /** the number being split (it glows) */
  sel: string | null
  /** numbers can be tapped */
  tap: boolean
  vis: Spring
}

export type VRegion = "A" | "B" | "M"
export interface VItem { id: string; tex: string; at: VRegion; col?: string; pulse?: boolean; /** scene time it merged into its partner and is fading */ gone?: number; /** the partner it merges into */ into?: string }
/** Two overlapping circles: A on the left (blue), B on the right (pink), what they share in the middle. */
export interface Venn {
  a: string
  b: string
  items: VItem[]
  drag: boolean
  /** regions that glow */
  lit: VRegion[]
  vis: Spring
}

export interface HopLine {
  id: string
  a: number
  b: number
  /** a number is written under every `every` */
  every: number
  col: string
  /** the size of each hop */
  hop: number
  /** hops to show (and drawn so far) */
  n: number
  nD: number
  /** values ringed on the line (tapped) */
  marks: number[]
  tap: boolean
  /** points between the marks, with a label above (1/2, 0.75) */
  pts: { v: number; tex: string; col?: string; t0?: number }[]
  /** where the `n` hops start (default `a`) */
  from: number
  /** a small mark every `tick` (default 1) */
  tick: number
  /** only these numbers are written (default every `every`) */
  nums: number[] | null
  /** a number written under a mark in place of the value (√7 for 2.65) */
  numTex: Record<string, string>
  /** more runs of hops, each from its own place (back is below the line) */
  runs: HopRun[]
  /** a stretch of the line lit (the numbers that round to 30); `open` leaves its right end open */
  band: { from: number; to: number; col: string; t0: number; open?: boolean } | null
  /** a point the student slides along the line; what it rounds to is written over it, and the values that round to `to` are painted as it passes */
  probe: Probe | null
  /** words at the line's left end (a place: Dubai, London) */
  name?: string
  /** numbers keep a readable size; one too close to the last drops to a second row (clock times) */
  stagger?: boolean
}
export interface HopRun { from: number; hop: number; n: number; nD: number; col: string; /** written over the hop once it is drawn (0.5) */ label?: string }
/** A point to slide along a number line. `unit` is what it is rounded to; `seen` are the values it has passed (to `step`). */
export interface Probe { v: number; lo: number; hi: number; step: number; unit: number; to: number; dp: number; seen: number[]; drag: boolean; /** a rope drawn over the line, ending at the point */ rope?: boolean; /** no value written over it */ quiet?: boolean }
/** v rounded to the nearest `unit` (halfway goes up). */
export const roundUnit = (v: number, unit: number) => Number((Math.floor(v / unit + 0.5 + 1e-9) * unit).toFixed(6))
export interface Hops { lines: HopLine[]; joins: { v: number; t0: number }[]; vis: Spring }

/** A fraction bar: one whole (or several, one under another), cut into n equal parts. */
export interface Bar {
  id: string
  n: number
  wholes: number
  /** written to the left of the bar */
  label?: string
  labelCol?: string
  pulse?: boolean
  /** parts can be tapped (to light) or the bar tapped (to cut) */
  tap?: "parts" | "bar"
  /** faint: a bar on its way */
  op?: number
}
/** A lit stretch of a bar, in wholes from its left end. It glides when it moves (to another bar, too). */
export interface BSeg { id: string; bar: string; from: number; to: number; col: string; op?: number; pulse?: boolean }
export interface Bars {
  bars: Bar[]
  segs: BSeg[]
  /** how strongly each cut line shows, by bar and by where it is ("1/4") */
  cutD: Record<string, Record<string, number>>
  vis: Spring
}

/** A square cut into columns and rows: `blue` columns and `pink` rows lit, where they cross shown white. */
export interface Area {
  cols: number
  rows: number
  blue: number
  pink: number
  colsCut: Spring
  rowsCut: Spring
  blueOn: Spring
  pinkOn: Spring
  over: Spring
  pulse: "blue" | "pink" | "over" | null
  topLab?: string
  sideLab?: string
  vis: Spring
}

/** Dots that fall into equal groups; `lit` groups light up. */
export interface Dots { n: number; groups: number; lit: number; gather: Spring; vis: Spring }

/** Small cubes stacking into a big cube, `shown` of them so far; `labs` writes its side on three edges. */
export interface Cubes { side: number; shown: number; shownD: number; labs: boolean; /** cubes a second while stacking */ rate: number; /** drawn as big as the room allows (small cubes, not only big ones) */ big: boolean; vis: Spring }

/** A table of prime powers: a column for each prime, a row for each number, rings round the powers chosen. */
export interface PTable {
  primes: number[]
  rows: { id: string; name: string; col: string; pw: (number | null)[] }[]
  /** a result row under a rule: the powers chosen (null: not yet) */
  res: { name: string; pw: (number | null)[] } | null
  /** rings: row index (−1 the result row) and column */
  rings: { r: number; k: number; t0: number }[]
  /** a column that glows */
  litCol: number | null
  vis: Spring
}

/** Rows of numbers written as on paper (factors or multiples): a coloured name, a rule, then the numbers. */
export interface NumList { id: string; label: string; col: string; nums: number[]; /** how many are written so far */ shown?: number; more?: boolean }
export interface Lists {
  rows: NumList[]
  /** "row:number" → scene time it was ringed */
  ring: Record<string, number>
  /** "row:number" that breathe */
  pulse: string[]
  tap: boolean
  vis: Spring
}

/** Squares drawn to one scale, side by side on one line: an area inside each, its side under it. */
export interface SqItem { id: string; side: number; area?: string; sideLab?: string; col: string; pulse?: boolean; grid?: boolean; /** the side's label is the unknown (pink) */ ask?: boolean }
export interface Squares { items: SqItem[]; vis: Spring }

/** A row of columns: a power over its value, with an arrow between each value and the next (÷ 2). Columns come in one at a time. */
export interface LCol { id: string; top: string; bot: string; col?: string }
export interface Ladder { cols: LCol[]; shown: number; shownD: number; arrow: string; topArrow?: string; lit: number | null; vis: Spring }

/** A list of numbers as printed on a paper: tap one; it gets a pen ring; a note can be written under it (= 5). */
export interface StripItem { id: string; tex: string; note?: string; noteCol?: string; col?: string; faded?: boolean }
export interface Strip { items: StripItem[]; ring: Record<string, number>; pulse: string[]; tap: boolean; /** the right answers (for the tests) */ want?: string[]; vis: Spring }

/** The families of numbers: natural inside integers inside rational, irrational beside them. Numbers wait in a tray and are dragged in. */
export type NRegion = "N" | "Z" | "Q" | "I"
export interface NestItem { id: string; tex: string; at: NRegion | null; col?: string; pulse?: boolean; /** where it belongs (for the tests) */ want?: NRegion }
export interface Nest { items: NestItem[]; drag: boolean; lit: NRegion[]; show: NRegion[]; vis: Spring }

/** A grid for multiplying out brackets: the terms of one bracket across the top, the other's down the side, a product in each cell. */
export interface XGrid {
  across: string[]
  down: string[]
  /** each cell's product (null while still empty), row by row */
  cells: (string | null)[][]
  /** when each cell was written (scene time) */
  born: Record<string, number>
  lit: string[]
  /** cells struck out (they cancel), and when */
  struck: Record<string, number>
  tap: boolean
  /** the right cells to tap (for the tests) */
  want?: string[]
  vis: Spring
}

/**
 * Rods: measured lengths (or masses) drawn as bars, end to end (a total) or
 * one under another (a difference). Each rod could really end anywhere in
 * its band, from its lower to its upper bound; the band is drawn wider than
 * true so it can be seen (the numbers say the truth).
 */
export interface Rod { id: string; v: number; lo: number; hi: number; col: string; name?: string; tex?: string; loTex?: string; hiTex?: string; pulse?: boolean }
export interface Rods {
  rods: Rod[]
  mode: "end" | "stack"
  /** each rod's state: -1 at its lower bound, 0 as measured, 1 at its upper bound */
  st: Record<string, Spring>
  /** the rods sway between their bounds (scene time it began) */
  sway: number | null
  /** a brace under the whole row (a total), or over the gap between the ends of the first two (a difference) */
  brace: { tex: string; col: string; t0: number } | null
  bands: boolean
  vis: Spring
}

/**
 * A rectangle with its width and height, which can grow to its upper bounds
 * or shrink to its lower ones (dashed outlines show both). `exact` draws it
 * to scale with a square for every unit (the 10 by 10 of a hundred squares).
 */
export interface RectP {
  w: number; h: number; wLo: number; wHi: number; hLo: number; hHi: number
  /** -1 at the lower bound, 0 as measured, 1 at the upper bound */
  sw: Spring; sh: Spring
  sway: number | null
  bands: boolean
  exact: boolean
  grid: boolean
  wTex: string | null
  hTex: string | null
  inTex: string | null
  /** each side written (top and bottom, left and right) */
  all: boolean
  /** sides lit: t r b l */
  lit: string[]
  col: string
  vis: Spring
}

/**
 * Block bars: rows of equal blocks (a ratio, a percent bar). Rows on the
 * same line make one bar; a row moved to another line glides there. Marks
 * write a scale above (40%) and below (120) the bar; braces hold a total.
 */
export interface MRow { id: string; line: number; start: number; n: number; w: number; col: string; name?: string; nameCol?: string; /** the name as a phrase with $maths$ (Ali = $15$), in place of `name` */ nameTex?: string; vals?: (string | null)[]; lit?: number[]; gone?: boolean; pulse?: boolean }
export interface MMark { line: number; at: number; top?: string; bot?: string; col?: string; botCol?: string; t0?: number }
export interface MBrace { line: number; from: number; to: number; side: "up" | "down"; tex: string; col: string; t0: number }
export interface MBars {
  rows: MRow[]
  marks: MMark[]
  braces: MBrace[]
  /** the units across the board (the scale) */
  span: number
  /** lines of room kept (so the bar does not move when a line is added) */
  lines: number
  tap: boolean
  /** blocks to tap that are right (for the tests), "row:i" */
  want?: string[]
  /** how strongly each cut shows, by row and place */
  cutD: Record<string, number>
  vis: Spring
}

/**
 * A year chart: a column for each year, standing on a floor. A column is
 * pieces stacked from the floor up: the start (blue), interest added
 * (yellow), value lost (pink, a dashed ghost on top). A new column may start
 * as a copy of another (`from`) and slide across; a piece with `at` holds
 * still until then, so it grows (or shrinks) after the slide.
 */
export interface YSeg { v: number; col: string; gone?: boolean; tex?: string; pulse?: boolean; at?: number }
export interface YCol { id: string; segs: YSeg[]; name?: string; top?: string; topCol?: string; pulse?: boolean; from?: string; faded?: boolean; /** scene time the value over it shows (after its new piece has grown) */ topAt?: number }
export interface YArrow { from: string; to: string; tex: string; col: string; t0: number }
/** a bracket beside a column, from one height to another, with words to its right */
export interface YBrace { col: string; lo: number; hi: number; tex: string; c: string; t0: number }
export interface Years {
  cols: YCol[]
  /** room kept for this many columns, so a new one does not move the others */
  slots: number
  arrows: YArrow[]
  braces: YBrace[]
  /** a dashed line across at a value (a target to pass) */
  target: { v: number; tex: string; col: string; t0: number } | null
  /** the scale: `lo` at the floor (above 0 the columns are drawn cut, with a zigzag), `hi` at the top */
  lo: number
  hi: number
  /** pieces can be tapped ("col:j"); lit ones are filled stronger */
  tap: boolean
  lit: string[]
  /** the pieces a test should tap */
  want?: string[]
  vis: Spring
}

/**
 * A double number line: two scales that always match (km over minutes,
 * dollars over kwacha), both from 0. A pair is marked on both lines at the
 * same place and joined by a dashed line; an arrow from one pair to another
 * is drawn over the top line and under the bottom one: it acts on both.
 */
export interface DPair { id: string; b: number; aTex: string; bTex: string; col?: string; ask?: "a" | "b"; pulse?: boolean; t0: number }
export interface DHop { from: string; to: string; tex: string; col: string; t0: number }
export interface DLine {
  aName: string
  bName: string
  aCol: string
  bCol: string
  /** the bottom scale's right end (the top line's end matches it) */
  bMax: number
  /** the pairs evenly spaced in order, not to scale (values far apart: 1, 10 and 200) */
  even: boolean
  pairs: DPair[]
  hops: DHop[]
  vis: Spring
}

/**
 * A Venn board: the universal set as a rectangle (its name ℰ at the corner)
 * and one, two or three circles (or a second circle inside the first, a
 * subset). A region is a mask: bit i set means inside circle i. Elements
 * sit in their region (or wait in a tray under the rectangle to be dragged
 * in); a region can hold a count, or people as dots; regions are shaded,
 * or lit in a set's colour as layers one after another.
 */
export interface SDef { id: string; tex: string; col: string }
export interface SItem { id: string; tex: string; at: number | null; want?: number; pulse?: boolean; ring?: number; col?: string }
export interface Sets {
  defs: SDef[]
  shape: "one" | "two" | "three" | "inside"
  xi: boolean
  items: SItem[]
  counts: Record<number, string>
  dots: Record<number, number>
  /** regions shaded, as on the paper, and when */
  shade: { m: number; t0: number }[]
  /** regions lit in a colour, a layer at a time */
  layers: { masks: number[]; col: string; t0: number }[]
  /** shading that has just been taken off, and when: it fades */
  fading: { m: number; t1: number }[]
  /** circles whose outline breathes */
  lit: string[]
  /** what is in each part keeps its place in it at every size, and there is room for it (else each size finds its own places) */
  steady: boolean
  /** the dots are what the lesson is about: bigger, further apart, brighter where it is shaded */
  people: boolean
  /** a number stands in each part now, so the dots go */
  numbers: boolean
  /** the parts that can still be picked from: the rest goes dim */
  only: number[] | null
  /** one person picked at random: a ring goes from dot to dot (its part, which one there) and stops on the last */
  pick: { path: [number, number][]; t0: number; t1?: number } | null
  tapRegions: boolean
  tapItems: boolean
  drag: boolean
  /** what a test should do next: regions to shade, elements to tap */
  want?: (number | string)[]
  vis: Spring
}

/**
 * An upright number line: a thermometer (a tube, its bulb, the liquid up to
 * a level) or a plain scale (a water gauge, a number line). It lies down
 * (`lie`) to become the number line of a sum, and lies down by itself when
 * its room is too short. Numbers sit on its right (under it, lying); moves,
 * hops and braces on its left (over it). A move is an arrow grown at a
 * steady pace, and may carry the level with it.
 */
export interface ScPt { id: string; v: number; tex?: string; col: string; t0: number; ring?: number; ringCol?: string; pulse?: boolean }
export interface ScMove { id: string; from: number; to: number; col: string; tex?: string; t0: number; dur: number; carry?: boolean; arc?: boolean; lane?: number }
export interface ScBrace { id: string; lo: number; hi: number; tex: string; col: string; t0: number; lane?: number; pulse?: boolean }
export interface Scale {
  a: number
  b: number
  /** a number every `every`; small marks every `tick` */
  every: number
  tick: number
  tube: boolean
  level: number | null
  /** the unit, written over the top end (°C, m) */
  unit?: string
  /** the level can be dragged (whole steps of `snap`, from lo to hi) */
  drag: { snap: number; lo: number; hi: number } | null
  pts: ScPt[]
  moves: ScMove[]
  braces: ScBrace[]
  /** points can be tapped */
  tap: boolean
  /** what a test taps next */
  want?: string[]
  lie: boolean
  /** numbers below zero blue, above it yellow */
  signs?: boolean
  /** the number written under 0 stands out */
  vis: Spring
}
/** How long a move takes: a steady pace, never rushed. */
export const moveDur = (from: number, to: number) => Math.min(2.8, Math.max(1.7, Math.abs(to - from) * 0.2))
/** Above zero is yellow, below zero blue. */
export const zoneCol = (from: number, to: number) => ((from + to) / 2 >= 0 ? YELLOW : BLUE)

/** A pattern table: rows like −3 × 2 = −6, lined up on the =, with arcs between answers (+3). */
export interface TRow { id: string; l: string; r: string; lcol?: string; rcol?: string; t0: number; pulse?: boolean; rpulse?: boolean }
export interface TArc { from: number; to: number; tex: string; col: string; t0: number }
export interface Tbl { rows: TRow[]; arcs: TArc[]; vis: Spring }

/** Sweets: some on their own, some in packs (2 + 3 × 4); `extra` packs drawn where the loose ones were. */
export interface Packs { loose: number; packs: number; per: number; extra: number; lit: "packs" | "loose" | "all" | null; looseTex?: string; packsTex?: string; t0: number; vis: Spring }

/** Decimals written under each other, points in a line, the number they came from on the left. */
export interface DRow { id: string; dec: string; tex?: string; col?: string; ring?: number; note?: string; noteCol?: string; t0: number; /** the digits go on for ever (…) */ more?: boolean }
export interface DCol { rows: DRow[]; pad: number; padT0: number; lit: number | null; tap: boolean; want?: string[]; sorted: boolean; vis: Spring }

/**
 * Algebra tiles: x a blue bar (a length that is not a whole number of
 * units, so it reads as unknown), y a pink bar, x² a blue square of side x,
 * 1 a small yellow square; a negative tile is hollow and dashed. Tiles sit in
 * rows (or on the two pans of a balance), grouped; same ids glide. A bar can
 * be filled with a number of unit cells (substitution); two tiles can meet
 * and vanish (a zero pair).
 */
export interface ATile { id: string; k: "x" | "y" | "x2" | "1"; /** the letter it is written with, when not x or y (a blue a, a pink b) */ v?: string; /** written in it in place of its letter or its number ("": nothing) */ tex?: string; neg?: boolean; row?: number; g?: string; side?: "L" | "R"; fill?: number; lit?: boolean; meet?: { at: string; t0: number }; /** scene time it is lifted off (it rises and fades) */ off?: number; t0: number }
export interface ATiles { tiles: ATile[]; balance: Balance | null; tap: boolean; want?: string[]; /** tiles just taken away: they fade where they stood */ gone: ATGone[]; /** a tile whose end is dragged: every tile of its letter gets longer or shorter with it (`want`: where a test takes it); with `rows` (how many there are now) the rows are pulled down in place of that, and `id` is in the last one */ pull?: { id: string; lo: number; hi: number; want?: number; rows?: number }; /** the rows are one block: close together, their left ends in line, the first one staying at the top */ block?: boolean; /** the room kept as they change size, in units across and down: they start from its left */ fit?: [number, number]; vis: Spring }
export interface ATGone { t: ATile; at: Vec; u: number; size: [number, number]; t0: number }
/** How long a tile that is taken away takes to fade. */
export const TILE_OUT = 0.4
/** Two pans. `fit`: the room each side has, in units, when blocks come off it (so nothing changes size as they go). */
export interface Balance { tilt: number; fit?: { L: number; R: number } }
export const XLEN = 3.6, YLEN = 2.4
/** How much of a tile shows: it fades in, and fades as it meets its pair or is lifted off. */
export const tileShow = (S: { time: number }, t: ATile) =>
  smooth(clamp((S.time - t.t0) / 0.5, 0, 1)) * (t.meet ? 1 - clamp((S.time - t.meet.t0 - 0.6) / 0.6, 0, 1) : 1) * (t.off !== undefined ? 1 - smooth(clamp((S.time - t.off - 0.2) / 0.6, 0, 1)) : 1)
/** How far (in tile units) a lifted tile has risen. */
export const tileLift = (S: { time: number }, t: ATile) => (t.off !== undefined ? 1.4 * smooth(clamp((S.time - t.off) / 0.8, 0, 1)) : 0)

/** The area box: a rectangle cut into parts; sides labelled; parts written in. */
export interface ABCol { tex: string; w: number; col: string; ask?: boolean }
export interface ABox { cols: ABCol[]; rows: ABCol[]; cells: (string | null)[][]; lit: string[]; even: boolean; t0: number; vis: Spring }

/** A number line for inequalities: shown rays (a circle at each end, open or filled, an arrow off an open-ended side), picked integers, points, and the student's own circles and direction. */
export interface IRay { id: string; lo: number | null; hi: number | null; /** is this end itself in? (null: not asked yet, so it has no circle) */ loIn: boolean | null; hiIn: boolean | null; col: string; t0: number; /** when its circles came up, if that was after its line */ capT?: number }
export interface IPt { id: string; v: number; tex: string; col: string; t0: number; /** false: only its label (it names a ray's end) */ dot?: boolean }
export interface IEnd { v: number; filled: boolean; t0: number; fillT?: number }
export interface IGone { rays: IRay[]; picks: number[]; ends: IEnd[]; pts?: IPt[]; dir: -1 | 0 | 1; col: string; t0: number }
export interface ILine {
  a: number
  b: number
  rays: IRay[]
  pts: IPt[]
  picks: number[]
  /** numbers ringed to look at */
  rings: number[]
  /** when each pick was made (it pops in) */
  pickT: Record<number, number>
  /** the student's own circles, and which way the values go (0: not yet) */
  ends: IEnd[]
  dir: -1 | 0 | 1
  dirT0: number
  col: string
  /** what a tap does: pick integers, put a circle at a number, fill a circle, choose a side; "draw": all of these, as on paper, with `n` circles that can be dragged */
  tap: "ints" | "vals" | "circles" | "side" | "draw" | null
  n?: 1 | 2
  /** what is no longer there, fading where it was */
  gone: IGone[]
  /** what a test taps next: "v:-3" a number, "c:2" a circle, "side:1" a side */
  want?: string[]
  /** the letter at the right-hand end */
  v?: string
  vis: Spring
}
/** A function machine: the subject through its steps (top, left to right), and the undo row under it (built right to left). */
/** (`p0`: when its place first came up; the ring stays while the value in it changes) */
export interface FBox { id: string; tex: string; kind: "val" | "op"; col: string; lit?: boolean; t0: number; p0?: number }
export interface FMach {
  top: FBox[]; bot: (FBox | null)[]; tap: boolean; want?: string[]; vis: Spring
  /** an undo row that has gone, fading out */
  gone?: { bot: (FBox | null)[]; t0: number }
}
/** The place a box is in: "in" for "in:17" (the value after the colon changes, the place stays). */
export const fmPlace = (id: string) => id.split(":")[0]
/** Half of a box's width: a value too wide for its circle sits in a pill as wide as it. */
export const fmHalf = (b: FBox, g: { opW: number; valR: number; sz: number }) => (b.kind === "op" ? g.opW / 2 : Math.max(g.valR, measure(b.tex, g.sz).w / 2 + 10))
/**
 * A graph of y = ax² + bx + c on square units: a faint grid, the axes, the
 * curve drawn left to right. Points are marked on it; the x-axis can glow
 * (y = 0); the student taps where the curve meets it.
 */
export interface CPt { id: string; x: number; y: number; tex?: string; col: string; t0: number; below?: boolean }
export interface Curve {
  a: number; b: number; c: number
  x0: number; x1: number; y0: number; y1: number
  /** when the curve starts to be drawn (it takes 1.6 s) */
  t0: number
  col: string
  pts: CPt[]
  /** the x-axis glows (where y = 0) */
  axisLit: boolean
  /** its equation, written by the curve */
  label?: string
  tap: boolean
  /** the crossings still to tap (for the tests) */
  want?: number[]
  vis: Spring
}
export const curveY = (C: { a: number; b: number; c: number }, x: number) => C.a * x * x + C.b * x + C.c

/**
 * A sequence written as on paper: rows of terms in columns (the positions n,
 * the terms, a times table under them, the student's own rule), hops between
 * neighbouring terms with the change written over them (+6), a second row of
 * hops over the first for the second differences, arrows down from one row
 * to another (−5), and counter patterns drawn over their columns (the part
 * that grows blue, the part that stays pink, the new counters yellow).
 */
export interface SRow { id: string; label?: string; cells: (string | null)[]; col?: string; cellCols?: (string | undefined)[]; t0: number; lit?: number[] }
export interface SHop { row: string; i: number; tex: string; col: string; t0: number; level?: number; /** drawn under the row (a row over it has arrows coming down) */ below?: boolean }
export interface SDown { from: string; to: string; i: number; tex?: string; col: string; t0: number }
export interface SDot { x: number; y: number; col: string }
export interface SPat { n: number; i: number; dots: SDot[]; t0: number; name?: string }
export interface Seq {
  rows: SRow[]
  hops: SHop[]
  downs: SDown[]
  pats: SPat[]
  cols: number
  /** the row whose cells can be tapped */
  tap: string | null
  /** "row:i" cells still to tap (for the tests) */
  want?: string[]
  /** "row:i" cells ringed */
  ring: string[]
  vis: Spring
}
type Timed<T> = Omit<T, "t0"> & { at?: number }
/** A sequence on the board; rows, hops and patterns already up keep their timing (they are not drawn again). */
export function seq(S: Scene, o: { rows: Timed<SRow>[]; hops?: Timed<SHop>[]; downs?: Timed<SDown>[]; pats?: Timed<SPat>[]; cols?: number; ring?: string[] }): Seq {
  const old = S.seq && S.seq.vis.v > 0.01 ? S.seq : null
  const t = (at: number | undefined, prev: number | undefined) => prev ?? S.time + (at ?? 0.2)
  const Q: Seq = {
    rows: o.rows.map(({ at, ...r }) => ({ ...r, t0: t(at, old?.rows.find(w => w.id === r.id && w.cells.join("|") === r.cells.join("|"))?.t0) })),
    hops: (o.hops ?? []).map(({ at, ...h }) => ({ ...h, t0: t(at, old?.hops.find(w => w.row === h.row && w.i === h.i && (w.level ?? 0) === (h.level ?? 0) && w.tex === h.tex && !!w.below === !!h.below)?.t0) })),
    downs: (o.downs ?? []).map(({ at, ...d }) => ({ ...d, t0: t(at, old?.downs.find(w => w.from === d.from && w.to === d.to && w.i === d.i && w.tex === d.tex)?.t0) })),
    pats: (o.pats ?? []).map(({ at, ...p }) => ({ ...p, t0: t(at, old?.pats.find(w => w.n === p.n && w.dots.length === p.dots.length)?.t0) })),
    cols: o.cols ?? Math.max(1, ...o.rows.map(r => r.cells.length)),
    tap: null, ring: o.ring ?? [],
    vis: old ? old.vis : spring(),
  }
  Q.vis.t = 1
  S.seq = Q
  return Q
}

export const PIECES = ["tiles", "grid", "trees", "venn", "lists", "area", "dots", "cubes", "ptable", "bars", "hops", "squares", "ladder", "strip", "nest", "xgrid", "rods", "rect", "mbar", "years", "dline", "sets", "scale", "tbl", "packs", "dcol", "atiles", "abox", "iline", "fmach", "curve", "seq", "people", "dtable", "pie", "graph", "fig", "geo"] as const
export type PieceKey = typeof PIECES[number]

/** Words or maths at a screen point (a beat puts these where it wants them). */
export interface Tag { key: string; at: Vec; tex: string; col?: string; size?: number; pulse?: boolean; words?: boolean }

/** A link drawn under the working, from one piece to another (primes in pairs), or under three (in threes). */
export interface Link { ids: string[]; t0: number; col: string }

/** A number typed: one box, several boxes (a fraction, a mixed number, a split, a time), or a product of primes. */
export interface NumInput {
  /** its boxes are judged together only (any point of the student's own): neither is right by itself */
  together?: boolean
  /** a reading off a graph: anything this close to the answer is right too (tests type a wrong answer further off) */
  tol?: number
  kind: "num" | "multi" | "product" | "expr" | "surd" | "alg"
  /** the letters an algebra answer may use */
  vars?: string[]
  /** they stand for vectors, so they are written in bold, as the papers print them */
  bold?: boolean
  /** an algebra pad's extra keys: ÷ and √ for a formula (in place of the square) */
  algOps?: string[]
  /** a pad of its own */
  pad?: string[][]
  value: string
  /** multi boxes that take a decimal point, and ones that take a minus in front (a power of ten) */
  boxDec?: boolean[]
  boxNeg?: boolean[]
  /** multi boxes that may be left empty (working the student can write down or not) */
  boxOpt?: boolean[]
  /** a decimal point may be typed */
  dec?: boolean
  /** × and ÷ may be typed: the keypad works the calculation out (2 × 2 × 7, 40 ÷ 8) */
  calc?: boolean
  /** the one operation a decimal calculation needs (÷ for a speed): two rows of keys, not three */
  ops?: string
  /** a power key too (1200 × 1.018⁵): the calculator pad of three rows */
  pow?: boolean
  /** a cube root key in place of the power key (∛0.857375) */
  root?: boolean
  /** bracket keys: a calculator that takes brackets ((4.6 + 2.9) ÷ (1.2 × 0.5)) */
  br?: boolean
  /** a square root key on the bracket calculator (the quadratic formula): √ then digits */
  sq?: boolean
  /** a worked-out answer is shown to this many decimal places (money to the cent) */
  dp?: number
  /** a minus may be typed first (a temperature below zero) */
  neg?: boolean
  /** the most characters (default 6) */
  max?: number
  boxes: string[]
  focus: number
  /** how the boxes are laid out, for the tests */
  shape?: "frac" | "mixed" | "split" | "time"
  answer: number
  state: "idle" | "wrong" | "right" | "guessed"
  tries: number
  /** how many of the question's own hints a wrong answer has brought */
  told?: number
  wrongAt: number
  /** a calm "not yet" sent it back */
  fresh?: boolean
  /** where the next key goes, as a place in `value` (undefined: the end) */
  caret?: number
  /**
   * A line of algebra as it is being typed: every fraction between marks of its own, and the cursor in it (fracline.ts).
   * `value` is always the line as it is written, 10y²÷(15y). This one belongs to that `value` and `caret` (`of`, `cur`): once either is changed from outside, it is made afresh.
   */
  edit?: Edit
  /** what the bottoms of the fractions here hold (a key that could not belong there comes out first) */
  under?: Under
  /** one fraction is asked for: ÷ takes all of a sum onto its top */
  onTop?: boolean
  /** the student went into this top or bottom themselves: nothing comes out of it until they do */
  stay?: boolean
  /** says a tip about the keys (left out: under the phrase), and what takes the last one away again */
  tell?: (S: Scene, text: string) => void
  untip?: (S: Scene) => void
  /** a checked line that stays to be mended: typing goes on at the cursor instead of starting again */
  keep?: boolean
  /** every number question of the lesson has the same keys (digits, a point, + − × ÷), whatever its answer needs */
  full?: boolean
  /** the rows its pad had room for before `full` gave it every key */
  padRows?: number
  /** boxes checked and not typed in since: the first key replaces what is there, Enter leaves it */
  stale?: boolean[]
  /** boxes known to be right: each is green as soon as it is filled in and left, and stays as it is after a wrong answer */
  okBox?: boolean[]
  /** a whole line of working (the open board): Enter hands it to `onGo`; `onKey` sees each key first (true: dealt with) */
  line?: boolean
  /** the signs that may join a line's two sides (= < > ≤ ≥), `two`: two of them (−3 ≤ 3x − 2 < 7); `lead`: none, its = is there already */
  rels?: string
  two?: boolean
  lead?: boolean
  onGo?: (S: Scene, inp: NumInput) => void
  onKey?: (S: Scene, key: string) => boolean
  /** a part of the line that the next key takes the place of */
  sel?: [number, number]
  /** letters that wait for a number, each in brackets of its own: (a), (b) and (c) in the quadratic formula. Enter goes from one to the next */
  gaps?: string
  guess?: boolean
  /** what a test types to answer it (boxes split by "\n") */
  typed?: string
  slips?: Slip[]
  /** said for a wrong answer that none of them explains */
  other?: string
  /** judges a multi or product answer (a num answer is right when it equals `answer`, or `accept` takes it) */
  check?: (S: Scene, inp: NumInput) => Verdict
  accept?: (v: number) => boolean
  onRight?: (S: Scene) => void
  onWrong?: (S: Scene, as: string) => void
  /** draws what a wrong answer would make, and says what it shows (said the first time nothing else explains the answer) */
  draw?: (S: Scene, as: string) => string | null
  drawSaid?: boolean
}
export interface Edit extends Spot { of: string; cur: number | undefined }
/** A wrong answer the question expects, and what to say; `tol`: how near a typed decimal has to be to count as it; `div`: only when it was typed as a division. */
export interface Slip { v: string; say: string; tol?: number; div?: boolean }
/** right; wrong (with an optional note); or "not yet": the right size but not finished (a calm note, never wrong) */
export type Verdict = { v: "right" } | { v: "wrong"; say?: string; /** boxes that are right (the cursor goes to the first that is not) */ ok?: number[] } | { v: "notyet"; /** left out when the teacher says it in the phrase */ say?: string; hold?: boolean }

export interface Act { dur: number; begin?: (S: Scene) => void; run?: (S: Scene, e: number, t: number) => void; end?: (S: Scene) => void }

export type Drag =
  | { kind: "tiles"; moved: number; start: Vec }
  | { kind: "venn"; id: string; p: Vec; moved: number }
  | { kind: "atom"; id: string; p: Vec; start: Vec; moved: number }
  | { kind: "nest"; id: string; p: Vec; moved: number }
  | { kind: "probe"; line: string; moved: number }
  | { kind: "sets"; id: string; p: Vec; moved: number }
  | { kind: "scale"; moved: number }
  | { kind: "graph"; what: GDrag; moved: number }
  /** a part of the figure, taken hold of at `start` when it had gone this far (`was`, in its own units) */
  | { kind: "fig"; id: string; start: Vec; was: Vec; moved: number }
  | { kind: "iline"; i: number; start: Vec; moved: number }
  /** the end of a tile, taken hold of at `start` when it was `was` units long */
  | { kind: "atile"; start: Vec; was: number; moved: number }
  /** a solid being turned (`at`: where the finger was last, and when it last moved) */
  | { kind: "turn"; p: Vec; at: number; v: Vec; moved: number }
  /** a person carried (or the grip of a bar), and the line turned round a pie chart */
  | { kind: "people"; what: string; p: Vec; start: Vec; moved: number }
  | { kind: "pie"; moved: number }
  /** tracing paper, a pin or a mirror on the plane (moves.ts), or the way along the lines of a diagram (routes.ts) */
  | { kind: "moves"; what: "pin" | "mirror" | "tool" | "road"; moved: number }
  | { kind: "none"; moved: number }

export interface Lab {
  key: string; tex: string; col: string; at: Vec; size: number; op: number; pulse?: boolean; words?: boolean; /** words with $maths$ in them */ phrase?: boolean; enter?: Vec; fade?: number; ease?: number; exact?: boolean
  /** what it sits beside: it follows that exactly, and glides round it when it moves to another side (never hops) */
  rel?: Vec
  /** when it goes it fades out where it was (never gone in one frame) */
  ghost?: boolean
  /** it starts at `at` ("left") or ends there, not centred on it */
  edge?: "left" | "right"
}

export interface Scene {
  w: number
  h: number
  time: number
  beatStart: number

  tiles: Tiles | null
  grid: NumGrid | null
  trees: Trees | null
  venn: Venn | null
  hops: Hops | null
  bars: Bars | null
  area: Area | null
  dots: Dots | null
  cubes: Cubes | null
  ptable: PTable | null
  lists: Lists | null
  squares: Squares | null
  ladder: Ladder | null
  strip: Strip | null
  nest: Nest | null
  xgrid: XGrid | null
  rods: Rods | null
  rect: RectP | null
  mbar: MBars | null
  years: Years | null
  dline: DLine | null
  sets: Sets | null
  scale: Scale | null
  tbl: Tbl | null
  packs: Packs | null
  dcol: DCol | null
  atiles: ATiles | null
  abox: ABox | null
  iline: ILine | null
  fmach: FMach | null
  curve: Curve | null
  onCurveTap: ((S: Scene, x: number) => void) | null
  /** a graph drawn as on the exam paper (graph.ts) */
  graph: Graph | null
  fig: Fig | null
  geo: Geo | null
  people: People | null
  /** shapes, tracing paper, mirrors and vectors on the coordinate plane (moves.ts) */
  moves: Moves | null
  dtable: DTable | null
  pie: Pie | null
  onGraph: ((S: Scene, hit: GHit) => void) | null
  /** a graph's handle, ruler or trace moved (done: let go) */
  onGraphDrag: ((S: Scene, what: GDrag, v: number, done: boolean) => void) | null
  /** a point of the graph was dragged to (x, y) (done: let go) */
  onPtDrag: ((S: Scene, id: string, x: number, y: number, done: boolean) => void) | null
  /** a part of the figure was dragged and let go (`fits`: where it goes) */
  onFigDrop: ((S: Scene, id: string, fits: boolean) => void) | null
  seq: Seq | null
  onSeqTap: ((S: Scene, row: string, i: number) => void) | null
  onILineTap: ((S: Scene, t: { v: number; x: number }) => void) | null
  /** a circle was dragged to another number */
  onILineDrag: ((S: Scene) => void) | null
  /** a tile's end dragged to a new length, and let go */
  onPull: ((S: Scene, v: number, done: boolean) => void) | null
  onFmTap: ((S: Scene, id: string) => void) | null
  /** arcs over the working from one piece to others (expanding: the outside term to each inside term) */
  claws: { from: string; to: string; col: string; t0: number }[]
  /** an algebra answer's lines the student wrote that were right but not finished (the next line finishes them) */
  algLines: string[]
  /** a point on the scale tapped; the level let go (or moved, while held) */
  onScalePt: ((S: Scene, id: string) => void) | null
  onScaleLevel: ((S: Scene, v: number, ended: boolean) => void) | null
  /** an algebra tile tapped */
  onTileTap: ((S: Scene, id: string) => void) | null
  /** a row of the decimal column tapped */
  onDRowTap: ((S: Scene, id: string) => void) | null
  /** a region of the Venn board tapped (its mask), an element tapped, an element dropped (in a region, or off the rectangle: null) */
  onRegionTap: ((S: Scene, m: number) => void) | null
  onSetItemTap: ((S: Scene, id: string) => void) | null
  onSetDrop: ((S: Scene, id: string, m: number | null) => void) | null
  /** a piece of the year chart tapped (column id, piece) */
  onYearTap: ((S: Scene, col: string, j: number) => void) | null
  /** a block of the block bars tapped */
  onBlockTap: ((S: Scene, row: string, i: number) => void) | null
  /** the probe moved (line id, value) */
  onProbe: ((S: Scene, line: string, v: number) => void) | null
  /** a dashed upright line in the working just after one piece (where a number is cut when rounding) */
  cut: { after: string; t0: number; col: string } | null
  /** small hops over pieces of the working (the point moving one place a hop), each counted */
  overArcs: { over: string; t0: number; col: string; dir: 1 | -1; label?: string }[]
  /** two pictures side by side on a wide screen (else one over the other) */
  beside: boolean | number
  /** room kept for the keypad and the working, so the picture never moves when they come; `side` puts the keypad beside the working on a wide screen */
  room: { keys: boolean; eq: number; keyRows?: number; side?: boolean; /** with side: the working goes in the keypad's column, over it */ col?: boolean; /** on a phone: the working stands beside the picture, in this many px on the right, not under it (a column vector is tall and narrow) */ aside?: number }
  tags: Tag[]
  links: Link[]
  /** a card of numbered steps (or rules), in the middle of the board; `lit` lights one line */
  card: { lines: string[]; lit: number | null; numbered: boolean; /** a line about this student, under the steps */ foot?: string; /** the end of a check: a tick beside each line that was right first time */ marks?: boolean[] } | null
  /** kept from beat to beat: what the student made (their factor trees) */
  saved: Record<string, unknown>
  /** the beat's phrase, when the lesson tells the board (a long one pushes the board down so nothing sits under it) */
  sayNow?: string
  /** this question's own hints (its Show me how), said one by one after wrong answers that nothing else explains */
  hints?: { say: string; show?: unknown }[]
  /** the pieces a hint lit, until the next key */
  hintLit?: string[]
  /** what this beat has said already: the board keeps room for the longest, so a picture doesn't change its size each time the teacher says something */
  sayPast?: string[]
  /** Units 2 and 3: every number question gets the full pad, so its keys never give away a sign, a decimal or a division */
  fullPad?: boolean
  /** an exam question, as on the paper, kept on the board while it is worked */
  question: Question | null
  /** the last question shown (so the same question does not slide in again between its steps) */
  qLast: Question | null
  /** boxes round pieces of the working: a pair, a three; a dashed one still waits for a partner */
  boxes: { ids: string[]; col: string; dashed?: boolean; t0: number; /** room either side, in em (0.22) */ pad?: number; /** it breathes: it is there to be tapped */ pulse?: boolean }[]
  /** the rings and arrows over the working as they are drawn now, and those taken off, which fade where they stood */
  marks: Mark[]
  gone: (Mark & { t: number })[]
  /** drawn places of the board's parts (eased toward the layout) */
  dl: Record<string, number>
  /** a picture that had the keypad's room is still on its way out of it: what comes in there waits for it */
  wait?: boolean

  eq: EqBoard
  eqFn: ((S: Scene) => ENode | null) | null
  /** pieces of the working that breathe (a Show me how step lights the part it talks about) */
  eqLit: string[]
  eqRoom: Spring
  choice: { options: string[]; answer: number; picked: number | null; state: "idle" | "wrong" | "right" | "guessed"; wrongAt: number; guess?: boolean; onPick?: (S: Scene, k: number, right: boolean) => void } | null
  /** a comment the student is writing, over the words for its gaps (sentence.ts) */
  sent: Sent | null
  input: NumInput | null
  keyHint: string[]

  atomTaps: string[] | null
  onAtomTap: ((S: Scene, id: string) => void) | null
  /** the right pieces to tap, and the right place on a number line (for the tests) */
  atomWant: string[] | null
  lineWant: { line: string; v: number } | null
  /** pieces of the working that can be carried; where one was let go */
  dragAtoms: string[]
  /** the = a piece is carried across (its id in the working) */
  crossEq: string
  dragTex: Record<string, string>
  /** the piece each carried one is let go on, when it isn't carried over an = */
  dropOn: Record<string, string>
  onAtomDrop: ((S: Scene, id: string, at: Vec) => void) | null
  onTiles: ((S: Scene, rows: number, ended: boolean) => void) | null
  onCellTap: ((S: Scene, v: number) => void) | null
  onNodeTap: ((S: Scene, id: string) => void) | null
  onVennDrop: ((S: Scene, id: string, to: VRegion | null) => void) | null
  onLineTap: ((S: Scene, line: string, v: number) => void) | null
  onPartTap: ((S: Scene, bar: string, part: number) => void) | null
  onBarTap: ((S: Scene, bar: string) => void) | null
  onListTap: ((S: Scene, row: string, n: number) => void) | null
  /** a cell of the powers table tapped (row index, column) */
  onPCellTap: ((S: Scene, r: number, k: number) => void) | null
  onStripTap: ((S: Scene, id: string) => void) | null
  onNestDrop: ((S: Scene, id: string, to: NRegion | null) => void) | null
  /** a cell of the bracket grid tapped ("r-c") */
  onXCellTap: ((S: Scene, id: string) => void) | null

  acts: Act[]
  act: { a: Act; t0: number } | null
  tick: ((S: Scene) => void) | null
  timers: { at: number; fn: (S: Scene) => void }[]
  vis: Record<VisKey, Spring>
  labs: Lab[]
  labD: Record<string, Vec>
  labBorn: Record<string, number>
  /** a label's offset from what it sits beside, eased (see Lab.rel) */
  labO: Record<string, Vec>
  /** lines of a graph the student tapped, the one under the mouse, and the colour each one last glowed in */
  linePicks: LinePick[]
  lineHover: { line: string; seg: number } | null
  glowCol: Record<string, string>
  /** labels that went, fading out where they were: the label as last drawn, and when it went */
  labGone: Record<string, { lab: Lab; t: number }>
  walkTex: string | null
  /** what the step of Show me how on the board says */
  walkSay?: string | null
  drag: Drag | null
  touch: boolean
  got: Set<string>
  vals: Record<string, number>
  /** kept from beat to beat (what the student chose) */
  mem: Record<string, number>
  touched: string | null
  flashGood: number
  note: { text: string; until: number; tone: "wrong" | "calm" } | null
  typedAt?: number
  /** lines of the student's own under a question (the open board: openboard.ts), and pictures that stay up beside them */
  page: Page | null
  keepUp?: VisKey[]
  /** what the teacher says now, in place of the beat's phrase */
  voice: { text: string; key: string } | null
}

export function createScene(): Scene {
  const vis = {} as Record<VisKey, Spring>
  for (const k of VIS_KEYS) vis[k] = spring()
  return {
    w: 0, h: 0, time: 0, beatStart: 0,
    moves: null, tiles: null, grid: null, trees: null, venn: null, hops: null, bars: null, area: null, dots: null, cubes: null, ptable: null, lists: null, squares: null, ladder: null, strip: null, nest: null, xgrid: null, rods: null, rect: null, mbar: null, years: null, dline: null, sets: null, scale: null, tbl: null, packs: null, dcol: null, atiles: null, abox: null, iline: null, fmach: null, curve: null, onCurveTap: null, graph: null, fig: null, geo: null, people: null, dtable: null, pie: null, onGraph: null, onGraphDrag: null, onPtDrag: null, onFigDrop: null, seq: null, onSeqTap: null, onILineTap: null, onILineDrag: null, onPull: null, onFmTap: null, claws: [], algLines: [], onScalePt: null, onScaleLevel: null, onDRowTap: null, onTileTap: null, onRegionTap: null, onSetItemTap: null, onSetDrop: null, onYearTap: null, onBlockTap: null, onProbe: null, cut: null, overArcs: [], onXCellTap: null,
    beside: false, room: { keys: false, eq: 0 }, tags: [], links: [], card: null, saved: {}, question: null, qLast: null, boxes: [], marks: [], gone: [], dl: {},
    eq: createBoard(), eqFn: null, eqLit: [], eqRoom: spring(), choice: null, sent: null, input: null, keyHint: [],
    atomTaps: null, onAtomTap: null, atomWant: null, lineWant: null, dragAtoms: [], crossEq: "eq", dragTex: {}, dropOn: {}, onAtomDrop: null,
    onTiles: null, onCellTap: null, onNodeTap: null, onVennDrop: null, onLineTap: null, onPartTap: null, onBarTap: null, onListTap: null, onPCellTap: null, onStripTap: null, onNestDrop: null,
    acts: [], act: null, tick: null, timers: [], vis, labs: [], labD: {}, labBorn: {}, labO: {}, labGone: {}, linePicks: [], lineHover: null, glowCol: {}, walkTex: null,
    drag: null, touch: false, got: new Set(), vals: {}, mem: {}, touched: null, flashGood: 0, note: null, page: null, voice: null,
  }
}

// ── making the pictures ──────────────────────────────────────────────────

/** Squares in rows. One already there keeps its squares where they are drawn, so they flow to the new rows. */
export function tiles(S: Scene, n: number, rows: number, o: Partial<Pick<Tiles, "maxRows" | "minRows" | "col" | "drag" | "sides" | "anchor" | "pulse" | "rowLit" | "tint" | "blocks" | "split" | "sideTex" | "splitTex" | "cap">> & { appear?: boolean } = {}): Tiles {
  const old = S.tiles && S.tiles.vis.v > 0.01 && S.tiles.n === n ? S.tiles : null
  const T: Tiles = {
    n, rows, maxRows: o.maxRows ?? rows, minRows: o.minRows ?? Math.min(rows, o.maxRows ?? rows), col: o.col ?? BLUE, atD: old ? old.atD : Array(n).fill(null), drag: !!o.drag,
    edge: old ? old.edge : spring(), sides: o.sides ?? false, pulse: o.pulse ?? null, turn: spring(), anchor: o.anchor ?? "mid",
    appear: o.appear ? S.time + 0.3 : old ? old.appear : -99, rowLit: o.rowLit ?? null, tint: o.tint ?? null, blocks: o.blocks ?? [], split: o.split ?? null, splitTex: o.splitTex ?? null, cap: o.cap ?? null, sideTex: o.sideTex ?? null, vis: old ? old.vis : spring(),
  }
  T.vis.t = 1
  S.tiles = T
  return T
}

export function grid(S: Scene, o: Partial<Pick<NumGrid, "from" | "to" | "cols" | "tap" | "pulse">> = {}): NumGrid {
  const old = S.grid && S.grid.vis.v > 0.01 ? S.grid : null
  const G: NumGrid = { from: o.from ?? 1, to: o.to ?? 50, cols: o.cols ?? 10, cross: {}, ring: {}, lit: {}, pulse: o.pulse ?? [], tap: !!o.tap, vis: old ? old.vis : spring() }
  G.vis.t = 1
  S.grid = G
  return G
}

/** Factor trees, empty: add roots with `treeRoot`. */
export function trees(S: Scene): Trees {
  const old = S.trees && S.trees.vis.v > 0.01 ? S.trees : null
  const T: Trees = { roots: [], nodes: {}, sel: null, tap: false, vis: old ? old.vis : spring() }
  T.vis.t = 1
  S.trees = T
  return T
}
/** A tree's top number. `split` lists the splits already made, as [node id, left value, right value] in order; `ringed` the primes already ringed. Made "long ago", so nothing draws in. */
export function treeRoot(S: Scene, id: string, v: number, splits: [string, number, number][] = [], ringed: "all" | string[] = []) {
  const T = S.trees ?? trees(S)
  T.roots.push(id)
  T.nodes[id] = { id, v, kids: null, born: -99 }
  for (const [at, a, b] of splits) splitNode(S, at, a, b, -99)
  for (const nd of Object.values(T.nodes)) if (!nd.kids && (ringed === "all" ? isPrime(nd.v) : ringed.includes(nd.id))) nd.ring = -99
}
/** Keep the trees as the student made them, for later beats. */
export function saveTrees(S: Scene, key: string) {
  if (!S.trees) return
  S.saved[key] = JSON.parse(JSON.stringify({ roots: S.trees.roots, nodes: S.trees.nodes }))
}
/** The trees saved under `key` (all drawn already), or null. */
export function restoreTrees(S: Scene, key: string): boolean {
  const t = S.saved[key] as { roots: string[]; nodes: Record<string, TNode> } | undefined
  if (!t) return false
  const T = trees(S)
  T.roots = [...t.roots]
  for (const [id, nd] of Object.entries(t.nodes)) T.nodes[id] = { ...nd, born: -99, ring: nd.ring !== undefined ? -99 : undefined, pulse: false, col: undefined }
  return true
}
/** Split a number into two: its branches draw down from `at` (scene time). */
export function splitNode(S: Scene, id: string, a: number, b: number, at = S.time) {
  const T = S.trees
  if (!T) return
  const nd = T.nodes[id]
  if (!nd || nd.kids) return
  const l = `${id}l`, r = `${id}r`
  nd.kids = [l, r]
  T.nodes[l] = { id: l, v: a, kids: null, born: at }
  T.nodes[r] = { id: r, v: b, kids: null, born: at }
}
/** The primes at the ends of a tree, left to right. */
export function treeLeaves(T: Trees, id: string): TNode[] {
  const nd = T.nodes[id]
  if (!nd) return []
  if (!nd.kids) return [nd]
  return [...treeLeaves(T, nd.kids[0]), ...treeLeaves(T, nd.kids[1])]
}

export function venn(S: Scene, a: string, b: string, items: (Omit<VItem, "id"> & { id?: string })[]): Venn {
  const old = S.venn && S.venn.vis.v > 0.01 ? S.venn : null
  const V: Venn = { a, b, items: items.map((it, i) => ({ ...it, id: it.id ?? `v${i}` })), drag: false, lit: [], vis: old ? old.vis : spring() }
  V.vis.t = 1
  S.venn = V
  return V
}

export function hops(S: Scene, lines: Partial<HopLine>[]): Hops {
  const old = S.hops && S.hops.vis.v > 0.01 ? S.hops : null
  const H: Hops = {
    lines: lines.map((l, i) => {
      const was = old?.lines.find(x => x.id === (l.id ?? `h${i}`))
      const runs = (l.runs ?? []).map((r, j) => { const wr = was?.runs[j]; return { ...r, nD: wr && wr.from === r.from && wr.hop === r.hop ? Math.min(wr.nD, r.n) : r.nD ?? 0 } })
      return { id: l.id ?? `h${i}`, a: l.a ?? 0, b: l.b ?? 24, every: l.every ?? 1, col: l.col ?? BLUE, hop: l.hop ?? 1, n: l.n ?? 0, nD: was ? Math.min(was.nD, l.n ?? 0) : 0, marks: l.marks ?? [], tap: !!l.tap, pts: l.pts ?? [], from: l.from ?? l.a ?? 0, tick: l.tick ?? 1, nums: l.nums ?? null, numTex: l.numTex ?? {}, runs, band: l.band ?? null, name: l.name, stagger: l.stagger, probe: l.probe ? { ...l.probe, seen: l.probe.seen.length ? l.probe.seen : was?.probe?.to === l.probe.to ? was.probe.seen : [] } : null }
    }),
    joins: [], vis: old ? old.vis : spring(),
  }
  H.vis.t = 1
  S.hops = H
  return H
}

/** Fraction bars. Bars and lit stretches with the same ids glide from where they were. */
export function bars(S: Scene, list: Bar[], segs: BSeg[] = []): Bars {
  const old = S.bars && S.bars.vis.v > 0.01 ? S.bars : null
  const B: Bars = { bars: list, segs, cutD: old ? old.cutD : {}, vis: old ? old.vis : spring() }
  B.vis.t = 1
  S.bars = B
  return B
}
export const barOf = (S: Scene, id: string) => S.bars?.bars.find(b => b.id === id) ?? null

/** Rods. A rod with the same id keeps its state, so it glides to a new one. `st` sets where each rod ends (-1 lower bound, 0, 1 upper bound). */
export function rods(S: Scene, list: Rod[], o: { mode?: "end" | "stack"; st?: Record<string, number>; sway?: boolean; brace?: { tex: string; col?: string } | null; bands?: boolean } = {}): Rods {
  const old = S.rods && S.rods.vis.v > 0.01 ? S.rods : null
  const st: Record<string, Spring> = {}
  for (const r of list) { const was = old?.st[r.id]; st[r.id] = was ?? spring(o.st?.[r.id] ?? 0); st[r.id].t = o.st?.[r.id] ?? 0 }
  const keepBrace = old?.brace && o.brace && old.brace.tex === o.brace.tex ? old.brace.t0 : S.time + 0.3
  const R: Rods = {
    rods: list, mode: o.mode ?? "end", st,
    sway: o.sway ? (old?.sway ?? S.time) : null,
    brace: o.brace ? { tex: o.brace.tex, col: o.brace.col ?? CHALK, t0: keepBrace } : null,
    bands: o.bands ?? true, vis: old ? old.vis : spring(),
  }
  R.vis.t = 1
  S.rods = R
  return R
}

/** A rectangle; one already there keeps its state, so it grows or shrinks to the new one. */
export function rect(S: Scene, w: number, h: number, o: Partial<Pick<RectP, "wLo" | "wHi" | "hLo" | "hHi" | "bands" | "exact" | "grid" | "wTex" | "hTex" | "inTex" | "all" | "lit" | "col">> & { sw?: number; sh?: number; sway?: boolean } = {}): RectP {
  const old = S.rect && S.rect.vis.v > 0.01 && S.rect.w === w && S.rect.h === h ? S.rect : null
  const P: RectP = {
    w, h, wLo: o.wLo ?? w, wHi: o.wHi ?? w, hLo: o.hLo ?? h, hHi: o.hHi ?? h,
    sw: old ? old.sw : spring(o.sw ?? 0), sh: old ? old.sh : spring(o.sh ?? 0),
    sway: o.sway ? (old?.sway ?? S.time) : null,
    bands: o.bands ?? false, exact: o.exact ?? false, grid: o.grid ?? false,
    wTex: o.wTex ?? null, hTex: o.hTex ?? null, inTex: o.inTex ?? null, all: o.all ?? false, lit: o.lit ?? [], col: o.col ?? BLUE,
    vis: old ? old.vis : spring(),
  }
  P.sw.t = o.sw ?? 0
  P.sh.t = o.sh ?? 0
  P.vis.t = 1
  S.rect = P
  return P
}

/** Block bars. Rows with the same ids glide from where they were drawn; a new row grows from its left end. */
export function mbar(S: Scene, rowsIn: MRow[], o: { marks?: MMark[]; braces?: Omit<MBrace, "t0">[]; span?: number; lines?: number; tap?: boolean; want?: string[] } = {}): MBars {
  const old = S.mbar && S.mbar.vis.v > 0.01 ? S.mbar : null
  const span = o.span ?? Math.max(1, ...rowsIn.map(r => r.start + r.n * r.w))
  const braces = (o.braces ?? []).map(b => {
    const was = old?.braces.find(x => x.line === b.line && x.side === b.side && Math.abs(x.from - b.from) < 1e-6 && Math.abs(x.to - b.to) < 1e-6)
    return { ...b, t0: was ? was.t0 : S.time + 0.2 }
  })
  const M: MBars = {
    rows: rowsIn, marks: o.marks ?? [], braces, span,
    lines: o.lines ?? Math.max(1, ...rowsIn.map(r => r.line + 1)),
    tap: !!o.tap, want: o.want, cutD: old ? old.cutD : {}, vis: old ? old.vis : spring(),
  }
  M.vis.t = 1
  S.mbar = M
  return M
}
export const segOf = (S: Scene, id: string) => S.bars?.segs.find(s => s.id === id) ?? null

/** The upright scale. Points, moves and braces with the same ids keep their start time, so only new ones grow. */
export function scale(S: Scene, o: {
  a: number
  b: number
  every?: number
  tick?: number
  tube?: boolean
  level?: number | null
  /** where the liquid starts when the scale is new (default the bottom) */
  levelFrom?: number
  unit?: string
  drag?: Scale["drag"]
  pts?: (Omit<ScPt, "t0"> & { t0?: number })[]
  moves?: (Omit<ScMove, "t0" | "dur" | "col"> & { col?: string; at?: number; dur?: number })[]
  braces?: (Omit<ScBrace, "t0"> & { at?: number })[]
  lie?: boolean
  signs?: boolean
}): Scale {
  const old = S.scale && S.scale.vis.v > 0.01 ? S.scale : null
  const Sc: Scale = {
    a: o.a, b: o.b, every: o.every ?? 1, tick: o.tick ?? 1, tube: !!o.tube, level: o.level ?? null, unit: o.unit,
    drag: o.drag ?? null, tap: false, lie: !!o.lie, signs: o.signs,
    pts: (o.pts ?? []).map(q => ({ ...q, t0: q.t0 ?? old?.pts.find(x => x.id === q.id && Math.abs(x.v - q.v) < 1e-9)?.t0 ?? S.time + 0.2 })),
    moves: (o.moves ?? []).map(m => {
      const was = old?.moves.find(x => x.id === m.id && x.from === m.from && x.to === m.to)
      return { id: m.id, from: m.from, to: m.to, col: m.col ?? zoneCol(m.from, m.to), tex: m.tex, carry: m.carry, arc: m.arc, lane: m.lane, t0: was ? was.t0 : S.time + (m.at ?? 0.3), dur: m.dur ?? moveDur(m.from, m.to) }
    }),
    braces: (o.braces ?? []).map(b => ({ id: b.id, lo: b.lo, hi: b.hi, tex: b.tex, col: b.col, lane: b.lane, pulse: b.pulse, t0: old?.braces.find(x => x.id === b.id && x.lo === b.lo && x.hi === b.hi)?.t0 ?? S.time + (b.at ?? 0.3) })),
    vis: old ? old.vis : spring(),
  }
  if (!old) { delete S.dl.sca; delete S.dl.scb; delete S.dl.sct; S.dl.sclv = o.levelFrom ?? o.a }
  Sc.vis.t = 1
  S.scale = Sc
  return Sc
}
/** Moves one after another: from the first value through each next one, each starting as the last one ends. */
export function chain(vals: number[], o: { id?: string; at?: number; carry?: boolean; texs?: (string | undefined)[]; cols?: (string | undefined)[]; gap?: number } = {}): (Omit<ScMove, "t0" | "dur" | "col"> & { col?: string; at: number })[] {
  const out: (Omit<ScMove, "t0" | "dur" | "col"> & { col?: string; at: number })[] = []
  let at = o.at ?? 0.4
  for (let i = 0; i + 1 < vals.length; i++) {
    out.push({ id: `${o.id ?? "m"}${i}`, from: vals[i], to: vals[i + 1], at, carry: o.carry, tex: o.texs?.[i], col: o.cols?.[i] })
    at += moveDur(vals[i], vals[i + 1]) + (o.gap ?? 0.5)
  }
  return out
}
/** When a chain of moves ends (seconds from now). */
export const chainEnd = (vals: number[], at = 0.4, gap = 0.5) => vals.slice(1).reduce((t, v, i) => t + moveDur(vals[i], v) + gap, at) - gap

/** A pattern table. Rows and arcs with the same ids keep their start time. */
export function tbl(S: Scene, rows: (Omit<TRow, "t0"> & { t0?: number; at?: number })[], arcs: (Omit<TArc, "t0" | "col"> & { col?: string; at?: number })[] = []): Tbl {
  const old = S.tbl && S.tbl.vis.v > 0.01 ? S.tbl : null
  const T: Tbl = {
    rows: rows.map(r => ({ ...r, t0: r.t0 ?? old?.rows.find(x => x.id === r.id && x.r === r.r)?.t0 ?? old?.rows.find(x => x.id === r.id)?.t0 ?? S.time + (r.at ?? 0.2) })),
    arcs: arcs.map(a => ({ from: a.from, to: a.to, tex: a.tex, col: a.col ?? YELLOW, t0: old?.arcs.find(x => x.from === a.from && x.to === a.to)?.t0 ?? S.time + (a.at ?? 0.3) })),
    vis: old ? old.vis : spring(),
  }
  T.vis.t = 1
  S.tbl = T
  return T
}

/** Sweets on their own and in packs. */
export function packs(S: Scene, o: { loose: number; packs: number; per: number; extra?: number; lit?: Packs["lit"]; looseTex?: string; packsTex?: string }): Packs {
  const old = S.packs && S.packs.vis.v > 0.01 ? S.packs : null
  const P: Packs = { loose: o.loose, packs: o.packs, per: o.per, extra: o.extra ?? 0, lit: o.lit ?? null, looseTex: o.looseTex, packsTex: o.packsTex, t0: old ? old.t0 : S.time, vis: old ? old.vis : spring() }
  P.vis.t = 1
  S.packs = P
  return P
}

/** A column of decimals. Rows with the same ids glide; padding zeros fade in (from `padT0`). */
export function dcol(S: Scene, rows: (Omit<DRow, "t0"> & { t0?: number; at?: number })[], o: { pad?: number; lit?: number | null; sorted?: boolean } = {}): DCol {
  const old = S.dcol && S.dcol.vis.v > 0.01 ? S.dcol : null
  const pad = o.pad ?? 0
  const D: DCol = {
    rows: rows.map(r => ({ ...r, t0: r.t0 ?? old?.rows.find(x => x.id === r.id)?.t0 ?? S.time + (r.at ?? 0.2) })),
    pad, padT0: old && old.pad === pad ? old.padT0 : S.time + 0.3, lit: o.lit ?? null, tap: false, sorted: !!o.sorted, vis: old ? old.vis : spring(),
  }
  D.vis.t = 1
  S.dcol = D
  return D
}

/** Algebra tiles. Tiles with the same ids glide from where they were; new ones fade in (from t0), and ones that are not there any more fade out. */
export function atiles(S: Scene, tiles: (Omit<ATile, "t0"> & { t0?: number; at?: number })[], o: { balance?: Balance; pull?: ATiles["pull"]; fit?: ATiles["fit"]; block?: boolean } = {}): ATiles {
  const old = S.atiles && S.atiles.vis.v > 0.01 ? S.atiles : null, stay = new Set(tiles.map(t => t.id))
  // (one that was lifted off, or met its pair, has gone already)
  const leave = !old ? [] : old.tiles.filter(t => !stay.has(t.id) && !t.meet && t.off === undefined && S.dl[`ta:${t.id}x`] !== undefined && tileShow(S, t) > 0.3)
  const T: ATiles = {
    gone: [...(old?.gone.filter(q => S.time - q.t0 < TILE_OUT) ?? []), ...leave.map((t): ATGone => ({ t, at: [S.dl[`ta:${t.id}x`], S.dl[`ta:${t.id}y`]], u: S.dl.tu ?? 26, size: tileSize(S, t), t0: S.time }))],
    tiles: tiles.map(t => ({ ...t, t0: t.t0 ?? old?.tiles.find(x => x.id === t.id)?.t0 ?? S.time + (t.at ?? 0.2) })),
    balance: o.balance ?? null, tap: false, pull: o.pull, fit: o.fit, block: o.block, vis: old ? old.vis : spring(),
  }
  T.vis.t = 1
  S.atiles = T
  return T
}
/** n tiles of a kind, ids `${p}0`.. */
export const tileRun = (p: string, k: ATile["k"], n: number, o: Partial<Omit<ATile, "id" | "k" | "t0">> & { at?: number; step?: number } = {}) =>
  Array.from({ length: n }, (_, i) => ({ id: `${p}${i}`, k, ...o, at: o.at !== undefined ? o.at + i * (o.step ?? 0) : undefined }))

/** The inequality number line. Rays, points and circles that stay keep their start, so only new ones grow in. */
export function iline(S: Scene, o: { a: number; b: number; rays?: Omit<IRay, "t0">[]; pts?: Omit<IPt, "t0">[]; picks?: number[]; rings?: number[]; ends?: { v: number; filled: boolean }[]; dir?: -1 | 0 | 1; col?: string; v?: string; at?: number }): ILine {
  const old = S.iline && S.iline.vis.v > 0.01 ? S.iline : null
  if (!old) { delete S.dl.ila; delete S.dl.ilb }
  const at = S.time + (o.at ?? 0.3)
  const I: ILine = {
    a: o.a, b: o.b,
    rays: (o.rays ?? []).map(r => {
      const p = old?.rays.find(q => q.id === r.id), same = p && p.lo === r.lo && p.hi === r.hi
      return { ...r, t0: same ? p.t0 : at, capT: r.capT ?? (same ? (p.loIn !== r.loIn || p.hiIn !== r.hiIn ? S.time + 0.2 : p.capT) : undefined) }
    }),
    pts: (o.pts ?? []).map(q => ({ ...q, t0: old?.pts.find(w => w.id === q.id)?.t0 ?? at })),
    picks: o.picks ?? [],
    rings: o.rings ?? [],
    pickT: Object.fromEntries((o.picks ?? []).map(v => [v, old?.pickT[v] ?? S.time])),
    ends: (o.ends ?? []).map(e => { const p = old?.ends.find(w => w.v === e.v); return { ...e, t0: p?.t0 ?? at, fillT: p && p.filled !== e.filled ? S.time : p?.fillT } }),
    dir: o.dir ?? 0, dirT0: old && old.dir === (o.dir ?? 0) ? old.dirT0 : S.time,
    col: o.col ?? BLUE, tap: null, gone: old?.gone.filter(q => S.time - q.t0 < 0.5) ?? [], v: o.v ?? "x",
    vis: old ? old.vis : spring(),
  }
  I.vis.t = 1
  // what the line had and has no more fades
  if (old) {
    const rays = old.rays.filter(r => !I.rays.some(q => q.id === r.id && q.lo === r.lo && q.hi === r.hi)), picks = old.picks.filter(v => !I.picks.includes(v)), ends = old.ends.filter(e => !I.ends.some(q => q.v === e.v)), pts = old.pts.filter(p => p.dot !== false && !I.pts.some(q => q.id === p.id))
    if (rays.length || picks.length || ends.length || pts.length) I.gone.push({ rays, picks, ends, pts, dir: ends.length === 1 && old.ends.length === 1 ? old.dir : 0, col: old.col, t0: S.time })
  }
  S.iline = I
  return I
}
/** A graph of y = ax² + bx + c; the same curve already up is not drawn again. */
export function curve(S: Scene, o: { a: number; b: number; c: number; x0: number; x1: number; y0: number; y1: number; col?: string; pts?: (Omit<CPt, "t0"> & { at?: number })[]; label?: string; axisLit?: boolean; at?: number }): Curve {
  const old = S.curve && S.curve.vis.v > 0.01 ? S.curve : null
  const same = !!old && old.a === o.a && old.b === o.b && old.c === o.c && old.x0 === o.x0 && old.x1 === o.x1
  const C: Curve = {
    a: o.a, b: o.b, c: o.c, x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1,
    t0: same ? old!.t0 : S.time + (o.at ?? 0.4),
    col: o.col ?? BLUE,
    pts: (o.pts ?? []).map(q => ({ ...q, t0: old?.pts.find(w => w.id === q.id)?.t0 ?? S.time + (q.at ?? 0.3) })),
    axisLit: !!o.axisLit, label: o.label, tap: false,
    vis: old ? old.vis : spring(),
  }
  C.vis.t = 1
  S.curve = C
  return C
}
/** A function machine (top row, left to right) and its undo row (under it). */
export function fmach(S: Scene, top: Omit<FBox, "t0">[], bot: (Omit<FBox, "t0"> | null)[] = [], o: { at?: number; step?: number } = {}): FMach {
  const old = S.fmach && S.fmach.vis.v > 0.01 ? S.fmach : null
  const born = (b: Omit<FBox, "t0">, i: number) => old?.top.find(x => x?.id === b.id)?.t0 ?? old?.bot.find(x => x?.id === b.id)?.t0 ?? S.time + (o.at ?? 0.3) + i * (o.step ?? 0)
  const seen = (b: Omit<FBox, "t0">, row: (FBox | null)[] = []) => { const o1 = row.find(x => x && fmPlace(x.id) === fmPlace(b.id)); return o1 ? o1.p0 ?? o1.t0 : undefined }
  const F: FMach = { top: top.map((b, i) => ({ ...b, t0: born(b, i), p0: seen(b, old?.top) })), bot: bot.map((b, i) => (b ? { ...b, t0: born(b, i), p0: seen(b, old?.bot) } : null)), tap: false, vis: old ? old.vis : spring() }
  F.vis.t = 1
  // an undo row there was, and is no more, fades
  if (old?.bot.some(b => b) && !F.bot.some(b => b)) F.gone = { bot: old.bot, t0: S.time }
  else if (old?.gone && !F.bot.some(b => b)) F.gone = old.gone
  S.fmach = F
  return F
}

/** The area box. Its cells fade in as they are written. */
export function abox(S: Scene, cols: ABCol[], rows: ABCol[], cells: (string | null)[][], o: { lit?: string[]; even?: boolean } = {}): ABox {
  const old = S.abox && S.abox.vis.v > 0.01 ? S.abox : null
  const A: ABox = { cols, rows, cells, lit: o.lit ?? [], even: !!o.even, t0: old ? old.t0 : S.time, vis: old ? old.vis : spring() }
  A.vis.t = 1
  S.abox = A
  return A
}

/** A Venn board. Shading and layers that stay the same keep their start time, so only new ones fade in. */
export function vset(S: Scene, defs: SDef[], o: {
  shape?: Sets["shape"]
  xi?: boolean
  items?: SItem[]
  counts?: Record<number, string>
  dots?: Record<number, number>
  shade?: number[]
  layers?: { masks: number[]; col: string; t0?: number }[]
  lit?: string[]
  steady?: boolean
  people?: boolean
  numbers?: boolean
  only?: number[]
} = {}): Sets {
  const old = S.sets && S.sets.vis.v > 0.01 ? S.sets : null
  const V: Sets = {
    defs, shape: o.shape ?? (defs.length === 1 ? "one" : defs.length === 3 ? "three" : "two"), xi: o.xi ?? true,
    items: o.items ?? [], counts: o.counts ?? {}, dots: o.dots ?? {},
    shade: (o.shade ?? []).map(m => ({ m, t0: old?.shade.find(x => x.m === m)?.t0 ?? S.time + 0.2 })),
    layers: (o.layers ?? []).map((l, i) => ({ ...l, t0: l.t0 ?? (old?.layers[i] && old.layers[i].col === l.col && old.layers[i].masks.join() === l.masks.join() ? old.layers[i].t0 : S.time + 0.3) })),
    fading: [...(old?.fading.filter(x => S.time - x.t1 < 0.6) ?? []), ...(old?.shade.map(x => ({ m: x.m, t1: S.time })) ?? [])].filter((x, i, all) => !o.shade?.includes(x.m) && all.findIndex(y => y.m === x.m) === i),
    lit: o.lit ?? [], steady: o.steady ?? false, people: o.people ?? false, numbers: o.numbers ?? false, only: o.only ?? null,
    pick: old?.people && old.pick && o.people ? { ...old.pick, t1: old.pick.t1 ?? S.time } : null,
    tapRegions: false, tapItems: false, drag: false,
    vis: old ? old.vis : spring(),
  }
  V.vis.t = 1
  S.sets = V
  return V
}

/** A double number line. Pairs and arrows keep their start time while they stay the same, so only new ones draw in. */
export function dline(S: Scene, o: {
  aName: string
  bName: string
  bMax: number
  pairs: { id: string; b: number; aTex: string; bTex: string; col?: string; ask?: "a" | "b"; pulse?: boolean; t0?: number }[]
  hops?: { from: string; to: string; tex: string; col?: string; t0?: number }[]
  aCol?: string
  bCol?: string
  even?: boolean
}): DLine {
  const old = S.dline && S.dline.vis.v > 0.01 ? S.dline : null
  const D: DLine = {
    aName: o.aName, bName: o.bName, aCol: o.aCol ?? BLUE, bCol: o.bCol ?? PINK, bMax: o.bMax, even: !!o.even,
    pairs: o.pairs.map(p => ({ ...p, t0: p.t0 ?? (old?.pairs.find(x => x.id === p.id && Math.abs(x.b - p.b) < 1e-9)?.t0 ?? S.time + 0.2) })),
    hops: (o.hops ?? []).map(h => ({ from: h.from, to: h.to, tex: h.tex, col: h.col ?? YELLOW, t0: h.t0 ?? (old?.hops.find(x => x.from === h.from && x.to === h.to && x.tex === h.tex)?.t0 ?? S.time + 0.4) })),
    vis: old ? old.vis : spring(),
  }
  D.vis.t = 1
  S.dline = D
  return D
}

/** The height of a column, ghosts included. */
export const yTop = (c: YCol) => c.segs.reduce((t, g) => t + g.v, 0)
/** A year chart. Columns with the same ids glide; a new one rises from the floor, or starts as a copy of `from`. Arrows, brackets and the target keep their start time while they stay the same. */
export function years(S: Scene, cols: YCol[], o: {
  slots?: number
  arrows?: { from: string; to: string; tex: string; col?: string; t0?: number }[]
  braces?: { col: string; lo: number; hi: number; tex: string; c?: string; t0?: number }[]
  target?: { v: number; tex: string; col?: string } | null
  lo?: number
  hi?: number
} = {}): Years {
  const old = S.years && S.years.vis.v > 0.01 ? S.years : null
  const arrows = (o.arrows ?? []).map(a => {
    const was = old?.arrows.find(x => x.from === a.from && x.to === a.to && x.tex === a.tex)
    return { from: a.from, to: a.to, tex: a.tex, col: a.col ?? YELLOW, t0: a.t0 ?? (was ? was.t0 : S.time + 0.2) }
  })
  const braces = (o.braces ?? []).map(b => {
    const was = old?.braces.find(x => x.col === b.col && x.lo === b.lo && x.hi === b.hi && x.tex === b.tex)
    return { col: b.col, lo: b.lo, hi: b.hi, tex: b.tex, c: b.c ?? CHALK, t0: b.t0 ?? (was ? was.t0 : S.time + 0.2) }
  })
  const target = o.target ? { v: o.target.v, tex: o.target.tex, col: o.target.col ?? PINK, t0: old?.target && old.target.v === o.target.v ? old.target.t0 : S.time + 0.2 } : null
  const Y: Years = {
    cols, slots: Math.max(o.slots ?? cols.length, cols.length), arrows, braces, target,
    lo: o.lo ?? 0, hi: o.hi ?? Math.max(1, ...cols.map(yTop), target?.v ?? 0) * 1.08,
    tap: false, lit: [],
    vis: old ? old.vis : spring(),
  }
  Y.vis.t = 1
  S.years = Y
  return Y
}

export function area(S: Scene, cols: number, rows: number, o: Partial<Pick<Area, "blue" | "pink" | "topLab" | "sideLab" | "pulse">> & { cut?: boolean; on?: boolean; over?: boolean } = {}): Area {
  const old = S.area && S.area.vis.v > 0.01 ? S.area : null
  const sp = (v: boolean, was?: Spring) => { const s = was ? { ...was } : spring(v ? 1 : 0); s.t = v ? 1 : 0; return s }
  const A: Area = {
    cols, rows, blue: o.blue ?? 0, pink: o.pink ?? 0,
    colsCut: sp(o.cut ?? true, old?.colsCut), rowsCut: sp(o.cut ?? true, old?.rowsCut),
    blueOn: sp(o.on ?? true, old?.blueOn), pinkOn: sp(o.on ?? true, old?.pinkOn), over: sp(!!o.over, old?.over),
    pulse: o.pulse ?? null, topLab: o.topLab, sideLab: o.sideLab, vis: old ? old.vis : spring(),
  }
  A.vis.t = 1
  S.area = A
  return A
}

export function dots(S: Scene, n: number, groups: number, o: { lit?: number; gathered?: boolean } = {}): Dots {
  const old = S.dots && S.dots.vis.v > 0.01 && S.dots.n === n ? S.dots : null
  const D: Dots = { n, groups, lit: o.lit ?? 0, gather: old ? old.gather : spring(o.gathered ? 1 : 0), vis: old ? old.vis : spring() }
  if (o.gathered !== undefined) D.gather.t = o.gathered ? 1 : 0
  D.vis.t = 1
  S.dots = D
  return D
}

export function cubes(S: Scene, side: number, shown: number, o: { labs?: boolean; rate?: number; big?: boolean } = {}): Cubes {
  const old = S.cubes && S.cubes.vis.v > 0.01 && S.cubes.side === side ? S.cubes : null
  const C: Cubes = { side, shown, shownD: old ? old.shownD : shown, labs: !!o.labs, rate: o.rate ?? 6, big: !!o.big, vis: old ? old.vis : spring() }
  C.vis.t = 1
  S.cubes = C
  return C
}

export function lists(S: Scene, rowsIn: NumList[], o: { tap?: boolean } = {}): Lists {
  const old = S.lists && S.lists.vis.v > 0.01 ? S.lists : null
  const Ls: Lists = { rows: rowsIn, ring: {}, pulse: [], tap: !!o.tap, vis: old ? old.vis : spring() }
  Ls.vis.t = 1
  S.lists = Ls
  return Ls
}

export function ptable(S: Scene, primes: number[], rowsIn: PTable["rows"], res: PTable["res"] = null): PTable {
  const old = S.ptable && S.ptable.vis.v > 0.01 ? S.ptable : null
  const P: PTable = { primes, rows: rowsIn, res, rings: [], litCol: null, vis: old ? old.vis : spring() }
  P.vis.t = 1
  S.ptable = P
  return P
}

export function squares(S: Scene, items: SqItem[]): Squares {
  const old = S.squares && S.squares.vis.v > 0.01 ? S.squares : null
  const Q: Squares = { items, vis: old ? old.vis : spring() }
  Q.vis.t = 1
  S.squares = Q
  return Q
}

export function ladder(S: Scene, cols: LCol[], o: { shown?: number; arrow?: string; topArrow?: string; lit?: number | null } = {}): Ladder {
  const old = S.ladder && S.ladder.vis.v > 0.01 ? S.ladder : null
  const shown = o.shown ?? cols.length
  const Ld: Ladder = { cols, shown, shownD: old ? Math.min(old.shownD, shown) : shown, arrow: o.arrow ?? "\\div 2", topArrow: o.topArrow, lit: o.lit ?? null, vis: old ? old.vis : spring() }
  Ld.vis.t = 1
  S.ladder = Ld
  return Ld
}

export function strip(S: Scene, items: StripItem[], o: { tap?: boolean } = {}): Strip {
  const old = S.strip && S.strip.vis.v > 0.01 ? S.strip : null
  const St: Strip = { items, ring: {}, pulse: [], tap: !!o.tap, vis: old ? old.vis : spring() }
  St.vis.t = 1
  S.strip = St
  return St
}

export function nest(S: Scene, items: NestItem[], o: { show?: NRegion[] } = {}): Nest {
  const old = S.nest && S.nest.vis.v > 0.01 ? S.nest : null
  const Ns: Nest = { items, drag: false, lit: [], show: o.show ?? ["N", "Z", "Q", "I"], vis: old ? old.vis : spring() }
  Ns.vis.t = 1
  S.nest = Ns
  return Ns
}

// ── numbers ──────────────────────────────────────────────────────────────

/** A grid for multiplying out two brackets, its cells empty (fill them with `xFill`). */
export function xgrid(S: Scene, across: string[], down: string[], o: { cells?: (string | null)[][]; struck?: string[] } = {}): XGrid {
  const old = S.xgrid && S.xgrid.vis.v > 0.01 && S.xgrid.across.join() === across.join() && S.xgrid.down.join() === down.join() ? S.xgrid : null
  const cells = o.cells ?? down.map(() => across.map(() => null))
  const born: Record<string, number> = {}
  cells.forEach((rw, r) => rw.forEach((cl, c) => { if (cl !== null) born[`${r}-${c}`] = old?.born[`${r}-${c}`] ?? -99 }))
  const struck: Record<string, number> = {}
  for (const id of o.struck ?? []) struck[id] = old?.struck[id] ?? -99
  const X: XGrid = { across, down, cells, born, lit: [], struck, tap: false, vis: old ? old.vis : spring() }
  X.vis.t = 1
  S.xgrid = X
  return X
}
/** Write a product in a cell of the grid (it fades in). */
export function xFill(S: Scene, r: number, c: number, tex: string) {
  const X = S.xgrid
  if (!X) return
  X.cells[r][c] = tex
  X.born[`${r}-${c}`] = S.time
}

/** A number written with its digits in threes, as on the papers: 35 690, 0.002 035 61. */
export function groupNum(v: number | string): string {
  const s = typeof v === "number" ? String(Math.round(v * 1e9) / 1e9) : v
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s)
  if (!m) return s
  const [, sg, ip, fp] = m
  const ig = ip.length >= 5 ? ip.replace(/\B(?=(\d{3})+$)/g, "\\,") : ip
  const fg = fp === undefined ? "" : "." + (fp.length >= 5 ? fp.replace(/(\d{3})(?=\d)/g, "$1\\,") : fp)
  return `${sg ? "-" : ""}${ig}${fg}`
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return true
}
/** The primes of n, smallest first, with repeats (72 → 2, 2, 2, 3, 3). */
export function primesOf(n: number): number[] {
  const out: number[] = []
  let m = Math.round(n)
  for (let d = 2; d * d <= m; d++) while (m % d === 0) { out.push(d); m /= d }
  if (m > 1) out.push(m)
  return out
}
/** n as a product of primes with powers, smallest first: 72 → "2^{3} \\times 3^{2}". */
export function powTex(n: number, o: { cols?: Record<number, string> } = {}): string {
  const ps = primesOf(n)
  const out: string[] = []
  for (const p of [...new Set(ps)]) {
    const e = ps.filter(q => q === p).length
    const t = e > 1 ? `${p}^{${e}}` : `${p}`
    out.push(o.cols?.[p] ? c(o.cols[p], t) : t)
  }
  return out.join(" \\times ")
}
export function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b))
  while (b) [a, b] = [b, a % b]
  return a
}
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b

// ── layout ───────────────────────────────────────────────────────────────

export interface Layout {
  compact: boolean
  phraseBottom: number
  board: Rect
  eqY: number
  /** the top of the band kept for the working (0 when the working is on its own) */
  eqTop: number
  eqBottom: number
  eqSize: number
  chipsY: number
  keypadTop: number
  lineY: number
  lineSize: number
  labelSize: number
  midX: number
  /** each picture's room */
  boxes: Partial<Record<PieceKey, Rect>>
  /** the question card, when a question is on the board (`text`: what it shows, its last part alone on a small screen with no room) */
  question: (Rect & { size: number; text: string; /** folded to one line (a tap opens it) */ bar?: boolean; /** folded on the smallest phones: its name is up here, beside the close button, and takes no room */ up?: Rect; /** the height the whole card takes when it is opened */ full?: number; /** in the column beside a plane */ beside?: boolean; /** beside it, showing only its parts or its name (a tap opens the whole of it) */ cut?: boolean }) | null
  /** the working's own column on the right (a wide screen, room.col): its left and right */
  col?: [number, number]
  /** the same on a phone (room.aside) */
  aside?: [number, number]
  /** the keypad's middle when it sits beside the working (a wide screen) */
  keypadCx?: number
  /** where the question card's top is going (it glides there: down under a note, back up when the note goes) */
  qTarget?: number
  /** the height left for the pictures, and the height kept for a keypad that is not up */
  picRoom: number
  spare: number
  /** how much of the question shows (Question.form) */
  form: number
  /** the height the working is short of in its own column (0: it fits) */
  over: number
}

const on = (S: Scene, k: VisKey) => S.vis[k].t > 0.5
export const KEY_ROWS = 2
/** the keypad's rows: three for surds (digits, √, + and −), else two */
const ownRows = (inp: Pick<NumInput, "kind"> & Partial<NumInput>) => (inp.kind === "surd" || inp.kind === "alg" || (inp.calc && ((inp.dec && !inp.ops) || inp.neg || inp.br)) ? 3 : KEY_ROWS)
export const keyRowsOf = (S: Scene) => {
  // beside the working on a wide screen there is height to spare and little width: the full pad is always three rows there
  if (S.fullPad && S.room.side && S.w >= 960) return 3
  return S.room.keyRows ?? S.input?.padRows ?? (S.input ? ownRows(S.input) : KEY_ROWS)
}
export const isCompact = (S: Scene) => S.h < 700 || S.w < 560

const WEIGHT: Record<PieceKey, (S: Scene) => number> = {
  xgrid: S => 0.5 + 0.2 * (S.xgrid?.down.length ?? 2),
  lists: S => 0.3 + 0.25 * (S.lists?.rows.length ?? 1),
  tiles: () => 1, grid: () => 1, trees: () => 1, venn: () => 1, area: () => 1, dots: () => 1, cubes: () => 1, ptable: S => 0.3 + 0.22 * ((S.ptable?.rows.length ?? 1) + (S.ptable?.res ? 1 : 0)),
  bars: S => Math.min(1, 0.2 + 0.2 * (S.bars?.bars.reduce((s, b) => s + b.wholes, 0) ?? 1)),
  hops: S => 0.3 * (S.hops?.lines.length ?? 1) + 0.1,
  squares: () => 0.85, ladder: () => 0.55, strip: () => 0.32, nest: () => 1.2,
  rods: S => (S.rods?.mode === "stack" ? 0.35 + 0.22 * (S.rods?.rods.length ?? 2) : 0.55),
  rect: () => 1,
  mbar: S => 0.32 + 0.26 * (S.mbar?.lines ?? 1),
  years: () => 1,
  dline: () => 0.85,
  sets: () => 1.2,
  scale: S => (S.scale?.lie ? 0.62 : 1.4),
  tbl: S => 0.3 + 0.2 * (S.tbl?.rows.length ?? 3),
  packs: () => 0.8,
  dcol: S => 0.3 + 0.2 * (S.dcol?.rows.length ?? 3),
  atiles: S => (S.atiles?.balance ? 1.2 : 0.35 + 0.3 * Math.max(1, ...(S.atiles?.tiles.map(t => (t.row ?? 0) + 1) ?? [1]))),
  abox: () => 1.1,
  iline: () => 0.55,
  fmach: S => (S.fmach?.bot.some(b => b) ? 0.95 : 0.6),
  curve: () => 1.5,
  seq: S => seqWeight(S.seq),
  graph: () => 1.7,
  fig: () => 1.4,
  geo: () => 1.7,
  people: () => 1.4,
  dtable: S => dtableNeed(S) / 130,
  pie: () => 1.7,
}
const pieceOf = (S: Scene, k: PieceKey): { vis: Spring } | null => S[k] as { vis: Spring } | null

/** A short screen with a question card and a picture up: the working over the asked line gives way (the card holds the question). */
export function tightAbove(S: Scene) {
  return !!S.question && S.h < 700 && PIECES.some(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5)
}

/** A phrase with its maths shortened to about how wide it draws. */
export function plainOf(text: string) {
  return text.replace(/\$[^$]*\$/g, m => "x".repeat(Math.max(1, Math.ceil(m.replace(/\\[a-zA-Z]+|[{}$^_\\]/g, "").length * 0.8)))).replace(/\*/g, "")
}
/** About how many characters wide a phrase is once its maths is drawn. */
export const plainLen = (text: string) => plainOf(text).length

/**
 * Where a phrase of this text ends on a screen this wide: an estimate from its
 * length, as the phrase wraps to the screen (see .phrase), or its real height
 * where that is more (a fraction, a formula that goes to a line of its own).
 */
function phraseEnd(w: number, text: string | string[], exact = false): number {
  if (Array.isArray(text)) return Math.max(0, ...text.map(t => phraseEnd(w, t, exact)))
  if (!text) return 44
  const f = Math.min(30, Math.max(21, 16.8 + 0.0095 * w))
  const avail = Math.min(0.92 * w, 760) - 40
  const plain = plainOf(text)
  const lines = Math.max(1, Math.ceil((plain.length * 0.52 * f) / avail))
  const guess = lines * f * 1.3, real = phraseHeight(text, avail) ?? 0
  return 44 + (real > guess + 2 || (exact && real > 0) ? real : guess)
}

/** Is there a picture on the board? */
export const pictured = (S: Scene) => PIECES.some(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5)
/** The height the picture needs to be read, in px (0: none is up). */
function pictureNeed(S: Scene): number {
  const G = S.graph, stats = statNeed(S)
  if (G?.need && G.vis.t > 0.5) return S.beside && !isCompact(S) ? Math.max(stats, G.need) : stats + G.need
  if (G && G.vis.t > 0.5) return stats + (G.table ? 48 : 0) + (G.square ? clamp(13 * ((G.y1 - G.y0) / G.ys + 1) + 56, 150, 216) : G.mid ? 190 : 170)
  if (S.curve && S.curve.vis.t > 0.5) return 170
  if (S.fig && S.fig.vis.t > 0.5) return 138
  if (S.geo && S.geo.vis.t > 0.5) return geoNeed(S)
  if (stats) return stats
  return PIECES.some(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5) ? 96 : 0
}

/** Is the graph to be touched (tapped, dragged, traced)? Then it needs all its room. */
const graphTouched = (S: Scene) => { const G = S.graph; return statHeld(S) || !!G && G.vis.t > 0.5 && (!!G.tap || !!G.pen?.open || !!G.move?.open || !!G.trace || !!G.handle || !!G.ruler?.turn || G.pts.some(q => q.drag)) }

/** The height a square plane needs for its squares to be tapped with a finger: about 24 px each, as far as a phone allows. */
const touchNeed = (S: Scene) => { const G = S.graph, stats = statNeed(S); return !G || G.vis.t < 0.5 ? stats * 1.15 : stats + (G.square ? clamp(24 * ((G.y1 - G.y0) / G.ys + 1) + 56, 200, 300) : 220) }

/** The height at which the picture is easy to read: it takes this much where the room would only be blank. */
const easyNeed = (S: Scene) => { const G = S.graph; return G && G.vis.t > 0.5 && G.square ? clamp(20 * ((G.y1 - G.y0) / G.ys + 1) + 56, 170, 300) : pictureNeed(S) * 1.2 }

/** the height of a question folded to one line */
const QBAR = 34
/** seconds after a beat starts before the question's card may fold (its working is measured by then) */
const FOLD_AFTER = 0.2

/**
 * Where everything goes. On a small screen (a phone, more so with a browser's
 * bars round the page) the picture comes first: until it has the height it
 * needs, the room kept for a keypad that is not up goes to it, then the
 * question's card gives way: its shorter form, then (only if the picture would
 * still be a good deal too small, or is to be touched) one line that opens with
 * a tap. The question's first frame always shows it whole.
 */
export function layout(S: Scene): Layout {
  const Q = S.question
  const from = Q?.form ?? 0
  const L = layoutAs(S, from, 0)
  // (beside a plane the card has chosen its form already, and the plane has the height)
  if (L.question?.beside) return L
  if (S.page && (isCompact(S) || pictureNeed(S) === 0)) return pageLayout(S, from)
  // the height to read the picture, and (a graph the student taps or drags on) to hit its squares with a finger
  // (a wide screen has the height, but a long question over a chart, a pie or a table can take too much of it)
  const read = L.compact || (S.graph?.need && S.graph.vis.t > 0.5) ? pictureNeed(S) : statNeed(S) * 1.35
  const touched = read > 0 && graphTouched(S)
  const need = touched ? Math.max(read, touchNeed(S)) : read
  // a card folded in the step before opens again where this step has room for it
  if (Q && from > 0 && !Q.set && S.time - S.beatStart >= FOLD_AFTER) for (let form = 0; form < from; form++) {
    const l = layoutAs(S, form, 0)
    if (l.over <= 0 && (read ? l.picRoom + l.spare >= Math.max(need, read * 1.12) : l.eqSize >= L.eqSize * 0.92)) return grown(S, l, need)
  }
  let best = grown(S, L, need)
  // the question's first frame shows all of its card: with too little room under it, the card goes up, right under this frame's own phrase
  if (Q?.first && best.picRoom < read) { const l = grown(S, layoutAs(S, best.form, 0, true), need, true); if (l.picRoom > best.picRoom + 4) best = l }
  if ((best.picRoom >= read && best.over <= 0) || !Q || S.time - S.beatStart < FOLD_AFTER) return best
  // (a first frame that already asks something may keep only its own part)
  const last = !L.compact ? (Q.first ? 0 : 1) : !Q.first ? 2 : on(S, "keypad") || on(S, "chips") ? 1 : 0
  // (a question the student can see is worth a little of the picture's height)
  const least = touched ? read : read * 0.8
  for (let form = from + 1; form <= last && (best.picRoom < (form === 2 ? least : read) || best.over > 0); form++) {
    const l = grown(S, layoutAs(S, form, 0), need)
    if (l.picRoom > best.picRoom + 4) best = l
  }
  return best
}
/**
 * The open board. The words of a question stay up while the student makes
 * their first line from them. On a phone, once there is no room for all the
 * lines they have written, the card gives way (a tap opens it again), and their
 * own lines stay. A wide screen lets the older lines go instead: there the card
 * only gives way on a short one, for the lines that have to be seen.
 */
function pageLayout(S: Scene, from: number): Layout {
  const P = S.page!, whole = layoutAs(S, from, 0), read = pictureNeed(S)
  let best = whole
  if (read > 0) {
    // (one the student has read on a frame of its own gives way to its picture from the start)
    // (so does one they are asked about already: the picture has to be read)
    const pic = S.question && isCompact(S) && S.time - S.beatStart >= FOLD_AFTER && (!S.question.first || (!!S.geo && (on(S, "chips") || on(S, "keypad")))) ? read : 0
    // while nothing is asked or typed the figure has the keypad's room as well, and is easy to tap; its question stays whole beside it
    if (S.geo && whole.spare > 0 && !P.lines.length) {
      const l = layoutAs(S, from, Math.min(whole.spare, Math.max(0, Math.min(S.w - 60, 300) - whole.picRoom)))
      if (l.picRoom >= pic) return l
    }
    // (and once the answer is in: it goes on the figure, which is easier to read bigger)
    if (S.geo && whole.spare > 0 && P.finished) for (let form = from; form <= 2; form++) {
      const l = layoutAs(S, form, whole.spare)
      if (l.picRoom >= read || form === 2) return l
    }
    if (!pageBegun(S) && !pic) return whole
    // (once their first line is in, all of their lines are worth more than the words it came from)
    const mine = P.lines.length > P.own ? P.tall : 0
    for (let form = from + 1; form <= 2 && (best.over > 0 || best.eqBottom - best.eqTop < mine || best.picRoom < pic); form++) best = layoutAs(S, form, 0)
    return best
  }
  if (S.time - S.beatStart < FOLD_AFTER || (!P.own && !P.lines.length)) return whole
  const need = Math.max(isCompact(S) ? P.tall : 0, P.least * whole.eqSize + 6)
  for (let form = from + 1; form <= 2 && best.eqBottom - best.eqTop < need; form++) best = layoutAs(S, form, 0)
  return best
}
/** The width there is for the working. */
const eqWide = (S: Scene, L: Layout) => (L.aside ? L.aside[1] - L.aside[0] : L.col ? L.col[1] - L.col[0] - 12 : L.keypadCx !== undefined ? L.board.x1 - L.board.x0 : S.w - 40)
/** Has the student written anything on this page? (Until then the question's card stays whole beside a picture.) */
const pageBegun = (S: Scene) => { const P = S.page!; return P.lines.length > P.own || (S.typedAt !== undefined && S.typedAt >= P.from) }
/** The layout with room kept for a keypad that is not up given to the picture, as far as it has a use for it. */
const grown = (S: Scene, l: Layout, need: number, close = false) => { const give = Math.min(l.spare, need > 0 ? Math.max(need, easyNeed(S)) - l.picRoom : 0); return give > 0 ? layoutAs(S, l.form, give, close) : l }

/** The layout with the question's card in one form (Question.form), and `give` px of the room kept for a keypad given back; `close`: the card right under this step's own phrase. */
function layoutAs(S: Scene, form: number, give: number, close = false): Layout {
  const { w, h } = S
  const compact = isCompact(S)
  // the smallest phones, once a browser's bars have taken their part: the gaps between things give a little more to the picture
  const small = compact && h < 600
  // a long phrase (when the lesson tells the board its phrase) pushes the board down below it
  // (what the teacher says over the open board changes all the time: the board keeps room for two lines of it on a phone, so it stays still)
  const page = !!S.page
  const phraseBottom = page ? phraseEnd(w, [...S.page!.longest, S.sayNow ?? ""], true) + (compact ? 6 : 16)
    : Math.max(small ? 94 : compact ? 112 : 136, S.sayNow ? phraseEnd(w, [...(S.sayPast ?? []), S.sayNow]) + 6 + (small ? 12 : compact ? 26 : 30) : 0, S.walkSay ? phraseEnd(w, S.walkSay, true) + 6 : 0)
  const showingAny = PIECES.some(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5) || !!S.card
  // working with no picture is the page itself: it sits in the middle of the board, written bigger
  const alone = !showingAny && on(S, "eq")
  let eqSize = page && !showingAny ? (compact ? (w < 400 ? 28 : 30) : h < 780 ? 34 : 38) : alone ? (compact ? (w < 400 ? 28 : 32) : 42) : compact ? (w < 400 ? 24 : 27) : 34
  const lineSize = compact ? 20 : 24
  // (over the button at the bottom: see .ctaWrap, a little lower on a short screen)
  let y = h - (h < 700 ? 66 : compact ? 80 : 94)
  const y0 = y
  // a key's height as drawn (see .key)
  const keyH = Math.min(46, (w - 80) / 7)
  let spare = 0
  let keypadTop = y
  const side = compact ? 16 : 28
  // a graph or a coordinate plane on a wide screen: its question and its working go beside it, in the column on the right, and it has the height
  const planeUp = w >= 960 && !S.beside && !!S.graph && S.graph.vis.t > 0.5 && PIECES.every(k => k === "graph" || (pieceOf(S, k)?.vis.t ?? 0) <= 0.5)
  // a wide screen can have the keypad beside the working, so the picture keeps its height
  // (working or choices with a graph and its question, and nothing to type on: they go under the question, not under the graph)
  const noPad = planeUp && !!S.question && (on(S, "eq") || on(S, "chips")) && !S.room.keys && !on(S, "keypad")
  const sidePad = noPad || (!!S.room.side && w >= 960 && (S.room.keys || on(S, "keypad")))
  // (a pad with nine keys a row is wider: it starts further to the left, and so does what is beside it)
  // (the arrow, and a word on a key, are two keys wide)
  const wideBy = S.page && S.page.kind.keys.some(r => (r.length > 7 ? r.reduce((n, k) => n + (k === "go" || k.length >= 6 ? 2 : 1), 0) : 0) > 8) ? 52 : 0
  const padX0 = w - side - 12 - (7 * 46 + 6 * 8) - wideBy
  let keypadCx: number | undefined
  if (noPad) keypadCx = padX0 + (7 * 46 + 6 * 8) / 2
  else if (sidePad) { const rows = keyRowsOf(S); keypadTop = y - (rows * 46 + (rows - 1) * 8) - 4; keypadCx = padX0 + (7 * 46 + 6 * 8 + wideBy) / 2 }
  else if (S.room.keys || on(S, "keypad")) {
    const kept = keyRowsOf(S) * keyH + 22
    y -= kept; keypadTop = y
    if (!on(S, "keypad") && !on(S, "chips")) { spare = kept; y += Math.min(give, kept) }
  }
  // the working in a column of its own on the right, over the keypad; the picture keeps the whole height on the left
  const colMode = sidePad && (planeUp || !!S.room.col) && !alone
  const aside = compact && !planeUp && !page && !alone && S.room.aside ? S.room.aside : 0
  let colBottom = keypadTop - 18
  let lineY = y
  if (S.walkTex && !colMode) { lineY = y - lineSize * 0.9; y -= lineSize * 2.2 }
  if (S.walkTex && colMode) { lineY = colBottom - lineSize * 0.9; colBottom -= lineSize * 2.2 }
  let chipsY = y
  // word chips sit in the room kept for the keypad when it is not up, so the picture does not move
  if (on(S, "chips")) {
    // choices too wide for one row carry on in a second one: its height is kept too
    const chipW = (colMode ? 410 : w) - 24, T = S.sent
    // (a sentence stands over its words, which keep the room of the tallest set of them from gap to gap)
    const more = T ? (sentenceHeight(T, sentenceWide(colMode ? 410 : w)) ?? 40) + 14 + Math.max(...T.gaps.map(g => choicesHeight(g, chipW) ?? 44)) - 44
      : Math.max(0, (choicesHeight(S.choice?.options ?? [], chipW) ?? 44) - 44)
    const inKeys = () => {
      const free = keyRowsOf(S) * keyH + 22 - (44 + more)
      chipsY = keypadTop + 22 + Math.min(18, Math.max(0, free / 2))
      return Math.max(0, -free)
    }
    if (noPad) { chipsY = colBottom - 92 - more; colBottom = chipsY - 36 }
    else if (colMode) { if (on(S, "keypad")) { chipsY = colBottom - 26 - more; colBottom -= 62 + more } else inKeys() }
    else if (S.room.keys && !on(S, "keypad") && !sidePad) { const over = inKeys(); chipsY -= over; y -= over }
    else { chipsY = y - 26 - more; y -= 62 + more }
  }
  let eqY = y
  let eqBottom = y
  let eqTop = 0
  let aloneBottom = 0
  let bandNow = 0, bandTo = 0, over = 0
  // a question card across the top of the board; the pictures (and working on its own) go under it
  let qCard: { W: number; hq: number; size: number; top: number; text: string; bar?: boolean; up?: Rect; full?: number } | null = null
  let qTarget: number | undefined
  let picTop = phraseBottom + 10
  /** the question's card is in the column on the right, beside the plane */
  let inCol = false, cut = false
  if (S.question) {
    // a short screen gets the card a step smaller
    let size = compact ? (h < 700 ? 13 : 15) : h < 700 ? 15 : 18
    let W = Math.min(w - 2 * side, compact ? 9999 : 820)
    const perLine = Math.max(18, (W - (compact ? 28 : 40)) / (size * 0.5))
    // the height of the card's words as they draw, or a guess from their length before there is a page to draw them on;
    // a card can keep the paper's own line breaks ("\n")
    const wordsH = (t: string) => cardTextHeight(t, W - (compact ? 30 : 42), size)
      ?? (t.replace(/\\[a-zA-Z]+/g, "x").replace(/[{}$^_]/g, "").split("\n").reduce((a, ln) => a + Math.max(1, Math.ceil(ln.length / perLine)), 0) + (/\\d?frac/.test(t) ? 0.7 : 0)) * size * 1.5
    // folded: the card keeps its parts (from its first "(a)" or "(i)"), or the shorter form the question gives, and then only
    // its name on one line; the student read it all on its first frame, and what the lines before give is on the picture
    const parts = S.question.text.split("\n")
    const first = parts.findIndex(ln => /^\((?:[a-h]|i{1,3}|iv|v|vi)\)/.test(ln.trim()))
    const short = S.question.short ?? (first > 0 ? parts.slice(first).join("\n") : null)
    // (folded, it goes up under the phrases of this step alone: the picture needs the room)
    // (and what is said on the way, where it is taller than any of those)
    const spoken = S.sayPast?.length && S.sayNow ? phraseEnd(w, [...S.sayPast.slice(1), S.sayNow]) + 12 : 0
    const home = page ? phraseBottom : Math.max(spoken, (form > 0 || close) && S.question.own ? phraseEnd(w, S.question.own) + (small ? 6 : 9) : phraseEnd(w, S.question.say ?? "") + 12)
    let text = form === 1 && short ? short : S.question.text, bar = form === 2
    if (planeUp) {
      // beside the plane: all of the card, or its parts, or its name, the most that leaves the working under it room to be read
      const top = [W, size]
      W = w - side - padX0 + 12; size = h < 700 ? 15 : 17
      const per = S.eq.size > 0 ? S.eqRoom.t / S.eq.size : 0
      const need = !colMode ? 0 : page ? Math.max(54, S.page!.least * eqSize * 0.9 + 12) : on(S, "eq") ? Math.max(56, per * eqSize * 0.9) : 0
      // (on its first frame, to be read, it has the keypad's room as well)
      const asked = on(S, "keypad") || on(S, "chips"), reading = !!S.question.first && !asked
      const free = (reading ? y0 - 8 : sidePad ? colBottom : y) - home - 14 - need
      for (const f of [0, 1, 2].filter(f => f >= form && (f !== 1 || short) && (f !== 2 || !reading))) {
        const t = f === 1 ? short! : S.question.text
        if (f < 2 && wordsH(t) + (compact ? 42 : 51) > free) continue
        inCol = true; cut = f > 0; text = t; bar = f === 2
        break
      }
      if (!inCol) [W, size] = top
    }
    const words = wordsH(text)
    // (on the smallest phones even one line is too much: its name goes up beside the close button)
    const up: Rect | undefined = bar && small && !inCol ? { x0: w - 190, x1: w, y0: 6, y1: 48 } : undefined
    // under the tallest phrase of the question's steps, so the card keeps one place through them all;
    // a note under the phrase (a mistake named, the next line asked for) moves it down, so both stay readable
    const noteW = Math.min(0.92 * w, 760) - 64
    const noteH = S.note ? noteHeight(S.note.text, noteW) ?? Math.max(1, Math.ceil((plainOf(S.note.text).length * 8.4) / noteW)) * 21.6 : 0
    // (one line stays where it is: a note goes over it for a moment, and the picture under it keeps still);
    // so does a step of Show me how that says more than the question's own phrases
    qTarget = bar ? home : S.note && S.sayNow ? Math.max(home, phraseEnd(w, S.sayNow) + 10 + noteH + 18) : S.walkSay ? Math.max(home, phraseEnd(w, S.walkSay, true) + 10) : home
    const top = S.dl.qtop ?? qTarget
    // (its label and padding: see QuestionCard)
    const whole = words + (compact ? 42 : 51)
    qCard = { W, hq: up ? 0 : bar ? QBAR : whole, size, top, text, bar, up, full: whole }
    picTop = inCol ? phraseBottom + 10 : home + qCard.hq + (compact ? 10 : 16)
  }
  if (page && showingAny && colMode) {
    // beside a picture on a wide screen: the lines have the column on the right, from its top, as on paper
    eqTop = eqY = qCard ? (qTarget ?? qCard.top) + qCard.hq + 14 : phraseBottom + 10
    // (they run on down into the room of a keypad that is not up)
    aloneBottom = on(S, "keypad") || on(S, "chips") ? colBottom : y - 8
  } else if (page && showingAny) {
    // under a picture on a phone: a band over the keypad for the last few lines, and the picture keeps the height it needs;
    // with the card folded the lines have all the rest, and hang from the picture as they do from a card
    // (it is written smaller, down to the least it can be read at, for the lines they have written)
    const roomy = compact && form === 2, row0 = eqSize * 1.56, top = qCard ? (qTarget ?? qCard.top) + qCard.hq + (compact ? 10 : 16) : phraseBottom + 10
    // (a figure with nothing written under it yet has all of the room)
    const idle = !!S.geo && spare > 0 && !S.page!.lines.length
    const read = pictureNeed(S), need = idle ? Math.max(read, Math.min(w - 60, 300)) : Math.max(roomy ? clamp(y - 16 - top - S.page!.tall, read * 0.8, easyNeed(S)) : read, 96)
    const least = idle ? 0 : pageBegun(S) && S.page!.lines.length ? Math.min(2, S.page!.rows) : 1, free = y - 8 - top - need
    const band = clamp(free, least * row0 + 8, roomy ? 9999 : Math.max(Math.max(least, S.page!.rows) * row0, S.page!.tall) + 8)
    over = Math.max(0, band - free)
    eqTop = eqY = y - band
    aloneBottom = y - 4 + spare
    y = eqTop
  } else if (page) {
    // the student's lines hang from the top of the page, under the question, as on paper: a new line never moves the ones over it
    eqTop = eqY = qCard ? (qTarget ?? qCard.top) + qCard.hq + (compact ? 8 : 14) : phraseBottom + 6
    // a short screen: the lines that have to be seen are written smaller, and never touch the keypad (on a phone the card folds first)
    // (with the keypad beside them, a row of choices comes under the lines: its room is kept, so they stay still when it does)
    const foot = sidePad && !on(S, "chips") ? 62 : 0, em = S.dl.pgem ?? 0, room = y - foot - 14 - eqTop
    if ((!compact || !qCard || form === 2) && em * eqSize > room) eqSize = Math.max(eqSize * 0.74, room / em)
    aloneBottom = y - foot - 6
    y -= eqSize * 2.4
  } else if (alone) {
    // working on its own sits between the question card (or the phrase) and the keypad, smaller if it would not fit
    const top = qCard ? qCard.top + qCard.hq + (compact ? 10 : 16) : phraseBottom + 10
    if (qCard) {
      const per = S.eq.size > 0 ? S.eqRoom.v / S.eq.size : 0
      const room = y - 8 - top
      // (as small as 62%: lines of working in columns under a long question on a phone)
      if (per * eqSize > room) eqSize = Math.max(eqSize * 0.62, (eqSize * Math.max(room, 0)) / (per * eqSize))
      eqY = (top + y) / 2 + eqSize * 0.4
      eqTop = top
      aloneBottom = y - 8
    } else eqY = (top + y) / 2 + eqSize * 0.4
    y -= eqSize * 2.4
  } else if (colMode) {
    // the column: from under the phrase (or the question card) down to the keypad
    const top = qCard ? qCard.top + qCard.hq + (compact ? 10 : 16) : phraseBottom + 10
    // tall working runs on down into the room of a keypad that is not up (the line of a walkthrough under it goes down
    // with it); what still does not fit is written smaller
    const per = on(S, "eq") && S.eq.size > 0 ? Math.max(0, S.eqRoom.v / S.eq.size - 0.3) : 0
    if (!on(S, "keypad") && !on(S, "chips")) {
      const more = clamp(top + per * eqSize - colBottom, 0, Math.max(0, y - 8 - colBottom - (S.walkTex ? lineSize * 2.2 : 0)))
      colBottom += more
      if (S.walkTex) lineY += more
    }
    const room = Math.max(0, colBottom - top)
    if (per * eqSize > room) eqSize = Math.max(eqSize * 0.72, room / per)
    over = Math.max(0, per * eqSize - room - 1)
    eqTop = top; eqBottom = Math.max(top + eqSize * 2, colBottom); eqY = (eqTop + eqBottom) / 2
  } else if (aside) {
    // (beside the picture: the whole height it has, in the middle of it; written smaller where it would not fit)
    const top = qCard ? qCard.top + qCard.hq + 10 : phraseBottom + 10, per = S.eq.size > 0 ? S.eqRoom.v / S.eq.size : 0
    if (per * eqSize > y - 8 - top) eqSize = Math.max(eqSize * 0.7, (y - 8 - top) / per)
    eqTop = top; eqBottom = y - 8; eqY = (eqTop + eqBottom) / 2
  } else if (on(S, "eq") || S.room.eq) {
    // the working's height for each unit of its size (from the last frame), so its band can be worked out at any size
    const per = S.eq.size > 0 ? S.eqRoom.v / S.eq.size : 0
    const bandAt = (sz: number) => Math.max(S.room.eq * sz, on(S, "eq") ? Math.max(sz * 2.4, per * sz) : 0)
    // with a question card on the board, the working is written a little smaller before the picture is squeezed
    if (qCard) {
      const room = y - 8 - (qCard.top + qCard.hq + (compact ? 10 : 16)) - (compact ? 90 : 110)
      if (bandAt(eqSize) > room) eqSize = Math.max(eqSize * 0.72, (eqSize * Math.max(room, 0)) / bandAt(eqSize))
    }
    const band = bandAt(eqSize)
    // (the room for the picture is judged by where the working is going, not by where it is as it grows)
    bandNow = band; bandTo = Math.max(S.room.eq * eqSize, on(S, "eq") ? Math.max(eqSize * 2.4, S.eq.size > 0 ? (S.eqRoom.t / S.eq.size) * eqSize : 0) : 0)
    eqY = y - band / 2; y -= band; eqTop = y
  }
  const picRoom = y + bandNow - bandTo - 8 - picTop
  // a column with nothing in it yet gives its room to the picture (it glides aside when working comes)
  const colEmpty = colMode && !on(S, "eq") && !on(S, "keypad") && !on(S, "chips") && !S.walkTex
  const board: Rect = { x0: side, x1: inCol || (sidePad && !colEmpty) ? padX0 - 36 : w - side - aside, y0: phraseBottom + 10, y1: Math.max(phraseBottom + 150, y - 8) }
  let question: Layout["question"] = null
  if (qCard) {
    const { W, hq, size, top, text, bar, up, full } = qCard
    const left = inCol ? w - side - W : w / 2 - W / 2
    question = { x0: left, x1: left + W, y0: top, y1: top + hq, size, text, bar, up, full, beside: inCol, cut }
    if (!inCol) board.y0 = top + hq + (compact ? 10 : 16)
    board.y1 = Math.max(board.y0 + (compact ? (h < 700 ? 44 : 90) : 110), board.y1)
  }

  // (a plane with nothing under it goes down to just over the button)
  if (planeUp && y === y0) { board.y0 -= 6; board.y1 += 18 }

  // the pictures showing, one over another (or two side by side on a wide screen)
  const showing = PIECES.filter(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5)
  const boxes: Layout["boxes"] = {}
  const gap = compact ? 12 : 22
  if (S.beside && showing.length === 2 && w >= 760) {
    // (a part of the width for the first of them, where it needs less than half, or more)
    const mid = board.x0 + (board.x1 - board.x0) * (S.beside === true ? 0.5 : S.beside)
    boxes[showing[0]] = { x0: board.x0, x1: mid - gap / 2, y0: board.y0, y1: board.y1 }
    boxes[showing[1]] = { x0: mid + gap / 2, x1: board.x1, y0: board.y0, y1: board.y1 }
  } else if (showing.length) {
    const wts = showing.map(k => WEIGHT[k](S))
    const tot = wts.reduce((s, x) => s + x, 0)
    const room = board.y1 - board.y0 - gap * (showing.length - 1)
    let top = board.y0
    showing.forEach((k, i) => {
      const hh = (room * wts[i]) / tot
      boxes[k] = { x0: board.x0, x1: board.x1, y0: top, y1: top + hh }
      top += hh + gap
    })
  }
  // a picture that is going keeps its room, so it fades where it was
  for (const k of PIECES) if (!boxes[k] && pieceOf(S, k)) boxes[k] = dlBox(S, k) ?? board
  return { picRoom, spare, form, over, compact, phraseBottom, board, eqY, eqTop, eqBottom: page ? aloneBottom : alone ? (aloneBottom || eqY + eqSize * 3) : eqBottom, eqSize, chipsY, keypadTop, lineY, lineSize, labelSize: compact ? 18 : 22, aside: aside ? [w - side - aside + 6, w - side + 4] : undefined, midX: aside ? w - side - aside / 2 + 5 : colMode && keypadCx !== undefined ? keypadCx : sidePad ? (side + padX0 - 36) / 2 : w / 2, boxes, question, keypadCx, qTarget, col: colMode ? [padX0 - 20, w - side + 8] as [number, number] : undefined }
}

const dlBox = (S: Scene, k: string): Rect | null => (S.dl[`${k}x0`] === undefined ? null : { x0: S.dl[`${k}x0`], y0: S.dl[`${k}y0`], x1: S.dl[`${k}x1`], y1: S.dl[`${k}y1`] })
/** Where a picture is drawn now (its room, eased). */
export const drawnBox = (S: Scene, L: Layout, k: PieceKey): Rect => dlBox(S, k) ?? L.boxes[k] ?? L.board

export function resize(S: Scene, w: number, h: number) { S.w = w; S.h = h }

// ── where things are (shared by the Stage and the pointer) ────────────────

export function tilesGeom(S: Scene, T: Tiles, box: Rect) {
  const compact = isCompact(S)
  const widest = Math.ceil(T.n / Math.max(1, T.minRows)) + (T.n % Math.max(1, T.minRows) ? 1 : 0)
  const cap = T.cap ? (compact ? T.cap * 0.72 : T.cap) : compact ? 40 : 54
  const s = Math.max(5, Math.min(cap, (box.x1 - box.x0 - 70) / (widest + 0.6), (box.y1 - box.y0 - (compact ? 56 : 70)) / T.maxRows))
  const cx = (box.x0 + box.x1) / 2
  const topTop = box.y0 + (compact ? 28 : 36)
  const per = Math.max(1, Math.floor(T.n / Math.max(1, T.rows)))
  const top = T.anchor === "top" ? Math.max(topTop, (box.y0 + box.y1) / 2 - (T.maxRows * s) / 2 - 8) : Math.max(topTop, (box.y0 + box.y1) / 2 - (T.rows * s) / 2)
  return { s, cx, top, per }
}
/** Square i's place for r rows: [column, row] (a square left over sits in a column of its own, a little apart). */
export function tileCell(n: number, r: number, i: number): Vec {
  const rr = Math.max(1, Math.min(n, r))
  const per = Math.floor(n / rr)
  const full = per * rr
  if (i < full) return [i % per, Math.floor(i / per)]
  return [per + 0.45, i - full]
}
export function tilePlace(T: Tiles, g: ReturnType<typeof tilesGeom>, i: number): Vec {
  const [cx0, ry] = tileCell(T.n, T.rows, i)
  return [g.cx - (g.per * g.s) / 2 + cx0 * g.s, g.top + ry * g.s]
}
export const tilesExact = (T: Tiles) => T.n % Math.max(1, T.rows) === 0
export function tilesHandle(T: Tiles, g: ReturnType<typeof tilesGeom>): Vec { return [g.cx, g.top + T.rows * g.s + 16] }

export function gridGeom(S: Scene, G: NumGrid, box: Rect) {
  const n = G.to - G.from + 1, rows = Math.ceil(n / G.cols)
  const cell = Math.min(isCompact(S) ? 44 : 70, (box.x1 - box.x0 - 8) / G.cols, (box.y1 - box.y0 - 8) / rows)
  const x0 = (box.x0 + box.x1) / 2 - (cell * G.cols) / 2, y0 = (box.y0 + box.y1) / 2 - (cell * rows) / 2
  const at = (v: number): Vec => [x0 + (((v - G.from) % G.cols) + 0.5) * cell, y0 + (Math.floor((v - G.from) / G.cols) + 0.5) * cell]
  return { cell, x0, y0, rows, at }
}

/** A tree's shape: each end gets a slot from the left, a number sits over the middle of the two it splits into. */
function treeSlots(T: Trees): { slot: Record<string, number>; depth: Record<string, number>; slots: number; deep: number } {
  const slot: Record<string, number> = {}, depth: Record<string, number> = {}
  let next = 0, deep = 0
  const walk = (id: string, d: number): number => {
    const nd = T.nodes[id]
    depth[id] = d
    deep = Math.max(deep, d)
    if (!nd.kids) { slot[id] = next++; return slot[id] }
    const a = walk(nd.kids[0], d + 1), b = walk(nd.kids[1], d + 1)
    slot[id] = (a + b) / 2
    return slot[id]
  }
  T.roots.forEach((r, i) => { if (i) next += 0.6; walk(r, 0) })
  return { slot, depth, slots: Math.max(1, next), deep }
}
export function treesGeom(S: Scene, T: Trees, box: Rect) {
  const compact = isCompact(S)
  const sh = treeSlots(T)
  const dx = Math.min(compact ? 58 : 92, (box.x1 - box.x0 - 24) / Math.max(1, sh.slots))
  const dy = Math.min(compact ? 64 : 88, (box.y1 - box.y0 - 50) / Math.max(1, sh.deep + 0.4))
  const size = Math.min(compact ? 24 : 32, dx * 0.5, dy * 0.42)
  const cx = (box.x0 + box.x1) / 2
  const y0 = box.y0 + size * 1.1
  const pos: Record<string, Vec> = {}
  for (const id of Object.keys(T.nodes)) pos[id] = [cx + (sh.slot[id] - (sh.slots - 1) / 2) * dx, y0 + sh.depth[id] * dy]
  return { pos, size, dx, dy }
}

export function vennGeom(S: Scene, V: Venn, box: Rect) {
  const compact = isCompact(S)
  const R = Math.min(compact ? 112 : 158, (box.x1 - box.x0 - 24) / 3.2, (box.y1 - box.y0 - (compact ? 40 : 52)) / 2.05)
  const d = R * 0.6
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2 + (compact ? 14 : 20)
  const A: Vec = [cx - d, cy], B: Vec = [cx + d, cy]
  const size = Math.min(compact ? 24 : 30, R * 0.22)
  const centre: Record<VRegion, Vec> = { A: [cx - d - R * 0.42, cy], M: [cx, cy], B: [cx + d + R * 0.42, cy] }
  // the items in each region, in columns of three
  const at: Record<string, Vec> = {}
  for (const r of ["A", "M", "B"] as VRegion[]) {
    const its = V.items.filter(it => it.at === r && it.gone === undefined)
    const cols = Math.ceil(its.length / 3), rowStep = size * 1.5, colStep = size * 1.75
    its.forEach((it, i) => {
      const col = Math.floor(i / 3), rw = i % 3, inCol = Math.min(3, its.length - col * 3)
      at[it.id] = [centre[r][0] + (col - (cols - 1) / 2) * colStep, centre[r][1] + (rw - (inCol - 1) / 2) * rowStep]
    })
  }
  const region = (p: Vec): VRegion | null => {
    const inA = dist(p, A) <= R + 6, inB = dist(p, B) <= R + 6
    return inA && inB ? "M" : inA ? "A" : inB ? "B" : null
  }
  return { R, A, B, cx, cy, size, at, region }
}

export function hopsGeom(S: Scene, H: Hops, box: Rect) {
  const compact = isCompact(S)
  const pad = compact ? 22 : 40
  const lh = Math.min(compact ? 100 : 130, (box.y1 - box.y0) / Math.max(1, H.lines.length))
  // named lines keep room for their names on the left
  const nameW = Math.max(0, ...H.lines.map(l => (l.name ? plainLen(l.name) * (compact ? 9 : 11) + 16 : 0)))
  const x0 = box.x0 + pad + nameW, x1 = box.x1 - pad
  const y = (i: number) => (box.y0 + box.y1) / 2 + (i - (H.lines.length - 1) / 2) * lh + lh * 0.14
  const X = (l: HopLine, v: number) => x0 + ((v - l.a) / (l.b - l.a)) * (x1 - x0)
  return { x0, x1, y, X, lh }
}

export function barsGeom(S: Scene, B: Bars, box: Rect) {
  const compact = isCompact(S)
  const rowsN = B.bars.reduce((s, b) => s + b.wholes, 0)
  const labelled = B.bars.some(b => b.label)
  const labW = labelled ? (compact ? 56 : 96) : 0
  const W = Math.min(compact ? 440 : 860, box.x1 - box.x0 - labW - (compact ? 8 : 40))
  let gapIn = compact ? 8 : 12, gapOut = compact ? 18 : 30
  const room = box.y1 - box.y0 - gapIn * Math.max(0, rowsN - B.bars.length) - gapOut * Math.max(0, B.bars.length - 1)
  let h = Math.max(18, Math.min(compact ? 46 : 74, room / Math.max(1, rowsN) * 0.82))
  let total = rowsN * h + gapIn * Math.max(0, rowsN - B.bars.length) + gapOut * Math.max(0, B.bars.length - 1)
  // a short box (a long question on a small phone): the bars and their gaps shrink together to fit
  const fitK = Math.min(1, (box.y1 - box.y0 - 4) / Math.max(1, total))
  if (fitK < 1) { h *= fitK; gapIn *= fitK; gapOut *= fitK; total *= fitK }
  const x0 = (box.x0 + box.x1) / 2 - W / 2 + labW / 2
  let y = (box.y0 + box.y1) / 2 - total / 2
  const rowsOf: Record<string, number[]> = {}
  for (const b of B.bars) {
    rowsOf[b.id] = []
    for (let k = 0; k < b.wholes; k++) { rowsOf[b.id].push(y); y += h + (k < b.wholes - 1 ? gapIn : gapOut) }
  }
  return { x0, W, h, rowsOf, labX: x0 - (compact ? 14 : 22) }
}

/** A lit stretch cut into its pieces, one for each whole it crosses (a bar of two wholes is two rows). */
export function segPieces(B: Bars, g: ReturnType<typeof barsGeom>, sg: BSeg): { k: number; x0: number; x1: number; y: number }[] {
  const ys = g.rowsOf[sg.bar]
  if (!ys) return []
  const out: { k: number; x0: number; x1: number; y: number }[] = []
  for (let k = 0; k < ys.length; k++) {
    const lo = Math.max(sg.from, k), hi = Math.min(sg.to, k + 1)
    if (hi - lo < 1e-6) continue
    out.push({ k, x0: g.x0 + (lo - k) * g.W, x1: g.x0 + (hi - k) * g.W, y: ys[k] })
  }
  return out
}
/** Where a lit stretch's pieces are drawn now. */
export function segDrawn(S: Scene, id: string): { k: number; x0: number; x1: number; y: number }[] {
  const out: { k: number; x0: number; x1: number; y: number }[] = []
  for (let k = 0; k < 12; k++) {
    const key = `sg:${id}:${k}`
    if (S.dl[`${key}:x0`] === undefined) continue
    out.push({ k, x0: S.dl[`${key}:x0`], x1: S.dl[`${key}:x1`], y: S.dl[`${key}:y`] })
  }
  return out
}

export function areaGeom(S: Scene, A: Area, box: Rect) {
  const compact = isCompact(S)
  const side = Math.min(compact ? 220 : 340, box.x1 - box.x0 - 120, box.y1 - box.y0 - 90)
  const x0 = (box.x0 + box.x1) / 2 - side / 2 + (A.sideLab ? 24 : 0), y0 = (box.y0 + box.y1) / 2 - side / 2 + (A.topLab ? 22 : 0)
  return { side, x0, y0 }
}

export function dotsGeom(S: Scene, D: Dots, box: Rect) {
  const compact = isCompact(S)
  const per = D.n / D.groups
  const r = compact ? 9 : 13
  const gw = Math.min(compact ? 104 : 230, (box.x1 - box.x0 - 20) / D.groups - 16)
  const step = r * 2.6
  const inRow = Math.max(1, Math.min(per, Math.floor((gw - 12) / step)))
  const rowsIn = Math.ceil(per / inRow)
  const gh = rowsIn * step + 22
  const cy = (box.y0 + box.y1) / 2
  const gx = (g: number) => (box.x0 + box.x1) / 2 + (g - (D.groups - 1) / 2) * (gw + 16)
  // gathered: dot i in group i % groups; scattered: in one even spread
  const gathered = (i: number): Vec => {
    const g = i % D.groups, j = Math.floor(i / D.groups)
    return [gx(g) + ((j % inRow) - (inRow - 1) / 2) * step, cy + (Math.floor(j / inRow) - (rowsIn - 1) / 2) * step]
  }
  const spreadCols = Math.min(D.n, compact ? 8 : 10)
  const spread = (i: number): Vec => [(box.x0 + box.x1) / 2 + ((i % spreadCols) - (spreadCols - 1) / 2) * step * 1.25, cy + (Math.floor(i / spreadCols) - (Math.ceil(D.n / spreadCols) - 1) / 2) * step * 1.25]
  return { r, gw, gh, gx, cy, gathered, spread }
}

export function cubesGeom(S: Scene, C: Cubes, box: Rect) {
  const n = C.side
  const cap = C.big ? Math.max(isCompact(S) ? 30 : 42, (isCompact(S) ? 130 : 200) / (n + 0.5)) : isCompact(S) ? 30 : 42
  const u = Math.min(cap, (box.y1 - box.y0 - 20) / (n * 1.9), (box.x1 - box.x0) / (n * 2.2))
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2 + u * n * 0.45
  // isometric: x right-down, y left-down, z up
  const P = (x: number, y: number, z: number): Vec => [cx + (x - y) * u * 0.87, cy + (x + y) * u * 0.5 - z * u - n * u * 0.5]
  return { u, P }
}

export function listsGeom(S: Scene, Ls: Lists, box: Rect) {
  const compact = isCompact(S)
  const most = Math.max(1, ...Ls.rows.map(r => r.nums.length + (r.more ? 1 : 0)))
  const labW = compact ? 50 : 90
  const digits = Math.max(1, ...Ls.rows.flatMap(r => r.nums.map(n => String(n).length)))
  const size = Math.min(compact ? 24 : 34, (box.x1 - box.x0 - labW - 20) / most / (1.1 + 0.62 * digits))
  const step = Math.min(size * (1.3 + 0.66 * digits), (box.x1 - box.x0 - labW - 20) / most)
  const rowH = Math.min(size * 2.4, (box.y1 - box.y0) / Math.max(1, Ls.rows.length))
  const W = labW + step * most
  const x0 = (box.x0 + box.x1) / 2 - W / 2
  const y = (i: number) => (box.y0 + box.y1) / 2 + (i - (Ls.rows.length - 1) / 2) * rowH
  const at = (i: number, j: number): Vec => [x0 + labW + (j + 0.5) * step, y(i)]
  return { size, step, rowH, x0, labW, y, at, W }
}

export function ptableGeom(S: Scene, P: PTable, box: Rect) {
  const compact = isCompact(S)
  const nameW = compact ? 60 : 110
  const colW = Math.min(compact ? 66 : 124, (box.x1 - box.x0 - nameW - 16) / Math.max(1, P.primes.length))
  const rowH = Math.min(compact ? 48 : 66, (box.y1 - box.y0 - 40) / Math.max(1, P.rows.length + (P.res ? 1 : 0) + 0.6))
  const rowsN = P.rows.length + (P.res ? 1 : 0)
  const headH = compact ? 26 : 32
  const W = nameW + colW * P.primes.length
  const x0 = (box.x0 + box.x1) / 2 - W / 2
  const y0 = (box.y0 + box.y1) / 2 - (headH + rowsN * rowH + (P.res ? 10 : 0)) / 2
  const colX = (k: number) => x0 + nameW + (k + 0.5) * colW
  const rowY = (r: number) => y0 + headH + (r < 0 ? P.rows.length * rowH + 10 : r * rowH) + rowH / 2
  return { x0, y0, W, nameW, colW, rowH, headH, colX, rowY, size: Math.min(compact ? 23 : 32, rowH * 0.5) }
}

/** Squares to one scale on one line: each one's drawn side (eased) and where it sits. */
export function squaresGeom(S: Scene, Q: Squares, box: Rect) {
  const compact = isCompact(S)
  const sideOf = (it: SqItem) => S.dl[`sq:${it.id}`] ?? it.side
  const n = Q.items.length
  const gap = compact ? 22 : 40
  const labH = compact ? 34 : 44
  const sum = Q.items.reduce((a, it) => a + sideOf(it), 0)
  const most = Math.max(0.1, ...Q.items.map(sideOf))
  const u = Math.max(4, Math.min(compact ? 64 : 104, (box.x1 - box.x0 - 24 - gap * Math.max(0, n - 1)) / Math.max(0.1, sum), (box.y1 - box.y0 - labH - 14) / most))
  const W = sum * u + gap * Math.max(0, n - 1)
  const top = (box.y0 + box.y1) / 2 - (most * u + labH) / 2
  const bottom = top + most * u
  let x = (box.x0 + box.x1) / 2 - W / 2
  const at: Record<string, { x: number; y: number; s: number }> = {}
  for (const it of Q.items) { const sd = sideOf(it) * u; at[it.id] = { x, y: bottom - sd, s: sd }; x += sd + gap }
  return { u, at, bottom, labH }
}

/** The ladder's columns: a power on top, its value under it. */
export function ladderGeom(S: Scene, Ld: Ladder, box: Rect) {
  const compact = isCompact(S)
  const n = Math.max(1, Ld.cols.length)
  const colW = Math.min(compact ? 66 : 124, (box.x1 - box.x0 - 12) / n)
  // room above for the arrows between the powers, and below for those between the values;
  // in a short room the numbers come down a little, then the two rows close up, so it all stays inside
  const room = box.y1 - box.y0
  // a long value (100 000) is written smaller so it stays inside its own column
  const longest = Math.max(1, ...Ld.cols.map(c => Math.max(plainLen(`$${c.top}$`), plainLen(`$${c.bot}$`))))
  const size = Math.min(compact ? 22 : 31, colW * 0.42, colW / (longest * 0.55 + 0.5), room / ((Ld.topArrow ? 2.85 : 1) + (Ld.arrow ? 2.4 : 1) + 1.4))
  const above = size * (Ld.topArrow ? 2.85 : 1.0), below = size * (Ld.arrow ? 2.4 : 1.0)
  const gapY = Math.max(size * 1.4, Math.min(compact ? 62 : 88, room * 0.42, room - above - below))
  const cy = Math.max(box.y0 + above + gapY / 2, Math.min((box.y0 + box.y1) / 2 - size * 0.2, box.y1 - below - gapY / 2))
  const x = (i: number) => (box.x0 + box.x1) / 2 + (i - (n - 1) / 2) * colW
  const topY = cy - gapY / 2, botY = cy + gapY / 2
  // an arrow from just under one value to just under the next, dipping in the middle, its label under the dip
  const arcIn = colW * 0.16, arcDip = Math.min(colW * 0.26, size * 0.95)
  return { colW, size, x, topY, botY, arcIn, arcDip, arcY: botY + size * 0.62, arcTopY: topY - size * 0.72 }
}

/** A list as on the paper: one row (or two on a narrow screen), evenly spaced. */
export function stripGeom(S: Scene, St: Strip, box: Rect) {
  const compact = isCompact(S)
  const n = Math.max(1, St.items.length)
  const minW = compact ? 46 : 64
  let per = (box.x1 - box.x0 - 12) / n >= minW ? n : Math.ceil(n / 2)
  // a long item (2 × 10⁻⁴) needs a wider slot: the slot grows into spare room, then the list takes two rows, then the numbers shrink
  const longest = Math.max(1, ...St.items.map(it => plainLen(`$${it.tex}$`)))
  const per0 = (compact ? 23 : 33) * (longest * 0.62 + 1)
  if (per > 1 && per === n && (box.x1 - box.x0 - 12) / per < Math.min(per0, compact ? 74 : 124) * 0.999 && per0 > (compact ? 74 : 124)) per = Math.ceil(n / 2)
  // a list whose numbers would come out small in one row takes two rows instead
  if (n > 2 && per === n && Math.min(compact ? 23 : 33, ((box.x1 - box.x0 - 12) / per) / (longest * 0.62 + 1)) < (compact ? 17 : 22)) per = Math.ceil(n / 2)
  const rows = Math.ceil(n / per)
  const slot = Math.min((box.x1 - box.x0 - 12) / per, Math.max(compact ? 74 : 124, per0))
  const notes = St.items.some(it => it.note)
  const fitH = (box.y1 - box.y0 - 4) / ((rows - 1) * 2.9 + 1.9 + (notes ? 1.5 : 0))
  const size = Math.max(9, Math.min(compact ? 23 : 33, slot * 0.44, slot / (longest * 0.62 + 1), fitH))
  const rowH = size * 2.9
  const cy = (box.y0 + box.y1) / 2 - size * (notes ? 0.7 : 0.1)
  const at = (i: number): Vec => {
    const r = Math.floor(i / per), inRow = r < rows - 1 ? per : n - per * (rows - 1), j = i - r * per
    return [(box.x0 + box.x1) / 2 + (j - (inRow - 1) / 2) * slot, cy + (r - (rows - 1) / 2) * rowH]
  }
  return { slot, size, at }
}

const NEST_REGIONS: NRegion[] = ["N", "Z", "Q", "I"]
export const NEST_COL: Record<NRegion, string> = { N: BLUE, Z: PINK, Q: YELLOW, I: ORANGE }
export const NEST_NAME: Record<NRegion, string> = { N: "Natural", Z: "Integers", Q: "Rational", I: "Irrational" }
/** The families' boxes (rational holding integers holding natural; irrational beside, or under on a narrow screen), the room for numbers in each, and the tray. */
/** The bracket grid: a head row and a head column, then the cells, centred in its room. */
export function xgridGeom(S: Scene, X: XGrid, box: Rect) {
  const compact = isCompact(S)
  const nc = X.across.length, nr = X.down.length
  const longest = Math.max(2, ...X.across.map(t => plainLen(`$${t}$`)), ...X.cells.flat().map(t => (t ? plainLen(`$${t}$`) : 0)))
  const size = Math.min(compact ? 24 : 34, (box.y1 - box.y0) / ((nr + 1) * 1.95))
  const cw = Math.min((box.x1 - box.x0 - 20) / (nc + 0.9), Math.max(size * 4.4, longest * size * 0.62 + size * 1.8))
  const hw = cw * 0.9, ch = size * 1.95
  const W = hw + nc * cw, H = (nr + 1) * ch
  const left = (box.x0 + box.x1) / 2 - W / 2, top = (box.y0 + box.y1) / 2 - H / 2
  const cell = (r: number, c: number): Vec => [left + hw + (c + 0.5) * cw, top + (r + 1.5) * ch]
  const headA = (c: number): Vec => [left + hw + (c + 0.5) * cw, top + ch * 0.5]
  const headD = (r: number): Vec => [left + hw * 0.5, top + (r + 1.5) * ch]
  return { size, cw, hw, ch, left, top, W, H, cell, headA, headD }
}

/** How far a rod's end is drawn from where it was measured: a deviation is drawn at least 7% of the rod, so the band can be seen. */
export function rodAmp(r: Rod) { return Math.max(1, (0.07 * r.v) / Math.max(1e-9, r.hi - r.v)) }
/** A rod's drawn length (in its units, the deviation made bigger) for a state from -1 to 1. */
export function rodLen(r: Rod, s: number) { return r.v + rodAmp(r) * (s < 0 ? s * (r.v - r.lo) : s * (r.hi - r.v)) }
export function rodsGeom(S: Scene, R: Rods, box: Rect) {
  const compact = isCompact(S)
  const named = R.mode === "stack" && R.rods.some(r => r.name)
  const nameW = named ? (compact ? 70 : 118) : 0
  const pad = compact ? 14 : 34
  const x0 = box.x0 + pad + nameW, x1 = box.x1 - pad
  const most = R.mode === "end" ? R.rods.reduce((s, r) => s + rodLen(r, 1), 0) : Math.max(...R.rods.map(r => rodLen(r, 1)))
  const k = (x1 - x0) / Math.max(1e-9, most)
  // end to end with bands: each rod on its own row, starting where the one above ends (so no band covers the next rod)
  const stair = R.mode === "end" && R.bands
  const rowsN = R.mode === "end" && !stair ? 1 : R.rods.length
  const sz = compact ? 18 : 22
  const ends = R.bands && R.rods.some(r => r.loTex || r.hiTex)
  // room for what is written round the rods: names over them (end to end), a gap brace over the top row, bound numbers and a total brace under
  const above = (R.mode === "end" && R.rods.some(r => r.name) ? sz * 1.4 : 0) + (R.mode === "stack" && R.brace ? 14 + sz * 1.6 : 0) + 4
  const below = (ends ? sz * 1.7 : 4) + (R.mode === "end" && R.brace ? 14 + sz * 1.9 : 0)
  const room = Math.max(40, box.y1 - box.y0 - above - below)
  const h = Math.max(16, Math.min(compact ? 30 : 40, room / (rowsN * (stair ? 3 : 2.6) - (stair ? 2 : 1.6) + 0.4)))
  const gapR = h * (stair ? 2 : 1.6)
  const total = rowsN * h + (rowsN - 1) * gapR
  const top = box.y0 + above + Math.max(0, (room - total) / 2)
  const y = (i: number) => top + (R.mode === "end" && !stair ? 0 : i) * (h + gapR)
  /** where each rod starts and ends now (drawn) */
  const spans: Record<string, { xa: number; xb: number; lo: number; hi: number; y: number }> = {}
  let at = x0
  R.rods.forEach((r, i) => {
    const s = R.st[r.id]?.v ?? 0
    const xa = R.mode === "end" ? at : x0
    const xb = xa + rodLen(r, s) * k
    spans[r.id] = { xa, xb, lo: xa + rodLen(r, -1) * k, hi: xa + rodLen(r, 1) * k, y: y(i) }
    at = xb
  })
  return { x0, x1, k, h, y, spans, nameX: x0 - (compact ? 12 : 20) }
}

export function rectGeom(S: Scene, P: RectP, box: Rect) {
  const compact = isCompact(S)
  const amp = (v: number, lo: number, hi: number) => (P.exact ? 1 : Math.max(1, (0.08 * v) / Math.max(1e-9, Math.max(hi - v, v - lo))))
  const aw = amp(P.w, P.wLo, P.wHi), ah = amp(P.h, P.hLo, P.hHi)
  const len = (v: number, lo: number, hi: number, a: number, s: number) => v + a * (s < 0 ? s * (v - lo) : s * (hi - v))
  const wMax = len(P.w, P.wLo, P.wHi, aw, 1), hMax = len(P.h, P.hLo, P.hHi, ah, 1)
  const lsz = (compact ? 18 : 22) * 1.12
  const sideW = P.hTex ? plainLen(`$${P.hTex}$`) * lsz * 0.55 + 24 : 0
  const padX = Math.max(compact ? 44 : P.exact ? 64 : 80, sideW), padY = compact ? 30 : P.exact ? 32 : 42
  // never so big that it fills the board: the longer side is at most about 420 px
  const k = Math.min((box.x1 - box.x0 - 2 * padX) / wMax, (box.y1 - box.y0 - 2 * padY) / hMax, (compact ? 260 : 420) / Math.max(wMax, hMax))
  // the rectangle as measured sits in the middle; it grows to the right and down from its top-left corner
  const left = (box.x0 + box.x1) / 2 - (P.w * k) / 2, top = (box.y0 + box.y1) / 2 - (P.h * k) / 2 - (hMax - P.h) * k * 0.5
  const W = (s: number) => len(P.w, P.wLo, P.wHi, aw, s) * k
  const H = (s: number) => len(P.h, P.hLo, P.hHi, ah, s) * k
  return { k, left, top, W, H, w: W(P.sw.v), h: H(P.sh.v) }
}

export function mbarGeom(S: Scene, M: MBars, box: Rect) {
  const compact = isCompact(S)
  const alone = (r: MRow) => M.rows.filter(x => x.line === r.line).length === 1
  const named = M.rows.some(r => (r.name || r.nameTex) && alone(r))
  // the longest name on its own line sets how much room the names need
  const longName = Math.max(0, ...M.rows.filter(r => alone(r)).map(r => plainLen(r.nameTex ?? r.name ?? "")))
  const nameW = named ? Math.max(compact ? 56 : 90, longName * (compact ? 9 : 12) + 18) : 0
  const pad = compact ? 12 : 34
  const avail = box.x1 - box.x0 - nameW - 2 * pad
  const k = Math.min(avail / M.span, compact ? 90 : 140)
  const W = M.span * k
  const x0 = (box.x0 + box.x1) / 2 - W / 2 + nameW / 2
  const sz = compact ? 18 : 22
  const upBrace = M.braces.some(b => b.side === "up" && b.line === 0)
  const topMark = M.marks.some(m => m.top && m.line === 0)
  const last = M.lines - 1
  const under = M.marks.some(m => m.bot && m.line === last) || M.rows.some(r => r.line === last && (r.name || r.nameTex) && !alone(r))
  // a long question card on a small screen can wrap a line more than the board allows for: keep a little more room under it
  const above = Math.max(upBrace ? 18 + sz * 1.5 : 0, topMark ? sz * 1.5 : 0) + 4 + (S.question && compact && (upBrace || topMark) ? sz * 1.2 : 0)
  const below = (under ? sz * 1.6 : 0) + (M.braces.some(b => b.side === "down") ? 18 + sz * 1.5 : 0) + 4
  const room = Math.max(30, box.y1 - box.y0 - above - below)
  // between lines: room for a brace or names under the line above
  const g0 = M.lines > 1 ? sz * 2.3 : 0
  const bh = Math.max(16, Math.min(compact ? 40 : 54, (room - (M.lines - 1) * g0) / M.lines, room / (M.lines + 1.5 * (M.lines - 1))))
  const gapL = Math.max(bh * 1.5, g0)
  const total = M.lines * bh + (M.lines - 1) * gapL
  const y0 = box.y0 + above + Math.max(0, (room - total) / 2)
  const y = (line: number) => y0 + line * (bh + gapL)
  const X = (u: number) => x0 + u * k
  return { k, x0, W, bh, y, X, nameX: x0 - (compact ? 12 : 20), alone }
}
/** Sample points of each region, best (furthest from any edge) first, for a board of this size: worked out once per size. */
const regionCache = new Map<string, Record<number, { p: Vec; c: number }[]>>()
function regionPoints(key: string, x0: number, y0: number, W: number, H: number, circles: { c: Vec; r: number }[], avoid: Vec[] = [], avoidR = 0) {
  const hit = regionCache.get(key)
  if (hit) return hit
  const out: Record<number, { p: Vec; c: number }[]> = {}
  const st = Math.max(4, W / 60)
  for (let y = y0 + st / 2; y < y0 + H; y += st) for (let x = x0 + st / 2; x < x0 + W; x += st) {
    let m = 0, c = Math.min(x - x0, x0 + W - x, y - y0, y0 + H - y)
    circles.forEach((k, i) => { const d = Math.hypot(x - k.c[0], y - k.c[1]); if (d < k.r) m |= 1 << i; c = Math.min(c, Math.abs(d - k.r)) })
    // keep clear of the sets' letters
    for (const a of avoid) c = Math.min(c, Math.max(0, Math.hypot(x - a[0], y - a[1]) - avoidR))
    ;(out[m] ??= []).push({ p: [x, y], c })
  }
  for (const k of Object.keys(out)) out[Number(k)].sort((a, b) => b.c - a.c)
  if (regionCache.size > 40) regionCache.clear()
  regionCache.set(key, out)
  return out
}
/** Where the Venn board's rectangle, circles and regions are. */
export function setsGeom(S: Scene, V: Sets, box: Rect) {
  const compact = isCompact(S)
  const tray = V.drag || V.items.some(i => i.at === null)
  const sz0 = compact ? 18 : 23
  const trayH = tray ? sz0 * 2.6 : 0
  const availH = box.y1 - box.y0 - trayH - 6
  const availW = box.x1 - box.x0 - sz0 * 1.8
  let H = Math.min(availH, availW / 1.55), W = H * 1.55
  if (W > availW) { W = availW; H = W / 1.55 }
  const sz = Math.max(13, Math.min(V.steady && !compact ? 30 : sz0, H / (V.steady && V.shape === "three" ? 10.5 : 9)))
  const x0 = (box.x0 + box.x1) / 2 - W / 2 + sz * 0.4
  const y0 = box.y0 + 3 + Math.max(0, (availH - H) / 2)
  const cx = x0 + W / 2, cy = y0 + H / 2
  let circles: { c: Vec; r: number }[]
  if (V.shape === "one") { const r = H * 0.36; circles = [{ c: [cx, cy], r }] }
  else if (V.shape === "inside") { const r = H * 0.4, r2 = r * 0.46; circles = [{ c: [cx, cy], r }, { c: [cx + r * 0.26, cy + r * 0.06], r: r2 }] }
  else if (V.shape === "three" && V.steady) { const r = H * 0.3; circles = [[-0.15, -0.13], [0.15, -0.13], [0, 0.14]].map(([x, y]) => ({ c: [cx + x * H, cy + y * H] as Vec, r })) }
  else if (V.shape === "three") { const r = Math.min(H * 0.29, W * 0.2); circles = [{ c: [cx - r * 0.58, cy - r * 0.42], r }, { c: [cx + r * 0.58, cy - r * 0.42], r }, { c: [cx, cy + r * 0.52], r }] }
  else { const r = Math.min(H * 0.37, W * 0.24); circles = [{ c: [cx - r * 0.62, cy], r }, { c: [cx + r * 0.62, cy], r }] }
  const maskAt = (p: Vec): number | null => {
    if (p[0] < x0 || p[0] > x0 + W || p[1] < y0 || p[1] > y0 + H) return null
    let m = 0
    circles.forEach((k, i) => { if (Math.hypot(p[0] - k.c[0], p[1] - k.c[1]) < k.r) m |= 1 << i })
    return m
  }
  const names = circles.map((k, i) => setNameAt(V, i, k))
  const trayY = y0 + H + trayH / 2 + 4
  // (steady: its places are worked out once, on a board 200 high, and grow and shrink with it)
  const kk = H / 200
  const slots = V.steady ? steadySlots(V, W / kk, circles.map(k => ({ c: [(k.c[0] - x0) / kk, (k.c[1] - y0) / kk] as Vec, r: k.r / kk })), kk, [x0, y0])
    : slotsOn([x0, y0, W, H].map(v => Math.round(v)).join(",") + V.shape, x0, y0, W, H, circles, names, sz)
  return { sz, x0, y0, W, H, circles, maskAt, slots, trayY, tray }
}
/** Outside the circles: a corner for each of the first four, then beside those. From the middle, in heights of the board. */
const CORNERS: Vec[] = [[0.67, 0.4], [-0.67, 0.4], [0.67, -0.4], [-0.67, -0.4], [0.5, 0.42], [-0.5, 0.42], [0.67, 0.24], [-0.67, 0.24]]
/** People outside the circles: a crowd in the bottom right corner. */
const CROWD: Vec[] = [[0.7, 0.42], [0.61, 0.42], [0.7, 0.33], [0.52, 0.42], [0.61, 0.33], [0.7, 0.24], [0.43, 0.42], [0.7, 0.15], [0.6, 0.24]]
/** Numbers inside two circles, and inside three: for each part, where one, two, three ... of them go. */
const IN2 = (x: number): Vec[][] => [[[x, 0]], [[x - 0.085, 0], [x + 0.085, 0]], [[x, -0.1], [x - 0.085, 0.06], [x + 0.085, 0.06]], [[x - 0.085, -0.085], [x + 0.085, -0.085], [x - 0.085, 0.085], [x + 0.085, 0.085]], [[x - 0.085, -0.16], [x + 0.085, -0.16], [x - 0.085, 0], [x + 0.085, 0], [x, 0.16]], [[x - 0.085, -0.17], [x + 0.085, -0.17], [x - 0.085, 0], [x + 0.085, 0], [x - 0.085, 0.17], [x + 0.085, 0.17]]]
const flip = (l: Vec[][]): Vec[][] => l.map(ps => ps.map(([x, y]) => [-x, y] as Vec))
const A3: Vec[][] = [[[-0.3, -0.19]], [[-0.26, -0.27], [-0.34, -0.12]], [[-0.2, -0.32], [-0.33, -0.235], [-0.35, -0.095]]], AC3: Vec[][] = [[[-0.18, 0.068]], [[-0.213, 0.012], [-0.147, 0.124]]]
const PLACES: Record<string, Record<number, Vec[][]>> = {
  two: { 1: IN2(-0.37), 2: IN2(0.37), 3: [[[0, 0]], [[0, -0.09], [0, 0.09]], [[0, -0.165], [0, 0], [0, 0.165]]] },
  three: { 1: A3, 2: flip(A3), 3: [[[0, -0.25]], [[-0.068, -0.235], [0.068, -0.235]], [[0, -0.325], [-0.07, -0.215], [0.07, -0.215]]], 5: AC3, 6: flip(AC3), 7: [[[0, -0.04]]], 4: [[[0, 0.31]], [[-0.075, 0.31], [0.075, 0.31]], [[-0.1, 0.27], [0.1, 0.27], [0, 0.365]]] },
}
function steadySlots(V: Sets, W: number, circles: { c: Vec; r: number }[], k: number, o: Vec) {
  const inner = slotsOn(`steady${V.shape}${Math.round(W)}`, 0, 0, W, 200, circles, circles.map((c, i) => setNameAt(V, i, c)), 22)
  const put = (q: Vec): Vec => [o[0] + q[0] * k, o[1] + q[1] * k]
  const places = V.people && !V.numbers ? undefined : PLACES[V.shape]
  return (m: number, n: number): Vec[] => (n > 0 && places?.[m]?.[n - 1] ? places[m][n - 1].map(q => put([W / 2 + q[0] * 200, 100 + q[1] * 200])) : m === 0 ? (V.people && !V.numbers ? CROWD : CORNERS).slice(0, n).map(q => put([W / 2 + q[0] * 200, 100 + q[1] * 200])) : inner(m, n, V.people ? 18.5 : 36).map(put))
}
function slotsOn(key: string, x0: number, y0: number, W: number, H: number, circles: { c: Vec; r: number }[], names: Vec[], sz: number) {
  const pts = regionPoints(key, x0, y0, W, H, circles, names, sz * 1.3)
  /** k places in a region: a tidy grid round its best place when it fits, else spread as far from the edges as can be, `sp` apart. */
  const slots = (m: number, k: number, sp: number): Vec[] => {
    const list = pts[m] ?? []
    const a = list[0]?.p
    if (a && k > 1) {
      const cols = Math.ceil(Math.sqrt(k * 1.4)), rows = Math.ceil(k / cols)
      for (let gap = sp; gap > sp * 0.55; gap *= 0.88) {
        const grid: Vec[] = Array.from({ length: k }, (_, i) => {
          const r = Math.floor(i / cols), inRow = Math.min(cols, k - r * cols)
          return [a[0] + ((i % cols) - (inRow - 1) / 2) * gap * 1.15, a[1] + (r - (rows - 1) / 2) * gap] as Vec
        })
        const fits = grid.every(q => {
          let mm = 0
          circles.forEach((kk, i) => { const d = Math.hypot(q[0] - kk.c[0], q[1] - kk.c[1]); if (d < kk.r) mm |= 1 << i })
          const clear = Math.min(q[0] - x0, x0 + W - q[0], q[1] - y0, y0 + H - q[1], ...circles.map(kk => Math.abs(Math.hypot(q[0] - kk.c[0], q[1] - kk.c[1]) - kk.r)), ...names.map(nn => Math.hypot(q[0] - nn[0], q[1] - nn[1]) - sz * 1.1))
          return mm === m && clear > gap * 0.42
        })
        if (fits) return grid
      }
    }
    for (let gap = sp; gap > 4; gap *= 0.82) {
      const got: Vec[] = []
      for (const q of list) {
        if (got.every(g => Math.hypot(g[0] - q.p[0], g[1] - q.p[1]) >= gap)) got.push(q.p)
        if (got.length === k) return got
      }
    }
    return list.slice(0, k).map(q => q.p)
  }
  return slots
}
/** The ring that picks somebody: how long each of its `n` jumps takes (slower and slower), and all of them. */
const pickHop = (i: number, n: number) => 0.17 + 0.32 * (i / Math.max(1, n - 1)) ** 2
export const pickSecs = (n: number) => Array.from({ length: n }, (_, i) => pickHop(i, n)).reduce((a, b) => a + b, 0)
/** Which of its dots the ring is on or going to, where it came from, and how far along it is. */
export function pickAt(path: [number, number][], t: number): { from: [number, number]; to: [number, number]; e: number; still: boolean } {
  const n = path.length - 1
  let left = Math.max(0, t)
  for (let i = 0; i < n; i++) {
    const d = pickHop(i, n)
    if (left < d) { const u = clamp(left / (d * 0.62), 0, 1); return { from: path[i], to: path[i + 1], e: u * u * (3 - 2 * u), still: false } }
    left -= d
  }
  return { from: path[n], to: path[n], e: 1, still: true }
}
/** Where a set's letter goes: by its circle's top corner (the third set's under its bottom left; a subset's inside the big circle). */
export function setNameAt(V: Sets, i: number, k: { c: Vec; r: number }): Vec {
  if (V.shape === "inside" && i === 1) return [k.c[0] - k.r * 0.55, k.c[1] - k.r * 0.95]
  const left = V.shape === "inside" ? i === 0 : i !== 1
  const below = V.shape === "three" && i === 2
  return [k.c[0] + (left ? -1 : 1) * k.r * 0.78, k.c[1] + (below ? 1 : -1) * k.r * 0.86]
}
/** Where each element of the Venn board sits (its region's places, or the tray). */
export function setItemPlaces(V: Sets, g: ReturnType<typeof setsGeom>): Record<string, Vec> {
  const out: Record<string, Vec> = {}
  const by: Record<number, SItem[]> = {}
  const tray: SItem[] = []
  for (const it of V.items) { if (it.at === null) tray.push(it); else (by[it.at] ??= []).push(it) }
  for (const [m, list] of Object.entries(by)) {
    // in reading order: the places top to bottom, left to right, the elements as listed
    const sl = V.steady && m === "0" ? g.slots(0, list.length, 0) : g.slots(Number(m), list.length, g.sz * 1.8).slice().sort((p, q) => (Math.abs(p[1] - q[1]) > g.sz * 0.5 ? p[1] - q[1] : p[0] - q[0]))
    list.forEach((it, i) => { out[it.id] = sl[i] ?? sl[0] ?? [g.x0, g.y0] })
  }
  const span = g.sz * 2.1
  tray.forEach((it, i) => { out[it.id] = [g.x0 + g.W / 2 + (i - (tray.length - 1) / 2) * span, g.trayY] })
  return out
}

/** The gap between two tiles, in units. */
const TILE_GAP = 0.32
/** A tile's size in units: [length, height] (a bar's length follows its fill). */
export function tileSize(S: Scene, t: ATile): [number, number] {
  if (t.k === "1") return [1, 1]
  if (t.k === "x2") { const sd = S.dl[`tf:${t.id}`] ?? (t.fill ?? XLEN); return [sd, sd] }
  const base = t.k === "x" ? XLEN : YLEN
  return [S.dl[`tf:${t.id}`] ?? (t.fill ?? base), 1]
}
/** The size of the letter or number in a tile. */
export const tileNum = (S: Scene, t: ATile, u: number) => Math.min(u * (t.k === "x2" ? 0.9 : 0.72), (isCompact(S) ? 18 : 22) * 1.1)
/** Where each tile sits (its top-left corner) and the size of a unit, rows from the top (or on the two pans of a balance). */
export function atilesGeom(S: Scene, T: ATiles, box: Rect) {
  const compact = isCompact(S)
  const W = box.x1 - box.x0, H = box.y1 - box.y0
  const gap = TILE_GAP, ggap = T.block ? 0.8 : 1.3, rgap = T.block ? gap : 0.9
  const live = T.tiles
  const at: Record<string, Vec> = {}
  if (T.balance) {
    const sides: ("L" | "R")[] = ["L", "R"]
    // each pan holds its tiles in rows of at most `perRow` units
    const panW = (W * 0.42)
    const fit = T.balance.fit
    const want = fit ? Math.max(fit.L, fit.R, 4) : Math.max(...sides.map(sd => live.filter(t => (t.side ?? "L") === sd).reduce((a, t) => a + tileSize(S, t)[0] + gap, 0)), 4)
    const u = Math.max(8, Math.min(compact ? 22 : fit ? 42 : 30, (panW / Math.min(want, 9)), (H * 0.42) / 3))
    const perRow = panW / u
    const tilt = S.dl.btilt ?? T.balance.tilt
    const cx = (box.x0 + box.x1) / 2, beamY = box.y0 + H * 0.62
    const arm = W * 0.27
    const ang = tilt * 0.16
    const panAt = (sd: "L" | "R"): Vec => { const k = sd === "L" ? -1 : 1; return [cx + k * arm * Math.cos(ang), beamY + k * arm * Math.sin(ang)] }
    // each tray as wide as its widest row of tiles, with a little room either end
    const pw: Record<"L" | "R", number> = { L: arm * 0.7, R: arm * 0.7 }
    for (const sd of sides) {
      const pc = panAt(sd)
      let x = 0, y = 0, rowH = 1
      const mine = live.filter(t => (t.side ?? "L") === sd)
      const rows: { t: ATile; x: number; y: number }[] = []
      for (const t of mine) {
        const [l, h] = tileSize(S, t)
        if (x > 0 && x + l > perRow) { y += rowH + gap; x = 0; rowH = 1 }
        rows.push({ t, x, y }); x += l + gap; rowH = Math.max(rowH, h)
      }
      // the first row sits on the pan and the rest stack above it, each row centred (a full row under a short one)
      const rowW: Record<number, number> = {}, rowHt: Record<number, number> = {}
      for (const r of rows) { const [l, h] = tileSize(S, r.t); rowW[r.y] = Math.max(rowW[r.y] ?? 0, r.x + l); rowHt[r.y] = Math.max(rowHt[r.y] ?? 1, h) }
      for (const r of rows) at[r.t.id] = [pc[0] - (rowW[r.y] * u) / 2 + r.x * u, pc[1] - 8 - (r.y + rowHt[r.y]) * u]
      pw[sd] = Math.max(pw[sd], (fit ? Math.min(perRow, fit[sd]) : Math.max(0, ...Object.values(rowW))) * u + 1.2 * u)
    }
    return { u, goal: u, at, beamY, cx, arm, ang, panAt, pw }
  }
  // rows: tiles in order, a wider gap between groups; each row centred
  const nRows = Math.max(1, ...live.map(t => (t.row ?? 0) + 1))
  const rowsOf = Array.from({ length: nRows }, (_, r) => live.filter(t => (t.row ?? 0) === r))
  const widths = rowsOf.map(rw => rw.reduce((a, t, i) => a + tileSize(S, t)[0] + (i ? (rw[i - 1].g !== t.g ? ggap : gap) : 0), 0))
  const heights = rowsOf.map(rw => Math.max(1, ...rw.map(t => tileSize(S, t)[1])))
  const totalH = heights.reduce((a, h) => a + h, 0) + (nRows - 1) * rgap, [fitW, fitH] = T.fit ?? [0, 0]
  // (the size of a unit eases to what it should be: a tile that comes or goes never makes the others jump)
  const goal = Math.max(8, Math.min(compact ? 32 : 48, (W - 24) / Math.max(4, fitW, ...widths), (H - 20) / Math.max(1.5, Math.max(fitH, totalH) + 0.9))), u = S.dl.tu ?? goal
  let y = (box.y0 + box.y1) / 2 - (Math.max(fitH, totalH) * u) / 2
  rowsOf.forEach((rw, r) => {
    let x = (box.x0 + box.x1) / 2 - ((T.block ? Math.max(...widths) : fitW || widths[r]) * u) / 2
    rw.forEach((t, i) => {
      if (i) x += (rw[i - 1].g !== t.g ? ggap : gap) * u
      const [l, h] = tileSize(S, t)
      at[t.id] = [x, y + ((heights[r] - h) * u) / 2]
      x += l * u
    })
    y += (heights[r] + rgap) * u
  })
  return { u, goal, at, beamY: 0, cx: (box.x0 + box.x1) / 2, arm: 0, ang: 0, panAt: (): Vec => [0, 0], pw: { L: 0, R: 0 } }
}
/** It is asked which side of its one circle the numbers are on (an arrow each side breathes). */
export const ilineSides = (I: ILine | null) => !!I && I.ends.length === 1 && (I.tap === "side" || (I.tap === "draw" && I.n === 1 && !I.dir))
/** Where the inequality line is: its numbers along it, the line's height, the circles' size. */
export function ilineGeom(S: Scene, I: ILine, box: Rect) {
  const compact = isCompact(S)
  const sz = compact ? 15 : 19
  const pad = compact ? 26 : 48
  const x0 = box.x0 + pad, x1 = box.x1 - pad - (I.v ? sz : 0)
  // (a new range is glided to: the numbers slide along, and the ones past the ends fade)
  const a = S.dl.ila ?? I.a, b = S.dl.ilb ?? I.b, moving = clamp((Math.abs(a - I.a) + Math.abs(b - I.b)) * 4, 0, 1)
  const unit = (x1 - x0) / Math.max(1, b - a)
  const y = box.y0 + (box.y1 - box.y0) * 0.5
  const P = (v: number): Vec => [x0 + (v - a) * unit, y]
  const valueAt = (x: number) => a + (x - x0) / unit
  const every = (x1 - x0) / Math.max(1, I.b - I.a) < sz * 1.7 ? 2 : 1
  /** the numbers marked on it, and how clearly each shows */
  const marks: { v: number; e: number }[] = []
  for (let v = Math.min(Math.floor(a), Math.ceil(I.a)); v <= Math.max(Math.ceil(b), Math.floor(I.b)); v++) {
    const e = clamp(1 - Math.max(a - v, v - b, 0) * 3, 0, 1) * (v >= I.a && v <= I.b ? 1 : moving)
    if (e > 0) marks.push({ v, e })
  }
  return { sz, x0, x1, y, unit, P, valueAt, every, marks, r: compact ? 7 : 9 }
}
/** Where the graph is drawn: square units filling its room, room left for the numbers on the axes. */
export function curveGeom(S: Scene, C: Curve, box: Rect) {
  const compact = isCompact(S)
  const sz = compact ? 13 : 17
  const padL = sz * 2.4, padR = sz * 2.2, padT = sz * 1.1, padB = sz * 1.4
  const W = box.x1 - box.x0 - padL - padR, H = box.y1 - box.y0 - padT - padB
  const unit = Math.max(4, Math.min(W / (C.x1 - C.x0), H / (C.y1 - C.y0)))
  const w = unit * (C.x1 - C.x0), h = unit * (C.y1 - C.y0)
  const X0 = box.x0 + padL + (W - w) / 2, Y0 = box.y0 + padT + (H - h) / 2
  const P = (x: number, y: number): Vec => [X0 + (x - C.x0) * unit, Y0 + (C.y1 - y) * unit]
  const xAt = (px: number) => C.x0 + (px - X0) / unit
  const every = unit < sz * 0.9 ? 5 : unit < sz * 1.7 ? 2 : 1
  return { sz, unit, P, xAt, every, X0, X1: X0 + w, Y0, Y1: Y0 + h }
}
/**
 * How tall a sequence is, in the units the layout shares out (patterns over
 * it take more). `cut` leaves things out when the room is short: 1 the
 * positions row, 2 the second differences, 3 every hop, 4 the patterns.
 */
function seqUnits(Q: Seq, cut = 0) {
  const spare = (r: SRow, k: number) => k === 0 && (r.id === "n" || r.id === "pn") && Q.rows.length >= 2 && !Q.downs.some(d => d.from === r.id || d.to === r.id)
  const rows = Q.rows.filter((r, k) => !(cut >= 1 && spare(r, k)))
  const hops = cut >= 3 ? [] : cut >= 2 ? Q.hops.filter(h => !h.level) : Q.hops
  const pats = cut >= 4 ? [] : Q.pats
  const lv = (id: string) => Math.max(0, ...hops.filter(h => h.row === id && !h.below).map(h => (h.level ?? 0) + 1))
  const lvB = (id: string) => Math.max(0, ...hops.filter(h => h.row === id && h.below).map(h => (h.level ?? 0) + 1))
  const patH = pats.length ? Math.max(1, ...pats.flatMap(p => p.dots.map(d => d.y + 1))) : 0
  let u = pats.length ? patH * 0.85 + 1.7 : 0
  rows.forEach((r, k) => {
    u += (lv(r.id) + lvB(r.id)) * 1.25 + 1.5
    const next = rows[k + 1]
    if (next) u += Q.downs.some(d => d.from === r.id && d.to === next.id) ? 1.6 : 0.35
  })
  return { u: u + 0.4, lv, lvB, patH, rows, hops, pats }
}
const seqWeight = (Q: Seq | null) => (Q ? 0.3 + 0.13 * seqUnits(Q).u : 1)
/** Where a sequence's columns, rows, hops and patterns are. */
export function seqGeom(S: Scene, Q: Seq, box: Rect, L?: Layout) {
  const compact = isCompact(S)
  const n = Math.max(1, Q.cols)
  const labels = Q.rows.map(r => (r.label ? plainLen(r.label) : 0))
  const labW = Math.max(...labels) > 0 ? Math.min(compact ? 74 : 150, Math.max(...labels) * (compact ? 7.2 : 9.6) + 18) : 0
  const W = box.x1 - box.x0 - labW - 8
  const colW = Math.min(compact ? 66 : 124, W / n)
  const longest = Math.max(1, ...Q.rows.flatMap(r => r.cells.map(c => (c ? plainLen(`$${c}$`) : 1))))
  // never into the working under it (a small phone under a long question card has no room left at all)
  const H = Math.min(box.y1, L && S.eqFn ? L.eqTop - 6 : Infinity) - box.y0
  // in a short room, leave out what helps least until the numbers can be read; with no room, nothing
  const least = compact ? 11 : 14
  let cut = 0
  while (cut < 4 && H / seqUnits(Q, cut).u < least) cut++
  const none = H / seqUnits(Q, 4).u < least * 0.8
  const fit = seqUnits(Q, cut)
  const { u, lv, lvB, patH } = fit
  const rows = none ? [] : fit.rows, hops = none ? [] : fit.hops, pats = none ? [] : fit.pats
  const size = Math.max(9, Math.min(compact ? 22 : 34, colW * 0.42, colW / (longest * 0.6 + 0.7), H / u))
  // the labels and the columns centred together
  const x0 = (box.x0 + box.x1) / 2 - (labW + n * colW) / 2 + labW
  const x = (i: number) => x0 + colW * (i + 0.5)
  let y = box.y0 + (H - u * size) / 2 + 0.2 * size
  const patW = pats.length ? Math.max(1, ...pats.flatMap(p => p.dots.map(d => d.x + 1))) : 1
  const d = Math.min(size * 0.85, (colW * 0.88) / Math.max(1, patW - 0.2))
  const patTop = y + (patH * size * 0.85 - patH * d)
  if (pats.length) y += patH * size * 0.85 + 1.7 * size
  const rowY: Record<string, number> = {}
  rows.forEach((r, k) => {
    y += lv(r.id) * 1.25 * size
    rowY[r.id] = y + 0.75 * size
    y += (1.5 + lvB(r.id) * 1.25) * size
    const next = rows[k + 1]
    if (next) y += (Q.downs.some(q => q.from === r.id && q.to === next.id) ? 1.6 : 0.35) * size
  })
  /** a hop's ends and its top: level 0 from term to term, each level up between the middles of the hops under it */
  const hop = (h: SHop) => {
    const L = h.level ?? 0
    const xa = x(h.i) + (L * colW) / 2 + colW * 0.14, xb = x(h.i + 1) + (L * colW) / 2 - colW * 0.14
    if (h.below) {
      const yb = rowY[h.row] + size * (0.62 + L * 1.25)
      return { xa, xb, yb, top: yb + size * 0.62, dir: 1 }
    }
    const yb = rowY[h.row] - size * (0.62 + L * 1.25)
    return { xa, xb, yb, top: yb - size * 0.62, dir: -1 }
  }
  return { size, colW, x, rowY, patTop, d, patH, labX: x0 - labW / 2 - 4, hop, rows, hops, pats }
}
/** Where the function machine's boxes are: a column each, the top row and the undo row under it. */
export function fmachGeom(S: Scene, F: FMach, box: Rect) {
  const compact = isCompact(S)
  const n = F.top.length
  const W = box.x1 - box.x0, H = box.y1 - box.y0
  const colW = Math.min(compact ? 92 : 150, W / n)
  const x = (i: number) => (box.x0 + box.x1) / 2 + (i - (n - 1) / 2) * colW
  // how far the undo row has made its room: the top row moves up for it smoothly
  const two = S.dl.fmTwo ?? (F.bot.some(b => b) ? 1 : 0)
  // a short room (a small phone under working) draws the machine smaller rather than over the working
  const need = two * (compact ? 86 : 116) + (compact ? 36 : 48) + 8
  const k = clamp(H / need, 0.6, 1)
  const gap = Math.min(compact ? 86 : 116, H * 0.5) * (1 + (Math.min(1, k + 0.15) - 1) * two)
  const yTop = (box.y0 + box.y1) / 2 - (gap / 2) * two
  // (a rule inside a box, 2 - 6x: the boxes widen for it, and what still doesn't fit is written smaller)
  const sz0 = (compact ? 18 : 24) * k, wide = Math.max(1, ...F.top.filter(b => b.kind === "op").map(b => measure(b.tex, sz0).w))
  const opW = Math.max(Math.min(colW * 0.62, compact ? 56 : 86) * k, Math.min(wide + 14, colW * 0.76))
  const sz = sz0 * Math.min(1, (opW - 10) / wide), opH = (compact ? 36 : 48) * k, valR = (compact ? 19 : 27) * k
  return { x, yTop, yBot: yTop + gap, sz, opW, opH, valR, colW }
}

/** Where the area box's parts are. */
export function aboxGeom(S: Scene, A: ABox, box: Rect) {
  const compact = isCompact(S)
  const sz = compact ? 17 : 22
  const labL = Math.max(...A.rows.map(r => measure(r.tex, sz).w)) + 16
  const labT = sz * 1.6
  const Wu = A.even ? A.cols.length : A.cols.reduce((a, c) => a + c.w, 0)
  const Hu = A.even ? A.rows.length : A.rows.reduce((a, r) => a + r.w, 0)
  const k = Math.min((box.x1 - box.x0 - labL - 16) / Wu, (box.y1 - box.y0 - labT - 10) / Hu, compact ? 70 : 96)
  const W = Wu * k, H = Hu * k
  const x0 = (box.x0 + box.x1) / 2 - W / 2 + labL / 2, y0 = (box.y0 + box.y1) / 2 - H / 2 + labT / 2
  const xs = [x0], ys = [y0]
  A.cols.forEach(c => xs.push(xs[xs.length - 1] + (A.even ? 1 : c.w) * k))
  A.rows.forEach(r => ys.push(ys[ys.length - 1] + (A.even ? 1 : r.w) * k))
  return { sz, x0, y0, W, H, xs, ys, k }
}

/** Where the scale is: its ends, which way it runs (d, towards bigger numbers) and its numbers' side (n). */
export function scaleGeom(S: Scene, Sc: Scale, box: Rect) {
  const compact = isCompact(S)
  const sz = compact ? 16 : 20
  const a = S.dl.sca ?? Sc.a, b = S.dl.scb ?? Sc.b
  const t = S.dl.sct ?? (scaleLies(S, Sc, box) ? 1 : 0)
  const ang = (t * Math.PI) / 2
  const d: Vec = [Math.sin(ang), -Math.cos(ang)]
  const n: Vec = [Math.cos(ang), Math.sin(ang)]
  const W = box.x1 - box.x0, H = box.y1 - box.y0
  const tw = compact ? 15 : 20
  const top = sz * 1.1 + (Sc.unit ? sz * 1.6 : 0), bot = sz * 0.9 + (Sc.tube ? tw * 1.9 : 0)
  const lenV = Math.max(40, H - top - bot)
  const cV: Vec = [box.x0 + W * 0.5 + sz * 1.4, box.y0 + top + lenV / 2]
  const padH = compact ? 24 : 46
  const lenH = Math.max(60, W - padH * 2 - (Sc.tube ? tw * 2 : 0))
  const cH: Vec = [(box.x0 + box.x1) / 2 + (Sc.tube ? tw : 0), box.y0 + H * 0.6]
  const len = lenV + (lenH - lenV) * t
  const c: Vec = [cV[0] + (cH[0] - cV[0]) * t, cV[1] + (cH[1] - cV[1]) * t]
  const unit = len / Math.max(1e-6, b - a)
  const mid = (a + b) / 2
  const P = (v: number): Vec => [c[0] + d[0] * (v - mid) * unit, c[1] + d[1] * (v - mid) * unit]
  /** the value nearest a screen point (along the scale) */
  const valueAt = (p: Vec) => mid + ((p[0] - c[0]) * d[0] + (p[1] - c[1]) * d[1]) / unit
  /** how far a screen point is from the line */
  const off = (p: Vec) => (p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1]
  // points' labels on the left (over, lying); two too close along the line take two columns (rows)
  const side = Sc.tube ? tw / 2 : 0
  const psz = sz * 1.05
  const ptOff: Record<string, number> = {}
  let prevAlong = -Infinity, prevW = 0, prevExt = 0, prevShift = 0, maxOut = 0
  for (const q of [...Sc.pts].filter(x => x.tex).sort((p, q) => p.v - q.v)) {
    const w = measure(q.tex!, psz).w
    const ext = w * (1 - t) + psz * 1.25 * t
    const along = (q.v - mid) * unit
    const need = (1 - t) * psz * 1.2 + t * (prevW / 2 + w / 2 + 8)
    const shift = Math.abs(along - prevAlong) < need ? (prevShift ? 0 : prevExt + 8) : 0
    ptOff[q.id] = side + 14 + shift + ext / 2
    maxOut = Math.max(maxOut, shift + ext)
    prevAlong = along; prevW = w; prevExt = ext; prevShift = shift
  }
  /** where moves and braces start, past the points' labels */
  const lane0 = side + (maxOut ? 14 + maxOut + 6 : 0)
  return { sz, a, b, d, n, P, valueAt, off, unit, len, c, t, tw: Sc.tube ? tw : 0, mid, ptOff, lane0, psz }
}
/** A scale lies down when asked to, or when its room is too short to stand up in. */
export function scaleLies(S: Scene, Sc: Scale, box: Rect) { return Sc.lie || box.y1 - box.y0 < (isCompact(S) ? 150 : 190) }
/** Where the pattern table's rows and its = are. */
export function tblGeom(S: Scene, T: Tbl, box: Rect) {
  const compact = isCompact(S)
  const n = Math.max(1, T.rows.length)
  const sz = Math.max(14, Math.min(compact ? 22 : 28, ((box.y1 - box.y0) / (n + 0.4)) * 0.56))
  const rowH = sz * 1.7
  const y0 = (box.y0 + box.y1) / 2 - (rowH * n) / 2
  const y = (i: number) => y0 + rowH * (i + 0.5)
  const eqX = (box.x0 + box.x1) / 2 - sz * 0.6
  return { sz, rowH, y, eqX }
}
/** Where the sweets are: the loose ones on the left, then the packs (and extra packs where the loose ones were). */
export function packsGeom(S: Scene, P: Packs, box: Rect) {
  const compact = isCompact(S)
  const W = box.x1 - box.x0, H = box.y1 - box.y0
  const cols = P.per === 4 ? 2 : P.per
  const rws = Math.ceil(P.per / cols)
  const nPacks = P.packs + P.extra
  // one pack: a box of sweets; the loose ones take a pack's room each, side by side
  const units = nPacks + (P.extra ? 0 : P.loose * 0.55) + (P.extra ? 0 : 0.8)
  const pw = Math.min(compact ? 64 : 92, (W * 0.92) / Math.max(1, units * 1.12), (H - 50) / Math.max(1, rws / cols) / 1.05)
  const ph = (pw * rws) / cols
  const gap = pw * 0.12
  const r = Math.max(4, (pw / cols) * 0.26)
  const total = units * (pw + gap)
  const x0 = (box.x0 + box.x1) / 2 - total / 2
  const cy = box.y0 + H * 0.45
  const looseX = (i: number): Vec => [x0 + (i + 0.5) * pw * 0.55, cy]
  const plusX = x0 + P.loose * pw * 0.55 + pw * 0.4
  const packX = (k: number) => (P.extra ? x0 + k * (pw + gap) : x0 + P.loose * pw * 0.55 + pw * 0.8 + k * (pw + gap))
  const sweet = (k: number, j: number): Vec => [packX(k) + ((j % cols) + 0.5) * (pw / cols), cy - ph / 2 + (Math.floor(j / cols) + 0.5) * (ph / rws)]
  return { pw, ph, gap, r, x0, cy, looseX, plusX, packX, sweet, nPacks, total, labY: cy + ph / 2 + (compact ? 20 : 26) }
}
/** Where the decimal column's rows and its points are. */
export function dcolGeom(S: Scene, D: DCol, box: Rect) {
  const compact = isCompact(S)
  const n = Math.max(1, D.rows.length)
  const sz = Math.max(8, Math.min(compact ? 24 : 32, (box.y1 - box.y0 - 4) / (n * 1.55 + 0.2)))
  const rowH = sz * 1.55
  const dw = measure("0", sz).w, pw = measure(".", sz).w
  const intMax = Math.max(1, ...D.rows.map(r => r.dec.split(".")[0].length))
  const fracMax = Math.max(D.pad, ...D.rows.map(r => (r.dec.split(".")[1] ?? "").length)) + (D.rows.some(r => r.more) ? 1.6 : 0)
  const leftW = Math.max(0, ...D.rows.map(r => (r.tex ? measure(r.tex, sz * 0.9).w : 0)))
  const eqW = D.rows.some(r => r.tex) ? sz * 1.6 : 0
  const body = leftW + eqW + intMax * dw + pw + fracMax * dw
  const ptX = (box.x0 + box.x1) / 2 - body / 2 + leftW + eqW + intMax * dw + pw / 2
  const y0 = (box.y0 + box.y1) / 2 - (rowH * n) / 2
  const y = (i: number) => y0 + rowH * (i + 0.5)
  return { sz, rowH, dw, pw, ptX, y, leftX: ptX - pw / 2 - intMax * dw - eqW, eqX: ptX - pw / 2 - intMax * dw - eqW / 2, fracMax, intMax }
}
/** The order the decimal column's rows sit in (smallest first when sorted). */
export function dcolOrder(D: DCol): string[] {
  const ids = D.rows.map(r => r.id)
  return D.sorted ? [...D.rows].sort((p, q) => Number(p.dec) - Number(q.dec)).map(r => r.id) : ids
}

/** Where the double number line's two lines are, and the place of a value on the bottom scale. */
export function dlineGeom(S: Scene, D: DLine, box: Rect) {
  const compact = isCompact(S)
  const avail = box.y1 - box.y0
  // a short box keeps the arrows over the top line only
  const mirror = !D.hops.length || avail >= 8 * 13 + 36
  const units = (D.hops.length ? (mirror ? 5 : 2.5) : 0) + 3
  const sz = Math.max(11, Math.min(compact ? 17 : 21, (avail - 36) / units))
  const nameW = Math.max(plainLen(D.aName), plainLen(D.bName)) * sz * 0.52 + (compact ? 18 : 26)
  const pad = compact ? 18 : 34
  const x0 = box.x0 + nameW + pad, x1 = box.x1 - pad
  const hopRoom = D.hops.length ? sz * 2.5 : 0
  const labRoom = sz * 1.5
  const gap = clamp(avail - (mirror ? 2 : 1) * hopRoom - 2 * labRoom - 8, compact ? 30 : 56, compact ? 90 : 120)
  const mid = (box.y0 + box.y1) / 2 + (mirror ? 0 : hopRoom / 2)
  const yA = mid - gap / 2, yB = mid + gap / 2
  const bs = [...new Set(D.pairs.map(p => p.b))].sort((u, v) => u - v)
  const X = (b: number) => (D.even ? x0 + ((bs.indexOf(b) + 1) / (bs.length + 0.4)) * (x1 - x0) : x0 + (b / Math.max(1e-9, D.bMax)) * (x1 - x0))
  return { sz, x0, x1, X, yA, yB, nameX: x0 - 14, hopRoom, mirror }
}

/** Where the year chart's columns stand and how tall a value is. */
export function yearsGeom(S: Scene, Y: Years, box: Rect) {
  const compact = isCompact(S)
  // labels and arrows take at most about half of a short box, so everything stays inside it
  const units = 1.6 + (Y.arrows.length ? 2.8 : 0) + (Y.cols.some(c => c.name) ? 1.8 : 0.4)
  const sz = Math.max(10, Math.min(compact ? 16 : 20, ((box.y1 - box.y0) * 0.55) / units))
  const lo = S.dl.ylo ?? Y.lo, hi = S.dl.yhi ?? Y.hi
  const topRoom = sz * 1.6 + (Y.arrows.length ? sz * 2.8 : 0)
  const botRoom = Y.cols.some(c => c.name) ? sz * 1.8 : 8
  const braceW = Y.braces.length ? Math.max(...Y.braces.map(b => plainLen(`$${b.tex}$`))) * sz * 0.52 + 30 : 0
  const targW = Y.target ? plainLen(`$${Y.target.tex}$`) * sz * 0.52 + 18 : 0
  const right = Math.max(braceW, targW)
  const avail = box.x1 - box.x0 - right
  const slotW = Math.min(avail / Math.max(1, Y.slots), compact ? 120 : 175)
  const used = slotW * Y.slots
  const x0 = (box.x0 + box.x1 - right) / 2 - used / 2
  const cw = Math.min(slotW * 0.5, compact ? 48 : 72)
  const floorY = box.y1 - botRoom
  const topY = box.y0 + topRoom
  const H = Math.max(12, floorY - topY)
  const yOf = (v: number) => floorY - ((v - lo) / Math.max(1e-9, hi - lo)) * H
  const x = (i: number) => x0 + (i + 0.5) * slotW
  // labels shrink to fit their slot
  const longest = Math.max(1, ...Y.cols.map(c => (c.top ? plainLen(`$${c.top}$`) : 1)), ...Y.cols.map(c => (c.name ? plainLen(c.name) * 0.9 : 1)))
  const lsz = Math.min(sz, (slotW * 0.96) / (longest * 0.55 + 0.4))
  return { sz, lsz, cw, slotW, x0, used, right, floorY, topY, H, y: yOf, x, lo, hi, cut: lo > 1e-9 }
}
/** Where a column of the year chart is drawn now: its middle, and each piece's bottom and top. */
export function yColDrawn(S: Scene, g: ReturnType<typeof yearsGeom>, c: YCol): { x: number; segs: { y0: number; y1: number; v0: number; v1: number }[]; top: number } | null {
  const x = S.dl[`yx:${c.id}`]
  if (x === undefined) return null
  let cum = 0
  const segs = c.segs.map((_, j) => {
    const h = Math.max(0, S.dl[`ys:${c.id}:${j}`] ?? 0)
    const v0 = cum, v1 = cum + h
    cum = v1
    return { y0: Math.min(g.floorY, g.y(v0)), y1: Math.min(g.floorY, g.y(v1)), v0, v1 }
  })
  return { x, segs, top: Math.min(g.floorY, g.y(cum)) }
}

/** Where a row of the block bars is drawn now. */
export function mrowDrawn(S: Scene, id: string): { x0: number; x1: number; y: number } | null {
  const a = S.dl[`mr:${id}:x0`]
  return a === undefined ? null : { x0: a, x1: S.dl[`mr:${id}:x1`], y: S.dl[`mr:${id}:y`] }
}

export function nestGeom(S: Scene, Ns: Nest, box: Rect) {
  const compact = isCompact(S)
  const narrow = S.w < 620
  const size = compact ? 21 : 28
  const trayH = Ns.items.some(it => it.at === null) ? (compact ? 58 : 76) : 0
  const labH = compact ? 26 : 34
  const pad = compact ? 9 : 14
  const y0 = box.y0 + 2, y1 = box.y1 - trayH - (trayH ? 6 : 2)
  const R: Record<NRegion, Rect> = {} as Record<NRegion, Rect>
  if (narrow) {
    const split = y0 + (y1 - y0) * 0.72
    R.Q = { x0: box.x0 + 2, x1: box.x1 - 2, y0, y1: split - 6 }
    R.I = { x0: box.x0 + 2, x1: box.x1 - 2, y0: split + 4, y1 }
  } else {
    const W = box.x1 - box.x0
    const qW = Math.min(W * 0.68, 760)
    const x0 = (box.x0 + box.x1) / 2 - Math.min(W, qW + 20 + Math.min(W * 0.3, 300)) / 2
    R.Q = { x0, x1: x0 + qW, y0, y1 }
    R.I = { x0: x0 + qW + 20, x1: Math.min(box.x1 - 2, x0 + qW + 20 + Math.min(W * 0.3, 300)), y0, y1 }
  }
  const Q = R.Q
  R.Z = { x0: Q.x0 + pad, x1: Q.x1 - (Q.x1 - Q.x0) * 0.27, y0: Q.y0 + labH, y1: Q.y1 - pad }
  const Z = R.Z
  R.N = { x0: Z.x0 + pad, x1: Z.x1 - (Z.x1 - Z.x0) * 0.4, y0: Z.y0 + labH, y1: Z.y1 - pad }
  const N = R.N
  // the room for each family's own numbers: inside natural; the band to the right for integers and rational
  const free: Record<NRegion, Rect> = {
    N: { x0: N.x0 + 4, x1: N.x1 - 4, y0: N.y0 + labH, y1: N.y1 - 4 },
    Z: { x0: N.x1 + 4, x1: Z.x1 - 4, y0: Z.y0 + labH * 0.6, y1: Z.y1 - 4 },
    Q: { x0: Z.x1 + 4, x1: Q.x1 - 4, y0: Q.y0 + labH * 0.6, y1: Q.y1 - 4 },
    I: { x0: R.I.x0 + 4, x1: R.I.x1 - 4, y0: R.I.y0 + labH, y1: R.I.y1 - 4 },
  }
  const at: Record<string, Vec> = {}
  const step = size * 2.4, rowStep = size * 1.75
  for (const r of NEST_REGIONS) {
    const its = Ns.items.filter(it => it.at === r)
    const f = free[r]
    const cols = Math.max(1, Math.floor((f.x1 - f.x0) / step))
    const rowsN = Math.ceil(its.length / cols)
    its.forEach((it, i) => {
      const rr = Math.floor(i / cols), inRow = rr < rowsN - 1 ? cols : its.length - cols * (rowsN - 1), cc = i - rr * cols
      at[it.id] = [(f.x0 + f.x1) / 2 + (cc - (inRow - 1) / 2) * step, (f.y0 + f.y1) / 2 + (rr - (rowsN - 1) / 2) * rowStep]
    })
  }
  const tray = Ns.items.filter(it => it.at === null)
  const tStep = Math.min(size * 2.8, (box.x1 - box.x0 - 16) / Math.max(1, tray.length))
  tray.forEach((it, i) => { at[it.id] = [(box.x0 + box.x1) / 2 + (i - (tray.length - 1) / 2) * tStep, box.y1 - trayH / 2] })
  const region = (p: Vec): NRegion | null => {
    const inR = (r: Rect) => p[0] >= r.x0 && p[0] <= r.x1 && p[1] >= r.y0 && p[1] <= r.y1
    for (const r of ["N", "Z", "Q", "I"] as NRegion[]) if (Ns.show.includes(r) && inR(R[r])) return r
    return null
  }
  return { R, free, at, size, labH, region, trayY: box.y1 - trayH / 2 }
}

// ── each frame ───────────────────────────────────────────────────────────

function runActs(S: Scene) {
  for (;;) {
    if (!S.act) {
      const a = S.acts.shift()
      if (!a) return
      S.act = { a, t0: S.time }
      a.begin?.(S)
    }
    const { a, t0 } = S.act
    const t = S.time - t0
    const e = a.dur > 0 ? clamp(t / a.dur, 0, 1) : 1
    const ee = e * e * (3 - 2 * e)
    a.run?.(S, ee, t)
    if (e < 1) return
    a.end?.(S)
    S.act = null
  }
}

/** Ease in and out (0 to 1). */
export const smooth = (e: number) => e * e * (3 - 2 * e)

/** Seconds a ring or an arrow takes to fade when it is taken off. */
export const GONE = 0.35
/** A ring or an arrow over the working, as it is drawn now. */
export interface Mark {
  key: string
  col: string
  /** how far it has come in, 0 to 1 */
  op: number
  /** a ring: its middle, its size and its corners */
  ring?: { x: number; y: number; w: number; h: number; r: number; dashed?: boolean; pulse?: boolean }
  /** an arrow from a, over the top, to b, drawn this far */
  arrow?: { a: Vec; b: Vec; top: number; e: number; head: number }
}
/** A ring round pieces of the working: it grows in from its middle, with its pieces and never before them. */
function ringMark(S: Scene, bx: Scene["boxes"][number]): Mark | null {
  const ds = bx.ids.map(id => S.eq.atoms[id]).filter(Boolean), sz = S.eq.drawn
  const seen = ds.length ? Math.min(...ds.map(eqSeen)) : 0, e = clamp((S.time - bx.t0) / 0.7, 0, 1)
  if (seen < 0.01 || e <= 0) return null
  const x0 = Math.min(...ds.map(d => d.x)), x1 = Math.max(...ds.map(d => d.x + d.w)), y0 = Math.min(...ds.map(d => d.y - d.base)), y1 = Math.max(...ds.map(d => d.y - d.base + d.h))
  const ee = 1 - (1 - e) * (1 - e), grow = 0.85 + 0.15 * ee
  return { key: `ring:${bx.ids.join("+")}`, col: bx.col, op: ee * seen, ring: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0 + sz * (bx.pad ?? 0.22) * 2) * grow, h: (y1 - y0 + sz * 0.16) * grow, r: sz * 0.28, dashed: bx.dashed, pulse: bx.pulse && ee === 1 } }
}
/** An arrow from the outside term over to an inside term. */
function clawMark(S: Scene, c: Scene["claws"][number]): Mark | null {
  const a = S.eq.atoms[c.from], b = S.eq.atoms[c.to], sz = S.eq.drawn, e = smooth(clamp((S.time - c.t0) / 0.7, 0, 1))
  if (!a || !b || e <= 0) return null
  const pa: Vec = [a.x + a.w / 2, a.y - a.base - sz * 0.08], pb: Vec = [b.x + b.w / 2, b.y - b.base - sz * 0.08]
  return { key: `arrow:${c.from}>${c.to}`, col: c.col, op: Math.min(eqSeen(a), eqSeen(b)), arrow: { a: pa, b: pb, top: Math.min(pa[1], pb[1]) - sz * 0.45 - Math.abs(pb[0] - pa[0]) * 0.18, e, head: sz * 0.22 } }
}

export function step(S: Scene, dt: number) {
  const k = (f: number) => 1 - Math.pow(1 - f, dt * 60)
  const sp = (s: Spring, f = 0.1) => { s.v += (s.t - s.v) * k(f); if (Math.abs(s.t - s.v) < 0.002) s.v = s.t }
  for (const key of VIS_KEYS) sp(S.vis[key], 0.12)
  sp(S.eqRoom, 0.12)
  runActs(S)
  S.tick?.(S)

  const L = layout(S)
  // every picture's room eases to its place
  const ez = (key: string, v: number, f = 0.06) => { const d = S.dl[key]; S.dl[key] = d === undefined ? v : d + (v - d) * k(f) }
  // (a picture being dragged on holds still: nothing moves under a finger; it glides on once it is let go)
  const holding = S.drag?.kind === "graph" || S.drag?.kind === "moves" || S.drag?.kind === "people" || S.drag?.kind === "pie"
  // (where each was drawn last frame: the parts of a picture that ease to their places in it go along when it moves itself)
  const was: Record<string, Rect | null> = {}
  for (const kk of Object.keys(L.boxes)) was[kk] = dlBox(S, kk)
  const lastBox = (kk: PieceKey) => was[kk] ?? drawnBox(S, L, kk)
  for (const [kk, b] of Object.entries(L.boxes)) { if (holding && kk === S.drag?.kind && S.dl[`${kk}x0`] !== undefined) continue; ez(`${kk}x0`, b.x0); ez(`${kk}x1`, b.x1); ez(`${kk}y0`, b.y0); ez(`${kk}y1`, b.y1) }
  // (what comes into the room a picture had on a phone waits for it to leave: nothing fades in over it)
  const inWay = (top: number) => PIECES.some(kk => (pieceOf(S, kk)?.vis.v ?? 0) > 0.3 && (S.dl[`${kk}y1`] ?? 0) > top + 26)
  const coming = (key: VisKey) => on(S, key) && S.vis[key].v < 0.3
  S.wait = L.compact && S.time - S.beatStart < 0.8 && ((coming("eq") && L.eqTop > 0 && inWay(L.eqTop)) || (coming("keypad") && inWay(L.keypadTop)) || (coming("chips") && inWay(L.chipsY - 22)))
  if (S.wait) for (const key of ["eq", "keypad", "chips"] as const) if (coming(key)) S.vis[key].v = 0
  // (a question's card takes a moment to settle into its form: until then new working waits, and working on the board stays as it was)
  const settling = L.compact && !!S.question && !S.question.set && S.time - S.beatStart < FOLD_AFTER
  if (settling && coming("eq")) S.vis.eq.v = 0
  // a coordinate plane glides to where it fits its room, and lands exactly on whole pixels (crisp) when it gets there
  // and to a new range, like a camera moving (its grid lines and numbers fade in and out at its edges)
  if (S.graph?.square && S.graph.vis.v > 0.01 && holding && S.dl["pl:u"] !== undefined) { /* held still while dragged */ }
  else if (S.graph?.square && S.graph.vis.v > 0.01) {
    const G = S.graph, room = L.boxes.graph ?? L.board
    widen(S, G, room)
    const to = graphGeom(S, G, room, true)
    let moving = 0
    const land = (key: string, v: number, near: number) => { ez(key, v); if (Math.abs(S.dl[key] - v) < near) S.dl[key] = v; else moving = 1 }
    land("pl:u", to.ux, 0.003); land("pl:Ox", to.Ox, 0.04); land("pl:Oy", to.Oy, 0.04)
    land("pl:vx0", G.x0, 0.003); land("pl:vx1", G.x1, 0.003); land("pl:vy0", G.y0, 0.003); land("pl:vy1", G.y1, 0.003)
    // (names on the plane keep their places while it glides, and choose again once it has landed)
    S.dl["pl:moving"] = moving
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("pl:")) delete S.dl[key]
  if (S.question && S.time - S.beatStart >= FOLD_AFTER) { S.question.form = S.question.set ? Math.max(S.question.form ?? 0, L.form) : L.form; S.question.set = true }
  if (L.qTarget !== undefined) ez("qtop", L.qTarget, 0.14)
  else delete S.dl.qtop
  // the card's height eases too (a card that keeps only its last part on a phone shrinks smoothly)
  if (L.question) { ez("qh", L.question.y1 - L.question.y0, 0.14); ez("qup", L.question.up ? 1 : 0, 0.12) }
  else { delete S.dl.qh; delete S.dl.qup }

  stepLines(S, dt)
  const fade = <T extends { vis: Spring }>(p: T | null, f = 0.12): T | null => { if (!p) return null; sp(p.vis, f); return p.vis.t === 0 && p.vis.v < 0.01 ? null : p }
  S.tiles = fade(S.tiles)
  if (S.tiles) {
    const T = S.tiles
    sp(T.edge, 0.12); sp(T.turn, 0.05)
    T.edge.t = tilesExact(T) ? 1 : 0
    const g = tilesGeom(S, T, drawnBox(S, L, "tiles"))
    const f = k(S.drag?.kind === "tiles" ? 0.22 : 0.08)
    for (let i = 0; i < T.n; i++) {
      const to = tilePlace(T, g, i)
      const d = T.atD[i]
      T.atD[i] = d ? [d[0] + (to[0] - d[0]) * f, d[1] + (to[1] - d[1]) * f] : to
    }
  }
  S.grid = fade(S.grid)
  S.trees = fade(S.trees)
  S.venn = fade(S.venn)
  S.hops = fade(S.hops)
  if (S.hops) for (const l of S.hops.lines) {
    l.nD += (l.n - l.nD) * k(0.03); if (Math.abs(l.n - l.nD) < 0.003) l.nD = l.n
    for (const r of l.runs) { r.nD = Math.min(r.n, r.nD + dt * 1.6); if (r.n < r.nD) r.nD = r.n }
  }
  S.bars = fade(S.bars)
  if (S.bars) {
    const B = S.bars
    for (const b of B.bars) {
      const cd = (B.cutD[b.id] ??= {})
      const want = new Set<string>()
      for (let j = 1; j < b.n; j++) { const g = gcd(j, b.n); want.add(`${j / g}/${b.n / g}`) }
      for (const key of new Set([...Object.keys(cd), ...want])) {
        const t = want.has(key) ? 1 : 0
        cd[key] = (cd[key] ?? 0) + (t - (cd[key] ?? 0)) * k(0.045)
        if (!want.has(key) && cd[key] < 0.01) delete cd[key]
      }
    }
  }
  if (S.bars) {
    // lit stretches glide (to a new length, or onto another bar); a new one grows from its left end
    const B = S.bars
    const g = barsGeom(S, B, drawnBox(S, L, "bars")), g0 = barsGeom(S, B, lastBox("bars"))
    const live = new Set<string>()
    for (const sg of B.segs) {
      const last = segPieces(B, g0, sg)
      for (const pc of segPieces(B, g, sg)) {
        const key = `sg:${sg.id}:${pc.k}`
        live.add(key)
        if (S.dl[`${key}:x0`] === undefined) { S.dl[`${key}:x0`] = pc.x0; S.dl[`${key}:x1`] = pc.x0; S.dl[`${key}:y`] = pc.y }
        else { const q = last.find(l => l.k === pc.k); if (q) { S.dl[`${key}:x0`] += pc.x0 - q.x0; S.dl[`${key}:x1`] += pc.x1 - q.x1; S.dl[`${key}:y`] += pc.y - q.y } }
        ez(`${key}:x0`, pc.x0, 0.05); ez(`${key}:x1`, pc.x1, 0.05); ez(`${key}:y`, pc.y, 0.05)
      }
    }
    for (const key of Object.keys(S.dl)) if (key.startsWith("sg:") && !live.has(key.slice(0, key.lastIndexOf(":")))) delete S.dl[key]
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("sg:")) delete S.dl[key]
  S.area = fade(S.area)
  if (S.area) { const A = S.area; for (const s of [A.colsCut, A.rowsCut, A.blueOn, A.pinkOn, A.over]) sp(s, 0.035) }
  S.dots = fade(S.dots)
  if (S.dots) sp(S.dots.gather, 0.03)
  S.cubes = fade(S.cubes)
  if (S.cubes) { const C = S.cubes; C.shownD += Math.sign(C.shown - C.shownD) * Math.min(Math.abs(C.shown - C.shownD), dt * C.rate); if (Math.abs(C.shown - C.shownD) < 0.01) C.shownD = C.shown }
  S.ptable = fade(S.ptable)
  S.lists = fade(S.lists)
  S.squares = fade(S.squares)
  if (S.squares) for (const it of S.squares.items) { const key = `sq:${it.id}`; S.dl[key] = S.dl[key] === undefined ? (S.squares.vis.v < 0.05 ? it.side : 0) : S.dl[key] + (it.side - S.dl[key]) * k(0.05) }
  S.ladder = fade(S.ladder)
  if (S.ladder) { const Ld = S.ladder; Ld.shownD += Math.sign(Ld.shown - Ld.shownD) * Math.min(Math.abs(Ld.shown - Ld.shownD), dt * 1.4) }
  S.strip = fade(S.strip)
  S.nest = fade(S.nest)
  S.xgrid = fade(S.xgrid)
  S.rods = fade(S.rods)
  if (S.rods) {
    const R = S.rods
    R.rods.forEach((r, i) => {
      const st = R.st[r.id]
      if (!st) return
      // swaying: each rod drifts between its bounds on its own beat
      if (R.sway !== null) { st.v = Math.sin((S.time - R.sway) * (1.5 + i * 0.37) + i * 1.9) * 0.95; return }
      sp(st, 0.035)
    })
  }
  S.rect = fade(S.rect)
  if (S.rect) {
    const P = S.rect
    if (P.sway !== null) { P.sw.v = Math.sin((S.time - P.sway) * 1.45) * 0.95; P.sh.v = Math.sin((S.time - P.sway) * 1.9 + 1.3) * 0.95 }
    else { sp(P.sw, 0.03); sp(P.sh, 0.03) }
  }
  S.mbar = fade(S.mbar)
  if (S.mbar) {
    const M = S.mbar
    const g = mbarGeom(S, M, drawnBox(S, L, "mbar")), g0 = mbarGeom(S, M, lastBox("mbar"))
    const live = new Set<string>()
    for (const r of M.rows) {
      const key = `mr:${r.id}`
      live.add(key)
      const x0 = g.X(r.start), x1 = g.X(r.start + r.n * r.w), y = g.y(r.line)
      // a new row grows from its left end
      if (S.dl[`${key}:x0`] === undefined) { S.dl[`${key}:x0`] = x0; S.dl[`${key}:x1`] = x0; S.dl[`${key}:y`] = y }
      else { S.dl[`${key}:x0`] += x0 - g0.X(r.start); S.dl[`${key}:x1`] += x1 - g0.X(r.start + r.n * r.w); S.dl[`${key}:y`] += y - g0.y(r.line) }
      ez(`${key}:x0`, x0, 0.045); ez(`${key}:x1`, x1, 0.045); ez(`${key}:y`, y, 0.045)
      // the cuts between blocks fade in and out by where they are along the row
      const want = new Set<string>()
      for (let j = 1; j * r.w < r.n * r.w - 1e-6; j++) want.add(`${r.id}@${(j * r.w).toFixed(4)}`)
      for (const ck of new Set([...Object.keys(M.cutD).filter(c => c.startsWith(`${r.id}@`)), ...want])) {
        const t = want.has(ck) ? 1 : 0
        M.cutD[ck] = (M.cutD[ck] ?? 0) + (t - (M.cutD[ck] ?? 0)) * k(0.06)
        if (!t && M.cutD[ck] < 0.01) delete M.cutD[ck]
      }
    }
    for (const key of Object.keys(S.dl)) if (key.startsWith("mr:") && !live.has(key.slice(0, key.lastIndexOf(":")))) delete S.dl[key]
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("mr:")) delete S.dl[key]
  S.dline = fade(S.dline)
  S.sets = fade(S.sets)
  if (S.sets) {
    const V = S.sets
    for (let m = 0; m < 1 << V.defs.length; m++) {
      ez(`so:${m}`, V.only && !V.only.includes(m) ? 0.16 : 1, 0.05)
      ez(`sd:${m}`, !V.shade.length ? 0.72 : V.shade.some(x => x.m === m) ? 1 : 0.34, 0.07)
    }
    ez("sdots", V.numbers ? 0 : 1, 0.045)
  } else for (const key of Object.keys(S.dl)) if (/^s[od]:|^sdots$/.test(key)) delete S.dl[key]
  S.scale = fade(S.scale)
  if (S.scale) {
    const Sc = S.scale
    ez("sca", Sc.a, 0.05); ez("scb", Sc.b, 0.05)
    ez("sct", scaleLies(S, Sc, drawnBox(S, L, "scale")) ? 1 : 0, 0.04)
    if (Sc.level !== null) {
      // a move that carries the level: the level waits at its start, then follows its tip
      const carry = Sc.moves.filter(m => m.carry).sort((p, q) => p.t0 - q.t0)
      let want = Sc.level
      if (carry.length) {
        if (S.time < carry[0].t0) want = carry[0].from
        else { const m = [...carry].reverse().find(x => S.time >= x.t0)!; want = m.from + (m.to - m.from) * smooth(clamp((S.time - m.t0) / m.dur, 0, 1)) }
      }
      if (S.drag?.kind === "scale") S.dl.sclv = Sc.level
      else ez("sclv", want, carry.length && S.time >= carry[0].t0 ? 0.6 : 0.035)
    }
  } else for (const key of ["sca", "scb", "sct", "sclv"]) delete S.dl[key]
  S.tbl = fade(S.tbl)
  S.atiles = fade(S.atiles)
  if (S.atiles) {
    const T = S.atiles
    // (as it was drawn last frame: the tiles ride on their pans, and a tile that grows pushes the next along with it)
    const g0 = atilesGeom(S, T, lastBox("atiles"))
    if (T.balance) ez("btilt", T.balance.tilt, 0.04); else delete S.dl.btilt
    // a filled bar grows (or shrinks) to its number of cells; tiles glide to their places
    for (const t of T.tiles) if (t.k !== "1") ez(`tf:${t.id}`, t.fill ?? (t.k === "y" ? YLEN : XLEN), S.drag?.kind === "atile" ? 0.24 : 0.05)
    const unit = atilesGeom(S, T, drawnBox(S, L, "atiles")).goal
    if (T.balance) S.dl.tu = unit; else ez("tu", unit, 0.08)
    const g = atilesGeom(S, T, drawnBox(S, L, "atiles"))
    const live = new Set<string>()
    for (const t of T.tiles) {
      let p = g.at[t.id]
      if (!p) continue
      if (t.meet) { const q = g.at[t.meet.at]; if (q) { const e = smooth(clamp((S.time - t.meet.t0) / 1.2, 0, 1)); p = [p[0] + (q[0] - p[0]) * e * 0.5, p[1] + (q[1] - p[1]) * e * 0.5] } }
      live.add(`ta:${t.id}`)
      if (t.off !== undefined) p = [p[0], p[1] - tileLift(S, t) * g.u]
      const now = g.at[t.id], last = g0.at[t.id]
      if (S.dl[`ta:${t.id}x`] === undefined) { S.dl[`ta:${t.id}x`] = p[0]; S.dl[`ta:${t.id}y`] = p[1] }
      else if (last) { S.dl[`ta:${t.id}x`] += now[0] - last[0]; S.dl[`ta:${t.id}y`] += now[1] - last[1] }
      const fast = t.meet || t.off !== undefined
      ez(`ta:${t.id}x`, p[0], fast ? 0.5 : 0.06); ez(`ta:${t.id}y`, p[1], fast ? 0.5 : 0.06)
    }
    for (const key of Object.keys(S.dl)) if (key.startsWith("ta:") && !live.has(key.slice(0, -1))) delete S.dl[key]
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("ta:") || key.startsWith("tf:") || key === "tu") delete S.dl[key]
  S.abox = fade(S.abox)
  S.iline = fade(S.iline)
  if (S.iline) { ez("ila", S.iline.a, 0.075); ez("ilb", S.iline.b, 0.075) } else { delete S.dl.ila; delete S.dl.ilb }
  if (S.iline) for (const q of S.iline.pts) ez(`ip:${q.id}`, q.v, 0.06)
  // a circle that is dragged glides from number to number (one that has just come up starts where it is)
  if (S.iline) S.iline.ends.forEach((e, i) => { if (S.time < e.t0 + 0.05) S.dl[`ie:${i}`] = e.v; else ez(`ie:${i}`, e.v, 0.24) })
  S.fmach = fade(S.fmach)
  if (S.fmach) {
    ez("fmTwo", S.fmach.bot.some(b => b) ? 1 : 0)
    // a ring grows or shrinks to the value that comes into it
    const g = fmachGeom(S, S.fmach, drawnBox(S, L, "fmach"))
    for (const [r, row] of [["t", S.fmach.top], ["b", S.fmach.bot]] as const) for (const b of row) if (b) ez(`fmw:${r}${fmPlace(b.id)}`, fmHalf(b, g), 0.12)
  } else for (const key of Object.keys(S.dl)) if (key === "fmTwo" || key.startsWith("fmw:")) delete S.dl[key]
  S.curve = fade(S.curve)
  S.graph = fade(S.graph)
  S.fig = fade(S.fig)
  figStep(S, ez)
  S.geo = fade(S.geo)
  geoStep(S, L, ez)
  S.people = fade(S.people)
  S.moves = fade(S.moves)
  S.dtable = fade(S.dtable)
  S.pie = fade(S.pie)
  statStep(S, ez)
  // points that glide, or are dragged, ease into each place (a snap glides, never jumps)
  if (S.graph) {
    const held = S.drag?.kind === "graph" ? S.drag.what : ""
    const live = new Set<string>()
    for (const q of S.graph.pts) {
      if (!(q.glide || q.drag)) continue
      live.add(q.id)
      const f = held === `pt:${q.id}` ? 0.36 : 0.16
      ez(`gpx:${q.id}`, q.x, f)
      if (q.on) S.dl[`gpy:${q.id}`] = q.on(S.dl[`gpx:${q.id}`])
      else ez(`gpy:${q.id}`, q.y, f)
    }
    for (const key of Object.keys(S.dl)) if ((key.startsWith("gpx:") || key.startsWith("gpy:")) && !live.has(key.slice(4))) delete S.dl[key]
    // an area's shading eases to a new strength (a side lit or dimmed fades, never switches)
    const areas = new Set<string>()
    for (const a of S.graph.areas) {
      areas.add(`ga:${a.id}`); ez(`ga:${a.id}`, a.op ?? (a.lit ? 0.3 : 0.15), 0.14)
      // (the corners of a bar on their way to a new height)
      if (a.glide) a.pts.forEach((p, i) => { areas.add(`gac:${a.id}:${i}x`); areas.add(`gac:${a.id}:${i}y`); ez(`gac:${a.id}:${i}x`, p[0], 0.16); ez(`gac:${a.id}:${i}y`, p[1], 0.16) })
    }
    if (S.graph.handle?.glide) ez("gh:y", S.graph.handle.y, 0.16); else delete S.dl["gh:y"]
    for (const key of Object.keys(S.dl)) if (/^gac?:/.test(key) && !areas.has(key)) delete S.dl[key]
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("gpx:") || key.startsWith("gpy:") || /^gac?:|^gh:/.test(key)) delete S.dl[key]
  S.seq = fade(S.seq)
  S.packs = fade(S.packs)
  S.dcol = fade(S.dcol)
  if (S.dcol) {
    const D = S.dcol
    const g = dcolGeom(S, D, drawnBox(S, L, "dcol"))
    const order = dcolOrder(D)
    const live = new Set<string>()
    order.forEach((id, i) => { live.add(`dr:${id}`); ez(`dr:${id}`, g.y(i), 0.045) })
    for (const key of Object.keys(S.dl)) if (key.startsWith("dr:") && !live.has(key)) delete S.dl[key]
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("dr:")) delete S.dl[key]
  S.years = fade(S.years)
  if (S.years) {
    const Y = S.years
    const g0 = yearsGeom(S, Y, lastBox("years"))
    ez("ylo", Y.lo, 0.05); ez("yhi", Y.hi, 0.05)
    const g = yearsGeom(S, Y, drawnBox(S, L, "years"))
    const live = new Set<string>()
    Y.cols.forEach((c, i) => {
      live.add(c.id)
      const kx = `yx:${c.id}`
      if (S.dl[kx] === undefined) {
        // a copy of another column starts where it is, as tall as its pieces (not its ghosts); else it rises from the floor
        const src = c.from ? Y.cols.find(x => x.id === c.from) : undefined
        const from = src && S.dl[`yx:${src.id}`] !== undefined ? src : undefined
        S.dl[kx] = from ? S.dl[`yx:${from.id}`] : g.x(i)
        c.segs.forEach((_, j) => { S.dl[`ys:${c.id}:${j}`] = from && from.segs[j] && !from.segs[j].gone ? (S.dl[`ys:${from.id}:${j}`] ?? 0) : 0 })
      }
      else S.dl[kx] += g.x(i) - g0.x(i)
      ez(kx, g.x(i), 0.05)
      c.segs.forEach((sg, j) => {
        const key = `ys:${c.id}:${j}`
        if (S.dl[key] === undefined) S.dl[key] = 0
        // a piece with a start time holds what it has until then
        if (sg.at === undefined || S.time >= sg.at) ez(key, sg.v, 0.05)
      })
      for (let j = c.segs.length; S.dl[`ys:${c.id}:${j}`] !== undefined; j++) delete S.dl[`ys:${c.id}:${j}`]
    })
    for (const key of Object.keys(S.dl)) if ((key.startsWith("yx:") || key.startsWith("ys:")) && !live.has(key.split(":")[1])) delete S.dl[key]
  } else for (const key of Object.keys(S.dl)) if (key.startsWith("yx:") || key.startsWith("ys:") || key === "ylo" || key === "yhi") delete S.dl[key]
  if (S.nest) for (const r of ["N", "Z", "Q", "I"] as NRegion[]) { const key = `nest:${r}`; const t = S.nest.show.includes(r) ? 1 : 0; S.dl[key] = (S.dl[key] ?? 0) + (t - (S.dl[key] ?? 0)) * k(0.05) }

  // the working
  if (S.page) {
    S.page.space = { h: L.eqBottom - L.eqTop, size: L.eqSize, w: eqWide(S, L) }
    // (from the start the size leaves room for the student's first line, so it stays the same as they write)
    ez("pgem", Math.max(S.page.least, S.page.held ? (S.page.held + 1) * 1.8 + 1.8 : 0), 0.08)
  } else delete S.dl.pgem
  let node = S.eqFn ? S.eqFn(S) : null
  if (node && S.eqLit.length) litPieces(node, new Set(S.eqLit))
  // what can be carried glows yellow until it is let go
  if (node && S.dragAtoms.length) grabPieces(node, new Set(S.dragAtoms))
  let size = L.eqSize
  const roomW = eqWide(S, L)
  const fits = (n: ENode, sz: number) => extent(n, sz).w <= roomW
  // (a student's own line can be as long as they like: it goes smaller before it leaves the screen)
  if (node) while (size > (S.page ? 11 : (S.input?.max ?? 0) > 40 ? 10 : 14) && !fits(node, size)) size -= 1
  if (node && !fits(node, size)) node = row([node])
  const shown = S.vis.eq.v > 0.05
  // (then what is new in it goes straight to where it will stay)
  const stays = settling && shown && !S.eq.snap && !!S.eq.node && Object.keys(S.eq.atoms).length > 0
  const e = node ? extent(node, size) : null
  // the height it takes, for the layout to go by: in the size the board has it at
  S.eqRoom.t = e ? (e.up + e.down + size * 1.1) * (stays ? S.eq.size / size : 1) : 0
  if (settling || !shown) S.eqRoom.v = S.eqRoom.t
  else if (!stays && S.eq.size > 0) S.eqRoom.v *= size / S.eq.size
  if (!stays) {
    S.eq.size = size
    S.eq.cx = L.midX
    // centred in its band, but never over the top of it: working with lines over the asked one stays clear of the picture
    // (lines of working hang from the top of their band; on a board of their own they stand in its middle)
    const up = e?.up ?? 0, down = e?.down ?? size * 0.5
    S.eq.cy = node?.k === "lines" && L.eqTop > 0 ? L.eqTop + up + size * 0.1 : Math.min(L.eqBottom - down - size * 0.45, Math.max(L.eqY, L.eqTop + up + size * 0.3))
    eqSet(S.eq, node, S.eq.goneTo)
  }
  eqStep(S.eq, dt, shown)
  // a ring or an arrow that is taken off (or starts again) fades where it stood
  const marks = [...S.boxes.map(b => ringMark(S, b)), ...S.claws.map(c => clawMark(S, c))].filter((m): m is Mark => !!m)
  for (const m of S.marks) if (m.op > 0.1 && (marks.find(q => q.key === m.key)?.op ?? 0) < m.op - 0.3) S.gone.push({ ...m, t: S.time })
  S.gone = S.gone.filter(m => S.time - m.t < GONE)
  S.marks = marks

  const before = S.labs, lastAt = { ...S.labD }, lastBorn = { ...S.labBorn }
  S.labs = computeLabels(S, L)
  const flBase = S.drag && S.drag.kind !== "none" ? 0.3 : 0.1
  const keep = new Set<string>()
  for (const l of S.labs) {
    keep.add(l.key)
    const dd = S.labD[l.key]
    const fl = k(l.ease ?? flBase)
    if (S.labBorn[l.key] === undefined) S.labBorn[l.key] = S.time
    if (l.rel) {
      // beside something: on it exactly, the side it sits on easing (a label that changes side glides round)
      const off: Vec = [l.at[0] - l.rel[0], l.at[1] - l.rel[1]], o0 = S.labO[l.key]
      const o: Vec = o0 ? [o0[0] + (off[0] - o0[0]) * k(0.22), o0[1] + (off[1] - o0[1]) * k(0.22)] : off
      S.labO[l.key] = o
      S.labD[l.key] = [l.rel[0] + o[0], l.rel[1] + o[1]]
      continue
    }
    S.labD[l.key] = l.exact ? [l.at[0], l.at[1]] : dd ? [dd[0] + (l.at[0] - dd[0]) * fl, dd[1] + (l.at[1] - dd[1]) * fl] : [l.at[0] + (l.enter?.[0] ?? 0), l.at[1] + (l.enter?.[1] ?? 0)]
  }
  // a label that goes (or drops out in one frame) fades out where it was drawn
  const shownOp = (l: Lab, born: number | undefined) => l.op * (l.fade ? clamp((S.time - (born ?? S.time)) / l.fade, 0, 1) : 1)
  const now = new Map(S.labs.map(l => [l.key, l]))
  /** how much of a fading label is left to see */
  const left = (g: { lab: Lab; t: number }) => { const e = clamp((S.time - g.t) / 0.35, 0, 1); return g.lab.op * (1 - e * e * (3 - 2 * e)) }
  for (const l of before) {
    if (!l.ghost || !lastAt[l.key]) continue
    const was = shownOp(l, lastBorn[l.key])
    // (it came back while it was fading and goes again: the fade starts again from where it is now)
    if (S.labGone[l.key] && left(S.labGone[l.key]) > was) continue
    const n = now.get(l.key)
    if (was > 0.3 && (!n || shownOp(n, S.labBorn[l.key]) < 0.05)) S.labGone[l.key] = { lab: { ...l, at: lastAt[l.key], op: was, exact: true, rel: undefined, fade: undefined, pulse: false }, t: S.time }
  }
  for (const [key, gl] of Object.entries(S.labGone)) {
    if (S.time - gl.t >= 0.35) { delete S.labGone[key]; continue }
    const gk = `${key}~`
    S.labs.push({ ...gl.lab, key: gk, op: left(gl), ghost: false })
    keep.add(gk); S.labD[gk] = gl.lab.at; if (S.labBorn[gk] === undefined) S.labBorn[gk] = gl.t
  }
  for (const key of Object.keys(S.labD)) if (!keep.has(key)) { delete S.labD[key]; delete S.labBorn[key]; delete S.labO[key] }

  if (S.timers.length) {
    const due = S.timers.filter(t => S.time >= t.at)
    S.timers = S.timers.filter(t => S.time < t.at)
    for (const t of due) t.fn(S)
  }
  S.flashGood = Math.max(0, S.flashGood - dt)
  if (S.note && S.time > S.note.until) S.note = null
}

/** Mark the pieces that can be carried to glow. */
function grabPieces(n: ENode, ids: Set<string>) {
  if (n.k === "a") { if (ids.has(n.id)) n.grab = true; return }
  if (n.k === "row") { for (const c of n.items) grabPieces(c, ids); return }
  if (n.k === "frac") { grabPieces(n.num, ids); grabPieces(n.den, ids); return }
  if (n.k === "lines") { for (const q of n.rows) for (const c of [q.l, q.eq, q.r]) if (c) grabPieces(c, ids); return }
  if (n.k === "paren") grabPieces(n.child, ids)
}
/** Mark the pieces with these ids to breathe (the tree is built fresh every frame, so this is safe). */
function litPieces(n: ENode, ids: Set<string>) {
  if (n.k === "a") { if (ids.has(n.id)) n.pulse = true; return }
  if (n.k === "row") { for (const c of n.items) litPieces(c, ids); return }
  if (n.k === "frac") { litPieces(n.num, ids); litPieces(n.den, ids); return }
  if (n.k === "lines") { for (const q of n.rows) for (const c of [q.l, q.eq, q.r]) if (c) litPieces(c, ids); return }
  if (n.k === "paren") litPieces(n.child, ids)
}

/** Every number and word on the pictures, where it belongs this frame. */
function computeLabels(S: Scene, L: Layout): Lab[] {
  const out: Lab[] = []
  const sz = L.labelSize
  if (S.tiles && S.tiles.vis.v > 0.01) {
    const T = S.tiles
    const g = tilesGeom(S, T, drawnBox(S, L, "tiles"))
    if (T.sides && tilesExact(T) && T.turn.v < 0.02) {
      const per = T.n / T.rows
      const left = g.cx - (per * g.s) / 2
      const st = T.sideTex
      out.push({ key: "t-rows", tex: st ?? String(T.rows), col: CHALK, at: [left - sz * (st ? 0.6 + st.length * 0.13 : 1.2), g.top + (T.rows * g.s) / 2], size: sz * (st ? 1 : 1.2), op: T.vis.v * T.edge.v, pulse: T.pulse === "rows" })
      if (T.sides === true) out.push({ key: "t-per", tex: st ?? String(per), col: CHALK, at: [g.cx, g.top - sz * 1.1], size: sz * (st ? 1 : 1.2), op: T.vis.v * T.edge.v, pulse: T.pulse === "per" })
    }
  }
  if (S.grid && S.grid.vis.v > 0.01) {
    const G = S.grid
    const g = gridGeom(S, G, drawnBox(S, L, "grid"))
    for (let v = G.from; v <= G.to; v++) {
      const crossed = G.cross[v] !== undefined && S.time >= G.cross[v]
      out.push({ key: `g${v}`, tex: String(v), col: G.lit[v] ?? (crossed ? QUIET : CHALK), at: g.at(v), size: Math.min(sz, g.cell * 0.4), op: G.vis.v * (crossed ? 0.6 : 1), exact: true, pulse: G.pulse.includes(v) })
    }
  }
  if (S.trees && S.trees.vis.v > 0.01) {
    const T = S.trees
    const g = treesGeom(S, T, drawnBox(S, L, "trees"))
    for (const nd of Object.values(T.nodes)) {
      const born = clamp((S.time - nd.born - 0.45) / 0.35, 0, 1)
      if (born <= 0) continue
      out.push({ key: `n-${nd.id}`, tex: String(nd.v), col: nd.col ?? CHALK, at: g.pos[nd.id], size: g.size, op: T.vis.v * born, pulse: nd.pulse, ease: 0.14 })
    }
  }
  if (S.venn && S.venn.vis.v > 0.01) {
    const V = S.venn
    const g = vennGeom(S, V, drawnBox(S, L, "venn"))
    out.push({ key: "v-a", tex: V.a, col: BLUE, at: [g.A[0] - g.R * 0.55, g.cy - g.R - g.size * 0.75], size: g.size * 0.9, op: V.vis.v })
    out.push({ key: "v-b", tex: V.b, col: PINK, at: [g.B[0] + g.R * 0.55, g.cy - g.R - g.size * 0.75], size: g.size * 0.9, op: V.vis.v })
    for (const it of V.items) {
      const held = S.drag?.kind === "venn" && S.drag.id === it.id
      const goneOp = it.gone !== undefined ? clamp(1 - (S.time - it.gone) / 1.1, 0, 1) : 1
      if (goneOp <= 0) continue
      const at = held ? (S.drag as { p: Vec }).p : g.at[it.id] ?? (it.into ? g.at[it.into] : undefined) ?? [g.cx, g.cy]
      out.push({ key: `vi-${it.id}`, tex: it.tex, col: it.col ?? CHALK, at, size: g.size, op: V.vis.v * goneOp, pulse: it.pulse, ease: held ? 0.5 : it.into !== undefined ? 0.045 : 0.07, fade: 0.6, enter: [0, -12] })
    }
  }
  if (S.hops && S.hops.vis.v > 0.01) {
    const H = S.hops
    const g = hopsGeom(S, H, drawnBox(S, L, "hops"))
    H.lines.forEach((l, i) => {
      const y = g.y(i)
      const vals: number[] = []
      if (l.nums) vals.push(...l.nums)
      else for (let v = l.a; v <= l.b + 1e-9; v += l.every) vals.push(v)
      const gapMin = Math.min(...vals.slice(1).map((v, j) => Math.abs(g.X(l, v) - g.X(l, vals[j]))), g.x1 - g.x0)
      const longest = Math.max(1, ...vals.map(v => plainLen(l.numTex[String(v)] ?? String(v))))
      const lsz = l.stagger ? sz * 0.78 : Math.min(sz * 0.82, gapMin * (longest > 2 ? 1.3 / longest : 0.62))
      // hops back are drawn under the line: the numbers move down below them
      const under = l.runs.some(r => r.hop < 0) ? Math.min(26, (g.X(l, l.a + Math.abs(l.runs.find(r => r.hop < 0)!.hop)) - g.X(l, l.a)) * 0.5) + 4 : 0
      if (l.name) out.push({ key: `hn-${l.id}`, tex: l.name, col: l.col, at: [g.x0 - 14 - (plainLen(l.name) * sz * 0.5) / 2, y], size: sz * 0.92, op: H.vis.v, words: true, exact: true })
      // a staggered line: a number too close to the one before it drops to a second row
      let lastEnd = -Infinity, lastRow = 1
      for (const v of [...vals].sort((p, q) => p - q)) {
        const landed = l.hop > 0 && v > l.from && Math.abs((v - l.from) / l.hop - Math.round((v - l.from) / l.hop)) < 1e-9 && (v - l.from) / l.hop <= l.nD + 0.02
        const tex = l.numTex[String(v)] ?? groupNum(v)
        const half = (plainLen(tex) * lsz * 0.5) / 2 + 3
        const x = g.X(l, v)
        const row = l.stagger && x - half < lastEnd && lastRow === 0 ? 1 : 0
        if (l.stagger) { lastEnd = x + half; lastRow = row }
        out.push({ key: `hl-${l.id}-${v}`, tex, col: landed || l.marks.includes(v) ? l.col : QUIET, at: [x, y + lsz * 1.25 + under + row * lsz * 1.25], size: lsz, op: H.vis.v, exact: true })
      }
    })
  }
  if (S.bars && S.bars.vis.v > 0.01) {
    const B = S.bars
    const g = barsGeom(S, B, drawnBox(S, L, "bars"))
    for (const b of B.bars) {
      if (!b.label) continue
      const ys = g.rowsOf[b.id]
      out.push({ key: `bl-${b.id}`, tex: b.label, col: b.labelCol ?? CHALK, at: [g.labX - sz * 0.5, ys[0] + g.h / 2], size: Math.min(sz * 1.1, g.h * 0.75 + 8), op: B.vis.v * (b.op ?? 1), pulse: b.pulse })
    }
  }
  if (S.area && S.area.vis.v > 0.01) {
    const A = S.area
    const g = areaGeom(S, A, drawnBox(S, L, "area"))
    if (A.topLab) out.push({ key: "a-top", tex: A.topLab, col: BLUE, at: [g.x0 + (g.side * A.blue) / Math.max(1, A.cols) / 2, g.y0 - sz * 1.7], size: sz * 1.05, op: A.vis.v * A.blueOn.v, pulse: A.pulse === "blue" })
    if (A.sideLab) out.push({ key: "a-side", tex: A.sideLab, col: PINK, at: [g.x0 - sz * 1.7, g.y0 + (g.side * A.pink) / Math.max(1, A.rows) / 2], size: sz * 1.05, op: A.vis.v * A.pinkOn.v, pulse: A.pulse === "pink" })
  }
  if (S.ptable && S.ptable.vis.v > 0.01) {
    const P = S.ptable
    const g = ptableGeom(S, P, drawnBox(S, L, "ptable"))
    P.primes.forEach((p, k) => out.push({ key: `pth${k}`, tex: String(p), col: QUIET, at: [g.colX(k), g.y0 + g.headH / 2], size: g.size * 0.62, op: P.vis.v }))
    // a cell not yet written is left out, so it fades in when it is
    const cell = (r: number, k: number, e: number | null, col: string, key: string) => {
      if (e === null) return
      const p = P.primes[k]
      out.push({ key, tex: e === 0 ? "" : e === 1 ? String(p) : `${p}^{${e}}`, col, at: [g.colX(k), g.rowY(r)], size: g.size, op: P.vis.v, pulse: P.litCol === k && r >= 0, fade: 0.6, enter: [0, -10] })
    }
    P.rows.forEach((rw, r) => {
      out.push({ key: `ptn${r}`, tex: rw.name, col: rw.col, at: [g.x0 + g.nameW / 2, g.rowY(r)], size: g.size * 0.85, op: P.vis.v })
      rw.pw.forEach((e, k) => cell(r, k, e, rw.col, `ptc${r}-${k}`))
    })
    if (P.res) {
      out.push({ key: "ptnr", tex: P.res.name, col: CHALK, at: [g.x0 + g.nameW / 2, g.rowY(-1)], size: g.size * 0.8, op: P.vis.v })
      P.res.pw.forEach((e, k) => cell(-1, k, e, CHALK, `ptr-${k}`))
    }
  }
  if (S.lists && S.lists.vis.v > 0.01) {
    const Ls = S.lists
    const g = listsGeom(S, Ls, drawnBox(S, L, "lists"))
    Ls.rows.forEach((r, i) => {
      out.push({ key: `ll-${r.id}`, tex: r.label, col: r.col, at: [g.x0 + g.labW / 2 - 6, g.y(i)], size: g.size, op: Ls.vis.v })
      const shown = r.shown ?? r.nums.length
      r.nums.forEach((n, j) => {
        if (j >= shown) return
        out.push({ key: `li-${r.id}-${n}`, tex: String(n), col: CHALK, at: g.at(i, j), size: g.size, op: Ls.vis.v, pulse: Ls.pulse.includes(`${r.id}:${n}`), fade: 0.4, enter: [0, -10] })
      })
      if (r.more && shown >= r.nums.length) out.push({ key: `lm-${r.id}`, tex: "\\ldots", col: QUIET, at: g.at(i, r.nums.length), size: g.size, op: Ls.vis.v })
    })
  }
  if (S.tiles && S.tiles.vis.v > 0.01 && S.tiles.split) {
    const T = S.tiles
    const g = tilesGeom(S, T, drawnBox(S, L, "tiles"))
    const per = Math.max(1, Math.floor(T.n / Math.max(1, T.rows)))
    const left = g.cx - (per * g.s) / 2
    let at = 0
    ;(T.split ?? []).forEach((len, i) => {
      const tx = T.splitTex?.[i] ?? String(len)
      out.push({ key: `tsx${i}`, tex: tx, col: CHALK, at: [left + (at + len / 2) * g.s, g.top - sz * 0.95], size: sz, op: T.vis.v, fade: 0.6, enter: [0, -8] })
      out.push({ key: `tsy${i}`, tex: tx, col: CHALK, at: [left - sz * (0.6 + Math.max(2, plainLen(`$${tx}$`)) * 0.3), g.top + (at + len / 2) * g.s], size: sz, op: T.vis.v, fade: 0.6, enter: [-8, 0] })
      at += len
    })
  }
  if (S.tiles && S.tiles.vis.v > 0.01 && S.tiles.blocks.length) {
    const T = S.tiles
    const g = tilesGeom(S, T, drawnBox(S, L, "tiles"))
    const per = Math.max(1, Math.floor(T.n / Math.max(1, T.rows)))
    const left = g.cx - (per * g.s) / 2
    T.blocks.forEach((b, i) => {
      if (!b.label) return
      const e = b.t0 === undefined ? 1 : clamp((S.time - b.t0 - 0.3) / 0.5, 0, 1)
      const bw = (b.c1 - b.c0) * g.s, bh = (b.r1 - b.r0) * g.s
      out.push({ key: `tb${i}`, tex: b.label, col: CHALK, at: [left + ((b.c0 + b.c1) / 2) * g.s, g.top + ((b.r0 + b.r1) / 2) * g.s], size: Math.min(sz * 1.15, Math.max(11, Math.min(bw, bh) * 0.5)), op: T.vis.v * e, pulse: b.pulse })
    })
  }
  if (S.hops && S.hops.vis.v > 0.01) {
    const H = S.hops
    const g = hopsGeom(S, H, drawnBox(S, L, "hops"))
    H.lines.forEach((l, i) => l.pts.forEach((pt, j) => {
      const e = pt.t0 === undefined ? 1 : clamp((S.time - pt.t0) / 0.5, 0, 1)
      out.push({ key: `hp-${l.id}-${j}`, tex: pt.tex, col: pt.col ?? l.col, at: [g.X(l, pt.v), g.y(i) - sz * 1.45], size: sz * 0.9, op: H.vis.v * e, enter: [0, -8] })
    }))
  }
  if (S.cubes && S.cubes.vis.v > 0.01 && S.cubes.labs) {
    const C = S.cubes
    const g = cubesGeom(S, C, drawnBox(S, L, "cubes"))
    const n = C.side
    const op = C.vis.v * clamp(C.shownD - (n * n * n - 1), 0, 1)
    // the two bottom edges at the front, and the upright edge at the right
    const a = g.P(n / 2, n, 0), b = g.P(n, n / 2, 0), c = g.P(n, 0, n / 2)
    out.push({ key: "cb-x", tex: String(n), col: CHALK, at: [a[0] - sz * 0.75, a[1] + sz * 0.85], size: sz, op })
    out.push({ key: "cb-y", tex: String(n), col: CHALK, at: [b[0] + sz * 0.75, b[1] + sz * 0.85], size: sz, op })
    out.push({ key: "cb-z", tex: String(n), col: CHALK, at: [c[0] + sz * 0.9, c[1]], size: sz, op })
  }
  if (S.squares && S.squares.vis.v > 0.01) {
    const Q = S.squares
    const g = squaresGeom(S, Q, drawnBox(S, L, "squares"))
    for (const it of Q.items) {
      const p = g.at[it.id]
      if (!p || p.s < 2) continue
      if (it.area) out.push({ key: `sqa-${it.id}`, tex: it.area, col: it.col, at: p.s > sz * 1.6 ? [p.x + p.s / 2, p.y + p.s / 2] : [p.x + p.s / 2, p.y - sz * 0.9], size: Math.min(sz * 1.25, Math.max(13, p.s * 0.34)), op: Q.vis.v, pulse: it.pulse })
      if (it.sideLab) out.push({ key: `sqs-${it.id}`, tex: it.sideLab, col: it.ask ? PINK : CHALK, at: [p.x + p.s / 2, g.bottom + sz * 1.05], size: sz * 1.05, op: Q.vis.v, pulse: it.ask })
    }
  }
  if (S.ladder && S.ladder.vis.v > 0.01) {
    const Ld = S.ladder
    const g = ladderGeom(S, Ld, drawnBox(S, L, "ladder"))
    Ld.cols.forEach((cl, i) => {
      const e = clamp(Ld.shownD - i, 0, 1)
      if (e <= 0) return
      out.push({ key: `ldt-${cl.id}`, tex: cl.top, col: cl.col ?? CHALK, at: [g.x(i), g.topY], size: g.size, op: Ld.vis.v * e, pulse: Ld.lit === i })
      const eb = clamp((Ld.shownD - i) * 1.6 - 0.6, 0, 1)
      out.push({ key: `ldb-${cl.id}`, tex: cl.bot, col: CHALK, at: [g.x(i), g.botY], size: g.size, op: Ld.vis.v * eb, pulse: Ld.lit === i })
      if (i > 0 && Ld.arrow) {
        const ea = clamp(Ld.shownD - i + 0.4, 0, 1)
        out.push({ key: `lda-${cl.id}`, tex: Ld.arrow, col: YELLOW, at: [g.x(i - 0.5), g.arcY + g.arcDip + g.size * 0.55], size: g.size * 0.62, op: Ld.vis.v * ea })
        if (Ld.topArrow) out.push({ key: `ldq-${cl.id}`, tex: Ld.topArrow, col: QUIET, at: [g.x(i - 0.5), g.arcTopY - g.arcDip - g.size * 0.55], size: g.size * 0.56, op: Ld.vis.v * ea })
      }
    })
  }
  if (S.xgrid && S.xgrid.vis.v > 0.01) {
    const X = S.xgrid
    const g = xgridGeom(S, X, drawnBox(S, L, "xgrid"))
    X.across.forEach((t, c) => out.push({ key: `xa-${c}`, tex: t, col: BLUE, at: g.headA(c), size: g.size, op: X.vis.v, pulse: X.lit.includes(`a-${c}`), exact: true }))
    X.down.forEach((t, r) => out.push({ key: `xd-${r}`, tex: t, col: PINK, at: g.headD(r), size: g.size, op: X.vis.v, pulse: X.lit.includes(`d-${r}`), exact: true }))
    X.cells.forEach((rw, r) => rw.forEach((t, c) => {
      if (t === null) return
      const id = `${r}-${c}`
      const e = clamp((S.time - (X.born[id] ?? -99)) / 0.6, 0, 1)
      const gone = X.struck[id] !== undefined ? 1 - 0.55 * clamp((S.time - X.struck[id]) / 0.6, 0, 1) : 1
      out.push({ key: `xc-${id}`, tex: t, col: CHALK, at: g.cell(r, c), size: g.size, op: X.vis.v * e * gone, pulse: X.lit.includes(id), enter: [0, -8], exact: true })
    }))
  }
  if (S.overArcs.length && S.vis.eq.v > 0.01) {
    // each hop counted over its arc
    for (const [i, a] of S.overArcs.entries()) {
      if (!a.label) continue
      const d = S.eq.atoms[a.over]
      if (!d) continue
      const e = clamp((S.time - a.t0 - 0.35) / 0.4, 0, 1)
      const lsz = Math.max(12, S.eq.drawn * 0.42), hgt = Math.max(S.eq.drawn * 0.32, d.w * 0.42)
      out.push({ key: `oa-${i}`, tex: a.label, col: a.col, at: [d.x + d.w / 2, d.y - d.base - hgt - lsz * 0.8], size: lsz, op: S.vis.eq.v * e * eqSeen(d), exact: true })
    }
  }
  if (S.strip && S.strip.vis.v > 0.01) {
    const St = S.strip
    const g = stripGeom(S, St, drawnBox(S, L, "strip"))
    St.items.forEach((it, i) => {
      const p = g.at(i)
      out.push({ key: `st-${it.id}`, tex: it.tex, col: it.col ?? CHALK, at: p, size: g.size, op: St.vis.v * (it.faded ? 0.4 : 1), pulse: St.pulse.includes(it.id), exact: true })
      if (it.note) out.push({ key: `stn-${it.id}`, tex: it.note, col: it.noteCol ?? QUIET, at: [p[0], p[1] + g.size * 1.55], size: g.size * 0.7, op: St.vis.v, fade: 0.6, enter: [0, -8] })
    })
  }
  if (S.nest && S.nest.vis.v > 0.01) {
    const Ns = S.nest
    const g = nestGeom(S, Ns, drawnBox(S, L, "nest"))
    for (const r of ["N", "Z", "Q", "I"] as NRegion[]) {
      const rr = g.R[r]
      const op = Ns.vis.v * (S.dl[`nest:${r}`] ?? 0)
      if (op < 0.01) continue
      out.push({ key: `nsl-${r}`, tex: NEST_NAME[r], col: NEST_COL[r], at: [rr.x0 + 10 + NEST_NAME[r].length * g.size * 0.27, rr.y0 + g.labH * 0.55], size: g.size * 0.72, op, words: true, pulse: Ns.lit.includes(r) })
    }
    for (const it of Ns.items) {
      const held = S.drag?.kind === "nest" && S.drag.id === it.id
      const at = held ? (S.drag as { p: Vec }).p : g.at[it.id]
      if (!at) continue
      out.push({ key: `ni-${it.id}`, tex: it.tex, col: it.col ?? CHALK, at, size: g.size, op: Ns.vis.v, pulse: it.pulse, ease: held ? 0.5 : 0.07, fade: 0.5, enter: [0, -10] })
    }
  }
  // the probe on a number line: its value, and what it rounds to; a hop's label over (or under) it
  if (S.hops && S.hops.vis.v > 0.01) {
    const H = S.hops
    const g = hopsGeom(S, H, drawnBox(S, L, "hops"))
    H.lines.forEach((l, i) => {
      const y = g.y(i)
      if (l.probe && !l.probe.quiet) {
        const P = l.probe
        const r = roundUnit(P.v, P.unit)
        const fmt = (v: number) => (P.dp > 0 ? v.toFixed(P.dp) : String(Math.round(v)))
        const hit = Math.abs(r - P.to) < 1e-9
        out.push({ key: `pr-${l.id}`, tex: `${fmt(P.v)} \\to ${groupNum(r)}`, col: hit ? BLUE : QUIET, at: [g.X(l, P.v), y - sz * (P.rope ? 2.3 : 1.75)], size: sz * 0.95, op: H.vis.v, exact: true })
      }
      l.runs.forEach((rn, k) => {
        if (!rn.label || rn.nD < rn.n - 0.02) return
        const xa = g.X(l, rn.from), xb = g.X(l, rn.from + rn.n * rn.hop)
        const hgt = Math.min(26, Math.abs(g.X(l, rn.from + rn.hop) - xa) * 0.5)
        out.push({ key: `hr-${l.id}-${k}`, tex: rn.label, col: rn.col, at: [(xa + xb) / 2, rn.hop > 0 ? y - hgt - sz * 0.95 : y - sz * 0.85], size: sz * 0.85, op: H.vis.v, fade: 0.5 })
      })
    })
  }
  if (S.rods && S.rods.vis.v > 0.01) {
    const R = S.rods
    const g = rodsGeom(S, R, drawnBox(S, L, "rods"))
    const lsz = Math.min(sz, g.h * 0.62)
    let lowest = 0
    R.rods.forEach(r => {
      const sp0 = g.spans[r.id]
      const tw = (t: string) => plainLen(`$${t}$`) * lsz * 0.55
      if (r.name) {
        if (R.mode === "end") out.push({ key: `rn-${r.id}`, tex: r.name, col: r.col, at: [(sp0.xa + sp0.xb) / 2, sp0.y - lsz * 0.95], size: lsz, op: R.vis.v, exact: true, words: true })
        else out.push({ key: `rn-${r.id}`, tex: r.name, col: r.col, at: [g.nameX - tw(r.name) / 2, sp0.y + g.h / 2], size: lsz, op: R.vis.v, exact: true, words: true })
      }
      if (r.tex) out.push({ key: `rv-${r.id}`, tex: r.tex, col: CHALK, at: [(sp0.xa + sp0.xb) / 2, sp0.y + g.h / 2], size: lsz, op: R.vis.v, exact: true, fade: 0.5 })
      if (R.bands && r.loTex) out.push({ key: `rlo-${r.id}`, tex: r.loTex, col: r.col, at: [sp0.lo - tw(r.loTex) * 0.42, sp0.y + g.h + lsz * 1.0], size: lsz * 0.85, op: R.vis.v, exact: true, fade: 0.5 })
      if (R.bands && r.hiTex) out.push({ key: `rhi-${r.id}`, tex: r.hiTex, col: r.col, at: [sp0.hi + tw(r.hiTex) * 0.42, sp0.y + g.h + lsz * 1.0], size: lsz * 0.85, op: R.vis.v, exact: true, fade: 0.5 })
      lowest = Math.max(lowest, sp0.y + g.h + (R.bands && (r.loTex || r.hiTex) ? lsz * 1.7 : 0))
    })
    if (R.brace) {
      const e = clamp((S.time - R.brace.t0) / 0.6, 0, 1)
      if (R.mode === "end") {
        const last = g.spans[R.rods[R.rods.length - 1].id]
        out.push({ key: "rbr", tex: R.brace.tex, col: R.brace.col, at: [(g.x0 + last.xb) / 2, lowest + 14 + lsz * 0.95], size: lsz * 1.05, op: R.vis.v * e, exact: true })
      } else if (R.rods.length >= 2) {
        const a = g.spans[R.rods[0].id], b = g.spans[R.rods[1].id]
        out.push({ key: "rbr", tex: R.brace.tex, col: R.brace.col, at: [(a.xb + b.xb) / 2, a.y - 12 - lsz * 0.85], size: lsz * 1.05, op: R.vis.v * e, exact: true })
      }
    }
  }
  if (S.rect && S.rect.vis.v > 0.01) {
    const P = S.rect
    const g = rectGeom(S, P, drawnBox(S, L, "rect"))
    const sz = L.labelSize * 1.12
    const tw = (t: string) => plainLen(`$${t}$`) * sz * 0.55
    if (P.wTex) {
      out.push({ key: "rc-b", tex: P.wTex, col: CHALK, at: [g.left + g.w / 2, g.top + g.h + sz * 1.0], size: sz, op: P.vis.v, exact: true, fade: 0.5 })
      if (P.all) out.push({ key: "rc-t", tex: P.wTex, col: CHALK, at: [g.left + g.w / 2, g.top - sz * 0.95], size: sz, op: P.vis.v, exact: true, fade: 0.5 })
    }
    if (P.hTex) {
      out.push({ key: "rc-l", tex: P.hTex, col: CHALK, at: [g.left - tw(P.hTex) / 2 - 12, g.top + g.h / 2], size: sz, op: P.vis.v, exact: true, fade: 0.5 })
      if (P.all) out.push({ key: "rc-r", tex: P.hTex, col: CHALK, at: [g.left + g.w + tw(P.hTex) / 2 + 12, g.top + g.h / 2], size: sz, op: P.vis.v, exact: true, fade: 0.5 })
    }
    if (P.inTex) out.push({ key: "rc-in", tex: P.inTex, col: CHALK, at: [g.left + g.w / 2, g.top + g.h / 2], size: sz * 1.1, op: P.vis.v, exact: true, fade: 0.5 })
  }
  if (S.mbar && S.mbar.vis.v > 0.01) {
    const M = S.mbar
    const g = mbarGeom(S, M, drawnBox(S, L, "mbar"))
    for (const r of M.rows) {
      const d = mrowDrawn(S, r.id)
      if (!d) continue
      const nm = r.nameTex ?? r.name
      if (nm) {
        const words = !r.nameTex, phrase = !!r.nameTex
        const w0 = plainLen(nm) * sz * 0.5
        if (g.alone(r)) out.push({ key: `mn-${r.id}`, tex: nm, col: r.nameCol ?? r.col, at: [g.nameX - w0 / 2, d.y + g.bh / 2], size: sz, op: M.vis.v, words, phrase, ease: 0.09 })
        else out.push({ key: `mn-${r.id}`, tex: nm, col: r.nameCol ?? r.col, at: [(d.x0 + d.x1) / 2, d.y + g.bh + sz * 0.95], size: sz * 0.9, op: M.vis.v, words, phrase, ease: 0.09 })
      }
      if (r.vals) {
        const whole = Math.floor(r.n + 1e-9)
        const bw = (d.x1 - d.x0) / Math.max(1e-9, r.n)
        const longest = Math.max(1, ...r.vals.map(v => (v ? plainLen(`$${v}$`) : 1)))
        const vsz = Math.min(sz * 1.02, g.bh * 0.46, bw / (longest * 0.6 + 0.5))
        r.vals.forEach((v, j) => {
          if (!v || j >= whole) return
          out.push({ key: `mv-${r.id}-${j}`, tex: v, col: CHALK, at: [d.x0 + (j + 0.5) * bw, d.y + g.bh / 2], size: vsz, op: M.vis.v, exact: true, fade: 0.55, enter: [0, -10] })
        })
      }
    }
    for (const m of M.marks) {
      const e = m.t0 === undefined ? 1 : clamp((S.time - m.t0) / 0.5, 0, 1)
      const y = g.y(m.line)
      if (m.top) out.push({ key: `mt-${m.line}-${m.at}`, tex: m.top, col: m.col ?? QUIET, at: [g.X(m.at), y - sz * 0.95], size: sz * 0.85, op: M.vis.v * e, exact: true, fade: 0.5 })
      if (m.bot) out.push({ key: `mb-${m.line}-${m.at}`, tex: m.bot, col: m.botCol ?? m.col ?? QUIET, at: [g.X(m.at), y + g.bh + sz * 0.95], size: sz * 0.85, op: M.vis.v * e, exact: true, fade: 0.5 })
    }
    M.braces.forEach(b => {
      const e = clamp((S.time - b.t0) / 0.6, 0, 1)
      const y = g.y(b.line)
      const x = (g.X(b.from) + g.X(b.to)) / 2
      out.push({ key: `mbr-${b.line}-${b.side}-${b.from}-${b.to}`, tex: b.tex, col: b.col, at: [x, b.side === "up" ? y - 18 - sz * 0.8 : y + g.bh + 18 + sz * 0.8], size: sz, op: M.vis.v * e, exact: true })
    })
  }
  if (S.scale && S.scale.vis.v > 0.01) {
    const Sc = S.scale
    const g = scaleGeom(S, Sc, drawnBox(S, L, "scale"))
    const op = Sc.vis.v
    // how far a label reaches from its middle, across the line (its width upright, its height lying)
    const halfN = (tex: string, size: number) => (measure(tex, size).w / 2) * (1 - g.t) + size * 0.62 * g.t
    const at = (p: Vec, k: number): Vec => [p[0] + g.n[0] * k, p[1] + g.n[1] * k]
    const lo = Math.min(g.a, g.b), hi = Math.max(g.a, g.b)
    const tickOut = g.tw ? g.tw / 2 + 11 : 8
    // the room each number needs along the line: its height upright, its width lying
    const wide = Math.max(...[Sc.a, Sc.b].map(v => measure(groupNum(v), g.sz).w))
    const need = (1 - g.t) * g.sz * 1.25 + g.t * (wide + 6)
    let ev = Sc.every
    for (const k of [2, 2.5, 2, 2, 2.5, 2]) { if (ev * g.unit >= need) break; ev *= k }
    for (let v = Math.ceil(lo / ev - 1e-9) * ev; v <= hi + 1e-9; v += ev) {
      const vv = Number(v.toFixed(6))
      if (vv < Sc.a - 1e-9 || vv > Sc.b + 1e-9) continue
      const tex = groupNum(vv)
      const size = vv === 0 ? g.sz * 1.12 : g.sz
      const col = Sc.signs ? (vv < 0 ? BLUE : vv > 0 ? YELLOW : CHALK) : CHALK
      out.push({ key: `sc-${vv}`, tex, col, at: at(g.P(vv), tickOut + 7 + halfN(tex, size)), size, op: op * (vv === 0 ? 1 : 0.88), exact: true, fade: 0.5 })
    }
    if (Sc.unit && g.t < 0.95) { const p = g.P(hi); out.push({ key: "sc-unit", tex: Sc.unit, col: CHALK, at: [p[0] + g.d[0] * g.sz * 1.9 + g.n[0] * (tickOut + 12), p[1] + g.d[1] * g.sz * 1.9], size: g.sz * 1.05, op: op * 0.8 * (1 - g.t), exact: true }) }
    const side = g.tw ? g.tw / 2 : 0
    for (const q of Sc.pts) {
      if (!q.tex || S.time < q.t0) continue
      out.push({ key: `sp-${q.id}`, tex: q.tex, col: q.col, at: at(g.P(q.v), -(g.ptOff[q.id] ?? side + 14)), size: g.psz, op, exact: true, fade: 0.45, pulse: q.pulse })
    }
    for (const m of Sc.moves) {
      if (!m.tex) continue
      const e = clamp((S.time - m.t0) / m.dur, 0, 1)
      if (e < 0.55) continue
      const midP = g.P((m.from + m.to) / 2)
      const lane = (m.arc ? side : g.lane0 + 18) + (m.lane ?? 0) * g.sz * 1.7
      const bulge = m.arc ? 3 + Math.min(26, Math.abs(m.to - m.from) * g.unit * 0.5) : 0
      out.push({ key: `sm-${m.id}`, tex: m.tex, col: m.col, at: at(midP, -(lane + bulge + 9 + halfN(m.tex, g.sz))), size: g.sz, op, exact: true, fade: 0.4 })
    }
    for (const b of Sc.braces) {
      const e = clamp((S.time - b.t0) / 0.6, 0, 1)
      if (e < 0.5) continue
      const lane = g.lane0 + 12 + (b.lane ?? 0) * g.sz * 2.3
      out.push({ key: `sb-${b.id}`, tex: b.tex, col: b.col, at: at(g.P((b.lo + b.hi) / 2), -(lane + 17 + halfN(b.tex, g.sz * 1.05))), size: g.sz * 1.05, op, exact: true, fade: 0.4 })
    }
  }
  if (S.atiles && S.atiles.vis.v > 0.01) {
    const T = S.atiles
    const g = atilesGeom(S, T, drawnBox(S, L, "atiles"))
    for (const t of T.tiles) {
      if (t.k === "1") continue
      const x = S.dl[`ta:${t.id}x`], y = S.dl[`ta:${t.id}y`]
      if (x === undefined) continue
      const [l, h] = tileSize(S, t)
      const e = tileShow(S, t)
      const filled = t.fill !== undefined
      const name = t.k === "x2" ? `${t.v ?? "x"}^2` : (t.v ?? t.k)
      const tex = t.tex ?? (filled ? String(t.k === "x2" ? t.fill! * t.fill! : t.fill) : `${t.neg ? "-" : ""}${name}`)
      if (tex) out.push({ key: `at-${t.id}`, tex, ghost: true, col: filled && t.tex === undefined ? CHALK : t.k === "y" ? PINK : BLUE, at: [x + (l * g.u) / 2, y + (h * g.u) / 2], size: tileNum(S, t, g.u), op: T.vis.v * e, exact: true })
    }
  }
  if (S.iline && S.iline.vis.v > 0.01) {
    const I = S.iline
    const g = ilineGeom(S, I, drawnBox(S, L, "iline"))
    const op = I.vis.v
    for (const { v, e } of g.marks) if ((v - Math.ceil(I.a)) % g.every === 0) out.push({ key: `il-n${v}`, tex: String(v), col: CHALK, at: [g.P(v)[0], g.y + g.sz * 1.35], size: g.sz, op: op * 0.9 * e, exact: true, fade: 0.4, ghost: true })
    if (I.v) out.push({ key: "il-v", tex: I.v, col: QUIET, at: [g.x1 + 30, g.y + g.sz * 1.35], size: g.sz, op, exact: true, fade: 0.4 })
    for (const q of I.pts) {
      const x = g.P(S.dl[`ip:${q.id}`] ?? q.v)[0]
      out.push({ key: `il-p${q.id}`, tex: q.tex, col: q.col, at: [x, g.y - g.sz * 1.5], size: g.sz * 1.1, op: op * clamp((S.time - q.t0) / 0.5, 0, 1), exact: true, ghost: true })
    }
  }
  if (S.fmach && S.fmach.vis.v > 0.01) {
    const F = S.fmach
    const g = fmachGeom(S, F, drawnBox(S, L, "fmach"))
    const put = (b: FBox, i: number, y: number) => out.push({ key: `fm-${b.id}`, tex: b.tex, col: b.col, at: [g.x(i), y], size: g.sz, op: F.vis.v * clamp((S.time - b.t0) / 0.5, 0, 1), exact: true, ghost: true })
    F.top.forEach((b, i) => put(b, i, g.yTop))
    F.bot.forEach((b, i) => { if (b) put(b, i, g.yBot) })
  }
  if (S.curve && S.curve.vis.v > 0.01) {
    const C = S.curve
    const g = curveGeom(S, C, drawnBox(S, L, "curve"))
    const op = C.vis.v
    const ax = C.y0 <= 0 && C.y1 >= 0 ? 0 : C.y0
    const ay = C.x0 <= 0 && C.x1 >= 0 ? 0 : C.x0
    const onAxis = (q: CPt) => q.below && q.y === 0
    for (let x = Math.ceil(C.x0); x <= C.x1; x++) if (x % g.every === 0 && x !== ay && !C.pts.some(q => onAxis(q) && q.x === x)) out.push({ key: `cv-x${x}`, tex: String(x), col: DIM, at: [g.P(x, ax)[0], g.P(x, ax)[1] + g.sz * 0.95], size: g.sz, op: op * 0.95, exact: true, fade: 0.4 })
    for (let y = Math.ceil(C.y0); y <= C.y1; y++) if (y % g.every === 0 && y !== ax) out.push({ key: `cv-y${y}`, tex: String(y), col: DIM, at: [g.P(ay, y)[0] - g.sz * (0.55 + 0.3 * String(y).length), g.P(ay, y)[1]], size: g.sz, op: op * 0.95, exact: true, fade: 0.4 })
    out.push({ key: "cv-xn", tex: "x", col: QUIET, at: [g.X1 + g.sz * 1.1, g.P(0, ax)[1]], size: g.sz * 1.15, op, exact: true, fade: 0.4 })
    out.push({ key: "cv-yn", tex: "y", col: QUIET, at: [g.P(ay, 0)[0], g.Y0 - g.sz * 0.6], size: g.sz * 1.15, op, exact: true, fade: 0.4 })
    // the curve's name, at the top between its arms
    if (C.label) out.push({ key: "cv-lab", tex: C.label, col: C.col, at: [(g.X0 + g.X1) / 2, g.Y0 + g.sz * 1.1], size: g.sz * 1.15, op: op * clamp((S.time - C.t0 - 1.6) / 0.5, 0, 1), exact: true })
    for (const q of C.pts) if (q.tex) {
      const [px, py] = g.P(q.x, q.y)
      const u = clamp((S.time - q.t0) / 0.5, 0, 1)
      if (onAxis(q)) out.push({ key: `cv-x${q.x}`, tex: q.tex, col: q.col, at: [px, g.P(q.x, ax)[1] + g.sz * 1.05], size: g.sz * (1.25 + 0.25 * Math.sin(Math.PI * u)), op: op * Math.max(0.6, u), exact: true })
      else out.push({ key: `cv-p${q.id}`, tex: q.tex, col: q.col, at: [px, py - g.sz * 1.6], size: g.sz * 1.2, op: op * u, exact: true })
    }
  }
  // the graph's labels fade out when they go
  const g0 = out.length
  graphLabels(S, L, out)
  figLabels(S, L, out)
  geoLabels(S, L, out)
  statLabels(S, L, out)
  for (let i = g0; i < out.length; i++) out[i].ghost = true
  if (S.seq && S.seq.vis.v > 0.01) {
    const Q = S.seq
    const g = seqGeom(S, Q, drawnBox(S, L, "seq"), L)
    const op = Q.vis.v
    for (const r of g.rows) {
      const y = g.rowY[r.id]
      const u0 = clamp((S.time - r.t0) / 0.5, 0, 1)
      if (r.label) out.push({ key: `sq-l${r.id}`, tex: r.label, col: r.col ?? DIM, at: [g.labX, y], size: g.size * (r.label.includes("$") ? 0.8 : 0.64), op: op * u0, phrase: true, exact: true })
      r.cells.forEach((c, i) => {
        if (!c) return
        const u = clamp((S.time - r.t0 - i * 0.22) / 0.45, 0, 1)
        out.push({ key: `sq-c${r.id}-${i}-${c}`, tex: c, col: r.cellCols?.[i] ?? r.col ?? CHALK, at: [g.x(i), y], size: g.size, op: op * u, exact: true, fade: 0.5, enter: [0, -8] })
      })
    }
    for (const h of g.hops) {
      const p = g.hop(h)
      const u = clamp((S.time - h.t0 - 0.5) / 0.4, 0, 1)
      out.push({ key: `sq-h${h.row}-${h.i}-${h.level ?? 0}`, tex: h.tex, col: h.col, at: [(p.xa + p.xb) / 2, p.top + p.dir * g.size * 0.3], size: g.size * 0.62, op: op * u, exact: true, fade: 0.4 })
    }
    for (const q of Q.downs) {
      const y0 = g.rowY[q.from], y1 = g.rowY[q.to]
      if (y0 === undefined || y1 === undefined) continue
      const u = clamp((S.time - q.t0 - 0.6) / 0.4, 0, 1)
      if (q.tex) out.push({ key: `sq-d${q.from}-${q.to}-${q.i}`, tex: q.tex, col: q.col, at: [g.x(q.i) + g.colW * 0.3, (y0 + y1) / 2], size: g.size * 0.6, op: op * u, exact: true, fade: 0.4 })
    }
    for (const p of g.pats) {
      const u = clamp((S.time - p.t0) / 0.5, 0, 1)
      out.push({ key: `sq-p${p.n}`, tex: p.name ?? `Pattern ${p.n}`, col: DIM, at: [g.x(p.i), g.patTop + g.patH * g.d + g.size * 0.75], size: g.size * 0.5, op: op * u, words: true, exact: true })
    }
  }
  if (S.abox && S.abox.vis.v > 0.01) {
    const A = S.abox
    const g = aboxGeom(S, A, drawnBox(S, L, "abox"))
    const op = A.vis.v
    A.cols.forEach((c, j) => out.push({ key: `abc-${j}`, tex: c.ask ? "?" : c.tex, col: c.ask ? PINK : c.col, at: [(g.xs[j] + g.xs[j + 1]) / 2, g.y0 - g.sz * 0.85], size: g.sz, op, exact: true, fade: 0.4 }))
    A.rows.forEach((r, i) => out.push({ key: `abr-${i}`, tex: r.ask ? "?" : r.tex, col: r.ask ? PINK : r.col, at: [g.x0 - 10 - measure(r.ask ? "?" : r.tex, g.sz).w / 2, (g.ys[i] + g.ys[i + 1]) / 2], size: g.sz, op, exact: true, fade: 0.4 }))
    A.cells.forEach((row, i) => row.forEach((tex, j) => {
      if (!tex) return
      const cw = g.xs[j + 1] - g.xs[j], ch = g.ys[i + 1] - g.ys[i]
      const size = Math.min(g.sz * 1.05, cw / Math.max(1.4, measure(tex, g.sz).w / g.sz + 0.6), ch * 0.5)
      out.push({ key: `abx-${i}-${j}-${tex}`, tex, col: CHALK, at: [(g.xs[j] + g.xs[j + 1]) / 2, (g.ys[i] + g.ys[i + 1]) / 2], size, op, exact: true, fade: 0.6, enter: [0, -6] })
    }))
  }
  if (S.tbl && S.tbl.vis.v > 0.01) {
    const T = S.tbl
    const g = tblGeom(S, T, drawnBox(S, L, "tbl"))
    const op = T.vis.v
    T.rows.forEach((r, i) => {
      if (S.time < r.t0) return
      const y = g.y(i)
      const wl = measure(r.l, g.sz).w, wr = measure(r.r, g.sz).w
      out.push({ key: `tl-${r.id}`, tex: r.l, col: r.lcol ?? CHALK, at: [g.eqX - g.sz * 0.6 - wl / 2, y], size: g.sz, op, exact: true, fade: 0.5, pulse: r.pulse })
      out.push({ key: `te-${r.id}`, tex: "=", col: QUIET, at: [g.eqX, y], size: g.sz, op, exact: true, fade: 0.5 })
      out.push({ key: `tr-${r.id}-${r.r}`, tex: r.r, col: r.rcol ?? CHALK, at: [g.eqX + g.sz * 0.6 + wr / 2, y], size: g.sz, op, exact: true, fade: 0.5, pulse: r.rpulse })
    })
    const wMax = Math.max(0, ...T.rows.map(r => measure(r.r, g.sz).w))
    for (const a of T.arcs) {
      const e = clamp((S.time - a.t0) / 0.6, 0, 1)
      if (e < 0.6) continue
      const y = (g.y(a.from) + g.y(a.to)) / 2
      out.push({ key: `ta-${a.from}-${a.to}`, tex: a.tex, col: a.col, at: [g.eqX + g.sz * 0.6 + wMax + g.sz * 1.5 + measure(a.tex, g.sz * 0.8).w / 2, y], size: g.sz * 0.8, op, exact: true, fade: 0.4 })
    }
  }
  if (S.packs && S.packs.vis.v > 0.01) {
    const P = S.packs
    const g = packsGeom(S, P, drawnBox(S, L, "packs"))
    const op = P.vis.v
    const lsz = Math.max(15, Math.min(sz, g.pw * 0.32))
    if (!P.extra && P.loose && P.looseTex) out.push({ key: "pk-l", tex: P.looseTex, col: YELLOW, at: [(g.looseX(0)[0] + g.looseX(P.loose - 1)[0]) / 2, g.labY], size: lsz, op, exact: true, fade: 0.5 })
    if (!P.extra && P.loose) out.push({ key: "pk-plus", tex: "+", col: QUIET, at: [g.plusX, g.cy], size: lsz * 1.2, op, exact: true })
    if (P.packsTex) out.push({ key: "pk-p", tex: P.packsTex, col: P.extra ? CHALK : BLUE, at: [(g.packX(0) + g.packX(g.nPacks - 1) + g.pw) / 2, g.labY], size: lsz, op, exact: true, fade: 0.5 })
  }
  if (S.dcol && S.dcol.vis.v > 0.01) {
    const D = S.dcol
    const g = dcolGeom(S, D, drawnBox(S, L, "dcol"))
    const op = D.vis.v
    for (const r of D.rows) {
      if (S.time < r.t0) continue
      const y = S.dl[`dr:${r.id}`] ?? g.y(D.rows.indexOf(r))
      const col = r.col ?? CHALK
      const [ip, fp = ""] = r.dec.split(".")
      if (r.tex) {
        const w = measure(r.tex, g.sz * 0.9).w
        out.push({ key: `dt-${r.id}`, tex: r.tex, col, at: [g.leftX - w / 2, y], size: g.sz * 0.9, op, exact: true, fade: 0.5 })
        out.push({ key: `de-${r.id}`, tex: "=", col: QUIET, at: [g.eqX, y], size: g.sz * 0.9, op, exact: true, fade: 0.5 })
      }
      const wi = measure(ip, g.sz).w
      out.push({ key: `di-${r.id}`, tex: ip, col, at: [g.ptX - g.pw / 2 - wi / 2, y], size: g.sz, op, exact: true, fade: 0.5 })
      if (fp || D.pad) out.push({ key: `dp-${r.id}`, tex: ".", col, at: [g.ptX, y], size: g.sz, op, exact: true, fade: 0.5 })
      for (let j = 0; j < Math.max(fp.length, D.pad); j++) {
        const zero = j >= fp.length
        if (zero && S.time < D.padT0) continue
        out.push({ key: `df-${r.id}-${j}`, tex: zero ? "0" : fp[j], col: zero ? QUIET : col, at: [g.ptX + g.pw / 2 + (j + 0.5) * g.dw, y], size: g.sz, op, exact: true, fade: zero ? 0.8 : 0.5 })
      }
      if (r.more) out.push({ key: `dm-${r.id}`, tex: "\\ldots", col, at: [g.ptX + g.pw / 2 + (Math.max(fp.length, D.pad) + 0.9) * g.dw, y], size: g.sz, op, exact: true, fade: 0.5 })
      if (r.note) out.push({ key: `dn-${r.id}`, tex: r.note, col: r.noteCol ?? GREEN, at: [g.ptX + g.pw / 2 + g.fracMax * g.dw + g.sz * 1.1, y], size: g.sz * 0.75, op, exact: true, fade: 0.3 })
    }
  }
  if (S.sets && S.sets.vis.v > 0.01) {
    const V = S.sets
    const g = setsGeom(S, V, drawnBox(S, L, "sets"))
    const op = V.vis.v
    if (V.xi) out.push({ key: "vxi", tex: "\\mathscr{E}", col: CHALK, at: [g.x0 - g.sz * 0.75, g.y0 + g.sz * 0.55], size: g.sz * 1.05, op, exact: true })
    V.defs.forEach((d, i) => {
      out.push({ key: `vn-${d.id}`, tex: d.tex, col: d.col, at: setNameAt(V, i, g.circles[i]), size: g.sz * 1.08, op, exact: true, pulse: V.lit.includes(d.id) })
    })
    const places = setItemPlaces(V, g)
    for (const it of V.items) {
      const held = S.drag?.kind === "sets" && S.drag.id === it.id
      const at = held ? (S.drag as { p: Vec }).p : places[it.id]
      if (!at) continue
      out.push({ key: `vs-${it.id}`, tex: it.tex, col: it.col ?? CHALK, at, size: g.sz, op: op * (it.at === null ? 1 : S.dl[`so:${it.at}`] ?? 1), pulse: it.pulse, ease: held ? 0.5 : 0.08, fade: 0.5, enter: [0, -10] })
    }
    for (const [m, tex] of Object.entries(V.counts)) {
      const at = g.slots(Number(m), 1, 1)[0]
      if (at) out.push({ key: `vc-${m}`, tex, col: tex === "?" ? PINK : CHALK, at, size: g.sz * 1.05, op: op * (S.dl[`so:${m}`] ?? 1), exact: true, fade: 0.5 })
    }
  }
  if (S.dline && S.dline.vis.v > 0.01) {
    const D = S.dline
    const g = dlineGeom(S, D, drawnBox(S, L, "dline"))
    const op = D.vis.v
    const tw = (t: string) => plainLen(t) * g.sz * 0.5
    // a name with maths in it (km$^2$) is a phrase
    out.push({ key: "dn-a", tex: D.aName, col: D.aCol, at: [g.nameX - tw(D.aName) / 2, g.yA], size: g.sz * 0.9, op, words: !D.aName.includes("$"), phrase: D.aName.includes("$"), exact: true })
    out.push({ key: "dn-b", tex: D.bName, col: D.bCol, at: [g.nameX - tw(D.bName) / 2, g.yB], size: g.sz * 0.9, op, words: !D.bName.includes("$"), phrase: D.bName.includes("$"), exact: true })
    out.push({ key: "dz-a", tex: "0", col: QUIET, at: [g.x0, g.yA - g.sz * 0.95], size: g.sz * 0.86, op, exact: true })
    out.push({ key: "dz-b", tex: "0", col: QUIET, at: [g.x0, g.yB + g.sz * 1.0], size: g.sz * 0.86, op, exact: true })
    for (const p of D.pairs) {
      const e = clamp((S.time - p.t0 - 0.3) / 0.5, 0, 1)
      const x = g.X(p.b)
      out.push({ key: `da-${p.id}`, tex: p.ask === "a" ? "?" : p.aTex, col: p.ask === "a" ? PINK : D.aCol, at: [x, g.yA - g.sz * 0.95], size: g.sz * 0.92, op: op * e, exact: true, pulse: p.pulse })
      out.push({ key: `db-${p.id}`, tex: p.ask === "b" ? "?" : p.bTex, col: p.ask === "b" ? PINK : D.bCol, at: [x, g.yB + g.sz * 1.0], size: g.sz * 0.92, op: op * e, exact: true, pulse: p.pulse })
    }
    for (const h of D.hops) {
      const pa = D.pairs.find(p => p.id === h.from), pb = D.pairs.find(p => p.id === h.to)
      if (!pa || !pb) continue
      const e = clamp((S.time - h.t0 - 0.6) / 0.5, 0, 1)
      const xm = (g.X(pa.b) + g.X(pb.b)) / 2
      out.push({ key: `dh-a-${h.from}-${h.to}`, tex: h.tex, col: h.col, at: [xm, g.yA - g.sz * 1.8 - g.sz * 0.7 - g.sz * 0.55], size: g.sz * 0.88, op: op * e, exact: true })
      if (g.mirror) out.push({ key: `dh-b-${h.from}-${h.to}`, tex: h.tex, col: h.col, at: [xm, g.yB + g.sz * 1.85 + g.sz * 0.7 + g.sz * 0.6], size: g.sz * 0.88, op: op * e, exact: true })
    }
  }
  if (S.years && S.years.vis.v > 0.01) {
    const Y = S.years
    const g = yearsGeom(S, Y, drawnBox(S, L, "years"))
    const op = Y.vis.v
    const tops: Record<string, number> = {}
    for (const c of Y.cols) {
      const d = yColDrawn(S, g, c)
      if (!d) continue
      tops[c.id] = d.top
      const cop = op * (c.faded ? 0.45 : 1)
      if (c.name) out.push({ key: `yn-${c.id}`, tex: c.name, col: DIM, at: [d.x, g.floorY + g.lsz * 1.0], size: g.lsz * 0.86, op: cop, words: true, exact: true })
      if (c.top) out.push({ key: `yt-${c.id}`, tex: c.top, col: c.topCol ?? CHALK, at: [d.x, d.top - g.lsz * 0.85], size: g.lsz, op: cop * (c.topAt === undefined ? 1 : clamp((S.time - c.topAt) / 0.5, 0, 1)), exact: true, fade: 0.5 })
      c.segs.forEach((sg, j) => {
        const ds = d.segs[j]
        const hpx = ds.y0 - ds.y1
        if (!sg.tex || hpx < g.lsz * 0.95) return
        const vsz = Math.min(g.lsz * 0.86, hpx * 0.62, g.cw / (plainLen(`$${sg.tex}$`) * 0.56 + 0.3))
        out.push({ key: `ys-${c.id}-${j}`, tex: sg.tex, col: CHALK, at: [d.x, (ds.y0 + ds.y1) / 2], size: vsz, op: cop, exact: true, fade: 0.5 })
      })
    }
    for (const a of Y.arrows) {
      const ia = Y.cols.findIndex(c => c.id === a.from), ib = Y.cols.findIndex(c => c.id === a.to)
      if (ia < 0 || ib < 0 || tops[a.from] === undefined || tops[a.to] === undefined) continue
      const e = clamp((S.time - a.t0 - 0.5) / 0.5, 0, 1)
      const xm = (S.dl[`yx:${a.from}`] + S.dl[`yx:${a.to}`]) / 2
      const yTopArc = Math.min(tops[a.from], tops[a.to]) - g.lsz * 1.45 - g.sz * 1.0
      out.push({ key: `ya-${a.from}-${a.to}`, tex: a.tex, col: a.col, at: [xm, yTopArc - g.sz * 0.6], size: g.lsz * 0.92, op: op * e, exact: true })
    }
    for (const b of Y.braces) {
      const c = Y.cols.find(x => x.id === b.col)
      const x = S.dl[`yx:${b.col}`]
      if (!c || x === undefined) continue
      const e = clamp((S.time - b.t0 - 0.4) / 0.5, 0, 1)
      const w0 = plainLen(`$${b.tex}$`) * g.sz * 0.52
      const ym = (Math.min(g.floorY, g.y(b.lo)) + Math.min(g.floorY, g.y(b.hi))) / 2
      out.push({ key: `yb-${b.col}-${b.lo}-${b.hi}`, tex: b.tex, col: b.c, at: [x + g.cw / 2 + 22 + w0 / 2, ym], size: g.sz * 0.92, op: op * e, exact: true })
    }
    if (Y.target) {
      const e = clamp((S.time - Y.target.t0 - 0.3) / 0.5, 0, 1)
      const w0 = plainLen(`$${Y.target.tex}$`) * g.sz * 0.52
      out.push({ key: "ytg", tex: Y.target.tex, col: Y.target.col, at: [g.x0 + g.used + 10 + w0 / 2, g.y(Y.target.v)], size: g.sz * 0.92, op: op * e, exact: true })
    }
  }
  for (const t of S.tags) out.push({ key: `tag-${t.key}`, tex: t.tex, col: t.col ?? CHALK, at: t.at, size: t.size ?? sz, op: 1, pulse: t.pulse, words: t.words, fade: 0.5 })
  return out
}

// ── beat helpers ─────────────────────────────────────────────────────────

export function show(S: Scene, keys: VisKey[]) {
  for (const key of VIS_KEYS) S.vis[key].t = keys.includes(key) ? 1 : 0
}
export function later(S: Scene, seconds: number, fn: (S: Scene) => void) { S.timers.push({ at: S.time + seconds, fn }) }
export function say(S: Scene, text: string, tone: "wrong" | "calm" = "wrong", seconds = 2.8) { S.note = { text, until: S.time + seconds, tone } }
/** A change over `dur` seconds (eased), after `wait`. */
export const over = (S: Scene, dur: number, set: (S: Scene, e: number) => void, wait = 0.4, end?: (S: Scene) => void) =>
  S.acts.push({ dur: wait }, { dur, run: (S2, e) => set(S2, e), end: S2 => { set(S2, 1); end?.(S2) } })

/** Clear what a beat sets. The pictures only fade (a beat that wants one back keeps it, and it glides on from where it was); the rest goes. */
export function resetBeat(S: Scene) {
  for (const k of PIECES) { const p = pieceOf(S, k); if (p) p.vis.t = 0 }
  if (S.moves) S.moves.vis.t = 0
  S.beside = false
  S.tags = []
  S.links = []
  S.card = null
  S.question = null
  for (const q of S.linePicks) q.off ??= S.time
  S.boxes = []
  S.eqFn = null
  S.eqLit = []
  S.eq.goneTo = {}
  S.choice = null
  S.sent = null
  S.input = null
  S.keyHint = []
  S.atomTaps = null
  S.onAtomTap = null
  S.atomWant = null
  S.lineWant = null
  S.dragAtoms = []
  S.crossEq = "eq"
  S.dragTex = {}
  S.dropOn = {}
  S.onAtomDrop = null
  S.onTiles = null
  S.onCellTap = null
  S.onNodeTap = null
  S.onVennDrop = null
  S.onLineTap = null
  S.onPartTap = null
  S.onBarTap = null
  S.onListTap = null
  S.onPCellTap = null
  S.onStripTap = null
  S.onNestDrop = null
  S.onXCellTap = null
  S.onBlockTap = null
  S.onYearTap = null
  S.onRegionTap = null
  S.onSetItemTap = null
  S.onSetDrop = null
  S.onScalePt = null
  S.onScaleLevel = null
  S.onDRowTap = null
  S.onTileTap = null
  S.onILineTap = null
  S.onILineDrag = null
  S.onPull = null
  S.onFmTap = null
  S.onCurveTap = null
  S.onGraph = null
  S.onGraphDrag = null
  S.onPtDrag = null
  S.onFigDrop = null
  S.onSeqTap = null
  S.onProbe = null
  S.cut = null
  S.overArcs = []
  S.claws = []
  S.algLines = []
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
  S.page = null
  S.voice = null
}

export function choose(S: Scene, options: string[], answer: number, onPick?: (S: Scene, k: number, right: boolean) => void, guess = false) {
  S.choice = { options, answer, picked: null, state: "idle", wrongAt: -9, guess, onPick }
}
export function pick(S: Scene, k: number) {
  if (S.question) S.question.open = false
  const ch = S.choice
  if (!ch || ch.state === "right" || ch.state === "guessed") return
  ch.picked = k
  if (k === ch.answer || ch.answer < 0) { ch.state = "right"; ch.onPick?.(S, k, true); return }
  if (ch.guess) { ch.state = "guessed"; ch.onPick?.(S, k, false); return }
  ch.state = "wrong"
  ch.wrongAt = S.time
  ch.onPick?.(S, k, false)
}

// ── the pointer ──────────────────────────────────────────────────────────

const tol = (S: Scene) => (S.touch ? 30 : 20)

/** Does this tile change when the one that is dragged does? (all of its letter) */
const pulled = (T: ATiles, t: ATile) => { const me = T.tiles.find(q => q.id === T.pull?.id); return !!me && t.k !== "1" && (t.k === "y") === (me.k === "y") }
/** Where the end that is dragged is: the right-hand end of a bar, the corner of a square, the middle under the last row. */
export function pullEnd(S: Scene): Vec | null {
  const T = S.atiles, t = T?.pull && T.tiles.find(q => q.id === T.pull!.id)
  if (!t || !T) return null
  const x = S.dl[`ta:${t.id}x`], y = S.dl[`ta:${t.id}y`], [l, h] = tileSize(S, t), u = S.dl.tu ?? 26
  if (x === undefined) return null
  if (T.pull!.rows !== undefined) return [atilesGeom(S, T, drawnBox(S, layout(S), "atiles")).cx, y + h * u]
  return [x + l * u, y + (t.k === "x2" ? h : h / 2) * u]
}
/** From the end that is dragged to where a test takes it. */
export function pullTo(S: Scene): { from: Vec; to: Vec } | null {
  const T = S.atiles, t = T?.pull && T.tiles.find(q => q.id === T.pull!.id), from = pullEnd(S), want = T?.pull?.want
  if (!t || !from || want === undefined) return null
  if (T!.pull!.rows !== undefined) return want === T!.pull!.rows ? null : { from, to: [from[0], from[1] + (want - T!.pull!.rows) * (1 + TILE_GAP) * (S.dl.tu ?? 26)] }
  if (want === t.fill) return null
  const by = (want - (t.fill ?? XLEN)) * (S.dl.tu ?? 26)
  return { from, to: [from[0] + by, from[1] + (t.k === "x2" ? by : 0)] }
}

export function pointerDown(S: Scene, p: Vec, touch: boolean): boolean {
  S.touch = touch
  const L = layout(S)
  // the question folded to one line: a tap opens it over the board, and any tap puts it away again
  if (S.question?.open) { S.question.open = false; return false }
  if (S.question && (L.question?.bar || L.question?.cut)) {
    const q = L.question.up ?? L.question
    if (p[0] > q.x0 && p[0] < q.x1 && p[1] > q.y0 - 4 && p[1] < q.y1 + 4) { S.question.open = true; return false }
  }
  // a part of a line on the open board (a hint asks for it)
  if (S.page?.onTap?.(S, p)) return false
  // a box of the working: type into it
  if (S.input?.kind === "multi" && S.input.state !== "right") {
    const cell = statBox(S, p, L), id = cell >= 0 ? `b${cell}` : eqHit(S.eq, p, S.input.boxes.map((_, i) => `b${i}`), touch ? 12 : 6)
    if (id) {
      const inp = S.input, i = Number(id.slice(1))
      if (inp.focus !== i) leaveBox(S, inp)
      inp.focus = i
      if (inp.state === "wrong") { inp.state = "idle"; if (!inp.okBox?.[i]) inp.boxes[i] = ""; if (inp.stale) inp.stale[i] = false }
      return false
    }
  }
  if (S.input && (S.input.kind === "alg" || S.input.kind === "num") && S.input.value && S.input.state !== "right" && S.input.state !== "guessed" && S.walkTex === null && on(S, "keypad") && eqHit(S.eq, p, ["box"], touch ? 14 : 8)) {
    const c = caretAt(p)
    if (c !== null) { setCaret(S.input, c); return false }
  }
  // a piece of the working to carry
  if (S.dragAtoms.length) {
    const id = eqHit(S.eq, p, S.dragAtoms, touch ? 16 : 10)
    if (id) { S.drag = { kind: "atom", id, p, start: p, moved: 0 }; return true }
  }
  if (S.atomTaps && S.onAtomTap) {
    const id = eqHit(S.eq, p, S.atomTaps, touch ? 14 : 8)
    if (id) { S.onAtomTap(S, id); return false }
  }
  if (S.scale?.drag && S.scale.level !== null && S.scale.vis.t > 0.5) {
    const Sc = S.scale
    const g = scaleGeom(S, Sc, drawnBox(S, L, "scale"))
    const v = g.valueAt(p)
    if (Math.abs(g.off(p)) < tol(S) + 30 && v > Math.min(Sc.a, Sc.b) - 1.5 && v < Math.max(Sc.a, Sc.b) + 1.5) {
      S.drag = { kind: "scale", moved: 0 }
      levelTo(S, Sc, v)
      return true
    }
  }
  if (S.tiles?.drag && S.tiles.vis.t > 0.5) {
    const g = tilesGeom(S, S.tiles, drawnBox(S, L, "tiles"))
    const hnd = tilesHandle(S.tiles, g)
    if (dist(p, hnd) < tol(S) + 18) { S.drag = { kind: "tiles", moved: 0, start: p }; return true }
  }
  if (S.hops && S.hops.vis.t > 0.5 && S.hops.lines.some(l => l.probe?.drag)) {
    const g = hopsGeom(S, S.hops, drawnBox(S, L, "hops"))
    for (let i = 0; i < S.hops.lines.length; i++) {
      const l = S.hops.lines[i]
      if (!l.probe?.drag) continue
      // the handle, or anywhere along the line near it: the point jumps to the finger
      if (Math.abs(p[1] - g.y(i)) < tol(S) + 22 && p[0] > g.x0 - 20 && p[0] < g.x1 + 20) {
        S.drag = { kind: "probe", line: l.id, moved: 0 }
        probeTo(S, l, g, p[0])
        return true
      }
    }
  }
  if (S.venn?.drag && S.venn.vis.t > 0.5) {
    const g = vennGeom(S, S.venn, drawnBox(S, L, "venn"))
    let best: string | null = null, bd = Infinity
    for (const it of S.venn.items) {
      if (it.gone !== undefined) continue
      const q = S.labD[`vi-${it.id}`] ?? g.at[it.id]
      if (!q) continue
      const d = dist(p, q)
      if (d < bd) { bd = d; best = it.id }
    }
    if (best && bd < g.size + tol(S)) { S.drag = { kind: "venn", id: best, p, moved: 0 }; return true }
  }
  if (S.sets?.drag && S.sets.vis.t > 0.5) {
    const V = S.sets
    const g = setsGeom(S, V, drawnBox(S, L, "sets"))
    const places = setItemPlaces(V, g)
    let best: string | null = null, bd = Infinity
    for (const it of V.items) {
      if (it.at !== null) continue
      const q = S.labD[`vs-${it.id}`] ?? places[it.id]
      if (!q) continue
      const d = dist(p, q)
      if (d < bd) { bd = d; best = it.id }
    }
    if (best && bd < g.sz * 1.3 + tol(S)) { S.drag = { kind: "sets", id: best, p, moved: 0 }; return true }
  }
  if (S.nest?.drag && S.nest.vis.t > 0.5) {
    const g = nestGeom(S, S.nest, drawnBox(S, L, "nest"))
    let best: string | null = null, bd = Infinity
    for (const it of S.nest.items) {
      const q = S.labD[`ni-${it.id}`] ?? g.at[it.id]
      if (!q) continue
      const d = dist(p, q)
      if (d < bd) { bd = d; best = it.id }
    }
    if (best && bd < g.size * 1.2 + tol(S)) { S.drag = { kind: "nest", id: best, p, moved: 0 }; return true }
  }
  {
    const what = graphDown(S, p, L, touch)
    if (what) { S.drag = { kind: "graph", what, moved: 0 }; return true }
  }
  {
    const d = statDown(S, p, L, touch)
    if (d) { S.drag = d; return true }
  }
  {
    const id = figDown(S, p, L, touch)
    if (id) { S.drag = { kind: "fig", id, start: p, was: S.fig!.shapes.find(s => s.id === id)?.move?.by ?? [0, 0], moved: 0 }; return true }
  }
  // the end of a tile (or anywhere on a tile of its letter)
  if (S.atiles?.pull && S.onPull && S.atiles.vis.t > 0.5) {
    const T = S.atiles, me = T.tiles.find(t => t.id === T.pull!.id), u = S.dl.tu ?? 26, r = tol(S), end = T.pull!.rows !== undefined ? pullEnd(S) : null
    const on = (end && dist(p, end) < r * 1.6) || me && T.tiles.find(t => {
      const x = S.dl[`ta:${t.id}x`], y = S.dl[`ta:${t.id}y`], [l, h] = tileSize(S, t)
      return (end || pulled(T, t)) && x !== undefined && p[0] > x - r && p[0] < x + l * u + r * 1.6 && p[1] > y - r && p[1] < y + h * u + r
    })
    if (me && on) { S.drag = { kind: "atile", start: p, was: T.pull!.rows ?? me.fill ?? XLEN, moved: 0 }; return true }
  }
  // which side of the one circle? Anywhere on that side will do: the whole arrow, and the line under it
  if (S.onILineTap && S.iline && S.iline.vis.t > 0.5 && S.iline.ends.length === 1 && (S.iline.tap === "side" || (S.iline.tap === "draw" && S.iline.n === 1))) {
    const I = S.iline, g = ilineGeom(S, I, drawnBox(S, L, "iline")), c = I.ends[0].v, dx = p[0] - g.P(c)[0], dy = p[1] - g.y
    if (Math.abs(dx) > 32 && dy > -76 && dy < 54 && p[0] > g.x0 - 60 && p[0] < g.x1 + 60) {
      S.onILineTap(S, { v: dx > 0 ? Math.max(c + 1, Math.round(g.valueAt(p[0]))) : Math.min(c - 1, Math.round(g.valueAt(p[0]))), x: p[0] })
      S.drag = { kind: "none", moved: 0 }
      return false
    }
  }
  // a circle of the student's own on the number line: dragged along it, or (let go where it was) tapped
  if (S.iline?.tap === "draw" && S.iline.vis.t > 0.5) {
    const g = ilineGeom(S, S.iline, drawnBox(S, L, "iline")), near0 = S.iline.ends.map((e, i) => ({ i, d: dist(p, g.P(e.v)) })).sort((a, b) => a.d - b.d)[0]
    if (near0 && near0.d < Math.max(16, Math.min(tol(S), g.unit * 0.62))) { S.drag = { kind: "iline", i: near0.i, start: p, moved: 0 }; return true }
  }
  // a solid is taken hold of anywhere on it, and turned
  if (geoHeld(S, p, L) && !geoTapped(S, p, L)) { S.drag = { kind: "turn", p, at: S.time, v: [0, 0], moved: 0 }; return true }
  tapAt(S, p, L)
  S.drag = { kind: "none", moved: 0 }
  return false
}

export function pointerMove(S: Scene, p: Vec) {
  const d = S.drag
  // the line under the mouse lights up when the lines are there to be tapped
  if (!S.touch && S.graph?.tap === "line" && S.onGraph) { const G = S.graph, g = graphGeom(S, G, drawnBox(S, layout(S), "graph")); S.lineHover = g.none ? null : lineNear(S, G, g, p) }
  if (!d) return
  if (d.kind === "tiles" && S.tiles) {
    d.moved += 1
    const T = S.tiles
    const g = tilesGeom(S, T, drawnBox(S, layout(S), "tiles"))
    const r = clamp(Math.round((p[1] - 16 - g.top) / g.s), 1, T.maxRows)
    if (r !== T.rows) { T.rows = r; S.onTiles?.(S, r, false) }
    return
  }
  if (d.kind === "venn" || d.kind === "nest" || d.kind === "sets") { d.moved += dist(p, d.p); d.p = p; return }
  if (d.kind === "scale" && S.scale) { d.moved += 1; levelTo(S, S.scale, scaleGeom(S, S.scale, drawnBox(S, layout(S), "scale")).valueAt(p)); return }
  if (d.kind === "probe" && S.hops) {
    const l = S.hops.lines.find(x => x.id === d.line)
    if (l?.probe) { d.moved += 1; probeTo(S, l, hopsGeom(S, S.hops, drawnBox(S, layout(S), "hops")), p[0]) }
    return
  }
  if (d.kind === "turn") {
    const dx = p[0] - d.p[0], dy = p[1] - d.p[1], dt = Math.max(1 / 120, S.time - d.at)
    d.moved += Math.hypot(dx, dy); d.p = p; d.at = S.time; d.v = [dx / dt, dy / dt]
    if (d.moved >= 5 && S.geo?.turn) turnBy(S.geo.turn, dx, dy)
    return
  }
  if (d.kind === "graph") { d.moved += 1; graphMove(S, p, layout(S), d.what); return }
  if (statMove(S, p, layout(S))) return
  if (d.kind === "fig") { d.moved = Math.max(d.moved, dist(p, d.start)); figMove(S, d.id, d.was, [p[0] - d.start[0], p[1] - d.start[1]], layout(S)); return }
  if (d.kind === "atile" && S.atiles?.pull) {
    d.moved = Math.max(d.moved, dist(p, d.start))
    const T = S.atiles, P = T.pull!, me = T.tiles.find(t => t.id === P.id), dx = p[0] - d.start[0], dy = p[1] - d.start[1]
    if (!me) return
    if (P.rows !== undefined) {
      const v = clamp(Math.round(d.was + dy / ((1 + TILE_GAP) * (S.dl.tu ?? 26))), P.lo, P.hi)
      if (v !== P.rows) { P.rows = v; S.onPull?.(S, v, false) }
      return
    }
    // (a square's corner goes whichever way the finger does)
    const v = clamp(Math.round(d.was + (me.k === "x2" && Math.abs(dy) > Math.abs(dx) ? dy : dx) / (S.dl.tu ?? 26)), P.lo, P.hi)
    if (v !== me.fill) { for (const t of T.tiles) if (pulled(T, t)) t.fill = v; S.onPull?.(S, v, false) }
    return
  }
  if (d.kind === "iline" && S.iline) {
    d.moved = Math.max(d.moved, dist(p, d.start))
    const I = S.iline, e = I.ends[d.i]
    if (d.moved < 9 || !e || I.tap !== "draw") return
    const v = clamp(Math.round(ilineGeom(S, I, drawnBox(S, layout(S), "iline")).valueAt(p[0])), Math.ceil(I.a), Math.floor(I.b))
    if (v !== e.v && !I.ends.some((q, i) => i !== d.i && q.v === v)) { e.v = v; S.onILineDrag?.(S) }
    return
  }
  if (d.kind === "atom") { d.moved = Math.max(d.moved, dist(p, d.start)); d.p = p }
}

export function pointerUp(S: Scene) {
  const d = S.drag
  S.drag = null
  if (!d) return
  if (d.kind === "graph") { graphUp(S, d.what); return }
  if (statUp(S, d, layout(S))) return
  // (let go while it is turning, a solid carries on a little)
  if (d.kind === "turn") { const T = S.geo?.turn; if (T && d.moved >= 5 && S.time - d.at < 0.08) T.fling = [T.pts ? clamp(d.v[0] * 0.3, -200, 200) : 0, clamp(d.v[1] * 0.3, -140, 140)]; return }
  if (d.kind === "fig") { figUp(S, d.id); return }
  if (d.kind === "atile") { const P = S.atiles?.pull, v = P?.rows ?? S.atiles?.tiles.find(t => t.id === P?.id)?.fill; if (v !== undefined && v !== d.was) S.onPull?.(S, v, true); return }
  if (d.kind === "iline") { const e = S.iline?.ends[d.i]; if (e && d.moved < 9) S.onILineTap?.(S, { v: e.v, x: d.start[0] }); return }
  if (d.kind === "tiles" && S.tiles) { S.onTiles?.(S, S.tiles.rows, true); return }
  if (d.kind === "scale" && S.scale && S.scale.level !== null) { S.onScaleLevel?.(S, S.scale.level, true); return }
  if (d.kind === "venn" && S.venn) {
    if (d.moved < 6) return
    const g = vennGeom(S, S.venn, drawnBox(S, layout(S), "venn"))
    S.onVennDrop?.(S, d.id, g.region(d.p))
    return
  }
  if (d.kind === "sets" && S.sets) {
    if (d.moved < 6) return
    const g = setsGeom(S, S.sets, drawnBox(S, layout(S), "sets"))
    S.onSetDrop?.(S, d.id, g.maskAt(d.p))
    return
  }
  if (d.kind === "nest" && S.nest) {
    if (d.moved < 6) return
    const g = nestGeom(S, S.nest, drawnBox(S, layout(S), "nest"))
    S.onNestDrop?.(S, d.id, g.region(d.p))
    return
  }
  if (d.kind === "atom") { if (d.moved > 10) S.onAtomDrop?.(S, d.id, d.p) }
}

/** Set a dragged level to the step nearest a value, inside its range. */
function levelTo(S: Scene, Sc: Scale, v: number) {
  const D = Sc.drag
  if (!D) return
  const nv = clamp(Number((Math.round(v / D.snap) * D.snap).toFixed(6)), D.lo, D.hi)
  if (nv !== Sc.level) { Sc.level = nv; S.onScaleLevel?.(S, nv, false) }
}

/** Move a probe to under the finger (to its step, inside its range); every value it passes is remembered. */
function probeTo(S: Scene, l: HopLine, g: ReturnType<typeof hopsGeom>, x: number) {
  const P = l.probe
  if (!P) return
  const raw = l.a + ((x - g.x0) / (g.x1 - g.x0)) * (l.b - l.a)
  const v = Number((Math.round(clamp(raw, P.lo, P.hi) / P.step) * P.step).toFixed(6))
  // fill in the steps between (a quick drag skips some)
  const from = P.v
  const n = Math.round(Math.abs(v - from) / P.step)
  for (let j = 0; j <= n; j++) {
    const u = Number((from + Math.sign(v - from) * j * P.step).toFixed(6))
    if (!P.seen.some(w => Math.abs(w - u) < 1e-9)) P.seen.push(u)
  }
  if (v !== P.v) { P.v = v; S.onProbe?.(S, l.id, v) }
}

function tapAt(S: Scene, p: Vec, L: Layout) {
  if (graphTap(S, p, L)) return
  if (statTap(S, p, L, S.touch)) return
  {
    const id = geoTapped(S, p, L)
    if (id) { S.geo!.onTap!(S, id); return }
  }
  if (S.seq?.tap && S.onSeqTap && S.seq.vis.t > 0.5) {
    const Q = S.seq, row = Q.rows.find(r => r.id === Q.tap)
    const g = seqGeom(S, Q, drawnBox(S, L, "seq"), L)
    if (row && g.rowY[row.id] !== undefined) {
      const y = g.rowY[row.id]
      const i = row.cells.findIndex((c, k) => c !== null && Math.abs(p[0] - g.x(k)) < g.colW / 2 && Math.abs(p[1] - y) < Math.max(26, g.size))
      if (i >= 0) { S.onSeqTap(S, row.id, i); return }
    }
  }
  if (S.curve?.tap && S.onCurveTap && S.curve.vis.t > 0.5) {
    const C = S.curve
    const g = curveGeom(S, C, drawnBox(S, L, "curve"))
    const yAxis = g.P(0, 0)[1]
    if (Math.abs(p[1] - yAxis) < 44 && p[0] > g.X0 - 20 && p[0] < g.X1 + 20) { S.onCurveTap(S, clamp(Math.round(g.xAt(p[0])), Math.ceil(C.x0), Math.floor(C.x1))); return }
  }
  if (S.iline?.tap && S.onILineTap && S.iline.vis.t > 0.5) {
    const I = S.iline
    const g = ilineGeom(S, I, drawnBox(S, L, "iline"))
    if (Math.abs(p[1] - g.y) < 54 && p[0] > g.x0 - 34 && p[0] < g.x1 + 34) { S.onILineTap(S, { v: clamp(Math.round(g.valueAt(p[0])), Math.ceil(I.a), Math.floor(I.b)), x: p[0] }); return }
  }
  if (S.fmach?.tap && S.onFmTap && S.fmach.vis.t > 0.5) {
    const F = S.fmach
    const g = fmachGeom(S, F, drawnBox(S, L, "fmach"))
    const i = F.top.findIndex((b, j) => b.kind === "op" && Math.abs(p[0] - g.x(j)) < g.opW / 2 + 12 && Math.abs(p[1] - g.yTop) < g.opH / 2 + 12)
    if (i >= 0) { S.onFmTap(S, F.top[i].id); return }
  }
  if (S.atiles?.tap && S.onTileTap && S.atiles.vis.t > 0.5) {
    const T = S.atiles
    const g = atilesGeom(S, T, drawnBox(S, L, "atiles"))
    for (const t of T.tiles) {
      const x = S.dl[`ta:${t.id}x`], y = S.dl[`ta:${t.id}y`]
      if (x === undefined) continue
      const [l, h] = tileSize(S, t)
      if (p[0] > x - 8 && p[0] < x + l * g.u + 8 && p[1] > y - 8 && p[1] < y + h * g.u + 8) { S.onTileTap(S, t.id); return }
    }
  }
  if (S.scale?.tap && S.onScalePt && S.scale.vis.t > 0.5) {
    const Sc = S.scale
    const g = scaleGeom(S, Sc, drawnBox(S, L, "scale"))
    // a point, or its label beside it
    let best: string | null = null, bd = Infinity
    for (const q of Sc.pts) {
      const a = g.P(q.v)
      const reach = (g.ptOff[q.id] ?? 30) + 24
      const b: Vec = [a[0] - g.n[0] * reach, a[1] - g.n[1] * reach]
      const t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (reach * reach), 0, 1)
      const dd = dist(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
      if (dd < bd) { bd = dd; best = q.id }
    }
    if (best && bd < tol(S) + 12) { S.onScalePt(S, best); return }
  }
  if (S.dcol?.tap && S.onDRowTap && S.dcol.vis.t > 0.5) {
    const D = S.dcol
    const g = dcolGeom(S, D, drawnBox(S, L, "dcol"))
    for (const r of D.rows) {
      const y = S.dl[`dr:${r.id}`] ?? g.y(D.rows.indexOf(r))
      if (Math.abs(p[1] - y) < g.rowH / 2 && p[0] > g.leftX - 160 && p[0] < g.ptX + g.fracMax * g.dw + g.sz * 2) { S.onDRowTap(S, r.id); return }
    }
  }
  if (S.sets && S.sets.vis.t > 0.5 && (S.sets.tapItems || S.sets.tapRegions)) {
    const V = S.sets
    const g = setsGeom(S, V, drawnBox(S, L, "sets"))
    if (V.tapItems && S.onSetItemTap) {
      const places = setItemPlaces(V, g)
      let best: string | null = null, bd = Infinity
      for (const it of V.items) { const q = S.labD[`vs-${it.id}`] ?? places[it.id]; if (!q) continue; const d = dist(p, q); if (d < bd) { bd = d; best = it.id } }
      if (best && bd < g.sz * 1.1 + tol(S)) { S.onSetItemTap(S, best); return }
    }
    if (V.tapRegions && S.onRegionTap) { const m = g.maskAt(p); if (m !== null) { S.onRegionTap(S, m); return } }
  }
  if (S.onYearTap && S.years?.tap && S.years.vis.t > 0.5) {
    const Y = S.years
    const g = yearsGeom(S, Y, drawnBox(S, L, "years"))
    for (const c of Y.cols) {
      const d = yColDrawn(S, g, c)
      if (!d || Math.abs(p[0] - d.x) > g.cw / 2 + 8) continue
      // the piece under the finger; a thin one is easier to hit from a little above or below
      let best = -1, bd = 1e9
      d.segs.forEach((ds, j) => { const dd = p[1] < ds.y1 ? ds.y1 - p[1] : p[1] > ds.y0 ? p[1] - ds.y0 : 0; if (dd < bd && ds.y0 - ds.y1 > 0.5) { bd = dd; best = j } })
      if (best >= 0 && bd < 12) { S.onYearTap(S, c.id, best); return }
    }
  }
  if (S.onBlockTap && S.mbar?.tap && S.mbar.vis.t > 0.5) {
    const M = S.mbar
    const g = mbarGeom(S, M, drawnBox(S, L, "mbar"))
    for (const r of M.rows) {
      const d = mrowDrawn(S, r.id)
      if (!d || p[1] < d.y - 10 || p[1] > d.y + g.bh + 10 || p[0] < d.x0 - 4 || p[0] > d.x1 + 4) continue
      const j = clamp(Math.floor(((p[0] - d.x0) / Math.max(1, d.x1 - d.x0)) * r.n), 0, Math.ceil(r.n) - 1)
      S.onBlockTap(S, r.id, j)
      return
    }
  }
  if (S.onXCellTap && S.xgrid?.tap && S.xgrid.vis.t > 0.5) {
    const X = S.xgrid
    const g = xgridGeom(S, X, drawnBox(S, L, "xgrid"))
    for (let r = 0; r < X.down.length; r++) for (let c = 0; c < X.across.length; c++) {
      const q = g.cell(r, c)
      if (Math.abs(p[0] - q[0]) < g.cw / 2 && Math.abs(p[1] - q[1]) < g.ch / 2) { S.onXCellTap(S, `${r}-${c}`); return }
    }
  }
  if (S.onStripTap && S.strip?.tap && S.strip.vis.t > 0.5) {
    const St = S.strip
    const g = stripGeom(S, St, drawnBox(S, L, "strip"))
    let best: string | null = null, bd = Infinity
    St.items.forEach((it, i) => { const d = dist(p, g.at(i)); if (d < bd) { bd = d; best = it.id } })
    if (best && bd < g.slot * 0.5 + (S.touch ? 10 : 4)) { S.onStripTap(S, best); return }
  }
  if (S.onCellTap && S.grid?.tap && S.grid.vis.t > 0.5) {
    const g = gridGeom(S, S.grid, drawnBox(S, L, "grid"))
    const col = Math.floor((p[0] - g.x0) / g.cell), rw = Math.floor((p[1] - g.y0) / g.cell)
    if (col >= 0 && col < S.grid.cols && rw >= 0 && rw < g.rows) {
      const v = S.grid.from + rw * S.grid.cols + col
      if (v <= S.grid.to) { S.onCellTap(S, v); return }
    }
  }
  if (S.onNodeTap && S.trees?.tap && S.trees.vis.t > 0.5) {
    const g = treesGeom(S, S.trees, drawnBox(S, L, "trees"))
    let best: string | null = null, bd = Infinity
    for (const nd of Object.values(S.trees.nodes)) {
      if (nd.kids) continue
      const q = g.pos[nd.id]
      const dd = dist(p, q)
      if (dd < bd) { bd = dd; best = nd.id }
    }
    if (best && bd < g.size * 1.1 + tol(S)) { S.onNodeTap(S, best); return }
  }
  if (S.onLineTap && S.hops && S.hops.vis.t > 0.5) {
    const H = S.hops
    const g = hopsGeom(S, H, drawnBox(S, L, "hops"))
    let best: { l: HopLine; v: number } | null = null, bd = Infinity
    H.lines.forEach((l, i) => {
      if (!l.tap) return
      const y = g.y(i)
      if (Math.abs(p[1] - y) > (S.touch ? 48 : 38)) return
      const v = Number((l.a + Math.round((((p[0] - g.x0) / (g.x1 - g.x0)) * (l.b - l.a)) / l.tick) * l.tick).toFixed(6))
      const dd = Math.abs(p[0] - g.X(l, v))
      if (v >= l.a && v <= l.b && dd < bd) { bd = dd; best = { l, v } }
    })
    const hit = best as { l: HopLine; v: number } | null
    if (hit) { S.onLineTap(S, hit.l.id, hit.v); return }
  }
  if (S.onListTap && S.lists?.tap && S.lists.vis.t > 0.5) {
    const Ls = S.lists
    const g = listsGeom(S, Ls, drawnBox(S, L, "lists"))
    let best: { r: string; n: number } | null = null, bd = Infinity
    Ls.rows.forEach((r, i) => r.nums.forEach((n, j) => {
      if (j >= (r.shown ?? r.nums.length)) return
      const d = dist(p, g.at(i, j))
      if (d < bd) { bd = d; best = { r: r.id, n } }
    }))
    const hit = best as { r: string; n: number } | null
    if (hit && bd < g.step * 0.55 + (S.touch ? 10 : 4)) { S.onListTap(S, hit.r, hit.n); return }
  }
  if (S.onPCellTap && S.ptable && S.ptable.vis.t > 0.5) {
    const P = S.ptable
    const g = ptableGeom(S, P, drawnBox(S, L, "ptable"))
    for (let r = 0; r < P.rows.length; r++) for (let k = 0; k < P.primes.length; k++) {
      const c = [g.colX(k), g.rowY(r)]
      if (Math.abs(p[0] - c[0]) < g.colW / 2 && Math.abs(p[1] - c[1]) < g.rowH / 2) { S.onPCellTap(S, r, k); return }
    }
  }
  if ((S.onPartTap || S.onBarTap) && S.bars && S.bars.vis.t > 0.5) {
    const g = barsGeom(S, S.bars, drawnBox(S, L, "bars"))
    for (const b of S.bars.bars) {
      if (!b.tap) continue
      const ys = g.rowsOf[b.id]
      for (let k = 0; k < ys.length; k++) {
        if (p[0] < g.x0 - 6 || p[0] > g.x0 + g.W + 6 || p[1] < ys[k] - 10 || p[1] > ys[k] + g.h + 10) continue
        if (b.tap === "bar") { S.onBarTap?.(S, b.id); return }
        const part = clamp(Math.floor(((p[0] - g.x0) / g.W) * b.n), 0, b.n - 1)
        S.onPartTap?.(S, b.id, k * b.n + part)
        return
      }
    }
  }
}

// ── typed answers ────────────────────────────────────────────────────────

export function startInput(S: Scene, spec: Pick<NumInput, "answer"> & Partial<NumInput>) {
  const inp: NumInput = { kind: "num", value: "", boxes: [], focus: 0, state: "idle", tries: 0, wrongAt: -9, ...spec }
  if (S.fullPad && (inp.kind === "num" || inp.kind === "multi")) {
    inp.padRows = ownRows(inp)
    inp.full = true
    if (inp.kind === "num") { inp.calc = true; inp.neg = true; inp.dec = true; inp.ops = undefined }
  }
  S.input = inp
}

/** The most characters an entry may hold. */
// (a line on the open board: as long as the narrowest phone can show)
const roomOf = (inp: NumInput) => (inp.line ? 42 : inp.kind === "alg" ? Math.max(32, inp.max ?? 0) : inp.full ? 22 : inp.max ?? 6)
/** Does a checked answer stay to be mended? A line of algebra or a long calculation does; a short number starts again, as on a calculator. */
const mends = (inp: NumInput) => inp.kind === "alg" || (inp.kind === "num" && !!inp.calc && inp.value.length > 6 && /[×÷+−^∛√(]/.test(inp.value))

/** Both brackets on one key: it closes one that is open, once something is in it, and opens one otherwise. */
const bracketFor = (inp: NumInput | null | undefined) => {
  const before = (inp?.value ?? "").slice(0, inp?.caret), open = before.split("(").length - before.split(")").length
  return open > 0 && /[\da-zA-Z²)}]$/.test(before) ? ")" : "("
}
export function typeKey(S: Scene, key: string) {
  // the question opened over the board goes back to its line as soon as the student types
  if (S.question) S.question.open = false
  if (S.hintLit) { if (S.eqLit === S.hintLit) S.eqLit = []; S.hintLit = undefined }
  const inp = S.input
  if (key === "( )") key = bracketFor(inp)
  if (inp?.line && inp.onKey?.(S, key)) return
  if (!inp || inp.state === "right" || inp.state === "guessed") return
  // (the line makes room for what is typed at once, however slowly it came in)
  S.eq.slow = null
  if (inp.kind === "multi") { typeMulti(S, inp, key); return }
  if (inp.kind === "alg") { typeAlg(S, inp, key); return }
  if (key === "go") {
    inp.caret = undefined
    check(S, inp)
    return
  }
  if (key === "left" || key === "right") { moveCaret(inp, key === "left" ? -1 : 1); return }
  if (/^[=<>≤≥]$/.test(key)) return
  if (key === "back") { backAt(inp); inp.state = "idle"; inp.fresh = false; return }
  if ((inp.state === "wrong" || inp.fresh) && !inp.keep) { inp.value = ""; inp.caret = undefined }
  inp.state = "idle"
  inp.fresh = false
  inp.keep = false
  // typed at the cursor: the rules see what is before it, and what is after it stays
  const at = inp.caret
  if (at === undefined || at >= inp.value.length) { inp.caret = undefined; typeAt(inp, key); return }
  const head = inp.value.slice(0, at), tail = inp.value.slice(at)
  if (inp.value.length >= roomOf(inp) && !/[+−]$/.test(head)) return
  inp.value = head
  typeAt(inp, key)
  inp.caret = inp.value.length
  inp.value += tail
}
function typeAt(inp: NumInput, key: string) {
  if (inp.kind === "product") { typeProduct(inp, key); return }
  if (inp.kind === "expr") { typeExpr(inp, key); return }
  if (inp.kind === "surd") { typeSurd(inp, key); return }
  typeNum(inp, key)
}

/** The line of algebra as it is being typed, with the cursor in it. */
export function editing(inp: NumInput): Edit {
  const e = inp.edit
  if (e && e.of === inp.value && e.cur === inp.caret) return e
  const m = loosen(inp.value)
  return (inp.edit = { of: inp.value, cur: inp.caret, v: m.v, at: m.map[Math.min(inp.caret ?? inp.value.length, inp.value.length)] })
}
/** The line is now this. */
function putLine(inp: NumInput, s: Typed) {
  const t = tighten(s.v), at = t.map[s.at]
  inp.value = t.v
  inp.caret = at >= t.v.length ? undefined : at
  inp.edit = { of: inp.value, cur: inp.caret, v: s.v, at: s.at }
  inp.stay = s.stay ?? (!!inp.stay && partAt(s.v, s.at) !== null)
}
/** A place in the line that still has to be filled (a top, a bottom, a power, a root): the cursor goes there. False when there is none. */
export function toHole(inp: NumInput): boolean {
  const { v } = editing(inp), at = holeAt(v)
  if (at >= 0) putLine(inp, { v, at })
  return at >= 0
}
/** Parts of the line (places in it as it is written) are rubbed out, and the cursor is where the first of them was. */
export function cutLine(inp: NumInput, parts: [number, number][]) {
  putLine(inp, cutOut(inp.value, editing(inp).v, parts))
  inp.sel = undefined
  inp.state = "idle"
  inp.keep = false
}
/** Is the cursor in a power, and is it in a fraction (on its top, on its bottom, or on a bottom with nothing in it yet)? */
export function whereTyping(inp: NumInput | null): { power: boolean; frac: "top" | "bottom" | "empty" | null } {
  if (inp?.kind !== "alg") return { power: false, frac: null }
  const { v, at } = editing(inp), p = partAt(v, at)
  return { power: powerOpen(v.slice(p?.from ?? 0, at)), frac: !p ? null : p.where === "bottom" && p.to === p.from ? "empty" : p.where }
}
const TIPS = { grow: "Press $\\div$ again to put all of it on the top.", out: "You're still under the line. Press $\\div$ to come out." }
/**
 * A word about the keys for a student who stops there: a few times in a lesson
 * at most, gone at the next key, and never over something they have been told.
 */
function tip(S: Scene, inp: NumInput, k: keyof typeof TIPS, most: number) {
  const v = inp.value, at = inp.caret
  later(S, 0.7, S2 => {
    const n = Number(S2.saved[`tip-${k}`] ?? 0)
    if (S2.input !== inp || inp.value !== v || inp.caret !== at || inp.state !== "idle") return
    if (n >= most || (!inp.tell && S2.note && S2.note.until > S2.time)) return
    S2.saved[`tip-${k}`] = n + 1
    const was = S2.voice, now = S2.sayNow
    if (inp.tell) inp.tell(S2, TIPS[k])
    else say(S2, TIPS[k], "calm", 6)
    const mine = inp.tell ? S2.voice : S2.note
    inp.untip = S3 => { if (inp.tell && S3.voice === mine) { S3.voice = was; S3.sayNow = now } else if (S3.note === mine) S3.note = null }
  })
}

/** A key typed in a line of algebra (typeline.ts says what it does to the line). */
function typeAlg(S: Scene, inp: NumInput, key0: string) {
  const vars = inp.vars ?? ["x"], o: Pad = { vars, ops: inp.algOps, line: inp.line, rels: inp.rels, two: inp.two, lead: inp.lead, room: roomOf(inp), under: inp.under, onTop: inp.onTop, stay: inp.stay }
  inp.untip?.(S)
  inp.untip = undefined
  // the keyboard turns some letters into calculator keys: turn them back
  const key = inp.line ? key0 : key0 === "×" && vars.includes("x") ? "x" : key0 === "√" && vars.includes("r") ? "r" : key0 === "π" && vars.includes("p") ? "p" : key0
  if (key === "go") {
    if (nextGap(inp, inp.caret ?? inp.value.length)) return
    if (inp.value) putLine(inp, closed(o, editing(inp)))
    if (inp.line) inp.onGo?.(S, inp)
    else check(S, inp)
    return
  }
  const moves = /^(left|right|up|down)$/.test(key)
  // the next key takes the place of what is marked
  if (inp.sel && !moves) { cutLine(inp, [inp.sel]); if (key === "back") return }
  if ((inp.state === "wrong" || inp.fresh) && !inp.keep && !moves && key !== "back") { inp.value = ""; inp.caret = undefined }
  const was = editing(inp)
  // (from a letter that waits for a number, ← starts before it)
  const now = keyIn(o, key === "left" && inp.sel && inp.gaps ? { v: was.v, at: was.at - 1 } : was, key)
  if (moves && !now) return
  inp.state = "idle"
  inp.fresh = false
  if (key !== "back") inp.keep = false
  if (!now) return
  putLine(inp, now)
  if (moves) { inp.sel = undefined; atGap(inp); return }
  if (key === "÷" && now.v !== was.v && !inp.onTop && !inp.under?.number && canGrow(now)) tip(S, inp, "grow", 2)
  // the first sign that stays under a line: how to come out, if it was not meant to
  if (key === "+" || key === "−") {
    const p = partAt(now.v, now.at)
    if (p?.where === "bottom" && now.at - 1 > p.from && !openBr(now.v.slice(p.from, now.at)) && !powerOpen(now.v.slice(p.from, now.at))) tip(S, inp, "out", 1)
  }
}

/** The next place in the line that waits for a number: its letter is marked, so the next key takes its place (false: none is left). */
export function nextGap(inp: NumInput, from: number): boolean {
  const v = inp.value, open = inp.gaps ? [...v].flatMap((ch, i) => (isGap(inp, i) || (ch === ")" && v[i - 1] === "(") ? [i] : [])) : []
  if (!open.length) return false
  const i = open.find(x => x >= from) ?? open[0]
  inp.sel = v[i] === ")" ? undefined : [i, i + 1]
  inp.caret = v[i] === ")" ? i : i + 1
  inp.state = "idle"
  inp.fresh = inp.keep = false
  return true
}
const isGap = (inp: NumInput, i: number) => !!inp.gaps && inp.gaps.includes(inp.value[i] ?? " ") && inp.value[i - 1] === "(" && inp.value[i + 1] === ")"

/** Put the cursor at a place in what is drawn (a tap): it is being mended, so it is no longer marked wrong. */
export function setCaret(inp: NumInput, at: number) {
  if (inp.kind === "alg") putLine(inp, placeAt(editing(inp).v, at))
  else { const c = clamp(at, 0, inp.value.length); inp.caret = c >= inp.value.length ? undefined : c }
  inp.state = "idle"
  inp.fresh = false
  inp.keep = false
  inp.sel = undefined
  atGap(inp)
}
/** Beside a letter that waits for a number, the letter itself is marked. */
function atGap(inp: NumInput) {
  const c = inp.caret ?? inp.value.length, g = [c, c - 1].find(i => isGap(inp, i))
  if (g !== undefined) { inp.sel = [g, g + 1]; inp.caret = g + 1 }
}
function moveCaret(inp: NumInput, d: -1 | 1) { if (inp.value) setCaret(inp, (inp.caret ?? inp.value.length) + d) }
/** Delete what is just before the cursor. */
function backAt(inp: NumInput) {
  const at = inp.caret ?? inp.value.length
  if (at === 0) return
  inp.value = inp.value.slice(0, at - 1) + inp.value.slice(at)
  inp.caret = at - 1 >= inp.value.length ? undefined : at - 1
}

function typeNum(inp: NumInput, key: string) {
  const max = roomOf(inp)
  // a point goes in the number being typed (after a × or ÷ it starts a new one); never in a power
  const factor = inp.calc ? inp.value.split(/[×÷+−()\-]/).pop() ?? "" : inp.value
  const seg = factor.split("^").pop() ?? ""
  // a digit never follows a closing bracket
  if (/^\d$/.test(key) && inp.value.length < max && !inp.value.endsWith(")") && !(inp.full && seg.length >= 9)) inp.value += key
  // brackets: one opens at the start, after an operator or another bracket, or after a number (it multiplies); one closes a number
  if (key === "(" && inp.calc && inp.br && inp.value.length < max && !inp.value.endsWith("√")) { inp.value += "("; return }
  // the square root key starts a number (√ then its digits)
  if (key === "√" && inp.calc && inp.sq && (inp.value === "" || /[×÷+−(\-]$/.test(inp.value)) && inp.value.length < 22) { inp.value += "√"; return }
  if (key === ")" && inp.calc && inp.br && /[\d)]$/.test(inp.value) && (inp.value.match(/\(/g) ?? []).length > (inp.value.match(/\)/g) ?? []).length) { inp.value += ")"; return }
  if (key === "." && inp.dec && !seg.includes(".") && !factor.includes("^") && inp.value.length < max) inp.value += seg && seg !== "-" ? "." : "0."
  // the power key: the digits after it are the power (1.018^5)
  if (key === "xⁿ" && inp.calc && inp.pow && /\d$/.test(inp.value) && !factor.includes("^") && inp.value.length < 18) { inp.value += "^"; return }
  // the cube root key starts a number (∛ then its digits)
  if (key === "∛" && inp.calc && inp.root && (inp.value === "" || /[×÷+−]$/.test(inp.value))) { inp.value += "∛"; return }

  // a minus that makes a number negative: at the start, or (in a calculation) after ×, ÷ or a bracket
  if (key === "−" && inp.neg && (!inp.value || (inp.calc && /[×÷(]$/.test(inp.value)))) { inp.value += "-"; return }
  if (key === "−" && inp.br && /(^|[×÷(])$/.test(inp.value)) { inp.value += "-"; return }
  const allowed = inp.ops ?? (inp.dec || inp.br ? "×÷+−" : "×÷")
  if (!inp.calc || !allowed.includes(key)) return
  if (/[\d)]$/.test(inp.value)) { if (inp.value.length < 22) inp.value += key }
  // a sign after a sign takes its place, as on a calculator; a + on a leading minus takes the minus away
  else if (/[\d)][×÷+−]$/.test(inp.value)) inp.value = inp.value.slice(0, -1) + key
  else if (key === "+" && /(^|[×÷(])-$/.test(inp.value)) inp.value = inp.value.slice(0, -1)
}

/**
 * A number typed, worked out as a calculator does: brackets first, then
 * powers and roots, then × and ÷ from the left, then + and − from the left.
 * A "-" (typed at the start, or after ×, ÷ or a bracket) makes the next
 * number negative; a number right before a bracket multiplies it. Null
 * while it is not finished (2×, 3(2−, an open bracket).
 */
export function calcValue(v: string): number | null {
  if (!v || /[×÷+−.\-^∛(]$/.test(v)) return null
  let i = 0
  const atom = (): number | null => {
    if (v[i] === "(") { i++; const x = expr(); if (x === null || v[i] !== ")") return null; i++; return x }
    if (v[i] === "∛") { i++; const x = atom(); return x === null ? null : Math.cbrt(x) }
    if (v[i] === "√") { i++; const x = atom(); return x === null || x < 0 ? null : Math.sqrt(x) }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(v.slice(i))
    if (!m) return null
    i += m[0].length
    return Number(m[0])
  }
  const power = (): number | null => {
    const b = atom()
    if (b === null) return null
    if (v[i] !== "^") return b
    i++
    const e = atom()
    return e === null ? null : Math.pow(b, e)
  }
  const unary = (): number | null => { if (v[i] === "-") { i++; const x = unary(); return x === null ? null : -x } return power() }
  const term = (): number | null => {
    let a = unary()
    while (a !== null && (v[i] === "×" || v[i] === "÷" || v[i] === "(")) {
      const o = v[i] === "(" ? "×" : v[i++]
      const b = unary()
      if (b === null) return null
      a = o === "×" ? a * b : a / b
    }
    return a
  }
  function expr(): number | null {
    let a = term()
    while (a !== null && (v[i] === "+" || v[i] === "−")) {
      const o = v[i++]
      const b = term()
      if (b === null) return null
      a = o === "+" ? a + b : a - b
    }
    return a
  }
  const out = expr()
  if (out === null || i !== v.length) return null
  return Number.isFinite(out) ? Number(out.toFixed(9)) : null
}
/** The value of a typed number (worked out when it holds × or ÷). */
export const numValue = (inp: NumInput) => (inp.calc && /[×÷+−^∛√(]|\d-/.test(inp.value) ? calcValue(inp.value) ?? NaN : Number(inp.value))
/** How a typed calculation reads: 40 ÷ 8, and once it is right, 40 ÷ 8 = 5. */
export function calcTex(v: string, tag: TypedMark = bare): string {
  let out = "", i = 0
  const digits = (re: RegExp): string => {
    let t = ""
    while (i < v.length && re.test(v[i])) { t += tag(i, v[i]); i++ }
    return t || tag(i, "\\square", "hole")
  }
  while (i < v.length) {
    const ch = v[i]
    if (ch === "∛") { i++; out += `\\sqrt[3]{${digits(/[\d.]/)}}` }
    else if (ch === "√") { i++; out += `\\sqrt{${digits(/[\d.]/)}}` }
    else if (ch === "^") { i++; out += `^{${digits(/\d/)}}` }
    else { const op = ({ "×": "\\times", "÷": "\\div", "−": "-", "+": "+", "=": "=" } as Record<string, string>)[ch]; out += op ? ` ${tag(i, op)} ` : tag(i, ch); i++ }
  }
  return out
}

/**
 * What is drawn of a typed line, by its place: a character; a "hole", the
 * empty box at a place that has to be filled (nothing is there but the
 * cursor); or a piece drawn round others, a fraction, a power or a root, by
 * the mark that opens it (the cursor can stand before all of it) and the one
 * that closes it (after all of it).
 */
export type TypedMark = (i: number, tex: string, kind?: "hole" | "open" | "close") => string
const bare: TypedMark = (_i, tex) => tex
/** Where the cursor is drawn: beside a typed character, or a whole piece, and on which side of it; or in an empty box. */
export interface Cursor { i: number; cls: string; kind?: "hole" | "open" | "close"; /** this character is marked: the next key takes its place */ gap?: number }
/** A typed line with every character marked by its place, and the cursor in it. */
const marked = (caret: number, make: (tag: TypedMark) => string): string => make(markWith(cursorIn(caret, make)))
/** The cursor's place in a typed line, from what drawing it draws: in the empty box that is there, else after what is before it, else before what comes next. */
export function cursorIn(caret: number, make: (tag: TypedMark) => unknown): Cursor | null {
  const drawn = new Set<number>(), of = { hole: new Set<number>(), open: new Set<number>(), close: new Set<number>() }
  make((i, tex, kind) => { (kind ? of[kind] : drawn).add(i); return tex })
  if (of.hole.has(caret)) return { i: caret, cls: "pl-in", kind: "hole" }
  if (drawn.has(caret - 1)) return { i: caret - 1, cls: "pl-cr" }
  if (of.close.has(caret - 1)) return { i: caret - 1, cls: "pl-cr", kind: "close" }
  if (of.open.has(caret)) return { i: caret, cls: "pl-cl", kind: "open" }
  const next = [...drawn].filter(i => i >= caret), prev = [...drawn].filter(i => i < caret)
  return next.length ? { i: Math.min(...next), cls: "pl-cl" } : prev.length ? { i: Math.max(...prev), cls: "pl-cr" } : null
}
/** Marks everything that is drawn by its place (a tap looks for these: see caretAt), with the cursor at one of them. */
export const markWith = (cur: Cursor | null): TypedMark => (i, tex, kind) => {
  const here = !cur ? null : cur.gap !== undefined ? (cur.gap === i && !kind ? "pl-gap" : null) : cur.i === i && cur.kind === kind ? cur.cls : null
  const one = `\\htmlData{${kind === "hole" ? "h" : kind === "open" ? "b" : kind === "close" ? "e" : "c"}=${i}}{${tex}}`
  return here ? `\\htmlClass{${here}}{${one}}` : one
}
/** Letters that stand for vectors: bold, as in print. */
export const inBold = (t: TypedMark = bare): TypedMark => (i, tex, kind) => t(i, /^[a-z]$/.test(tex) ? `\\mathbf{${tex}}` : tex, kind)
/** What the answer box shows for what is typed. While it can be changed, a line of algebra or a calculation carries its cursor. */
export function inputTex(inp: NumInput | null): string {
  if (!inp) return ""
  const v = inp.value
  if (inp.kind === "product") return productTex(v)
  if (inp.kind === "expr") return exprTex(v)
  if (inp.kind === "surd") return surdTex(v)
  const live = inp.state !== "right" && inp.state !== "guessed" && !!v
  const caret = Math.min(inp.caret ?? v.length, v.length)
  if (inp.kind === "alg") { if (!v) return ""; const e = editing(inp), ink = (t: TypedMark) => (inp.bold ? inBold(t) : t); return live ? marked(e.at, t => algTex(e.v, ink(t), true)) : algTex(e.v, ink(bare), true) }
  if (inp.calc && /[×÷+−=^∛√(]|\d-/.test(v)) return live && !v.includes("=") ? marked(caret, t => calcTex(v, t)) : calcTex(v)
  if (live && inp.caret !== undefined) return marked(caret, t => [...v].map((ch, i) => t(i, ch)).join(""))
  return groupDigits(v)
}
/** What box `i` of several shows: a division of two numbers as a fraction, as it is written; the box being typed in carries the cursor. */
export function boxTex(inp: NumInput, i: number): string {
  const v = (inp.boxes[i] ?? "").replace(/^−/, "-")
  if (!v) return ""
  const m = /^(-?)([\d.]+)÷([\d.]*)$/.exec(v)
  const make = (t: TypedMark) => {
    if (!m) return /[×÷+−]/.test(v) ? calcTex(v, t) : [...v].map((ch, k) => t(k, ch)).join("")
    const part = (from: number, u: string) => [...u].map((ch, k) => t(from + k, ch)).join("") || t(from, "\\square", "hole")
    return `${m[1] ? t(0, "-") : ""}\\tfrac{${part(m[1].length, m[2])}}{${part(m[1].length + m[2].length + 1, m[3])}}`
  }
  const live = inp.focus === i && inp.boxes.length > 1 && inp.state === "idle"
  return live ? marked(v.length, make) : make(bare)
}
/** A long whole number in groups of three, as numbers are printed (41 006). */
export const groupDigits = (v: string) => (/^\d{5,}$/.test(v) ? v.replace(/\B(?=(\d{3})+$)/g, "\\,") : v)

/** A number written with a root or π: √ then digits (√12), digits then π (4π), or a plain number. */
function typeExpr(inp: NumInput, key: string) {
  const v = inp.value
  if (v.length >= 8) return
  if (/^\d$/.test(key)) { if (!v.includes("π")) inp.value += key; return }
  if (key === "." && !v.includes(".") && !v.includes("√") && !v.includes("π")) { inp.value += v ? "." : "0."; return }
  if (key === "√") { if (!v) inp.value = "√"; return }
  if (key === "π") { if (!v.includes("π") && !v.includes("√") && !v.endsWith(".")) inp.value += "π" }
}
/** How a typed root or π looks: √12 → \sqrt{12} (a root waiting for its digits shows a small box). */
export function exprTex(v: string): string {
  if (v.startsWith("√")) return `\\sqrt{${v.slice(1) || "\\square"}}`
  return v.replace("π", "\\pi")
}
/** A typed root or π as a kind and a value: √12 is a root of 12, 4π is 4 lots of π, 2.5 a plain number. */
export function parseExpr(v: string): { kind: "root"; n: number; value: number } | { kind: "pi"; k: number; value: number } | { kind: "num"; value: number } | null {
  let m = /^√(\d+(?:\.\d+)?)$/.exec(v)
  if (m) return { kind: "root", n: Number(m[1]), value: Math.sqrt(Number(m[1])) }
  m = /^(\d*(?:\.\d+)?)π$/.exec(v)
  if (m) { const k = m[1] ? Number(m[1]) : 1; return { kind: "pi", k, value: k * Math.PI } }
  if (/^\d+(\.\d+)?$/.test(v)) return { kind: "num", value: Number(v) }
  return null
}

/** A product of primes: digits, × between factors, and xⁿ for a power (the digits after it go up small). */
function typeProduct(inp: NumInput, key: string) {
  const v = inp.value
  const last = v.slice(-1)
  if (/^\d$/.test(key)) { if (v.length < 26) inp.value += key; return }
  if (key === "×") { if (/\d/.test(last)) inp.value += "×"; return }
  if (key === "xⁿ") { const cur = v.split("×").pop() ?? ""; if (/\d/.test(last) && !cur.includes("^")) inp.value += "^" }
}
/** What a product typed so far looks like: 2^3×3 → 2^{3} × 3 (a power waiting for its digits shows a small box). */
export function productTex(v: string): string {
  return v.split("×").map(f => {
    const [b, e] = f.split("^")
    if (e === undefined) return b
    return `${b}^{${e === "" ? "\\square" : e}}`
  }).join(" \\times ")
}
/** A typed product's factors as numbers, or null if it is not finished. */
export function parseProduct(v: string): { base: number; exp: number }[] | null {
  if (!v || /[×^]$/.test(v)) return null
  const out: { base: number; exp: number }[] = []
  for (const f of v.split("×")) {
    const [b, e] = f.split("^")
    if (!b || (e !== undefined && !e)) return null
    out.push({ base: Number(b), exp: e === undefined ? 1 : Number(e) })
  }
  return out
}

/** A typed box as a number: 3, −1.5, or the division that makes it (−5 ÷ 3). NaN while it is not finished. */
export const boxVal = (b: string): number => {
  const v = b.replace(/^−/, "-")
  return /[×÷+−(]|\d-/.test(v) ? calcValue(v) ?? NaN : v === "" || v === "-" ? NaN : Number(v)
}
/** Every order of 0 … n − 1. */
const orders = (n: number): number[][] => (n < 2 ? [[...Array(n).keys()]] : orders(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])))
/**
 * Is box `f` right, whatever is still to come in the others? The question's own check says: it sees this box beside
 * right answers in the others (a box that is green already counts as the student typed it). Answers that may go either
 * way round are tried both ways, and in 72 = [ ] × [ ] any number that has a partner is right.
 */
function boxRight(S: Scene, inp: NumInput, f: number): boolean {
  const n = inp.boxes.length, mine = inp.boxes[f], want = (inp.typed ?? "").replace(/-/g, "−").split("\n"), v = boxVal(mine)
  if (!inp.check || n < 2 || !mine || Number.isNaN(v) || want.length !== n) return false
  const saved = { ...S.saved }, seen = new Set<string>()
  const fits = (w: string[]) => {
    const boxes = w.map((x, i) => (i === f || (inp.okBox?.[i] && inp.boxes[i]) ? inp.boxes[i] : x)), key = boxes.join("|")
    if (seen.has(key)) return false
    seen.add(key)
    const d = inp.check!(S, { ...inp, boxes })
    return d.v === "right" || (d.v === "wrong" && !!d.ok?.includes(f))
  }
  const txt = (x: number) => String(Number(x.toFixed(6))).replace("-", "−")
  /** does the check look at this box at all? (a table whose last box alone is the answer does not mind what the working holds) */
  const minds = () => { const d = inp.check!(S, { ...inp, boxes: want.map((x, i) => (i === f ? "9973" : x)) }); return d.v !== "right" && !(d.v === "wrong" && !!d.ok?.includes(f)) }
  const any = () => {
    if (!minds()) return Math.abs(v - boxVal(want[f])) < 1e-9
    if (fits(want)) return true
    if (inp.shape === "frac") {
      // any equal fraction will do: a top is right when it is a number of times the top in simplest form
      const [t, b] = want.map(boxVal), g = Number.isInteger(t) && Number.isInteger(b) && b ? gcd(Math.abs(t), Math.abs(b)) : 1, me = Math.abs(f ? b : t) / g
      return fits([txt(t / g), txt(b / g)]) || (me > 1 && Number.isInteger(v / me) && v > 0 && fits([txt((t / g) * (v / me)), txt((b / g) * (v / me))]))
    }
    // (a long table has one order only)
    if (n <= 4 && orders(n).some(p => fits(p.map(i => want[i])))) return true
    if (n !== 2 || inp.shape !== "split") return false
    const other = (w: number) => fits(f ? [txt(w), mine] : [mine, txt(w)])
    return (v !== 0 && other(inp.answer / v)) || other(inp.answer - v) || Array.from({ length: 161 }, (_, i) => i - 60).some(other)
  }
  const yes = any()
  S.saved = saved
  return yes
}
/** The student leaves the box they are typing in (Enter, or a tap on another one): if it is right it turns green there and then. */
function leaveBox(S: Scene, inp: NumInput) {
  if (inp.state !== "idle" || inp.fresh || inp.boxes.length < 2 || inp.together) return
  const f = inp.focus
  if (inp.okBox?.[f] || !boxRight(S, inp, f)) return
  inp.okBox ??= inp.boxes.map(() => false)
  inp.okBox[f] = true
  if (inp.stale) inp.stale[f] = false
}
/** A box drawn as right: all of them once the answer is, and before that the ones that are right already. */
export const boxDone = (inp: NumInput, i: number) => inp.state === "right" || (!!inp.okBox?.[i] && !!inp.boxes[i])

function typeMulti(S: Scene, inp: NumInput, key: string) {
  const f = inp.focus
  if (key === "left" || key === "right") { leaveBox(S, inp); inp.focus = clamp(f + (key === "left" ? -1 : 1), 0, inp.boxes.length - 1); return }
  if (key === "go") {
    if (!inp.boxes[f] && !inp.boxOpt?.[f]) return
    leaveBox(S, inp)
    if (inp.stale) inp.stale[f] = false
    // on to the next box to fill, or to look at again after a wrong answer (after this one first); none left: check
    const after = inp.boxes.findIndex((b, i) => i > f && (!b || !!inp.stale?.[i]))
    const any = inp.boxes.findIndex((b, i) => !b && !inp.boxOpt?.[i])
    if (after >= 0 || any >= 0) { inp.focus = after >= 0 ? after : any; return }
    const open = inp.boxes.findIndex((b, i) => Number.isNaN(boxVal(b)) && !(b === "" && inp.boxOpt?.[i]))
    if (open >= 0) { inp.focus = open; say(S, "That box isn't finished yet.", "calm", 3); return }
    check(S, inp)
    return
  }
  // after a wrong answer only the box being typed in starts again: the others keep what the student wrote
  const old = !!inp.stale?.[f]
  inp.state = "idle"
  inp.fresh = false
  if (inp.stale) inp.stale[f] = false
  // (typed in again, it is not known to be right any more)
  if (inp.okBox) inp.okBox[f] = false
  if (key === "back") {
    // (back from an empty box: into the one before it, which only loses a digit if it was not right)
    if (!inp.boxes[f] && f > 0) { inp.focus = f - 1; if (!inp.okBox?.[f - 1]) inp.boxes[f - 1] = inp.boxes[f - 1].slice(0, -1); return }
    inp.boxes[f] = inp.boxes[f].slice(0, -1)
    return
  }
  const b = old ? "" : inp.boxes[f]
  if (inp.full) {
    const one: NumInput = { ...inp, kind: "num", value: b, calc: true, neg: true, dec: true }
    if (b.length < 9 || /[×÷+−]$/.test(b)) typeNum(one, key)
    inp.boxes[f] = one.value
    return
  }
  inp.boxes[f] = b
  if (key === "." && inp.boxDec?.[f]) { if (!b.includes(".") && b.length < 4) inp.boxes[f] = (b === "" || b === "−" ? b + "0" : b) + "."; return }
  if (key === "−" && inp.boxNeg?.[f]) { if (b === "") inp.boxes[f] = "−"; return }
  if (!/^\d$/.test(key)) return
  if (b.length < (inp.boxDec?.[f] ? 5 : 4)) inp.boxes[f] += key
}

/** The value of an algebra answer at given letters (null while unfinished). */
export function algValue(v0: string, env: Record<string, number>): number | null {
  if (!v0 || /[+−(.÷√∛{]$/.test(v0) || powerOpen(v0)) return null
  const v = v0.replace(/\^\{/g, "^(").replace(/\}/g, ")").replace(/(\d+\.?\d*)%/g, "($1÷100)")
  // letters become their values in brackets, with a × wherever two things touch
  let out = ""
  for (let i = 0; i < v.length; i++) {
    const ch = v[i], prev = v[i - 1]
    const touch = i > 0 && /[\da-zA-Z)²]/.test(prev) && (/[a-zA-Z(√∛]/.test(ch))
    if (touch) out += "×"
    if (/[a-zA-Z]/.test(ch)) out += env[ch] === undefined ? "NaN" : `(${env[ch] < 0 ? "-" : ""}${Math.abs(env[ch])})`
    else if (ch === "²") out += "^2"
    else out += ch
  }
  if (out.includes("NaN")) return null
  // a minus at the start, or just inside a bracket, makes the next thing negative
  return calcValue(out.replace(/(^|\()−/g, "$1-"))
}
/**
 * A line of algebra as it is written: 3x(x + 4), x² − 5x; a ÷ as a fraction,
 * √ as a root. It reads a line as it is typed too, with its fractions between
 * their marks (fracline.ts): what is missing then is an empty box. `big`: a
 * fraction is as big as the paper prints it, not as small as in a sentence.
 */
export function algTex(v: string, tag: TypedMark = bare, big = false): string {
  let i = 0
  /** Inside a bracket, a root, a top or a bottom: a fraction there is a small one. */
  let deep = 0
  const frac = (top: string, low: string) => `${big && !deep ? "\\dfrac" : "\\frac"}{${top}}{${low}}`
  const within = <T,>(f: () => T): T => { deep++; const r = f(); deep--; return r }
  /** `inner`: what a bracket holds, for a fraction's line does the bracket's job. */
  type N = { tex: string; inner?: string }
  const hole = (at: number) => tag(at, "\\square", "hole")
  const whole = (a: number, b: number, tex: string) => tag(b, tag(a, tex, "open"), "close")
  const primary = (): N => {
    const ch = v[i], from = i
    if (ch === "(") {
      const e = (i++, within(expr)), tall = hasFrac(e), o = tag(from, tall ? "\\bigl(" : "(")
      return v[i] === ")" ? { tex: `${o}${e}${tag(i++, tall ? "\\bigr)" : ")")}`, inner: e } : { tex: `${o}${e}`, inner: e }
    }
    if (ch && FN_TEX[ch]) {
      const f = tag(i++, FN_TEX[ch])
      if (v[i] !== "(") return { tex: f }
      const at = ++i, e = within(expr) || hole(at), tall = hasFrac(e), o = tag(at - 1, tall ? "\\bigl(" : "(")
      return { tex: v[i] === ")" ? `${f}${o}${e}${tag(i++, tall ? "\\bigr)" : ")")}` : `${f}${o}${e}` }
    }
    if (ch === "√" || ch === "∛") {
      const root = ch === "√" ? "\\sqrt" : "\\sqrt[3]"
      i++
      if (v[i] !== "(") return { tex: `${root}{${primary().tex}}` }
      const at = ++i, e = within(expr) || hole(at)
      return { tex: v[i] === ")" ? whole(from, i++, `${root}{${e}}`) : tag(from, `${root}{${e}}`, "open") }
    }
    if (ch === FO) {
      const part = () => { const at = ++i, e = within(() => all(FC)) || hole(at); i++; return e }
      const top = part()
      i++
      const low = part()
      return { tex: whole(from, i - 1, frac(top, low)) }
    }
    const m = /^(\d+\.?\d*|[πa-zA-Z])/.exec(v.slice(i))
    // (a power, a × or a ÷ with nothing before it any more: a box waits there)
    if (!m) return ends() || /[²³^÷×]/.test(ch) ? { tex: hole(i) } : { tex: tag(i++, ch) }
    i += m[0].length
    const num = [...m[0]].map((c, k) => tag(from + k, c === "π" ? "\\pi" : c)).join("")
    return { tex: v[i] === "%" ? `${num}${tag(i++, "\\%")}` : num }
  }
  const postfix = (): N => {
    let p = primary()
    for (;;) {
      if (v[i] === "²" || v[i] === "³") { p = { tex: tag(i, `${p.tex}^{${v[i] === "²" ? "2" : "3"}}`, "close") }; i++; continue }
      if (v[i] === "^" && v[i + 1] === "{") {
        const end = v.indexOf("}", i), from = i + 2
        const ex = end < 0 ? v.slice(from) : v.slice(from, end)
        i = end < 0 ? v.length : end + 1
        const up = `{${p.tex}}^{${upTex(ex, tag, from)}}`
        p = { tex: end < 0 ? up : tag(end, up, "close") }
        continue
      }
      return p
    }
  }
  const unary = (): N => { if (v[i] === "−") { const s0 = tag(i++, "-"); return { tex: `${s0}${ends() ? "" : unary().tex}` } } return postfix() }
  // (after a fraction, × starts a new factor: a ÷ b × c ÷ d is two fractions side by side)
  const term = (): string => {
    // a minus in front stands in front of a fraction, not on its top
    let before = "", split = false
    while (v[i] === "−") before += tag(i++, "-")
    if (ends()) return before
    let cur = postfix()
    for (;;) {
      if (v[i] === "÷") { i++; const d = within(unary); cur = { tex: frac(cur.inner ?? cur.tex, d.inner ?? d.tex) }; split = true; continue }
      if (v[i] === "×") {
        const o = tag(i++, "\\times"), n = ends() ? { tex: "{}" } : unary()
        if (split) { before += `${cur.tex} ${o} `; cur = n; split = false } else cur = { tex: `${cur.tex} ${o} ${n.tex}` }
        continue
      }
      if (i < v.length && /[\dπa-zA-Z(√∛ⓢⓒⓣⓈⒸⓉ⟮]/.test(v[i])) { const n = unary(); cur = { tex: `${cur.tex}${n.tex}` }; continue }
      return before + cur.tex
    }
  }
  /** Nothing more is written here: the end of the line, of a bracket, or of a top or a bottom. */
  const ends = () => v[i] === undefined || v[i] === ")" || v[i] === FC
  const expr = (): string => {
    let out = ends() || v[i] === "±" || v[i] === "+" ? "" : term()
    while (v[i] === "+" || v[i] === "−" || v[i] === "±") {
      const o = ` ${tag(i, v[i] === "+" ? "+" : v[i] === "±" ? "\\pm" : "-")} `
      i++
      // (a sign with nothing after it yet keeps the room it will have)
      out += o + (ends() ? "{}" : term())
    }
    return out
  }
  /** The whole line, or all of a top or a bottom. */
  function all(end?: string): string {
    let out = ""
    while (i < v.length && v[i] !== end) {
      const was = i
      out += expr()
      if (v[i] === ")") out += tag(i++, ")")
      // (a line being mended can hold two signs together for a moment: draw it as it stands)
      if (i === was) { out += /[{}^⟮⟯]/.test(v[i]) ? "" : tag(i, v[i] === "−" ? "-" : v[i] === "÷" ? "\\div" : v[i] === "×" ? "\\times" : v[i]); i++ }
    }
    return out
  }
  return all()
}
/** A power's own tex: 3÷4 as a fraction, n−1, −2 (an empty one is a small box). `from`: where it starts in the line. */
function upTex(ex: string, tag: TypedMark, from: number): string {
  const part = (u: string, at: number) => [...u].map((ch, k) => tag(at + k, ch === "−" ? "-" : ch)).join("") || tag(at, "\\square", "hole")
  const d = ex.indexOf("÷")
  if (d < 0) return part(ex, from)
  // (a minus stands in front of the fraction, not on its top)
  const minus = ex[0] === "−" && d > 1 ? 1 : 0
  return `${minus ? tag(from, "-") : ""}\\frac{${part(ex.slice(minus, d), from + minus)}}{${part(ex.slice(d + 1), from + d + 1)}}`
}
/** A fraction with room of its own (one in a power is small, and needs no tall brackets). */
const hasFrac = (t: string) => /\\d?frac/.test(t.replace(/\^\{(-|\\htmlData\{[^}]*\}\{-\})?\\frac/g, ""))

/** A surd typed: digits, √ (its digits follow), + and − between terms (− also in front): 3√7, 2√7−4, −6−3√5. */
function typeSurd(inp: NumInput, key: string) {
  const v = inp.value
  if (v.length >= 12) return
  const last = v.slice(-1)
  if (/^\d$/.test(key)) { inp.value += key; return }
  if (key === "√") { const term = v.split(/[+−]/).pop() ?? ""; if (!term.includes("√")) inp.value += "√"; return }
  if (key === "+" || key === "−") { if (/\d/.test(last) || (key === "−" && v === "")) inp.value += key }
}
/** How a typed surd looks: 2√7−4 → 2\sqrt{7} - 4 (a root waiting for its digits shows a small box). */
export function surdTex(v: string): string {
  return v.replace(/√(\d*)/g, (_, d: string) => `\\sqrt{${d || "\\square"}}`).replace(/\+/g, " + ").replace(/−/g, " - ").replace(/^ - /, "-")
}
/** A typed surd's terms (c√r, r = 1 for a whole number), or null while it is not finished. */
export function parseSurd(v: string): { c: number; r: number }[] | null {
  if (!v || /[+−√]$/.test(v)) return null
  const out: { c: number; r: number }[] = []
  for (const m of v.matchAll(/([+−]|^)(\d*)(?:√(\d+))?/g)) {
    if (m[0] === "") continue
    const sign = m[1] === "−" ? -1 : 1
    if (!m[2] && !m[3]) return null
    out.push({ c: sign * (m[2] ? Number(m[2]) : 1), r: m[3] ? Number(m[3]) : 1 })
  }
  return out.length ? out : null
}
/** The biggest square number that goes into n. */
export function bigSquare(n: number): number {
  for (let k = Math.floor(Math.sqrt(n)); k > 1; k--) if (n % (k * k) === 0) return k * k
  return 1
}
/** A surd's value. */
export const surdValue = (t: { c: number; r: number }[]) => t.reduce((s, x) => s + x.c * Math.sqrt(x.r), 0)
/** In its simplest form: no root that holds a square number, no two terms with the same root. */
export function surdSimplest(t: { c: number; r: number }[]): boolean {
  const rs = t.map(x => x.r)
  return t.every(x => x.r === 1 || bigSquare(x.r) === 1) && new Set(rs).size === rs.length
}

function check(S: Scene, inp: NumInput) {
  if (inp.kind === "num") {
    if (!inp.value || inp.value.endsWith(".") || inp.value === "-") return
    const expr = inp.calc && /[×÷+−^∛√(]/.test(inp.value)
    if (expr && calcValue(inp.value) === null) { say(S, "That calculation isn't finished yet.", "calm", 3); return }
    const v = numValue(inp)
    // the right size with the wrong sign
    const flip = Math.abs(inp.answer) > 1e-9 && Math.abs(v + inp.answer) < 1e-9 ? "The number is right. Check its sign." : undefined
    // a wrong calculation says what it makes
    const makes = expr ? `That makes $${groupNum(Number(v.toFixed(4)))}$.` : undefined
    // a calculation that comes out right keeps its working and shows what it makes (money to the cent)
    const shown = () => { if (expr) inp.value = `${inp.value}=${groupNum(inp.dp !== undefined ? v.toFixed(inp.dp) : v)}` }
    if (inp.guess) {
      const hit = v === inp.answer
      inp.state = hit ? "right" : "guessed"
      say(S, hit ? "Spot on." : "Let's see.", "calm", 2.4)
      inp.onRight?.(S)
      return
    }
    if (inp.check) {
      const vd = inp.check(S, inp)
      if (vd.v === "right") { shown(); right(S, inp); return }
      if (vd.v === "notyet") { inp.fresh = true; inp.keep = mends(inp); inp.tries++; if (vd.say) say(S, vd.say, "calm", 5); return }
      wrong(S, inp, expr ? String(v) : inp.value, vd.say ?? flip ?? makes)
      return
    }
    if (inp.accept ? inp.accept(v) : Math.abs(v - inp.answer) < 1e-9) { shown(); right(S, inp); return }
    wrong(S, inp, expr ? String(v) : inp.value, flip ?? makes)
    return
  }
  if (inp.kind === "product" && !parseProduct(inp.value)) return
  if (inp.kind === "expr" && !parseExpr(inp.value)) return
  if (inp.kind === "surd" && !parseSurd(inp.value)) return
  if (inp.kind === "alg" && (toHole(inp) || algValue(inp.value, ALG_ENV[0]) === null)) { if (inp.value) say(S, "That isn't finished yet. Something is missing.", "calm", 3); return }
  const verdict = inp.check ? inp.check(S, inp) : { v: "wrong" as const }
  if (verdict.v === "right") { right(S, inp); return }
  if (verdict.v === "notyet") {
    // the right size, not finished: never wrong; the next key starts again (a next step keeps its instruction up)
    inp.fresh = true
    inp.keep = mends(inp)
    if (inp.kind === "multi") { inp.stale = inp.boxes.map((_, i) => !inp.okBox?.[i]); inp.focus = Math.max(0, inp.stale.indexOf(true)) }
    inp.tries++
    if (verdict.say) say(S, verdict.say, "calm", verdict.hold ? 600 : 5)
    return
  }
  wrong(S, inp, inp.kind === "multi" ? inp.boxes.join("/") : inp.value, verdict.say, verdict.ok)
}

/** Letters all positive (for answers with a square root). */
export const POS_ENV: Record<string, number>[] = [0, 1, 2].map(k => Object.fromEntries("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((ch, i) => [ch, Number((1.21 + k * 0.67 + i * 0.137).toFixed(4))])))
/** Is a typed answer the same as a slip's? By value: any order of terms, 4 and 4.0 alike. */
function sameAnswer(inp: NumInput, slip: string, as: string, tol = 1e-9): boolean {
  const a = slip.replace(/-/g, "−"), b = as.replace(/-/g, "−")
  if (a === b) return true
  if (inp.kind === "alg") {
    return (inp.algOps ? POS_ENV : ALG_ENV).every(env => {
      const x = algValue(a, env), y = algValue(b, env)
      return x !== null && y !== null && Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y))
    })
  }
  if (inp.kind === "num") {
    const x = Number(a.replace(/−/g, "-")), y = Number(b.replace(/−/g, "-"))
    return a !== "" && b !== "" && Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) < tol
  }
  return false
}
function right(S: Scene, inp: NumInput) {
  inp.state = "right"
  S.note = null
  S.flashGood = 1
  S.touched = "eq"
  inp.onRight?.(S)
}
function wrong(S: Scene, inp: NumInput, as: string, note?: string, ok?: number[]) {
  inp.tries++
  inp.state = "wrong"
  inp.wrongAt = S.time
  inp.keep = mends(inp)
  if (inp.kind === "multi") {
    const had = inp.okBox?.every(Boolean) ? undefined : inp.okBox
    inp.okBox = inp.boxes.map((_, i) => !!ok?.includes(i) || !!had?.[i])
    inp.stale = inp.okBox.map(x => !x)
    inp.focus = Math.max(0, inp.okBox.indexOf(false))
  }
  const slip = inp.slips?.find(s => (!s.div || inp.value.includes("÷")) && sameAnswer(inp, s.v, as, s.tol))
  const drawn = inp.draw?.(S, as) ?? null
  if (slip) say(S, slip.say, "wrong", 4.6)
  else if (note ?? inp.other) say(S, (note ?? inp.other)!, "wrong", 4.6)
  else if (S.fullPad && S.hints?.length) {
    // nothing says what went wrong: a slipped decimal point, or else the question's next hint, with what it points at lit
    const v = Number(as.replace(/−/g, "-")), k = inp.kind === "num" && v ? Math.log10(Math.abs(v / inp.answer)) : 0
    if (Number.isFinite(k) && Math.abs(k) > 0.5 && Math.abs(k - Math.round(k)) < 1e-9 && String(inp.answer).replace(/[-.0]/g, "").length > 1) say(S, "The digits are right. Check the size of the number.", "wrong", 4.6)
    else if (drawn && !inp.drawSaid) { inp.drawSaid = true; say(S, drawn, "wrong", 7) }
    else {
      inp.told = (inp.told ?? 0) + 1
      const h = S.hints[Math.min(inp.told, S.hints.length) - 1], ids = (h.show as { ids?: string[] } | undefined)?.ids
      say(S, h.say, "wrong", 7)
      if (ids) S.eqLit = S.hintLit = ids
      // on a graph the hint draws what it talks about (the answer's own line stays as it is)
      else if (S.graph && typeof h.show === "function") { const eq = S.eqFn; (h.show as (S: Scene) => void)(S); S.eqFn = eq; inp.draw?.(S, as) }
    }
  }
  inp.onWrong?.(S, as)
}

/** Digits only. */
export const DIG_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "back"],
  ["6", "7", "8", "9", "0", "go"],
]
/** Digits and a decimal point. */
export const DEC_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", ".", "back"],
  ["6", "7", "8", "9", "0", "go"],
]
/** A number written with a root or π. */
export const ROOT_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "√", "back"],
  ["6", "7", "8", "9", "0", "π", "go"],
]
/** A number in standard form: digits, a point, and a minus for the power. */
export const SF_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", ".", "back"],
  ["6", "7", "8", "9", "0", "−", "go"],
]
/** A surd: digits like a calculator, √, + and −. */
export const SURD_KEYS: string[][] = [
  ["7", "8", "9", "√", "back"],
  ["4", "5", "6", "+", "−"],
  ["1", "2", "3", "0", "go"],
]
/** A whole number that may be worked out: digits, × and ÷. */
export const CALC_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "×", "back"],
  ["6", "7", "8", "9", "0", "÷", "go"],
]
/** A decimal that may be worked out: laid out like a calculator. */
export const CALC_DEC_KEYS: string[][] = [
  ["7", "8", "9", "÷", "×", "back"],
  ["4", "5", "6", "−", "+", "."],
  ["1", "2", "3", "0", "go"],
]
/** A calculation with a power (compound interest): laid out like a calculator, with the power key. */
export const CALC_POW_KEYS: string[][] = [
  ["7", "8", "9", "÷", "×", "back"],
  ["4", "5", "6", "−", "+", "."],
  ["1", "2", "3", "0", "xⁿ", "go"],
]
/** The same with a cube root key in place of the power key. */
export const CALC_ROOT_KEYS: string[][] = [
  ["7", "8", "9", "÷", "×", "back"],
  ["4", "5", "6", "−", "+", "."],
  ["1", "2", "3", "0", "∛", "go"],
]
/** The full number pad where only two rows have room: the calculator's keys, nine across (the green key is two wide). */
export const FULL_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "+", "−", ".", "back"],
  ["6", "7", "8", "9", "0", "×", "÷", "go"],
]
/** Values the letters take when an algebra answer is checked (any equivalent answer agrees at all of them). */
export const ALG_ENV: Record<string, number>[] = [0, 1, 2].map(k => Object.fromEntries("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((ch, i) => [ch, Number((1.37 + k * 0.91 + i * 0.173 * (k % 2 ? -1 : 1)).toFixed(4))])))
/** The keys of an algebra answer: digits, its letters and brackets, + and −, the square. */
export const algKeys = (vars: string[], ops: string[] = ["x²"]): string[][] => {
  if (!ops.includes("xⁿ")) return algKeys0(vars, ops)
  const r1 = ["7", "8", "9", ...vars.slice(0, 2), "(", ")"], r2 = ["4", "5", "6", "+", "−", "xⁿ"], r3 = ["1", "2", "3", "0"]
  // extra keys fill the rows in turn, so no row is wider than seven keys (a 360 px phone)
  for (const k of [...ops.filter(o => o !== "xⁿ"), ...vars.slice(2)]) (r1.length < 7 ? r1 : r2.length < 7 ? r2 : r3).push(k)
  return [r1, r2, [...r3, "back", "go"]]
}
const algKeys0 = (vars: string[], ops: string[]): string[][] => [
  ["7", "8", "9", ...vars.slice(0, 2), "(", ")"],
  ["4", "5", "6", "+", "−", ...ops, ...vars.slice(2, 3)],
  ["1", "2", "3", "0", ...vars.slice(3, 4), "back", "go"],
]
/** A whole number that may be negative, worked out with × and ÷ (−8 × −5): laid out like a calculator. */
export const CALC_NEG_KEYS: string[][] = [
  ["7", "8", "9", "÷", "back"],
  ["4", "5", "6", "×", "−"],
  ["1", "2", "3", "0", "go"],
]
/** A calculator with brackets and a square root (the quadratic formula). */
export const CALC_SQ_KEYS: string[][] = [
  ["7", "8", "9", "(", ")", "√", "back"],
  ["4", "5", "6", "×", "÷", "."],
  ["1", "2", "3", "0", "+", "−", "go"],
]
/** A calculator with brackets. */
export const CALC_BR_KEYS: string[][] = [
  ["7", "8", "9", "(", ")", "back"],
  ["4", "5", "6", "×", "÷", "."],
  ["1", "2", "3", "0", "+", "−", "go"],
]
/** A decimal with the one operation it needs (÷ for a speed). */
export const calcOneKeys = (op: string): string[][] => [
  ["1", "2", "3", "4", "5", ".", "back"],
  ["6", "7", "8", "9", "0", op, "go"],
]
/** A product of primes: digits, ×, and a power. */
export const PROD_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "6", "back"],
  ["7", "8", "9", "0", "×", "xⁿ", "go"],
]
export function numKeyOf(key: string): string | null {
  if (/^\d$/.test(key)) return key
  if (key === "Backspace") return "back"
  if (key === "Enter") return "go"
  if (key === "*" || key === "x" || key === "X") return "×"
  if (key === "/") return "÷"
  if (key === "^") return "xⁿ"
  if (key === ".") return "."
  if (key === "r" || key === "R") return "√"
  if (key === "p" || key === "P") return "π"
  if (key === "-" || key === "−") return "−"
  if (key === "+") return "+"
  if (key === "(" || key === ")" || key === "%") return key
  if (/^[a-z]$/.test(key)) return key
  return null
}

export { dist, clamp }
