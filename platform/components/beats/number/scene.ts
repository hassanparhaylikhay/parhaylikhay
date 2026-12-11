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
import { createBoard, eqSet, eqStep, eqHit, extent, row, type EqBoard, type ENode } from "../equation"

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
  vis: Spring
}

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
}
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

/** Small cubes stacking into a big cube, `shown` of them so far. */
export interface Cubes { side: number; shown: number; shownD: number; vis: Spring }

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

export const PIECES = ["tiles", "grid", "trees", "venn", "lists", "area", "dots", "cubes", "ptable", "bars", "hops"] as const
export type PieceKey = typeof PIECES[number]

/** Words or maths at a screen point (a beat puts these where it wants them). */
export interface Tag { key: string; at: Vec; tex: string; col?: string; size?: number; pulse?: boolean; words?: boolean }

/** A link drawn under the working, from one piece to another (primes in pairs), or under three (in threes). */
export interface Link { ids: string[]; t0: number; col: string }

/** A number typed: one box, several boxes (a fraction, a mixed number, a split, a time), or a product of primes. */
export interface NumInput {
  kind: "num" | "multi" | "product"
  value: string
  boxes: string[]
  focus: number
  /** how the boxes are laid out, for the tests */
  shape?: "frac" | "mixed" | "split" | "time"
  answer: number
  state: "idle" | "wrong" | "right" | "guessed"
  tries: number
  wrongAt: number
  /** a calm "not yet" sent it back: the next key starts again */
  fresh?: boolean
  guess?: boolean
  /** what a test types to answer it (boxes split by "\n") */
  typed?: string
  slips?: { v: string; say: string }[]
  /** judges a multi or product answer (a num answer is right when it equals `answer`, or `accept` takes it) */
  check?: (S: Scene, inp: NumInput) => Verdict
  accept?: (v: number) => boolean
  onRight?: (S: Scene) => void
  onWrong?: (S: Scene, as: string) => void
}
/** right; wrong (with an optional note); or "not yet": the right size but not finished (a calm note, never wrong) */
export type Verdict = { v: "right" } | { v: "wrong"; say?: string } | { v: "notyet"; say: string }

export interface Act { dur: number; begin?: (S: Scene) => void; run?: (S: Scene, e: number, t: number) => void; end?: (S: Scene) => void }

export type Drag =
  | { kind: "tiles"; moved: number; start: Vec }
  | { kind: "venn"; id: string; p: Vec; moved: number }
  | { kind: "atom"; id: string; p: Vec; start: Vec; moved: number }
  | { kind: "none"; moved: number }

export interface Lab { key: string; tex: string; col: string; at: Vec; size: number; op: number; pulse?: boolean; words?: boolean; enter?: Vec; fade?: number; ease?: number; exact?: boolean }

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
  /** two pictures side by side on a wide screen (else one over the other) */
  beside: boolean
  /** room kept for the keypad and the working, so the picture never moves when they come */
  room: { keys: boolean; eq: number }
  tags: Tag[]
  links: Link[]
  /** a card of numbered steps (or rules), in the middle of the board; `lit` lights one line */
  card: { lines: string[]; lit: number | null; numbered: boolean } | null
  /** kept from beat to beat: what the student made (their factor trees) */
  saved: Record<string, unknown>
  /** an exam question, as on the paper, kept on the board while it is worked */
  question: { text: string; born: number; say?: string } | null
  /** the last question shown (so the same question does not slide in again between its steps) */
  qLast: { text: string; born: number; say?: string } | null
  /** boxes round pieces of the working: a pair, a three; a dashed one still waits for a partner */
  boxes: { ids: string[]; col: string; dashed?: boolean; t0: number }[]
  /** drawn places of the board's parts (eased toward the layout) */
  dl: Record<string, number>

  eq: EqBoard
  eqFn: ((S: Scene) => ENode | null) | null
  /** pieces of the working that breathe (a Show me how step lights the part it talks about) */
  eqLit: string[]
  eqRoom: Spring
  choice: { options: string[]; answer: number; picked: number | null; state: "idle" | "wrong" | "right" | "guessed"; wrongAt: number; guess?: boolean; onPick?: (S: Scene, k: number, right: boolean) => void } | null
  input: NumInput | null
  keyHint: string[]

  atomTaps: string[] | null
  onAtomTap: ((S: Scene, id: string) => void) | null
  /** pieces of the working that can be carried; where one was let go */
  dragAtoms: string[]
  dragTex: Record<string, string>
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

  acts: Act[]
  act: { a: Act; t0: number } | null
  tick: ((S: Scene) => void) | null
  timers: { at: number; fn: (S: Scene) => void }[]
  vis: Record<VisKey, Spring>
  labs: Lab[]
  labD: Record<string, Vec>
  labBorn: Record<string, number>
  walkTex: string | null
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
}

export function createScene(): Scene {
  const vis = {} as Record<VisKey, Spring>
  for (const k of VIS_KEYS) vis[k] = spring()
  return {
    w: 0, h: 0, time: 0, beatStart: 0,
    tiles: null, grid: null, trees: null, venn: null, hops: null, bars: null, area: null, dots: null, cubes: null, ptable: null, lists: null,
    beside: false, room: { keys: false, eq: 0 }, tags: [], links: [], card: null, saved: {}, question: null, qLast: null, boxes: [], dl: {},
    eq: createBoard(), eqFn: null, eqLit: [], eqRoom: spring(), choice: null, input: null, keyHint: [],
    atomTaps: null, onAtomTap: null, dragAtoms: [], dragTex: {}, onAtomDrop: null,
    onTiles: null, onCellTap: null, onNodeTap: null, onVennDrop: null, onLineTap: null, onPartTap: null, onBarTap: null, onListTap: null, onPCellTap: null,
    acts: [], act: null, tick: null, timers: [], vis, labs: [], labD: {}, labBorn: {}, walkTex: null,
    drag: null, touch: false, got: new Set(), vals: {}, mem: {}, touched: null, flashGood: 0, note: null,
  }
}

// ── making the pictures ──────────────────────────────────────────────────

/** Squares in rows. One already there keeps its squares where they are drawn, so they flow to the new rows. */
export function tiles(S: Scene, n: number, rows: number, o: Partial<Pick<Tiles, "maxRows" | "minRows" | "col" | "drag" | "sides" | "anchor" | "pulse" | "rowLit">> & { appear?: boolean } = {}): Tiles {
  const old = S.tiles && S.tiles.vis.v > 0.01 && S.tiles.n === n ? S.tiles : null
  const T: Tiles = {
    n, rows, maxRows: o.maxRows ?? rows, minRows: o.minRows ?? Math.min(rows, o.maxRows ?? rows), col: o.col ?? BLUE, atD: old ? old.atD : Array(n).fill(null), drag: !!o.drag,
    edge: old ? old.edge : spring(), sides: !!o.sides, pulse: o.pulse ?? null, turn: spring(), anchor: o.anchor ?? "mid",
    appear: o.appear ? S.time + 0.3 : old ? old.appear : -99, rowLit: o.rowLit ?? null, vis: old ? old.vis : spring(),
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
      return { id: l.id ?? `h${i}`, a: l.a ?? 0, b: l.b ?? 24, every: l.every ?? 1, col: l.col ?? BLUE, hop: l.hop ?? 1, n: l.n ?? 0, nD: was ? Math.min(was.nD, l.n ?? 0) : 0, marks: l.marks ?? [], tap: !!l.tap }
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
export const segOf = (S: Scene, id: string) => S.bars?.segs.find(s => s.id === id) ?? null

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

export function cubes(S: Scene, side: number, shown: number): Cubes {
  const old = S.cubes && S.cubes.vis.v > 0.01 && S.cubes.side === side ? S.cubes : null
  const C: Cubes = { side, shown, shownD: old ? old.shownD : shown, vis: old ? old.vis : spring() }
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

// ── numbers ──────────────────────────────────────────────────────────────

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
  /** the question card, when a question is on the board */
  question: (Rect & { size: number }) | null
}

const on = (S: Scene, k: VisKey) => S.vis[k].t > 0.5
export const KEY_ROWS = 2
export const isCompact = (S: Scene) => S.h < 700 || S.w < 560

const WEIGHT: Record<PieceKey, (S: Scene) => number> = {
  lists: S => 0.3 + 0.25 * (S.lists?.rows.length ?? 1),
  tiles: () => 1, grid: () => 1, trees: () => 1, venn: () => 1, area: () => 1, dots: () => 1, cubes: () => 1, ptable: S => 0.3 + 0.22 * ((S.ptable?.rows.length ?? 1) + (S.ptable?.res ? 1 : 0)),
  bars: S => Math.min(1, 0.2 + 0.2 * (S.bars?.bars.reduce((s, b) => s + b.wholes, 0) ?? 1)),
  hops: S => 0.3 * (S.hops?.lines.length ?? 1) + 0.1,
}
const pieceOf = (S: Scene, k: PieceKey): { vis: Spring } | null => S[k] as { vis: Spring } | null

/** A short screen with a question card and a picture up: the working over the asked line gives way (the card holds the question). */
export function tightAbove(S: Scene) {
  return !!S.question && S.h < 700 && PIECES.some(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5)
}

/** Where a phrase of this text ends on a screen this wide: an estimate from its length, as the phrase wraps to the screen (see .phrase). */
function phraseEnd(w: number, text: string) {
  const f = Math.min(30, Math.max(21, 16.8 + 0.0095 * w))
  const avail = Math.min(0.92 * w, 760) - 40
  const plain = text.replace(/\$[^$]*\$/g, m => "x".repeat(Math.max(1, Math.ceil(m.replace(/\\[a-zA-Z]+|[{}$^_\\]/g, "").length * 0.8)))).replace(/\*/g, "")
  const lines = Math.max(1, Math.ceil((plain.length * 0.52 * f) / avail))
  return 44 + lines * f * 1.3
}

export function layout(S: Scene): Layout {
  const { w, h } = S
  const compact = isCompact(S)
  const phraseBottom = compact ? 112 : 136
  const showingAny = PIECES.some(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5) || !!S.card
  // working with no picture is the page itself: it sits in the middle of the board, written bigger
  const alone = !showingAny && on(S, "eq")
  let eqSize = alone ? (compact ? (w < 400 ? 28 : 32) : 42) : compact ? (w < 400 ? 24 : 27) : 34
  const lineSize = compact ? 20 : 24
  let y = h - (compact ? 80 : 94)
  let keypadTop = y
  const side = compact ? 16 : 28
  if (S.room.keys || on(S, "keypad")) { y -= KEY_ROWS * 46 + 8 + 14; keypadTop = y }
  let lineY = y
  if (S.walkTex) { lineY = y - lineSize * 0.9; y -= lineSize * 2.2 }
  let chipsY = y
  // word chips sit in the room kept for the keypad when it is not up, so the picture does not move
  if (on(S, "chips")) { if (S.room.keys && !on(S, "keypad")) chipsY = keypadTop + 40; else { chipsY = y - 26; y -= 62 } }
  let eqY = y
  const eqBottom = y
  let eqTop = 0
  let aloneBottom = 0
  // a question card across the top of the board; the pictures (and working on its own) go under it
  let qCard: { W: number; hq: number; size: number; top: number } | null = null
  if (S.question) {
    // a short screen gets the card a step smaller
    const size = compact ? (h < 700 ? 13 : 15) : h < 700 ? 15 : 18
    const W = Math.min(w - 2 * side, compact ? 9999 : 820)
    const plain = S.question.text.replace(/\\[a-zA-Z]+/g, "x").replace(/[{}$^_]/g, "")
    const perLine = Math.max(18, (W - (compact ? 28 : 40)) / (size * 0.5))
    const lines = Math.ceil(plain.length / perLine) + (/\\d?frac/.test(S.question.text) ? 0.7 : 0)
    // under the longest phrase of the question's steps, so the card keeps one place through them all
    const top = phraseEnd(w, S.question.say ?? "") + 12
    qCard = { W, hq: lines * size * 1.5 + (compact ? 20 : 28) + (compact ? 16 : 18), size, top }
  }
  if (alone) {
    // working on its own sits between the question card (or the phrase) and the keypad, smaller if it would not fit
    const top = qCard ? qCard.top + qCard.hq + (compact ? 10 : 16) : phraseBottom + 10
    if (qCard) {
      const per = S.eq.size > 0 ? S.eqRoom.v / S.eq.size : 0
      const room = y - 8 - top
      if (per * eqSize > room) eqSize = Math.max(eqSize * 0.72, (eqSize * Math.max(room, 0)) / (per * eqSize))
      eqY = (top + y) / 2 + eqSize * 0.4
      eqTop = top
      aloneBottom = y - 8
    } else eqY = (top + y) / 2 + eqSize * 0.4
    y -= eqSize * 2.4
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
    eqY = y - band / 2; y -= band; eqTop = y
  }
  const board: Rect = { x0: side, x1: w - side, y0: phraseBottom + 10, y1: Math.max(phraseBottom + 150, y - 8) }
  let question: Layout["question"] = null
  if (qCard) {
    const { W, hq, size, top } = qCard
    question = { x0: w / 2 - W / 2, x1: w / 2 + W / 2, y0: top, y1: top + hq, size }
    board.y0 = top + hq + (compact ? 10 : 16)
    board.y1 = Math.max(board.y0 + (compact ? 90 : 110), board.y1)
  }

  // the pictures showing, one over another (or two side by side on a wide screen)
  const showing = PIECES.filter(k => (pieceOf(S, k)?.vis.t ?? 0) > 0.5)
  const boxes: Layout["boxes"] = {}
  const gap = compact ? 12 : 22
  if (S.beside && showing.length === 2 && w >= 760) {
    const mid = (board.x0 + board.x1) / 2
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
  return { compact, phraseBottom, board, eqY, eqTop, eqBottom: alone ? (aloneBottom || eqY + eqSize * 3) : eqBottom, eqSize, chipsY, keypadTop, lineY, lineSize, labelSize: compact ? 18 : 22, midX: w / 2, boxes, question }
}

const dlBox = (S: Scene, k: string): Rect | null => (S.dl[`${k}x0`] === undefined ? null : { x0: S.dl[`${k}x0`], y0: S.dl[`${k}y0`], x1: S.dl[`${k}x1`], y1: S.dl[`${k}y1`] })
/** Where a picture is drawn now (its room, eased). */
export const drawnBox = (S: Scene, L: Layout, k: PieceKey): Rect => dlBox(S, k) ?? L.boxes[k] ?? L.board

export function resize(S: Scene, w: number, h: number) { S.w = w; S.h = h }

// ── where things are (shared by the Stage and the pointer) ────────────────

export function tilesGeom(S: Scene, T: Tiles, box: Rect) {
  const compact = isCompact(S)
  const widest = Math.ceil(T.n / Math.max(1, T.minRows)) + (T.n % Math.max(1, T.minRows) ? 1 : 0)
  const s = Math.max(10, Math.min(compact ? 40 : 54, (box.x1 - box.x0 - 70) / (widest + 0.6), (box.y1 - box.y0 - (compact ? 56 : 70)) / T.maxRows))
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
  const x0 = box.x0 + pad, x1 = box.x1 - pad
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
  const gapIn = compact ? 8 : 12, gapOut = compact ? 18 : 30
  const room = box.y1 - box.y0 - gapIn * Math.max(0, rowsN - B.bars.length) - gapOut * Math.max(0, B.bars.length - 1)
  const h = Math.max(18, Math.min(compact ? 46 : 74, room / Math.max(1, rowsN) * 0.82))
  const total = rowsN * h + gapIn * Math.max(0, rowsN - B.bars.length) + gapOut * Math.max(0, B.bars.length - 1)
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
  const u = Math.min(isCompact(S) ? 30 : 42, (box.y1 - box.y0 - 20) / (n * 1.9), (box.x1 - box.x0) / (n * 2.2))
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
  for (const [kk, b] of Object.entries(L.boxes)) { ez(`${kk}x0`, b.x0); ez(`${kk}x1`, b.x1); ez(`${kk}y0`, b.y0); ez(`${kk}y1`, b.y1) }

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
  if (S.hops) for (const l of S.hops.lines) { l.nD += (l.n - l.nD) * k(0.03); if (Math.abs(l.n - l.nD) < 0.003) l.nD = l.n }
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
    const g = barsGeom(S, B, drawnBox(S, L, "bars"))
    const live = new Set<string>()
    for (const sg of B.segs) {
      for (const pc of segPieces(B, g, sg)) {
        const key = `sg:${sg.id}:${pc.k}`
        live.add(key)
        if (S.dl[`${key}:x0`] === undefined) { S.dl[`${key}:x0`] = pc.x0; S.dl[`${key}:x1`] = pc.x0; S.dl[`${key}:y`] = pc.y }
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
  if (S.cubes) { const C = S.cubes; C.shownD += Math.sign(C.shown - C.shownD) * Math.min(Math.abs(C.shown - C.shownD), dt * 6); if (Math.abs(C.shown - C.shownD) < 0.01) C.shownD = C.shown }
  S.ptable = fade(S.ptable)
  S.lists = fade(S.lists)

  // the working
  let node = S.eqFn ? S.eqFn(S) : null
  if (node && S.eqLit.length) litPieces(node, new Set(S.eqLit))
  let size = L.eqSize
  const fits = (n: ENode, sz: number) => extent(n, sz).w <= S.w - 40
  if (node) while (size > 14 && !fits(node, size)) size -= 1
  if (node && !fits(node, size)) node = row([node])
  let down = size * 0.5
  if (node) { const e = extent(node, size); S.eqRoom.t = e.up + e.down + size * 1.1; down = e.down } else S.eqRoom.t = 0
  S.eq.size = size
  S.eq.cx = L.midX
  // centred in its band, but never over the top of it: working with lines over the asked one stays clear of the picture
  let up = 0
  if (node) up = extent(node, size).up
  S.eq.cy = Math.min(L.eqBottom - down - size * 0.45, Math.max(L.eqY, L.eqTop + up + size * 0.3))
  eqSet(S.eq, node, S.eq.goneTo)
  eqStep(S.eq, dt)

  S.labs = computeLabels(S, L)
  const flBase = S.drag && S.drag.kind !== "none" ? 0.3 : 0.1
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

/** Mark the pieces with these ids to breathe (the tree is built fresh every frame, so this is safe). */
function litPieces(n: ENode, ids: Set<string>) {
  if (n.k === "a") { if (ids.has(n.id)) n.pulse = true; return }
  if (n.k === "row") { for (const c of n.items) litPieces(c, ids); return }
  if (n.k === "frac") { litPieces(n.num, ids); litPieces(n.den, ids); return }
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
      out.push({ key: "t-rows", tex: String(T.rows), col: CHALK, at: [left - sz * 1.2, g.top + (T.rows * g.s) / 2], size: sz * 1.2, op: T.vis.v * T.edge.v, pulse: T.pulse === "rows" })
      if (T.sides === true) out.push({ key: "t-per", tex: String(per), col: CHALK, at: [g.cx, g.top - sz * 1.1], size: sz * 1.2, op: T.vis.v * T.edge.v, pulse: T.pulse === "per" })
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
      const step = (g.x1 - g.x0) / ((l.b - l.a) / l.every)
      const lsz = Math.min(sz * 0.82, step * 0.62)
      for (let v = l.a; v <= l.b + 1e-9; v += l.every) {
        const landed = l.hop > 0 && v > l.a && (v - l.a) % l.hop === 0 && (v - l.a) / l.hop <= l.nD + 0.02
        out.push({ key: `hl-${l.id}-${v}`, tex: String(v), col: landed || l.marks.includes(v) ? l.col : QUIET, at: [g.X(l, v), y + lsz * 1.25], size: lsz, op: H.vis.v, exact: true })
      }
    })
  }
  if (S.bars && S.bars.vis.v > 0.01) {
    const B = S.bars
    const g = barsGeom(S, B, drawnBox(S, L, "bars"))
    for (const b of B.bars) {
      if (!b.label) continue
      const ys = g.rowsOf[b.id]
      out.push({ key: `bl-${b.id}`, tex: b.label, col: b.labelCol ?? CHALK, at: [g.labX - sz * 0.5, ys[0] + g.h / 2], size: sz * 1.1, op: B.vis.v * (b.op ?? 1), pulse: b.pulse })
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
      if (r.more && shown >= r.nums.length) out.push({ key: `lm-${r.id}`, tex: "\ldots", col: QUIET, at: g.at(i, r.nums.length), size: g.size, op: Ls.vis.v })
    })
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
  S.beside = false
  S.tags = []
  S.links = []
  S.card = null
  S.question = null
  S.boxes = []
  S.eqFn = null
  S.eqLit = []
  S.eq.goneTo = {}
  S.choice = null
  S.input = null
  S.keyHint = []
  S.atomTaps = null
  S.onAtomTap = null
  S.dragAtoms = []
  S.dragTex = {}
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
}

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

// ── the pointer ──────────────────────────────────────────────────────────

const tol = (S: Scene) => (S.touch ? 30 : 20)

export function pointerDown(S: Scene, p: Vec, touch: boolean): boolean {
  S.touch = touch
  const L = layout(S)
  // a box of the working: type into it
  if (S.input?.kind === "multi" && S.input.state !== "right") {
    const id = eqHit(S.eq, p, S.input.boxes.map((_, i) => `b${i}`), touch ? 12 : 6)
    if (id) { S.input.focus = Number(id.slice(1)); if (S.input.state === "wrong") { S.input.state = "idle"; S.input.boxes[S.input.focus] = "" } return false }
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
  if (S.tiles?.drag && S.tiles.vis.t > 0.5) {
    const g = tilesGeom(S, S.tiles, drawnBox(S, L, "tiles"))
    const hnd = tilesHandle(S.tiles, g)
    if (dist(p, hnd) < tol(S) + 18) { S.drag = { kind: "tiles", moved: 0, start: p }; return true }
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
  tapAt(S, p, L)
  S.drag = { kind: "none", moved: 0 }
  return false
}

export function pointerMove(S: Scene, p: Vec) {
  const d = S.drag
  if (!d) return
  if (d.kind === "tiles" && S.tiles) {
    d.moved += 1
    const T = S.tiles
    const g = tilesGeom(S, T, drawnBox(S, layout(S), "tiles"))
    const r = clamp(Math.round((p[1] - 16 - g.top) / g.s), 1, T.maxRows)
    if (r !== T.rows) { T.rows = r; S.onTiles?.(S, r, false) }
    return
  }
  if (d.kind === "venn") { d.moved += dist(p, d.p); d.p = p; return }
  if (d.kind === "atom") { d.moved = Math.max(d.moved, dist(p, d.start)); d.p = p }
}

export function pointerUp(S: Scene) {
  const d = S.drag
  S.drag = null
  if (!d) return
  if (d.kind === "tiles" && S.tiles) { S.onTiles?.(S, S.tiles.rows, true); return }
  if (d.kind === "venn" && S.venn) {
    if (d.moved < 6) return
    const g = vennGeom(S, S.venn, drawnBox(S, layout(S), "venn"))
    S.onVennDrop?.(S, d.id, g.region(d.p))
    return
  }
  if (d.kind === "atom") { if (d.moved > 10) S.onAtomDrop?.(S, d.id, d.p) }
}

function tapAt(S: Scene, p: Vec, L: Layout) {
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
      const v = Math.round(l.a + ((p[0] - g.x0) / (g.x1 - g.x0)) * (l.b - l.a))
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
  S.input = { kind: "num", value: "", boxes: [], focus: 0, state: "idle", tries: 0, wrongAt: -9, ...spec }
}

export function typeKey(S: Scene, key: string) {
  const inp = S.input
  if (!inp || inp.state === "right" || inp.state === "guessed") return
  if (inp.kind === "multi") { typeMulti(S, inp, key); return }
  if (key === "go") { check(S, inp); return }
  if (key === "back") { inp.value = inp.value.slice(0, -1); inp.state = "idle"; inp.fresh = false; return }
  if (inp.state === "wrong" || inp.fresh) inp.value = ""
  inp.state = "idle"
  inp.fresh = false
  if (inp.kind === "product") { typeProduct(inp, key); return }
  if (/^\d$/.test(key) && inp.value.length < 6) inp.value += key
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

function typeMulti(S: Scene, inp: NumInput, key: string) {
  if (key === "go") {
    if (!inp.boxes[inp.focus]) return
    // on to the next empty box (after this one first); all full: check
    const after = inp.boxes.findIndex((b, i) => i > inp.focus && !b)
    const any = inp.boxes.findIndex(b => !b)
    if (after >= 0 || any >= 0) { inp.focus = after >= 0 ? after : any; return }
    check(S, inp)
    return
  }
  if (inp.state === "wrong" || inp.fresh) { inp.boxes = inp.boxes.map(() => ""); inp.focus = 0; inp.state = "idle"; inp.fresh = false }
  const f = inp.focus
  if (key === "back") {
    if (!inp.boxes[f] && f > 0) { inp.focus = f - 1; inp.boxes[f - 1] = inp.boxes[f - 1].slice(0, -1); return }
    inp.boxes[f] = inp.boxes[f].slice(0, -1)
    return
  }
  if (!/^\d$/.test(key)) return
  if (inp.boxes[f].length < 4) inp.boxes[f] += key
}

function check(S: Scene, inp: NumInput) {
  if (inp.kind === "num") {
    if (!inp.value) return
    const v = Number(inp.value)
    if (inp.guess) {
      const hit = v === inp.answer
      inp.state = hit ? "right" : "guessed"
      say(S, hit ? "Spot on." : "Let's see.", "calm", 2.4)
      inp.onRight?.(S)
      return
    }
    if (inp.accept ? inp.accept(v) : v === inp.answer) { right(S, inp); return }
    wrong(S, inp, inp.value)
    return
  }
  if (inp.kind === "product" && !parseProduct(inp.value)) return
  const verdict = inp.check ? inp.check(S, inp) : { v: "wrong" as const }
  if (verdict.v === "right") { right(S, inp); return }
  if (verdict.v === "notyet") {
    // the right size, not finished: never wrong; the next key starts again
    inp.fresh = true
    inp.tries++
    say(S, verdict.say, "calm", 5)
    return
  }
  wrong(S, inp, inp.kind === "multi" ? inp.boxes.join("/") : inp.value, verdict.say)
}

function right(S: Scene, inp: NumInput) {
  inp.state = "right"
  S.note = null
  S.flashGood = 1
  S.touched = "eq"
  inp.onRight?.(S)
}
function wrong(S: Scene, inp: NumInput, as: string, note?: string) {
  inp.tries++
  inp.state = "wrong"
  inp.wrongAt = S.time
  const slip = inp.slips?.find(s => s.v === as)
  if (slip) say(S, slip.say, "wrong", 4.6)
  else if (note) say(S, note, "wrong", 4.6)
  inp.onWrong?.(S, as)
}

/** Digits only. */
export const DIG_KEYS: string[][] = [
  ["1", "2", "3", "4", "5", "back"],
  ["6", "7", "8", "9", "0", "go"],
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
  if (key === "^") return "xⁿ"
  return null
}

export { dist, clamp }
