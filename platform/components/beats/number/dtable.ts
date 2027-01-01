/**
 * The table of data on the number board (Unit 9): a value (or a group) on
 * each line, how many people it has, and the columns the student's own work
 * adds (a tally, the middle of a group, value × frequency, a running total).
 *
 * A line of the data is a row. The table is written as the paper has it:
 * across the page (`across`), each value a column under the one before, or
 * down it. Where it is too narrow for that (a phone), it goes down the page.
 * A column that comes later opens up smoothly and the rest makes room.
 */

import { type Vec, type Rect, clamp } from "../geometry"
import { type Scene, type Spring, type Lab, type Layout, spring, isCompact, drawnBox, plainLen, boxTex, boxDone, CHALK, GREEN, PINK, QUIET, YELLOW } from "./scene"

export interface DCell {
  tex?: string
  /** words (with $maths$ in them) */
  phrase?: boolean
  /** a number of tally marks, in a cell with room for `most` of them */
  tally?: number
  most?: number
  col?: string
  /** the student types here: which of the answer boxes it is */
  box?: number
  /** asked for (it breathes), found, or looked at now */
  state?: "ask" | "ok" | "lit"
}
export interface DHead { id: string; /** a phrase, on two lines at most ("Number of\nstudents") */ head: string; col?: string }
export interface DRow { id: string; cells: (DCell | string | number | null)[]; /** a line of its own at the foot: the total */ total?: boolean; dim?: boolean }
export interface DTable {
  heads: (DHead & { t0: number })[]
  rows: (Omit<DRow, "cells"> & { cells: (DCell | null)[]; t0: number })[]
  across: boolean
  /** lit from end to end: rows, columns */
  lit: string[]
  tap: "row" | "cell" | null
  /** what a test taps: a row, or "row:head" */
  want?: string
  onTap?: (S: Scene, row: string, head: string) => void
  /** when each tally mark was made: "row:head" */
  marks: Record<string, number[]>
  /** the way round it is drawn (across the page: true), as its room allows */
  way?: boolean
  vis: Spring
}
export interface DTableSpec { heads: DHead[]; rows: DRow[]; across?: boolean; lit?: string[]; tap?: DTable["tap"]; want?: string; onTap?: DTable["onTap"] }

const cellOf = (c: DCell | string | number | null): DCell | null => (c === null ? null : typeof c === "object" ? c : { tex: String(c) })

/** Put a table up. The same table (its first column the same) stays where it is, and what is new in it comes in. */
export function dtable(S: Scene, o: DTableSpec): DTable {
  const rows = o.rows.map(r => ({ ...r, cells: r.cells.map(cellOf) }))
  const up = S.dtable && S.dtable.vis.v > 0.01 ? S.dtable : null
  const old = up && up.heads[0]?.id === o.heads[0]?.id && up.rows[0]?.cells[0]?.tex === rows[0]?.cells[0]?.tex ? up : null
  if (!old) for (const k of Object.keys(S.dl)) if (k.startsWith("dt:")) delete S.dl[k]
  const marks: DTable["marks"] = {}
  for (const r of rows) r.cells.forEach((c, i) => {
    if (!c?.tally) return
    const k = `${r.id}:${o.heads[i].id}`, was = old?.marks[k] ?? []
    marks[k] = Array.from({ length: c.tally }, (_, j) => was[j] ?? S.time + 0.15 + (j - was.length) * 0.22)
  })
  const T: DTable = {
    heads: o.heads.map(h => ({ ...h, t0: old?.heads.find(q => q.id === h.id)?.t0 ?? S.time })),
    rows: rows.map(r => ({ ...r, t0: old?.rows.find(q => q.id === r.id)?.t0 ?? S.time })),
    across: !!o.across, lit: o.lit ?? [], tap: o.tap ?? null, want: o.want, onTap: o.onTap, marks, way: old?.way, vis: old ? old.vis : spring(),
  }
  // (a column or a row that joins a table opens up from nothing)
  if (old) {
    for (const h of T.heads) if (!old.heads.some(q => q.id === h.id)) S.dl[`dt:h:${h.id}`] = 0
    for (const r of T.rows) if (!old.rows.some(q => q.id === r.id)) S.dl[`dt:r:${r.id}`] = 0
  }
  T.vis.t = 1
  S.dtable = T
  return T
}
/** Change some cells of the table that is up ("row:head"), and what is lit. */
export function cells(S: Scene, set: Record<string, DCell | string | number>, lit?: string[]) {
  const T = S.dtable
  if (!T) return
  dtable(S, { heads: T.heads, rows: T.rows.map(r => ({ ...r, cells: r.cells.map((c, i) => { const q = set[`${r.id}:${T.heads[i].id}`]; return q === undefined ? c : cellOf(q) }) })), across: T.across, lit: lit ?? T.lit, tap: T.tap, want: T.want, onTap: T.onTap })
}

/** About how wide a cell is, in letters. */
const wide = (c: DCell | null): number => {
  if (!c) return 0
  if (c.box !== undefined) return Math.max(4.4, plainLen(`$${c.tex ?? ""}$`))
  if (c.tally !== undefined) return Math.ceil(Math.max(c.tally, c.most ?? 0) / 5) * 3.6
  const t = c.tex ?? ""
  return c.phrase ? plainLen(t) : plainLen(`$${t}$`) + (t.match(/<|\\le|=|\+|\\times|\\div/g)?.length ?? 0) * 1.3
}
const RATIO = 0.53
/** Where the table is drawn. `plan`: as it will stand in this box, for working out how much room it needs. */
export function dtableGeom(S: Scene, T: DTable, box: Rect, plan = false) {
  const compact = isCompact(S), W = box.x1 - box.x0 - 4, H = box.y1 - box.y0 - 4
  const big = compact ? 17 : 26
  const lines = T.heads.map(h => h.head.split("\n")), headW = lines.map(l => Math.max(...l.map(plainLen)))
  const bodyW = T.heads.map((_, i) => Math.max(0, ...T.rows.map(r => wide(r.cells[i]))))
  const hOf = (i: number) => S.dl[`dt:h:${T.heads[i].id}`] ?? 1, rOf = (i: number) => S.dl[`dt:r:${T.rows[i].id}`] ?? 1
  const two = lines.some(l => l.length > 1)
  /** its width and height at a size, one way round */
  const as = (across: boolean, sz: number) => {
    const col = across ? T.rows.map((r, i) => (Math.max(2, ...r.cells.map(wide)) * RATIO + 1.1) * sz * rOf(i)) : T.heads.map((_, i) => (Math.max(headW[i] * 0.94, bodyW[i], 2) * RATIO + 1.3) * sz * hOf(i))
    const row = across ? T.heads.map((_, i) => (lines[i].length > 1 ? 2.75 : 1.85) * sz * hOf(i)) : T.rows.map((_, i) => 1.62 * sz * rOf(i))
    const first = across ? (Math.max(...headW) * 0.94 * RATIO + 1.2) * sz : 0, top = across ? 0 : (two ? 2.65 : 1.7) * sz
    return { col, row, first, top, w: first + col.reduce((a, b) => a + b, 0), h: top + row.reduce((a, b) => a + b, 0) }
  }
  const fit = (across: boolean) => { const a = as(across, 1); return Math.min(big, W / a.w, H / a.h) }
  const least = compact ? 12 : 14
  // (the paper's way round, unless that would be too small to read and the other way is not)
  const across = T.across && (fit(true) >= least || fit(true) >= fit(false))
  if (!plan) T.way = across
  const sum = (xs: number[], n: number) => xs.slice(0, n).reduce((a, b) => a + b, 0)
  /** the whole table one way round. A cell's edges: head -1 is the first column (or the top row), where the heads are */
  const drawn = (across: boolean) => {
    const sz = Math.max(8, fit(across)), d = as(across, sz)
    const x0 = box.x0 + 2 + (W - d.w) / 2, y0 = box.y0 + 2 + (H - d.h) / 2
    const rect = (r: number, h: number): Rect => across
      ? { x0: r < 0 ? x0 : x0 + d.first + sum(d.col, r), x1: r < 0 ? x0 + d.first : x0 + d.first + sum(d.col, r + 1), y0: y0 + sum(d.row, h), y1: y0 + sum(d.row, h + 1) }
      : { x0: x0 + sum(d.col, h), x1: x0 + sum(d.col, h + 1), y0: r < 0 ? y0 : y0 + d.top + sum(d.row, r), y1: r < 0 ? y0 + d.top : y0 + d.top + sum(d.row, r + 1) }
    return { across, sz, x0, y0, x1: x0 + d.w, y1: y0 + d.h, rect }
  }
  const u = plan ? (across ? 1 : 0) : S.dl["dt:turn"] ?? (across ? 1 : 0)
  if (Math.abs(u - (across ? 1 : 0)) < 0.004) return { ...drawn(across), lines, hOf, rOf, ruled: 1 }
  // being turned: each number glides from its place one way round to its place the other way, and the ruled lines come back once it is there
  const a = drawn(false), b = drawn(true), mix = (p: number, q: number) => p + (q - p) * u
  const rect = (r: number, h: number): Rect => { const p = a.rect(r, h), q = b.rect(r, h); return { x0: mix(p.x0, q.x0), x1: mix(p.x1, q.x1), y0: mix(p.y0, q.y0), y1: mix(p.y1, q.y1) } }
  return { across: u > 0.5, sz: mix(a.sz, b.sz), x0: mix(a.x0, b.x0), y0: mix(a.y0, b.y0), x1: mix(a.x1, b.x1), y1: mix(a.y1, b.y1), rect, lines, hOf, rOf, ruled: clamp(Math.abs(2 * u - 1) * 5 - 4, 0, 1) }
}
/** The height a phone needs for it. */
export function dtableNeed(S: Scene): number {
  const T = S.dtable!, g = dtableGeom(S, T, { x0: 16, x1: S.w - 16, y0: 0, y1: 9999 }, true)
  return clamp((g.y1 - g.y0) * 0.86, 44, 210)
}
export function dtableStep(S: Scene, ez: (key: string, to: number, f?: number) => void) {
  if (!S.dtable) { for (const k of Object.keys(S.dl)) if (k.startsWith("dt:")) delete S.dl[k]; return }
  if (S.dtable.way !== undefined) ez("dt:turn", S.dtable.way ? 1 : 0, 0.075)
  for (const h of S.dtable.heads) ez(`dt:h:${h.id}`, 1, 0.09)
  for (const r of S.dtable.rows) ez(`dt:r:${r.id}`, 1, 0.09)
}
export function dtableTap(S: Scene, p: Vec, L: Layout): boolean {
  const T = S.dtable
  if (!T?.tap || !T.onTap || T.vis.t < 0.5) return false
  const g = dtableGeom(S, T, drawnBox(S, L, "dtable"))
  for (let r = 0; r < T.rows.length; r++) for (let h = 0; h < T.heads.length; h++) {
    const q = g.rect(r, h)
    if (p[0] >= q.x0 && p[0] <= q.x1 && p[1] >= q.y0 && p[1] <= q.y1) { T.onTap(S, T.rows[r].id, T.heads[h].id); return true }
  }
  return false
}
/** Which answer box a finger is on (-1: none). */
export function dtableBox(S: Scene, p: Vec, L: Layout): number {
  const T = S.dtable
  if (!T || T.vis.t < 0.5 || !T.rows.some(r => r.cells.some(c => c?.box !== undefined))) return -1
  const g = dtableGeom(S, T, drawnBox(S, L, "dtable"))
  for (let r = 0; r < T.rows.length; r++) for (let h = 0; h < T.heads.length; h++) {
    const b = T.rows[r].cells[h]?.box
    if (b === undefined) continue
    const q = g.rect(r, h)
    if (p[0] >= q.x0 - 3 && p[0] <= q.x1 + 3 && p[1] >= q.y0 - 3 && p[1] <= q.y1 + 3) return b
  }
  return -1
}
/** For the tests: where to tap next. */
export function dtableWant(S: Scene, L: Layout): { tap: Vec } | null {
  const T = S.dtable
  if (!T?.tap || !T.want || T.vis.t < 0.5) return null
  const g = dtableGeom(S, T, drawnBox(S, L, "dtable")), [r, h] = T.want.split(":")
  const i = T.rows.findIndex(q => q.id === r), j = h ? T.heads.findIndex(q => q.id === h) : 0
  if (i < 0 || j < 0) return null
  const q = g.rect(i, j)
  return { tap: [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2] }
}

export function dtableLabels(S: Scene, L: Layout, out: Lab[]) {
  const T = S.dtable
  if (!T || T.vis.v < 0.01) return
  const g = dtableGeom(S, T, drawnBox(S, L, "dtable")), op = T.vis.v
  const mid = (q: Rect): Vec => [(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2]
  T.heads.forEach((h, i) => {
    const c = mid(g.rect(-1, i)), n = g.lines[i].length
    g.lines[i].forEach((t, k) => out.push({ key: `dth-${h.id}-${k}`, tex: t, col: h.col ?? QUIET, at: [c[0], c[1] + (k - (n - 1) / 2) * g.sz * 1.1], size: g.sz * 0.94, op: op * clamp(g.hOf(i) * 2 - 1, 0, 1), exact: true, phrase: true }))
  })
  T.rows.forEach((r, i) => r.cells.forEach((c, j) => {
    if (c?.box !== undefined && S.input?.kind === "multi") {
      const inp = S.input, tex = boxTex(inp, c.box), done = boxDone(inp, c.box), was = inp.state === "wrong" && !done, q = mid(g.rect(i, j))
      const sway = was ? Math.sin((S.time - inp.wrongAt) * 15) * 5 * Math.exp(-(S.time - inp.wrongAt) * 5) : 0
      if (tex) out.push({ key: `dtc-${r.id}-${T.heads[j].id}-${tex}`, tex, col: was ? QUIET : done ? GREEN : CHALK, at: [q[0] + sway, q[1]], size: g.sz * Math.min(1, (g.rect(i, j).x1 - g.rect(i, j).x0 - 10) / Math.max(1, plainLen(`$${tex}$`) * RATIO * 1.12 * g.sz)), op: op * clamp(g.hOf(j) * 2 - 1, 0, 1), exact: true })
      return
    }
    if (!c || c.box !== undefined || c.tex === undefined || c.tex === "") return
    const lit = T.lit.includes(r.id) || T.lit.includes(T.heads[j]?.id) || c.state === "lit"
    out.push({ key: `dtc-${r.id}-${T.heads[j].id}-${c.tex}`, tex: c.tex, col: c.col ?? (c.state === "ok" ? GREEN : c.state === "ask" ? PINK : lit ? YELLOW : CHALK), at: mid(g.rect(i, j)), size: g.sz, op: op * clamp(g.hOf(j) * 2 - 1, 0, 1) * clamp(g.rOf(i) * 2 - 1, 0, 1) * (r.dim ? 0.35 : 1), exact: true, phrase: c.phrase, fade: 0.5 })
  }))
}
