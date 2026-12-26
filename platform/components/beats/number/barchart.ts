/**
 * A bar chart on graph paper (Unit 9), and its table: each bar's name under
 * it, the frequencies up the side, and what the student reads or pulls.
 */

import type { Vec } from "../geometry"
import { type Scene, BLUE, YELLOW, isCompact } from "./scene"
import { type GArea, type GLine, graph } from "./graph"
import { type DCell, dtable } from "./dtable"

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export interface Chart { names: string[]; top: number; ys: number; ym?: number; x: string; y?: string; /** how wide each bar and each gap is */ bar?: number | number[]; gap?: number; /** numbers written up the side in place of the scale's own */ ticks?: [number, string][] }
export interface ChartO { lit?: number[]; /** the bars with their heights written over them */ tex?: number[]; ok?: number[]; tap?: boolean; want?: string[]; /** the bar being pulled up */ pull?: number | null; /** a dashed line from the top of this bar across to the scale */ across?: number; /** a part of the scale that is lit */ strip?: [number, number]; col?: string }
export const tick = (t: string, v: number) => (/^\d+$/.test(t) ? { v, tex: t } : { v, tex: t, phrase: true })
/** Bar i's left and right edges. */
export const edges = (C: Chart, i: number): Vec => { const w = (k: number) => (Array.isArray(C.bar) ? C.bar[k] : C.bar ?? 1), g = C.gap ?? 0.6; let x = g; for (let k = 0; k < i; k++) x += w(k) + g; return [x, x + w(i)] }
export const box4 = (x0: number, x1: number, y0: number, y1: number): Vec[] => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]
export function bars(C: Chart, hs: (number | null)[], o: ChartO = {}) {
  return (S: Scene) => {
    const n = C.names.length, W = edges(C, n - 1)[1] + (C.gap ?? 0.6), mid = (i: number) => sum(edges(C, i)) / 2
    const areas: (Omit<GArea, "t0"> & { at?: number })[] = hs.flatMap((h, i) => {
      if (h === null) return []
      const [x0, x1] = edges(C, i), lit = o.lit?.includes(i)
      return [{ id: `b${i}`, pts: box4(x0, x1, 0, h), col: lit ? YELLOW : o.col ?? BLUE, op: lit ? 0.42 : 0.32, rise: true, glide: true, at: 0.3 + i * 0.12, ...(o.tex?.includes(i) ? { tex: String(h), labAt: [mid(i), h + C.top * 0.045] as Vec } : {}) }]
    })
    if (o.strip) areas.unshift({ id: "strip", pts: box4(0, W, o.strip[0], o.strip[1]), col: YELLOW, op: 0.14, edge: false })
    const lines: (Omit<GLine, "t0" | "dur"> & { dur?: number })[] = o.across === undefined ? [] : [{ id: `ac${o.across}`, pts: [[edges(C, o.across)[0], hs[o.across]!], [0, hs[o.across]!]], col: YELLOW, dash: true, dur: 0.9 }]
    graph(S, {
      x0: 0, x1: W, y0: 0, y1: C.top, xs: W, ys: C.ys, ym: C.ym, xName: C.x, yName: C.y ?? "Frequency", big: true,
      xTicks: C.names.map((t, i) => tick(t, mid(i))), ...(C.ticks ? { yTicks: C.ticks.map(([v, tex]) => ({ v, tex })) } : {}),
      areas, lines, ...(o.tap ? { tap: "area" as const, want: o.want } : {}),
      ...(o.pull != null ? { handle: { x: mid(o.pull), y: hs[o.pull] ?? 0, lo: 0, hi: C.top, snap: 1, glide: true } } : {}),
    })
  }
}
/** The table of a chart: a name over each number, or beside it when the table stands by the chart. */
export const table2 = (head: string, names: string[], f: (i: number) => DCell | number | null, y = "Frequency") => (S: Scene) =>
  dtable(S, { across: !S.beside || isCompact(S), heads: [{ id: "k", head }, { id: "f", head: y }], rows: names.map((t, i) => ({ id: `r${i}`, cells: [/^\d+$/.test(t) ? { tex: t } : { tex: t, phrase: true }, f(i)] })) })
