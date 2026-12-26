"use client"

import { type Scene, type Layout, CHALK, GREEN, PINK, YELLOW, clamp, drawnBox } from "./scene"
import { dtableGeom } from "./dtable"

const RULE = "#6d6b64"
const breathe = (lo: number, hi: number, dur = "1.6s") => <animate attributeName="opacity" values={`${lo};${hi};${lo}`} dur={dur} repeatCount="indefinite" />

/** Draws the table: its ruled lines, the cells that are lit or asked for, and the tally marks as they are made. */
export default function DTableView({ S, L }: { S: Scene; L: Layout }) {
  const T = S.dtable
  if (!T || T.vis.v < 0.01) return null
  const g = dtableGeom(S, T, drawnBox(S, L, "dtable")), out: React.ReactNode[] = []
  const R = T.rows.length, H = T.heads.length
  // a row or a column lit from end to end
  T.rows.forEach((r, i) => { if (T.lit.includes(r.id)) { const a = g.rect(i, 0), b = g.rect(i, H - 1); out.push(<rect key={`lr${r.id}`} x={a.x0} y={a.y0} width={b.x1 - a.x0} height={b.y1 - a.y0} fill={YELLOW} opacity={0.1} />) } })
  T.heads.forEach((h, j) => { if (T.lit.includes(h.id)) { const a = g.rect(-1, j), b = g.rect(R - 1, j); out.push(<rect key={`lh${h.id}`} x={a.x0} y={a.y0} width={b.x1 - a.x0} height={b.y1 - a.y0} fill={YELLOW} opacity={0.1} />) } })
  // (rows to tap breathe a little, so they are seen to be alive)
  if (T.tap) T.rows.forEach((r, i) => { if (!r.total && !r.dim) { const a = g.rect(i, 0), b = g.rect(i, H - 1); out.push(<rect key={`tp${r.id}`} x={a.x0 + 2} y={a.y0 + 2} width={b.x1 - a.x0 - 4} height={b.y1 - a.y0 - 4} rx={5} fill={YELLOW} fillOpacity={0.05} stroke={YELLOW} strokeWidth={1.4}>{breathe(0.1, 0.55)}</rect>) } })
  T.rows.forEach((r, i) => r.cells.forEach((c, j) => {
    if (!c) return
    const q = g.rect(i, j)
    if (c.box !== undefined && S.input?.kind === "multi") {
      // a cell the student types in: the one the next key goes to is the brightest
      const inp = S.input, here = inp.focus === c.box && inp.state === "idle", done = inp.state === "right", was = inp.state === "wrong" && !inp.okBox?.[c.box]
      const sway = was ? Math.sin((S.time - inp.wrongAt) * 15) * 5 * Math.exp(-(S.time - inp.wrongAt) * 5) : 0, col = done ? GREEN : was ? "#a8a59c" : here ? YELLOW : PINK
      out.push(<rect key={`x${r.id}${T.heads[j].id}`} x={q.x0 + 3 + sway} y={q.y0 + 3} width={Math.max(0, q.x1 - q.x0 - 6)} height={Math.max(0, q.y1 - q.y0 - 6)} rx={5} fill={col} fillOpacity={done ? 0.18 : here ? 0.1 : 0.05} stroke={col} strokeWidth={here ? 2.2 : 1.5} strokeOpacity={inp.boxes[c.box] || here || done ? 1 : 0.6}>{here && !inp.boxes[c.box] ? breathe(0.5, 1) : null}</rect>)
      return
    }
    if (c.state === "ask" || c.state === "ok") {
      const col = c.state === "ok" ? GREEN : PINK
      out.push(<rect key={`s${r.id}${T.heads[j].id}`} x={q.x0 + 3} y={q.y0 + 3} width={Math.max(0, q.x1 - q.x0 - 6)} height={Math.max(0, q.y1 - q.y0 - 6)} rx={5} fill={col} fillOpacity={0.1} stroke={col} strokeWidth={1.7}>{c.state === "ask" ? breathe(0.35, 1) : null}</rect>)
    }
    const k = `${r.id}:${T.heads[j].id}`, ms = T.marks[k]
    if (!ms) return
    // strokes in fives: four upright, and the fifth across them
    const h = g.sz * 0.98, dx = g.sz * 0.36, gap = g.sz * 0.72, five = 3 * dx + gap, groups = Math.ceil(ms.length / 5), last = ms.length % 5 || 5
    const w = (groups - 1) * five + (Math.min(last, 4) - 1) * dx, X = (q.x0 + q.x1) / 2 - w / 2, y = (q.y0 + q.y1) / 2
    ms.forEach((t0, n) => {
      const e = clamp((S.time - t0) / 0.3, 0, 1), k5 = Math.floor(n / 5), x = X + k5 * five + (n % 5) * dx
      if (e <= 0) return
      const a = n % 5 === 4 ? [X + k5 * five - dx * 0.75, y + h * 0.36] : [x + dx * 0.12, y - h / 2], b = n % 5 === 4 ? [X + k5 * five + dx * 3.75, y - h * 0.36] : [x - dx * 0.12, y + h / 2]
      out.push(<line key={`m${k}${n}`} x1={a[0]} y1={a[1]} x2={a[0] + (b[0] - a[0]) * e} y2={a[1] + (b[1] - a[1]) * e} stroke={c.col ?? CHALK} strokeWidth={2.2} strokeLinecap="round" />)
    })
  }))
  // the ruled lines: a double one after the heads, and a stronger one over a total
  const line = (k: string, x1: number, y1: number, x2: number, y2: number, w = 1.2) => out.push(<line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={RULE} strokeWidth={w} />)
  out.push(<rect key="edge" x={g.x0} y={g.y0} width={g.x1 - g.x0} height={g.y1 - g.y0} fill="none" stroke={RULE} strokeWidth={1.5} />)
  for (let j = 1; j < H; j++) { const q = g.rect(-1, j); if (g.across) line(`h${j}`, g.x0, q.y0, g.x1, q.y0); else line(`h${j}`, q.x0, g.y0, q.x0, g.y1) }
  for (let i = 0; i < R; i++) {
    const q = g.rect(i, 0), at = g.across ? q.x0 : q.y0, w = i === 0 || T.rows[i].total ? 2 : 1.2
    for (const o of i === 0 ? [-1.8, 1.8] : [0]) { if (g.across) line(`r${i}${o}`, at + o, g.y0, at + o, g.y1, i === 0 ? 1.2 : w); else line(`r${i}${o}`, g.x0, at + o, g.x1, at + o, i === 0 ? 1.2 : w) }
  }
  return <g opacity={T.vis.v * g.ruled}>{out}</g>
}
