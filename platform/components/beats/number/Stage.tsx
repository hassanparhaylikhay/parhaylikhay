"use client"

import { ChevronDown } from "lucide-react"
import styles from "../beats.module.css"
import { Tex, Phrase } from "../Tex"
import EquationView from "../EquationView"
import GraphView from "./GraphView"
import MovesView from "./MovesView"
import LensView from "./LensView"
import FigView from "./FigView"
import GeoView from "./GeoView"
import DTableView from "./DTableView"
import PeopleView from "./PeopleView"
import PieView from "./PieView"
import { eqCentre, eqSeen, measure } from "../equation"
import type { Vec } from "../geometry"
import {
  type Scene, type Layout, type NRegion, type FBox, CHALK, YELLOW, GREEN, QUIET, BLUE, PINK, GRID, BG, clamp,
  drawnBox, tilesGeom, tilesHandle, gridGeom, treesGeom, vennGeom, hopsGeom, barsGeom, segDrawn, areaGeom, dotsGeom, cubesGeom, ptableGeom, listsGeom,
  squaresGeom, ladderGeom, stripGeom, nestGeom, xgridGeom, NEST_COL, rodsGeom, rectGeom, mbarGeom, mrowDrawn, roundUnit, yearsGeom, yColDrawn, dlineGeom, setsGeom, setItemPlaces, pickAt,
  scaleGeom, tblGeom, packsGeom, dcolGeom, smooth, GONE, atilesGeom, tileSize, tileShow, tileNum, pullEnd, TILE_OUT, type ATile, aboxGeom, ilineGeom, fmachGeom, fmPlace, fmHalf, curveGeom, curveY, seqGeom, type IRay, plainOf,
} from "./scene"
import { piecesBox } from "./openboard"

/**
 * Draws the number board. Pure: everything comes from the scene. Shapes are
 * SVG; every number is KaTeX laid over them.
 */
export default function Stage({ S, L }: { S: Scene; L: Layout }) {
  if (!S.w || !S.h) return null
  const op = S.vis.board.v
  return (
    <>
      <svg className={styles.svg} viewBox={`0 0 ${S.w} ${S.h}`} width={S.w} height={S.h} aria-hidden>
        <defs>
          <filter id="nb-soft" filterUnits="userSpaceOnUse" x={0} y={0} width={S.w} height={S.h}>
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g opacity={op} data-pictures="">
          <TilesView S={S} L={L} />
          <GridView S={S} L={L} />
          <TreesView S={S} L={L} />
          <VennView S={S} L={L} />
          <HopsView S={S} L={L} />
          <BarsView S={S} L={L} />
          <AreaView S={S} L={L} />
          <DotsView S={S} L={L} />
          <CubesView S={S} L={L} />
          <PTableView S={S} L={L} />
          <ListsView S={S} L={L} />
          <SquaresView S={S} L={L} />
          <LadderView S={S} L={L} />
          <StripView S={S} L={L} />
          <NestView S={S} L={L} />
          <XGridView S={S} L={L} />
          <RodsView S={S} L={L} />
          <RectView S={S} L={L} />
          <MBarView S={S} L={L} />
          <YearsView S={S} L={L} />
          <DLineView S={S} L={L} />
          <SetsView S={S} L={L} />
          <ScaleView S={S} L={L} />
          <TblView S={S} L={L} />
          <PacksView S={S} L={L} />
          <DColView S={S} L={L} />
          <ATilesView S={S} L={L} />
          <ABoxView S={S} L={L} />
          <ILineView S={S} L={L} />
          <FMachView S={S} L={L} />
          <CurveView S={S} L={L} />
          <GraphView S={S} L={L} />
          <MovesView S={S} L={L} />
          <FigView S={S} L={L} />
          <GeoView S={S} L={L} />
          <DTableView S={S} L={L} />
          <PieView S={S} L={L} />
          <PeopleView S={S} L={L} />
          <LensView S={S} L={L} />
          <SeqView S={S} L={L} />
        </g>
      </svg>
      <Labels S={S} />
      <StepsCard S={S} L={L} />
      <QuestionCard S={S} L={L} />
      <Links S={S} />
      <Boxes S={S} />
      <OverWorking S={S} />
      <EquationView B={S.eq} time={S.time} opacity={S.vis.eq.v} />
      <PageArrows S={S} />
      <Carried S={S} />
      {S.walkTex ? <div key={S.walkTex} className={`${styles.line} ${styles.walkLine}`} style={{ top: L.lineY - L.lineSize * 0.85, height: L.lineSize * 1.7, ["--line-size" as string]: `${L.lineSize}px`, ...(L.col ? { left: L.col[0], right: "auto", width: L.col[1] - L.col[0] } : {}) }}><Tex tex={S.walkTex} /></div> : null}
    </>
  )
}

const AXIS = "#888780"
const breathe = (lo: number, hi: number, dur = "1.8s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />

/** A ring drawn like a pen round a number: it starts a little to the left of the top and goes round once and a bit, over half a second. */
function PenRing({ c, r, t0, now, col = YELLOW, w = 2.2, k }: { c: Vec; r: number; t0: number; now: number; col?: string; w?: number; k: string }) {
  const e = clamp((now - t0) / 0.5, 0, 1)
  if (e <= 0) return null
  const ee = 1 - (1 - e) * (1 - e)
  const a0 = -Math.PI * 0.62, sweep = Math.PI * 2.08 * ee
  const pts: string[] = []
  const n = Math.max(2, Math.ceil(56 * ee))
  for (let i = 0; i <= n; i++) {
    const a = a0 + (sweep * i) / n
    // a hand-drawn ring is a little wider than tall, and does not quite close on itself
    const rr = r * (1 + 0.04 * Math.sin(a * 2))
    pts.push(`${(c[0] + rr * 1.06 * Math.cos(a)).toFixed(1)},${(c[1] + rr * Math.sin(a)).toFixed(1)}`)
  }
  return <polyline key={k} points={pts.join(" ")} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
}

/** A line drawn like a pen from a to b, `e` of the way. */
const penLine = (a: Vec, b: Vec, e: number, col: string, w: number, k: string, o = 1) =>
  e <= 0 ? null : <line key={k} x1={a[0]} y1={a[1]} x2={a[0] + (b[0] - a[0]) * e} y2={a[1] + (b[1] - a[1]) * e} stroke={col} strokeWidth={w} strokeLinecap="round" opacity={o} />

/** A yellow handle with a breathing ring (the ring stops while it is held). */
const handle = (p: Vec, held: boolean, k: string) => (
  <g key={k}>
    {!held && <circle cx={p[0]} cy={p[1]} r={12} fill="none" stroke={YELLOW} strokeWidth={1.6}><animate attributeName="r" values="7;20;7" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.8;0;0.8" dur="2s" repeatCount="indefinite" /></circle>}
    <circle cx={p[0]} cy={p[1]} r={held ? 9.5 : 7.5} fill={YELLOW} filter="url(#nb-soft)" />
  </g>
)

function TilesView({ S, L }: { S: Scene; L: Layout }) {
  const T = S.tiles
  if (!T || T.vis.v < 0.01) return null
  const g = tilesGeom(S, T, drawnBox(S, L, "tiles"))
  const per = Math.floor(T.n / Math.max(1, T.rows)), full = per * T.rows
  const left = g.cx - (per * g.s) / 2
  const rc: Vec = [g.cx, g.top + (T.rows * g.s) / 2]
  const flash = S.flashGood > 0 && S.touched === "tiles"
  const pad = Math.max(1.5, g.s * 0.06), rx = Math.min(5, g.s * 0.14)
  const out: React.ReactNode[] = []
  out.push(<rect key="edge" x={left - 5} y={g.top - 5} width={per * g.s + 10} height={T.rows * g.s + 10} rx={8} fill="none" stroke={flash ? GREEN : CHALK} strokeWidth={2} opacity={T.edge.v * 0.85} />)
  for (let i = 0; i < T.n; i++) {
    const p = T.atD[i]
    if (!p) continue
    const over = i >= full
    const col = over ? PINK : T.tint?.[i] ?? T.col
    // squares come one after another, each growing in from its middle
    const e = clamp((S.time - T.appear - i * Math.min(0.07, 2.6 / T.n)) / 0.3, 0, 1)
    if (e <= 0) continue
    const sh = (1 - e) * (g.s / 2 - pad)
    out.push(<rect key={`s${i}`} x={p[0] + pad + sh} y={p[1] + pad + sh} width={g.s - pad * 2 - sh * 2} height={g.s - pad * 2 - sh * 2} rx={rx} fill={col} fillOpacity={over ? 0.14 : 0.2} stroke={col} strokeOpacity={0.85} strokeWidth={1.5} opacity={e} />)
  }
  T.blocks.forEach((b, i) => {
    const e = b.t0 === undefined ? 1 : clamp((S.time - b.t0) / 0.6, 0, 1)
    if (e <= 0) return
    out.push(<rect key={`blk${i}`} x={left + b.c0 * g.s - 2} y={g.top + b.r0 * g.s - 2} width={(b.c1 - b.c0) * g.s + 4} height={(b.r1 - b.r0) * g.s + 4} rx={6} fill="none" stroke={b.col} strokeWidth={2.4} opacity={e}>{b.pulse ? breathe(0.4, 1, "1.6s") : null}</rect>)
  })
  if (T.rowLit !== null && T.rowLit < T.rows) out.push(<rect key="rowlit" x={left - 4} y={g.top + T.rowLit * g.s - 3} width={per * g.s + 8} height={g.s + 6} rx={7} fill={YELLOW} fillOpacity={0.05} stroke={YELLOW} strokeWidth={2}>{breathe(0.35, 1, "1.6s")}</rect>)
  const turned = <g key="turn" transform={`rotate(${(T.turn.v * 90).toFixed(2)} ${rc[0].toFixed(1)} ${rc[1].toFixed(1)})`}>{out}</g>
  const held = S.drag?.kind === "tiles"
  return (
    <g opacity={T.vis.v}>
      {turned}
      {T.drag && handle(tilesHandle(T, g), held, "h")}
    </g>
  )
}

function GridView({ S, L }: { S: Scene; L: Layout }) {
  const G = S.grid
  if (!G || G.vis.v < 0.01) return null
  const g = gridGeom(S, G, drawnBox(S, L, "grid"))
  const out: React.ReactNode[] = []
  const n = G.to - G.from + 1
  const lastRow = n - (g.rows - 1) * G.cols
  // the grid's lines, grey, as on squared paper
  for (let i = 0; i <= G.cols; i++) {
    const yb = g.y0 + (i <= lastRow ? g.rows : g.rows - 1) * g.cell
    out.push(<line key={`gv${i}`} x1={g.x0 + i * g.cell} y1={g.y0} x2={g.x0 + i * g.cell} y2={yb} stroke={GRID} strokeWidth={1} />)
  }
  for (let j = 0; j <= g.rows; j++) {
    const xr = g.x0 + (j < g.rows ? G.cols : lastRow) * g.cell
    out.push(<line key={`gh${j}`} x1={g.x0} y1={g.y0 + j * g.cell} x2={xr} y2={g.y0 + j * g.cell} stroke={GRID} strokeWidth={1} />)
  }
  for (const v of G.pulse) {
    const [x, y] = g.at(v)
    out.push(<rect key={`gp${v}`} x={x - g.cell / 2 + 3} y={y - g.cell / 2 + 3} width={g.cell - 6} height={g.cell - 6} rx={6} fill={YELLOW} fillOpacity={0.05} stroke={YELLOW} strokeWidth={1.8}>{breathe(0.2, 0.85, "2s")}</rect>)
  }
  for (const [vs, col] of Object.entries(G.lit)) {
    const [x, y] = g.at(Number(vs))
    out.push(<rect key={`gl${vs}`} x={x - g.cell / 2 + 3} y={y - g.cell / 2 + 3} width={g.cell - 6} height={g.cell - 6} rx={6} fill={col} fillOpacity={0.12} stroke={col} strokeWidth={1.8} />)
  }
  for (const [vs, t0] of Object.entries(G.cross)) {
    const e = clamp((S.time - t0) / 0.32, 0, 1)
    const [x, y] = g.at(Number(vs))
    const d = g.cell * 0.3
    out.push(penLine([x - d, y + d], [x + d, y - d], e, QUIET, 1.8, `gx${vs}`))
  }
  for (const [vs, t0] of Object.entries(G.ring)) out.push(<PenRing key={`gr${vs}`} k={`gr${vs}`} c={g.at(Number(vs))} r={g.cell * 0.36} t0={t0} now={S.time} />)
  return <g opacity={G.vis.v}>{out}</g>
}

function TreesView({ S, L }: { S: Scene; L: Layout }) {
  const T = S.trees
  if (!T || T.vis.v < 0.01) return null
  const g = treesGeom(S, T, drawnBox(S, L, "trees"))
  const at = (id: string): Vec => S.labD[`n-${id}`] ?? g.pos[id]
  const ringR = (v: number) => Math.max(g.size * 0.78, String(v).length * g.size * 0.3 + g.size * 0.42)
  const out: React.ReactNode[] = []
  for (const nd of Object.values(T.nodes)) {
    if (!nd.kids) continue
    const p = at(nd.id)
    for (const kid of nd.kids) {
      const kn = T.nodes[kid]
      const q = at(kid)
      const e = clamp((S.time - kn.born) / 0.5, 0, 1)
      const ee = 1 - (1 - e) * (1 - e)
      // from just under the number to just over the one it splits into
      const a: Vec = [p[0] + (q[0] - p[0]) * 0.16, p[1] + g.size * 0.62]
      const b: Vec = [q[0] - (q[0] - p[0]) * 0.12, q[1] - g.size * 0.66]
      out.push(penLine(a, b, ee, CHALK, 2, `br-${kid}`, 0.8))
    }
  }
  for (const nd of Object.values(T.nodes)) {
    const p = at(nd.id)
    if (T.sel === nd.id) out.push(<circle key={`sel-${nd.id}`} cx={p[0]} cy={p[1]} r={ringR(nd.v) + 2} fill={YELLOW} fillOpacity={0.06} stroke={YELLOW} strokeWidth={2}>{breathe(0.35, 1, "1.6s")}</circle>)
    else if (T.tap && !nd.kids && nd.ring === undefined && S.time - nd.born > 0.9) out.push(<circle key={`tap-${nd.id}`} cx={p[0]} cy={p[1]} r={ringR(nd.v)} fill="none" stroke={YELLOW} strokeWidth={1.4} strokeDasharray="3 5">{breathe(0.15, 0.55, "2.2s")}</circle>)
    if (nd.ring !== undefined) out.push(<PenRing key={`ring-${nd.id}`} k={`ring-${nd.id}`} c={p} r={ringR(nd.v)} t0={nd.ring} now={S.time} />)
  }
  return <g opacity={T.vis.v}>{out}</g>
}

function VennView({ S, L }: { S: Scene; L: Layout }) {
  const V = S.venn
  if (!V || V.vis.v < 0.01) return null
  const g = vennGeom(S, V, drawnBox(S, L, "venn"))
  const lit = new Set(V.lit)
  const out: React.ReactNode[] = []
  out.push(
    <defs key="d">
      <clipPath id="nb-vA"><circle cx={g.A[0]} cy={g.A[1]} r={g.R} /></clipPath>
    </defs>,
  )
  out.push(<circle key="fa" cx={g.A[0]} cy={g.A[1]} r={g.R} fill={BLUE} fillOpacity={lit.has("A") ? 0.09 : 0.035}>{lit.has("A") && breathe(0.5, 1, "1.8s")}</circle>)
  out.push(<circle key="fb" cx={g.B[0]} cy={g.B[1]} r={g.R} fill={PINK} fillOpacity={lit.has("B") ? 0.07 : 0.03}>{lit.has("B") && breathe(0.5, 1, "1.8s")}</circle>)
  if (lit.has("M")) out.push(<circle key="fm" cx={g.B[0]} cy={g.B[1]} r={g.R} fill={YELLOW} fillOpacity={0.09} clipPath="url(#nb-vA)">{breathe(0.4, 1, "1.6s")}</circle>)
  out.push(<circle key="ea" cx={g.A[0]} cy={g.A[1]} r={g.R} fill="none" stroke={BLUE} strokeWidth={2.2} />)
  out.push(<circle key="eb" cx={g.B[0]} cy={g.B[1]} r={g.R} fill="none" stroke={PINK} strokeWidth={2.2} />)
  // pieces still to be carried breathe softly
  if (V.drag && S.drag?.kind !== "venn") {
    for (const it of V.items) {
      if (it.gone !== undefined || it.at === "M" || !it.pulse) continue
      const p = S.labD[`vi-${it.id}`] ?? g.at[it.id]
      if (p) out.push(<circle key={`vh-${it.id}`} cx={p[0]} cy={p[1]} r={g.size * (it.tex.length > 1 ? 0.78 : 0.62)} fill="none" stroke={YELLOW} strokeWidth={1.5}>{breathe(0.15, 0.75, "2s")}</circle>)
    }
  }
  return <g opacity={V.vis.v}>{out}</g>
}

function HopsView({ S, L }: { S: Scene; L: Layout }) {
  const H = S.hops
  if (!H || H.vis.v < 0.01) return null
  const g = hopsGeom(S, H, drawnBox(S, L, "hops"))
  const out: React.ReactNode[] = []
  H.lines.forEach((l, i) => {
    const y = g.y(i)
    const X = (v: number) => g.X(l, v)
    out.push(<line key={`ax${l.id}`} x1={g.x0 - 6} y1={y} x2={g.x1 + 6} y2={y} stroke={CHALK} strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" />)
    const unit = ((g.x1 - g.x0) / (l.b - l.a)) * l.tick
    const nTicks = Math.round((l.b - l.a) / l.tick)
    for (let t = 0; t <= nTicks; t++) {
      const v = l.a + t * l.tick
      const r = (v - l.a) / l.every
      const big = Math.abs(r - Math.round(r)) < 1e-9 || !!l.nums?.some(u => Math.abs(u - v) < 1e-9)
      if (!big && unit < 7) continue
      const hh = big ? 12 : 7
      out.push(<line key={`tk${l.id}${t}`} x1={X(v)} y1={y - hh / 2} x2={X(v)} y2={y + hh / 2} stroke={big ? CHALK : QUIET} strokeOpacity={big ? 0.7 : 0.6} strokeWidth={big ? 1.8 : 1.2} />)
    }
    // a stretch of the line lit, drawn in from its left end; an open end is a ring, a closed one a dot
    if (l.band) {
      const e = clamp((S.time - l.band.t0) / 0.8, 0, 1)
      const xa = X(l.band.from), xb = xa + (X(l.band.to) - xa) * e
      if (e > 0) {
        out.push(<line key={`bd${l.id}`} x1={xa} y1={y} x2={xb} y2={y} stroke={l.band.col} strokeOpacity={0.85} strokeWidth={7} strokeLinecap="butt" />)
        out.push(<circle key={`bda${l.id}`} cx={xa} cy={y} r={6.5} fill={l.band.col} />)
        if (e >= 1) out.push(<circle key={`bdb${l.id}`} cx={X(l.band.to)} cy={y} r={6.5} fill={l.band.open ? BG : l.band.col} stroke={l.band.col} strokeWidth={2.4} />)
      }
    }
    // more runs of hops: forward above the line, back below it, one hop at a time
    l.runs.forEach((r, k) => {
      const m = Math.ceil(r.nD - 0.01)
      for (let j = 0; j < m; j++) {
        const part = clamp(r.nD - j, 0, 1)
        const xa = X(r.from + j * r.hop), xb = X(r.from + (j + 1) * r.hop)
        const up = r.hop > 0 ? -1 : 1
        const hgt = Math.min(26, Math.abs(xb - xa) * 0.5)
        const pts: string[] = []
        for (let s = 0; s <= 20 * part; s++) { const t = s / 20; pts.push(`${(xa + (xb - xa) * t).toFixed(1)},${(y + up * (3 + Math.sin(t * Math.PI) * hgt)).toFixed(1)}`) }
        if (pts.length > 1) out.push(<polyline key={`rn${l.id}${k}-${j}`} points={pts.join(" ")} fill="none" stroke={r.col} strokeWidth={2.2} strokeLinecap="round" />)
        if (part >= 1) out.push(<circle key={`rd${l.id}${k}-${j}`} cx={xb} cy={y} r={4} fill={r.col} />)
      }
    })
    const n = Math.ceil(l.nD - 0.01)
    for (let j = 0; j < n; j++) {
      const part = clamp(l.nD - j, 0, 1)
      const x0 = X(l.from + j * l.hop), x1 = X(l.from + (j + 1) * l.hop)
      const hgt = Math.min(34, (x1 - x0) * 0.5)
      const pts: string[] = []
      for (let s = 0; s <= 24 * part; s++) { const t = s / 24; pts.push(`${(x0 + (x1 - x0) * t).toFixed(1)},${(y - 3 - Math.sin(t * Math.PI) * hgt).toFixed(1)}`) }
      if (pts.length > 1) out.push(<polyline key={`hp${l.id}${j}`} points={pts.join(" ")} fill="none" stroke={l.col} strokeWidth={2.2} strokeLinecap="round" />)
      if (part >= 1) out.push(<circle key={`ld${l.id}${j}`} cx={x1} cy={y} r={5} fill={l.col} />)
    }
    for (const v of l.marks) out.push(<circle key={`mk${l.id}${v}`} cx={X(v)} cy={y} r={6} fill={l.col} />)
    l.pts.forEach((pt, j) => {
      const e = pt.t0 === undefined ? 1 : clamp((S.time - pt.t0) / 0.5, 0, 1)
      if (e > 0) out.push(<circle key={`pt${l.id}${j}`} cx={X(pt.v)} cy={y} r={5.5 * e} fill={pt.col ?? l.col} />)
    })
    // the probe: every value it has passed that rounds to its number is painted on the line; the others stay bare
    if (l.probe) {
      const P = l.probe
      const half = ((g.x1 - g.x0) / (l.b - l.a)) * P.step * 0.5
      for (const v of P.seen) {
        if (Math.abs(roundUnit(v, P.unit) - P.to) > 1e-9) continue
        // the lengths from v up to the next step all round the way v does
        out.push(<line key={`ps${l.id}${v}`} x1={X(v) - 0.4} y1={y} x2={X(v) + 2 * half + 0.4} y2={y} stroke={BLUE} strokeOpacity={0.85} strokeWidth={7} />)
      }
      const at: Vec = [X(P.v), y]
      const held = S.drag?.kind === "probe" && S.drag.line === l.id
      // the rope: from off the left of the line to the point, a little above it
      if (P.rope) {
        const ry = y - 16, xa = g.x0 - 14
        out.push(<line key={`rp${l.id}`} x1={xa} y1={ry} x2={at[0]} y2={ry} stroke={CHALK} strokeOpacity={0.9} strokeWidth={6} strokeLinecap="round" />)
        out.push(<line key={`rq${l.id}`} x1={xa} y1={ry} x2={at[0]} y2={ry} stroke={BG} strokeOpacity={0.55} strokeWidth={6} strokeDasharray="2 7" />)
        out.push(<line key={`rt${l.id}`} x1={at[0]} y1={ry} x2={at[0]} y2={y} stroke={CHALK} strokeOpacity={0.5} strokeWidth={1.2} strokeDasharray="3 3" />)
      }
      if (!P.rope && !P.quiet) out.push(<line key={`pst${l.id}`} x1={at[0]} y1={y - 22} x2={at[0]} y2={y - 6} stroke={YELLOW} strokeOpacity={0.6} strokeWidth={1.4} />)
      if (!P.quiet || P.drag) out.push(P.drag ? handle(at, held, `ph${l.id}`) : <circle key={`ph${l.id}`} cx={at[0]} cy={at[1]} r={7.5} fill={YELLOW} />)
    }
  })
  // where two lines land together: a yellow line joins them
  if (H.lines.length >= 2) {
    for (const j of H.joins) {
      const e = clamp((S.time - j.t0) / 0.6, 0, 1)
      if (e <= 0) continue
      const x = g.X(H.lines[0], j.v)
      const ya = g.y(0) + 4, yb = g.y(H.lines.length - 1) - 4
      out.push(<line key={`jn${j.v}`} x1={x} y1={ya} x2={x} y2={ya + (yb - ya) * e} stroke={YELLOW} strokeWidth={2} strokeDasharray="5 5" />)
      if (e >= 1) for (let i = 0; i < H.lines.length; i++) out.push(<circle key={`jr${j.v}-${i}`} cx={x} cy={g.y(i)} r={10} fill="none" stroke={YELLOW} strokeWidth={2} />)
    }
  }
  return <g opacity={H.vis.v}>{out}</g>
}

function BarsView({ S, L }: { S: Scene; L: Layout }) {
  const B = S.bars
  if (!B || B.vis.v < 0.01) return null
  const g = barsGeom(S, B, drawnBox(S, L, "bars"))
  const out: React.ReactNode[] = []
  for (const b of B.bars) {
    const ys = g.rowsOf[b.id]
    const o = b.op ?? 1
    for (const y of ys) out.push(<rect key={`bg${b.id}${y}`} x={g.x0} y={y} width={g.W} height={g.h} fill={CHALK} fillOpacity={0.03 * o} />)
  }
  // lit stretches, under the cut lines
  for (const sg of B.segs) {
    for (const pc of segDrawn(S, sg.id)) {
      if (pc.x1 - pc.x0 < 0.5) continue
      // light colours fill faintly and carry their colour on the edge (pink filled strongly goes muddy)
      const fo = sg.op ?? (sg.col === BLUE ? 0.34 : 0.1)
      out.push(<rect key={`sg${sg.id}${pc.k}`} x={pc.x0} y={pc.y} width={pc.x1 - pc.x0} height={g.h} fill={sg.col} fillOpacity={fo}>{sg.pulse && breathe(0.45, 1, "1.5s")}</rect>)
      if (sg.col !== CHALK) out.push(<rect key={`se${sg.id}${pc.k}`} x={pc.x0 + 1.5} y={pc.y + 1.5} width={Math.max(0, pc.x1 - pc.x0 - 3)} height={g.h - 3} fill="none" stroke={sg.col} strokeOpacity={0.9} strokeWidth={2} />)
    }
  }
  const flash = S.flashGood > 0 ? S.touched : null
  for (const b of B.bars) {
    const ys = g.rowsOf[b.id]
    const o = b.op ?? 1
    const cd = B.cutD[b.id] ?? {}
    for (const [key, w] of Object.entries(cd)) {
      if (w < 0.02) continue
      const [a, d] = key.split("/").map(Number)
      const x = g.x0 + (g.W * a) / d
      for (const y of ys) out.push(<line key={`ct${b.id}${key}${y}`} x1={x} y1={y} x2={x} y2={y + g.h} stroke={CHALK} strokeOpacity={0.55 * w * o} strokeWidth={1.4} />)
    }
    for (const y of ys) {
      out.push(<rect key={`ed${b.id}${y}`} x={g.x0} y={y} width={g.W} height={g.h} fill="none" stroke={flash === b.id ? GREEN : CHALK} strokeOpacity={0.9 * o} strokeWidth={2.2} strokeLinejoin="round" />)
      if (b.tap) out.push(<rect key={`tp${b.id}${y}`} x={g.x0 - 5} y={y - 5} width={g.W + 10} height={g.h + 10} rx={7} fill="none" stroke={YELLOW} strokeWidth={1.8}>{breathe(0.12, 0.6, "2.2s")}</rect>)
      if (b.pulse) out.push(<rect key={`pl${b.id}${y}`} x={g.x0 - 3} y={y - 3} width={g.W + 6} height={g.h + 6} rx={5} fill="none" stroke={CHALK} strokeWidth={2}>{breathe(0.1, 0.8, "1.6s")}</rect>)
    }
  }
  return <g opacity={B.vis.v}>{out}</g>
}

function AreaView({ S, L }: { S: Scene; L: Layout }) {
  const A = S.area
  if (!A || A.vis.v < 0.01) return null
  const g = areaGeom(S, A, drawnBox(S, L, "area"))
  const bw = (g.side * A.blue) / Math.max(1, A.cols), ph = (g.side * A.pink) / Math.max(1, A.rows)
  const both = Math.min(A.blueOn.v, A.pinkOn.v)
  const out: React.ReactNode[] = []
  // blue columns and pink rows; where they cross, white (never the two mixed)
  out.push(<rect key="bl" x={g.x0} y={g.y0 + ph * A.pinkOn.v} width={bw} height={g.side - ph * A.pinkOn.v} fill={BLUE} fillOpacity={0.3 * A.blueOn.v}>{A.pulse === "blue" && breathe(0.5, 1, "1.6s")}</rect>)
  out.push(<rect key="pk" x={g.x0 + bw * A.blueOn.v} y={g.y0} width={g.side - bw * A.blueOn.v} height={ph} fill={PINK} fillOpacity={0.1 * A.pinkOn.v}>{A.pulse === "pink" && breathe(0.5, 1, "1.6s")}</rect>)
  if (A.pinkOn.v > 0.01) out.push(<rect key="pke" x={g.x0 + 1.5} y={g.y0 + 1.5} width={g.side - 3} height={Math.max(0, ph - 3)} fill="none" stroke={PINK} strokeWidth={2.2} opacity={A.pinkOn.v} />)
  if (A.blueOn.v > 0.01 && A.blue > 0) out.push(<rect key="ble" x={g.x0 + 1.5} y={g.y0 + 1.5} width={Math.max(0, bw - 3)} height={g.side - 3} fill="none" stroke={BLUE} strokeWidth={2.2} opacity={A.blueOn.v} />)
  if (A.blueOn.v > 0.01 && A.pinkOn.v > 0.01) {
    out.push(<rect key="bo" x={g.x0} y={g.y0} width={bw} height={ph * A.pinkOn.v} fill={BLUE} fillOpacity={0.3 * (1 - A.pinkOn.v)} />)
    out.push(<rect key="ov" x={g.x0} y={g.y0} width={bw} height={ph} fill={CHALK} fillOpacity={0.5 * both}>{A.pulse === "over" && breathe(0.55, 1, "1.5s")}</rect>)
  } else if (A.blueOn.v > 0.01) out.push(<rect key="bo2" x={g.x0} y={g.y0} width={bw} height={ph} fill={BLUE} fillOpacity={0.3 * A.blueOn.v} />)
  for (let i = 1; i < A.cols; i++) { const x = g.x0 + (g.side * i) / A.cols; out.push(penLine([x, g.y0], [x, g.y0 + g.side], A.colsCut.v, CHALK, 1.4, `ac${i}`, 0.55)) }
  for (let j = 1; j < A.rows; j++) { const y = g.y0 + (g.side * j) / A.rows; out.push(penLine([g.x0, y], [g.x0 + g.side, y], A.rowsCut.v, CHALK, 1.4, `ar${j}`, 0.55)) }
  if (A.over.v > 0.01) out.push(<rect key="oe" x={g.x0} y={g.y0} width={bw} height={ph} fill="none" stroke={YELLOW} strokeWidth={2.4} opacity={A.over.v} />)
  const flash = S.flashGood > 0 && S.touched === "area"
  out.push(<rect key="ed" x={g.x0} y={g.y0} width={g.side} height={g.side} fill="none" stroke={flash ? GREEN : CHALK} strokeWidth={2.2} />)
  return <g opacity={A.vis.v}>{out}</g>
}

function DotsView({ S, L }: { S: Scene; L: Layout }) {
  const D = S.dots
  if (!D || D.vis.v < 0.01) return null
  const g = dotsGeom(S, D, drawnBox(S, L, "dots"))
  const out: React.ReactNode[] = []
  const gv = D.gather.v
  if (gv > 0.5) {
    for (let k = 0; k < D.groups; k++) {
      const lit = k < D.lit
      out.push(<rect key={`gr${k}`} x={g.gx(k) - g.gw / 2} y={g.cy - g.gh / 2} width={g.gw} height={g.gh} rx={12} fill="none" stroke={lit ? YELLOW : CHALK} strokeOpacity={lit ? 0.95 : 0.45} strokeWidth={lit ? 2.2 : 1.4} strokeDasharray={lit ? undefined : "5 5"} opacity={(gv - 0.5) * 2} />)
    }
  }
  for (let i = 0; i < D.n; i++) {
    // they fall one after another
    const e = clamp(gv * 1.7 - (i / D.n) * 0.7, 0, 1)
    const ee = e * e * (3 - 2 * e)
    const a = g.spread(i), b = g.gathered(i)
    const p: Vec = [a[0] + (b[0] - a[0]) * ee, a[1] + (b[1] - a[1]) * ee]
    const grp = i % D.groups
    const dim = D.lit > 0 && grp >= D.lit
    out.push(<circle key={`d${i}`} cx={p[0]} cy={p[1]} r={g.r} fill={BLUE} fillOpacity={dim ? 0.25 : 0.85} />)
  }
  return <g opacity={D.vis.v}>{out}</g>
}

/** The cube's faces: blue over the board at three strengths, opaque, so no face shows through another. */
const CUBE_T = "#1f78a8", CUBE_R = "#0f5a80", CUBE_L = "#0b3d57"

function CubesView({ S, L }: { S: Scene; L: Layout }) {
  const C = S.cubes
  if (!C || C.vis.v < 0.01) return null
  const g = cubesGeom(S, C, drawnBox(S, L, "cubes"))
  const n = C.side
  const list: { x: number; y: number; z: number; i: number }[] = []
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) list.push({ x, y, z, i: z * n * n + y * n + x })
  // back to front: lower first, then further back first
  list.sort((a, b) => a.z - b.z || a.x + a.y - (b.x + b.y) || a.x - b.x)
  const out: React.ReactNode[] = []
  for (const q of list) {
    const e = clamp(C.shownD - q.i, 0, 1)
    if (e <= 0) continue
    const dz = (1 - e) * 1.6
    const P = (x: number, y: number, z: number) => g.P(x, y, z + dz)
    const poly = (pts: Vec[]) => pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")
    const { x, y, z } = q
    out.push(
      <g key={`c${q.i}`} opacity={e}>
        <polygon points={poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)])} fill={CUBE_R} stroke={BG} strokeWidth={1.6} strokeLinejoin="round" />
        <polygon points={poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])} fill={CUBE_L} stroke={BG} strokeWidth={1.6} strokeLinejoin="round" />
        <polygon points={poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)])} fill={CUBE_T} stroke={BG} strokeWidth={1.6} strokeLinejoin="round" />
      </g>,
    )
  }
  return <g opacity={C.vis.v}>{out}</g>
}

function PTableView({ S, L }: { S: Scene; L: Layout }) {
  const P = S.ptable
  if (!P || P.vis.v < 0.01) return null
  const g = ptableGeom(S, P, drawnBox(S, L, "ptable"))
  const out: React.ReactNode[] = []
  const x1 = g.x0 + g.W
  out.push(<line key="hd" x1={g.x0 + g.nameW - 6} y1={g.y0 + g.headH} x2={x1} y2={g.y0 + g.headH} stroke={GRID} strokeWidth={1.2} />)
  for (let r = 1; r < P.rows.length; r++) out.push(<line key={`rl${r}`} x1={g.x0} y1={g.rowY(r) - g.rowH / 2} x2={x1} y2={g.rowY(r) - g.rowH / 2} stroke={GRID} strokeWidth={1} />)
  if (P.res) out.push(<line key="rule" x1={g.x0} y1={g.rowY(-1) - g.rowH / 2 - 5} x2={x1} y2={g.rowY(-1) - g.rowH / 2 - 5} stroke={CHALK} strokeOpacity={0.8} strokeWidth={2} />)
  if (P.litCol !== null) {
    const x = g.colX(P.litCol)
    out.push(<rect key="lc" x={x - g.colW / 2 + 4} y={g.y0 + 2} width={g.colW - 8} height={g.rowY(P.rows.length - 1) + g.rowH / 2 - g.y0 - 2} rx={8} fill={YELLOW} fillOpacity={0.05} stroke={YELLOW} strokeWidth={1.6}>{breathe(0.25, 0.85, "1.8s")}</rect>)
  }
  for (const rg of P.rings) out.push(<PenRing key={`pr${rg.r}-${rg.k}`} k={`pr${rg.r}-${rg.k}`} c={[g.colX(rg.k), g.rowY(rg.r)]} r={g.size * 0.85} t0={rg.t0} now={S.time} />)
  return <g opacity={P.vis.v}>{out}</g>
}

/** A question's place in the check: a green tick is drawn over its number if it was right first time. */
function MarkRing({ ok, n, size, t }: { ok: boolean; n: number; size: number; t: number }) {
  const e = ok ? smooth(clamp(t / 0.5, 0, 1)) : 0
  return (
    <span style={{ flex: "none", position: "relative", width: size, height: size, borderRadius: "50%", border: `2px solid ${e > 0 ? GREEN : QUIET}`, color: QUIET, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.48, fontWeight: 600, background: `rgba(15, 238, 137, ${0.12 * e})` }}>
      <span style={{ opacity: 1 - e }}>{n}</span>
      {e > 0 && <svg viewBox="0 0 24 24" width={size * 0.62} height={size * 0.62} style={{ position: "absolute" }} aria-hidden><path d="M 5 12.5 L 10 17.5 L 19 7" fill="none" stroke={GREEN} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - e} /></svg>}
    </span>
  )
}

/** A card of steps: numbered blue circles, one short line each; the line being talked about is lit. */
function StepsCard({ S, L }: { S: Scene; L: Layout }) {
  const C = S.card
  if (!C) return null
  const b = L.board
  const compact = L.compact
  return (
    <div style={{ position: "absolute", left: (b.x0 + b.x1) / 2, top: (b.y0 + b.y1) / 2, transform: "translate(-50%, -50%)", width: Math.min(b.x1 - b.x0, compact ? 350 : 640), display: "flex", flexDirection: "column", gap: compact ? 16 : 24, opacity: S.vis.board.v, pointerEvents: "none" }}>
      {C.lines.map((ln, i) => {
        const lit = C.lit === null || C.lit === i
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: compact ? 14 : 20, opacity: lit ? 1 : 0.38, transition: "opacity .6s ease", fontSize: C.numbered ? (compact ? 18 : 25) : compact ? 28 : 44, color: CHALK, lineHeight: 1.35, justifyContent: C.numbered ? "flex-start" : "center" }}>
            {C.marks && <MarkRing ok={C.marks[i]} n={i + 1} size={compact ? 30 : 40} t={S.time - S.beatStart - 0.5 - i * 0.35} />}
            {C.numbered && !C.marks && <span style={{ flex: "none", width: compact ? 30 : 40, height: compact ? 30 : 40, borderRadius: "50%", border: `2px solid ${BLUE}`, color: BLUE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: compact ? 15 : 19, fontWeight: 600 }}>{i + 1}</span>}
            <span className={styles.nbCard}><Phrase text={ln} /></span>
          </div>
        )
      })}
      {C.foot && <div className={styles.nbCard} style={{ fontSize: compact ? 17 : 21, lineHeight: 1.45, color: QUIET, borderTop: "1px solid rgba(232,230,224,0.12)", paddingTop: compact ? 16 : 24 }}><Phrase text={C.foot} /></div>}
    </div>
  )
}

/** Rows of numbers: a rule after each name; ringed numbers get a pen ring; numbers to tap sit on faint marks. */
function ListsView({ S, L }: { S: Scene; L: Layout }) {
  const Ls = S.lists
  if (!Ls || Ls.vis.v < 0.01) return null
  const g = listsGeom(S, Ls, drawnBox(S, L, "lists"))
  const out: React.ReactNode[] = []
  Ls.rows.forEach((r, i) => {
    const y = g.y(i)
    out.push(<line key={`lr${r.id}`} x1={g.x0 + g.labW - 4} y1={y - g.size * 0.7} x2={g.x0 + g.labW - 4} y2={y + g.size * 0.7} stroke={r.col} strokeWidth={2} strokeLinecap="round" opacity={0.8} />)
  })
  for (const [key, t0] of Object.entries(Ls.ring)) {
    const [rid, ns] = key.split(":")
    const i = Ls.rows.findIndex(r => r.id === rid)
    if (i < 0) continue
    const j = Ls.rows[i].nums.indexOf(Number(ns))
    if (j < 0) continue
    out.push(<PenRing key={`lrg${key}`} k={`lrg${key}`} c={g.at(i, j)} r={Math.max(g.size * 0.68, ns.length * g.size * 0.27 + g.size * 0.3)} t0={t0} now={S.time} />)
  }
  return <g opacity={Ls.vis.v}>{out}</g>
}

/** Squares drawn to one scale: faint fill, the edge in its colour, unit lines inside when asked. */
function SquaresView({ S, L }: { S: Scene; L: Layout }) {
  const Q = S.squares
  if (!Q || Q.vis.v < 0.01) return null
  const g = squaresGeom(S, Q, drawnBox(S, L, "squares"))
  const out: React.ReactNode[] = []
  for (const it of Q.items) {
    const p = g.at[it.id]
    if (!p || p.s < 1) continue
    out.push(<rect key={`sq${it.id}`} x={p.x} y={p.y} width={p.s} height={p.s} rx={3} fill={it.col} fillOpacity={0.05} stroke={it.col} strokeWidth={2.2}>{it.pulse ? breathe(0.45, 1, "1.6s") : null}</rect>)
    if (it.grid && Number.isInteger(it.side) && it.side > 1 && g.u >= 7) {
      for (let k = 1; k < it.side; k++) {
        out.push(<line key={`sgv${it.id}${k}`} x1={p.x + k * g.u} y1={p.y + 2} x2={p.x + k * g.u} y2={p.y + p.s - 2} stroke={it.col} strokeOpacity={0.28} strokeWidth={1} />)
        out.push(<line key={`sgh${it.id}${k}`} x1={p.x + 2} y1={p.y + k * g.u} x2={p.x + p.s - 2} y2={p.y + k * g.u} stroke={it.col} strokeOpacity={0.28} strokeWidth={1} />)
      }
    }
    // the side it is measured along: a short tick at each end under it
    out.push(<line key={`sqb${it.id}`} x1={p.x} y1={g.bottom + 8} x2={p.x + p.s} y2={g.bottom + 8} stroke={it.ask ? PINK : QUIET} strokeWidth={1.4} />)
    out.push(<line key={`sqb0${it.id}`} x1={p.x} y1={g.bottom + 4} x2={p.x} y2={g.bottom + 12} stroke={it.ask ? PINK : QUIET} strokeWidth={1.4} />)
    out.push(<line key={`sqb1${it.id}`} x1={p.x + p.s} y1={g.bottom + 4} x2={p.x + p.s} y2={g.bottom + 12} stroke={it.ask ? PINK : QUIET} strokeWidth={1.4} />)
  }
  return <g opacity={Q.vis.v}>{out}</g>
}

/** The ladder: an arrow curving under each value to the next one, drawn as its column comes in. */
function LadderView({ S, L }: { S: Scene; L: Layout }) {
  const Ld = S.ladder
  if (!Ld || Ld.vis.v < 0.01) return null
  const g = ladderGeom(S, Ld, drawnBox(S, L, "ladder"))
  const out: React.ReactNode[] = []
  // a smooth arrow (a curve that dips, then rises) drawn from its start; its head rides on the tip as it is drawn
  const arc = (x0: number, x1: number, y: number, dir: number, e: number, k: string, col: string) => {
    const cx = (x0 + x1) / 2, cy = y + dir * g.arcDip * 2
    const at = (t: number): Vec => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * y]
    const ee = e * e * (3 - 2 * e)
    const pts: string[] = []
    const n = 36
    for (let s = 0; s <= n; s++) { const t = Math.min(ee, s / n); const p = at(t); pts.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`); if (s / n >= ee) break }
    if (ee <= 0.02) return
    out.push(<polyline key={k} points={pts.join(" ")} fill="none" stroke={col} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />)
    // the head points along the curve at the tip
    const tip = at(ee), back = at(Math.max(0, ee - 0.06))
    const ang = Math.atan2(tip[1] - back[1], tip[0] - back[0])
    const hl = Math.max(6, g.size * 0.26), hw = hl * 0.62
    const p1: Vec = [tip[0] - hl * Math.cos(ang) + hw * Math.sin(ang), tip[1] - hl * Math.sin(ang) - hw * Math.cos(ang)]
    const p2: Vec = [tip[0] - hl * Math.cos(ang) - hw * Math.sin(ang), tip[1] - hl * Math.sin(ang) + hw * Math.cos(ang)]
    out.push(<path key={`${k}h`} d={`M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} Z`} fill={col} stroke={col} strokeWidth={1.2} strokeLinejoin="round" />)
  }
  for (let i = 1; i < Ld.cols.length && Ld.arrow; i++) {
    const e = clamp((Ld.shownD - i + 0.4) / 0.9, 0, 1)
    if (e <= 0) continue
    const x0 = g.x(i - 1) + g.arcIn, x1 = g.x(i) - g.arcIn
    arc(x0, x1, g.arcY, 1, e, `la${i}`, YELLOW)
    if (Ld.topArrow) arc(x0, x1, g.arcTopY, -1, e, `lq${i}`, QUIET)
  }
  if (Ld.lit !== null && Ld.lit < Ld.cols.length && Ld.shownD > Ld.lit) {
    const x = g.x(Ld.lit)
    out.push(<rect key="llit" x={x - g.colW * 0.42} y={g.topY - g.size * 0.9} width={g.colW * 0.84} height={g.botY - g.topY + g.size * 1.8} rx={10} fill={YELLOW} fillOpacity={0.04} stroke={YELLOW} strokeWidth={1.6}>{breathe(0.3, 0.9, "1.8s")}</rect>)
  }
  return <g opacity={Ld.vis.v}>{out}</g>
}

/** A list as printed: numbers to tap sit on faint marks; a tapped one gets a pen ring. */
function StripView({ S, L }: { S: Scene; L: Layout }) {
  const St = S.strip
  if (!St || St.vis.v < 0.01) return null
  const g = stripGeom(S, St, drawnBox(S, L, "strip"))
  const out: React.ReactNode[] = []
  St.items.forEach((it, i) => {
    const p = g.at(i)
    if (St.tap && !St.ring[it.id]) out.push(<rect key={`sm${it.id}`} x={p[0] - g.slot * 0.4} y={p[1] - g.size * 1.05} width={g.slot * 0.8} height={g.size * 2.1} rx={10} fill={CHALK} fillOpacity={0.025} />)
    const t0 = St.ring[it.id]
    if (t0 !== undefined) out.push(<PenRing key={`sr${it.id}`} k={`sr${it.id}`} c={p} r={Math.max(g.size * 0.85, Math.min(g.slot * 0.42, it.tex.length * g.size * 0.11 + g.size * 0.55))} t0={t0} now={S.time} col={GREEN} />)
  })
  return <g opacity={St.vis.v}>{out}</g>
}

/** The families of numbers: rounded boxes inside one another, each edge in its colour; numbers waiting in the tray breathe. */
function NestView({ S, L }: { S: Scene; L: Layout }) {
  const Ns = S.nest
  if (!Ns || Ns.vis.v < 0.01) return null
  const g = nestGeom(S, Ns, drawnBox(S, L, "nest"))
  const out: React.ReactNode[] = []
  for (const r of ["Q", "Z", "N", "I"] as NRegion[]) {
    const rr = g.R[r]
    const op = S.dl[`nest:${r}`] ?? 0
    if (op < 0.01) continue
    const lit = Ns.lit.includes(r)
    out.push(<rect key={`nr${r}`} x={rr.x0} y={rr.y0} width={rr.x1 - rr.x0} height={rr.y1 - rr.y0} rx={18} fill={NEST_COL[r]} fillOpacity={lit ? 0.06 : 0.025} stroke={NEST_COL[r]} strokeWidth={lit ? 2.6 : 2} opacity={op}>{lit ? breathe(0.5, 1, "1.6s") : null}</rect>)
  }
  if (Ns.items.some(it => it.at === null)) out.push(<line key="tray" x1={g.R.Q.x0 + 20} y1={g.trayY - g.size * 1.25} x2={Math.max(g.R.Q.x1, g.R.I.x1) - 20} y2={g.trayY - g.size * 1.25} stroke={GRID} strokeWidth={1.2} />)
  if (Ns.drag && S.drag?.kind !== "nest") {
    for (const it of Ns.items) {
      if (it.at !== null) continue
      const p = S.labD[`ni-${it.id}`] ?? g.at[it.id]
      if (p) out.push(<circle key={`nh${it.id}`} cx={p[0]} cy={p[1]} r={g.size * (it.tex.length > 3 ? 1.05 : 0.8)} fill="none" stroke={YELLOW} strokeWidth={1.5}>{breathe(0.15, 0.75, "2s")}</circle>)
    }
  }
  return <g opacity={Ns.vis.v}>{out}</g>
}

/** The exam question, as on the paper, across the top of the board while it is worked. It slides in once. */
/** Rods with the band where each could really end. */
function RodsView({ S, L }: { S: Scene; L: Layout }) {
  const R = S.rods
  if (!R || R.vis.v < 0.01) return null
  const g = rodsGeom(S, R, drawnBox(S, L, "rods"))
  const out: React.ReactNode[] = []
  const flash = S.flashGood > 0 && S.touched === "rods"
  R.rods.forEach((r, i) => {
    const sp = g.spans[r.id]
    const fo = r.col === BLUE ? 0.22 : 0.08
    // rods end to end on rows of their own: a dashed guide from where one ends to where the next starts
    const nx = R.rods[i + 1] ? g.spans[R.rods[i + 1].id] : null
    if (R.mode === "end" && nx && nx.y > sp.y + 1) out.push(<line key={`rg${r.id}`} x1={sp.xb} y1={sp.y + g.h} x2={nx.xa} y2={nx.y} stroke={QUIET} strokeWidth={1.3} strokeDasharray="4 4" />)
    if (R.bands) {
      // the band: from where the rod would end at its lower bound to its upper bound
      out.push(<rect key={`rb${r.id}`} x={sp.lo} y={sp.y - 6} width={Math.max(1, sp.hi - sp.lo)} height={g.h + 12} rx={4} fill={r.col} fillOpacity={0.06} stroke={r.col} strokeOpacity={0.55} strokeWidth={1.3} strokeDasharray="4 4" />)
    }
    out.push(<rect key={`rr${r.id}`} x={sp.xa + 1} y={sp.y} width={Math.max(2, sp.xb - sp.xa - 2)} height={g.h} rx={5} fill={r.col} fillOpacity={fo} stroke={flash ? GREEN : r.col} strokeOpacity={0.9} strokeWidth={2} />)
    if (r.pulse) out.push(<rect key={`rp${r.id}`} x={sp.xa - 3} y={sp.y - 4} width={Math.max(2, sp.xb - sp.xa + 4)} height={g.h + 8} rx={7} fill="none" stroke={CHALK} strokeWidth={2}>{breathe(0.1, 0.85, "1.6s")}</rect>)
  })
  if (R.brace) {
    const e = clamp((S.time - R.brace.t0) / 0.6, 0, 1)
    if (R.mode === "end") {
      const last = g.spans[R.rods[R.rods.length - 1].id]
      const bands = R.bands && R.rods.some(r => r.loTex || r.hiTex)
      const y = last.y + g.h + (bands ? Math.min(22, g.h * 0.62) * 1.7 : 0) + 10
      const xa = g.x0, xb = xa + (last.xb - xa) * e
      out.push(<path key="rbr" d={`M${xa},${y - 6} L${xa},${y} L${xb},${y} L${xb},${y - 6}`} fill="none" stroke={R.brace.col} strokeWidth={1.8} strokeLinejoin="round" />)
    } else if (R.rods.length >= 2) {
      const a = g.spans[R.rods[0].id], b = g.spans[R.rods[1].id]
      const y = a.y - 10
      // the gap: from the end of the shorter rod, up past the longer one
      out.push(<line key="rgd" x1={b.xb} y1={b.y + g.h} x2={b.xb} y2={y} stroke={R.brace.col} strokeOpacity={0.7 * e} strokeWidth={1.4} strokeDasharray="4 4" />)
      out.push(<path key="rbr" d={`M${b.xb},${y + 6} L${b.xb},${y} L${a.xb},${y} L${a.xb},${y + 6}`} fill="none" stroke={R.brace.col} strokeWidth={1.8} strokeLinejoin="round" opacity={e} />)
    }
  }
  return <g opacity={R.vis.v}>{out}</g>
}

/** A rectangle, its bound outlines dashed; a unit grid when it is drawn exactly. */
function RectView({ S, L }: { S: Scene; L: Layout }) {
  const P = S.rect
  if (!P || P.vis.v < 0.01) return null
  const g = rectGeom(S, P, drawnBox(S, L, "rect"))
  const out: React.ReactNode[] = []
  const flash = S.flashGood > 0 && S.touched === "rect"
  const { left, top, w, h, k } = g
  if (P.bands) {
    out.push(<rect key="lo" x={left} y={top} width={g.W(-1)} height={g.H(-1)} fill="none" stroke={QUIET} strokeWidth={1.3} strokeDasharray="5 5" />)
    out.push(<rect key="hi" x={left} y={top} width={g.W(1)} height={g.H(1)} fill="none" stroke={QUIET} strokeWidth={1.3} strokeDasharray="5 5" />)
  }
  out.push(<rect key="body" x={left} y={top} width={w} height={h} fill={P.col} fillOpacity={P.col === BLUE ? 0.12 : 0.05} />)
  if (P.grid) {
    // unit squares inside what is drawn now; squares past the width as measured are new (yellow); rows past the height are gone (pink ghosts)
    const cols = Math.ceil(w / k - 1e-6), rows = Math.ceil(h / k - 1e-6)
    for (let c = 1; c < cols; c++) out.push(<line key={`gc${c}`} x1={left + c * k} y1={top} x2={left + c * k} y2={top + h} stroke={P.col} strokeOpacity={0.35} strokeWidth={1} />)
    for (let r = 1; r < rows; r++) out.push(<line key={`gr${r}`} x1={left} y1={top + r * k} x2={left + w} y2={top + r * k} stroke={P.col} strokeOpacity={0.35} strokeWidth={1} />)
    const nW = P.w * k, nH = P.h * k
    if (w > nW + 0.5) {
      out.push(<rect key="newc" x={left + nW} y={top} width={w - nW} height={h} fill={YELLOW} fillOpacity={0.1} stroke={YELLOW} strokeWidth={2} />)
    }
    if (h < nH - 0.5) {
      const gone = clamp((nH - h) / k, 0, 1)
      out.push(<rect key="gone" x={left} y={top + h} width={Math.min(w, nW)} height={nH - h} fill={PINK} fillOpacity={0.06} stroke={PINK} strokeOpacity={0.9 * (1 - 0.6 * gone)} strokeWidth={1.6} strokeDasharray="5 4" />)
    }
  }
  const sideCol = (sd: string) => (P.lit.includes(sd) ? YELLOW : flash ? GREEN : CHALK)
  const sides: [string, number, number, number, number][] = [["t", left, top, left + w, top], ["r", left + w, top, left + w, top + h], ["b", left, top + h, left + w, top + h], ["l", left, top, left, top + h]]
  for (const [sd, x1, y1, x2, y2] of sides) {
    out.push(<line key={`sd${sd}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={sideCol(sd)} strokeWidth={P.lit.includes(sd) ? 3.6 : 2.4} strokeLinecap="round">{P.lit.includes(sd) ? breathe(0.55, 1, "1.6s") : null}</line>)
  }
  return <g opacity={P.vis.v}>{out}</g>
}

/** Block bars: rows of equal blocks, scale marks and braces. */
function MBarView({ S, L }: { S: Scene; L: Layout }) {
  const M = S.mbar
  if (!M || M.vis.v < 0.01) return null
  const g = mbarGeom(S, M, drawnBox(S, L, "mbar"))
  const out: React.ReactNode[] = []
  const flash = S.flashGood > 0 && S.touched === "mbar"
  for (const r of M.rows) {
    const d = mrowDrawn(S, r.id)
    if (!d || d.x1 - d.x0 < 0.5) continue
    const bw = (d.x1 - d.x0) / Math.max(1e-9, r.n)
    const faint = r.col === BLUE ? 0.12 : 0.05
    const op = r.gone ? 0.55 : 1
    out.push(<rect key={`mf${r.id}`} x={d.x0} y={d.y} width={d.x1 - d.x0} height={g.bh} fill={r.col} fillOpacity={faint * op} />)
    for (const j of r.lit ?? []) {
      const xa = d.x0 + j * bw, xb = Math.min(d.x1, xa + bw)
      if (xb - xa < 0.5) continue
      out.push(<rect key={`ml${r.id}-${j}`} x={xa} y={d.y} width={xb - xa} height={g.bh} fill={r.col} fillOpacity={(r.col === BLUE ? 0.34 : 0.14) * op} />)
    }
    // cuts between the blocks, by place along the row
    for (const [ck, wv] of Object.entries(M.cutD)) {
      if (!ck.startsWith(`${r.id}@`) || wv < 0.02) continue
      const u = Number(ck.slice(r.id.length + 1))
      const x = d.x0 + (u / Math.max(1e-9, r.n * r.w)) * (d.x1 - d.x0)
      if (x <= d.x0 + 0.5 || x >= d.x1 - 0.5) continue
      out.push(<line key={`mc${ck}`} x1={x} y1={d.y} x2={x} y2={d.y + g.bh} stroke={r.col} strokeOpacity={0.75 * wv * op} strokeWidth={1.4} />)
    }
    out.push(<rect key={`me${r.id}`} x={d.x0} y={d.y} width={d.x1 - d.x0} height={g.bh} fill="none" stroke={flash ? GREEN : r.col} strokeOpacity={0.9 * op} strokeWidth={2.2} strokeDasharray={r.gone ? "6 4" : undefined} strokeLinejoin="round" />)
    if (r.pulse) out.push(<rect key={`mp${r.id}`} x={d.x0 - 4} y={d.y - 4} width={d.x1 - d.x0 + 8} height={g.bh + 8} rx={6} fill="none" stroke={CHALK} strokeWidth={2}>{breathe(0.1, 0.8, "1.6s")}</rect>)
    if (M.tap) out.push(<rect key={`mt${r.id}`} x={d.x0 - 5} y={d.y - 5} width={d.x1 - d.x0 + 10} height={g.bh + 10} rx={7} fill="none" stroke={YELLOW} strokeWidth={1.6}>{breathe(0.1, 0.5, "2.2s")}</rect>)
  }
  for (const m of M.marks) {
    const e = m.t0 === undefined ? 1 : clamp((S.time - m.t0) / 0.5, 0, 1)
    const x = g.X(m.at), y = g.y(m.line)
    out.push(<line key={`mk${m.line}-${m.at}`} x1={x} y1={y - 7} x2={x} y2={y + g.bh + 7} stroke={m.col ?? QUIET} strokeOpacity={0.8 * e} strokeWidth={1.4} />)
  }
  M.braces.forEach(b => {
    const e = clamp((S.time - b.t0) / 0.6, 0, 1)
    if (e <= 0) return
    const y = g.y(b.line)
    const xa = g.X(b.from) + 2, xb0 = g.X(b.to) - 2
    const xb = xa + (xb0 - xa) * e
    const yy = b.side === "up" ? y - 14 : y + g.bh + 14, dir = b.side === "up" ? 1 : -1
    out.push(<path key={`mbr${b.line}${b.side}${b.from}${b.to}`} d={`M${xa},${yy + dir * 7} L${xa},${yy} L${xb},${yy} L${xb},${yy + dir * 7}`} fill="none" stroke={b.col} strokeWidth={1.9} strokeLinejoin="round" />)
  })
  return <g opacity={M.vis.v}>{out}</g>
}

/** A curved arrow drawn from its start; its head rides on the tip as it is drawn. `bow` lifts the curve's middle (negative is up). */
function curveArrow(out: React.ReactNode[], a: Vec, b: Vec, bow: number, e: number, k: string, col: string, head: number) {
  const ee = e * e * (3 - 2 * e)
  if (ee <= 0.02) return
  const c: Vec = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) + bow]
  const at = (t: number): Vec => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]
  const pts: string[] = []
  const n = 36
  for (let s0 = 0; s0 <= n; s0++) { const t = Math.min(ee, s0 / n); const p = at(t); pts.push(`${p[0].toFixed(1)},${p[1].toFixed(1)}`); if (s0 / n >= ee) break }
  out.push(<polyline key={k} points={pts.join(" ")} fill="none" stroke={col} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />)
  const tip = at(ee), back = at(Math.max(0, ee - 0.06))
  const ang = Math.atan2(tip[1] - back[1], tip[0] - back[0])
  const hl = head, hw = hl * 0.62
  const p1: Vec = [tip[0] - hl * Math.cos(ang) + hw * Math.sin(ang), tip[1] - hl * Math.sin(ang) - hw * Math.cos(ang)]
  const p2: Vec = [tip[0] - hl * Math.cos(ang) - hw * Math.sin(ang), tip[1] - hl * Math.sin(ang) + hw * Math.cos(ang)]
  out.push(<path key={`${k}h`} d={`M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} Z`} fill={col} stroke={col} strokeWidth={1.2} strokeLinejoin="round" />)
}

/** The Venn board: regions shaded or lit (each drawn as the rectangle cut by its circles), the circles, the rectangle, dots, rings round tapped elements. */
function SetsView({ S, L }: { S: Scene; L: Layout }) {
  const V = S.sets
  if (!V || V.vis.v < 0.01) return null
  const g = setsGeom(S, V, drawnBox(S, L, "sets"))
  const out: React.ReactNode[] = []
  const defs: React.ReactNode[] = []
  const flash = S.flashGood > 0 && S.touched === "sets"
  g.circles.forEach((k, i) => defs.push(<clipPath key={`vc${i}`} id={`nb-vc${i}`}><circle cx={k.c[0]} cy={k.c[1]} r={k.r} /></clipPath>))
  /** A region filled: the rectangle, kept inside its circles and outside the others. */
  // a layer in pink or yellow is drawn as hatching (those colours go muddy as a fill on the dark board)
  for (const col of [PINK, YELLOW]) defs.push(<pattern key={`vh${col}`} id={`nb-vh${col.slice(1)}`} patternUnits="userSpaceOnUse" width={9} height={9} patternTransform="rotate(45)"><line x1={0} y1={0} x2={0} y2={9} stroke={col} strokeWidth={2.2} /></pattern>)
  const region = (m: number, fill: string, op: number, key: string) => {
    defs.push(
      <mask key={`vm${key}`} id={`nb-vm${key}`} maskUnits="userSpaceOnUse" x={0} y={0} width={S.w} height={S.h}>
        <rect x={g.x0} y={g.y0} width={g.W} height={g.H} fill="white" />
        {g.circles.map((k, i) => (m & (1 << i) ? null : <circle key={i} cx={k.c[0]} cy={k.c[1]} r={k.r} fill="black" />))}
      </mask>,
    )
    let body: React.ReactNode = <rect x={g.x0} y={g.y0} width={g.W} height={g.H} fill={fill} fillOpacity={op} />
    g.circles.forEach((_, i) => { if (m & (1 << i)) body = <g clipPath={`url(#nb-vc${i})`}>{body}</g> })
    out.push(<g key={`vr${key}`} mask={`url(#nb-vm${key})`}>{body}</g>)
  }
  V.layers.forEach((ly, li) => {
    const e = clamp((S.time - ly.t0) / 0.7, 0, 1)
    const hatch = ly.col === PINK || ly.col === YELLOW
    if (e > 0) for (const m of ly.masks) region(m, hatch ? `url(#nb-vh${ly.col.slice(1)})` : ly.col, (hatch ? 0.55 : 0.2) * e, `l${li}-${m}`)
  })
  for (const sh of V.shade) {
    const e = clamp((S.time - sh.t0) / 0.5, 0, 1)
    if (e > 0) region(sh.m, flash ? GREEN : CHALK, (flash ? 0.3 : 0.26) * e, `s${sh.m}`)
  }
  for (const sh of V.fading) {
    const e = 1 - clamp((S.time - sh.t1) / 0.5, 0, 1)
    if (e > 0) region(sh.m, CHALK, 0.26 * e, `f${sh.m}`)
  }
  if (V.xi) out.push(<rect key="vrect" x={g.x0} y={g.y0} width={g.W} height={g.H} fill="none" stroke={CHALK} strokeOpacity={0.85} strokeWidth={2} />)
  V.defs.forEach((d, i) => {
    const k = g.circles[i]
    out.push(<circle key={`vk${d.id}`} cx={k.c[0]} cy={k.c[1]} r={k.r} fill="none" stroke={d.col} strokeWidth={2.4} />)
    if (V.lit.includes(d.id)) out.push(<circle key={`vkl${d.id}`} cx={k.c[0]} cy={k.c[1]} r={k.r} fill="none" stroke={d.col} strokeWidth={6} strokeOpacity={0.5}>{breathe(0.15, 0.7, "1.6s")}</circle>)
  })
  // somebody being picked at random
  const P = V.pick ? pickAt(V.pick.path, S.time - V.pick.t0) : null, gonePick = V.pick?.t1 === undefined ? 1 : 1 - clamp((S.time - V.pick.t1) / 0.5, 0, 1)
  // people as dots: a dot in one lit circle takes its colour, in two lit circles it is counted twice (yellow)
  for (const [mk, cnt] of Object.entries(V.dots)) {
    const m = Number(mk)
    const sl = g.slots(m, cnt, g.sz * 0.95), gone = V.people ? S.dl.sdots ?? 1 : 1
    if (gone < 0.01) continue
    const litIn = V.defs.filter((d, i) => V.lit.includes(d.id) && m & (1 << i))
    const col = litIn.length >= 2 ? YELLOW : litIn.length === 1 ? litIn[0].col : CHALK
    if (V.people) sl.forEach((q, j) => {
      const on = !!P && P.still && P.to[0] === m && P.to[1] === j ? gonePick : 0
      out.push(<circle key={`vd${m}-${j}`} cx={q[0]} cy={q[1]} r={g.H * 0.029} style={{ transition: "fill .45s" }} fill={on > 0.5 ? YELLOW : col} fillOpacity={(litIn.length ? 0.95 : Math.max(on, S.dl[`sd:${m}`] ?? 0.72)) * (S.dl[`so:${m}`] ?? 1) * gone} />)
    })
    else sl.forEach((q, j) => out.push(<circle key={`vd${m}-${j}`} cx={q[0]} cy={q[1]} r={Math.max(3.5, g.sz * 0.22)} fill={col} fillOpacity={litIn.length ? 0.95 : 0.6} />))
  }
  if (P && gonePick > 0) {
    const at = (k: [number, number]) => g.slots(k[0], V.dots[k[0]] ?? 1, 0)[k[1]] ?? [g.x0, g.y0]
    const a = at(P.from), b = at(P.to), came = clamp((S.time - V.pick!.t0) / 0.2, 0, 1)
    out.push(<circle key="vpick" cx={a[0] + (b[0] - a[0]) * P.e} cy={a[1] + (b[1] - a[1]) * P.e} r={g.H * 0.029 + 6} fill="none" stroke={YELLOW} strokeWidth={2.4} strokeOpacity={came * gonePick * (S.dl.sdots ?? 1)} />)
  }
  if (g.tray && V.items.some(i => i.at === null)) out.push(<line key="vtray" x1={g.x0 + g.W * 0.15} y1={g.trayY + g.sz * 0.9} x2={g.x0 + g.W * 0.85} y2={g.trayY + g.sz * 0.9} stroke={QUIET} strokeOpacity={0.5} strokeWidth={1.2} strokeDasharray="4 6" />)
  const places = setItemPlaces(V, g)
  for (const it of V.items) {
    const q = S.labD[`vs-${it.id}`] ?? places[it.id]
    if (!q) continue
    if (it.ring !== undefined) out.push(<PenRing key={`vring${it.id}`} k={`vring${it.id}`} c={q} r={g.sz * (V.steady ? 0.74 : 0.85)} t0={it.ring} now={S.time} col={GREEN} />)
    if (V.drag && it.at === null && !(S.drag?.kind === "sets" && S.drag.id === it.id)) out.push(<circle key={`vq${it.id}`} cx={q[0]} cy={q[1]} r={g.sz * 0.95} fill="none" stroke={YELLOW} strokeWidth={1.5}>{breathe(0.1, 0.55, "2.2s")}</circle>)
  }
  return <g opacity={V.vis.v}><defs>{defs}</defs>{out}</g>
}

/** A brace from p0 to p1, bulging out towards w (a unit vector) by 2q. */
function bracePath(p0: Vec, p1: Vec, w: Vec, q0: number): string {
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1
  const u: Vec = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L]
  const q = Math.min(q0, L / 4)
  const m: Vec = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]
  const P = (b: Vec, kw: number, ku: number) => `${(b[0] + w[0] * kw + u[0] * ku).toFixed(1)} ${(b[1] + w[1] * kw + u[1] * ku).toFixed(1)}`
  return `M ${P(p0, 0, 0)} Q ${P(p0, q, 0)} ${P(p0, q, q)} L ${P(m, q, -q)} Q ${P(m, q, 0)} ${P(m, 2 * q, 0)} Q ${P(m, q, 0)} ${P(m, q, q)} L ${P(p1, q, -q)} Q ${P(p1, q, 0)} ${P(p1, 0, 0)}`
}
/** An arrow head at `tip`, pointing along `dir` (a unit vector). */
const headAt = (tip: Vec, dir: Vec, size: number, col: string, k: string) => {
  const b: Vec = [tip[0] - dir[0] * size, tip[1] - dir[1] * size], w = size * 0.6
  return <path key={k} d={`M ${(b[0] - dir[1] * w).toFixed(1)} ${(b[1] + dir[0] * w).toFixed(1)} L ${tip[0].toFixed(1)} ${tip[1].toFixed(1)} L ${(b[0] + dir[1] * w).toFixed(1)} ${(b[1] - dir[0] * w).toFixed(1)} Z`} fill={col} stroke={col} strokeWidth={1} strokeLinejoin="round" />
}

/** The upright scale: a thermometer's tube and liquid, or a plain line; marks, points, moves, hops and braces. */
function ScaleView({ S, L }: { S: Scene; L: Layout }) {
  const Sc = S.scale
  if (!Sc || Sc.vis.v < 0.01) return null
  const g = scaleGeom(S, Sc, drawnBox(S, L, "scale"))
  const out: React.ReactNode[] = []
  const lo = Math.min(g.a, g.b), hi = Math.max(g.a, g.b)
  const off = (p: Vec, k: number): Vec => [p[0] + g.n[0] * k, p[1] + g.n[1] * k]
  const along = (p: Vec, k: number): Vec => [p[0] + g.d[0] * k, p[1] + g.d[1] * k]
  const flash = S.flashGood > 0 && S.touched === "scale"
  const edge = flash ? GREEN : CHALK
  const top = along(g.P(hi), g.tw ? g.tw * 0.7 : 10)
  if (Sc.tube) {
    // the tube is hollow: a thick outline, its inside cleared to the board; the bulb at the bottom
    const bulb = along(g.P(lo), -g.tw * 1.45)
    out.push(<line key="tbo" x1={bulb[0]} y1={bulb[1]} x2={top[0]} y2={top[1]} stroke={edge} strokeOpacity={0.6} strokeWidth={g.tw + 3} strokeLinecap="round" />)
    out.push(<circle key="tbb" cx={bulb[0]} cy={bulb[1]} r={g.tw * 1.05} fill={BG} stroke={edge} strokeOpacity={0.6} strokeWidth={1.5} />)
    out.push(<line key="tbi" x1={bulb[0]} y1={bulb[1]} x2={top[0]} y2={top[1]} stroke={BG} strokeWidth={g.tw} strokeLinecap="round" />)
    const lv = clamp(S.dl.sclv ?? Sc.level ?? lo, lo - 0.6, hi)
    const lt = g.P(lv)
    out.push(<circle key="tbq" cx={bulb[0]} cy={bulb[1]} r={g.tw * 0.8} fill={BLUE} fillOpacity={0.9} />)
    out.push(<line key="tbl" x1={bulb[0]} y1={bulb[1]} x2={lt[0]} y2={lt[1]} stroke={BLUE} strokeOpacity={0.9} strokeWidth={g.tw * 0.48} />)
  } else {
    const bot = along(g.P(lo), -10)
    out.push(<line key="ax" x1={bot[0]} y1={bot[1]} x2={top[0]} y2={top[1]} stroke={edge} strokeOpacity={0.75} strokeWidth={2} strokeLinecap="round" />)
  }
  // marks: a long one at every number, short ones between (when there is room), the longest at 0
  const step = Sc.tick
  if (g.unit * step >= 3.5 || step === Sc.every) {
    for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) {
      const vv = Number(v.toFixed(6))
      const big = Math.abs(vv / Sc.every - Math.round(vv / Sc.every)) < 1e-6
      const zero = Math.abs(vv) < 1e-9
      const p = g.P(vv)
      const k0 = g.tw ? g.tw / 2 + 2 : zero ? -10 : big ? -6 : -3.5
      const k1 = g.tw ? g.tw / 2 + (zero ? 12 : big ? 9 : 5) : zero ? 10 : big ? 6 : 3.5
      const a = off(p, k0), b = off(p, k1)
      out.push(<line key={`tk${vv}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={CHALK} strokeOpacity={zero ? 0.95 : big ? 0.7 : 0.4} strokeWidth={zero ? 2.4 : big ? 1.6 : 1.1} />)
    }
  }
  const side = g.tw ? g.tw / 2 : 0
  // braces on the left (over, lying)
  for (const b of Sc.braces) {
    const e = clamp((S.time - b.t0) / 0.6, 0, 1)
    if (e <= 0) continue
    const lane = g.lane0 + 12 + (b.lane ?? 0) * g.sz * 2.3
    const d = bracePath(off(g.P(b.lo), -lane), off(g.P(b.hi), -lane), [-g.n[0], -g.n[1]], 7)
    out.push(<path key={`br${b.id}`} d={d} fill="none" stroke={b.col} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" opacity={smooth(e)} />)
    if (b.pulse) out.push(<path key={`brp${b.id}`} d={d} fill="none" stroke={b.col} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">{breathe(0.1, 0.55, "1.5s")}</path>)
  }
  // moves: straight arrows grown at a steady pace; hops: arcs, a dot where each lands
  for (const m of Sc.moves) {
    const e = smooth(clamp((S.time - m.t0) / m.dur, 0, 1))
    if (e <= 0) continue
    const sg = Math.sign(m.to - m.from) || 1
    const dir: Vec = [g.d[0] * sg, g.d[1] * sg]
    if (m.arc) {
      const a = g.P(m.from), b = g.P(m.to)
      const h = Math.min(26, Math.abs(m.to - m.from) * g.unit * 0.5)
      const pts: string[] = []
      const n = Math.max(2, Math.ceil(24 * e))
      for (let i = 0; i <= n; i++) { const t = (e * i) / n; const q = off([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], -(side + 3 + Math.sin(t * Math.PI) * h)); pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`) }
      out.push(<polyline key={`mv${m.id}`} points={pts.join(" ")} fill="none" stroke={m.col} strokeWidth={2.3} strokeLinecap="round" />)
      if (e >= 1) out.push(<circle key={`mvd${m.id}`} cx={b[0]} cy={b[1]} r={4.5} fill={m.col} />)
      continue
    }
    const lane = g.lane0 + 18 + (m.lane ?? 0) * g.sz * 1.7
    const a = off(g.P(m.from), -lane), b = off(g.P(m.to), -lane)
    const tip: Vec = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]
    // faint ties from the arrow's ends back to the scale, so its start and end can be read
    const ta = off(g.P(m.from), -side - 3), tb = off(g.P(m.from + (m.to - m.from) * e), -side - 3)
    out.push(<line key={`mta${m.id}`} x1={ta[0]} y1={ta[1]} x2={a[0]} y2={a[1]} stroke={m.col} strokeOpacity={0.45} strokeWidth={1.2} strokeDasharray="3 3" />)
    out.push(<line key={`mtb${m.id}`} x1={tb[0]} y1={tb[1]} x2={tip[0]} y2={tip[1]} stroke={m.col} strokeOpacity={0.45} strokeWidth={1.2} strokeDasharray="3 3" />)
    out.push(<circle key={`mvs${m.id}`} cx={a[0]} cy={a[1]} r={3} fill={m.col} />)
    const hl = Math.min(9, Math.abs(m.to - m.from) * g.unit * e * 0.5)
    const base: Vec = [tip[0] - dir[0] * hl * 0.8, tip[1] - dir[1] * hl * 0.8]
    out.push(<line key={`mv${m.id}`} x1={a[0]} y1={a[1]} x2={base[0]} y2={base[1]} stroke={m.col} strokeWidth={2.6} strokeLinecap="round" />)
    if (hl > 2) out.push(headAt(tip, dir, hl, m.col, `mvh${m.id}`))
  }
  // points: a dot, ringed when tapped right; tappable ones breathe
  for (const q of Sc.pts) {
    const e = clamp((S.time - q.t0) / 0.45, 0, 1)
    if (e <= 0) continue
    const c = g.P(q.v)
    out.push(<circle key={`pt${q.id}`} cx={c[0]} cy={c[1]} r={6 * smooth(e)} fill={q.col} />)
    if (q.ring !== undefined) out.push(<PenRing key={`pr${q.id}`} k={`pr${q.id}`} c={c} r={13} t0={q.ring} now={S.time} col={q.ringCol ?? GREEN} />)
    else if (Sc.tap) out.push(<circle key={`pi${q.id}`} cx={c[0]} cy={c[1]} r={13} fill="none" stroke={YELLOW} strokeWidth={1.6}>{breathe(0.15, 0.75, "2s")}</circle>)
    if (q.pulse) out.push(<circle key={`pp${q.id}`} cx={c[0]} cy={c[1]} r={11} fill="none" stroke={q.col} strokeWidth={2}>{breathe(0.1, 0.8, "1.5s")}</circle>)
  }
  if (Sc.drag && Sc.level !== null) out.push(handle(g.P(clamp(S.dl.sclv ?? Sc.level, lo, hi)), S.drag?.kind === "scale", "sch"))
  return <g opacity={Sc.vis.v}>{out}</g>
}

/** The pattern table's arcs between answers (its rows are labels). */
function TblView({ S, L }: { S: Scene; L: Layout }) {
  const T = S.tbl
  if (!T || T.vis.v < 0.01 || !T.arcs.length) return null
  const g = tblGeom(S, T, drawnBox(S, L, "tbl"))
  const out: React.ReactNode[] = []
  const wMax = Math.max(0, ...T.rows.map(r => measure(r.r, g.sz).w))
  const x = g.eqX + g.sz * 0.6 + wMax + g.sz * 0.35
  for (const a of T.arcs) {
    const e = smooth(clamp((S.time - a.t0) / 0.6, 0, 1))
    if (e <= 0) continue
    const y0 = g.y(a.from) + g.sz * 0.1, y1 = g.y(a.to) - g.sz * 0.1
    const bow = g.sz * 0.9
    const pts: string[] = []
    for (let i = 0; i <= 20; i++) { const t = (e * i) / 20; const q: Vec = [x + Math.sin(t * Math.PI) * bow, y0 + (y1 - y0) * t]; pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`) }
    out.push(<polyline key={`ta${a.from}-${a.to}`} points={pts.join(" ")} fill="none" stroke={a.col} strokeWidth={2.2} strokeLinecap="round" />)
    if (e >= 0.98) out.push(headAt([x, y1], [-0.35, Math.sign(y1 - y0) * 0.94], 8, a.col, `tah${a.from}-${a.to}`))
  }
  return <g opacity={T.vis.v}>{out}</g>
}

/** Sweets: loose ones in yellow, packs as blue boxes of chalk sweets; packs made from the loose ones are pink. */
function PacksView({ S, L }: { S: Scene; L: Layout }) {
  const P = S.packs
  if (!P || P.vis.v < 0.01) return null
  const g = packsGeom(S, P, drawnBox(S, L, "packs"))
  const out: React.ReactNode[] = []
  if (!P.extra) for (let i = 0; i < P.loose; i++) {
    const c = g.looseX(i)
    out.push(<circle key={`ls${i}`} cx={c[0]} cy={c[1]} r={g.r * 1.15} fill={YELLOW} fillOpacity={0.9} />)
    if (P.lit === "loose" || P.lit === "all") out.push(<circle key={`lsl${i}`} cx={c[0]} cy={c[1]} r={g.r * 1.15 + 6} fill="none" stroke={YELLOW} strokeWidth={1.8}>{breathe(0.15, 0.8, "1.6s")}</circle>)
  }
  for (let k = 0; k < g.nPacks; k++) {
    const isNew = k < P.extra
    const col = isNew ? PINK : BLUE
    const e = clamp((S.time - P.t0 - (isNew ? 0.3 + k * 0.35 : 0)) / 0.5, 0, 1)
    if (e <= 0) continue
    const x = g.packX(k), y = g.cy - g.ph / 2
    out.push(<rect key={`pk${k}`} x={x} y={y} width={g.pw} height={g.ph} rx={g.pw * 0.14} fill={col} fillOpacity={0.07 * e} stroke={col} strokeWidth={2} opacity={e} />)
    for (let j = 0; j < P.per; j++) { const c = g.sweet(k, j); out.push(<circle key={`ps${k}-${j}`} cx={c[0]} cy={c[1]} r={g.r} fill={CHALK} fillOpacity={0.85 * e} />) }
    const lit = P.lit === "all" || (P.lit === "packs" && !isNew)
    if (lit) out.push(<rect key={`pkl${k}`} x={x - 4} y={y - 4} width={g.pw + 8} height={g.ph + 8} rx={g.pw * 0.18} fill="none" stroke={col} strokeWidth={1.8}>{breathe(0.15, 0.8, "1.6s")}</rect>)
  }
  return <g opacity={P.vis.v}>{out}</g>
}

/** The decimal column: a lit column of places, rows ringed when tapped, tappable rows breathe. */
function DColView({ S, L }: { S: Scene; L: Layout }) {
  const D = S.dcol
  if (!D || D.vis.v < 0.01) return null
  const g = dcolGeom(S, D, drawnBox(S, L, "dcol"))
  const out: React.ReactNode[] = []
  const ys = D.rows.map((r, i) => S.dl[`dr:${r.id}`] ?? g.y(i))
  const x0 = (D.rows.some(r => r.tex) ? g.leftX - Math.max(...D.rows.map(r => (r.tex ? measure(r.tex, g.sz * 0.9).w : 0))) : g.ptX - g.pw / 2 - g.intMax * g.dw) - g.sz * 0.35
  const x1 = g.ptX + g.pw / 2 + g.fracMax * g.dw + g.sz * 0.35
  if (D.lit !== null && ys.length) {
    const cx = g.ptX + g.pw / 2 + D.lit * g.dw
    out.push(<rect key="dlit" x={cx - 3} y={Math.min(...ys) - g.rowH * 0.48} width={g.dw + 6} height={Math.max(...ys) - Math.min(...ys) + g.rowH * 0.96} rx={8} fill={YELLOW} fillOpacity={0.06} stroke={YELLOW} strokeWidth={1.6}>{breathe(0.35, 0.95, "1.8s")}</rect>)
  }
  D.rows.forEach((r, i) => {
    const y = ys[i]
    if (r.ring !== undefined) {
      const e = clamp((S.time - r.ring) / 0.45, 0, 1)
      out.push(<rect key={`dr${r.id}`} x={x0} y={y - g.rowH * 0.44} width={x1 - x0} height={g.rowH * 0.88} rx={10} fill={GREEN} fillOpacity={0.05 * e} stroke={GREEN} strokeWidth={2} opacity={e} />)
    } else if (D.tap) out.push(<rect key={`dt${r.id}`} x={x0} y={y - g.rowH * 0.44} width={x1 - x0} height={g.rowH * 0.88} rx={10} fill={CHALK} fillOpacity={0.03} stroke={YELLOW} strokeWidth={1.3}>{breathe(0.1, 0.5, "2.2s")}</rect>)
  })
  return <g opacity={D.vis.v}>{out}</g>
}

/** Algebra tiles: bars, squares and units; hollow when negative; a filled bar shows its unit cells; a balance under them when there is one. */
function ATilesView({ S, L }: { S: Scene; L: Layout }) {
  const T = S.atiles
  if (!T || T.vis.v < 0.01) return null
  const g = atilesGeom(S, T, drawnBox(S, L, "atiles"))
  const out: React.ReactNode[] = []
  if (T.balance) {
    const pl = g.panAt("L"), pr = g.panAt("R")
    const level = Math.abs(S.dl.btilt ?? T.balance.tilt) < 0.03
    const col = level && S.flashGood > 0 && S.touched === "atiles" ? GREEN : CHALK
    out.push(<path key="bf" d={`M ${g.cx} ${g.beamY} L ${g.cx - 22} ${g.beamY + 46} L ${g.cx + 22} ${g.beamY + 46} Z`} fill={CHALK} fillOpacity={0.06} stroke={CHALK} strokeOpacity={0.6} strokeWidth={1.6} strokeLinejoin="round" />)
    out.push(<line key="bb" x1={pl[0]} y1={pl[1]} x2={pr[0]} y2={pr[1]} stroke={col} strokeWidth={3} strokeLinecap="round" />)
    out.push(<circle key="bp" cx={g.cx} cy={g.beamY} r={4.5} fill={CHALK} />)
    // a flat tray under each side's tiles (its lips turned up), on a short post at the beam's end
    for (const [k, pc] of [["L", pl], ["R", pr]] as ["L" | "R", Vec][]) {
      const h = g.pw[k] / 2, y = pc[1] - 7
      out.push(<path key={`pan${k}`} d={`M ${pc[0] - h - 5} ${y - 6} L ${pc[0] - h} ${y} L ${pc[0] + h} ${y} L ${pc[0] + h + 5} ${y - 6}`} fill="none" stroke={col} strokeOpacity={0.85} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />)
      out.push(<line key={`post${k}`} x1={pc[0]} y1={y} x2={pc[0]} y2={pc[1]} stroke={col} strokeOpacity={0.6} strokeWidth={2} />)
    }
  }
  const tile = (t: ATile, x: number, y: number, [l, h]: [number, number], u: number, e: number, id: string) => {
    const w = l * u, hh = h * u, col = t.k === "y" ? PINK : t.k === "1" ? YELLOW : BLUE
    const fo = t.neg ? 0.04 : t.k === "1" ? 0.5 : t.k === "x2" ? 0.14 : 0.24
    // (on a balance the beam goes behind them)
    if (T.balance) out.push(<rect key={`tb${id}`} x={x + 1} y={y + 1} width={Math.max(1, w - 2)} height={hh - 2} rx={Math.min(5, u * 0.18)} fill={BG} opacity={e} />)
    out.push(<rect key={`tl${id}`} x={x + 1} y={y + 1} width={Math.max(1, w - 2)} height={hh - 2} rx={Math.min(5, u * 0.18)} fill={col} fillOpacity={fo} stroke={col} strokeWidth={t.neg ? 1.8 : 2} strokeDasharray={t.neg ? "5 4" : undefined} opacity={e} />)
    // (the lines that cut it into units leave room for the number in its middle)
    if (t.fill !== undefined && t.k !== "1") {
      const num = tileNum(S, t, u), long = String(t.k === "x2" ? t.fill * t.fill : t.fill).length * num * 0.27 + 3, tall = num * 0.5 + 2, cx = x + w / 2, cy = y + hh / 2
      const cut = (key: string, a: Vec, b: Vec, c: number, r: number, across: boolean) => {
        const k = across ? 0 : 1, parts: [number, number][] = r > 0 ? [[a[k], c - r], [c + r, b[k]]] : [[a[k], b[k]]]
        parts.forEach(([p, q], j) => { if (q - p > 2) out.push(<line key={`${key}${j}`} x1={across ? p : a[0]} y1={across ? a[1] : p} x2={across ? q : b[0]} y2={across ? b[1] : q} stroke={CHALK} strokeOpacity={0.4 * e} strokeWidth={1.2} />) })
      }
      for (let i = 1; i < Math.round(l); i++) {
        const px = x + i * u, py = y + i * u
        cut(`tc${id}${i}-`, [px, y + 3], [px, y + hh - 3], cy, Math.abs(px - cx) < long ? tall : 0, false)
        if (t.k === "x2") cut(`tr${id}${i}-`, [x + 3, py], [x + w - 3, py], cx, Math.abs(py - cy) < tall ? long : 0, true)
      }
    }
  }
  for (const q of T.gone) { const e = 1 - smooth(Math.min(1, (S.time - q.t0) / TILE_OUT)); if (e > 0.01) tile(q.t, q.at[0], q.at[1], q.size, q.u, e * tileShow(S, q.t), `${q.t.id}~${q.t0}`) }
  for (const t of T.tiles) {
    const x = S.dl[`ta:${t.id}x`], y = S.dl[`ta:${t.id}y`]
    if (x === undefined) continue
    const [l, h] = tileSize(S, t)
    const w = l * g.u, hh = h * g.u
    const e = tileShow(S, t)
    if (e <= 0.01) continue
    const col = t.k === "y" ? PINK : t.k === "1" ? YELLOW : BLUE
    tile(t, x, y, [l, h], g.u, e, t.id)
    if (T.tap && !t.meet && t.off === undefined) out.push(<rect key={`tt${t.id}`} x={x - 4} y={y - 4} width={w + 8} height={hh + 8} rx={7} fill="none" stroke={YELLOW} strokeWidth={1.4}>{breathe(0.1, 0.55, "2.2s")}</rect>)
    if (t.lit) out.push(<rect key={`tg${t.id}`} x={x - 3} y={y - 3} width={w + 6} height={hh + 6} rx={7} fill="none" stroke={col} strokeWidth={2}>{breathe(0.15, 0.85, "1.5s")}</rect>)
  }
  // the yellow dot to drag: a bar's end, a square's corner, or under the last row
  const end = T.pull && T.tiles.some(t => t.id === T.pull!.id && tileShow(S, t) > 0.01) ? pullEnd(S) : null
  if (end) out.push(handle(end, S.drag?.kind === "atile", "atp"))
  return <g opacity={T.vis.v}>{out}</g>
}

/** The area box: the rectangle, its parts, a lit part breathing. */
function ABoxView({ S, L }: { S: Scene; L: Layout }) {
  const A = S.abox
  if (!A || A.vis.v < 0.01) return null
  const g = aboxGeom(S, A, drawnBox(S, L, "abox"))
  const out: React.ReactNode[] = []
  A.rows.forEach((r, i) => A.cols.forEach((c, j) => {
    const x0 = g.xs[j], x1 = g.xs[j + 1], y0 = g.ys[i], y1 = g.ys[i + 1]
    const tint = c.col === YELLOW && r.col === YELLOW ? YELLOW : c.col === PINK || r.col === PINK ? PINK : BLUE
    const written = !!A.cells[i]?.[j]
    out.push(<rect key={`ab${i}-${j}`} x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={tint} fillOpacity={written ? 0.08 : 0.02} />)
    if (A.lit.includes(`${i}-${j}`)) out.push(<rect key={`abl${i}-${j}`} x={x0 + 4} y={y0 + 4} width={x1 - x0 - 8} height={y1 - y0 - 8} rx={6} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.3, 1, "1.6s")}</rect>)
  }))
  out.push(<rect key="abo" x={g.x0} y={g.y0} width={g.W} height={g.H} fill="none" stroke={S.flashGood > 0 && S.touched === "abox" ? GREEN : CHALK} strokeOpacity={0.85} strokeWidth={2.2} />)
  for (let j = 1; j < A.cols.length; j++) out.push(<line key={`abv${j}`} x1={g.xs[j]} y1={g.y0} x2={g.xs[j]} y2={g.y0 + g.H} stroke={CHALK} strokeOpacity={0.55} strokeWidth={1.6} />)
  for (let i = 1; i < A.rows.length; i++) out.push(<line key={`abh${i}`} x1={g.x0} y1={g.ys[i]} x2={g.x0 + g.W} y2={g.ys[i]} stroke={CHALK} strokeOpacity={0.55} strokeWidth={1.6} />)
  // the sides' lengths: a short tick at each cut along the top and the left
  A.cols.forEach((c, j) => out.push(<line key={`abct${j}`} x1={g.xs[j] + 3} y1={g.y0 - 6} x2={g.xs[j + 1] - 3} y2={g.y0 - 6} stroke={c.ask ? PINK : c.col} strokeOpacity={0.8} strokeWidth={2} strokeLinecap="round" />))
  A.rows.forEach((r, i) => out.push(<line key={`abrt${i}`} x1={g.x0 - 6} y1={g.ys[i] + 3} x2={g.x0 - 6} y2={g.ys[i + 1] - 3} stroke={r.ask ? PINK : r.col} strokeOpacity={0.8} strokeWidth={2} strokeLinecap="round" />))
  return <g opacity={A.vis.v}>{out}</g>
}

/** The inequality number line: the line and its marks, then rays (a thick line from each circle, an arrow off an open end), the student's own circles and direction, picked integers and points. */
/** The graph: a faint grid, the axes, the curve drawn left to right, its marked points. */
function CurveView({ S, L }: { S: Scene; L: Layout }) {
  const C = S.curve
  if (!C || C.vis.v < 0.01) return null
  const g = curveGeom(S, C, drawnBox(S, L, "curve"))
  const out: React.ReactNode[] = []
  for (let x = Math.ceil(C.x0); x <= C.x1; x++) out.push(<line key={`gx${x}`} x1={g.P(x, 0)[0]} y1={g.Y0} x2={g.P(x, 0)[0]} y2={g.Y1} stroke={GRID} strokeWidth={1} />)
  for (let y = Math.ceil(C.y0); y <= C.y1; y++) out.push(<line key={`gy${y}`} x1={g.X0} y1={g.P(0, y)[1]} x2={g.X1} y2={g.P(0, y)[1]} stroke={GRID} strokeWidth={1} />)
  const ax = C.y0 <= 0 && C.y1 >= 0 ? 0 : C.y0
  const ay = C.x0 <= 0 && C.x1 >= 0 ? 0 : C.x0
  const lit = C.axisLit || C.tap
  out.push(<line key="ax" x1={g.X0} y1={g.P(0, ax)[1]} x2={g.X1 + 8} y2={g.P(0, ax)[1]} stroke={lit ? YELLOW : AXIS} strokeWidth={lit ? 3 : 2}>{lit ? breathe(0.55, 1, "1.8s") : null}</line>)
  out.push(<line key="ay" x1={g.P(ay, 0)[0]} y1={g.Y1} x2={g.P(ay, 0)[0]} y2={g.Y0 - 8} stroke={AXIS} strokeWidth={2} />)
  // the curve, drawn from left to right over 1.6 s, kept inside the grid
  const e = smooth(clamp((S.time - C.t0) / 1.6, 0, 1))
  if (e > 0) {
    const xe = C.x0 + (C.x1 - C.x0) * e
    const n = 120
    let d = ""
    let pen = false
    for (let i = 0; i <= n; i++) {
      const x = C.x0 + ((xe - C.x0) * i) / n
      const y = curveY(C, x)
      if (y < C.y0 - 0.02 || y > C.y1 + 0.02) { pen = false; continue }
      const [px, py] = g.P(x, y)
      d += `${pen ? "L" : "M"} ${px.toFixed(1)} ${py.toFixed(1)} `
      pen = true
    }
    out.push(<path key="cv" d={d} fill="none" stroke={C.col} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />)
  }
  for (const q of C.pts) {
    const u = clamp((S.time - q.t0) / 0.4, 0, 1)
    if (u <= 0) continue
    const [px, py] = g.P(q.x, q.y)
    out.push(<circle key={`p${q.id}`} cx={px} cy={py} r={7 * (1 + 0.4 * Math.sin(Math.PI * u))} fill={q.col} opacity={u} />)
  }
  return <g opacity={C.vis.v}>{out}</g>
}

function SeqView({ S, L }: { S: Scene; L: Layout }) {
  const Q = S.seq
  if (!Q || Q.vis.v < 0.01) return null
  const g = seqGeom(S, Q, drawnBox(S, L, "seq"), L)
  const out: React.ReactNode[] = []
  const sz = g.size
  // the counters of each pattern, standing on one line, each over its own column
  for (const p of g.pats) {
    const pw = Math.max(1, ...p.dots.map(d => d.x + 1)), ph = Math.max(1, ...p.dots.map(d => d.y + 1))
    const left = g.x(p.i) - ((pw - 1) * g.d) / 2, top = g.patTop + (g.patH - ph) * g.d + g.d * 0.5
    p.dots.forEach((d, k) => {
      const u = clamp((S.time - p.t0 - k * 0.025) / 0.3, 0, 1)
      if (u <= 0) return
      out.push(<circle key={`sd${p.n}-${k}`} cx={left + d.x * g.d} cy={top + d.y * g.d} r={g.d * 0.36 * (1 + 0.25 * Math.sin(Math.PI * u))} fill={d.col} opacity={u} />)
    })
  }
  // a cell to tap glows yellow; a lit cell has a yellow box; a ringed one a green ring
  for (const r of g.rows) {
    const y = g.rowY[r.id]
    r.cells.forEach((c, i) => {
      if (c === null) return
      const key = `${r.id}:${i}`
      const box = (col: string, k: string, extra?: React.ReactNode) => <rect key={k} x={g.x(i) - g.colW * 0.42} y={y - sz * 0.78} width={g.colW * 0.84} height={sz * 1.56} rx={sz * 0.35} fill="none" stroke={col} strokeWidth={2}>{extra}</rect>
      if (Q.ring.includes(key)) out.push(box(GREEN, `sr${key}`))
      else if (r.lit?.includes(i)) out.push(box(YELLOW, `sl${key}`, breathe(0.45, 1, "1.8s")))
      else if (Q.tap === r.id) out.push(box(YELLOW, `st${key}`, breathe(0.12, 0.4, "2.2s")))
    })
  }
  // hops over the terms, drawn from one term to the next, with an arrowhead where they land
  for (const h of g.hops) {
    const p = g.hop(h)
    const e = smooth(clamp((S.time - h.t0) / 0.6, 0, 1))
    if (e <= 0) continue
    const cx = (p.xa + p.xb) / 2, cy = p.yb + p.dir * sz * 1.05
    let d = ""
    for (let k = 0; k <= 24; k++) {
      const u = (k / 24) * e, q = 1 - u
      const px = q * q * p.xa + 2 * q * u * cx + u * u * p.xb, py = q * q * p.yb + 2 * q * u * cy + u * u * p.yb
      d += `${k ? "L" : "M"} ${px.toFixed(1)} ${py.toFixed(1)} `
    }
    out.push(<path key={`sh${h.row}-${h.i}-${h.level ?? 0}`} d={d} fill="none" stroke={h.col} strokeWidth={2} strokeLinecap="round" />)
    if (e >= 1) out.push(<path key={`sha${h.row}-${h.i}-${h.level ?? 0}`} d={`M ${p.xb} ${p.yb} l ${-sz * 0.3} ${p.dir * sz * 0.18} M ${p.xb} ${p.yb} l ${sz * 0.02} ${p.dir * sz * 0.34}`} stroke={h.col} strokeWidth={2} strokeLinecap="round" fill="none" />)
  }
  // arrows down from one row to the next
  for (const q of Q.downs) {
    if (g.rowY[q.from] === undefined || g.rowY[q.to] === undefined) continue
    const ya = g.rowY[q.from] + sz * 0.62, yb = g.rowY[q.to] - sz * 0.72
    const e = smooth(clamp((S.time - q.t0) / 0.6, 0, 1))
    if (e <= 0) continue
    const x = g.x(q.i), ye = ya + (yb - ya) * e
    out.push(<line key={`sv${q.from}-${q.to}-${q.i}`} x1={x} y1={ya} x2={x} y2={ye} stroke={q.col} strokeWidth={2} strokeLinecap="round" />)
    if (e >= 1) out.push(<path key={`sva${q.from}-${q.to}-${q.i}`} d={`M ${x - sz * 0.22} ${yb - sz * 0.26} L ${x} ${yb} L ${x + sz * 0.22} ${yb - sz * 0.26}`} stroke={q.col} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />)
  }
  return <g opacity={Q.vis.v}>{out}</g>
}

function ILineView({ S, L }: { S: Scene; L: Layout }) {
  const I = S.iline
  if (!I || I.vis.v < 0.01) return null
  const g = ilineGeom(S, I, drawnBox(S, L, "iline"))
  const out: React.ReactNode[] = []
  const xl = g.x0 - 22, xr = g.x1 + 22
  out.push(<line key="ax" x1={xl} y1={g.y} x2={xr} y2={g.y} stroke={CHALK} strokeOpacity={0.6} strokeWidth={2} />)
  out.push(<path key="axr" d={`M ${xr + 9} ${g.y} L ${xr - 2} ${g.y - 6} L ${xr - 2} ${g.y + 6} Z`} fill={CHALK} fillOpacity={0.6} />)
  for (const { v, e } of g.marks) out.push(<line key={`t${v}`} x1={g.P(v)[0]} y1={g.y - 7} x2={g.P(v)[0]} y2={g.y + 7} stroke={CHALK} strokeOpacity={0.55 * e} strokeWidth={1.6} />)
  // a stretch of the line, grown over e (0 to 1) from `from` towards `to`, an arrow at an open end
  const span = (key: string, from: number, to: number, col: string, e: number, arrow: boolean) => {
    const xa = from, xb = from + (to - from) * e
    out.push(<line key={key} x1={xa} y1={g.y} x2={xb} y2={g.y} stroke={col} strokeWidth={5} strokeLinecap="round" />)
    if (arrow && e > 0.98) { const s = Math.sign(to - from); out.push(<path key={`${key}a`} d={`M ${xb + s * 12} ${g.y} L ${xb - s * 2} ${g.y - 8} L ${xb - s * 2} ${g.y + 8} Z`} fill={col} />) }
  }
  const circle = (key: string, v: number, filled: boolean, col: string, e: number, fillT?: number) => {
    if (e <= 0) return
    const [x, y] = g.P(v)
    const pop = fillT !== undefined ? 1 + 0.35 * Math.sin(Math.PI * clamp((S.time - fillT) / 0.45, 0, 1)) : 1
    out.push(<circle key={key} cx={x} cy={y} r={g.r * (0.6 + 0.4 * e) * pop} fill={filled ? col : BG} stroke={col} strokeWidth={2.6} opacity={e} />)
  }
  const ray = (r: IRay, k = "") => {
    const e = smooth(clamp((S.time - r.t0) / 1.3, 0, 1)), cap = clamp((S.time - (r.capT ?? r.t0)) / 0.35, 0, 1)
    const lo = r.lo === null ? xl : g.P(r.lo)[0], hi = r.hi === null ? xr : g.P(r.hi)[0]
    if (r.lo !== null) span(`rl${r.id}${k}`, lo, r.hi === null ? hi : (lo + hi) / 2, r.col, e, r.hi === null)
    if (r.hi !== null) span(`rh${r.id}${k}`, hi, r.lo === null ? lo : (lo + hi) / 2, r.col, e, r.lo === null)
    if (r.lo !== null && r.loIn !== null) circle(`cl${r.id}${k}`, r.lo, r.loIn, r.col, cap, r.capT)
    if (r.hi !== null && r.hiIn !== null) circle(`ch${r.id}${k}`, r.hi, r.hiIn, r.col, cap, r.capT)
  }
  const pick = (v: number, u: number, k = "") => out.push(<circle key={`pk${v}${k}`} cx={g.P(v)[0]} cy={g.y} r={g.r * 0.85 * (1 + 0.4 * Math.sin(Math.PI * u))} fill={YELLOW} stroke={YELLOW} strokeWidth={2} />)
  // what has gone fades where it was
  I.gone.forEach((q, i) => {
    const o = 1 - smooth(clamp((S.time - q.t0) / 0.45, 0, 1))
    if (o <= 0) return
    const n = out.length
    for (const r of q.rays) ray(r, `~${i}`)
    if (q.ends.length === 1 && q.dir) span(`gd${i}`, g.P(q.ends[0].v)[0], q.dir > 0 ? xr : xl, q.col, 1, true)
    if (q.ends.length === 2) span(`gd${i}`, g.P(q.ends[0].v)[0], g.P(q.ends[1].v)[0], q.col, 1, false)
    q.ends.forEach((e, j) => circle(`ge${i}-${j}`, e.v, e.filled, q.col, 1))
    for (const v of q.picks) pick(v, 1, `~${i}`)
    for (const p of q.pts ?? []) out.push(<circle key={`gp${i}-${p.id}`} cx={g.P(p.v)[0]} cy={g.y} r={g.r * 0.8} fill={p.col} />)
    out.push(<g key={`gone${i}`} opacity={o}>{out.splice(n)}</g>)
  })
  for (const r of I.rays) ray(r)
  // the student's own: a stretch between two circles, or from one circle the way they chose
  const endX = (e: { v: number }) => g.P(S.dl[`ie:${I.ends.findIndex(q => q.v === e.v)}`] ?? e.v)[0]
  if (I.ends.length === 2) {
    const [a, b] = [...I.ends].sort((p, q) => p.v - q.v)
    const e = smooth(clamp((S.time - Math.max(a.t0, b.t0)) / 1.2, 0, 1))
    const xa = endX(a), xb = endX(b)
    span("ea", xa, (xa + xb) / 2, I.col, e, false); span("eb", xb, (xa + xb) / 2, I.col, e, false)
  } else if (I.ends.length === 1 && I.dir !== 0) {
    const e = smooth(clamp((S.time - I.dirT0) / 1.3, 0, 1))
    span("ed", endX(I.ends[0]), I.dir > 0 ? xr : xl, I.col, e, true)
  }
  I.ends.forEach((en, k) => {
    circle(`ec${k}`, S.dl[`ie:${k}`] ?? en.v, en.filled, I.col, clamp((S.time - en.t0) / 0.35, 0, 1), en.fillT)
    if (I.tap === "circles" || (I.tap === "draw" && S.drag?.kind !== "iline")) out.push(<circle key={`ei${k}`} cx={endX(en)} cy={g.y} r={g.r + 8} fill="none" stroke={YELLOW} strokeWidth={1.6}>{breathe(0.15, 0.7, "1.8s")}</circle>)
  })
  // which way? a faint arrow each side of the circle, breathing
  if ((I.tap === "side" || (I.tap === "draw" && I.n === 1 && !I.dir)) && I.ends.length === 1) {
    const x = endX(I.ends[0])
    for (const s of [-1, 1]) out.push(<path key={`sd${s}`} d={`M ${x + s * 50} ${g.y - 36} L ${x + s * 72} ${g.y - 24} L ${x + s * 50} ${g.y - 12}`} fill="none" stroke={YELLOW} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">{breathe(0.2, 0.9, "1.6s")}</path>)
  }
  // numbers that can be tapped breathe faintly under their marks
  if (I.tap === "ints" || I.tap === "vals" || (I.tap === "draw" && I.ends.length < (I.n ?? 1))) for (let v = Math.ceil(I.a); v <= I.b; v++) if (!I.picks.includes(v)) out.push(<circle key={`ti${v}`} cx={g.P(v)[0]} cy={g.y} r={g.r * 0.7} fill="none" stroke={YELLOW} strokeWidth={1.3}>{breathe(0.08, 0.45, "2.2s")}</circle>)
  for (const v of I.picks) {
    pick(v, clamp((S.time - (I.pickT[v] ?? -9)) / 0.4, 0, 1))
  }
  for (const v of I.rings) out.push(<circle key={`rg${v}`} cx={g.P(v)[0]} cy={g.y} r={g.r + 9} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.2, 0.9, "1.5s")}</circle>)
  for (const q of I.pts) {
    if (q.dot === false) continue
    const x = g.P(S.dl[`ip:${q.id}`] ?? q.v)[0]
    out.push(<circle key={`pt${q.id}`} cx={x} cy={g.y} r={g.r * 0.8} fill={q.col} opacity={clamp((S.time - q.t0) / 0.5, 0, 1)} />)
  }
  return <g opacity={I.vis.v}>{out}</g>
}

/** The function machine: the subject, its steps in boxes, the answer, arrows between; the undo row under it with arrows the other way, each undo joined to the step it undoes. */
function FMachView({ S, L }: { S: Scene; L: Layout }) {
  const F = S.fmach
  if (!F || F.vis.v < 0.01) return null
  const g = fmachGeom(S, F, drawnBox(S, L, "fmach"))
  const out: React.ReactNode[] = []
  // (the ring belongs to the place: it stays, and changes colour and width smoothly, while the value in it changes)
  const calm = { transition: "stroke .4s, fill .4s" }
  const shape = (b: FBox, i: number, y: number, k: string) => {
    const e = clamp((S.time - (b.p0 ?? b.t0)) / 0.5, 0, 1)
    const x = g.x(i)
    if (b.kind === "op") out.push(<rect key={k} x={x - g.opW / 2} y={y - g.opH / 2} width={g.opW} height={g.opH} rx={10} fill={b.col} fillOpacity={0.1} stroke={b.col} strokeWidth={2} opacity={e} style={calm} />)
    else out.push(<rect key={k} x={x - half(b)} y={y - g.valR} width={half(b) * 2} height={g.valR * 2} rx={g.valR} fill={b.col} fillOpacity={0.08} stroke={b.col} strokeOpacity={0.8} strokeWidth={1.8} opacity={e} style={calm} />)
    if (b.lit) out.push(<rect key={`${k}l`} x={x - half(b) - 5} y={y - (b.kind === "op" ? g.opH / 2 : g.valR) - 5} width={half(b) * 2 + 10} height={(b.kind === "op" ? g.opH : g.valR * 2) + 10} rx={13} fill="none" stroke={b.col} strokeWidth={2}>{breathe(0.2, 0.9, "1.5s")}</rect>)
    if (F.tap && b.kind === "op" && y === g.yTop) out.push(<rect key={`${k}t`} x={x - g.opW / 2 - 6} y={y - g.opH / 2 - 6} width={g.opW + 12} height={g.opH + 12} rx={14} fill="none" stroke={YELLOW} strokeWidth={1.4}>{breathe(0.1, 0.55, "2.2s")}</rect>)
  }
  const half = (b: FBox) => S.dl[`fmw:${F.bot.includes(b) || F.gone?.bot.includes(b) ? "b" : "t"}${fmPlace(b.id)}`] ?? fmHalf(b, g)
  const arrow = (k: string, xa: number, xb: number, y: number, e: number) => {
    if (e <= 0) return
    const s = Math.sign(xb - xa), xe = xa + (xb - xa) * e
    out.push(<line key={k} x1={xa} y1={y} x2={xe} y2={y} stroke={CHALK} strokeOpacity={0.6} strokeWidth={1.8} />)
    out.push(<path key={`${k}h`} d={`M ${xe} ${y} L ${xe - s * 8} ${y - 5} L ${xe - s * 8} ${y + 5} Z`} fill={CHALK} fillOpacity={0.6 * e} />)
  }
  F.top.forEach((b, i) => {
    shape(b, i, g.yTop, `ft${fmPlace(b.id)}`)
    const n = F.top[i + 1]
    if (n) arrow(`fa${i}`, g.x(i) + half(b) + 4, g.x(i + 1) - half(n) - 4, g.yTop, clamp((S.time - (n.p0 ?? n.t0) + 0.2) / 0.5, 0, 1))
  })
  const under = (row: (FBox | null)[]) => row.forEach((b, i) => {
    if (!b) return
    shape(b, i, g.yBot, `fb${fmPlace(b.id)}`)
    const n = row[i + 1], e = S.time - (b.p0 ?? b.t0)
    if (n) arrow(`fr${i}`, g.x(i + 1) - half(n) - 4, g.x(i) + half(b) + 4, g.yBot, clamp((e + 0.2) / 0.5, 0, 1))
    // an undo joined to the step it undoes
    const t = F.top[i]
    if (b.kind === "op" && t) out.push(<line key={`fj${i}`} x1={g.x(i)} y1={g.yTop + g.opH / 2 + 5} x2={g.x(i)} y2={g.yBot - g.opH / 2 - 5} stroke={b.col} strokeOpacity={0.55 * clamp(e / 0.5, 0, 1)} strokeWidth={1.6} strokeDasharray="4 5" />)
  })
  under(F.bot)
  // an undo row that is no longer there fades
  const left = F.gone ? 1 - smooth(clamp((S.time - F.gone.t0) / 0.35, 0, 1)) : 0
  if (F.gone && left > 0) {
    const from = out.length
    under(F.gone.bot)
    const old = out.splice(from)
    out.push(<g key="fgone" opacity={left}>{old}</g>)
  }
  return <g opacity={F.vis.v}>{out}</g>
}

/** The double number line: two matched lines, pairs joined by dashed lines, arrows over the top line and under the bottom one. */
function DLineView({ S, L }: { S: Scene; L: Layout }) {
  const D = S.dline
  if (!D || D.vis.v < 0.01) return null
  const g = dlineGeom(S, D, drawnBox(S, L, "dline"))
  const out: React.ReactNode[] = []
  for (const [y, col, k] of [[g.yA, D.aCol, "a"], [g.yB, D.bCol, "b"]] as [number, string, string][]) {
    out.push(<line key={`dl${k}`} x1={g.x0} y1={y} x2={g.x1 + 6} y2={y} stroke={col} strokeOpacity={0.85} strokeWidth={2.2} strokeLinecap="round" />)
    out.push(<line key={`dz${k}`} x1={g.x0} y1={y - 7} x2={g.x0} y2={y + 7} stroke={QUIET} strokeWidth={1.6} />)
  }
  for (const p of D.pairs) {
    const e = clamp((S.time - p.t0) / 0.6, 0, 1)
    if (e <= 0) continue
    const x = g.X(p.b)
    const col = p.col ?? CHALK
    out.push(<line key={`dta${p.id}`} x1={x} y1={g.yA - 8} x2={x} y2={g.yA + 8} stroke={D.aCol} strokeWidth={2} opacity={e} />)
    out.push(<line key={`dtb${p.id}`} x1={x} y1={g.yB - 8} x2={x} y2={g.yB + 8} stroke={D.bCol} strokeWidth={2} opacity={e} />)
    out.push(<line key={`dj${p.id}`} x1={x} y1={g.yA + 10} x2={x} y2={g.yA + 10 + (g.yB - g.yA - 20) * e} stroke={col} strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="5 5" />)
    if (p.pulse) out.push(<rect key={`dp${p.id}`} x={x - 22} y={g.yA - g.sz * 1.7} width={44} height={g.yB - g.yA + g.sz * 3.5} rx={10} fill="none" stroke={CHALK} strokeWidth={1.8}>{breathe(0.1, 0.8, "1.6s")}</rect>)
  }
  for (const h of D.hops) {
    const pa = D.pairs.find(p => p.id === h.from), pb = D.pairs.find(p => p.id === h.to)
    if (!pa || !pb) continue
    const e = clamp((S.time - h.t0) / 0.9, 0, 1)
    const xa = g.X(pa.b), xb = g.X(pb.b)
    const inset = Math.min(10, Math.abs(xb - xa) * 0.15) * Math.sign(xb - xa)
    curveArrow(out, [xa + inset, g.yA - g.sz * 1.8], [xb - inset, g.yA - g.sz * 1.8], -g.sz * 1.4, e, `dha${h.from}-${h.to}`, h.col, Math.max(6, g.sz * 0.34))
    if (g.mirror) curveArrow(out, [xa + inset, g.yB + g.sz * 1.85], [xb - inset, g.yB + g.sz * 1.85], g.sz * 1.4, e, `dhb${h.from}-${h.to}`, h.col, Math.max(6, g.sz * 0.34))
  }
  return <g opacity={D.vis.v}>{out}</g>
}

/** The year chart: columns on a floor, pieces stacked in them, arrows between their tops, brackets and a target line. */
function YearsView({ S, L }: { S: Scene; L: Layout }) {
  const Y = S.years
  if (!Y || Y.vis.v < 0.01) return null
  const g = yearsGeom(S, Y, drawnBox(S, L, "years"))
  const out: React.ReactNode[] = []
  const flash = S.flashGood > 0 && S.touched === "years"
  const fx0 = g.x0 + g.slotW * 0.5 - g.cw * 0.95, fx1 = g.x0 + g.used - g.slotW * 0.5 + g.cw * 0.95
  out.push(<line key="yfl" x1={fx0} y1={g.floorY} x2={fx1} y2={g.floorY} stroke={QUIET} strokeWidth={1.4} strokeLinecap="round" />)
  const tops: Record<string, number> = {}
  for (const c of Y.cols) {
    const d = yColDrawn(S, g, c)
    if (!d) continue
    tops[c.id] = d.top
    const x0 = d.x - g.cw / 2
    const cop = c.faded ? 0.4 : 1
    c.segs.forEach((sg, j) => {
      const ds = d.segs[j]
      const h = ds.y0 - ds.y1
      if (h < 0.4) return
      // pink and orange over the dark board go muddy when filled strongly: their edges carry the colour
      const lit = Y.lit.includes(`${c.id}:${j}`)
      const fillOp = sg.gone ? 0.03 : lit ? (sg.col === BLUE ? 0.36 : 0.22) : sg.col === BLUE ? 0.16 : sg.col === YELLOW ? 0.1 : 0.05
      out.push(<rect key={`ys${c.id}-${j}`} x={x0} y={ds.y1} width={g.cw} height={h} fill={sg.col} fillOpacity={fillOp * cop} stroke={flash && !sg.gone ? GREEN : sg.col} strokeOpacity={0.95 * cop} strokeWidth={2} strokeDasharray={sg.gone ? "6 4" : undefined} strokeLinejoin="round" />)
      if (Y.tap && !sg.gone && !lit) out.push(<rect key={`yq${c.id}-${j}`} x={x0 - 3} y={ds.y1 - 3} width={g.cw + 6} height={h + 6} rx={5} fill="none" stroke={YELLOW} strokeWidth={1.5}>{breathe(0.1, 0.5, "2.2s")}</rect>)
      if (sg.pulse) out.push(<rect key={`yp${c.id}-${j}`} x={x0 - 4} y={ds.y1 - 4} width={g.cw + 8} height={h + 8} rx={5} fill="none" stroke={CHALK} strokeWidth={2}>{breathe(0.1, 0.85, "1.6s")}</rect>)
    })
    if (c.pulse) out.push(<rect key={`ypc${c.id}`} x={x0 - 5} y={d.top - 5} width={g.cw + 10} height={g.floorY - d.top + 5} rx={6} fill="none" stroke={CHALK} strokeWidth={2}>{breathe(0.1, 0.85, "1.6s")}</rect>)
    // the scale does not start at 0: the column is drawn cut, a zigzag gap near the floor
    if (g.cut && d.segs.length && g.floorY - d.top > 30) {
      const yb = g.floorY - 13, amp = 3.2, n = 6
      const xs = Array.from({ length: n + 1 }, (_, i) => x0 - 4 + ((g.cw + 8) * i) / n)
      const zig = (y: number) => xs.map((x, i) => `${x.toFixed(1)},${(y + (i % 2 ? amp : -amp)).toFixed(1)}`)
      const upper = zig(yb - 3.5), lower = zig(yb + 3.5)
      out.push(<polygon key={`yz${c.id}`} points={[...upper, ...lower.slice().reverse()].join(" ")} fill={BG} stroke="none" />)
      out.push(<polyline key={`yzu${c.id}`} points={upper.join(" ")} fill="none" stroke={c.segs[0].col} strokeOpacity={0.9 * cop} strokeWidth={1.6} strokeLinejoin="round" />)
      out.push(<polyline key={`yzl${c.id}`} points={lower.join(" ")} fill="none" stroke={c.segs[0].col} strokeOpacity={0.9 * cop} strokeWidth={1.6} strokeLinejoin="round" />)
    }
  }
  for (const a of Y.arrows) {
    const xa = S.dl[`yx:${a.from}`], xb = S.dl[`yx:${a.to}`]
    if (xa === undefined || xb === undefined || tops[a.from] === undefined || tops[a.to] === undefined) continue
    const e = clamp((S.time - a.t0) / 0.9, 0, 1)
    const lift = g.lsz * 1.45
    curveArrow(out, [xa + g.cw * 0.12, tops[a.from] - lift], [xb - g.cw * 0.12, tops[a.to] - lift], -g.sz * 2.0, e, `yar${a.from}-${a.to}`, a.col, Math.max(6, g.sz * 0.34))
  }
  for (const b of Y.braces) {
    const x = S.dl[`yx:${b.col}`]
    if (x === undefined) continue
    const e = clamp((S.time - b.t0) / 0.6, 0, 1)
    if (e <= 0) continue
    const xl = x + g.cw / 2 + 8
    const ya = Math.min(g.floorY, g.y(b.lo)) - 1, yb0 = Math.min(g.floorY, g.y(b.hi)) + 1
    const ym = (ya + yb0) / 2
    const yA = ym + (ya - ym) * e, yB = ym + (yb0 - ym) * e
    out.push(<path key={`ybr${b.col}-${b.lo}-${b.hi}`} d={`M${xl},${yA} L${xl + 7},${yA} L${xl + 7},${yB} L${xl},${yB}`} fill="none" stroke={b.c} strokeWidth={1.9} strokeLinejoin="round" />)
  }
  if (Y.target) {
    const e = clamp((S.time - Y.target.t0) / 0.8, 0, 1)
    const y = g.y(Y.target.v)
    out.push(<line key="ytg" x1={fx0} y1={y} x2={fx0 + (g.x0 + g.used + 4 - fx0) * e} y2={y} stroke={Y.target.col} strokeWidth={1.8} strokeDasharray="7 5" strokeLinecap="round" />)
  }
  return <g opacity={Y.vis.v}>{out}</g>
}

/** When each scene's card last changed what it shows (its text fades in again). */
const coverOf = new WeakMap<Scene, { v: number; t: number }>()
const cardText = new WeakMap<Scene, { text: string; t: number }>()
function QuestionCard({ S, L }: { S: Scene; L: Layout }) {
  const Q = S.question, b = L.question
  if (!Q || !b) return null
  const e = clamp((S.time - Q.born) / 0.9, 0, 1)
  const ee = 1 - (1 - e) * (1 - e)
  // (folded, it shows only its name; what it holds fades as it folds or opens out)
  const shown = b.bar ? "" : b.text
  const was = cardText.get(S)
  if (!was || was.text !== shown) cardText.set(S, { text: shown, t: was && Q.born < S.time - 0.05 ? S.time : -99 })
  const tf = clamp((S.time - (cardText.get(S)?.t ?? -99)) / 0.35, 0, 1)
  const hgt = S.dl.qh ?? b.y1 - b.y0
  const pad = L.compact ? "9px 14px 11px" : "12px 20px 14px"
  const label = { fontSize: L.compact ? 11 : 12, color: QUIET, fontWeight: 500 } as const
  const name = <div style={{ ...label, marginBottom: L.compact ? 3 : 5 }}>{Q.made ? "Practice question" : "Past paper question"}</div>
  const words = (t: string) => t.split("\n").map((ln, i) => <div key={i}><Phrase text={ln} /></div>)
  // on the smallest phones a folded card goes, and its name comes up beside the close button
  const up = S.dl.qup ?? (b.up ? 1 : 0)
  // a folded card gives way to a note of two lines or more over it, and comes back after
  const over = b.bar && !!S.note && plainOf(S.note.text).length * 8.2 > Math.min(520, S.w - 64), c0 = coverOf.get(S) ?? { v: 0, t: S.time }
  const cover = clamp(c0.v + (over ? 1 : -1) * Math.max(0, S.time - c0.t) / 0.25, 0, 1)
  coverOf.set(S, { v: cover, t: S.time })
  const box = { position: "absolute", left: b.x0, top: b.y0, width: b.x1 - b.x0, boxSizing: "border-box", padding: pad, borderRadius: 12, border: "1px solid rgba(232,230,224,0.16)", color: CHALK, fontSize: b.size, lineHeight: 1.5, pointerEvents: "none" } as const
  return (
    <>
      {up > 0.01 && (
        <div data-qcard={up > 0.5 ? "" : undefined} data-folded="" data-up="" style={{ ...label, position: "absolute", right: 16, top: "max(14px, env(safe-area-inset-top))", height: 36, display: "flex", alignItems: "center", gap: 4, fontSize: 12, opacity: up * S.vis.board.v, pointerEvents: "none" }}>
          {Q.made ? "Practice question" : "Past paper question"}
          <ChevronDown size={15} strokeWidth={1.8} style={{ transform: `rotate(${Q.open ? 180 : 0}deg)`, transition: "transform 200ms" }} />
        </div>
      )}
      {up < 0.99 && <div data-qcard={up > 0.5 ? undefined : ""} data-folded={b.bar ? "" : undefined} className={styles.qcard} style={{ ...box, height: hgt, overflow: "hidden", background: "rgba(232,230,224,0.035)", opacity: ee * (1 - up) * S.vis.board.v * (1 - cover), transform: `translateY(${((1 - ee) * -12).toFixed(1)}px)` }}>
        {name}
        <div style={{ opacity: b.bar ? 1 - tf : tf }}>{words(b.text)}</div>
        {b.bar && <ChevronDown size={15} strokeWidth={1.8} color={QUIET} style={{ position: "absolute", right: 12, top: 9, opacity: tf }} />}
      </div>}
      {b.bar && Q.open && (
        <div data-qopen="" className={`${styles.qcard} ${styles.qopen}`} style={{ ...box, background: "#141b21", borderColor: "rgba(232,230,224,0.3)", zIndex: 5 }}>
          {name}
          <div>{words(Q.text)}</div>
          <ChevronDown size={15} strokeWidth={1.8} color={QUIET} style={{ position: "absolute", right: 12, top: 9, transform: "rotate(180deg)" }} />
        </div>
      )}
    </>
  )
}

/** What is over the working now, and what has just been taken off it, with how much of it still shows. */
const marksOf = (S: Scene, kind: "ring" | "arrow") => [...S.marks.filter(m => m[kind]).map(m => ({ m, op: m.op, key: m.key })), ...S.gone.filter(m => m[kind]).map(m => ({ m, op: m.op * (1 - clamp((S.time - m.t) / GONE, 0, 1)), key: `${m.key}:${m.t}` }))]

/** A box round pieces of the working (a pair, a three); a dashed one is still waiting for a partner. */
function Boxes({ S }: { S: Scene }) {
  const all = marksOf(S, "ring")
  if (!all.length || S.vis.eq.v < 0.01) return null
  return (
    <svg className={styles.svg} viewBox={`0 0 ${S.w} ${S.h}`} width={S.w} height={S.h} aria-hidden style={{ opacity: S.vis.eq.v }}>
      {all.map(({ m, op, key }) => {
        const r = m.ring!
        return <rect key={key} x={r.x - r.w / 2} y={r.y - r.h / 2} width={r.w} height={r.h} rx={r.r} fill={m.col} fillOpacity={r.dashed ? 0.02 : 0.06} stroke={m.col} strokeWidth={2} strokeDasharray={r.dashed ? "6 5" : undefined} opacity={op}>{r.pulse ? breathe(0.5, 1, "1.6s") : null}</rect>
      })}
    </svg>
  )
}

/** Over the working: the dashed cut after a digit (rounding), and the point's hops over the digits, one a time. */
function OverWorking({ S }: { S: Scene }) {
  const claws = marksOf(S, "arrow")
  if ((!S.cut && !S.overArcs.length && !claws.length) || S.vis.eq.v < 0.01) return null
  const out: React.ReactNode[] = []
  const sz = S.eq.drawn
  if (S.cut) {
    const d = S.eq.atoms[S.cut.after]
    const e = clamp((S.time - S.cut.t0) / 0.6, 0, 1)
    if (d && e > 0) {
      const x = d.x + d.w + sz * 0.06, ym = d.y - d.base + d.h / 2, half = d.h * 0.66
      out.push(<line key="cut" x1={x} y1={ym - half * e} x2={x} y2={ym + half * e} stroke={S.cut.col} strokeWidth={2.4} strokeDasharray="5 5" strokeLinecap="round" opacity={eqSeen(d)} />)
    }
  }
  // arrows from the outside term over to each inside term
  for (const { m, op, key } of claws) {
    const { a: pa, b: pb, top, e, head } = m.arrow!
    const at = (q: number): Vec => [(1 - q) * (1 - q) * pa[0] + 2 * (1 - q) * q * ((pa[0] + pb[0]) / 2) + q * q * pb[0], (1 - q) * (1 - q) * pa[1] + 2 * (1 - q) * q * top + q * q * pb[1]]
    const pts: string[] = []
    for (let k = 0; k <= 24; k++) { const q = at((e * k) / 24); pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`) }
    out.push(<polyline key={key} points={pts.join(" ")} fill="none" stroke={m.col} strokeWidth={2.2} strokeLinecap="round" opacity={op} />)
    if (e > 0.96) {
      const tip = at(1), back = at(0.92), ang = Math.atan2(tip[1] - back[1], tip[0] - back[0])
      out.push(<path key={`${key}h`} d={`M ${tip[0] - head * Math.cos(ang - 0.5)} ${tip[1] - head * Math.sin(ang - 0.5)} L ${tip[0]} ${tip[1]} L ${tip[0] - head * Math.cos(ang + 0.5)} ${tip[1] - head * Math.sin(ang + 0.5)}`} fill="none" stroke={m.col} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" opacity={op} />)
    }
  }
  for (const [i, a] of S.overArcs.entries()) {
    const d = S.eq.atoms[a.over]
    if (!d) continue
    const e = clamp((S.time - a.t0) / 0.45, 0, 1)
    if (e <= 0) continue
    const xa = a.dir < 0 ? d.x + d.w : d.x, xb = a.dir < 0 ? d.x : d.x + d.w
    const y = d.y - d.base - sz * 0.06, hgt = Math.max(sz * 0.32, d.w * 0.42)
    const pts: string[] = []
    for (let s = 0; s <= 18 * e; s++) { const t = s / 18; pts.push(`${(xa + (xb - xa) * t).toFixed(1)},${(y - Math.sin(t * Math.PI) * hgt).toFixed(1)}`) }
    if (pts.length > 1) out.push(<polyline key={`oa${i}`} points={pts.join(" ")} fill="none" stroke={a.col} strokeWidth={2.2} strokeLinecap="round" opacity={eqSeen(d)} />)
  }
  return <svg className={styles.svg} viewBox={`0 0 ${S.w} ${S.h}`} width={S.w} height={S.h} aria-hidden style={{ opacity: S.vis.eq.v }}>{out}</svg>
}

/**
 * The open board's arrows, drawn slowly by pen: from a term down to what it
 * became on the next line, or under one line from a piece of it to another.
 * They fade as soon as the student goes on.
 */
function PageArrows({ S }: { S: Scene }) {
  if (!S.page?.arrows.length || S.vis.eq.v < 0.01) return null
  const sz = S.eq.drawn, out: React.ReactNode[] = []
  for (const [i, a] of S.page.arrows.entries()) {
    const f = piecesBox(S, a.from), t = piecesBox(S, a.to)
    const op = a.out === undefined ? 1 : 1 - clamp((S.time - a.out) / 0.35, 0, 1)
    const e = smooth(clamp((S.time - a.t0) / 1.2, 0, 1))
    if (!f || !t || op <= 0 || e <= 0) continue
    // from just under the term to just over the other (a sign on its own is low, so its arrow comes further down), or to just under it
    const p0: Vec = [(f.x0 + f.x1) / 2, f.base + sz * 0.26]
    const p3: Vec = [(t.x0 + t.x1) / 2, a.under ? t.base + sz * 0.26 : t.base - sz * (a.sign ? 0.64 : 0.86)]
    // down out of the term and into its new place; or a shallow curve under the line and up again
    const deep = a.under ? Math.min(sz * 0.56, sz * 0.24 + Math.abs(p3[0] - p0[0]) * 0.13) : Math.max(sz * 0.5, p3[1] - p0[1])
    // (two arrows that cross each other each run at a height of their own)
    const lift = a.under || S.page.arrows.length < 2 ? 0 : (i % 2 ? -0.35 : 0.35) * deep
    const p1: Vec = [p0[0], p0[1] + deep + lift], p2: Vec = [p3[0], a.under ? p3[1] + deep : p3[1] - deep + lift]
    const at = (u: number): Vec => {
      const v = 1 - u, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]
      return [b[0] * p0[0] + b[1] * p1[0] + b[2] * p2[0] + b[3] * p3[0], b[0] * p0[1] + b[1] * p1[1] + b[2] * p2[1] + b[3] * p3[1]]
    }
    const pts: string[] = []
    for (let k = 0; k <= 32; k++) { const q = at((e * k) / 32); pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`) }
    const h = clamp((e - 0.9) / 0.1, 0, 1) * sz * 0.2, up = a.under ? 1 : -1
    out.push(
      <g key={i} opacity={op} fill="none" stroke={YELLOW} strokeWidth={Math.max(2, sz * 0.07)} strokeLinecap="round" strokeLinejoin="round">
        <polyline points={pts.join(" ")} />
        {h > 0 && <path d={`M ${p3[0] - h * 0.8} ${p3[1] + up * h} L ${p3[0]} ${p3[1]} L ${p3[0] + h * 0.8} ${p3[1] + up * h}`} />}
      </g>,
    )
  }
  return <svg data-arrows="" className={styles.svg} viewBox={`0 0 ${S.w} ${S.h}`} width={S.w} height={S.h} aria-hidden style={{ opacity: S.vis.eq.v }}>{out}</svg>
}

/** The grid for multiplying out brackets: faint lines, the head row and column set off; a lit cell glows, a struck one is crossed out. */
function XGridView({ S, L }: { S: Scene; L: Layout }) {
  const X = S.xgrid
  if (!X || X.vis.v < 0.01) return null
  const g = xgridGeom(S, X, drawnBox(S, L, "xgrid"))
  const out: React.ReactNode[] = []
  const nr = X.down.length, nc = X.across.length
  const x1 = g.left + g.hw + nc * g.cw, y1 = g.top + (nr + 1) * g.ch
  // the head row and column sit outside the cells' box
  out.push(<rect key="xbox" x={g.left + g.hw} y={g.top + g.ch} width={nc * g.cw} height={nr * g.ch} rx={8} fill={CHALK} fillOpacity={0.025} stroke={CHALK} strokeOpacity={0.45} strokeWidth={1.6} />)
  for (let c = 1; c < nc; c++) out.push(<line key={`xv${c}`} x1={g.left + g.hw + c * g.cw} y1={g.top + g.ch} x2={g.left + g.hw + c * g.cw} y2={y1} stroke={CHALK} strokeOpacity={0.3} strokeWidth={1.4} />)
  for (let r = 1; r < nr; r++) out.push(<line key={`xh${r}`} x1={g.left + g.hw} y1={g.top + (r + 1) * g.ch} x2={x1} y2={g.top + (r + 1) * g.ch} stroke={CHALK} strokeOpacity={0.3} strokeWidth={1.4} />)
  for (const id of X.lit) {
    const m = /^(\d+)-(\d+)$/.exec(id)
    if (!m) continue
    const [cx, cy] = g.cell(Number(m[1]), Number(m[2]))
    out.push(<rect key={`xl${id}`} x={cx - g.cw / 2 + 4} y={cy - g.ch / 2 + 4} width={g.cw - 8} height={g.ch - 8} rx={8} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.35, 1, "1.6s")}</rect>)
  }
  if (X.tap) for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    const id = `${r}-${c}`
    if (X.struck[id] !== undefined || X.cells[r][c] === null) continue
    const [cx, cy] = g.cell(r, c)
    out.push(<rect key={`xt${id}`} x={cx - g.cw / 2 + 6} y={cy - g.ch / 2 + 6} width={g.cw - 12} height={g.ch - 12} rx={8} fill={CHALK} fillOpacity={0.03} />)
  }
  for (const [id, t0] of Object.entries(X.struck)) {
    const m = /^(\d+)-(\d+)$/.exec(id)
    if (!m) continue
    const e = clamp((S.time - t0) / 0.5, 0, 1)
    const [cx, cy] = g.cell(Number(m[1]), Number(m[2]))
    const hw = Math.min(g.cw * 0.36, g.size * 2.2)
    out.push(<line key={`xs${id}`} x1={cx - hw} y1={cy + g.size * 0.45} x2={cx - hw + 2 * hw * e} y2={cy + g.size * 0.45 - g.size * 0.9 * e} stroke={PINK} strokeWidth={2.4} strokeLinecap="round" />)
  }
  return <g opacity={X.vis.v}>{out}</g>
}

/** Pairs (or threes) of pieces of the working joined underneath. */
function Links({ S }: { S: Scene }) {
  if (!S.links.length || S.vis.eq.v < 0.01) return null
  const out: React.ReactNode[] = []
  const base = S.eq.cy + S.eq.drawn * 0.55
  for (const [i, lk] of S.links.entries()) {
    const ps = lk.ids.map(id => eqCentre(S.eq, id)).filter((p): p is Vec => !!p)
    if (ps.length < 2) continue
    const e = clamp((S.time - lk.t0) / 0.6, 0, 1)
    if (e <= 0) continue
    const xa = Math.min(...ps.map(p => p[0])), xb = Math.max(...ps.map(p => p[0]))
    // pairs nest like rainbows: the wider the pair, the deeper its curve
    const dip = Math.min(S.eq.drawn * 1.2, S.eq.drawn * 0.25 + (xb - xa) * 0.16)
    // a soft U under the pieces, drawn from the left
    const pts: string[] = []
    for (let s = 0; s <= 30 * e; s++) { const t = s / 30; pts.push(`${(xa + (xb - xa) * t).toFixed(1)},${(base + Math.sin(t * Math.PI) * dip).toFixed(1)}`) }
    const seen = Math.min(...lk.ids.map(id => eqSeen(S.eq.atoms[id])))
    out.push(<polyline key={`lk${i}`} points={pts.join(" ")} fill="none" stroke={lk.col} strokeWidth={2.2} strokeLinecap="round" opacity={seen} />)
    if (e >= 1) for (const [j, p] of ps.entries()) out.push(<line key={`lt${i}-${j}`} x1={p[0]} y1={base - 4} x2={p[0]} y2={base + 2} stroke={lk.col} strokeWidth={2.2} strokeLinecap="round" opacity={seen} />)
  }
  return <svg className={styles.svg} viewBox={`0 0 ${S.w} ${S.h}`} width={S.w} height={S.h} aria-hidden style={{ opacity: S.vis.eq.v }}>{out}</svg>
}

const place = (p: Vec, edge?: "left" | "right"): React.CSSProperties => ({ transform: `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(${edge === "left" ? 0 : edge ? -100 : -50}%, -50%)` })

/** A piece of the working being carried by the finger. */
function Carried({ S }: { S: Scene }) {
  const d = S.drag
  if (d?.kind !== "atom") return null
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
        const born = S.labBorn[l.key] ?? S.time
        const op = l.op * (l.fade ? clamp((S.time - born) / l.fade, 0, 1) : 1)
        if (op < 0.01 || !l.tex) return null
        return (
          <div key={l.key} data-k={l.key} className={`${styles.label} ${l.pulse ? styles.pulse : ""}`} style={{ ...place(p, l.edge), color: l.col, fontSize: l.size, opacity: op, whiteSpace: "nowrap", ...(l.col === "#0d1216" ? { textShadow: "none" } : {}), ...(l.words || l.phrase ? { fontWeight: 500, letterSpacing: "0.01em" } : {}) }}>
            {l.phrase ? <Phrase text={l.tex} /> : l.words ? <span>{l.tex}</span> : <Tex tex={l.tex} />}
          </div>
        )
      })}
    </>
  )
}

