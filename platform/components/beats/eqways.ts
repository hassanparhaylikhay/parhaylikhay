/**
 * How the pieces of a line of working keep out of each other's way while they
 * move (equation.ts moves them). Nothing is written over anything else:
 *
 *   - a line that goes somewhere as one takes what is new in it along
 *     (`lineShifts`);
 *   - a new piece waits until nothing still has its place to cross, and an
 *     answer box that would be carried over other pieces fades where it is and
 *     comes in again at its new place (`clearWay`);
 *   - a piece goes straight, and curves round only what it would run into;
 *   - where two have to pass through each other, one goes behind: it dims until
 *     they are clear (`passBehind`).
 */

import type { Vec } from "./geometry"
import type { Drawn, ENode, EqBoard, Laid, Placed } from "./equation"

type Flight = NonNullable<Drawn["flight"]>

/** Where a piece on a timed flight is at `u` (0 to 1) of its time, on its way to `to`: eased at both ends. */
export function along(B: EqBoard, f: Flight, [tx, ty]: Vec, a: { base: number; h: number }, u: number): Vec {
  const size = B.drawn, e = u * u * (3 - 2 * u), q = 1 - e, [fx, fy] = f.from
  const under = (y: number) => y - a.base + a.h / 2 > B.cy + 0.2 * size
  const by = (cx: number, cy: number): Vec => [q * q * fx + 2 * q * e * cx + e * e * tx, q * q * fy + 2 * q * e * cy + e * e * ty]
  // lifted over the top of the line, carried along and put down, so what it crosses (the =) stays clear of it; but
  // down into a denominator (its place is under the line's middle) down first and then along under it, and up out of
  // one along underneath first and then up
  if (f.glide && f.hop) {
    if (under(ty)) return by(fx, ty + 0.4 * size)
    if (under(fy)) return by(tx, fy + 0.4 * size)
    const top = Math.min(fy, ty) - 1.6 * size, lift = 3 * q * q * e, down = 3 * q * e * e, dx = 0.1 * (tx - fx)
    return [q * q * q * fx + lift * (fx + dx) + down * (tx - dx) + e * e * e * tx, q * q * q * fy + (lift + down) * top + e * e * e * ty]
  }
  if (f.glide) {
    // curving a little to one side, down to the left and up to the right, so two pieces changing places pass round each other
    const dy = ty - fy
    const bow = Math.sin(Math.PI * e) * Math.min(1.2 * size, Math.abs(dy) * 0.6) * (dy > 0 ? -1 : 1)
    return [fx + (tx - fx) * e + (Math.abs(dy) > 4 && !f.straight ? bow : 0), fy + dy * e]
  }
  // in from the picture: it curves in from above, or, for the bottom of a fraction, round the right-hand end and in
  // under the bar, so it never passes over what is already there
  return under(ty) ? by(tx + 3.8 * size, ty + 0.7 * size) : by(tx - 0.6 * size, ty - 1.8 * size)
}

/** Which line of working each piece is on: lines stand over one another in a block of lines, or as a fraction with no bar. */
export function lineOf(n: ENode): Map<string, number> {
  const out = new Map<string, number>()
  let line = 0
  const go = (q: ENode) => {
    if (q.k === "a" || q.k === "box") out.set(q.id, line)
    else if (q.k === "row") q.items.forEach(go)
    else if (q.k === "paren") go(q.child)
    else if (q.k === "lines") for (const r of q.rows) { line++; for (const c of [r.l, r.eq, r.r, r.tick]) if (c) go(c) }
    else if (q.col === "rgba(0,0,0,0)") { line++; go(q.num); line++; go(q.den); line++ }
    else { go(q.num); go(q.den) }
  }
  go(n)
  return out
}

type Ink = Pick<Placed, "w" | "up" | "down">
/** Two pieces, one with its left edge and baseline at p, the other at q: is the ink of one over the other's? */
const over = (a: Ink, p: Vec, b: Ink, q: Vec) =>
  Math.min(p[0] + a.w, q[0] + b.w) - Math.max(p[0], q[0]) > 3 &&
  Math.min(p[1] + a.down, q[1] + b.down) - Math.max(p[1] - a.up, q[1] - b.up) > 0.2 * Math.min(a.up + a.down, b.up + b.down)

/** The pieces that move by these rules (what the student is typing is drawn where it belongs at once). */
const free = (L: Laid) => L.atoms.filter(a => !(a.node.k === "box" ? a.node.frame : a.node.live))

/** How far a line on its way still is from its place, and its clock. */
export interface Shift { /** how far off now */ v: Vec; /** how far off when it set out */ out: Vec; t0: number; dur: number; n: number }
export type Shifts = (id: string) => Shift | undefined

/**
 * For each piece, how far its line still is from its place, where the whole
 * line goes there as one (up to make room for the next, say, with little or no
 * shift to the side): what is new in it goes along, on the same clock. Nothing
 * for a line whose pieces go their own ways, or that has not moved.
 */
export function lineShifts(B: EqBoard, L: Laid, [x0, y0]: Vec, line: Map<string, number>, dur: number): Shifts {
  const isNew = (a: Placed) => !B.atoms[a.id] || B.atoms[a.id].wait !== undefined
  const lines = new Set(L.atoms.filter(isNew).map(a => line.get(a.id)))
  if (!lines.size) return () => undefined
  const size = B.drawn, shift = new Map<number, Shift | null>()
  for (const a of free(L)) {
    const i = line.get(a.id)
    if (isNew(a) || i === undefined || !lines.has(i)) continue
    const d = B.atoms[a.id], f = d.flight, was = shift.get(i)
    const at: Vec = [x0 + a.x + (a.w - d.w) / 2, y0 + a.y], v: Vec = [d.x - at[0], d.y - at[1]]
    const s: Shift = f?.glide && !f.hop ? { v, out: [f.from[0] - at[0], f.from[1] - at[1]], t0: f.t0, dur: f.dur, n: 1 } : { v, out: v, t0: B.time, dur, n: 1 }
    shift.set(i, was === undefined ? s : was && Math.hypot(was.v[0] - v[0], was.v[1] - v[1]) < 0.3 * size ? { ...was, n: was.n + 1 } : null)
  }
  return id => {
    const i = line.get(id), q = i === undefined ? undefined : shift.get(i)
    return q && Math.hypot(q.v[0], q.v[1]) > 3 && Math.abs(q.v[0]) < (q.n > 1 ? 2 : 0.5) * size ? q : undefined
  }
}

/**
 * Called when the pieces have been given their places and flights. Pieces that
 * set out now go straight unless that takes them through another; an answer
 * box (or an equals sign off on its own to another line) that would pass over
 * others fades and comes in again where it is going; and new pieces wait until
 * no other has their place to cross, a whole new line as one, never longer
 * than 1.4 s.
 */
export function clearWay(B: EqBoard, L: Laid, [x0, y0]: Vec, line: Map<string, number>, carried: Shifts | null) {
  const size = B.drawn, there = free(L)
  const at = (a: Placed): Vec => [x0 + a.x, y0 + a.y]
  const waits = (a: Placed) => B.atoms[a.id].wait !== undefined
  /** The way of a new piece that comes in on its line. */
  const ride = (a: Placed): Flight | undefined => {
    const c = carried?.(a.id)
    return c && { from: [at(a)[0] + c.out[0], at(a)[1] + c.out[1]], t0: c.t0, dur: c.dur, glide: true, straight: true }
  }
  /** Does a piece on its way still have to pass over another (at its place, or on a way of its own)? */
  const crosses = (a: Placed, b: Placed) => {
    const d = B.atoms[a.id], o = B.atoms[b.id], f = d.flight
    if (!f || over(a, at(a), b, at(b))) return false
    const g = waits(b) ? ride(b) : o.flight, still: Vec = waits(b) ? at(b) : [o.x, o.y]
    // (most are nowhere near: a glide keeps between the heights it leaves and arrives at)
    if (!g && f.glide && !f.hop && (Math.min(d.y, at(a)[1]) - a.up > still[1] + b.down || Math.max(d.y, at(a)[1]) + a.down < still[1] - b.up)) return false
    for (let u = Math.min(1, (B.time - f.t0) / f.dur); u < 1; u += 0.06) {
      const q = g ? along(B, g, at(b), b, Math.min(1, Math.max(0, (f.t0 + u * f.dur - g.t0) / g.dur))) : still
      if (over(a, along(B, f, at(a), a, u), b, q)) return true
    }
    return false
  }
  const others = (a: Placed) => there.filter(b => b !== a)

  // the glides that set out now
  const out = there.filter(a => { const f = B.atoms[a.id].flight; return f?.glide && !f.hop && f.t0 === B.time })
  const curved = out.filter(a => !B.atoms[a.id].flight!.straight)
  for (const a of curved) B.atoms[a.id].flight!.straight = true
  const round = curved.filter(a => others(a).some(b => !waits(b) && crosses(a, b)))
  for (const a of round) B.atoms[a.id].flight!.straight = false
  const ways = new Map(out.map(a => { const f = B.atoms[a.id].flight!; return [a, [at(a)[0] - f.from[0], at(a)[1] - f.from[1]] as Vec] }))
  const alone = (a: Placed) => !out.some(b => b !== a && Math.hypot(ways.get(b)![0] - ways.get(a)![0], ways.get(b)![1] - ways.get(a)![1]) < 0.3 * size)
  for (const a of out) {
    if (!(a.node.k === "box" || (a.node.tex === "=" && alone(a))) || !others(a).some(b => crosses(a, b))) continue
    B.gone.push({ d: { ...B.atoms[a.id], flight: undefined }, to: null, life: 1 })
    B.atoms[a.id] = { x: at(a)[0], y: at(a)[1], w: a.w, base: a.base, h: a.h, up: a.up, down: a.down, op: 0, node: a.node, tx: at(a)[0], ty: at(a)[1], wait: B.time }
  }

  const waiting = there.filter(waits)
  if (!waiting.length) return
  const old = new Set(there.filter(a => !waits(a)).map(a => line.get(a.id)))
  const party = (a: Placed) => (old.has(line.get(a.id)) ? a.id : line.get(a.id))
  const passing = there.filter(a => !waits(a) && B.atoms[a.id].flight?.glide)
  // (what stood there before is let fade a little first; what leaves with this frame is still on the board)
  const stay = new Set(L.atoms.map(a => a.id))
  const going = [...B.gone.filter(g => !g.to && g.life > 0.5).map(g => g.d), ...Object.entries(B.atoms).filter(([id]) => !stay.has(id) && !B.goneTo[id]).map(([, d]) => d)]
  const fading = (a: Placed) => {
    const c = carried?.(a.id), p: Vec = [at(a)[0] + (c?.v[0] ?? 0), at(a)[1] + (c?.v[1] ?? 0)]
    return going.some(d => over(a, p, d, [d.x, d.y]))
  }
  const held = new Set(waiting.filter(a => passing.some(b => crosses(b, a)) || fading(a)).map(party))
  for (const a of waiting) {
    const d = B.atoms[a.id]
    if (held.has(party(a)) && B.time - d.wait! <= 1.4) continue
    delete d.wait
    // it comes in on its line, or rising a little into its place
    const c = carried?.(a.id)
    if (c) { d.x += c.v[0]; d.y += c.v[1]; d.flight = ride(a) } else d.y += 0.35 * size
  }
}

/**
 * Pieces that pass through each other: one goes behind, dimming until they are
 * clear, so the two are never read as one. A piece carried over the top of its
 * line, or in from the picture, is in front of all; then a line that moves as
 * one (it stays whole: all of it in front, or all of it behind); then what
 * stands still; and a piece off on its own goes behind.
 */
export function passBehind(B: EqBoard, L: Laid, [x0, y0]: Vec, line: Map<string, number>, k: (f: number) => number) {
  const there = free(L).filter(a => B.atoms[a.id].wait === undefined)
  const behind = new Set<string>()
  if (there.some(a => B.atoms[a.id].flight)) {
    const size = B.drawn
    const at = (a: Placed): Vec => [x0 + a.x, y0 + a.y]
    const now = (a: Placed): Vec => [B.atoms[a.id].x, B.atoms[a.id].y]
    const way = (a: Placed): Vec | null => { const f = B.atoms[a.id].flight; return !f ? [0, 0] : f.glide && !f.hop ? [at(a)[0] - f.from[0], at(a)[1] - f.from[1]] : null }
    // the lines whose pieces all go the same way
    const as = new Map<number, { v: Vec; ids: string[] } | null>()
    for (const a of there) {
      const i = line.get(a.id) ?? -1, v = way(a), was = as.get(i)
      as.set(i, was === undefined ? v && { v, ids: [a.id] } : was && v && Math.hypot(was.v[0] - v[0], was.v[1] - v[1]) < 0.3 * size ? { v: was.v, ids: [...was.ids, a.id] } : null)
    }
    const whole = (a: Placed) => { const q = as.get(line.get(a.id) ?? -1); return q && q.ids.length > 1 && Math.hypot(...q.v) > 1 ? q : null }
    const front = (a: Placed) => { const f = B.atoms[a.id].flight; return f && (!f.glide || f.hop) ? 3 : whole(a) ? 2 : f ? 0 : 1 }
    for (const [i, a] of there.entries()) for (const b of there.slice(i + 1)) {
      if (!(B.atoms[a.id].flight || B.atoms[b.id].flight) || !over(a, now(a), b, now(b)) || over(a, at(a), b, at(b))) continue
      const fa = front(a), fb = front(b), va = way(a) ?? [0, 0], vb = way(b) ?? [0, 0]
      const further = Math.hypot(...va) - Math.hypot(...vb)
      // two lines changing places: the one going down goes behind; two pieces: the one with further to go, or else the smaller
      const aBehind = fa !== fb ? fa < fb : fa === 2 ? va[1] > vb[1] : Math.abs(further) > 0.3 * size ? further > 0 : a.w < b.w
      const back = aBehind ? a : b, q = whole(back)
      for (const id of q && line.get(a.id) !== line.get(b.id) ? q.ids : [back.id]) behind.add(id)
    }
  }
  const dim = (d: { veil?: number }, back: boolean) => {
    const to = back ? 0.1 : 1, v = (d.veil ?? 1) + (to - (d.veil ?? 1)) * k(0.22)
    if (Math.abs(v - to) > 0.01) d.veil = v
    else if (back) d.veil = to
    else delete d.veil
  }
  for (const a of L.atoms) dim(B.atoms[a.id], behind.has(a.id))
  // a bar or a bracket goes behind with all that it holds
  for (const [set, all] of [[B.bars, L.bars], [B.parens, L.parens]] as const) for (const r of all) if (set[r.id]) dim(set[r.id], r.holds.length > 0 && r.holds.every(id => behind.has(id)))
}
