"use client"

import type { Vec } from "../geometry"
import { arcPath, sectorPath, RAD, dist } from "../geometry"
import { type Scene, type Layout, CHALK, YELLOW, clamp, smooth, drawnBox } from "./scene"
import { GEO_PEN, GEO_RING, geoGeom, solidOf } from "./geo"

const FAINT = "#97958e"
/** Part of a circle seen from the side (`flat`: how tall it looks against how wide), or the slice of it out to `c`. */
const oval = (c: Vec, from: number, sweep: number, r: number, flat: number, slice = false) => line([...(slice ? [c] : []), ...Array.from({ length: 65 }, (_, i): Vec => { const t = (from + (sweep * i) / 64) * RAD; return [c[0] + r * Math.cos(t), c[1] - r * flat * Math.sin(t)] })], slice)
const line = (ps: Vec[], closed = false) => `M ${ps.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ")}${closed ? " Z" : ""}`

/** Draws the geometry figure: fills, circles and lines like a pen, marks for equal and parallel lines, angles, and what is lit. */
export default function GeoView({ S, L }: { S: Scene; L: Layout }) {
  const G = S.geo
  if (!G || G.vis.v < 0.01) return null
  const g = geoGeom(S, G, drawnBox(S, L, "geo")), out: React.ReactNode[] = []
  const e = (t0: number, dur: number) => smooth(clamp((S.time - t0) / dur, 0, 1))
  for (const f of G.fills) {
    const o = e(f.t0, 0.7) * (f.op ?? 0.14) + 0.16 * (S.dl[`go:${f.id}`] ?? 0)
    if (o <= 0) continue
    const d = f.pts ? line(f.pts.map(p => g.P(G.at[p])), true) : f.sector?.flat ? oval(g.P(G.at[f.sector.c]), f.sector.from, f.sector.to - f.sector.from, f.sector.r * g.u, f.sector.flat, true) : f.sector ? sectorPath(g.P(G.at[f.sector.c]), -f.sector.from * RAD, -(f.sector.to - f.sector.from) * RAD, f.sector.r * g.u, 64) : ""
    out.push(<path key={`f${f.id}`} d={d} fill={f.col} opacity={o} />)
  }
  for (const c of G.arcs) {
    const k = e(c.t0, GEO_RING), m = g.P(G.at[c.c]), from = c.from ?? 90, sweep = c.from === undefined ? 360 : c.to! - c.from, lit = S.dl[`go:${c.id}`] ?? 0
    if (k <= 0) continue
    const d = c.flat ? oval(m, from, sweep * k, c.r * g.u, c.flat) : arcPath(m, -from * RAD, -sweep * k * RAD, c.r * g.u, 90)
    if (lit > 0.01) out.push(<path key={`cl${c.id}`} d={d} fill="none" stroke={G.col} strokeWidth={5} opacity={0.75 * lit} strokeLinecap="round" />)
    out.push(<path key={`c${c.id}`} d={d} fill="none" stroke={c.col && !c.tex ? c.col : CHALK} strokeWidth={2.2} strokeDasharray={c.dash ? "6 6" : undefined} strokeLinecap="round" />)
  }
  for (const s of G.segs) {
    const k = e(s.t0, GEO_PEN), lit = S.dl[`go:${s.id}`] ?? 0
    if (k <= 0) continue
    const p = G.at[s.a], q = G.at[s.b], d0 = dist(p, q) || 1, n0: Vec = [(q[0] - p[0]) / d0, (q[1] - p[1]) / d0]
    const a = g.P([p[0] - n0[0] * (s.over?.[0] ?? 0), p[1] - n0[1] * (s.over?.[0] ?? 0)]), z = g.P([q[0] + n0[0] * (s.over?.[1] ?? 0), q[1] + n0[1] * (s.over?.[1] ?? 0)])
    const b: Vec = [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k]
    if (s.dim) {
      // (a length marked beside the figure)
      const l = dist(a, z) || 1, u: Vec = [(z[0] - a[0]) / l, (z[1] - a[1]) / l], w: Vec = s.left ? [u[1] * s.dim, -u[0] * s.dim] : [-u[1] * s.dim, u[0] * s.dim]
      const p0: Vec = [a[0] + w[0], a[1] + w[1]], p1: Vec = [b[0] + w[0], b[1] + w[1]]
      const tip = (q: Vec, d: number) => line([[q[0] + u[0] * 7 * d - u[1] * 4, q[1] + u[1] * 7 * d + u[0] * 4], q, [q[0] + u[0] * 7 * d + u[1] * 4, q[1] + u[1] * 7 * d - u[0] * 4]])
      out.push(<path key={`dm${s.id}`} d={`${line([p0, p1])} ${tip(p0, 1)}${k > 0.98 ? ` ${tip(p1, -1)}` : ""}`} fill="none" stroke={lit > 0.5 ? G.col : FAINT} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />)
      continue
    }
    if (lit > 0.01) out.push(<line key={`sl${s.id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={G.col} strokeWidth={5.5} opacity={0.8 * lit} strokeLinecap="round" />)
    if (!s.only) out.push(<line key={`s${s.id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={s.col && !s.tex ? s.col : CHALK} strokeWidth={s.w ?? 2.2} strokeDasharray={solidOf(G, s) < 0.99 ? "6 6" : undefined} strokeLinecap="round" />)
    // (an edge of a solid coming to the front fills in)
    const full = G.turn ? solidOf(G, s) : 0
    if (full > 0.01 && full < 0.99 && !s.only) out.push(<line key={`sf${s.id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={s.col && !s.tex ? s.col : CHALK} strokeWidth={s.w ?? 2.2} opacity={full} strokeLinecap="round" />)
    const m = s.par || s.tick ? clamp((S.time - s.t0 - GEO_PEN) / 0.4, 0, 1) : 0
    if (m > 0) {
      const A = g.P(p), B = g.P(q), l = dist(A, B) || 1, u: Vec = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], f = s.mid ?? 0.5, w: Vec = [-u[1], u[0]], c: Vec = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]
      const count = s.par ?? s.tick ?? 1
      for (let i = 0; i < count; i++) {
        const o = (i - (count - 1) / 2) * 7, x: Vec = [c[0] + u[0] * o, c[1] + u[1] * o]
        out.push(s.par
          ? <path key={`m${s.id}${i}`} d={line([[x[0] - u[0] * 4 + w[0] * 6, x[1] - u[1] * 4 + w[1] * 6], [x[0] + u[0] * 4, x[1] + u[1] * 4], [x[0] - u[0] * 4 - w[0] * 6, x[1] - u[1] * 4 - w[1] * 6]])} fill="none" stroke={CHALK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={m} />
          : <line key={`m${s.id}${i}`} x1={x[0] + w[0] * 6} y1={x[1] + w[1] * 6} x2={x[0] - w[0] * 6} y2={x[1] - w[1] * 6} stroke={CHALK} strokeWidth={2} strokeLinecap="round" opacity={m} />)
      }
    }
  }
  if (G.trace) {
    const { paths, t0, closed } = G.trace
    paths.forEach((ps, i) => {
      const q = ps.map(p => g.P(G.at[p])), all = closed ? [...q, q[0]] : q, len = all.slice(1).reduce((n, p, j) => n + dist(p, all[j]), 0), k = e(t0 + i * 0.5, 1.1)
      if (k > 0) out.push(<path key={`t${i}-${t0}`} d={line(all)} fill="none" stroke={YELLOW} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - k)} opacity={0.62} />)
    })
  }
  for (const a of G.angs) {
    const k = e(a.t0, 0.5), lit = S.dl[`go:${a.id}`] ?? 0, q = g.ang(a.id)
    if (k <= 0) continue
    const picked = G.picked === a.id, can = G.tap.includes(a.id) && !!G.onTap
    if (q.path) {
      // on a solid: in its own plane
      if (lit > 0.01) out.push(<path key={`al${a.id}`} d={line([q.v, ...q.path], true)} fill={picked ? YELLOW : G.col} opacity={0.34 * lit} />)
      if (!a.bare) out.push(<path key={`a${a.id}`} d={line(a.right ? q.path : q.path.slice(0, Math.max(2, Math.round(q.path.length * k))))} fill="none" stroke={picked || lit > 0.5 ? YELLOW : a.col ?? CHALK} strokeWidth={2} opacity={a.right ? k : 1} strokeLinecap="round" strokeLinejoin="round" />)
      continue
    }
    if (lit > 0.01) out.push(<path key={`al${a.id}`} d={sectorPath(q.v, q.start * RAD, q.sweep * RAD, q.r, 40)} fill={picked ? YELLOW : G.col} opacity={0.34 * lit} />)
    if (a.bare) continue
    if (a.right) {
      const s0 = q.start * RAD, s1 = (q.start + q.sweep) * RAD, r = q.r, A: Vec = [q.v[0] + Math.cos(s0) * r, q.v[1] + Math.sin(s0) * r], B: Vec = [q.v[0] + Math.cos(s1) * r, q.v[1] + Math.sin(s1) * r]
      out.push(<path key={`a${a.id}`} d={line([A, [A[0] + B[0] - q.v[0], A[1] + B[1] - q.v[1]], B])} fill="none" stroke={a.col ?? CHALK} strokeWidth={2} opacity={k} />)
      continue
    }
    if (a.twice) out.push(<path key={`aa${a.id}`} d={arcPath(q.v, q.start * RAD, q.sweep * k * RAD, q.r - 5, 40)} fill="none" stroke={a.col ?? CHALK} strokeWidth={2} opacity={k} />)
    out.push(<path key={`a${a.id}`} d={arcPath(q.v, q.start * RAD, q.sweep * k * RAD, q.r, 40)} fill="none" stroke={picked || lit > 0.5 ? YELLOW : a.faint ? FAINT : a.col ?? CHALK} strokeWidth={picked ? 2.6 : a.faint ? 1.6 : 2} strokeDasharray={a.faint && !picked && lit < 0.5 ? "3 4" : undefined} opacity={a.faint && !can && !picked ? 0.45 : 1} strokeLinecap="round" />)
  }
  for (const p of G.dots) { const q = g.P(G.at[p]); out.push(<circle key={`d${p}`} cx={q[0]} cy={q[1]} r={3.4} fill={CHALK} opacity={e(Math.min(...G.segs.map(s => s.t0), ...G.arcs.map(s => s.t0)), 0.5)} />) }
  return <g opacity={G.vis.v}>{out}</g>
}
