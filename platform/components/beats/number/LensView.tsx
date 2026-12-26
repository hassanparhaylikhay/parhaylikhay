"use client"

import type { Vec } from "../geometry"
import { type Layout, type Scene, clamp, drawnBox, smooth } from "./scene"
import { areaNow, graphGeom, linePts } from "./graph"
import { lensGeom } from "./lens"

const path = (ps: Vec[]) => ps.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ")

/** The part of the chart the student tapped, large, with its small lines far enough apart to count. */
export default function LensView({ S, L }: { S: Scene; L: Layout }) {
  const G = S.graph
  if (!G?.lens || G.vis.v < 0.01) return null
  const g = graphGeom(S, G, drawnBox(S, L, "graph"))
  if (g.none) return null
  const { box: b, cell: [x0, x1, y0, y1], P } = lensGeom(G, g, G.lens.at), e = smooth(clamp((S.time - G.lens.t0) / 0.35, 0, 1))
  const steps = (a: number, z: number, s: number) => (s > 0 ? Array.from({ length: Math.round((z - a) / s) + 1 }, (_, i) => a + i * s) : [])
  // it grows out of the place that was tapped
  const c = g.P(G.lens.at[0], G.lens.at[1]), k = 0.35 + 0.65 * e, on = [g.P(x0, y1), g.P(x1, y0)]
  const inside = P(x0, y0), corner = P(x1, y1)
  return (
    <g opacity={G.vis.v * e}>
      <rect x={on[0][0]} y={on[0][1]} width={on[1][0] - on[0][0]} height={on[1][1] - on[0][1]} rx={3} fill="none" stroke="#fff067" strokeWidth={1.6} strokeDasharray="4 4" />
      <g transform={`translate(${c[0] * (1 - k)} ${c[1] * (1 - k)}) scale(${k})`}>
        <clipPath id="lens-clip"><rect x={inside[0]} y={b.y0 + 4} width={corner[0] - inside[0] + 10} height={inside[1] - b.y0 - 4 + (G.y0 === y0 ? 0 : 8)} /></clipPath>
        <rect x={b.x0} y={b.y0} width={b.x1 - b.x0} height={b.y1 - b.y0} rx={10} fill="#0d1216" stroke="#fff067" strokeWidth={1.8} />
        {steps(y0, y1, G.ym).map((v, i) => <line key={`y${i}`} x1={inside[0]} x2={corner[0]} y1={P(0, v)[1]} y2={P(0, v)[1]} stroke="#4a4f53" strokeWidth={1} />)}
        {steps(x0, x1, G.xm).map((v, i) => <line key={`x${i}`} x1={P(v, 0)[0]} x2={P(v, 0)[0]} y1={inside[1]} y2={corner[1]} stroke="#4a4f53" strokeWidth={1} />)}
        {[y0, y1].map(v => <line key={`m${v}`} x1={inside[0]} x2={corner[0]} y1={P(0, v)[1]} y2={P(0, v)[1]} stroke="#8a877e" strokeWidth={1.6} />)}
        {G.xm > 0 && [x0, x1].map(v => <line key={`n${v}`} x1={P(v, 0)[0]} x2={P(v, 0)[0]} y1={inside[1]} y2={corner[1]} stroke="#8a877e" strokeWidth={1.6} />)}
        <g clipPath="url(#lens-clip)">
          {G.areas.filter(a => a.edge !== false).map(a => <path key={a.id} d={`${path(areaNow(S, G, a).map(p => P(p[0], p[1])))} Z`} fill={a.col} fillOpacity={0.26} stroke={a.col} strokeWidth={2.2} />)}
          {G.lines.map(l => { const ps = linePts(S, G, l).map(p => P(p[0], p[1])); return ps.length > 1 ? <path key={l.id} d={path(ps)} fill="none" stroke={l.col} strokeWidth={2.6} strokeDasharray={l.dash ? "7 6" : undefined} strokeLinecap="round" /> : null })}
          {G.pts.filter(q => q.guide).map(q => { const p = P(q.x, q.y); return <path key={`g${q.id}`} d={`M ${p[0]} ${P(0, G.y0)[1]} L ${p[0]} ${p[1]} L ${P(G.x0, 0)[0]} ${p[1]}`} fill="none" stroke={q.guide} strokeWidth={2} strokeDasharray="6 5" /> })}
          {G.pts.map(q => { const p = P(q.x, q.y); return q.cross ? <path key={q.id} d={`M ${p[0] - 6} ${p[1] - 6} L ${p[0] + 6} ${p[1] + 6} M ${p[0] - 6} ${p[1] + 6} L ${p[0] + 6} ${p[1] - 6}`} stroke={q.col} strokeWidth={2.6} strokeLinecap="round" /> : <circle key={q.id} cx={p[0]} cy={p[1]} r={6} fill={q.col} /> })}
        </g>
      </g>
    </g>
  )
}
