"use client"

import type { Vec } from "../geometry"
import { type Scene, type Layout, CHALK, YELLOW, clamp, drawnBox } from "./scene"
import { type Pie, PRO, arrowAt, pieEnds, pieGeom, proMarks } from "./pie"

const breathe = (lo: number, hi: number, dur = "1.7s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />
const n1 = (v: number) => v.toFixed(1)

/** The sectors: each opens round from its first line; the people in it, its lines, and the arc (or square corner) of its angle. */
function Sectors({ S, L, P, still }: { S: Scene; L: Layout; P: Pie; still?: boolean }) {
  const out: React.ReactNode[] = [], over: React.ReactNode[] = [], box = drawnBox(S, L, "pie")
  for (const s of P.sectors) {
    const { c, R, sz, at } = pieGeom(S, P, box, s.second)
    const ray = (a: number, col: string, k: string, w = 2) => { const p = at(a, R); return <line key={k} x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} stroke={col} strokeWidth={w} strokeLinecap="round" /> }
    const slice = (a: number, b: number, r: number) => {
      if (b - a >= 359.9) return `M ${n1(c[0])} ${n1(c[1] - r)} A ${r} ${r} 0 1 1 ${n1(c[0] - 0.01)} ${n1(c[1] - r)} Z`
      const p = at(a, r), q = at(b, r)
      return `M ${n1(c[0])} ${n1(c[1])} L ${n1(p[0])} ${n1(p[1])} ${P.poly ? "L" : `A ${n1(r)} ${n1(r)} 0 ${b - a > 180 ? 1 : 0} 1`} ${n1(q[0])} ${n1(q[1])} Z`
    }
    const arc = (a: number, b: number, r: number) => { const p = at(a, r), q = at(b, r); return `M ${n1(p[0])} ${n1(p[1])} A ${n1(r)} ${n1(r)} 0 ${b - a > 180 ? 1 : 0} 1 ${n1(q[0])} ${n1(q[1])}` }
    if (S.time < s.t0) continue
    const [a, b] = still ? [s.from, s.to] : pieEnds(S, s), w = b - a
    if (w < 0.05) continue
    const lit = s.lit || (P.tap === true && !s.lit)
    out.push(<path key={`f${s.id}`} d={slice(a, b, R)} fill={s.col} opacity={s.lit ? 0.42 : s.fill ?? 0.2} />)
    if (lit) over.push(<path key={`t${s.id}`} d={slice(a, b, R)} fill="none" stroke={YELLOW} strokeWidth={s.lit ? 3 : 2} strokeLinejoin="round">{breathe(s.lit ? 0.5 : 0.06, s.lit ? 1 : 0.4)}</path>)
    if (s.people) {
      const each = (s.to - s.from) / s.people
      for (let i = 0; i < s.people; i++) {
        const t = s.from + each * (i + 0.5)
        if (t > b) break
        if (i) { const p = at(s.from + each * i, R); out.push(<line key={`p${s.id}${i}`} x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} stroke={s.col} strokeWidth={0.8} opacity={0.5} />) }
        const q = at(t, R + 9)
        out.push(<circle key={`d${s.id}${i}`} cx={q[0]} cy={q[1]} r={Math.min(5.5, (Math.PI * (R + 9) * each) / 360 - 0.8)} fill={s.col} />)
      }
    }
    over.push(ray(a, CHALK, `a${s.id}`), ray(b, CHALK, `b${s.id}`))
    if (s.tex) {
      const r = Math.min(R * 0.36, w >= 90 ? sz * 1.35 : sz * 1.7)
      if (Math.abs(s.to - s.from - 90) < 0.01) { const k = sz * 0.8, p = at(a, k), q = at(b, k), m: Vec = [p[0] + q[0] - c[0], p[1] + q[1] - c[1]]; over.push(<path key={`q${s.id}`} d={`M ${n1(p[0])} ${n1(p[1])} L ${n1(m[0])} ${n1(m[1])} L ${n1(q[0])} ${n1(q[1])}`} fill="none" stroke={s.texCol ?? CHALK} strokeWidth={1.6} />) }
      else over.push(<path key={`q${s.id}`} d={arc(a, b, r)} fill="none" stroke={s.texCol ?? CHALK} strokeWidth={1.6} />)
    }
  }
  return <>{out}{over}</>
}

/** Draws the pie: the sectors opening round from their first lines, the people in them, the protractor, and the line the student turns. */
export default function PieView({ S, L }: { S: Scene; L: Layout }) {
  const P = S.pie
  if (!P || P.vis.v < 0.01) return null
  const { c, R, at } = pieGeom(S, P, drawnBox(S, L, "pie")), out: React.ReactNode[] = [], over: React.ReactNode[] = []
  // (what a later step took off fades where it was)
  P.going.forEach((q, i) => { const f = 1 - (S.time - q.t) / 0.45; if (f > 0) out.push(<g key={`going${i}`} opacity={f}><Sectors S={S} L={L} P={{ ...P, sectors: q.sectors, tap: false }} still /></g>) })
  out.push(<Sectors key="secs" S={S} L={L} P={P} />)
  const ray = (a: number, col: string, k: string, w = 2) => { const p = at(a, R); return <line key={k} x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} stroke={col} strokeWidth={w} strokeLinecap="round" /> }
  for (const q of P.titles ? [pieGeom(S, P, drawnBox(S, L, "pie")), pieGeom(S, P, drawnBox(S, L, "pie"), true)] : [{ c, R }]) {
    const edge = { fill: "none", strokeWidth: 2.2 }, corners = P.poly ? P.sectors.map(s => at(s.from, R).map(n1).join(" ")).join(" L ") : ""
    out.push(P.poly ? <path key="rim" d={`M ${corners} Z`} {...edge} stroke={CHALK} strokeLinejoin="round" /> : <circle key={`rim${q.c[0]}`} cx={q.c[0]} cy={q.c[1]} r={q.R} {...edge} stroke={CHALK} />)
    if (P.tap === "spin") out.push(<circle key={`spin${q.c[0]}`} cx={q.c[0]} cy={q.c[1]} r={q.R + 5} fill="none" stroke={YELLOW} strokeWidth={4}>{breathe(0.1, 0.6)}</circle>)
    over.push(<circle key={`mid${q.c[0]}`} cx={q.c[0]} cy={q.c[1]} r={3} fill={CHALK} />)
  }
  P.rays.forEach((r, i) => over.push(<g key={`y${i}`} opacity={clamp((S.time - r.t0) / 0.4, 0, 1)}>{ray(r.at, r.col ?? CHALK, "r")}</g>))
  // the protractor: a half circle with a mark for every degree it has room for
  if (P.pro) {
    const e = clamp((S.time - P.pro.t0) / 0.6, 0, 1), r = R * PRO(R), z = P.pro.at, p = at(z, r), q = at(z + 180, r), fine = proMarks(R), ticks: string[] = []
    for (let d = 0; d <= 180; d += fine) { const k = d % 10 === 0 ? 9 : d % 5 === 0 ? 6.5 : 4, a = at(z + d, r), b = at(z + d, r - k); ticks.push(`M ${n1(a[0])} ${n1(a[1])} L ${n1(b[0])} ${n1(b[1])}`) }
    out.push(
      <g key="pro" opacity={e}>
        <path d={`M ${n1(p[0])} ${n1(p[1])} A ${n1(r)} ${n1(r)} 0 0 1 ${n1(q[0])} ${n1(q[1])} Z`} fill="#c9c7bf" fillOpacity={0.09} stroke="#a8a59c" strokeWidth={1.4} />
        <path d={ticks.join(" ")} stroke="#a8a59c" strokeWidth={1} />
      </g>)
  }
  if (P.arrow) {
    const a = arrowAt(S, P.arrow), len = R * 0.46, tip = at(a, len), tail = at(a + 180, R * 0.12), w = Math.max(7, R * 0.07)
    const base = at(a, len - w * 1.7), side = (k: number): Vec => [base[0] + Math.cos((a * Math.PI) / 180) * w * k, base[1] + Math.sin((a * Math.PI) / 180) * w * k], p = side(0.85), q = side(-0.85)
    over.push(<g key="arrow">
      <line x1={tail[0]} y1={tail[1]} x2={base[0]} y2={base[1]} stroke={CHALK} strokeWidth={Math.max(3, R * 0.028)} strokeLinecap="round" />
      <path d={`M ${n1(tip[0])} ${n1(tip[1])} L ${n1(p[0])} ${n1(p[1])} L ${n1(q[0])} ${n1(q[1])} Z`} fill={CHALK} stroke={CHALK} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={c[0]} cy={c[1]} r={Math.max(5, R * 0.05)} fill={P.tap === "spin" ? YELLOW : CHALK} />
    </g>)
  }
  if (P.hand) {
    const a = S.dl["pi:hand"] ?? P.hand.at, p = at(a, R), up = S.drag?.kind === "pie"
    over.push(<line key="hand" x1={c[0]} y1={c[1]} x2={p[0]} y2={p[1]} stroke={YELLOW} strokeWidth={2.6} strokeLinecap="round" />,
      <circle key="hh" cx={p[0]} cy={p[1]} r={up ? 20 : 16} fill={YELLOW} fillOpacity={0.18}>{up ? null : breathe(0.4, 1)}</circle>,
      <circle key="hd" cx={p[0]} cy={p[1]} r={8.5} fill={YELLOW} />)
  }
  return <g opacity={P.vis.v}>{out}{over}</g>
}
