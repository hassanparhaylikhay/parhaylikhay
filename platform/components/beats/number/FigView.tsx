"use client"

import type { Vec } from "../geometry"
import { type Scene, type Layout, BG, CHALK, YELLOW, clamp, smooth, drawnBox } from "./scene"
import { type FShape, type Fig, FIG_FILL, FIG_GONE, FIG_PEN, figGeom, figPts } from "./fig"

const LENGTH = "#97958e"
// (two points are a line: closing it would draw it twice, and fill the gaps between its dashes)
const closed = (ps: Vec[]) => `M ${ps.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ")}${ps.length > 2 ? " Z" : ""}`
const around = (ps: Vec[]) => ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]) }, 0)
/** A small filled head at p, pointing along the unit vector d. */
const head = (p: Vec, d: Vec, k: string, col: string, r = 7) => (
  <polygon key={k} points={[[p[0], p[1]], [p[0] - d[0] * r - d[1] * r * 0.4, p[1] - d[1] * r + d[0] * r * 0.4], [p[0] - d[0] * r + d[1] * r * 0.4, p[1] - d[1] * r - d[0] * r * 0.4]].map(q => q.map(v => v.toFixed(1)).join(",")).join(" ")} fill={col} />
)

/** Draws the figure: shadings, what is cut out of them, the lit part, the outlines (drawn like a pen), the length lines. */
export default function FigView({ S, L }: { S: Scene; L: Layout }) {
  const F = S.fig
  if (!F) return null
  const left = F.was ? 1 - (S.time - F.was.t) / FIG_GONE : 0
  return <>{F.was && left > 0 && <g opacity={left}><OneFig S={S} L={L} F={F.was.F} /></g>}<OneFig S={S} L={L} F={F} /></>
}
function OneFig({ S, L, F }: { S: Scene; L: Layout; F: Fig }) {
  if (F.vis.v < 0.01) return null
  const g = figGeom(S, F, drawnBox(S, L, "fig"))
  const at = new Map(F.shapes.map(s => [s.id, figPts(S, s).map(g.P)]))
  const filled = (s: FShape) => clamp((S.time - s.t0 - FIG_PEN + 0.2) / FIG_FILL, 0, 1)
  const out: React.ReactNode[] = []
  for (const s of F.shapes) {
    const o = filled(s), d = closed(at.get(s.id)!)
    if (o <= 0) continue
    if (s.cut) out.push(<path key={`c${s.id}`} d={d} fill={BG} opacity={o} />)
    else if (s.fill) out.push(<path key={`f${s.id}`} d={d} fill={s.fill} opacity={0.17 * o} />)
  }
  // the part that is lit: an area, or an area without another
  for (const k of Object.keys(S.dl)) {
    if (!k.startsWith("fg:") || S.dl[k] < 0.01) continue
    const [whole, less] = k.slice(3).split("-")
    const a = at.get(whole), b = less ? at.get(less) : undefined
    if (a) out.push(<path key={k} d={closed(a) + (b ? ` ${closed(b)}` : "")} fillRule="evenodd" fill={F.col} opacity={0.3 * S.dl[k]} />)
  }
  for (const s of F.shapes) {
    const e = smooth(clamp((S.time - s.t0) / FIG_PEN, 0, 1))
    if (e <= 0) continue
    const ps = at.get(s.id)!, len = around(ps)
    // (a part to drag has a yellow edge that breathes, until it is taken hold of)
    if (s.drag && e >= 1 && S.drag?.kind !== "fig") out.push(<path key={`h${s.id}`} d={closed(ps)} fill="none" stroke={YELLOW} strokeWidth={6} strokeLinejoin="round"><animate attributeName="opacity" values="0.15;0.5;0.15" dur="1.8s" repeatCount="indefinite" /></path>)
    out.push(<path key={`o${s.id}`} d={closed(ps)} fill="none" stroke={s.drag ? YELLOW : s.col ?? CHALK} strokeWidth={s.dash ? 1.6 : 2.4} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? "6 6" : e < 1 ? `${len * e} ${len}` : undefined} opacity={s.dash ? e : 1} />)
  }
  for (const s of F.sides) {
    const a = g.P(s.a), b = g.P(s.b), e = clamp((S.time - s.t0) / 0.5, 0, 1), lit = S.dl[`fs:${s.id}`] ?? 0
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dir: Vec = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
    if (s.arrow && e > 0) out.push(
      <g key={`l${s.id}`} opacity={e}>
        <line x1={a[0] + dir[0] * 4} y1={a[1] + dir[1] * 4} x2={b[0] - dir[0] * 4} y2={b[1] - dir[1] * 4} stroke={LENGTH} strokeWidth={1.6} />
        {head(b, dir, "h1", LENGTH)}{head(a, [-dir[0], -dir[1]], "h0", LENGTH)}
      </g>)
    if (lit > 0.01) out.push(<line key={`s${s.id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={F.col} strokeWidth={5} strokeLinecap="round" opacity={lit * 0.9} />)
  }
  return <g opacity={F.vis.v}>{out}</g>
}
