"use client"

import type { Vec } from "../geometry"
import { type Scene, type Layout, BLUE, CHALK, GREEN, PINK, YELLOW, clamp, smooth, drawnBox } from "./scene"
import { type People, PGONE, boxAt, canTap, coinNow, dotAt, gripAt, peopleGeom } from "./people"

const LINE = "#888780", RULE = "#6d6b64"
const breathe = (lo: number, hi: number, dur = "1.7s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />
/** A part of a round symbol as a pictogram has it: three quarters is all but the top right, a half is the left, a quarter the top left. */
function part(c: Vec, r: number, of: number): string {
  const a = 2 * Math.PI * (1 - of), at = (t: number): Vec => [c[0] + r * Math.sin(t), c[1] - r * Math.cos(t)], p = at(a)
  return `M ${c[0].toFixed(1)} ${c[1].toFixed(1)} L ${p[0].toFixed(1)} ${p[1].toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 ${of > 0.5 ? 1 : 0} 1 ${c[0].toFixed(1)} ${(c[1] - r).toFixed(1)} Z`
}
const head = (p: Vec, d: Vec, k: string, col: string, s = 8) => <path key={k} d={`M ${p[0] - d[0] * s - d[1] * s * 0.55} ${p[1] - d[1] * s + d[0] * s * 0.55} L ${p[0]} ${p[1]} L ${p[0] - d[0] * s + d[1] * s * 0.55} ${p[1] - d[1] * s - d[0] * s * 0.55}`} fill="none" stroke={col} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />

/** A cloth bag in a box of the picture: an open, frilled top, a string round its neck, and a body that sits on the table. */
function bag(a: Vec, c: Vec): { body: string; top: string; string: string; folds: string } {
  const w = c[0] - a[0], h = c[1] - a[1], cx = (a[0] + c[0]) / 2, at = (x: number, y: number) => `${(cx + x * w).toFixed(1)} ${(a[1] + y * h).toFixed(1)}`
  const top = `M ${at(-0.29, 0.02)} Q ${at(-0.2, 0.075)} ${at(-0.13, 0.03)} T ${at(0.02, 0.035)} T ${at(0.16, 0.03)} T ${at(0.29, 0.02)}`
  return {
    top,
    body: `M ${at(-0.29, 0.02)} C ${at(-0.25, 0.1)} ${at(-0.19, 0.13)} ${at(-0.18, 0.18)} C ${at(-0.24, 0.26)} ${at(-0.47, 0.34)} ${at(-0.49, 0.66)} C ${at(-0.5, 0.88)} ${at(-0.49, 1)} ${at(-0.38, 1)} L ${at(0.38, 1)} C ${at(0.49, 1)} ${at(0.5, 0.88)} ${at(0.49, 0.66)} C ${at(0.47, 0.34)} ${at(0.24, 0.26)} ${at(0.18, 0.18)} C ${at(0.19, 0.13)} ${at(0.25, 0.1)} ${at(0.29, 0.02)}`,
    string: `M ${at(-0.185, 0.17)} Q ${at(0, 0.215)} ${at(0.185, 0.17)} M ${at(0.17, 0.18)} C ${at(0.27, 0.15)} ${at(0.27, 0.25)} ${at(0.33, 0.24)} M ${at(0.17, 0.18)} C ${at(0.21, 0.24)} ${at(0.25, 0.27)} ${at(0.23, 0.32)}`,
    folds: `M ${at(-0.12, 0.23)} Q ${at(-0.2, 0.27)} ${at(-0.25, 0.32)} M ${at(-0.02, 0.23)} L ${at(-0.03, 0.29)} M ${at(-0.1, 0.09)} L ${at(-0.08, 0.15)} M ${at(0.06, 0.09)} L ${at(0.05, 0.15)}`,
  }
}

const SPOTS: Vec[][] = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, 1], [-1, 1], [1, -1]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]]]
/** A dice from above. While it tumbles it turns, hops, and shows one side after another. */
function dice(k: string, c: Vec, w: number, n: number, col: string, solid: number, roll: number | null) {
  const u = roll ?? 1, r = w / 2, show = u < 0.86 ? 1 + ((Math.floor(u * 9) * 5 + n) % 6) : n, turn = (1 - u) * (1 - u) * 400, hop = roll === null ? 0 : Math.abs(Math.sin(Math.PI * 2.5 * u)) * (1 - u) * w * 0.5
  return (
    <g key={k} transform={`translate(${c[0].toFixed(1)} ${(c[1] - hop).toFixed(1)}) rotate(${turn.toFixed(1)})`}>
      <rect x={-r} y={-r} width={w} height={w} rx={w * 0.2} fill={col} fillOpacity={0.1 + 0.9 * solid} stroke={col} strokeWidth={1.6} />
      {SPOTS[show].map((p, i) => <circle key={i} cx={p[0] * r * 0.5} cy={p[1] * r * 0.5} r={w * 0.095} fill={solid > 0.5 ? "#0d1216" : col} />)}
    </g>
  )
}

/** Draws the people: the boxes' shading, the lines, the dots, the boxes' edges, and what the student can take hold of. */
export default function PeopleView({ S, L }: { S: Scene; L: Layout }) {
  const P = S.people
  if (!P || P.vis.v < 0.01) return null
  const g = peopleGeom(S, P, drawnBox(S, L, "people")), held = S.drag?.kind === "people" ? S.drag.what : null
  const set = (q: Pick<People, "dots" | "boxes" | "lines">, live: boolean) => {
    const out: React.ReactNode[] = [], over: React.ReactNode[] = []
    for (const b of q.boxes) {
      const e = clamp((S.time - b.t0) / 0.5, 0, 1)
      if (e <= 0) continue
      const [x0, x1, y0, y1] = boxAt(S, b), a = g.P([x0, y1]), c = g.P([x1, y0]), col = b.col ?? CHALK, w = Math.max(0, c[0] - a[0]), h = Math.max(0, c[1] - a[1]), rx = b.square ? 0 : Math.min(8, w / 4, h / 4)
      const fill = live ? S.dl[`po:b-${b.id}`] ?? b.fill ?? 0.08 : b.fill ?? 0.08
      if (b.bag) {
        const B = bag(a, c), tap = live && P.tap === "box"
        out.push(<path key={`bf${b.id}`} d={`${B.body} Z`} fill={col} opacity={fill * e} />, <path key={`br${b.id}`} d={B.top} fill="none" stroke={col} strokeWidth={2.2} strokeLinecap="round" opacity={0.8 * e} />, <path key={`bc${b.id}`} d={B.folds} fill="none" stroke={col} strokeWidth={1.4} strokeLinecap="round" opacity={0.35 * e} />, <path key={`bs${b.id}`} d={B.string} fill="none" stroke="#c9a873" strokeWidth={2.4} strokeLinecap="round" opacity={0.95 * e} />)
        over.push(<path key={`be${b.id}`} d={B.body} fill="none" stroke={b.lit ? YELLOW : col} strokeWidth={2.2} strokeLinecap="round" opacity={0.8 * e} />)
        if (tap || b.lit) over.push(<path key={`bl${b.id}`} d={B.body} fill="none" stroke={YELLOW} strokeWidth={4.5} strokeLinecap="round">{breathe(0.08, 0.5)}</path>)
        continue
      }
      if (b.die) {
        const u = b.rt !== undefined && b.roll ? clamp((S.time - b.rt) / b.roll, 0, 1) : null, q = Math.min(w, h)
        over.push(<g key={`bd${b.id}`} opacity={e}>{dice(`di${b.id}`, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], q, b.die, col, fill, u)}</g>)
        if (b.breathe) over.push(<rect key={`bl${b.id}`} x={a[0] - 5} y={a[1] - 5} width={w + 10} height={h + 10} rx={q * 0.24} fill="none" stroke={YELLOW} strokeWidth={3.5}>{breathe(0.12, 0.7)}</rect>)
        continue
      }
      if (b.cell) {
        const inp = b.box !== undefined && S.input?.kind === "multi" ? S.input : null, shade = b.off === undefined ? 0 : live ? S.dl[`po:h-${b.id}`] ?? (b.off ? 1 : 0) : b.off ? 1 : 0
        if (fill > 0.004) out.push(<rect key={`bf${b.id}`} x={a[0]} y={a[1]} width={w} height={h} fill={col} opacity={fill * e} />)
        if (shade > 0.01) {
          const n = 5
          out.push(<rect key={`bo${b.id}`} x={a[0]} y={a[1]} width={w} height={h} fill="#6f6d66" opacity={0.16 * shade * e} />)
          for (let i = 1; i < 2 * n; i++) { const t = i / n, x1 = Math.max(0, t - 1), x2 = Math.min(1, t); out.push(<line key={`bh${b.id}${i}`} x1={a[0] + x1 * w} y1={a[1] + (t - x1) * h} x2={a[0] + (x1 + (x2 - x1) * shade) * w} y2={a[1] + (t - x1 - (x2 - x1) * shade) * h} stroke="#a8a59c" strokeWidth={1.1} opacity={0.75 * e} />) }
        }
        if (b.edge !== false) out.push(<rect key={`be${b.id}`} x={a[0]} y={a[1]} width={w} height={h} fill="none" stroke={RULE} strokeWidth={1.3} opacity={e} />)
        if (b.lit) over.push(<rect key={`bl${b.id}`} x={a[0] + 1} y={a[1] + 1} width={w - 2} height={h - 2} fill="none" stroke={YELLOW} strokeWidth={2.6} opacity={e} />)
        if (b.breathe) over.push(<rect key={`bw${b.id}`} x={a[0] - 3} y={a[1] - 3} width={w + 6} height={h + 6} rx={4} fill="none" stroke={YELLOW} strokeWidth={3}>{breathe(0.1, 0.55)}</rect>)
        if (inp) {
          // (a box the student types in: the one the next key goes to is the brightest)
          const here = inp.focus === b.box && inp.state === "idle", done = inp.state === "right", was = inp.state === "wrong" && !inp.okBox?.[b.box!], t = inp.boxes[b.box!]
          const sway = was ? Math.sin((S.time - inp.wrongAt) * 15) * 5 * Math.exp(-(S.time - inp.wrongAt) * 5) : 0, kc = done ? GREEN : was ? "#a8a59c" : here ? YELLOW : PINK
          over.push(<rect key={`bx${b.id}`} x={a[0] + 2.5 + sway} y={a[1] + 2.5} width={Math.max(0, w - 5)} height={Math.max(0, h - 5)} rx={4} fill={kc} fillOpacity={done ? 0.18 : here ? 0.1 : 0.05} stroke={kc} strokeWidth={here ? 2.2 : 1.5} strokeOpacity={t || here || done ? 1 : 0.6}>{here && !t ? breathe(0.5, 1) : null}</rect>)
        }
        continue
      }
      if (fill > 0) out.push(<rect key={`bf${b.id}`} x={a[0]} y={a[1]} width={w} height={h} rx={b.edge === false ? 0 : rx} fill={col} opacity={fill * e} />)
      if (b.edge !== false) over.push(<rect key={`be${b.id}`} x={a[0]} y={a[1]} width={w} height={h} rx={rx} fill="none" stroke={b.lit ? YELLOW : col} strokeWidth={b.lit ? 2.6 : 1.8} strokeDasharray={b.dash ? "6 6" : undefined} opacity={e * (b.lit ? 1 : 0.75)} />)
      if (b.lit || (live && P.tap === "box" && !P.quiet && !b.id.startsWith("_"))) over.push(<rect key={`bl${b.id}`} x={a[0] - 3} y={a[1] - 3} width={w + 6} height={h + 6} rx={rx + 3} fill="none" stroke={YELLOW} strokeWidth={4}>{breathe(0.08, 0.4)}</rect>)
    }
    for (const l of q.lines) {
      const e = smooth(clamp((S.time - l.t0) / (l.dur ?? 0.9), 0, 1))
      if (l.pts) {
        // (drawn with a pen: as far as it has got along its points)
        const n0 = l.was ?? 1, k = n0 - 1 + (l.pts.length - n0) * e, i = Math.floor(k), P0 = l.pts.slice(0, i + 1).map(g.P), next = l.pts[i + 1]
        if (next && P0.length) { const a = P0[P0.length - 1], b = g.P(next); P0.push([a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)]) }
        if (P0.length > 1) out.push(<polyline key={`l${l.id}`} points={P0.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} fill="none" stroke={l.col ?? LINE} strokeWidth={l.w ?? 2} strokeLinecap="round" strokeLinejoin="round" />)
        continue
      }
      if (e <= 0) continue
      const a = g.P(l.a), b0 = g.P(l.b), b: Vec = [a[0] + (b0[0] - a[0]) * e, a[1] + (b0[1] - a[1]) * e], d = Math.hypot(b0[0] - a[0], b0[1] - a[1]) || 1, u: Vec = [(b0[0] - a[0]) / d, (b0[1] - a[1]) / d], col = l.col ?? LINE
      out.push(<line key={`l${l.id}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={col} strokeWidth={l.w ?? 2} strokeLinecap="round" strokeDasharray={l.dash ? "6 6" : undefined} />)
      if (l.heads && e >= 1) out.push(head(b, u, `h${l.id}`, col))
      if (l.heads === "both") out.push(head(a, [-u[0], -u[1]], `g${l.id}`, col))
    }
    for (const d of q.dots) {
      const e = clamp((S.time - d.t0) / 0.35, 0, 1)
      if (e <= 0) continue
      const c = g.P(dotAt(S, d)), up = held === d.id, r = (d.r ?? P.r) * g.u * (0.6 + 0.4 * smooth(e)) * (up ? 1.16 : 1), col = d.col ?? BLUE, o = e * (live ? S.dl[`po:${d.id}`] ?? d.op ?? 1 : d.op ?? 1)
      if (d.bare) {
        // an item of a list: a ring round the one looked at, a line through the ones that are done
        const w = ((d.wide ?? P.r * 2) * g.u) / 2, h = Math.min(P.r * g.u, g.sz * 0.95)
        if (d.ring) out.push(<rect key={`r${d.id}`} x={c[0] - w} y={c[1] - h} width={2 * w} height={2 * h} rx={h * 0.6} fill={d.ring} fillOpacity={0.14} stroke={d.ring} strokeWidth={2} opacity={e} />)
        else if (live && P.tap === "dot" && canTap(P, d) && !d.cross && (d.op ?? 1) >= 0.99) out.push(<rect key={`ht${d.id}`} x={c[0] - w} y={c[1] - h} width={2 * w} height={2 * h} rx={h * 0.6} fill="none" stroke={YELLOW} strokeWidth={1.5}>{breathe(0.05, 0.4)}</rect>)
        if (d.cross) out.push(<line key={`x${d.id}`} x1={c[0] - w * 0.8} y1={c[1] + h * 0.45} x2={c[0] + w * 0.8} y2={c[1] - h * 0.45} stroke={col === BLUE ? "#a8a59c" : col} strokeWidth={1.8} strokeLinecap="round" opacity={0.9 * e} />)
        continue
      }
      const can = live && !held && P.drag.includes(d.id), tap = live && P.tap === "dot" && !d.cross && canTap(P, d) && (d.op ?? 1) >= 0.99
      if (can || up) over.push(<circle key={`hh${d.id}`} cx={c[0]} cy={c[1]} r={r + 5} fill="none" stroke={YELLOW} strokeWidth={3} opacity={up ? 0.8 : undefined}>{up ? null : breathe(0.25, 0.85, "1.6s")}</circle>)
      else if (tap) out.push(<circle key={`ht${d.id}`} cx={c[0]} cy={c[1]} r={r + 3.5} fill="none" stroke={YELLOW} strokeWidth={2}>{breathe(0.05, 0.5)}</circle>)
      if (d.pin) {
        const u = clamp((S.time - d.m0) / Math.max(0.01, d.md), 0, 1), turn = (d.pin === "side" ? 112 : 0) + (d.start && u < 1 ? (1 - u) * 540 : 0), q = r * 1.05
        out.push(<g key={`d${d.id}`} transform={`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${turn.toFixed(1)})`} opacity={o}>
          <line x1={0} y1={0.45 * q} x2={0} y2={-0.95 * q} stroke="#c9c6bd" strokeWidth={Math.max(1.6, 0.11 * q)} strokeLinecap="round" />
          <ellipse cx={0} cy={0.55 * q} rx={0.8 * q} ry={0.24 * q} fill={col} />
          <path d={`M ${-0.32 * q} ${0.5 * q} L ${-0.2 * q} ${0.12 * q} L ${0.2 * q} ${0.12 * q} L ${0.32 * q} ${0.5 * q} Z`} fill={col} stroke="#0d1216" strokeWidth={Math.max(0.6, 0.05 * q)} />
        </g>)
        continue
      }
      if (d.coin) {
        // (a coin turning over: it gets narrow, and shows its other side)
        const { w: q, up: hop } = coinNow(S, d), up2 = hop * r
        out.push(<g key={`d${d.id}`} opacity={o}>
          <ellipse cx={c[0]} cy={c[1] - up2} rx={Math.max(1.5, r * q)} ry={r} fill={col} />
          {q > 0.2 && <ellipse cx={c[0]} cy={c[1] - up2} rx={r * q * 0.84} ry={r * 0.84} fill="none" stroke="#0d1216" strokeOpacity={0.35} strokeWidth={Math.max(0.8, r * 0.05)} />}
        </g>)
        if (d.ring) out.push(<circle key={`r${d.id}`} cx={c[0]} cy={c[1]} r={r + 4.5} fill="none" stroke={d.ring} strokeWidth={2.6} opacity={e} />)
        continue
      }
      const shape = d.part !== undefined && d.part < 1 ? { d: part(c, r, d.part) } : null
      // (an empty one is hollow: nothing under it shows through)
      if (d.empty) (up ? over : out).push(shape ? <path key={`dh${d.id}`} d={shape.d} fill="#0d1216" opacity={o} /> : <circle key={`dh${d.id}`} cx={c[0]} cy={c[1]} r={r} fill="#0d1216" opacity={o} />)
      const paint = d.empty ? { fill: col, fillOpacity: 0.16, stroke: col, strokeWidth: 2.2, strokeLinejoin: "round" as const } : { fill: col }
      const dot = shape ? <path key={`d${d.id}`} d={shape.d} {...paint} opacity={o} /> : <circle key={`d${d.id}`} cx={c[0]} cy={c[1]} r={r} {...paint} opacity={o} />
      if (up) over.push(dot); else out.push(dot)
      // (a counter that changes colour does it softly)
      const fade = d.was && d.wt !== undefined ? 1 - (S.time - d.wt) / 0.35 : 0
      if (fade > 0 && !shape && !d.empty) out.push(<circle key={`dw${d.id}`} cx={c[0]} cy={c[1]} r={r} fill={d.was} opacity={o * fade} />)
      if (d.ring) out.push(<circle key={`r${d.id}`} cx={c[0]} cy={c[1]} r={r + 4.5} fill="none" stroke={d.ring} strokeWidth={2.6} opacity={e} />)
      if (d.cross) over.push(<line key={`x${d.id}`} x1={c[0] - r * 0.95} y1={c[1] + r * 0.95} x2={c[0] + r * 0.95} y2={c[1] - r * 0.95} stroke={CHALK} strokeWidth={2.4} strokeLinecap="round" />)
    }
    return [...out, ...over]
  }
  const G = P.grip, at = G ? g.P(gripAt(S, G)) : null, up = held === "grip"
  return (
    <g opacity={P.vis.v}>
      {P.going.map((q, i) => { const f = 1 - (S.time - q.t) / PGONE; return f > 0 ? <g key={`going${i}-${q.t}`} opacity={f}>{set(q, false)}</g> : null })}
      {set(P, true)}
      {G && at && <g>
        <circle cx={at[0]} cy={at[1]} r={up ? 22 : 17} fill={YELLOW} fillOpacity={0.16}>{up ? null : breathe(0.4, 1)}</circle>
        <circle cx={at[0]} cy={at[1]} r={9.5} fill={YELLOW} />
        {[1, -1].map(k => head(G.axis === "x" ? [at[0] + 21 * k, at[1]] : [at[0], at[1] + 21 * k], G.axis === "x" ? [k, 0] : [0, k], `gr${k}`, YELLOW, 6))}
      </g>}
    </g>
  )
}
