"use client"

import type { Vec } from "../geometry"
import { type Scene, type Layout, GRID, YELLOW, clamp, smooth, drawnBox } from "./scene"
import { graphGeom, penOf, roadAt, spanBelow } from "./graph"

const AXIS = "#888780"
const MAJOR = "#3b4247"
const breathe = (lo: number, hi: number, dur = "1.8s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />
const pathOf = (ps: Vec[]) => ps.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ")
/** The first `len` pixels of a polyline. */
function cut(ps: Vec[], len: number): Vec[] {
  const out: Vec[] = [ps[0]]
  let run = 0
  for (let i = 1; i < ps.length; i++) {
    const d = Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1])
    if (run + d >= len) { const u = d ? (len - run) / d : 1; out.push([ps[i - 1][0] + (ps[i][0] - ps[i - 1][0]) * u, ps[i - 1][1] + (ps[i][1] - ps[i - 1][1]) * u]); return out }
    out.push(ps[i]); run += d
  }
  return out
}
const lenOf = (ps: Vec[]) => ps.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0)

/** The graph: graph paper (or a sketch), the axes, areas, lines drawn like a pen, triangles, readings, points and the road. */
export default function GraphView({ S, L }: { S: Scene; L: Layout }) {
  const G = S.graph
  if (!G || G.vis.v < 0.01) return null
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  if (g.none) return null
  const out: React.ReactNode[] = []
  const P = g.P
  // graph paper: minor lines faint, major lines a little stronger
  if (!G.sketch) {
    // each direction has its own step (minutes along, metres up)
    const lines = (xStep: number, yStep: number, col: string, w: number, k: string) => {
      if (xStep && xStep * g.ux >= 4) for (let v = Math.ceil(G.x0 / xStep - 1e-9) * xStep; v <= G.x1 + 1e-9; v += xStep) { const x = P(v, 0)[0]; out.push(<line key={`${k}x${v.toFixed(4)}`} x1={x} y1={g.Y0} x2={x} y2={g.Y1} stroke={col} strokeWidth={w} />) }
      if (yStep && yStep * g.uy >= 4) for (let v = Math.ceil(G.y0 / yStep - 1e-9) * yStep; v <= G.y1 + 1e-9; v += yStep) { const y = P(G.x0, v)[1]; out.push(<line key={`${k}y${v.toFixed(4)}`} x1={g.X0} y1={y} x2={g.X1} y2={y} stroke={col} strokeWidth={w} />) }
    }
    lines(G.xm, G.ym, GRID, 0.8, "m")
    lines(G.xs, G.ys, MAJOR, 1.1, "M")
  }
  // the axes, with arrows as the papers draw them, and a small mark at every written value
  const yAx = G.y0 <= 0 && G.y1 >= 0 ? 0 : G.y0, xAx = G.x0 <= 0 && G.x1 >= 0 ? 0 : G.x0
  const [, ay] = P(0, yAx), [ax] = P(xAx, 0)
  out.push(<path key="axx" d={`M ${g.X0} ${ay} L ${g.X1 + 12} ${ay} M ${g.X1 + 12} ${ay} l -8 -4.5 M ${g.X1 + 12} ${ay} l -8 4.5`} stroke={AXIS} strokeWidth={1.8} fill="none" strokeLinecap="round" />)
  out.push(<path key="axy" d={`M ${ax} ${g.Y1} L ${ax} ${g.Y0 - 12} M ${ax} ${g.Y0 - 12} l -4.5 8 M ${ax} ${g.Y0 - 12} l 4.5 8`} stroke={AXIS} strokeWidth={1.8} fill="none" strokeLinecap="round" />)
  for (const t of g.ticks.x) { const x = P(t.v, 0)[0]; out.push(<line key={`tx${t.v}`} x1={x} y1={ay} x2={x} y2={ay + 5} stroke={AXIS} strokeWidth={1.4} />) }
  for (const t of g.ticks.y) { const y = P(0, t.v)[1]; out.push(<line key={`ty${t.v}`} x1={ax - 5} y1={y} x2={ax} y2={y} stroke={AXIS} strokeWidth={1.4} />) }
  // areas under the line, faint, each edged in its colour
  for (const a of G.areas) {
    const e = clamp((S.time - a.t0) / 0.6, 0, 1)
    if (e <= 0) continue
    const ps = a.pts.map(q => P(q[0], q[1]))
    out.push(<path key={`ar${a.id}`} d={`${pathOf(ps)} Z`} fill={a.col} fillOpacity={(a.lit ? 0.3 : 0.15) * e} stroke={a.col} strokeWidth={a.lit ? 2.6 : 1.6} strokeOpacity={e} strokeLinejoin="round">{a.lit ? breathe(0.6, 1, "1.8s") : null}</path>)
  }
  // lines, drawn like a pen moving along them; a lit section glows yellow
  for (const l of G.lines) {
    const ps = l.pts.map(q => P(q[0], q[1]))
    if (ps.length < 2) continue
    const pen = penOf(S, l, g)
    if (pen.e <= 0) continue
    const part = cut(ps, pen.e * lenOf(ps))
    for (const i of l.lit ?? []) if (ps[i + 1]) out.push(<path key={`ll${l.id}-${i}`} d={pathOf([ps[i], ps[i + 1]])} stroke={YELLOW} strokeWidth={8} strokeOpacity={0.35} strokeLinecap="round" fill="none">{breathe(0.4, 1, "1.6s")}</path>)
    out.push(<path key={`ln${l.id}`} d={pathOf(part)} stroke={l.col} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={l.dash ? "7 6" : undefined} />)
    if (pen.e < 1) { const tip = part[part.length - 1]; out.push(<circle key={`lp${l.id}`} cx={tip[0]} cy={tip[1]} r={4.5} fill={l.col} />) }
  }
  // gradient triangles: the run along, then the rise up (or down)
  for (const r of G.tris) {
    const e = smooth(clamp((S.time - r.t0) / 1.6, 0, 1))
    if (e <= 0) continue
    const a = P(r.a[0], r.a[1]), c = P(r.b[0], r.a[1]), b = P(r.b[0], r.b[1])
    const u1 = clamp(e / 0.5, 0, 1), u2 = clamp((e - 0.5) / 0.5, 0, 1)
    out.push(<line key={`tr${r.id}`} x1={a[0]} y1={a[1]} x2={a[0] + (c[0] - a[0]) * u1} y2={c[1]} stroke={r.runCol} strokeWidth={2.6} strokeLinecap="round" />)
    if (u2 > 0) out.push(<line key={`tu${r.id}`} x1={c[0]} y1={c[1]} x2={c[0]} y2={c[1] + (b[1] - c[1]) * u2} stroke={r.riseCol} strokeWidth={2.6} strokeLinecap="round" />)
  }
  // readings: dashed, up from one axis to the line, then across to the other
  for (const r of G.reads) {
    const e = smooth(clamp((S.time - r.t0) / 1.6, 0, 1))
    if (e <= 0) continue
    const pt = P(r.x, r.y)
    const ps: Vec[] = r.from === "x" ? [P(r.x, yAx), pt, P(xAx, r.y)] : [P(xAx, r.y), pt, P(r.x, yAx)]
    const part = cut(ps, e * lenOf(ps))
    out.push(<path key={`rd${r.id}`} d={pathOf(part)} stroke={r.col} strokeWidth={2} strokeDasharray="6 5" fill="none" strokeLinecap="round" />)
    if (e >= 0.5) out.push(<circle key={`rdp${r.id}`} cx={pt[0]} cy={pt[1]} r={5} fill={r.col} />)
  }
  // spans: a bracket over a stretch of time
  for (const s of G.spans) {
    const e = smooth(clamp((S.time - s.t0) / 0.6, 0, 1))
    if (e <= 0) continue
    const [xa, y] = P(s.x0, s.y), [xb] = P(s.x1, s.y)
    const below = spanBelow(G, s)
    const d = below ? g.sz * 1.1 : -g.sz * 1.1, h = below ? -6 : 6
    const xm = (xa + xb) / 2, w = ((xb - xa) / 2) * e
    out.push(<path key={`sp${s.id}`} d={`M ${xm - w} ${y + d + h} L ${xm - w} ${y + d} L ${xm + w} ${y + d} L ${xm + w} ${y + d + h}`} stroke={s.col} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
  }
  // points: dots, or crosses as the papers mark them
  for (const q of G.pts) {
    const u = clamp((S.time - q.t0) / 0.4, 0, 1)
    if (u <= 0) continue
    const [px, py] = P(q.x, q.y)
    const k = 1 + 0.4 * Math.sin(Math.PI * u)
    if (q.cross) out.push(<path key={`pt${q.id}`} d={`M ${px - 6 * k} ${py - 6 * k} L ${px + 6 * k} ${py + 6 * k} M ${px - 6 * k} ${py + 6 * k} L ${px + 6 * k} ${py - 6 * k}`} stroke={q.col} strokeWidth={2.6} strokeLinecap="round" opacity={u} />)
    else out.push(<circle key={`pt${q.id}`} cx={px} cy={py} r={5.5 * k} fill={q.col} opacity={u}>{q.pulse ? breathe(0.5, 1, "1.4s") : null}</circle>)
  }
  // the road: a walker on it moves as the line is drawn, and a faint line on the graph shows the time
  if (G.road && g.road) {
    const R = g.road
    const w = roadAt(S, G, g)
    const line = G.lines.find(x => x.id === G.road?.line)
    out.push(<path key="road" d={`M ${R.x0} ${R.y} L ${R.x1} ${R.y} M ${R.x0} ${R.y - 6} L ${R.x0} ${R.y + 6} M ${R.x1} ${R.y - 6} L ${R.x1} ${R.y + 6}`} stroke={AXIS} strokeWidth={2} strokeLinecap="round" fill="none" />)
    if (w && line) {
      const x = R.x0 + (R.x1 - R.x0) * w.u
      out.push(<circle key="walker" cx={x} cy={R.y} r={8} fill={line.col} />)
      const drawing = S.time > line.t0 && S.time < line.t0 + line.dur
      if (drawing) { const nx = P(w.now, 0)[0]; out.push(<line key="now" x1={nx} y1={g.Y0} x2={nx} y2={g.Y1} stroke={line.col} strokeOpacity={0.3} strokeWidth={1.5} />) }
    }
  }
  return <g opacity={G.vis.v}>{out}</g>
}
