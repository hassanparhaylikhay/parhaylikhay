"use client"

import type { Vec } from "../geometry"
import { type Scene, type Layout, BLUE, YELLOW, PINK, GREEN, CHALK, clamp, smooth } from "./scene"
import { type GGeom } from "./graph"
import { viewOf } from "./graph"
import { roadLine } from "./routes"
import { type Line2, type MMirror, type Moves, type MPin, type Tool, HAND, MGONE, armCol, acrossView, arrowEnds, arrowOp, axisOf, carried, grips, heart, mirrorAt, movesGeom, outOf, pinAt, poseNow, rayFrom, shapeAt, sheetOf, tieEnd, tieStart, toolC, toolM, turnBy } from "./moves"

const PAPER = "#e8e6e0"
const breathe = (lo: number, hi: number, dur = "1.8s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />
const f1 = (v: number) => v.toFixed(1)
const path = (ps: Vec[], shut = true) => `${ps.map((p, i) => `${i ? "L" : "M"} ${f1(p[0])} ${f1(p[1])}`).join(" ")}${shut ? " Z" : ""}`
const lenOf = (ps: Vec[]) => ps.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0)
/** The first `l` pixels of a line through these points. */
function cut(ps: Vec[], l: number): Vec[] {
  const out: Vec[] = [ps[0]]
  let run = 0
  for (let i = 1; i < ps.length; i++) {
    const d = Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1])
    if (run + d >= l) { const u = d ? (l - run) / d : 1; out.push([ps[i - 1][0] + (ps[i][0] - ps[i - 1][0]) * u, ps[i - 1][1] + (ps[i][1] - ps[i - 1][1]) * u]); return out }
    out.push(ps[i]); run += d
  }
  return out
}
/** An arrow's head at `tip`, going the way (dx, dy) does. */
const headAt = (tip: Vec, dx: number, dy: number, s = 10) => { const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; return `M ${f1(tip[0] - ux * s - uy * s * 0.52)} ${f1(tip[1] - uy * s + ux * s * 0.52)} L ${f1(tip[0])} ${f1(tip[1])} L ${f1(tip[0] - ux * s + uy * s * 0.52)} ${f1(tip[1] - uy * s - ux * s * 0.52)}` }

/** The shapes, vectors, arcs, rays and halves of one lot (what is up now, or what is fading). */
function lot(S: Scene, g: GGeom, M: Pick<Moves, "shapes" | "arrows" | "arcs" | "rays" | "ties">, under: React.ReactNode[], over: React.ReactNode[], k: string) {
  const P = (q: Vec): Vec => g.P(q[0], q[1]), T = S.time
  const e = (t0: number, dur: number) => smooth(clamp((T - t0) / Math.max(0.01, dur), 0, 1))
  for (const r of M.rays) {
    const u = e(r.t0, r.dur)
    if (u <= 0) continue
    // light: out from the lamp through the corner; or back through the lamp and on
    const rc = rayFrom(S, r), c = P(rc), far = P([rc[0] + (r.thru[0] - rc[0]) * r.to, rc[1] + (r.thru[1] - rc[1]) * r.to]), a = r.to < 0 ? P(r.thru) : c, ps = cut([a, ...(r.to < 0 ? [c] : []), far], u * lenOf([a, ...(r.to < 0 ? [c] : []), far]))
    if (r.lit) under.push(<path key={`${k}rg${r.id}`} d={path(ps, false)} stroke={YELLOW} strokeWidth={9} strokeOpacity={0.2} fill="none" strokeLinecap="round">{breathe(0.4, 1)}</path>)
    under.push(<path key={`${k}ry${r.id}`} d={path(ps, false)} stroke={r.col ?? YELLOW} strokeWidth={r.w ?? 1.6} strokeOpacity={0.75} strokeDasharray={r.dash ? "6 5" : undefined} fill="none" strokeLinecap="round" />)
    if (r.count) for (let i = 1; i <= Math.floor(Math.abs(r.to) + 1e-6); i++) for (const s of r.to < 0 ? [-1, ...(i === 1 ? [1] : [])] : [1]) { const q = P([rc[0] + (r.thru[0] - rc[0]) * i * s, rc[1] + (r.thru[1] - rc[1]) * i * s]); if (u > (i * 0.9) / Math.abs(r.to)) under.push(<circle key={`${k}rc${r.id}${i}${s}`} cx={q[0]} cy={q[1]} r={3.6} fill={r.col ?? YELLOW} />) }
  }
  for (const s of M.shapes) {
    const ps = shapeAt(S, s).map(P), col = s.col ?? BLUE, op = s.op ?? 1, shut = !s.open
    const u = e(s.t0, s.dur)
    if (u <= 0) continue
    const inked = s.print ? 1 : u, fillIn = s.print ? u : clamp((T - s.t0 - s.dur * 0.75) / 0.5, 0, 1), ring = shut ? [...ps, ps[0]] : ps
    if (shut) under.push(<path key={`${k}sf${s.id}`} d={path(ps)} fill={col} fillOpacity={(s.fill ?? 0.16) * fillIn * op} stroke="none" />)
    // (a print comes with a flash that sinks into the page)
    if (s.print) { const f = 1 - clamp((T - s.t0) / 1.4, 0, 1); if (f > 0.01) under.push(<path key={`${k}sp${s.id}`} d={path(ps)} fill={col} fillOpacity={0.4 * f * u} stroke={col} strokeWidth={8 * f} strokeOpacity={0.3 * f} strokeLinejoin="round" />) }
    if (s.lit) under.push(<path key={`${k}sg${s.id}`} d={path(ps, shut)} fill="none" stroke={YELLOW} strokeWidth={10} strokeOpacity={0.24} strokeLinejoin="round" strokeLinecap="round">{breathe(0.35, 1, "1.6s")}</path>)
    for (const i of s.edges ?? []) { const a = ps[i], b = ps[(i + 1) % ps.length]; if (a && b) under.push(<path key={`${k}se${s.id}${i}`} d={path([a, b], false)} stroke={YELLOW} strokeWidth={9} strokeOpacity={0.36} strokeLinecap="round" fill="none">{breathe(0.4, 1, "1.6s")}</path>) }
    const pen = inked >= 1 ? ring : cut(ring, inked * lenOf(ring))
    under.push(<path key={`${k}so${s.id}`} d={path(inked >= 1 ? ps : pen, inked >= 1 && shut)} fill="none" stroke={col} strokeWidth={2.6} strokeOpacity={op * (s.print ? u : 1)} strokeDasharray={s.dash ? "7 6" : undefined} strokeLinejoin="round" strokeLinecap="round" />)
    if (inked < 1 && pen.length) { const t = pen[pen.length - 1]; over.push(<circle key={`${k}st${s.id}`} cx={t[0]} cy={t[1]} r={4} fill={col} />) }
    if (s.dots) ps.forEach((q, i) => over.push(<circle key={`${k}sd${s.id}${i}`} cx={q[0]} cy={q[1]} r={4.6} fill={col} opacity={op * fillIn} />))
    for (const i of s.ring ?? []) if (ps[i]) over.push(<circle key={`${k}sr${s.id}${i}`} cx={ps[i][0]} cy={ps[i][1]} r={11} fill="none" stroke={s.ringCol ?? YELLOW} strokeWidth={2.4} opacity={op}>{breathe(0.35, 1, "1.4s")}</circle>)
  }
  for (const t of M.ties) {
    const u = e(t.t0, t.dur)
    if (u <= 0) continue
    const a = P(tieStart(S, t)), b = P(tieEnd(S, t)), m: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], col = t.col ?? CHALK, to: Vec = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    if (t.lit) under.push(<line key={`${k}tg${t.id}`} x1={a[0]} y1={a[1]} x2={to[0]} y2={to[1]} stroke={YELLOW} strokeWidth={9} strokeOpacity={0.22} strokeLinecap="round">{breathe(0.4, 1)}</line>)
    over.push(<line key={`${k}tl${t.id}`} x1={a[0]} y1={a[1]} x2={to[0]} y2={to[1]} stroke={col} strokeWidth={1.8} strokeDasharray="5 5" strokeLinecap="round" />)
    const d = clamp((T - t.t0 - t.dur) / 0.4, 0, 1), l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (t.marks && d > 0 && l > 30) {
      const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, q = 9
      // one short stroke across each half: they are the same length (their numbers say it, when they have them)
      if (t.tex === "" || (!t.tex && !t.flip)) for (const [i, h] of [[0, 0.25], [1, 0.75]] as [number, number][]) { const x = a[0] + (b[0] - a[0]) * h, y = a[1] + (b[1] - a[1]) * h; over.push(<line key={`${k}tm${t.id}${i}`} x1={x - uy * 6} y1={y + ux * 6} x2={x + uy * 6} y2={y - ux * 6} stroke={col} strokeWidth={2} strokeLinecap="round" opacity={d} />) }
      over.push(<path key={`${k}tq${t.id}`} d={`M ${f1(m[0] + ux * q)} ${f1(m[1] + uy * q)} L ${f1(m[0] + ux * q + uy * q)} ${f1(m[1] + uy * q - ux * q)} L ${f1(m[0] + uy * q)} ${f1(m[1] - ux * q)}`} fill="none" stroke={col} strokeWidth={1.7} opacity={d} />)
    }
  }
  for (const r of M.arcs) {
    const u = e(r.t0, r.dur)
    if (u <= 0) continue
    const n = Math.max(2, Math.ceil(Math.abs(r.deg * u) / 4)), kk = r.r ?? 1, from: Vec = [r.c[0] + (r.from[0] - r.c[0]) * kk, r.c[1] + (r.from[1] - r.c[1]) * kk], ps = Array.from({ length: n + 1 }, (_, i) => P(turnBy(from, r.c, (r.deg * u * i) / n))), col = r.col ?? CHALK
    if (r.lit) under.push(<path key={`${k}ag${r.id}`} d={path(ps, false)} stroke={YELLOW} strokeWidth={9} strokeOpacity={0.22} fill="none" strokeLinecap="round">{breathe(0.4, 1)}</path>)
    over.push(<path key={`${k}ac${r.id}`} d={path(ps, false)} stroke={col} strokeWidth={2} fill="none" strokeLinecap="round" strokeDasharray="5 5" />)
    const a = ps[ps.length - 2], b = ps[ps.length - 1]
    if (u > 0.15) over.push(<path key={`${k}ah${r.id}`} d={headAt(b, b[0] - a[0], b[1] - a[1], 9)} stroke={col} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
  }
  for (const A of M.arrows) {
    const u = e(A.t0, A.dur), q = arrowEnds(S, A)
    if (u <= 0 || !q) continue
    let a = P(q[0]), b = P(q[1])
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), col = A.col ?? CHALK, op = arrowOp(S, A)
    if (l < 1) continue
    const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l
    if (A.off) { a = [a[0] + uy * A.off, a[1] - ux * A.off]; b = [b[0] + uy * A.off, b[1] - ux * A.off] }
    const t: Vec = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], w = A.w ?? 3
    if (A.lit) under.push(<line key={`${k}vg${A.id}`} x1={a[0]} y1={a[1]} x2={t[0]} y2={t[1]} stroke={YELLOW} strokeWidth={11} strokeOpacity={0.24} strokeLinecap="round">{breathe(0.35, 1, "1.5s")}</line>)
    over.push(<line key={`${k}vl${A.id}`} x1={a[0]} y1={a[1]} x2={t[0]} y2={t[1]} stroke={col} strokeWidth={w} strokeOpacity={op} strokeDasharray={A.dash ? "7 6" : undefined} strokeLinecap="round" />)
    if (A.parts) for (let i = 1; i < A.parts; i++) { const h = i / A.parts, z = smooth(clamp((T - A.t0 - A.dur - i * 0.35) / 0.35, 0, 1)), x = a[0] + (b[0] - a[0]) * h, y = a[1] + (b[1] - a[1]) * h; if (z > 0) over.push(<line key={`${k}vp${A.id}${i}`} x1={x - uy * 9 * z} y1={y + ux * 9 * z} x2={x + uy * 9 * z} y2={y - ux * 9 * z} stroke={CHALK} strokeWidth={2.2} strokeLinecap="round" opacity={z} />) }
    const hs = Math.min(12, 5 + l * 0.16)
    if (!A.plain && l * u > 6) { const m = typeof A.mid === "number" ? A.mid : 0.5, tip: Vec = A.mid ? [a[0] + (b[0] - a[0]) * Math.min(u, m) + ux * hs * 0.5, a[1] + (b[1] - a[1]) * Math.min(u, m) + uy * hs * 0.5] : t; if (!A.mid || u > m) over.push(<path key={`${k}vh${A.id}`} d={headAt(tip, ux, uy, hs)} stroke={col} strokeWidth={w} strokeOpacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round" />) }
  }
}

/** The mirror: a dashed line right across the plane, as the papers draw it. */
function mirrorLine(S: Scene, g: GGeom, V: { x0: number; x1: number; y0: number; y1: number }, M: MMirror, m: Line2, k: string, held: boolean) {
  const [a, b] = acrossView(V, m).map(q => g.P(q[0], q[1])), u = smooth(clamp((S.time - M.t0) / M.dur, 0, 1))
  if (u <= 0) return null
  const col = M.drag ? YELLOW : M.col, mid: Vec = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], at = (t: number): Vec => [mid[0] + (t - mid[0]) * u, 0]
  void at
  const pa: Vec = [mid[0] + (a[0] - mid[0]) * u, mid[1] + (a[1] - mid[1]) * u], pb: Vec = [mid[0] + (b[0] - mid[0]) * u, mid[1] + (b[1] - mid[1]) * u]
  return (
    <g key={k}>
      {(M.glow || M.drag) && <line x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} stroke={YELLOW} strokeWidth={held ? 16 : 11} strokeOpacity={0.18} strokeLinecap="round">{held ? null : breathe(0.4, 1)}</line>}
      <line x1={pa[0]} y1={pa[1]} x2={pb[0]} y2={pb[1]} stroke={col} strokeWidth={2.4} strokeDasharray={M.dash ? "9 6" : undefined} strokeLinecap="round" />
    </g>
  )
}

const pinMark = (p: Vec, u: number, drag: boolean, held: boolean, k: string) => {
  const col = drag ? YELLOW : CHALK, d = (1 - u) * 26
  // a drawing pin seen from above, pressed into the page
  return (
    <g key={k} opacity={u} transform={`translate(0 ${f1(-d)})`}>
      {drag && <circle cx={p[0]} cy={p[1]} r={held ? 22 : 17} fill={YELLOW} fillOpacity={held ? 0.22 : 0.15}>{held ? null : breathe(0.45, 1, "1.6s")}</circle>}
      <circle cx={p[0] + 1.6} cy={p[1] + 2.4} r={8.4} fill="#000" opacity={0.4} />
      <circle cx={p[0]} cy={p[1]} r={8} fill={col} />
      <circle cx={p[0]} cy={p[1]} r={4.2} fill="#0d1216" fillOpacity={0.22} />
      <circle cx={p[0]} cy={p[1]} r={1.7} fill="#0d1216" />
    </g>
  )
}
/** The tip of a pencil that holds the paper down. */
const pencilMark = (p: Vec, u: number, k: string, lean = 32) => {
  const d = (1 - u) * 40, wood = "#e9c79a", a = (lean * Math.PI) / 180
  return (
    <g key={k} opacity={u} transform={`translate(${f1(p[0] + d * Math.sin(a))} ${f1(p[1] - d * Math.cos(a))}) rotate(${lean})`}>
      <path d="M 3 3 L 10 -14 L 10 -72 L 20 -70 L 14 -10 Z" fill="#000" opacity={0.3} filter="url(#mv-soft)" />
      <path d="M 0 0 L -2.6 -7 L 2.6 -7 Z" fill="#2a2e31" stroke="#c9c7bf" strokeWidth={0.6} />
      <path d="M -2.6 -7 L -6.5 -18 L 6.5 -18 L 2.6 -7 Z" fill={wood} />
      <path d="M -6.5 -18 L -6.5 -66 L 6.5 -66 L 6.5 -18 Z" fill={YELLOW} />
      <path d="M -2.2 -18 L -2.2 -66 L 2.2 -66 L 2.2 -18 Z" fill="#fff8b8" />
      <path d="M -6.5 -66 L -6.5 -74 L 6.5 -74 L 6.5 -66 Z" fill="#c9c7bf" />
      <path d="M -6.5 -74 Q -6.5 -82 0 -82 Q 6.5 -82 6.5 -74 Z" fill={PINK} />
    </g>
  )
}
/** A clock's face round the pin: twelve marks and a hand. */
function clockFace(S: Scene, g: GGeom, pin: MPin, c: Vec, k: string) {
  const C = pin.clock!, u = smooth(clamp((S.time - pin.t0) / 0.7, 0, 1)), p = g.P(c[0], c[1]), r = C.r * g.ux, turned = ((S.dl["mv:clk"] ?? 0) * Math.PI) / 180, big = r > 70
  if (u <= 0) return null
  const on = (a: number, d: number): Vec => [p[0] + Math.sin(a) * r * d, p[1] - Math.cos(a) * r * d], tip = on(-turned, big ? 0.62 : 0.78)
  return (
    <g key={k} opacity={u}>
      <circle cx={p[0]} cy={p[1]} r={r * (0.9 + 0.1 * u)} fill="#0d1216" fillOpacity={0.92} stroke={CHALK} strokeOpacity={0.75} strokeWidth={big ? 2.4 : 1.8} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, q0 = on(a, i % 3 ? 0.93 : 0.9), q1 = on(a, 0.985); return <line key={i} x1={q0[0]} y1={q0[1]} x2={q1[0]} y2={q1[1]} stroke={CHALK} strokeOpacity={i % 3 ? 0.55 : 0.95} strokeWidth={i % 3 ? 1.4 : 2.2} strokeLinecap="round" /> })}
      <path d={`M ${f1(p[0])} ${f1(p[1])} L ${f1(tip[0])} ${f1(tip[1])} ${headAt(tip, tip[0] - p[0], tip[1] - p[1], big ? 13 : 8)}`} stroke={YELLOW} strokeWidth={big ? 4 : 2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {big && <circle cx={p[0]} cy={p[1]} r={6} fill={YELLOW} />}
    </g>
  )
}
const lampMark = (p: Vec, u: number, drag: boolean, held: boolean, k: string) => (
  <g key={k} opacity={u}>
    <circle cx={p[0]} cy={p[1]} r={34} fill="url(#mv-glow)" />
    {drag && <circle cx={p[0]} cy={p[1]} r={held ? 22 : 17} fill="none" stroke={YELLOW} strokeWidth={1.8} strokeOpacity={0.7}>{held ? null : breathe(0.3, 1, "1.6s")}</circle>}
    <circle cx={p[0]} cy={p[1]} r={6.5} fill={YELLOW} />
    <circle cx={p[0]} cy={p[1]} r={3} fill="#fffdf0" />
  </g>
)

/** The tool in the hand: the sheet of tracing paper with the shape on it (or the light through the shape), and the way it has come. */
function toolView(S: Scene, g: GGeom, T: Tool, pose: number[], c: Vec, m: Line2, op: number, held: boolean, below: React.ReactNode[], out: React.ReactNode[], k: string) {
  const P = (q: Vec): Vec => g.P(q[0], q[1]), at = carried(S, T, pose, c, m), ps = T.pts.map(at).map(P), n = pose[2]
  const e = smooth(clamp((S.time - T.t0) / 0.7, 0, 1)) * op
  if (e <= 0.01) return
  if (T.arrow) {
    // an arrow in the hand, with its run and rise under it
    const [a, b] = ps, l = Math.hypot(b[0] - a[0], b[1] - a[1]), q: Vec = [b[0], a[1]], live = T.open && !T.auto
    if (T.draw && l < 2) { if (T.from || held) out.push(<g key={`${k}st`} opacity={e}><circle cx={a[0]} cy={a[1]} r={15} fill={YELLOW} fillOpacity={0.16}>{breathe(0.4, 1, "1.6s")}</circle><circle cx={a[0]} cy={a[1]} r={5} fill={T.col} /></g>); return }
    if (T.arm) {
      if (Math.abs(q[0] - a[0]) > 8) out.push(<path key={`${k}run`} d={`${path([a, q], false)} ${headAt(q, q[0] - a[0], 0, 9)}`} stroke={BLUE} strokeWidth={2.8} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
      if (Math.abs(b[1] - q[1]) > 8) out.push(<path key={`${k}ris`} d={`${path([q, b], false)} ${headAt(b, 0, b[1] - q[1], 9)}`} stroke={PINK} strokeWidth={2.8} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
    }
    // (not pulled out yet: a dot to hold)
    if (l < 2) { if (T.k === "tip" && live) out.push(<g key={`${k}st`} opacity={e}><circle cx={a[0]} cy={a[1]} r={held ? 21 : 17} fill={YELLOW} fillOpacity={0.2}>{breathe(0.4, 1, "1.6s")}</circle><circle cx={a[0]} cy={a[1]} r={6} fill={T.col} /></g>); return }
    if (live && T.k === "slide") out.push(<line key={`${k}ag`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={YELLOW} strokeWidth={held ? 20 : 15} strokeOpacity={held ? 0.24 : 0.18} strokeLinecap="round">{held ? null : breathe(0.4, 1, "1.6s")}</line>)
    out.push(<path key={`${k}ar`} d={`${path([a, b], false)} ${headAt(b, b[0] - a[0], b[1] - a[1], Math.min(13, 5 + l * 0.16))}`} stroke={T.col} strokeWidth={3.4} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
    out.push(<circle key={`${k}at`} cx={a[0]} cy={a[1]} r={3.6} fill={T.col} opacity={e} />)
    if (live && !T.draw) for (const [i, z] of grips(T, c, m).map(at).map(P).entries()) out.push(<g key={`${k}gr${i}`} opacity={e}><circle cx={z[0]} cy={z[1]} r={held ? 19 : 15} fill={YELLOW} fillOpacity={held ? 0.24 : 0.16}>{held ? null : breathe(0.4, 1, "1.6s")}</circle>{T.k === "slide" ? <><circle cx={z[0]} cy={z[1]} r={7.5} fill={YELLOW} />{gripSign(T, z, c, g)}</> : null}</g>)
    return
  }
  const gone = T.k === "slide" || T.k === "free" ? Math.hypot(pose[0], pose[1]) > 0.02 : T.k === "grow" ? Math.abs(n - 1) > 0.01 : Math.abs(n) > 0.01
  if (T.k === "grow") {
    // light from the lamp through every corner, out to the image
    const beam = (T.way ? T.pts.slice(-1) : T.pts).map(p => ({ p: P(p), q: P(at(p)) })), L = P(c), far = Math.max(1, Math.abs(n))
    const hull = coneOf(L, beam.flatMap(b => (n < 0 ? [b.q] : Math.abs(n) > 1 ? [b.q] : [b.p])))
    if (hull) below.push(<path key={`${k}cone`} d={path(hull)} fill="url(#mv-beam)" opacity={0.9 * e} />)
    const back = n < 0 ? coneOf(L, beam.map(b => b.p)) : null
    if (back) below.push(<path key={`${k}cone2`} d={path(back)} fill="url(#mv-beam)" opacity={0.9 * e} />)
    void far
    beam.forEach((b, i) => {
      const end = n < 0 ? b.q : Math.abs(n) >= 1 ? b.q : b.p, from = n < 0 ? b.p : L
      below.push(<line key={`${k}rl${i}`} x1={from[0]} y1={from[1]} x2={end[0]} y2={end[1]} stroke={YELLOW} strokeWidth={1.5} strokeOpacity={0.6 * e} strokeLinecap="round" />)
    })
  } else if (T.sheet) {
    const sh = sheetOf(T, c, m).map(at).map(P), o = pose[3] ?? 0, up = T.k === "fold" ? Math.sin(Math.PI * clamp(n, 0, 1)) : Math.max(held ? 1 : 0, T.k === "free" ? Math.sin(Math.PI * clamp(o, 0, 1)) : 0), lift = 2 + 7 * up, back = (T.k === "fold" && n > 0.5) || (T.k === "free" && o > 0.5)
    out.push(<path key={`${k}shd`} d={path(sh.map(q => [q[0] + lift * 0.6, q[1] + lift] as Vec))} fill="#000" opacity={0.32 * e} filter="url(#mv-soft)" />)
    out.push(<path key={`${k}sht`} d={path(sh)} fill={back ? "#c9d6df" : PAPER} fillOpacity={(0.1 + 0.13 * up) * e} stroke={PAPER} strokeOpacity={(0.5 + 0.3 * up) * e} strokeWidth={1.3} strokeLinejoin="round" />)
    // (the crease, along the mirror)
    if (T.k === "fold" && Math.abs(outOf(m, sheetOf(T, c, m)[0])) < 0.01) { const h = sh.slice(0, 2); out.push(<line key={`${k}hng`} x1={h[0][0]} y1={h[0][1]} x2={h[1][0]} y2={h[1][1]} stroke={PAPER} strokeOpacity={0.75 * e} strokeWidth={2.2} strokeLinecap="round" />) }
  }
  // the way each corner has come
  if (T.trail !== false && gone) T.pts.forEach((p, i) => {
    if (typeof T.trail === "number" && T.trail !== i) return
    const one = typeof T.trail === "number"
    if (T.k === "slide") { const a = P(p), b = P(at(p)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 10) out.push(<path key={`${k}tr${i}`} d={`${path([a, b], false)} ${headAt(b, b[0] - a[0], b[1] - a[1], 8)}`} stroke={CHALK} strokeWidth={one ? 2.2 : 1.6} strokeOpacity={(one ? 1 : 0.7) * e} fill="none" strokeLinecap="round" strokeLinejoin="round" />) }
    if (T.k === "turn") { const s = Math.max(2, Math.ceil(Math.abs(n) / 4)), arc = Array.from({ length: s + 1 }, (_, j) => P(turnBy(p, c, (n * j) / s))), a = arc[arc.length - 2], b = arc[arc.length - 1]; if (Math.abs(n) > 3) out.push(<path key={`${k}tr${i}`} d={`${path(arc, false)} ${headAt(b, b[0] - a[0], b[1] - a[1], 8)}`} stroke={CHALK} strokeWidth={one ? 2.2 : 1.6} strokeOpacity={(one ? 1 : 0.7) * e} fill="none" strokeLinecap="round" strokeLinejoin="round" />) }
    if (T.k === "fold") {
      // over the top: the corner's way, seen as an arch
      const arch = Array.from({ length: 19 }, (_, j) => P(carried(S, T, [0, 0, (n * j) / 18], c, m)(p)))
      out.push(<path key={`${k}tr${i}`} d={path(arch, false)} stroke={CHALK} strokeWidth={1.6} strokeOpacity={0.6 * e} strokeDasharray="4 5" fill="none" strokeLinecap="round" />)
    }
  })
  const pen = T.trace ? smooth(clamp((S.time - T.t0 - 0.9) / 1.7, 0, 1)) : 1
  if (T.hand !== null) {
    // the arrow on the paper: straight up from the pin before it turns
    const h = smooth(clamp((S.time - T.hand) / 1.1, 0, 1)), a = P(c), b = P(at([c[0], c[1] + HAND * h]))
    if (h > 0.02) out.push(<path key={`${k}hd`} d={`${path([a, b], false)}${h > 0.3 ? ` ${headAt(b, b[0] - a[0], b[1] - a[1], 12)}` : ""}`} stroke={T.col} strokeWidth={3} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
  }
  if (T.way) {
    // across, then up or down: two arrows that stay as they are on the paper
    ps.slice(1).forEach((b, i) => { const a = ps[i]; out.push(<path key={`${k}wy${i}`} d={`${path([a, b], false)} ${headAt(b, b[0] - a[0], b[1] - a[1], 11)}`} stroke={armCol(T.pts[i], T.pts[i + 1])} strokeWidth={3.4} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />) })
    const z = ps[ps.length - 1]
    out.push(<circle key={`${k}wz`} cx={z[0]} cy={z[1]} r={5.6} fill={T.col} opacity={e} />)
  } else if (pen >= 1) out.push(<path key={`${k}cp`} d={path(ps)} fill={T.col} fillOpacity={0.16 * e * (T.trace ? clamp((S.time - T.t0 - 2.6) / 0.4, 0, 1) : 1)} stroke={T.col} strokeWidth={2.8} strokeOpacity={e} strokeLinejoin="round" />)
  else if (pen > 0) {
    // the pen goes round the shape under the paper
    const done = cut([...ps, ps[0]], pen * lenOf([...ps, ps[0]])), tip = done[done.length - 1]
    out.push(<path key={`${k}cp`} d={path(done, false)} fill="none" stroke={T.col} strokeWidth={2.8} strokeOpacity={e} strokeLinejoin="round" strokeLinecap="round" />, <circle key={`${k}pen`} cx={tip[0]} cy={tip[1]} r={4.6} fill={T.col} opacity={e} />)
  }
  if (T.k === "slide" && T.step !== null && gone) {
    // one corner's step: across first, then up or down
    const p = T.pts[T.step], a = P(p), b = P(at(p)), q: Vec = [b[0], a[1]]
    if (Math.abs(q[0] - a[0]) > 8) out.push(<path key={`${k}run`} d={`${path([a, q], false)} ${headAt(q, q[0] - a[0], 0, 9)}`} stroke={BLUE} strokeWidth={3} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
    if (Math.abs(b[1] - q[1]) > 8) out.push(<path key={`${k}ris`} d={`${path([q, b], false)} ${headAt(b, 0, b[1] - q[1], 9)}`} stroke={PINK} strokeWidth={3} strokeOpacity={e} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
  }
  if (T.open && !T.auto) for (const [i, q] of grips(T, c, m).map(at).map(P).entries()) out.push(
    <g key={`${k}gr${i}`} opacity={e * (T.k === "free" ? S.dl[T.can.includes("turn") && i === 0 ? "mv:gt" : "mv:go"] ?? 1 : 1)}>
      <circle cx={q[0]} cy={q[1]} r={held ? 19 : 15} fill={YELLOW} fillOpacity={held ? 0.24 : 0.16}>{held ? null : breathe(0.4, 1, "1.6s")}</circle>
      <circle cx={q[0]} cy={q[1]} r={T.k === "grow" ? 6 : 7.5} fill={YELLOW} />
      {T.k === "free" ? looseSign(T, q, i, pose, g) : T.k !== "grow" && gripSign(T, q, c, g)}
    </g>,
  )
}
/** The way a finger takes along the roads of a diagram: a thick yellow line behind it, with a dot at every stop it has passed. */
function wayView(S: Scene, g: GGeom, line: Vec[], op: number, o: { open: boolean; held: boolean; stops: Vec[] }, under: React.ReactNode[], over: React.ReactNode[], k: string) {
  if (!line.length || op <= 0.01) return
  const ps = line.map(q => g.P(q[0], q[1])), end = ps[ps.length - 1], l = lenOf(ps), a = ps[ps.length - 2]
  if (l > 1) under.push(<path key={`${k}g`} d={path(ps, false)} stroke={YELLOW} strokeWidth={15} strokeOpacity={0.17 * op} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
  if (l > 1) over.push(<path key={`${k}l`} d={path(ps, false)} stroke={YELLOW} strokeWidth={4.6} strokeOpacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
  o.stops.forEach((q, i) => { const p = g.P(q[0], q[1]); over.push(<circle key={`${k}s${i}`} cx={p[0]} cy={p[1]} r={5.4} fill={YELLOW} opacity={op} />) })
  if (o.open) over.push(<circle key={`${k}h`} cx={end[0]} cy={end[1]} r={o.held ? 21 : 17} fill={YELLOW} fillOpacity={o.held ? 0.26 : 0.2}>{o.held ? null : breathe(0.4, 1, "1.6s")}</circle>)
  over.push(<circle key={`${k}e`} cx={end[0]} cy={end[1]} r={o.open ? 7 : 5.4} fill={YELLOW} opacity={op} />)
  if (l > 26 && a && !o.held) over.push(<path key={`${k}a`} d={headAt(end, end[0] - a[0], end[1] - a[1], 14)} stroke={YELLOW} strokeWidth={4.2} strokeOpacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round" />)
}
/** On a loose sheet: a curved arrow at the corner that turns it, two arrows apart at the edge that turns it over. */
function looseSign(T: Tool, q: Vec, i: number, pose: number[], g: GGeom) {
  const ink = { stroke: YELLOW, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const }, o = g.P(T.c[0] + pose[0], T.c[1] + pose[1])
  if (T.can.includes("turn") && i === 0) {
    const r = Math.hypot(q[0] - o[0], q[1] - o[1]) + 12, a = Math.atan2(q[1] - o[1], q[0] - o[0]), w = 17 / r, on = (t: number): Vec => [o[0] + r * Math.cos(a + t), o[1] + r * Math.sin(a + t)], ps = Array.from({ length: 9 }, (_, j) => on(-w + (2 * w * j) / 8))
    return <path d={`${path(ps, false)} ${headAt(ps[8], ps[8][0] - ps[7][0], ps[8][1] - ps[7][1], 6)} ${headAt(ps[0], ps[0][0] - ps[1][0], ps[0][1] - ps[1][1], 6)}`} {...ink} />
  }
  // (it goes across the paper, to the other side)
  const l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, u: Vec = [(o[0] - q[0]) / l, (o[1] - q[1]) / l], a: Vec = [q[0] + u[0] * 11, q[1] + u[1] * 11], b: Vec = [q[0] + u[0] * 25, q[1] + u[1] * 25]
  return l < 14 ? null : <path d={`${path([a, b], false)} ${headAt(b, u[0], u[1], 6)}`} {...ink} />
}
/** Which way the grip goes, in dark ink on the yellow. */
function gripSign(T: Tool, q: Vec, c: Vec, g: GGeom) {
  const ink = { stroke: "#0d1216", strokeWidth: 1.5, fill: "none", strokeLinecap: "round" as const }
  if (T.k === "slide") return <path d={`M ${q[0] - 4} ${q[1]} h 8 M ${q[0]} ${q[1] - 4} v 8`} {...ink} />
  if (T.k === "turn") { const o = g.P(c[0], c[1]), a = Math.atan2(q[1] - o[1], q[0] - o[0]) + Math.PI / 2; return <path d={`M ${f1(q[0] - 4 * Math.cos(a))} ${f1(q[1] - 4 * Math.sin(a))} L ${f1(q[0] + 4 * Math.cos(a))} ${f1(q[1] + 4 * Math.sin(a))}`} {...ink} /> }
  return <circle cx={q[0]} cy={q[1]} r={2.4} {...ink} />
}
/** The outline of the light from a lamp round these points: the lamp, then the points at the two edges of the beam and what is past them. */
function coneOf(L: Vec, ps: Vec[]): Vec[] | null {
  const qs = ps.filter(p => Math.hypot(p[0] - L[0], p[1] - L[1]) > 3)
  if (qs.length < 2) return null
  const pts = [L, ...qs].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o: Vec, a: Vec, b: Vec) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (xs: Vec[]) => { const h: Vec[] = []; for (const p of xs) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
  return [...half(pts), ...half([...pts].reverse())]
}

/** Shapes, tracing paper, mirrors, pins, lamps and vectors on the coordinate plane. */
export default function MovesView({ S, L }: { S: Scene; L: Layout }) {
  const M = S.moves, g = M && movesGeom(S, L)
  if (!M || M.vis.v < 0.01 || !g || !S.graph) return null
  const V = viewOf(S, S.graph), under: React.ReactNode[] = [], over: React.ReactNode[] = [], sheet: React.ReactNode[] = [], top: React.ReactNode[] = []
  const held = S.drag?.kind === "moves" ? S.drag.what : null, now = (t: number) => 1 - smooth(clamp((S.time - t) / MGONE, 0, 1))
  M.going.forEach((q, i) => {
    const f = now(q.t)
    if (f <= 0.01) return
    const a: React.ReactNode[] = [], b: React.ReactNode[] = []
    lot(S, g, q, a, b, `g${i}`)
    under.push(<g key={`go${q.t}-${i}`} opacity={f}>{a}{b}</g>)
  })
  if (M.oldMirror && now(M.oldMirror.t) > 0.01) under.push(<g key="omi" opacity={now(M.oldMirror.t)}>{mirrorLine(S, g, V, M.oldMirror.M, M.oldMirror.M.m, "omm", false)}</g>)
  lot(S, g, M, under, over, "")
  if (M.mirror) { const el = mirrorLine(S, g, V, M.mirror, mirrorAt(S, M), "mir", held === "mirror"); if (el) under.push(el) }
  if (M.oldRoad && now(M.oldRoad.t) > 0.01) wayView(S, g, M.oldRoad.line, now(M.oldRoad.t), { open: false, held: false, stops: [] }, under, over, "ow")
  if (M.road) wayView(S, g, roadLine(S, M.road), 1, { open: M.road.open && !M.road.auto, held: held === "road", stops: roadLine(S, M.road).slice(0, -1) }, under, over, "wy")
  if (M.oldTool && now(M.oldTool.t) > 0.01) toolView(S, g, { ...M.oldTool.T, open: false }, M.oldTool.pose, M.oldTool.T.c, M.oldTool.T.m, now(M.oldTool.t), false, under, sheet, "ot")
  if (M.tool) toolView(S, g, M.tool, poseNow(S, M.tool), toolC(S, M.tool, M), toolM(S, M.tool, M), 1, held === "tool", under, sheet, "t")
  if (M.oldPin?.P.clock && now(M.oldPin.t) > 0.01) under.unshift(<g key="ock" opacity={now(M.oldPin.t)}>{clockFace(S, g, { ...M.oldPin.P, t0: -9 }, M.oldPin.P.at, "ocf")}</g>)
  if (M.pin?.clock) { const el = clockFace(S, g, M.pin, pinAt(S, M), "clk"); if (el) under.unshift(el) }
  const mark = (p: Vec, kind: MPin["kind"], u: number, drag: boolean, h: boolean, k: string, lean?: number) => (kind === "lamp" ? lampMark(p, u, drag, h, k) : kind === "pencil" ? pencilMark(p, u, k, lean) : pinMark(p, u, drag, h, k))
  if (M.oldPin && now(M.oldPin.t) > 0.01) top.push(mark(g.P(M.oldPin.P.at[0], M.oldPin.P.at[1]), M.oldPin.P.kind, now(M.oldPin.t), false, false, "opn", M.oldPin.P.lean))
  if (M.pin) { const q = pinAt(S, M), u = smooth(clamp((S.time - M.pin.t0) / 0.5, 0, 1)); if (u > 0 && !(M.pin.clock && M.pin.clock.to !== undefined)) top.push(mark(g.P(q[0], q[1]), M.pin.kind, u, M.pin.drag, held === "pin", "pin", M.pin.lean)) }
  // the light is brightest at the lamp
  const lampAt = M.pin?.kind === "lamp" ? pinAt(S, M) : M.tool?.k === "grow" ? M.tool.c : M.oldTool?.T.k === "grow" ? M.oldTool.T.c : null, lp = lampAt && g.P(lampAt[0], lampAt[1])
  // a shape that has just been matched: a ring of green that opens and fades
  const okAt = S.vals.mvOk, okf = okAt !== undefined ? clamp((S.time - okAt) / 1.3, 0, 1) : 1, okPts = okf < 1 ? (S.saved.mvOkPts as Vec[] | undefined) : undefined
  if (okPts) { const ps = okPts.map(q => g.P(q[0], q[1])); over.push(<path key="ok" d={path(ps)} fill={GREEN} fillOpacity={0.34 * (1 - okf)} stroke={GREEN} strokeWidth={3 + 14 * okf} strokeOpacity={0.8 * (1 - okf)} strokeLinejoin="round" />) }
  return (
    <g opacity={M.vis.v * S.graph.vis.v}>
      <defs>
        <filter id="mv-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
        <radialGradient id="mv-glow"><stop offset="0" stopColor={YELLOW} stopOpacity="0.5" /><stop offset="0.45" stopColor={YELLOW} stopOpacity="0.14" /><stop offset="1" stopColor={YELLOW} stopOpacity="0" /></radialGradient>
        {lp && <radialGradient id="mv-beam" gradientUnits="userSpaceOnUse" cx={lp[0]} cy={lp[1]} r={Math.max(120, g.W * 0.8)}><stop offset="0" stopColor={YELLOW} stopOpacity="0.24" /><stop offset="1" stopColor={YELLOW} stopOpacity="0.03" /></radialGradient>}
      </defs>
      <g mask="url(#pl-pmh)"><g mask="url(#pl-pmv)">{under}{over}{sheet}</g></g>
      {top}
    </g>
  )
}
export { heart, axisOf, outOf }
