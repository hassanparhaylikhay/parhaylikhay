"use client"

import type { Vec } from "../geometry"
import { type Scene, type Layout, GRID, BLUE, YELLOW, PINK, GREEN, ORANGE, clamp, smooth, drawnBox } from "./scene"
import { type Graph, type GGeom, graphGeom, viewOf, penOf, roadAt, spanBelow, cutX, rulerEnds, rulerCuts, rulerTouches, linePts, ptAt, triEnds, triCount, areaNow, gapsNow, GONE, bareNow, pickNow } from "./graph"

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

/** The table of values: the paper's two rows, with a breathing box where a value is wanted. */
function tableLines(S: Scene, G: Graph, g: GGeom, out: React.ReactNode[]) {
  if (!G.table || !g.table) return
  const T = G.table, tg = g.table
  const e = clamp((S.time - T.t0) / 0.5, 0, 1)
  const n = T.xs.length, W = tg.labW + tg.colW * n
  out.push(<rect key="tbo" x={tg.x0} y={tg.y0} width={W} height={tg.rowH * 2} fill="none" stroke="#7a7875" strokeWidth={1.3} opacity={e} />)
  out.push(<line key="tbm" x1={tg.x0} y1={tg.y0 + tg.rowH} x2={tg.x0 + W} y2={tg.y0 + tg.rowH} stroke="#7a7875" strokeWidth={1.1} opacity={e} />)
  for (let i = 0; i <= n; i++) { const x = tg.x0 + tg.labW + tg.colW * i; out.push(<line key={`tbc${i}`} x1={x} y1={tg.y0} x2={x} y2={tg.y0 + tg.rowH * 2} stroke="#7a7875" strokeWidth={i === 0 ? 2.2 : 1.1} opacity={e} />) }
  for (const i of T.lit ?? []) out.push(<rect key={`tbl${i}`} x={tg.x0 + tg.labW + tg.colW * i + 3} y={tg.y0 + tg.rowH + 3} width={tg.colW - 6} height={tg.rowH - 6} rx={5} fill={PINK} fillOpacity={0.1} stroke={PINK} strokeWidth={1.8}>{breathe(0.35, 1, "1.5s")}</rect>)
  for (const i of T.ok ?? []) out.push(<rect key={`tbk${i}`} x={tg.x0 + tg.labW + tg.colW * i + 3} y={tg.y0 + tg.rowH + 3} width={tg.colW - 6} height={tg.rowH - 6} rx={5} fill={GREEN} fillOpacity={0.1} stroke={GREEN} strokeWidth={1.6} />)
}

const along = (ps: Vec[], n: number): Vec[] => { const L = lenOf(ps); return Array.from({ length: n + 1 }, (_, i) => { const c = cut(ps, (L * i) / n); return c[c.length - 1] }) }
/** The student's own strokes: the one under the finger, the right ones settling onto the true curve, a wrong one fading, and the curve shown faintly. */
function penLines(S: Scene, G: Graph, g: GGeom, out: React.ReactNode[]) {
  const N = G.pen
  if (!N) return
  const scr = (ps: Vec[]) => ps.map(q => g.P(q[0], q[1])), ink = { stroke: BLUE, strokeWidth: 3, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const
  const ps: React.ReactNode[] = []
  if (N.ghost !== null) {
    // drawn slowly, one piece after another, then it stays a while and goes
    const t = S.time - N.ghost, all = N.runs.map(scr), tot = all.reduce((s, r) => s + lenOf(r), 0)
    let left = smooth(clamp(t / 2.6, 0, 1)) * tot
    const op = 0.75 * (1 - clamp((t - 6) / 0.8, 0, 1))
    all.forEach((r, i) => { const l = lenOf(r), part = cut(r, Math.min(l, left)); left = Math.max(0, left - l); if (op > 0 && part.length > 1) ps.push(<path key={`gh${i}`} d={pathOf(part)} stroke="#7a7875" strokeWidth={2.4} strokeDasharray="4 7" strokeLinecap="round" fill="none" opacity={op} />) })
  }
  if (N.bad) { const op = 1 - clamp((S.time - N.bad.t) / 1.1, 0, 1); if (op > 0) ps.push(<path key="pbad" d={pathOf(scr(N.bad.pts))} {...ink} stroke="#a8a59c" opacity={op} />) }
  N.got.forEach((s, i) => {
    const u = smooth(clamp((S.time - s.t) / 1.1, 0, 1)), to = scr(N.runs[s.piece])
    if (u >= 1) { ps.push(<path key={`pg${i}`} d={pathOf(to)} {...ink} />); return }
    const from = scr(s.raw), a = along(from[0][0] <= from[from.length - 1][0] ? from : [...from].reverse(), 70), b = along(to, 70)
    ps.push(<path key={`pg${i}`} d={pathOf(a.map((q, k) => [q[0] + (b[k][0] - q[0]) * u, q[1] + (b[k][1] - q[1]) * u] as Vec))} {...ink} />)
  })
  if (N.live && N.live.length > 1) { const L = scr(N.live), tip = L[L.length - 1]; ps.push(<path key="pl" d={pathOf(L)} {...ink} />, <circle key="plt" cx={tip[0]} cy={tip[1]} r={5} fill={BLUE} />) }
  out.push(<g key="pen" clipPath="url(#pl-gclip)">{ps}</g>)
}

/** The graph: graph paper (or a sketch), the axes, areas, lines drawn like a pen, triangles, readings, points and the road. */
export default function GraphView({ S, L }: { S: Scene; L: Layout }) {
  const G0 = S.graph
  if (!G0 || G0.vis.v < 0.01) return null
  // a plane gliding to a new range is drawn over the range in view now
  const G = viewOf(S, G0)
  const g = graphGeom(S, G0, drawnBox(S, L, "graph"))
  const out: React.ReactNode[] = []
  // (with no room for the plot, its table of values stays: the student reads from it)
  if (g.none) { tableLines(S, G, g, out); return <g opacity={G.vis.v}>{out}</g> }
  const P = g.P
  // graph paper: minor lines faint, major lines a little stronger
  // a graph becoming a sketch: its grid fades away
  const gridOp = G.sketch ? clamp(1 - (S.time - G.skT0) / 1.4, 0, 1) : 1
  // a coordinate plane: a line every unit, on half pixels (crisp), running half a unit past the last number and fading out there;
  // drawn in from the axes outwards when it first comes
  const u = g.ux * G.xs, fm = u * 0.5
  const ex0 = g.X0 - fm, ex1 = g.X1 + fm, ey0 = g.Y0 - fm, ey1 = g.Y1 + fm
  if (G.square) {
    out.push(
      <defs key="pfade">
        <linearGradient id="pl-pfh" gradientUnits="userSpaceOnUse" x1={ex0} y1={0} x2={ex1} y2={0}>
          <stop offset={0} stopColor="#fff" stopOpacity={0} /><stop offset={fm / (ex1 - ex0)} stopColor="#fff" stopOpacity={1} />
          <stop offset={1 - fm / (ex1 - ex0)} stopColor="#fff" stopOpacity={1} /><stop offset={1} stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="pl-pfv" gradientUnits="userSpaceOnUse" x1={0} y1={ey0} x2={0} y2={ey1}>
          <stop offset={0} stopColor="#fff" stopOpacity={0} /><stop offset={fm / (ey1 - ey0)} stopColor="#fff" stopOpacity={1} />
          <stop offset={1 - fm / (ey1 - ey0)} stopColor="#fff" stopOpacity={1} /><stop offset={1} stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id="pl-pmh" maskUnits="userSpaceOnUse" x={ex0 - 2} y={ey0 - 2} width={ex1 - ex0 + 4} height={ey1 - ey0 + 4}><rect x={ex0} y={ey0 - 2} width={ex1 - ex0} height={ey1 - ey0 + 4} fill="url(#pl-pfh)" /></mask>
        <mask id="pl-pmv" maskUnits="userSpaceOnUse" x={ex0 - 2} y={ey0 - 2} width={ex1 - ex0 + 4} height={ey1 - ey0 + 4}><rect x={ex0 - 2} y={ey0} width={ex1 - ex0 + 4} height={ey1 - ey0} fill="url(#pl-pfv)" /></mask>
      </defs>,
    )
    const grow = smooth(clamp((S.time - G.born) / 1.1, 0, 1))
    const [ox, oy] = P(clamp(0, G.x0, G.x1), clamp(0, G.y0, G.y1))
    const gl: React.ReactNode[] = []
    // every line in view, and those in the fading half step past each edge (at rest there are none there; while the plane
    // glides to a new range, a line comes in through the fade, never pops in)
    const from = (a: number, s0: number) => Math.ceil((a - s0 * 0.5) / s0 + 1e-6) * s0, to = (b: number, s0: number) => b + s0 * 0.5 - 1e-6
    for (let v = from(G.x0, G.xs); v < to(G.x1, G.xs); v += G.xs) {
      const x = P(v, 0)[0]
      gl.push(<line key={`px${v}`} x1={x} y1={oy + (ey0 - oy) * grow} x2={x} y2={oy + (ey1 - oy) * grow} stroke={GRID} strokeWidth={1} />)
    }
    for (let v = from(G.y0, G.ys); v < to(G.y1, G.ys); v += G.ys) {
      const y = P(0, v)[1]
      gl.push(<line key={`py${v}`} x1={ox + (ex0 - ox) * grow} y1={y} x2={ox + (ex1 - ox) * grow} y2={y} stroke={GRID} strokeWidth={1} />)
    }
    const seen = bareNow(S, G).grid
    if (seen > 0.01) out.push(<g key="pgrid" mask="url(#pl-pmh)" opacity={seen}><g mask="url(#pl-pmv)">{gl}</g></g>)
  }
  if (gridOp > 0 && !G.square) {
    // each direction has its own step (minutes along, metres up)
    const lines = (xStep: number, yStep: number, col: string, w: number, k: string) => {
      if (xStep && xStep * g.ux >= 4) for (let v = Math.ceil(G.x0 / xStep - 1e-9) * xStep; v <= G.x1 + 1e-9; v += xStep) { const x = P(v, 0)[0]; out.push(<line key={`${k}x${v.toFixed(4)}`} x1={x} y1={g.Y0} x2={x} y2={g.Y1} stroke={col} strokeWidth={w} />) }
      if (yStep && yStep * g.uy >= 4) for (let v = Math.ceil(G.y0 / yStep - 1e-9) * yStep; v <= G.y1 + 1e-9; v += yStep) { const y = P(G.x0, v)[1]; out.push(<line key={`${k}y${v.toFixed(4)}`} x1={g.X0} y1={y} x2={g.X1} y2={y} stroke={col} strokeWidth={w} />) }
    }
    const before = out.length
    lines(G.xm, G.ym, GRID, 0.8, "m")
    lines(G.xs, G.ys, MAJOR, 1.1, "M")
    if (gridOp < 1) out.splice(before, out.length - before, <g key="gfade" opacity={gridOp}>{out.slice(before)}</g>)
  }
  // the axes, with arrows as the papers draw them, and a small mark at every written value
  const yAx = G.y0 <= 0 && G.y1 >= 0 ? 0 : G.y0, xAx = G.x0 <= 0 && G.x1 >= 0 ? 0 : G.x0
  const [, ay] = P(0, yAx), [ax] = P(xAx, 0)
  if (G.square) {
    // the plane's axes: 2 px on whole pixels (crisp), out to where the grid fades, arrows at the far ends; they grow out from the origin
    const grow = smooth(clamp((S.time - G.born) / 0.9, 0, 1))
    // grid lines sit on half pixels at rest, so the axes go half a pixel on (whole pixels); while gliding they move smoothly with the grid
    const X = ax + 0.5, Y = ay + 0.5
    const xa = X + (ex0 + fm * 0.4 - X) * grow, xb = X + (ex1 + 8 - X) * grow, ya = Y + (ey1 - fm * 0.4 - Y) * grow, yb = Y + (ey0 - 8 - Y) * grow
    const hd = smooth(clamp((grow - 0.7) / 0.3, 0, 1))
    out.push(<path key="axx" d={`M ${xa} ${Y} L ${xb} ${Y}${hd > 0.02 ? ` M ${xb} ${Y} l ${-9 * hd} ${-5 * hd} M ${xb} ${Y} l ${-9 * hd} ${5 * hd}` : ""}`} stroke={AXIS} strokeWidth={2} fill="none" strokeLinecap="round" opacity={bareNow(S, G).axes} />)
    out.push(<path key="axy" d={`M ${X} ${ya} L ${X} ${yb}${hd > 0.02 ? ` M ${X} ${yb} l ${-5 * hd} ${9 * hd} M ${X} ${yb} l ${5 * hd} ${9 * hd}` : ""}`} stroke={AXIS} strokeWidth={2} fill="none" strokeLinecap="round" opacity={bareNow(S, G).axes} />)
  } else {
    out.push(<path key="axx" d={`M ${g.X0} ${ay} L ${g.X1 + 12} ${ay} M ${g.X1 + 12} ${ay} l -8 -4.5 M ${g.X1 + 12} ${ay} l -8 4.5`} stroke={AXIS} strokeWidth={1.8} fill="none" strokeLinecap="round" />)
    out.push(<path key="axy" d={`M ${ax} ${g.Y1} L ${ax} ${g.Y0 - 12} M ${ax} ${g.Y0 - 12} l -4.5 8 M ${ax} ${g.Y0 - 12} l 4.5 8`} stroke={AXIS} strokeWidth={1.8} fill="none" strokeLinecap="round" />)
    for (const t of g.ticks.x) { const x = P(t.v, 0)[0]; out.push(<line key={`tx${t.v}`} x1={x} y1={ay} x2={x} y2={ay + 5} stroke={AXIS} strokeWidth={1.4} />) }
    for (const t of g.ticks.y) { const y = P(0, t.v)[1]; out.push(<line key={`ty${t.v}`} x1={ax - 5} y1={y} x2={ax} y2={y} stroke={AXIS} strokeWidth={1.4} />) }
  }
  /** Areas and lines (under the rest). */
  const under = (G: Graph, out: React.ReactNode[]) => {
    // areas under the line, faint, each edged in its colour
    // (on a plane they fade at its edge with the grid)
    const areaOut: React.ReactNode[] = []
    for (const a of G.areas) {
      const e = clamp((S.time - a.t0) / 0.6, 0, 1)
      if (e <= 0) continue
      const ps = areaNow(S, G, a).map(q => P(q[0], q[1]))
      if (ps.length < 3) continue
      const edge = a.edge !== false
      const fo = G === G0 || G.areas === G0.areas ? S.dl[`ga:${a.id}`] ?? a.op ?? (a.lit ? 0.3 : 0.15) : a.op ?? (a.lit ? 0.3 : 0.15)
      areaOut.push(<path key={`ar${a.id}`} d={`${pathOf(ps)} Z`} fill={a.col} fillOpacity={fo * e} stroke={edge ? a.col : "none"} strokeWidth={a.lit ? 2.6 : 1.6} strokeOpacity={e} strokeLinejoin="round">{a.lit ? breathe(0.6, 1, "1.8s") : null}</path>)
    }
    if (G.square) out.push(<g key="gareas" mask="url(#pl-pmh)"><g mask="url(#pl-pmv)">{areaOut}</g></g>)
    else out.push(...areaOut)
    // lines, drawn like a pen moving along them; a lit section glows yellow
    const lineOut: React.ReactNode[] = [], ringOut: React.ReactNode[] = []
    for (const l of G.lines) {
      const ps = linePts(S, G, l).map(q => P(q[0], q[1]))
      if (ps.length < 2) continue
      // a line to look at glows under itself
      const glow = S.dl[`lg:${l.id}`] ?? 0, green = S.glowCol[l.id] === GREEN
      if (glow > 0.01) lineOut.push(<g key={`lg${l.id}`} opacity={glow}><path d={pathOf(ps)} stroke={S.glowCol[l.id] ?? YELLOW} strokeWidth={green ? 15 : 11} strokeOpacity={green ? 0.34 : 0.22} strokeLinecap="round" fill="none">{green ? null : breathe(0.35, 1, "1.6s")}</path></g>)
      // lines to be tapped: each has a soft band that breathes, and the one under the mouse lights up
      const ask = S.dl[`lt:${l.id}`] ?? 0, over = S.dl[`lh:${l.id}`] ?? 0
      if (ask > 0.01) lineOut.push(<g key={`lt${l.id}`} opacity={ask * (1 - over)}><path d={pathOf(ps)} stroke={YELLOW} strokeWidth={12} strokeOpacity={0.13} strokeLinecap="round" fill="none">{breathe(0.25, 1, "2.2s")}</path></g>)
      if (over > 0.01) { const i = S.lineHover?.line === l.id && ps.length > 2 ? S.lineHover.seg : null, hs = i !== null && ps[i + 1] ? [ps[i], ps[i + 1]] : ps; lineOut.push(<path key={`lh${l.id}`} d={pathOf(hs)} stroke={YELLOW} strokeWidth={13} strokeOpacity={0.34 * over} strokeLinecap="round" fill="none" />) }
      // a line the student traces is drawn as far as their finger has taken it
      const traced = G.trace?.line === l.id ? G.trace : null
      const pen = traced ? { e: traced.u } : penOf(S, l, g)
      if (traced) {
        // the way to go, faint, and a ring where to start
        lineOut.push(<path key={`tg${l.id}`} d={pathOf(ps)} stroke="#7a7875" strokeOpacity={0.55} strokeWidth={2} fill="none" strokeDasharray="3 7" strokeLinecap="round" />)
        if (traced.u <= 0) { const s0 = ps[0]; ringOut.push(<circle key={`ts${l.id}`} cx={s0[0]} cy={s0[1]} r={12} fill="none" stroke={YELLOW} strokeWidth={2.4}>{breathe(0.3, 1, "1.4s")}</circle>); continue }
      }
      if (pen.e <= 0) continue
      const part = traced ? cutX(l.pts, l.pts[0][0] + (l.pts[l.pts.length - 1][0] - l.pts[0][0]) * traced.u).map(q => P(q[0], q[1])) : cut(ps, pen.e * lenOf(ps))
      if (part.length < 2) continue
      for (const i of l.lit ?? []) if (ps[i + 1]) lineOut.push(<path key={`ll${l.id}-${i}`} d={pathOf([ps[i], ps[i + 1]])} stroke={YELLOW} strokeWidth={8} strokeOpacity={0.35} strokeLinecap="round" fill="none">{breathe(0.4, 1, "1.6s")}</path>)
      lineOut.push(<path key={`ln${l.id}`} d={pathOf(part)} stroke={l.col} strokeWidth={l.w ?? 3} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={l.dash ? "7 6" : undefined} />)
      // lit in green under a point that is on it: the line itself turns green
      if (glow > 0.01 && green) lineOut.push(<path key={`lc${l.id}`} d={pathOf(part)} stroke={GREEN} strokeWidth={(l.w ?? 3) + 1} strokeOpacity={glow} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
      // tapped: yellow under the finger, green if it is the one, and dimming again if it is not
      for (const q of S.linePicks) if (q.line === l.id) {
        const u = pickNow(S, q), two = ps.length > 2 && ps[q.seg + 1] ? [ps[q.seg], ps[q.seg + 1]] : ps, col = q.ok ? GREEN : YELLOW
        if (u > 0.01) lineOut.push(<g key={`pk${l.id}-${q.seg}`} opacity={u}><path d={pathOf(two)} stroke={col} strokeWidth={15} strokeOpacity={0.32} strokeLinecap="round" fill="none" /><path d={pathOf(two)} stroke={col} strokeWidth={(l.w ?? 3) + 2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>)
      }
      if (pen.e < 1) { const tip = part[part.length - 1]; lineOut.push(<circle key={`lp${l.id}`} cx={tip[0]} cy={tip[1]} r={traced ? 7 : 4.5} fill={traced ? YELLOW : l.col}>{traced ? breathe(0.5, 1, "1.2s") : null}</circle>) }
    }
    // lines stay inside the graph (a curve that runs off the top stops at its edge); on a plane they run on and fade with the grid
    if (G.square) out.push(<g key="glines" mask="url(#pl-pmh)"><g mask="url(#pl-pmv)">{lineOut}</g></g>)
    else {
      out.push(<g key="glines" clipPath="url(#pl-gclip)">{lineOut}</g>)
    }
    out.push(...ringOut)
  }
  /** Steps, readings, brackets and points (over the rest). */
  const over = (G: Graph, out: React.ReactNode[]) => {
    // gradient triangles: the run along, then the rise up (or down)
    for (const r of G.tris) {
      const e = smooth(clamp((S.time - r.t0) / 1.6, 0, 1))
      if (e <= 0) continue
      const ends = triEnds(S, G, r)
      const a = P(ends.a[0], ends.a[1]), c = P(ends.b[0], ends.a[1]), b = P(ends.b[0], ends.b[1])
      const n0 = out.length
      // counted out a unit at a time: each part grows as it is counted
      const kc = r.count ? triCount(S, G, r) : null
      const u1 = kc ? (kc.runN ? kc.run / kc.runN : 1) : clamp(e / 0.5, 0, 1), u2 = kc ? (kc.riseN ? kc.rise / kc.riseN : kc.run >= kc.runN ? 1 : 0) : clamp((e - 0.5) / 0.5, 0, 1)
      const runTo = 1, riseTo = 1
      // a rise that ends on a point stops just short of it, so its arrowhead is not under the dot
      const onPt = G.pts.some(q => { const at = ptAt(S, q); return Math.abs(at[0] - ends.b[0]) < 1e-6 && Math.abs(at[1] - ends.b[1]) < 1e-6 })
      const riseLen = Math.abs(b[1] - c[1]), short = r.arrows && onPt && riseLen > 20 ? 8 / riseLen : 0
      const re: Vec = [a[0] + (c[0] - a[0]) * u1 * runTo, c[1]], ue: Vec = [c[0], c[1] + (b[1] - c[1]) * u2 * riseTo * (1 - short)]
      // the fill and the right angle fade in once the step is drawn (never pop in)
      const done = clamp((S.time - r.t0 - 1.6) / 0.4, 0, 1)
      if (r.fill && done > 0) out.push(<path key={`tf${r.id}`} d={`M ${a[0]} ${a[1]} L ${c[0]} ${c[1]} L ${b[0]} ${b[1]} Z`} fill="#e8e6e0" fillOpacity={0.05 * done} stroke="none" />)
      const glowRun = r.lit === "run" || r.lit === "both", glowRise = r.lit === "rise" || r.lit === "both"
      if (glowRun) out.push(<line key={`trg${r.id}`} x1={a[0]} y1={a[1]} x2={re[0]} y2={re[1]} stroke={r.runCol} strokeWidth={10} strokeOpacity={0.22} strokeLinecap="round">{breathe(0.35, 1, "1.5s")}</line>)
      if (glowRise && u2 > 0) out.push(<line key={`tug${r.id}`} x1={c[0]} y1={c[1]} x2={ue[0]} y2={ue[1]} stroke={r.riseCol} strokeWidth={10} strokeOpacity={0.22} strokeLinecap="round">{breathe(0.35, 1, "1.5s")}</line>)
      out.push(<line key={`tr${r.id}`} x1={a[0]} y1={a[1]} x2={re[0]} y2={re[1]} stroke={r.runCol} strokeWidth={2.8} strokeLinecap="round" />)
      if (u2 > 0) out.push(<line key={`tu${r.id}`} x1={c[0]} y1={c[1]} x2={ue[0]} y2={ue[1]} stroke={r.riseCol} strokeWidth={2.8} strokeLinecap="round" />)
      // the right angle where the run meets the rise: a small square inside the step
      if (r.square && done > 0 && Math.abs(c[0] - a[0]) > 20 && Math.abs(b[1] - c[1]) > 20) {
        const sx = Math.sign(a[0] - c[0]), sy = Math.sign(b[1] - c[1]), q = 13
        out.push(<g key={`tq${r.id}`} opacity={done}><path d={`M ${c[0] + sx * q} ${c[1]} L ${c[0] + sx * q} ${c[1] + sy * q} L ${c[0]} ${c[1] + sy * q}`} stroke="#e8e6e0" strokeWidth={1.8} fill="none">{breathe(0.45, 1, "1.6s")}</path></g>)
      }
      // arrowheads: which way the run goes (right or left) and the rise (up or down)
      if (r.arrows) {
        const head = (k: string, tip: Vec, dx: number, dy: number, col: string) => {
          const L = Math.hypot(dx, dy)
          if (L < 1) return
          const ux = dx / L, uy = dy / L
          out.push(<path key={k} d={`M ${tip[0] - ux * 9 - uy * 5} ${tip[1] - uy * 9 + ux * 5} L ${tip[0]} ${tip[1]} L ${tip[0] - ux * 9 + uy * 5} ${tip[1] - uy * 9 - ux * 5}`} stroke={col} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
        }
        if (u1 * runTo > 0.2 && Math.abs(c[0] - a[0]) > 14) head(`tra${r.id}`, re, c[0] - a[0], 0, r.runCol)
        if (u2 * riseTo > 0.2 && Math.abs(b[1] - c[1]) > 14) head(`tua${r.id}`, ue, 0, b[1] - c[1], r.riseCol)
      }
      // counting: a small tick at every unit counted so far
      if (kc) {
        const sx = Math.sign(ends.b[0] - ends.a[0]) || 1, sy = Math.sign(ends.b[1] - ends.a[1]) || 1
        for (let i = 1; i <= Math.floor(kc.run + 1e-9); i++) { const q = P(ends.a[0] + sx * i, ends.a[1]); out.push(<line key={`tc${r.id}r${i}`} x1={q[0]} y1={q[1] - 5} x2={q[0]} y2={q[1] + 5} stroke={r.runCol} strokeWidth={2.2} strokeLinecap="round" />) }
        for (let i = 1; i <= Math.floor(kc.rise + 1e-9); i++) { const q = P(ends.b[0], ends.a[1] + sy * i); out.push(<line key={`tc${r.id}u${i}`} x1={q[0] - 5} y1={q[1]} x2={q[0] + 5} y2={q[1]} stroke={r.riseCol} strokeWidth={2.2} strokeLinecap="round" />) }
      }
      // a step that turns: all of it turns smoothly about its start
      if (r.turn) {
        const deg = r.turn.deg * smooth(clamp((S.time - r.turn.t0) / r.turn.dur, 0, 1))
        const parts = out.splice(n0)
        out.push(<g key={`tt${r.id}`} transform={`rotate(${deg.toFixed(2)} ${a[0].toFixed(1)} ${a[1].toFixed(1)})`}>{parts}</g>)
      }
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
    // from each cross to the line being moved: blue from the ones above it, orange from the ones below
    const gaps = new Map(gapsNow(S, G).map(q => [q.id, q]))
    for (const q of gaps.values()) { const a = P(q.x, q.y), b = P(q.x, q.on); out.push(<line key={`gap${q.id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={q.up >= 0 ? BLUE : ORANGE} strokeWidth={1.8} strokeOpacity={0.55} />) }
    // points: dots, or crosses as the papers mark them
    for (const q of G.pts) {
      if (q.unseen) continue
      const fly = q.from !== undefined && g.table ? smooth(clamp((S.time - q.t0) / 0.9, 0, 1)) : 1
      const u = q.from !== undefined && g.table ? (S.time >= q.t0 ? 1 : 0) : clamp((S.time - q.t0) / 0.4, 0, 1)
      if (u <= 0) continue
      const at = ptAt(S, q)
      const [qx, qy] = P(at[0], at[1])
      const src = q.from !== undefined && g.table ? [g.table.cx(q.from), g.table.cy(1)] : [qx, qy]
      const px = src[0] + (qx - src[0]) * fly, py = src[1] + (qy - src[1]) * fly
      const k = 1 + 0.4 * Math.sin(Math.PI * u)
      if (q.guide) {
        // where it is along the bottom and up the side, as the student moves it
        const d = `M ${px} ${P(0, yAx)[1]} L ${px} ${py} L ${P(xAx, 0)[0]} ${py}`
        out.push(<path key={`pg${q.id}`} d={d} fill="none" stroke={q.guide} strokeWidth={1.8} strokeOpacity={0.85 * u} strokeDasharray="6 5" />)
        out.push(<circle key={`pgx${q.id}`} cx={px} cy={P(0, yAx)[1]} r={4} fill={q.guide} opacity={u} />, <circle key={`pgy${q.id}`} cx={P(xAx, 0)[0]} cy={py} r={4} fill={q.guide} opacity={u} />)
      }
      if (q.ring) out.push(<circle key={`pr${q.id}`} cx={px} cy={py} r={15} fill="none" stroke={q.ring} strokeWidth={2.4} opacity={u}>{breathe(0.35, 1, "1.4s")}</circle>)
      if (q.drag) {
        // a point to drag: yellow, with a breathing halo (bigger while held)
        const held = S.drag?.kind === "graph" && S.drag.what === `pt:${q.id}`
        out.push(<circle key={`ph${q.id}`} cx={px} cy={py} r={held ? 22 : 17} fill={YELLOW} fillOpacity={held ? 0.2 : 0.14} opacity={u}>{held ? null : breathe(0.45, 1, "1.6s")}</circle>)
        if (!q.cross) out.push(<circle key={`pt${q.id}`} cx={px} cy={py} r={8 * k} fill={YELLOW} opacity={u} />)
      }
      if (q.cross) out.push(<path key={`pt${q.id}`} d={`M ${px - 6 * k} ${py - 6 * k} L ${px + 6 * k} ${py + 6 * k} M ${px - 6 * k} ${py + 6 * k} L ${px + 6 * k} ${py - 6 * k}`} stroke={gaps.has(q.id) && gaps.get(q.id)!.up < 0 ? ORANGE : q.drag ? YELLOW : q.col} strokeWidth={2.6} strokeLinecap="round" opacity={u} />)
      else if (!q.drag) out.push(<circle key={`pt${q.id}`} cx={px} cy={py} r={(q.room ? clamp(0.34 * Math.min(q.room[0] * g.ux, q.room[1] * g.uy), 3.6, 11) : G.square ? 6 : 5.5) * k} fill={q.col} opacity={u}>{q.pulse ? breathe(0.5, 1, "1.4s") : null}</circle>)
    }
  }
  if (!G0.square) out.push(<clipPath key="gclipdef" id="pl-gclip"><rect x={g.X0 - 3} y={g.Y0 - 3} width={g.W + 6} height={g.H + 6} /></clipPath>)
  // what a beat took off fades out where it was (under what is up now)
  G0.going.forEach((b, i) => {
    const f = 1 - smooth(clamp((S.time - b.t) / GONE, 0, 1))
    if (f <= 0.01) return
    const F: Graph = { ...G, pts: b.pts, lines: b.lines, tris: b.tris, areas: b.areas, reads: b.reads, spans: b.spans, trace: null, ghostPts: [...G.pts, ...G0.going.flatMap(x => x.pts)] }
    const gone: React.ReactNode[] = []
    under(F, gone); over(F, gone)
    out.push(<g key={`going${b.t}-${i}`} opacity={f}>{gone}</g>)
  })
  under(G, out)
  penLines(S, G, g, out)
  // the ruler: turned about its point; pink rings where it still cuts the curve, yellow once it just touches
  if (G.ruler) {
    const R = G.ruler
    const e = clamp((S.time - R.t0) / 0.6, 0, 1)
    if (e > 0) {
      const [a, b] = rulerEnds(R).map(q => P(q[0], q[1]))
      const c = P(R.at[0], R.at[1])
      const touch = rulerTouches(R)
      const col = touch ? YELLOW : "#c9c7bf"
      const ra = [c[0] + (a[0] - c[0]) * e, c[1] + (a[1] - c[1]) * e], rb = [c[0] + (b[0] - c[0]) * e, c[1] + (b[1] - c[1]) * e]
      out.push(<line key="rul" x1={ra[0]} y1={ra[1]} x2={rb[0]} y2={rb[1]} stroke={col} strokeWidth={touch ? 3 : 2.4} strokeLinecap="round" />)
      if (!touch) for (const x of rulerCuts(R, G)) { const q = P(x, R.f(x)); out.push(<circle key={`rc${x.toFixed(3)}`} cx={q[0]} cy={q[1]} r={9} fill="none" stroke={PINK} strokeWidth={2.4}>{breathe(0.45, 1, "1.2s")}</circle>) }
      out.push(<circle key="rulc" cx={c[0]} cy={c[1]} r={5} fill={touch ? GREEN : col} />)
      // not yet the tangent: it cuts through the curve at the point too
      if (!touch && R.turn) out.push(<circle key="rulx" cx={c[0]} cy={c[1]} r={10} fill="none" stroke={PINK} strokeWidth={2.2}>{breathe(0.45, 1, "1.2s")}</circle>)
      if (R.turn && e >= 1) for (const [k, q] of [["a", ra], ["b", rb]] as [string, number[]][]) out.push(<circle key={`rh${k}`} cx={q[0]} cy={q[1]} r={9} fill={YELLOW} fillOpacity={0.9}>{breathe(0.55, 1, "1.6s")}</circle>)
    }
  }
  // the handle: a point to drag up and down, on a faint track
  if (G.handle) {
    const H = G.handle
    const [hx, hy] = P(H.x, H.glide ? S.dl["gh:y"] ?? H.y : H.y)
    const t0 = P(H.x, H.lo), t1 = P(H.x, H.hi)
    out.push(<line key="htr" x1={hx} y1={Math.max(g.Y0, t1[1])} x2={hx} y2={Math.min(g.Y1, t0[1])} stroke={H.col} strokeOpacity={0.22} strokeWidth={2} strokeDasharray="3 6" />)
    out.push(<circle key="hhalo" cx={hx} cy={hy} r={16} fill={H.col} fillOpacity={0.16}>{breathe(0.4, 1, "1.6s")}</circle>)
    out.push(<circle key="hdot" cx={hx} cy={hy} r={8.5} fill={H.col} />)
  }
  tableLines(S, G, g, out)
  over(G, out)
  // the road: a walker on it moves as the line is drawn, and a faint line on the graph shows the time
  if (G.road && g.road) {
    const R = g.road
    const w = roadAt(S, G, g)
    const line = G.lines.find(x => x.id === G.road?.line)
    out.push(<path key="road" d={`M ${R.x0} ${R.y} L ${R.x1} ${R.y} M ${R.x0} ${R.y - 6} L ${R.x0} ${R.y + 6} M ${R.x1} ${R.y - 6} L ${R.x1} ${R.y + 6}`} stroke={AXIS} strokeWidth={2} strokeLinecap="round" fill="none" />)
    if (w && line) {
      const x = R.x0 + (R.x1 - R.x0) * w.u
      const M = G.move
      if (M && G.road.mode === "dist") out.push(<circle key="walkh" cx={x} cy={R.y} r={16 + (M.t0 === null || M.over ? 3 * Math.sin(S.time * 4) : 0)} fill={YELLOW} fillOpacity={0.18} />)
      out.push(<circle key="walker" cx={x} cy={R.y} r={M ? 9.5 : 8} fill={M && G.road.mode === "dist" ? YELLOW : line.col} />)
      if (M && G.road.mode === "speed") {
        // the speed now, held by the finger, at the end of the line
        const [hx, hy] = P(w.now, G.y0 + M.now * (G.y1 - G.y0))
        out.push(<circle key="spdh" cx={hx} cy={hy} r={16 + (M.t0 === null || M.over ? 3 * Math.sin(S.time * 4) : 0)} fill={YELLOW} fillOpacity={0.18} />)
        out.push(<circle key="spd" cx={hx} cy={hy} r={9.5} fill={YELLOW} />)
      }
      const drawing = M ? M.t0 !== null && !M.over : S.time > line.t0 && S.time < line.t0 + line.dur
      if (drawing) { const nx = P(w.now, 0)[0]; out.push(<line key="now" x1={nx} y1={g.Y0} x2={nx} y2={g.Y1} stroke={line.col} strokeOpacity={0.3} strokeWidth={1.5} />) }
    }
  }
  return <g opacity={G.vis.v}>{out}</g>
}
