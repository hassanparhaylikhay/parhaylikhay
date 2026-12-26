/**
 * Looking closer at a chart. On a phone the small lines of a graph can be too
 * close together to count, so a tap on the chart opens that part of it large:
 * one whole step of the scale (and of the bottom axis, when it has small
 * lines too), with its small lines far enough apart to count. It never says
 * what the reading is. Only charts drawn `big` have it, and only when they
 * need it.
 */

import { type Rect, type Vec, clamp } from "../geometry"
import { type Graph, type GGeom, areaPts, graphTicks } from "./graph"
import type { Lab, Scene } from "./scene"

/** The least room between two small lines that can be counted by eye, and what the lens gives them. */
const CLEAR = 5
export interface GLens { /** the place looked at */ at: Vec; t0: number }

/** Are the small lines too close to count? */
export const needsLens = (G: Graph, g: GGeom) => G.big && !G.noLens && !g.none && ((G.ym > 0 && G.ym * g.uy < CLEAR) || (G.xm > 0 && G.xm * g.ux < CLEAR))

/** Where the lens is, and how its part of the graph sits in it. */
export function lensGeom(G: Graph, g: GGeom, at: Vec): { box: Rect; cell: [number, number, number, number]; P: (x: number, y: number) => Vec } {
  const step = (v: number, s: number, lo: number, hi: number): [number, number] => { const a = clamp(Math.floor((v - lo) / s + 1e-9) * s + lo, lo, hi - s); return [a, a + s] }
  const [y0, y1] = step(at[1], G.ys, G.y0, G.y1)
  // a chart with no lines up the page keeps its width: the bar and what is either side of it
  const wide = G.xm > 0, bar = wide ? null : G.areas.find(a => { const xs = areaPts(G, a).map(p => p[0]); return at[0] >= Math.min(...xs) && at[0] <= Math.max(...xs) })
  const bx = bar ? areaPts(G, bar).map(p => p[0]) : [at[0], at[0]], half = wide ? 0 : Math.max((Math.max(...bx) - Math.min(...bx)) * 0.9, (G.x1 - G.x0) * 0.08), mid = (Math.min(...bx) + Math.max(...bx)) / 2
  const [x0, x1] = wide ? step(at[0], G.xs, G.x0, G.x1) : [mid - half, mid + half]
  const w = Math.min(g.W * 0.52, wide ? 210 : 170), h = clamp(g.H + g.sz * 1.4, 120, 190), pl = g.sz * 2.3, pr = 14, pt = g.sz * 0.95, pb = wide ? g.sz * 1.7 : g.sz * 0.95
  // on the side of the chart away from the place looked at
  const left = g.P(at[0], 0)[0] > (g.X0 + g.X1) / 2, bx0 = left ? g.X0 + 4 : g.X1 - w - 4, by0 = (g.Y0 + g.Y1) / 2 - h / 2
  const box: Rect = { x0: bx0, x1: bx0 + w, y0: by0, y1: by0 + h }
  return { box, cell: [x0, x1, y0, y1], P: (x, y) => [box.x0 + pl + ((x - x0) / (x1 - x0)) * (w - pl - pr), box.y1 - pb - ((y - y0) / (y1 - y0)) * (h - pt - pb)] }
}

/** A tap on a chart that needs it opens the lens there, moves it, or shuts it. */
export function lensTap(S: Scene, G: Graph, g: GGeom, p: Vec): boolean {
  if (!needsLens(G, g)) return false
  if (G.lens) { const b = lensGeom(G, g, G.lens.at).box; if (p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1) { G.lens = null; return true } }
  if (p[0] < g.X0 - 10 || p[0] > g.X1 + 14 || p[1] < g.Y0 - g.sz * 2.2 || p[1] > g.Y1 + g.sz * 2) return false
  const w = g.at(p[0], p[1]), x = clamp(w[0], G.x0, G.x1), y = clamp(w[1], G.y0, G.y1)
  // on a bar chart the top of the nearest bar is what is read
  const bars = G.xm > 0 ? [] : G.areas.filter(a => a.pts.length === 4 && /^[ab]\d/.test(a.id)).map(a => { const q = areaPts(G, a); return { x: (Math.min(...q.map(v => v[0])) + Math.max(...q.map(v => v[0]))) / 2, y: Math.max(...q.map(v => v[1])) } })
  const near = bars.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]
  // (a top level with a big line is looked at from below it)
  const at: Vec = near ? [near.x, near.y > 0 && Math.abs(near.y / G.ys - Math.round(near.y / G.ys)) < 1e-9 ? near.y - G.ys * 0.01 : near.y] : [x, y]
  G.lens = { at, t0: S.time }
  return true
}

/** About how many letters the name over the chart has (a line over it is free where it would touch "look closer"). */
const nameLen = (G: Graph) => G.yName.replace(/\\[a-zA-Z]+|[{}$]/g, "").length

/** What is written: "look closer" over a chart that needs it, and the numbers at the ends of the part that is open. */
export function lensLabels(S: Scene, G: Graph, g: GGeom, op: number, out: Lab[]) {
  if (!needsLens(G, g)) { return }
  const L = G.lens
  if (!L) { if (S.input?.state === "right") return; out.push({ key: "lens-ask", tex: "Tap to look closer", phrase: true, col: "#fff067", at: [g.X1 - g.sz * 4.3, g.Y0 - g.sz * (nameLen(G) * 0.8 + 9 > g.W / g.sz && !g.tight ? 2.1 : 0.95)], size: g.sz * 0.9, op: op * clamp((S.time - G.born - 0.8) / 0.6, 0, 1), exact: true }); return }
  const { box, cell, P } = lensGeom(G, g, L.at), e = op * clamp((S.time - L.t0) / 0.35, 0, 1)
  // nothing of the chart is written over the lens
  for (const l of out) if (/^g/.test(l.key) && l.at[0] > box.x0 - 4 && l.at[0] < box.x1 + 4 && l.at[1] > box.y0 - 4 && l.at[1] < box.y1 + g.sz * 0.8) l.op = 0
  const tk = graphTicks(G)
  for (const t of tk.y) if (t.v >= cell[2] - 1e-9 && t.v <= cell[3] + 1e-9) out.push({ key: `lens-y${t.v}`, tex: t.tex, col: "#e8e6e0", at: [box.x0 + g.sz * 1.15, P(cell[0], t.v)[1]], size: g.sz * 1.05, op: e, exact: true })
  if (G.xm > 0) for (const t of tk.x) if (t.v >= cell[0] - 1e-9 && t.v <= cell[1] + 1e-9) out.push({ key: `lens-x${t.v}`, tex: t.tex, col: "#e8e6e0", at: [P(t.v, cell[2])[0], box.y1 - g.sz * 0.85], size: g.sz * 1.05, op: e, exact: true })
}
