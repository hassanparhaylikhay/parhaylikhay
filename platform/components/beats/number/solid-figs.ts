/** Prisms, cylinders and joined solids on the number board, drawn as an exam paper draws them: hidden edges are dashed. The student can turn them. */

import type { Vec } from "../geometry"
import type { GeoSpec } from "./geo"
import { BLUE, YELLOW } from "./scene"
import { TIP, type Tip, type V3, solid, tipped } from "./turn"

/** How flat a circle looks from the side. */
export const FLAT = TIP
/** Where a cone's sloping sides just touch the circle at its base, seen from the side: how far across, how high, and the angle round the circle there. */
export const touching = (r: number, h: number, flat = FLAT) => { const k = Math.min(0.9, (flat * r) / h); return { x: r * Math.sqrt(1 - k * k), y: flat * r * k, t: (Math.asin(k) * 180) / Math.PI } }
/** How far a cone can be tipped before its point is in front of its circle, in degrees. */
export const coneTip = (r: number, h: number) => Math.min(78, (Math.atan((0.85 * h) / r) * 180) / Math.PI)
/** Points along a circle (seen from the side, `flat`, unless it is 1), so that what is lit on a round solid ends on its curve. */
export const along = (at: GeoSpec["at"], tag: string, y: number, r: number, from: number, to: number, flat = FLAT): string[] =>
  Array.from({ length: 25 }, (_, i) => {
    const t = ((from + ((to - from) * i) / 24) * Math.PI) / 180, name = `${tag}.${i}`
    at[name] = [r * Math.cos(t), y + flat * r * Math.sin(t)]
    return name
  })

/**
 * A prism that can be turned: its cross-section in front (`end`, anticlockwise)
 * and its back `len` behind it. `front` and `deep`: what is written on a side
 * of the cross-section, and on the edge that goes back from one of its corners.
 */
export const prism = (end: Vec[], len: number, o: { front?: Record<number, string>; deep?: [corner: number, tex: string, left?: boolean]; names?: string; sq?: number; segs?: GeoSpec["segs"]; more?: Record<string, V3>; yaw?: number; pitch?: number } = {}): GeoSpec => {
  const n = end.length, F = "abcdefgh", B = "pqrstuvw", nx = (i: number) => (i + 1) % n, pts: Record<string, V3> = { ...o.more }
  end.forEach((p, i) => { pts[F[i]] = [p[0], 0, p[1]]; pts[B[i]] = [p[0], len, p[1]] })
  const front = end.map((_, i) => F[i]), back = end.map((_, i) => B[i]), side = (i: number) => [F[i], F[nx(i)], B[nx(i)], B[i]]
  return solid(pts, [front, back, ...end.map((_, i) => side(i))], {
    names: Object.fromEntries([...(o.names ?? "")].map((c, i) => [F[i], c])),
    segs: [
      ...end.map((_, i) => ({ a: B[i], b: B[nx(i)], id: `b${i}` })),
      ...end.map((_, i) => ({ a: F[i], b: B[i], id: `d${i}`, ...(o.deep?.[0] === i ? { tex: o.deep[1], left: o.deep[2] } : {}) })),
      ...end.map((_, i) => ({ a: F[i], b: F[nx(i)], id: `f${i}`, tex: o.front?.[i] })), ...o.segs ?? [],
    ],
    angs: o.sq !== undefined ? [{ id: `${F[(o.sq + n - 1) % n]}${F[o.sq]}${F[nx(o.sq)]}`, right: true }] : [],
    fills: [
      { id: "front", pts: front, col: BLUE, op: 0.16 }, { id: "back", pts: back, col: BLUE, op: 0 },
      ...end.map((_, i) => ({ id: `s${i}`, pts: side(i), col: YELLOW, op: 0 })),
    ],
  }, { yaw: o.yaw, pitch: o.pitch })
}
/** A cuboid: `l` along the front, `w` going back and `h` up, with what is written on each. */
export const cuboid = (l: number, w: number, h: number, t: [string, string, string]): GeoSpec =>
  prism([[0, 0], [l, 0], [l, h], [0, h]], w, { front: { 0: t[0], 3: t[2] }, deep: [1, t[1]] })

export interface Part { kind: "cylinder" | "cone" | "dome" | "bowl" | "cup"; r: number; h: number }
/**
 * Round solids standing on one another, the lowest first. `high`: heights
 * marked at the side, each from one level to another (the levels are the
 * joins, counted from the bottom, which is 0). `rad`, `dia`: a radius or a
 * diameter at a level (marked under all of it, where parts join). `slant`: what is written on the sloping side of a part.
 */
export const tower = (solids: Part[], o: { high?: [from: number, to: number, tex: string][]; rad?: [level: number, tex: string]; dia?: [level: number, tex: string]; slant?: [part: number, tex: string] } = {}): GeoSpec => tipped(v => standing(solids, o, v), Math.min(78, ...solids.filter(p => p.kind === "cone" || p.kind === "cup").map(p => coneTip(p.r, p.h))))
/** How round solids standing on one another look from somewhere. */
export const standing = (solids: Part[], o: NonNullable<Parameters<typeof tower>[1]>, { flat: FLAT, tall }: Tip): GeoSpec => {
  // (a ball looks the same from everywhere; what stands up looks shorter from higher)
  const parts = solids.map(p => (p.kind === "dome" || p.kind === "bowl" ? p : { ...p, h: p.h * tall }))
  const y = [0]
  for (const p of parts) y.push(y[y.length - 1] + p.h)
  const R = Math.max(...parts.map(p => p.r)), at: GeoSpec["at"] = {}
  const segs: NonNullable<GeoSpec["segs"]> = [], arcs: NonNullable<GeoSpec["arcs"]> = [], fills: NonNullable<GeoSpec["fills"]> = []
  /** how wide the part over (or under) a level is there */
  const rAt = (k: number, up: boolean) => { const p = parts[up ? k : k - 1]; return !p ? 0 : p.kind === "cylinder" ? p.r : p.kind === "cone" || p.kind === "dome" ? (up ? p.r : 0) : up ? 0 : p.r }
  y.forEach((v, k) => { at[`c${k}`] = [0, v] })
  parts.forEach((p, i) => {
    const lo = y[i], hi = y[i + 1], id = `side${i}`, tex = o.slant?.[0] === i ? o.slant[1] : undefined
    const fill = (pts: string[]) => fills.push({ id: `p${i}`, pts, col: BLUE, op: 0 })
    Object.assign(at, { [`l${i}`]: [-p.r, lo], [`r${i}`]: [p.r, lo], [`L${i}`]: [-p.r, hi], [`R${i}`]: [p.r, hi] })
    if (p.kind === "cylinder") { segs.push({ a: `l${i}`, b: `L${i}`, id }, { a: `r${i}`, b: `R${i}` }); fill([...along(at, `t${i}`, hi, p.r, 180, 360, FLAT), ...along(at, `b${i}`, lo, p.r, 360, 180, FLAT)]) }
    // (a cone's sides touch its circle a little inside its widest place)
    const t = touching(p.r, p.h, FLAT)
    if (p.kind === "cone") { Object.assign(at, { [`u${i}`]: [-t.x, lo + t.y], [`v${i}`]: [t.x, lo + t.y] }); segs.push({ a: `u${i}`, b: `c${i + 1}`, left: true, tex, id }, { a: `v${i}`, b: `c${i + 1}` }); fill([`c${i + 1}`, ...along(at, `b${i}`, lo, p.r, 180 - t.t, 360 + t.t, FLAT)]) }
    if (p.kind === "cup") { Object.assign(at, { [`u${i}`]: [-t.x, hi - t.y], [`v${i}`]: [t.x, hi - t.y] }); segs.push({ a: `u${i}`, b: `c${i}`, tex, id }, { a: `v${i}`, b: `c${i}` }); fill([`c${i}`, ...along(at, `t${i}`, hi, p.r, 180 + t.t, 360 - t.t, FLAT)]) }
    if (p.kind === "dome" || p.kind === "bowl") {
      const up = p.kind === "dome", v = up ? lo : hi
      arcs.push({ id, c: up ? `c${i}` : `c${i + 1}`, r: p.r, from: up ? 0 : 180, to: up ? 180 : 360 })
      fill([...along(at, `t${i}`, v, p.r, up ? 0 : 180, up ? 180 : 360, 1), ...along(at, `b${i}`, v, p.r, up ? 180 : 360, up ? 360 : 180, FLAT)])
    }
  })
  // a circle at each level: all of it is seen on the top, and where a wider part is under a narrower one
  y.forEach((_, k) => {
    const up = rAt(k, true), down = rAt(k, false)
    for (const [r, i] of up === down ? [[up, 0]] : [[up, 0], [down, 1]]) {
      if (r <= 0) continue
      const all = k === y.length - 1 || (i === 1 && down > up)
      arcs.push({ id: `f${k}${i}`, c: `c${k}`, r, from: 180, to: 360, flat: FLAT }, { id: `b${k}${i}`, c: `c${k}`, r, from: 0, to: 180, flat: FLAT, dash: !all })
      fills.push({ id: `o${k}${i}`, sector: { c: `c${k}`, r, from: 0, to: 360, flat: FLAT }, col: YELLOW, op: 0 })
    }
  })
  o.high?.forEach(([a, b, tex], i) => { at[`h${i}`] = [R, y[a]]; at[`k${i}`] = [R, y[b]]; segs.push({ a: `k${i}`, b: `h${i}`, tex, dim: 14, left: true, id: `high${i}` }) })
  const wide = o.rad ?? o.dia
  if (wide) {
    const k = wide[0], r = Math.max(rAt(k, true), rAt(k, false)), on = k > 0 && k < y.length - 1, under = k === 0 || on, v = on ? y[0] - FLAT * rAt(0, true) : y[k] + (under ? -1 : 1) * FLAT * r
    at.x0 = [o.rad ? 0 : -r, v]
    at.x1 = [r, v]
    segs.push({ a: "x0", b: "x1", tex: wide[1], dim: 11, left: !under, id: "wide" })
  }
  return { at, names: {}, segs, arcs, fills }
}
export const cylinder = (r: number, h: number, o: { rad?: string; dia?: string; high?: string } = {}): GeoSpec =>
  tower([{ kind: "cylinder", r, h }], { high: o.high ? [[0, 1, o.high]] : undefined, rad: o.rad ? [1, o.rad] : undefined, dia: o.dia ? [1, o.dia] : undefined })
/**
 * A cuboid with a letter at each corner, as the paper draws it: `names` goes
 * round the bottom from the front left (then the right, the back right, the
 * back left) and round the top the same way. Points take those letters, so a
 * line inside it is just two of them. A small letter is not written.
 */
export const crate = (l: number, w: number, h: number, names: string, o: { l?: string; w?: string; h?: string; segs?: GeoSpec["segs"]; angs?: GeoSpec["angs"]; more?: (P: Record<string, V3>) => Record<string, V3> } = {}): GeoSpec => {
  const [a, b, c, d, e, f, g, i] = names
  const P: Record<string, V3> = { [a]: [0, 0, 0], [b]: [l, 0, 0], [c]: [l, w, 0], [d]: [0, w, 0], [e]: [0, 0, h], [f]: [l, 0, h], [g]: [l, w, h], [i]: [0, w, h] }
  const pts = { ...P, ...o.more?.(P) }
  return solid(pts, [[a, b, c, d], [e, f, g, i], [a, b, f, e], [b, c, g, f], [c, d, i, g], [d, a, e, i]], {
    names: Object.fromEntries(Object.keys(pts).filter(x => /[A-Z]/.test(x)).map(x => [x, x])),
    segs: [
      { a: d, b: c }, { a, b: d }, { a: d, b: i },
      { a, b, tex: o.l }, { a: b, b: c, tex: o.w }, { a, b: e }, { a: b, b: f }, { a: c, b: g, tex: o.h }, { a: e, b: f }, { a: f, b: g }, { a: g, b: i }, { a: i, b: e }, ...o.segs ?? [],
    ], angs: o.angs,
  })
}
