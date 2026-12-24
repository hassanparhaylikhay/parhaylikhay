"use client"

import styles from "../beats.module.css"
import { Tex } from "../Tex"
import EquationView from "../EquationView"
import type { Vec } from "../geometry"
import {
  type Scene, type Layout, type NLine, type Blocks, type Drawn, CHALK, YELLOW, GREEN, QUIET, ORANGE, BLUE, BG, PINK,
  drawn, xOf, ticksOf, wholeRects, placeCol, ptScreen, lineOf, clamp, rectCorner, tableFade, remBoxes, remDx,
  paperGeom, sumOff, sumRowBox, zeroShown, fxPart, SWAP_DUR,
} from "./scene"

/**
 * Draws the decimals board. Pure: everything comes from the scene. Lines,
 * blocks and the table's rules are SVG; every number and word is laid over
 * them (numbers in KaTeX).
 */
export default function Stage({ S, L }: { S: Scene; L: Layout }) {
  if (!S.w || !S.h) return null
  const D = drawn(S, L)
  const op = S.vis.board.v
  return (
    <>
      <svg className={styles.svg} viewBox={`0 0 ${S.w} ${S.h}`} width={S.w} height={S.h} aria-hidden>
        <defs>
          <filter id="dc-soft" filterUnits="userSpaceOnUse" x={0} y={0} width={S.w} height={S.h}>
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g opacity={op}>
          <Funnels S={S} D={D} />
          {S.blocks.map(b => <BlocksView key={b.id} S={S} D={D} b={b} />)}
          {S.lines.map(l => <LineView key={l.id} S={S} D={D} l={l} />)}
          <FBarView S={S} D={D} />
          <TableView S={S} D={D} L={L} />
          <Handles S={S} D={D} />
        </g>
      </svg>
      <Labels S={S} />
      <EquationView B={S.eq} time={S.time} opacity={S.vis.eq.v} />
      <Carried S={S} />
      {S.walkTex ? <div key={S.walkTex} className={`${styles.line} ${styles.walkLine}`} style={{ top: L.lineY - L.lineSize * 0.85, height: L.lineSize * 1.7, ["--line-size" as string]: `${L.lineSize}px` }}><Tex tex={S.walkTex} /></div> : null}
    </>
  )
}

const TICK_H = [24, 16, 12, 9]
const breathe = (lo: number, hi: number, dur = "1.8s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />

/** A number line: its ticks (finer ones fade in as they get room), cuts, lit parts, gaps to tap, points. */
/** A wrong answer's one soft sway (seconds since it): 3 px, once, easing out. */
const swayOf = (dt: number) => (dt >= 0 && dt < 0.64 ? -Math.sin((dt / 0.64) * Math.PI * 2) * 3 * (1 - dt / 0.64) : 0)

function LineView({ S, D, l }: { S: Scene; D: Drawn; l: NLine }) {
  const b = D.lines[l.id]
  if (!b || l.vis.v < 0.01) return null
  const X = (v: number) => xOf(S, D, l, v)
  const y = b.y
  const inside = (x: number) => x >= b.x0 - 1 && x <= b.x1 + 1
  const out: React.ReactNode[] = []
  // the gaps that breathe, under everything
  l.gaps.forEach((g, i) => {
    const x0 = clamp(X(g.g0), b.x0, b.x1), x1 = clamp(X(g.g1), b.x0, b.x1)
    out.push(<rect key={`gap${i}`} x={x0} y={y - 16} width={Math.max(0, x1 - x0)} height={32} rx={8} fill={YELLOW} opacity={0.12}>{breathe(0.04, 0.2)}</rect>)
    out.push(<line key={`gapl${i}`} x1={x0} y1={y} x2={x1} y2={y} stroke={YELLOW} strokeWidth={5} strokeLinecap="round">{breathe(0.25, 0.9)}</line>)
  })
  if (l.lit) {
    const x0 = clamp(X(l.lit.g0), b.x0, b.x1), x1 = clamp(X(l.lit.g1), b.x0, b.x1)
    // a gap is lit in the colour of its own size: a tenth blue, a hundredth orange
    const col = l.lit.col ?? placeCol(Math.round(-Math.log10(l.lit.g1 - l.lit.g0)))
    out.push(<line key="lit" x1={x0} y1={y} x2={x1} y2={y} stroke={col} strokeWidth={6} strokeLinecap="round" opacity={0.9} />)
  }
  // the line itself
  out.push(<line key="ax" x1={b.x0} y1={y} x2={b.x1} y2={y} stroke={CHALK} strokeOpacity={0.75} strokeWidth={2} strokeLinecap="round" />)
  // lit parts: a band over the line
  for (const bd of l.bands) {
    const x0 = clamp(X(bd.from), b.x0, b.x1), x1 = clamp(X(bd.toD), b.x0, b.x1)
    if (x1 - x0 < 0.5) continue
    out.push(<rect key={`band${bd.id}`} x={x0} y={y - 11} width={x1 - x0} height={9} fill={bd.col} opacity={bd.op ?? 0.85}>{bd.pulse && breathe(0.3, bd.op ?? 0.95, "1.4s")}</rect>)
  }
  // ticks: wholes tall, each finer level shorter, in its place's colour
  const seen = new Set<string>()
  for (let lv = 0; lv <= l.level; lv++) {
    const t = ticksOf(l, D, lv)
    if (t.op <= 0) continue
    for (const v of t.vs) {
      const key = v.toFixed(4)
      if (seen.has(key)) continue
      seen.add(key)
      const x = X(v)
      if (!inside(x)) continue
      const h = TICK_H[lv] ?? 8
      out.push(<line key={`t${key}`} x1={x} y1={y - h / 2} x2={x} y2={y + h / 2} stroke={placeCol(lv)} strokeWidth={lv === 0 ? 2.4 : 1.8} opacity={t.op} strokeLinecap="round" />)
    }
  }
  // cuts being made: they slide to stay equal as more come
  l.cuts.forEach((cu, ci) => {
    const n = Math.max(1, cu.n)
    for (let i = 1; i < Math.ceil(Math.max(cu.n, cu.nD)); i++) {
      const o = clamp(cu.nD - i, 0, 1)
      if (o <= 0) continue
      const v = cu.g0 + (i * (cu.g1 - cu.g0)) / Math.max(1, cu.nD)
      const x = X(v)
      if (!inside(x)) continue
      const h = 14
      out.push(<line key={`cut${ci}-${i}`} x1={x} y1={y - h / 2} x2={x} y2={y + h / 2} stroke={cu.col} strokeWidth={2} opacity={o} strokeLinecap="round" />)
    }
    void n
  })
  // hops: arcs over the line, one after another
  if (l.hops) {
    const hp = l.hops
    const n = Math.ceil(hp.nD - 0.01)
    for (let i = 0; i < n; i++) {
      const part = clamp(hp.nD - i, 0, 1)
      const x0 = X(hp.from + i * hp.size), x1 = X(hp.from + (i + 1) * hp.size)
      const hgt = Math.min(30, (x1 - x0) * 0.5)
      const pts: string[] = []
      for (let j = 0; j <= 24 * part; j++) { const t = j / 24; pts.push(`${(x0 + (x1 - x0) * t).toFixed(1)},${(y - 3 - Math.sin(t * Math.PI) * hgt).toFixed(1)}`) }
      if (pts.length > 1) out.push(<polyline key={`hop${i}`} points={pts.join(" ")} fill="none" stroke={hp.col} strokeWidth={2.4} strokeLinecap="round" />)
      if (part >= 1) out.push(<path key={`hh${i}`} d={`M ${x1 - 6} ${y - 9} L ${x1} ${y - 3} L ${x1 + 2} ${y - 11}`} fill="none" stroke={hp.col} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />)
    }
  }
  // points: pink to find, chalk to look at (a yellow one is a handle, drawn on top)
  for (const p of l.pts) {
    if (p.drag) continue
    const [px, py] = ptScreen(S, D, l, p)
    if (!inside(px)) continue
    out.push(
      <g key={`p${p.id}`}>
        {p.pulse && <circle cx={px} cy={py} r={12} fill="none" stroke={p.col} strokeWidth={1.6}><animate attributeName="r" values="6;18;6" dur="1.8s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.9;0;0.9" dur="1.8s" repeatCount="indefinite" /></circle>}
        <circle cx={px} cy={py} r={6.5} fill={p.col} />
      </g>,
    )
  }
  return <g opacity={l.vis.v}>{out}</g>
}

/** Dashed lines from a gap on one line out to the ends of the line below that zooms into it. */
function Funnels({ S, D }: { S: Scene; D: Drawn }) {
  const out: React.ReactNode[] = []
  for (const l of S.lines) {
    if (!l.parent || l.vis.v < 0.01) continue
    const P = lineOf(S, l.parent.id)
    const pb = P ? D.lines[P.id] : null, b = D.lines[l.id]
    if (!P || !pb || !b) continue
    const a0 = xOf(S, D, P, l.parent.g0), a1 = xOf(S, D, P, l.parent.g1)
    const yTop = pb.y + 9, yBot = b.y - 30
    const col = placeCol(Math.round(-Math.log10(l.parent.g1 - l.parent.g0)) + 1)
    const o = Math.min(l.vis.v, P.vis.v)
    out.push(
      <g key={`f${l.id}`} opacity={o * 0.75}>
        <polygon points={`${a0},${yTop} ${a1},${yTop} ${b.x1},${yBot} ${b.x0},${yBot}`} fill={col} fillOpacity={0.05} stroke="none" />
        <line x1={a0} y1={yTop} x2={b.x0} y2={yBot} stroke={col} strokeWidth={1.4} strokeDasharray="5 5" />
        <line x1={a1} y1={yTop} x2={b.x1} y2={yBot} stroke={col} strokeWidth={1.4} strokeDasharray="5 5" />
      </g>,
    )
  }
  return <>{out}</>
}

/** Blocks: each whole a bar or a square of 10 strips, each strip 10 small squares; lit strips blue, lit small squares orange, a whole lit white. */
function BlocksView({ S, D, b }: { S: Scene; D: Drawn; b: Blocks }) {
  if (b.vis.v < 0.01) return null
  const R = wholeRects(S, D, b)
  const out: React.ReactNode[] = []
  R.forEach((r, i) => {
    const w = r.x1 - r.x0, h = r.y1 - r.y0, cw = w / 10, rh = h / 10
    const lit = clamp(b.litD - i * 100, 0, 100)
    // a whole that is all lit is one whole: white
    const whole = lit >= 99.5
    out.push(<rect key={`bg${i}`} x={r.x0} y={r.y0} width={w} height={h} fill={CHALK} fillOpacity={0.04} />)
    if (b.cells) {
      out.push(...cellFills(b.cells.slice(i * 100, i * 100 + 100), r, i, S.time))
    } else if (b.groups && (b.groupsLit > 0 || lit <= 0.01)) {
      out.push(...groupFills(b, r, i))
    } else if (b.runs) {
      if (i === 0) out.push(...runFills(b.runs, r))
    } else if (whole) {
      out.push(<rect key={`w${i}`} x={r.x0} y={r.y0} width={w} height={h} fill={CHALK} fillOpacity={0.88}>{b.pulse === "whole" && breathe(0.6, 1, "1.4s")}</rect>)
    } else if (lit > 0.01 && b.rows.v < 0.5) {
      // strips only (a bar): the lit part grows along it, all tenths
      out.push(<rect key={`s${i}`} x={r.x0} y={r.y0} width={(lit / 10) * cw} height={h} fill={BLUE} fillOpacity={0.6}>{b.pulse === "strips" && breathe(0.35, 1, "1.4s")}</rect>)
    } else if (lit > 0.01) {
      const full = Math.floor(lit / 10 + 1e-6)
      if (full > 0) out.push(<rect key={`s${i}`} x={r.x0} y={r.y0} width={full * cw} height={h} fill={BLUE} fillOpacity={0.55}>{b.pulse === "strips" && breathe(0.35, 1, "1.4s")}</rect>)
      const rest = lit - full * 10
      if (rest > 0.01) out.push(<rect key={`q${i}`} x={r.x0 + full * cw} y={r.y1 - rest * rh} width={cw} height={rest * rh} fill={ORANGE} fillOpacity={0.8}>{b.pulse === "squares" && breathe(0.4, 1, "1.4s")}</rect>)
    }
    // a rectangle from the bottom-left corner: its width's strips and its height's rows faint, where they cross lit
    if (b.rect && i === 0) {
      const rw = (b.rect.w / 10) * w, rhh = (b.rect.h / 10) * h
      out.push(<rect key="rw" x={r.x0} y={r.y0} width={rw} height={h} fill={BLUE} fillOpacity={0.1} />)
      out.push(<rect key="rh" x={r.x0} y={r.y1 - rhh} width={w} height={rhh} fill={BLUE} fillOpacity={0.1} />)
      out.push(<rect key="rx" x={r.x0} y={r.y1 - rhh} width={rw} height={rhh} fill={ORANGE} fillOpacity={0.82} />)
      out.push(<rect key="ro" x={r.x0} y={r.y1 - rhh} width={rw} height={rhh} fill="none" stroke={YELLOW} strokeWidth={2.4} />)
    }
    // the small squares' lines, then the strips', then the outline
    // on a whole that is lit white, the lines are drawn dark
    const ink = whole && !b.groups ? BG : CHALK
    if (b.rows.v > 0.01) for (let j = 1; j < 10; j++) out.push(<line key={`r${i}-${j}`} x1={r.x0} y1={r.y0 + j * rh} x2={r.x1} y2={r.y0 + j * rh} stroke={ink} strokeOpacity={0.32 * b.rows.v} strokeWidth={1} />)
    for (let j = 1; j < 10; j++) out.push(<line key={`c${i}-${j}`} x1={r.x0 + j * cw} y1={r.y0} x2={r.x0 + j * cw} y2={r.y1} stroke={ink} strokeOpacity={0.55} strokeWidth={1.2} />)
    if (b.groups) out.push(...groupLines(b, r, i))
    const flash = S.flashGood > 0 && S.touched === b.id
    out.push(<rect key={`o${i}`} x={r.x0} y={r.y0} width={w} height={h} fill="none" stroke={flash ? GREEN : CHALK} strokeWidth={2.2} strokeLinejoin="round" />)
  })
  return <g opacity={b.vis.v}>{out}</g>
}

/**
 * A whole drawn cell by cell: a strip of ten tenths as one blue strip, other
 * cells one by one (orange hundredths, pink ones being taken away, which
 * breathe).
 */
function cellFills(cells: string, r: { x0: number; y0: number; x1: number; y1: number }, i: number, time: number): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const cw = (r.x1 - r.x0) / 10, rh = (r.y1 - r.y0) / 10
  void time
  for (let c = 0; c < 10; c++) {
    const strip = cells.slice(c * 10, c * 10 + 10)
    if (strip === "tttttttttt") { out.push(<rect key={`cs${i}-${c}`} x={r.x0 + c * cw} y={r.y0} width={cw} height={r.y1 - r.y0} fill={BLUE} fillOpacity={0.6} />); continue }
    if (strip === "wwwwwwwwww") { out.push(<rect key={`cw${i}-${c}`} x={r.x0 + c * cw} y={r.y0} width={cw} height={r.y1 - r.y0} fill={CHALK} fillOpacity={0.88} />); continue }
    for (let j = 0; j < 10; j++) {
      const ch = strip[j]
      if (!ch || ch === ".") continue
      const col = ch === "t" ? BLUE : ch === "h" ? ORANGE : ch === "w" ? CHALK : PINK
      const y = r.y1 - (j + 1) * rh
      out.push(<rect key={`cc${i}-${c}-${j}`} x={r.x0 + c * cw} y={y} width={cw} height={rh} fill={col} fillOpacity={ch === "x" ? 0.75 : 0.8}>{ch === "x" && breathe(0.3, 0.85, "1.2s")}</rect>)
    }
  }
  return out
}

/** The equal groups a square is cut into: 20 groups of 5 (each strip in two), 25 groups of 4 (2 by 2), or 50 groups of 2 (each strip in five). */
function groupCells(b: Blocks, r: { x0: number; y0: number; x1: number; y1: number }): { x: number; y: number; w: number; h: number }[] {
  const w = r.x1 - r.x0, h = r.y1 - r.y0
  const out: { x: number; y: number; w: number; h: number }[] = []
  if (b.groups === "fives") for (let s = 0; s < 10; s++) for (let half = 0; half < 2; half++) out.push({ x: r.x0 + (s * w) / 10, y: r.y1 - ((half + 1) * h) / 2, w: w / 10, h: h / 2 })
  if (b.groups === "fours") for (let cx = 0; cx < 5; cx++) for (let cy = 0; cy < 5; cy++) out.push({ x: r.x0 + (cx * w) / 5, y: r.y1 - ((cy + 1) * h) / 5, w: w / 5, h: h / 5 })
  if (b.groups === "twos") for (let s = 0; s < 10; s++) for (let g = 0; g < 5; g++) out.push({ x: r.x0 + (s * w) / 10, y: r.y1 - ((g + 1) * h) / 5, w: w / 10, h: h / 5 })
  return out
}
function groupFills(b: Blocks, r: { x0: number; y0: number; x1: number; y1: number }, i: number): React.ReactNode[] {
  if (i > 0) return []
  return groupCells(b, r).slice(0, Math.max(0, Math.round(b.groupsLit))).map((g, j) => <rect key={`gf${j}`} x={g.x} y={g.y} width={g.w} height={g.h} fill={groupCol(j)} fillOpacity={0.78}>{b.groupsPulse && breathe(0.3, 0.75, "1.4s")}</rect>)
}
/** Each group its own colour, in turn, so the groups can be told apart and counted (no two side by side the same). */
const GROUP_COLS = [BLUE, ORANGE, GREEN, YELLOW]
const groupCol = (j: number) => GROUP_COLS[j % GROUP_COLS.length]

/**
 * Runs of small squares, each `size` long, strip by strip from the left
 * (each strip from the bottom up), each run its own colour; once every run
 * that fits is shown, the squares left over are pink.
 */
function runFills(ru: NonNullable<Blocks["runs"]>, r: { x0: number; y0: number; x1: number; y1: number }): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const cw = (r.x1 - r.x0) / 10, rh = (r.y1 - r.y0) / 10
  const fit = Math.floor(100 / ru.size)
  const shown = Math.min(fit, ru.shown)
  const cell = (c: number, fill: string, op: number, key: string, pulse = false) =>
    out.push(<rect key={key} x={r.x0 + Math.floor(c / 10) * cw} y={r.y1 - ((c % 10) + 1) * rh} width={cw} height={rh} fill={fill} fillOpacity={op}>{pulse && breathe(0.35, 0.9, "1.3s")}</rect>)
  for (let c = 0; c < Math.floor(shown * ru.size + 1e-6); c++) cell(c, groupCol(Math.floor(c / ru.size)), 0.78, `ru${c}`)
  if (ru.left && ru.shown >= fit - 1e-6) for (let c = fit * ru.size; c < 100; c++) cell(c, PINK, 0.8, `rl${c}`, true)
  return out
}

/**
 * The fraction bar: one long bar, its lit part from the left, its parts'
 * lines fading where parts have joined (and faint while they are packed
 * close together).
 */
function FBarView({ S, D }: { S: Scene; D: Drawn }) {
  const F = S.fbar, b = D.fbar
  if (!F || !b || F.vis.v < 0.01) return null
  const W = b.x1 - b.x0
  const out: React.ReactNode[] = []
  out.push(<rect key="bg" x={b.x0} y={b.y} width={W} height={b.h} fill={CHALK} fillOpacity={0.04} />)
  out.push(<rect key="lit" x={b.x0} y={b.y} width={(W * F.lit) / F.n} height={b.h} fill={BLUE} fillOpacity={0.55}>{F.pulse && breathe(0.3, 0.75, "1.4s")}</rect>)
  const close = clamp((W / F.n - 2.5) / 6, 0.18, 1)
  for (let j = 1; j < F.n0; j++) {
    const o = F.w[j] * close
    if (o < 0.02) continue
    const x = b.x0 + (W * j) / F.n0
    out.push(<line key={`l${j}`} x1={x} y1={b.y} x2={x} y2={b.y + b.h} stroke={CHALK} strokeOpacity={0.6 * o} strokeWidth={1.2} />)
  }
  const flash = S.flashGood > 0 && S.touched === "fbar"
  out.push(<rect key="o" x={b.x0} y={b.y} width={W} height={b.h} fill="none" stroke={flash ? GREEN : CHALK} strokeWidth={2.2} strokeLinejoin="round" />)
  return <g opacity={F.vis.v}>{out}</g>
}
function groupLines(b: Blocks, r: { x0: number; y0: number; x1: number; y1: number }, i: number): React.ReactNode[] {
  if (i > 0) return []
  return groupCells(b, r).map((g, j) => <rect key={`gl${j}`} x={g.x + 1.5} y={g.y + 1.5} width={g.w - 3} height={g.h - 3} rx={3} fill="none" stroke={CHALK} strokeOpacity={0.7} strokeWidth={1.5} />)
}

/** The place value table: a column for each place, the point between ones and tenths. */
function TableView({ S, D, L }: { S: Scene; D: Drawn; L: Layout }) {
  const T = S.table, tb = D.table
  if (!T || !tb || T.vis.v < 0.01) return null
  if (T.paper) return <PaperView S={S} D={D} />
  const out: React.ReactNode[] = []
  const n = T.cols.length
  const width = n * tb.colW + tb.pointW
  const sum = T.sum, dv = T.div, rec = T.rec
  const nRows = T.rows.length + (sum || dv || rec ? 1 : 0)
  const body = tb.y + tb.headH + tb.carryH
  const h = tb.headH + tb.carryH + nRows * tb.rowH + (sum || rec ? 6 : 0)
  const rowMid = (i: number) => body + (i + 0.5) * tb.rowH
  const colLeft = (k: number) => tb.x + T.cols.indexOf(k) * tb.colW + (k >= 1 ? tb.pointW : 0)
  const dsz = tb.dsz
  const glowCol = sum && sum.at !== null ? sum.at : dv && dv.at !== null ? dv.at : T.glow
  if (glowCol !== null && T.cols.includes(glowCol)) {
    out.push(<rect key="glow" x={colLeft(glowCol) + 2} y={tb.y + 2} width={tb.colW - 4} height={h - 4} rx={8} fill={placeCol(glowCol)} fillOpacity={0.1} stroke={placeCol(glowCol)} strokeWidth={1.6}>{breathe(0.4, 1)}</rect>)
  }
  if (T.head !== false) out.push(<line key="hd" x1={tb.x} y1={tb.y + tb.headH} x2={tb.x + width} y2={tb.y + tb.headH} stroke={QUIET} strokeWidth={1.4} />)
  T.cols.forEach((k, i) => {
    if (i === 0) return
    const x = colLeft(k) - (k === 1 ? tb.pointW : 0)
    const o = 0.6 * tableFade(T, k)
    out.push(<line key={`v${k}`} x1={x} y1={tb.y + 4} x2={x} y2={tb.y + h - 4} stroke={QUIET} strokeOpacity={o} strokeWidth={1.2} />)
    if (k === 1) out.push(<line key="v1b" x1={x + tb.pointW} y1={tb.y + 4} x2={x + tb.pointW} y2={tb.y + h - 4} stroke={QUIET} strokeOpacity={o} strokeWidth={1.2} />)
  })
  // the point in each row (and the answer's), between ones and tenths
  const dotDy = L.compact ? 9 : 11
  if (T.cols.includes(0) && T.cols.includes(1)) {
    const px = colLeft(1) - tb.pointW / 2
    T.rows.forEach((r, i) => {
      if (!Object.keys(r.digits).some(k => Number(k) >= 1)) return
      out.push(<circle key={`pt${i}`} cx={px} cy={rowMid(i + (dv ? 1 : 0)) + dotDy} r={L.compact ? 3 : 3.6} fill={CHALK} />)
    })
    if (sum || (rec && Object.keys(rec.ans).some(k => Number(k) >= 1))) out.push(<circle key="ptA" cx={px} cy={rowMid(T.rows.length) + 4 + dotDy} r={L.compact ? 3 : 3.6} fill={CHALK} />)
    // in a short division the answer's point is straight over the number's
    if (dv) out.push(<circle key="ptD" cx={px} cy={rowMid(0) + 4 + dotDy} r={L.compact ? 3 : 3.6} fill={CHALK} />)
  }
  // two numbers taken from each other: the rule under the second
  if (rec) {
    const ry = body + T.rows.length * tb.rowH + 2
    out.push(<line key="rrule" x1={tb.x - tb.signW + 4} y1={ry} x2={tb.x + width} y2={ry} stroke={CHALK} strokeWidth={2} strokeLinecap="round" />)
  }
  // lines joining the two rows' digits: green where they match, pink where they don't
  if (T.links && T.rows.length >= 2) {
    const [ra, rb] = T.rows
    for (const k of T.cols) {
      if (k < T.links.from || ra.digits[k] === undefined || rb.digits[k] === undefined) continue
      const same = ra.digits[k] === rb.digits[k]
      const cx = colLeft(k) + tb.colW / 2
      // a column being struck out loses its link as its strike goes through
      const gone = T.struck && k >= T.struck.from ? clamp(T.struck.n - T.cols.filter(c => c >= T.struck!.from).indexOf(k), 0, 1) : 0
      const o = tableFade(T, k) * (1 - gone)
      if (o < 0.02) continue
      out.push(
        <line key={`lk${k}`} x1={cx} y1={rowMid(0) + dsz * 0.42} x2={cx} y2={rowMid(1) - dsz * 0.42} stroke={same ? GREEN : PINK} strokeWidth={2.4} strokeLinecap="round" opacity={o}>
          {T.links.pulse && breathe(0.35 * o, o, "1.4s")}
        </line>,
      )
    }
  }
  // columns struck out, one after another: a line through each of their two digits
  if (T.struck && T.rows.length >= 2) {
    const { from, n } = T.struck
    T.cols.filter(k => k >= from).forEach((k, i) => {
      const part = clamp(n - i, 0, 1)
      if (part <= 0) return
      const cx = colLeft(k) + tb.colW / 2
      const o = tableFade(T, k)
      for (const ri of [0, 1]) {
        const cy = rowMid(ri)
        out.push(<line key={`sk${k}-${ri}`} x1={cx - dsz * 0.36} y1={cy + dsz * 0.3} x2={cx - dsz * 0.36 + dsz * 0.72 * part} y2={cy + dsz * 0.3 - dsz * 0.6 * part} stroke={PINK} strokeWidth={2.2} strokeLinecap="round" opacity={o} />)
      }
    })
  }
  // a remainder that has come back is ringed
  if (dv?.rings) {
    for (const k of dv.rings) {
      if (!T.cols.includes(k) || !dv.rem[k]) continue
      const cx = colLeft(k) + tb.colW / 2 - remDx(tb), cy = rowMid(1) - dsz * 0.36
      out.push(<circle key={`rg${k}`} cx={cx} cy={cy} r={dsz * 0.4} fill="none" stroke={YELLOW} strokeWidth={1.8} opacity={tableFade(T, k)}>{breathe(0.3, 1, "1.4s")}</circle>)
    }
  }
  // the remainder boxes: one for each remainder there can be; lit when it has come up
  if (dv?.boxes) {
    const bx = dv.boxes
    const g = remBoxes(T, tb, bx)
    g.boxes.forEach((b, j) => {
      const lit = bx.lit.includes(j + 1), ring = bx.ring === j + 1
      out.push(
        <rect key={`rb${j}`} x={b.x} y={b.y} width={b.s} height={b.s} rx={6} fill={lit ? CHALK : "none"} fillOpacity={lit ? 0.14 : 0} stroke={ring ? YELLOW : lit ? CHALK : QUIET} strokeOpacity={lit || ring ? 1 : 0.6} strokeWidth={ring ? 2.4 : 1.6}>
          {(ring || bx.pulse) && breathe(0.35, 1, "1.4s")}
        </rect>,
      )
    })
    if (g.zero) out.push(<rect key="rbzero" x={g.zero.x} y={g.zero.y} width={g.zero.s} height={g.zero.s} rx={6} fill="none" stroke={QUIET} strokeWidth={1.6} strokeDasharray="5 4" />)
  }
  if (dv) {
    // the bracket: a line over the number and down its left side; a box over each digit for the answer
    const ry = body + tb.rowH + 1
    out.push(<path key="bus" d={`M ${tb.x + width} ${ry} L ${tb.x - 2} ${ry} Q ${tb.x - 10} ${ry + tb.rowH * 0.5} ${tb.x - 2} ${ry + tb.rowH - 4}`} fill="none" stroke={CHALK} strokeWidth={2.2} strokeLinecap="round" />)
    const ay = rowMid(0) + 4
    const bw = Math.min(tb.colW - 12, L.compact ? 30 : 40), bh = L.compact ? 34 : 44
    for (const k of T.cols) {
      if (k > dv.last) continue
      const active = dv.at === k
      if (!active && dv.ans[k] !== undefined) continue
      const x = colLeft(k) + tb.colW / 2 - bw / 2
      const shake = active ? swayOf(S.time - dv.wrongAt) : 0
      out.push(
        <rect key={`db${k}`} x={x + shake} y={ay - bh / 2} width={bw} height={bh} rx={6} fill="none" stroke={active ? (S.time - dv.wrongAt < 0.7 ? "rgba(240,238,234,0.5)" : YELLOW) : QUIET} strokeOpacity={active ? 1 : 0.35} strokeWidth={active ? 2 : 1.2} strokeDasharray="5 4">
          {active && breathe(0.45, 1, "1.6s")}
        </rect>,
      )
    }
  }
  if (sum) {
    // the rule under the second number, and a box for each digit of the answer
    const ry = body + T.rows.length * tb.rowH + 2
    out.push(<line key="rule" x1={tb.x - tb.signW} y1={ry} x2={tb.x + width} y2={ry} stroke={CHALK} strokeWidth={2} strokeLinecap="round" />)
    const ay = rowMid(T.rows.length) + 4
    const bw = Math.min(tb.colW - 12, L.compact ? 30 : 40), bh = L.compact ? 34 : 44
    for (const k of T.cols) {
      if (k < sum.last) continue
      const active = sum.at === k
      const done = sum.ans[k] !== undefined
      if (!active && done) continue
      const x = colLeft(k) + tb.colW / 2 - bw / 2
      const shake = active ? swayOf(S.time - sum.wrongAt) : 0
      out.push(
        <rect key={`ab${k}`} x={x + shake} y={ay - bh / 2} width={bw} height={bh} rx={6} fill="none" stroke={active ? (S.time - sum.wrongAt < 0.7 ? "rgba(240,238,234,0.5)" : YELLOW) : QUIET} strokeOpacity={active ? 1 : 0.35} strokeWidth={active ? 2 : 1.2} strokeDasharray="5 4">
          {active && breathe(0.45, 1, "1.6s")}
        </rect>,
      )
    }
    // a swapped top digit is struck out
    for (const ks of Object.keys(sum.swapped)) {
      const k = Number(ks)
      if (!T.cols.includes(k)) continue
      const cx = colLeft(k) + tb.colW / 2, cy = rowMid(0)
      out.push(<line key={`st${k}`} x1={cx - dsz * 0.4} y1={cy + dsz * 0.32} x2={cx + dsz * 0.4} y2={cy - dsz * 0.32} stroke={PINK} strokeWidth={2.4} strokeLinecap="round" />)
    }
    // a digit to tap to swap: a ring that breathes
    if (sum.lend !== null && T.cols.includes(sum.lend)) {
      const cx = colLeft(sum.lend) + tb.colW / 2, cy = rowMid(0)
      out.push(<circle key="lend" cx={cx} cy={cy} r={dsz * 0.62} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.25, 1, "1.4s")}</circle>)
    }
    // pieces moving: ten joining into one and going left (a carry), or one going right and breaking into ten (a swap)
    if (sum.fx) {
      const t = (S.time - sum.fx.t0) / 1.4
      if (t < 1) out.push(...fxPieces(sum.fx, t, colLeft(sum.fx.from) + tb.colW / 2, colLeft(sum.fx.to) + tb.colW / 2, sum.fx.kind === "carry" ? ay : rowMid(0), rowMid(0) - dsz * 0.8, Math.min(9, tb.colW / 8)))
    }
  }
  // a digit typed right: a green ring blooms round it as it lands
  const ok = sum?.okAt ?? dv?.okAt
  const okP = ok && S.labD[`A-${ok.k}`]
  if (ok && okP && S.time - ok.t < 0.95) {
    const u = (S.time - ok.t) / 0.95, eo = 1 - (1 - u) * (1 - u)
    out.push(<circle key="ok" cx={okP[0]} cy={okP[1]} r={dsz * (0.42 + 0.5 * eo)} fill="none" stroke={GREEN} strokeWidth={2.4} strokeOpacity={1 - u} style={{ filter: "drop-shadow(0 0 6px rgba(15,238,137,0.6))" }} />)
  }
  return <g opacity={T.vis.v}>{out}</g>
}

/**
 * A sum or a division written as on an exam page: no grid, the points in
 * one straight line. The column being worked glows softly and a short bar
 * waits where its digit goes. A sum's rule is drawn once its numbers are
 * lined up; its answer's point drops straight down once the tenths are
 * written. A division's bracket sits over the number, and its answer's
 * point rises straight up once the ones are written.
 */
function PaperView({ S, D }: { S: Scene; D: Drawn }) {
  const T = S.table!, tb = D.table!
  const G = paperGeom(T, tb)
  const { colLeft, colX, rowY, dotDy, pointX, tw } = G
  const dsz = tb.dsz
  const out: React.ReactNode[] = []
  const sum = T.sum, dv = T.div
  const e = (x: number) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c) }
  const dotR = Math.max(2.6, dsz * 0.085)
  const wrongNow = (at: number) => S.time - at < 0.7
  const shakeOf = (at: number) => swayOf(S.time - at)
  // the column being worked: a soft glow down it
  const glowCol = sum ? sum.at : dv ? (dv.at ?? T.glow) : T.glow
  if (glowCol !== null && glowCol !== undefined && T.cols.includes(glowCol)) {
    const y0 = sum ? rowY(0) - tb.rowH * 0.5 - tb.carryH * 0.75 : rowY(0) - tb.rowH * 0.5
    const y1 = sum ? G.ansY + tb.rowH * 0.5 : rowY(dv ? 1 : T.rows.length - 1) + tb.rowH * 0.5
    const w = Math.min(tb.colW * 0.86, dsz * 1.02)
    out.push(
      <rect key="glow" x={colX(glowCol) - w / 2} y={y0} width={w} height={y1 - y0} rx={Math.min(w / 2, 18)} fill={placeCol(glowCol)} fillOpacity={0.045} stroke={placeCol(glowCol)} strokeOpacity={0.4} strokeWidth={1.4}>
        <animate attributeName="stroke-opacity" values="0.22;0.55;0.22" dur="2.6s" repeatCount="indefinite" />
      </rect>,
    )
  }
  // where the typed digit goes: a short bar that breathes (it greys and sways once, softly, after a wrong one)
  const caret = (k: number, y: number, wrongAt: number) => {
    const w = dsz * 0.62
    const bad = wrongNow(wrongAt)
    out.push(
      <rect key="caret" x={colX(k) - w / 2 + shakeOf(wrongAt)} y={y + dsz * 0.5} width={w} height={3} rx={1.5} fill={bad ? "rgba(240,238,234,0.5)" : YELLOW}>
        {!bad && breathe(0.35, 1, "1.4s")}
      </rect>,
    )
  }
  const hasPlaces = (r: { id: string; digits: Record<number, string> }) => Object.keys(r.digits).some(k => Number(k) >= 1 && !sum?.zeros.includes(`${r.id}:${k}`))
  if (sum) {
    const off = sumOff(T)
    const mv = sum.move
    const lined = !mv || mv.done
    const held = S.drag?.kind === "sumrow"
    const zo = zeroShown(S, sum)
    const fxT = sum.fx ? (S.time - sum.fx.t0) / SWAP_DUR : 2
    // a gap to tap: a dashed place that breathes
    if (sum.gap) {
      const [rid, ks] = sum.gap.split(":")
      const k = Number(ks), i = T.rows.findIndex(r => r.id === rid)
      const s = dsz * 0.92
      if (i >= 0 && T.cols.includes(k)) out.push(<rect key="gap" x={colX(k) - s * 0.4} y={rowY(i) - s * 0.55} width={s * 0.8} height={s * 1.1} rx={7} fill={YELLOW} fillOpacity={0.06} stroke={YELLOW} strokeWidth={1.8} strokeDasharray="5 4">{breathe(0.3, 1, "1.6s")}</rect>)
    }
    // the second number, waiting to be carried: a yellow outline that breathes
    if (mv && !mv.done && !mv.locked && !held) {
      const box = sumRowBox(T, tb)
      if (box) out.push(<rect key="mv" x={box.x0 - 8} y={box.y0 - 4} width={box.x1 - box.x0 + 16} height={box.y1 - box.y0 + 8} rx={12} fill={YELLOW} fillOpacity={0.04} stroke={YELLOW} strokeWidth={1.8}>{breathe(0.2, 0.85, "2s")}</rect>)
    }
    // the points: each number's, in one straight line once lined up
    const snapped = (held && off[0] === 0 && off[1] === 0) || (!!mv && mv.done && S.time - mv.doneT < 1.6)
    if (pointX !== null) {
      T.rows.forEach((r, i) => {
        const o = hasPlaces(r) ? 1 : sum.zeros.some(z => z.startsWith(`${r.id}:`)) ? zo : 0
        if (o <= 0) return
        const cx = pointX + (i === 1 ? off[0] : 0), cy = rowY(i) + dotDy + (i === 1 ? off[1] : 0)
        if (snapped) out.push(<circle key={`pth${i}`} cx={cx} cy={cy} r={dotR * 3.2} fill={GREEN} opacity={0.22} />)
        // the points named in Show me how breathe in yellow
        else if (T.pulse.includes("pt")) out.push(<circle key={`ptp${i}`} cx={cx} cy={cy} r={dotR * 3.4} fill={YELLOW} opacity={0.3}>{breathe(0.1, 0.45, "1.4s")}</circle>)
        out.push(<circle key={`pt${i}`} cx={cx} cy={cy} r={dotR} fill={snapped ? GREEN : CHALK} opacity={o} />)
      })
      // the answer's point drops straight down once the tenths are written
      if (sum.ptT !== null) {
        const u = e((S.time - sum.ptT) / 0.8)
        const y = rowY(1) + dotDy + (G.ansY - rowY(1)) * u
        out.push(<circle key="ptA" cx={pointX} cy={y} r={dotR} fill={CHALK} />)
      }
    }
    if (lined) {
      // the rule, drawn from the left once the numbers are lined up
      const x0 = tb.x - tb.signW * 0.95, x1 = tb.x + tw + dsz * 0.12
      const u = mv ? e((S.time - mv.doneT - 0.2) / 0.7) : 1
      if (u > 0) out.push(<line key="rule" x1={x0} y1={G.ruleY} x2={x0 + (x1 - x0) * u} y2={G.ruleY} stroke={CHALK} strokeWidth={2.2} strokeLinecap="round" />)
    }
    if (sum.at !== null && S.input) caret(sum.at, G.ansY, sum.wrongAt)
    // a digit borrowed from is crossed out (with the small 1 in front of it, if it had one)
    for (const ks of Object.keys(sum.swapped)) {
      const k = Number(ks)
      if (!T.cols.includes(k)) continue
      const u = sum.fx?.kind === "swap" && sum.fx.from === k && fxT < 1 ? fxPart(fxT, 0, 0.2) : 1
      const lx = colX(k) - dsz * (sum.got1[k] === "base" ? 0.62 : 0.34), rx = colX(k) + dsz * 0.34
      const cy = rowY(0)
      out.push(<line key={`st${k}`} x1={lx} y1={cy + dsz * 0.3} x2={lx + (rx - lx) * u} y2={cy + dsz * 0.3 - dsz * 0.6 * u} stroke={CHALK} strokeOpacity={0.8} strokeWidth={2} strokeLinecap="round" />)
    }
    // the digit to borrow from: a ring that breathes
    if (sum.lend !== null && T.cols.includes(sum.lend)) out.push(<circle key="lend" cx={colX(sum.lend)} cy={rowY(0)} r={dsz * 0.6} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.25, 1, "1.4s")}</circle>)
  }
  if (dv) {
    // the bracket: a line over the number, and down its left side
    const ry = G.body + tb.rowH + 1
    const x0 = tb.x - dsz * 0.12, x1 = tb.x + tw + (T.dots?.length ? dsz * 0.95 : dsz * 0.12)
    out.push(<path key="bus" d={`M ${x1} ${ry} L ${x0} ${ry} Q ${x0 - dsz * 0.24} ${ry + tb.rowH * 0.5} ${x0} ${ry + tb.rowH * 0.92}`} fill="none" stroke={CHALK} strokeWidth={2.2} strokeLinecap="round" />)
    if (pointX !== null && T.cols.includes(1)) {
      const fade = tableFade(T, 0)
      out.push(<circle key="ptN" cx={pointX} cy={rowY(1) + dotDy} r={dotR} fill={CHALK} opacity={fade} />)
      // the answer's point rises straight up once the ones are written
      if (dv.ptT !== null) {
        const u = e((S.time - dv.ptT) / 0.8)
        const y = rowY(1) + dotDy + (rowY(0) + tb.rowH * 0.04 - rowY(1)) * u
        out.push(<circle key="ptD" cx={pointX} cy={y} r={dotR} fill={CHALK} />)
      }
    }
    if (dv.at !== null && S.input) caret(dv.at, rowY(0) + tb.rowH * 0.04, dv.wrongAt)
    // a remainder that has come back is ringed
    for (const k of dv.rings ?? []) {
      if (!T.cols.includes(k) || !dv.rem[k]) continue
      out.push(<circle key={`rg${k}`} cx={colX(k) - remDx(tb)} cy={rowY(1) - dsz * 0.33} r={dsz * 0.3} fill="none" stroke={YELLOW} strokeWidth={1.8} opacity={tableFade(T, k)}>{breathe(0.3, 1, "1.4s")}</circle>)
    }
    if (dv.boxes) {
      const bx = dv.boxes
      const g = remBoxes(T, tb, bx)
      g.boxes.forEach((b, j) => {
        const lit = bx.lit.includes(j + 1), ring = bx.ring === j + 1
        out.push(<rect key={`rb${j}`} x={b.x} y={b.y} width={b.s} height={b.s} rx={6} fill={lit ? CHALK : "none"} fillOpacity={lit ? 0.14 : 0} stroke={ring ? YELLOW : lit ? CHALK : QUIET} strokeOpacity={lit || ring ? 1 : 0.6} strokeWidth={ring ? 2.4 : 1.6}>{(ring || bx.pulse) && breathe(0.35, 1, "1.4s")}</rect>)
      })
      if (g.zero) out.push(<rect key="rbzero" x={g.zero.x} y={g.zero.y} width={g.zero.s} height={g.zero.s} rx={6} fill="none" stroke={QUIET} strokeWidth={1.6} strokeDasharray="5 4" />)
    }
  }
  // numbers written one under another: each one's point
  if (!sum && !dv && pointX !== null) {
    T.rows.forEach((r, i) => { if (hasPlaces(r)) out.push(<circle key={`pt${i}`} cx={pointX} cy={rowY(i) + dotDy} r={dotR} fill={CHALK} />) })
  }
  void colLeft
  return <g opacity={T.vis.v}>{out}</g>
}

/**
 * Ten small pieces of one place and the one piece of the next place they
 * make. A carry: ten gather into one under the column, which then rises
 * and moves left to the carry's place. A swap: one leaves the column on the
 * left, moves right, and breaks into ten.
 */
function fxPieces(fx: { from: number; to: number; kind: "carry" | "swap" }, t: number, xFrom: number, xTo: number, yFrom: number, yTop: number, s: number): React.ReactNode[] {
  const out: React.ReactNode[] = []
  const e = (x: number) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c) }
  const small = fx.kind === "carry" ? placeCol(fx.from) : placeCol(fx.to)
  const big = fx.kind === "carry" ? placeCol(fx.to) : placeCol(fx.from)
  // the ten, in two rows of five, gathered (g = 1) into one strip
  const ten = (cx: number, cy: number, g: number, op: number, key: string) => {
    for (let i = 0; i < 10; i++) {
      const col = i % 5, rw = Math.floor(i / 5)
      const spreadX = (col - 2) * s * 1.35, spreadY = (rw - 0.5) * s * 1.35
      const packX = 0, packY = (i - 4.5) * s * 0.42
      const x = cx + spreadX * (1 - g) + packX * g, y = cy + spreadY * (1 - g) + packY * g
      out.push(<rect key={`${key}${i}`} x={x - s / 2} y={y - s / 2} width={s} height={s * (1 - 0.55 * g)} fill={small} opacity={op} rx={1.5} />)
    }
  }
  const one = (cx: number, cy: number, op: number, key: string) => out.push(<rect key={key} x={cx - s * 0.55} y={cy - s * 2.2} width={s * 1.1} height={s * 4.4} rx={2} fill={big} opacity={op} />)
  if (fx.kind === "carry") {
    if (t < 0.45) ten(xFrom, yFrom - s * 3, e(t / 0.45), 1, "fxc")
    else {
      const u = e((t - 0.45) / 0.55)
      one(xFrom + (xTo - xFrom) * u, yFrom - s * 3 + (yTop - (yFrom - s * 3)) * u - Math.sin(u * Math.PI) * s * 4, 1 - 0.6 * u, "fxc-one")
    }
  } else {
    if (t < 0.55) {
      const u = e(t / 0.55)
      one(xFrom + (xTo - xFrom) * u, yFrom - s * 4 - Math.sin(u * Math.PI) * s * 3, 1, "fxs-one")
    } else ten(xTo, yFrom - s * 4, 1 - e((t - 0.55) / 0.45), 1 - e((t - 0.85) / 0.15), "fxs")
  }
  return out
}

/** What can be dragged: yellow, with a breathing ring (still while it is held). */
function Handles({ S, D }: { S: Scene; D: Drawn }) {
  const out: React.ReactNode[] = []
  for (const l of S.lines) {
    if (l.vis.t < 0.5) continue
    for (const p of l.pts) {
      if (!p.drag) continue
      const held = S.drag?.kind === "pt" && S.drag.line === l.id && S.drag.pt === p.id
      const [x, y] = ptScreen(S, D, l, p)
      out.push(
        <g key={`${l.id}-${p.id}`}>
          {!held && <circle cx={x} cy={y} r={12} fill="none" stroke={YELLOW} strokeWidth={1.6}><animate attributeName="r" values="7;20;7" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" /></circle>}
          <circle cx={x} cy={y} r={held ? 9.5 : 7.5} fill={YELLOW} filter="url(#dc-soft)" />
        </g>,
      )
    }
  }
  // a rectangle's corner
  for (const b of S.blocks) {
    if (!b.rect?.drag || b.vis.t < 0.5) continue
    const c0 = rectCorner(S, D, b)
    if (!c0) continue
    const held = S.drag?.kind === "corner" && S.drag.id === b.id
    out.push(
      <g key={`rc${b.id}`}>
        {!held && <circle cx={c0[0]} cy={c0[1]} r={12} fill="none" stroke={YELLOW} strokeWidth={1.6}><animate attributeName="r" values="7;20;7" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" /></circle>}
        <circle cx={c0[0]} cy={c0[1]} r={held ? 9.5 : 7.5} fill={YELLOW} filter="url(#dc-soft)" />
      </g>,
    )
  }
  // a row of digits to slide: a yellow band round it that breathes
  const sl = S.table?.slide, tbl = D.table
  if (sl && tbl && S.table && S.drag?.kind !== "row") {
    const T0 = S.table
    const idx = sl.rows.map(id => T0.rows.findIndex(r => r.id === id)).filter(i => i >= 0)
    if (idx.length) {
      const y = tbl.y + tbl.headH + tbl.carryH + Math.min(...idx) * tbl.rowH
      const hh = (Math.max(...idx) - Math.min(...idx) + 1) * tbl.rowH
      const wdt = T0.cols.length * tbl.colW + tbl.pointW
      out.push(<rect key="slide" x={tbl.x - 6} y={y + 3} width={wdt + 12} height={hh - 6} rx={10} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.15, 0.8, "2s")}</rect>)
    }
  }
  // blocks to drag over: a faint yellow outline that breathes
  for (const b of S.blocks) {
    if ((!b.drag && !b.dragTo) || b.vis.t < 0.5 || S.drag?.kind === "fill" || S.drag?.kind === "move") continue
    for (const [i, r] of wholeRects(S, D, b).entries()) {
      out.push(<rect key={`bd${b.id}${i}`} x={r.x0 - 5} y={r.y0 - 5} width={r.x1 - r.x0 + 10} height={r.y1 - r.y0 + 10} rx={6} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.15, 0.75, "2s")}</rect>)
    }
  }
  return <>{out}</>
}

const place = (p: Vec): React.CSSProperties => ({ transform: `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -50%)` })

/** A piece of the working carried by the finger. */
function Carried({ S }: { S: Scene }) {
  const d = S.drag
  if (!d || d.kind !== "atom") return null
  const a = S.eq.atoms[d.id]
  if (!a || a.node.k !== "a") return null
  const tex = S.dragTex[d.id] ?? a.node.tex
  return <div className={`${styles.label} pl-eq-grab`} style={{ ...place(d.p), color: a.node.col ?? CHALK, fontSize: S.eq.drawn * 1.08, zIndex: 7 }}><Tex tex={tex} /></div>
}

function Labels({ S }: { S: Scene }) {
  return (
    <>
      {S.labs.map(l => {
        const p = S.labD[l.key] ?? l.at
        // a new one fades in as it settles into place
        const born = S.labBorn[l.key] ?? S.time
        const op = l.op * (l.fade ? clamp((S.time - born) / l.fade, 0, 1) : 1)
        if (op < 0.01) return null
        return (
          <div key={l.key} data-k={l.key} className={`${styles.label} ${l.pulse ? styles.pulse : ""}`} style={{ ...place(p), color: l.col, fontSize: l.size, opacity: op, ...(l.words ? { fontWeight: 500, letterSpacing: "0.01em" } : {}) }}>
            {l.words ? <span>{l.tex}</span> : <Tex tex={l.tex} />}
          </div>
        )
      })}
    </>
  )
}
