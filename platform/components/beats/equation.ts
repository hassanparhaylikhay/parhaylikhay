/**
 * The equation board: maths that moves.
 *
 * An equation is a small tree (rows, fractions, single pieces). Every piece
 * has an id, and the board lays the tree out itself, piece by piece, so when
 * the equation changes each piece glides from where it was to where it now
 * belongs: a number flies up from a triangle into a fraction, a factor drops
 * onto both sides, two equal factors cancel and the fraction closes up, the
 * two sides swap. Pieces that are no longer there fade (or fly back to where
 * they came from); new ones fade in or fly in from a point.
 *
 * Every piece is KaTeX, measured once in the DOM so the layout is exact.
 * The board can tip like a balance when its two sides are not equal.
 *
 * The algebra half (`Fac`, `Side`, `Eqn`) keeps an equation as two sides,
 * each a product of factors over a product of factors. That is all the
 * O-level rearranging in trigonometry needs, and its moves (multiply or
 * divide both sides, cancel, swap) map one to one onto what the student
 * sees.
 *
 * Shared by any beat lesson; nothing here knows about triangles.
 */

import type { Vec } from "./geometry"
import { texHtml } from "./Tex"

// ── the tree ─────────────────────────────────────────────────────────────

export interface EAtom {
  k: "a"
  id: string
  tex: string
  col?: string
  /** an operator (=, ×, ÷): a little more room either side */
  op?: boolean
  /** written touching the piece before it, as a term is (the x of 3x, the 2 of a leading −2) */
  glue?: boolean
  /** a new piece flies in from this screen point */
  from?: Vec
  /** seconds that flight takes (a slow, eased arc); without it the piece springs in */
  fly?: number
  /** breathing: the student should look here ("bright": a stronger glow, for a piece as small as a decimal point) */
  pulse?: boolean | "bright"
  /** glowing yellow: the student can drag this */
  grab?: boolean
  /** scene time it started being struck out (it cancels) */
  strike?: number
  /** smaller, for working that sits beside the main line */
  scale?: number
  /** raised by this much of the line's size (an index: 2 then a small raised 3) */
  raise?: number
}

/** The answer box: what the student has typed, inside a dashed box. */
export interface EBox {
  k: "box"
  id: string
  tex: string
  state: "idle" | "wrong" | "right" | "guessed"
  wrongAt: number
  /** an empty place in a rule for something to be dragged into (no caret; it breathes) */
  slot?: boolean
  /** smaller, and raised by this much of the line's size: a box in an index's place */
  scale?: number
  raise?: number
}

export interface ERow { k: "row"; items: ENode[]; /** em between plain pieces (default 0.17) */ gap?: number }
export interface EFrac { k: "frac"; id: string; num: ENode; den: ENode; col?: string; /** the two lines start at the same place (lines of working in columns), not centred */ left?: boolean }
/** Brackets round a piece, drawn to fit it: as tall as what is inside, with it in their middle. */
export interface EParen { k: "paren"; id: string; child: ENode; col?: string }
export type ENode = EAtom | EBox | ERow | EFrac | EParen

export const atom = (id: string, tex: string, more: Partial<EAtom> = {}): EAtom => ({ k: "a", id, tex, ...more })
export const op = (id: string, tex: string, more: Partial<EAtom> = {}): EAtom => ({ k: "a", id, tex, op: true, ...more })
export const row = (items: ENode[], gap?: number): ERow => ({ k: "row", items, gap })
export const frac = (id: string, num: ENode, den: ENode, col?: string, left?: boolean): EFrac => ({ k: "frac", id, num, den, col, left })
export const paren = (id: string, child: ENode, col?: string): EParen => ({ k: "paren", id, child, col })

// ── measuring ────────────────────────────────────────────────────────────

/** The class every piece is drawn with; measuring uses the same, so sizes match. */
export const ATOM_CLASS = "pl-eq-atom"

let styled = false
/** The few global rules the pieces need (a CSS module cannot style a class used outside it). */
export function ensureEqStyle() {
  if (styled || typeof document === "undefined") return
  styled = true
  const s = document.createElement("style")
  s.textContent = `
.${ATOM_CLASS}{position:absolute;left:0;top:0;white-space:nowrap;line-height:1;pointer-events:none;will-change:transform;
  text-shadow:0 0 4px #0d1216,0 0 8px #0d1216,0 0 12px #0d1216}
.${ATOM_CLASS} .katex{font-size:1em}
.pl-eq-pulse{animation:plEqPulse 1.4s ease-in-out infinite}
@keyframes plEqPulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.8) drop-shadow(0 0 7px currentColor)}}
.pl-eq-bright{animation:plEqBright 1.4s ease-in-out infinite}
@keyframes plEqBright{0%,100%{filter:brightness(1)}50%{filter:brightness(2.4) drop-shadow(0 0 5px currentColor) drop-shadow(0 0 12px currentColor)}}
.pl-eq-grab{animation:plEqGrab 1.8s ease-in-out infinite}
@keyframes plEqGrab{0%,100%{filter:drop-shadow(0 0 0 rgba(255,240,103,0))}50%{filter:drop-shadow(0 0 9px rgba(255,240,103,.85))}}
.pl-eq-bloom{animation:plEqBloom .75s cubic-bezier(.34,1.56,.64,1) both}
@keyframes plEqBloom{0%{scale:.72;filter:drop-shadow(0 0 0 rgba(15,238,137,0))}40%{scale:1.16;filter:drop-shadow(0 0 12px rgba(15,238,137,.9))}100%{scale:1;filter:drop-shadow(0 0 3px rgba(15,238,137,.35))}}
.pl-eq-ring{border:2px solid #0fee89;border-radius:.3em;pointer-events:none;animation:plEqRing .9s cubic-bezier(.16,1,.3,1) both}
@keyframes plEqRing{0%{scale:1;opacity:.9}100%{scale:1.35 1.8;opacity:0}}
@media (prefers-reduced-motion:reduce){.pl-eq-bloom,.pl-eq-ring{animation-duration:1ms}}
`
  document.head.appendChild(s)
}

interface Metric { w: number; base: number; h: number }
const mcache = new Map<string, Metric>()
let host: HTMLDivElement | null = null

/**
 * Width, and where the baseline sits, of one piece of KaTeX at a size, as
 * the board will draw it. Cached: the board lays itself out every frame.
 */
export function measure(tex: string, size: number): Metric {
  const key = `${size}|${tex}`
  const hit = mcache.get(key)
  if (hit) return hit
  if (typeof document === "undefined") return { w: tex.length * size * 0.5, base: size * 0.8, h: size }
  ensureEqStyle()
  hookFonts()
  if (!host) {
    host = document.createElement("div")
    host.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none"
    document.body.appendChild(host)
  }
  const el = document.createElement("div")
  el.className = ATOM_CLASS
  el.style.fontSize = `${size}px`
  el.innerHTML = `${texHtml(tex)}<span style="display:inline-block;width:0;height:0"></span>`
  host.appendChild(el)
  const r = el.getBoundingClientRect()
  const k = el.querySelector(".katex") as HTMLElement | null
  const mark = el.lastChild as HTMLElement
  const w = k ? k.getBoundingClientRect().width : r.width
  const m = { w, base: mark.getBoundingClientRect().top - r.top, h: r.height }
  host.removeChild(el)
  if (mcache.size > 4000) mcache.clear()
  // while KaTeX's fonts are still coming, the width is the fallback font's: measure again next time
  if (document.fonts?.status !== "loading") mcache.set(key, m)
  return m
}

let fontsHooked = false
/** A font that arrives after pieces were measured changes their widths: forget them all. */
function hookFonts() {
  if (fontsHooked || !document.fonts) return
  fontsHooked = true
  document.fonts.addEventListener("loadingdone", () => mcache.clear())
}

// ── laying out ───────────────────────────────────────────────────────────

/** One piece where it belongs: `x` its left edge, `y` its baseline, both from the line's origin. */
export interface Placed { id: string; x: number; y: number; w: number; base: number; h: number; node: EAtom | EBox }
export interface PBar { id: string; x: number; y: number; w: number; col: string }
/** A pair of brackets: `x` the left edge, `w` the whole width, `top`/`bot` from the baseline, `bw` one bracket's width. */
export interface PParen { id: string; x: number; w: number; top: number; bot: number; bw: number; col: string }
interface Laid { w: number; asc: number; desc: number; atoms: Placed[]; bars: PBar[]; parens: PParen[] }

const BOX_H = 1.55

function boxMetric(b: EBox, size: number): Metric & { asc: number } {
  const inner = b.tex ? measure(b.tex, size).w : 0
  const w = Math.max(2.6 * size, inner + 0.7 * size)
  const h = BOX_H * size
  // the box sits on the maths axis, a quarter em above the baseline
  const asc = 0.25 * size + h / 2
  return { w, base: asc, h, asc }
}

function lay(n: ENode, size: number): Laid {
  if (n.k === "a") {
    const s = size * (n.scale ?? 1)
    const m = measure(n.tex, s)
    const r = (n.raise ?? 0) * size
    return { w: m.w, asc: m.base + r, desc: Math.max(0, m.h - m.base - r), atoms: [{ id: n.id, x: 0, y: -r, w: m.w, base: m.base, h: m.h, node: n }], bars: [], parens: [] }
  }
  if (n.k === "box") {
    const m = boxMetric(n, size * (n.scale ?? 1))
    const r = (n.raise ?? 0) * size
    return { w: m.w, asc: m.asc + r, desc: Math.max(0, m.h - m.asc - r), atoms: [{ id: n.id, x: 0, y: -r, w: m.w, base: m.base, h: m.h, node: n }], bars: [], parens: [] }
  }
  if (n.k === "paren") {
    const C = lay(n.child, size)
    const tall = C.asc + C.desc
    // a bracket a little wider when it is taller, a small gap inside, and reaching a little past what it holds
    const bw = size * (0.2 + 0.05 * Math.min(3, tall / size))
    const pad = 0.08 * size
    const ext = 0.08 * size
    // a little room outside too, so a bracket never touches sin⁻¹ before it or = after it
    const outer = 0.07 * size
    const inner = outer + bw + pad
    const w = inner + C.w + inner
    const out: Laid = { w, asc: C.asc + ext, desc: C.desc + ext, atoms: [], bars: [], parens: [{ id: n.id, x: outer, w: w - 2 * outer, top: -(C.asc + ext), bot: C.desc + ext, bw, col: n.col ?? "#e8e6e0" }] }
    for (const a of C.atoms) out.atoms.push({ ...a, x: a.x + inner })
    for (const r of C.bars) out.bars.push({ ...r, x: r.x + inner })
    for (const q of C.parens) out.parens.push({ ...q, x: q.x + inner })
    return out
  }
  if (n.k === "row") {
    const out: Laid = { w: 0, asc: 0, desc: 0, atoms: [], bars: [], parens: [] }
    let x = 0
    n.items.forEach((it, i) => {
      const b = lay(it, size)
      if (i > 0) {
        const prev = n.items[i - 1]
        const isOp = (q: ENode) => q.k === "a" && !!q.op
        const is = (q: ENode, t: string) => q.k === "a" && q.tex === t
        // a bracket hugs what it holds, and what it multiplies: 3(x + 2), (x + 1)(x - 4)
        const hug = is(prev, "(") || is(it, ")") || (is(it, "(") && !isOp(prev))
        const minus = it.k === "a" && /^-/.test(it.tex) && !isOp(prev)
        x += (it.k === "a" && it.glue ? 0.02 : hug ? 0.05 : isOp(prev) || isOp(it) || minus ? 0.3 : n.gap ?? 0.17) * size
      }
      for (const a of b.atoms) out.atoms.push({ ...a, x: a.x + x })
      for (const r of b.bars) out.bars.push({ ...r, x: r.x + x })
      for (const q of b.parens) out.parens.push({ ...q, x: q.x + x })
      x += b.w
      out.asc = Math.max(out.asc, b.asc)
      out.desc = Math.max(out.desc, b.desc)
    })
    out.w = x
    return out
  }
  const N = lay(n.num, size), D = lay(n.den, size)
  const w = Math.max(N.w, D.w) + 0.3 * size
  const axis = -0.25 * size
  const nBase = axis - 0.17 * size - N.desc
  const dBase = axis + 0.2 * size + D.asc
  const out: Laid = { w, asc: N.asc - nBase, desc: dBase + D.desc, atoms: [], bars: [{ id: n.id, x: 0, y: axis, w, col: n.col ?? "#e8e6e0" }], parens: [] }
  const nx = n.left ? 0.15 * size : (w - N.w) / 2, dx = n.left ? 0.15 * size : (w - D.w) / 2
  for (const a of N.atoms) out.atoms.push({ ...a, x: a.x + nx, y: a.y + nBase })
  for (const r of N.bars) out.bars.push({ ...r, x: r.x + nx, y: r.y + nBase })
  for (const q of N.parens) out.parens.push({ ...q, x: q.x + nx, top: q.top + nBase, bot: q.bot + nBase })
  for (const a of D.atoms) out.atoms.push({ ...a, x: a.x + dx, y: a.y + dBase })
  for (const r of D.bars) out.bars.push({ ...r, x: r.x + dx, y: r.y + dBase })
  for (const q of D.parens) out.parens.push({ ...q, x: q.x + dx, top: q.top + dBase, bot: q.bot + dBase })
  return out
}

/** How much room a tree takes: width, and height above and below the maths axis. */
export function extent(n: ENode, size: number): { w: number; up: number; down: number } {
  const L = lay(n, size)
  return { w: L.w, up: L.asc - 0.25 * size, down: L.desc + 0.25 * size }
}

// ── the board ────────────────────────────────────────────────────────────

/** A piece as drawn: eased toward where it belongs, or on a timed flight there. */
export interface Drawn {
  x: number; y: number; w: number; base: number; h: number; op: number; node: EAtom | EBox
  /** a timed flight: in from a point (curving in over the line), or a slow glide to a new place */
  flight?: { from: Vec; t0: number; dur: number; glide?: boolean; straight?: boolean; hop?: boolean }
  /** where it belonged last frame, to notice it being given a new place */
  tx?: number
  ty?: number
  /** when it bloomed in: a right answer taking the place of its box */
  bloom?: number
}
export interface DBar { x: number; y: number; w: number; op: number; col: string }
/** A pair of brackets as drawn (screen): eased toward where they belong. */
export interface DParen { x: number; w: number; top: number; bot: number; bw: number; op: number; col: string }

export interface EqBoard {
  node: ENode | null
  size: number
  /** where the middle of the line's maths axis sits on screen */
  cx: number
  cy: number
  atoms: Record<string, Drawn>
  bars: Record<string, DBar>
  parens: Record<string, DParen>
  /** pieces on their way out */
  gone: { d: Drawn; to: Vec | null; life: number }[]
  /** where pieces that leave should fly to, by id */
  goneTo: Record<string, Vec>
  /** seconds a leaving piece takes to fade, by id (a letter fading while its number flies in) */
  goneFade: Record<string, number>
  /** the board's own clock, for timed flights */
  time: number
  /** degrees the line is tipped, like a balance (springs to `t`) */
  tilt: { v: number; t: number }
  /** draw a small stand under the equals sign */
  stand: { v: number; t: number }
  /** lay out with no glide next frame (a beat opened cold) */
  snap: boolean
  /** until when every move is a slow, timed glide (an algebra step the student should watch) */
  slow: { until: number; dur: number; straight?: boolean; hop?: string[] } | null
}

/**
 * The next changes are slow: every piece given a new place travels there on
 * a timed, eased path, a little to one side so pieces swapping places pass
 * round each other (a fraction turning over). Bars and brackets follow
 * slowly too.
 */
export function eqSlow(B: EqBoard, dur = 1.2, window = 0.4, straight = false, hop?: string[]) {
  B.slow = { until: B.time + window + dur, dur, straight, hop }
}
/**
 * Slow moves where the pieces carried across the others (a term taken over
 * the =) hop over the top of the line, or dip under it on their way into a
 * denominator, while the rest slide along the line to make room.
 */
export const eqHop = (B: EqBoard, ids: string[], dur = 1.6, window = 0.3) => eqSlow(B, dur, window, false, ids)

export function createBoard(): EqBoard {
  return { node: null, size: 28, cx: 0, cy: 0, atoms: {}, bars: {}, parens: {}, gone: [], goneTo: {}, goneFade: {}, time: 0, tilt: { v: 0, t: 0 }, stand: { v: 0, t: 0 }, snap: false, slow: null }
}

/** Put a new equation on the board. Pieces with the same id glide; others come and go. */
export function eqSet(B: EqBoard, node: ENode | null, goneTo: Record<string, Vec> = {}) {
  B.node = node
  B.goneTo = goneTo
}

/** Clear the board at once (a beat opened cold should not see the last one leave). */
export function eqClear(B: EqBoard) {
  B.node = null
  B.atoms = {}
  B.bars = {}
  B.parens = {}
  B.gone = []
  B.tilt = { v: 0, t: 0 }
  B.stand = { v: 0, t: 0 }
}

/** Lay out the current equation and ease every piece toward its place. */
export function eqStep(B: EqBoard, dt: number) {
  const k = (f: number) => 1 - Math.pow(1 - f, dt * 60)
  B.time += dt
  B.tilt.v += (B.tilt.t - B.tilt.v) * k(0.09)
  B.stand.v += (B.stand.t - B.stand.v) * k(0.12)
  for (const g of B.gone) {
    g.life -= dt / (B.goneFade[g.d.node.id] ?? (g.to ? 0.55 : 0.32))
    if (g.to) {
      const c: Vec = [g.d.x + g.d.w / 2, g.d.y - g.d.base + g.d.h / 2]
      const f = k(0.16)
      g.d.x += (g.to[0] - c[0]) * f
      g.d.y += (g.to[1] - c[1]) * f
    }
  }
  B.gone = B.gone.filter(g => g.life > 0)
  const seen = new Set<string>()
  // green pieces new this frame: if the answer box leaves as they come, they are its right answer
  const bornGreen: string[] = []
  const seenBars = new Set<string>()
  const seenParens = new Set<string>()
  if (B.node) {
    const L = lay(B.node, B.size)
    const x0 = B.cx - L.w / 2
    const y0 = B.cy + 0.25 * B.size
    const slow = B.slow && B.time < B.slow.until ? B.slow : null
    if (B.slow && !slow) B.slow = null
    const fp = k(slow ? 0.05 : 0.17)
    for (const a of L.atoms) {
      seen.add(a.id)
      const tx = x0 + a.x, ty = y0 + a.y
      const d = B.atoms[a.id]
      if (!d) {
        const from = a.node.k === "a" ? a.node.from : undefined
        const fly = a.node.k === "a" ? a.node.fly : undefined
        if (from && !B.snap) {
          B.atoms[a.id] = { x: from[0] - a.w / 2, y: from[1] - a.h / 2 + a.base, w: a.w, base: a.base, h: a.h, op: fly ? 1 : 0.35, node: a.node }
          if (fly) B.atoms[a.id].flight = { from: [from[0] - a.w / 2, from[1] - a.h / 2 + a.base], t0: B.time, dur: fly }
        } else B.atoms[a.id] = { x: tx, y: ty + (B.snap ? 0 : 0.35 * B.size), w: a.w, base: a.base, h: a.h, op: B.snap ? 1 : 0, node: a.node, tx, ty }
        if (!B.snap && a.node.k === "a" && (a.node.col ?? "").toLowerCase() === "#0fee89") bornGreen.push(a.id)
        continue
      }
      d.node = a.node
      d.w = a.w; d.base = a.base; d.h = a.h
      // given a new place while moves are slow: a timed glide there
      if (slow && !d.flight && d.tx !== undefined && d.ty !== undefined && Math.hypot(tx - d.tx, ty - d.ty) > 1.5) {
        d.flight = { from: [d.x, d.y], t0: B.time, dur: slow.dur, glide: true, straight: slow.straight, hop: !!slow.hop?.includes(a.id) }
      }
      d.tx = tx; d.ty = ty
      if (d.flight?.glide && d.flight.hop) {
        // over the top of the line (or, going down into a denominator, down first and then along under it)
        const u = Math.min(1, (B.time - d.flight.t0) / d.flight.dur)
        const e = u * u * (3 - 2 * u)
        const [fx, fy] = d.flight.from
        // down into a denominator (its place is under the line's middle): down first, then along;
        // up out of one: along underneath first, then up; else over the top of the line
        const down = ty - a.base + a.h / 2 > B.cy + 0.2 * B.size
        const up = !down && fy - a.base + a.h / 2 > B.cy + 0.2 * B.size
        const cx = down ? fx : up ? tx : (fx + tx) / 2, cy = down ? ty + 0.4 * B.size : up ? fy + 0.4 * B.size : Math.min(fy, ty) - 2.2 * B.size
        const q = 1 - e
        d.x = q * q * fx + 2 * q * e * cx + e * e * tx
        d.y = q * q * fy + 2 * q * e * cy + e * e * ty
        d.op += (1 - d.op) * k(0.14)
        if (u >= 1) delete d.flight
        continue
      }
      if (d.flight?.glide) {
        // eased, bowing a little to one side: down to the left, up to the right
        const u = Math.min(1, (B.time - d.flight.t0) / d.flight.dur)
        const e = u * u * (3 - 2 * u)
        const [fx, fy] = d.flight.from
        const dy = ty - fy
        const bow = Math.sin(Math.PI * e) * Math.min(1.2 * B.size, Math.abs(dy) * 0.6) * (dy > 0 ? -1 : 1)
        // pieces sharing out into rows go straight, so the rows never cross on the way
        d.x = fx + (tx - fx) * e + (Math.abs(dy) > 4 && !d.flight.straight ? bow : 0)
        d.y = fy + dy * e
        d.op += (1 - d.op) * k(0.14)
        if (u >= 1) delete d.flight
        continue
      }
      if (d.flight) {
        // a slow flight, eased at both ends, toward wherever its place is now. It curves
        // in from above, or, for the bottom of a fraction, round the right-hand end and in
        // under the bar, so it never passes over what is already there.
        const u = Math.min(1, (B.time - d.flight.t0) / d.flight.dur)
        const e = u * u * (3 - 2 * u)
        const [fx, fy] = d.flight.from
        const below = ty - a.base + a.h / 2 > B.cy + 0.2 * B.size
        const cx = tx + (below ? 3.8 : -0.6) * B.size, cy = ty + (below ? 0.7 : -1.8) * B.size
        const q = 1 - e
        d.x = q * q * fx + 2 * q * e * cx + e * e * tx
        d.y = q * q * fy + 2 * q * e * cy + e * e * ty
        d.op = 1
        if (u >= 1) delete d.flight
        continue
      }
      d.x += (tx - d.x) * fp
      d.y += (ty - d.y) * fp
      d.op += (1 - d.op) * k(0.14)
      if (Math.abs(tx - d.x) < 0.05) d.x = tx
      if (Math.abs(ty - d.y) < 0.05) d.y = ty
    }
    for (const r of L.bars) {
      seenBars.add(r.id)
      const tx = x0 + r.x, ty = y0 + r.y
      const d = B.bars[r.id]
      if (!d) { B.bars[r.id] = { x: tx + r.w / 2, y: ty, w: B.snap ? r.w : 0, op: B.snap ? 1 : 0, col: r.col }; if (B.snap) B.bars[r.id].x = tx; continue }
      d.x += (tx - d.x) * fp
      d.y += (ty - d.y) * fp
      d.w += (r.w - d.w) * fp
      d.op += (1 - d.op) * k(0.14)
      d.col = r.col
    }
    for (const q of L.parens) {
      seenParens.add(q.id)
      const tx = x0 + q.x, top = y0 + q.top, bot = y0 + q.bot
      const d = B.parens[q.id]
      if (!d) { B.parens[q.id] = { x: tx, w: q.w, top, bot, bw: q.bw, op: B.snap ? 1 : 0, col: q.col }; continue }
      d.x += (tx - d.x) * fp
      d.w += (q.w - d.w) * fp
      d.top += (top - d.top) * fp
      d.bot += (bot - d.bot) * fp
      d.bw += (q.bw - d.bw) * fp
      d.op += (1 - d.op) * k(0.14)
      d.col = q.col
    }
  }
  const leaving = Object.keys(B.atoms).filter(id => !seen.has(id))
  const boxLeft = leaving.some(id => B.atoms[id].node.k === "box")
  for (const id of leaving) {
    // a box giving way to its answer goes at once, with what stood beside it (its unit): nothing fades over the answer
    B.gone.push({ d: B.atoms[id], to: B.goneTo[id] ?? null, life: boxLeft && bornGreen.length ? 0.25 : 1 })
    delete B.atoms[id]
  }
  // the right answer takes the box's place: it blooms in where it belongs, with a small pop and a ring
  if (boxLeft) for (const id of bornGreen) { const d = B.atoms[id]; if (d && !d.flight) { d.bloom = B.time; d.y = d.ty ?? d.y; d.op = 0.6 } }
  for (const id of Object.keys(B.bars)) {
    if (seenBars.has(id)) continue
    const d = B.bars[id]
    // a fraction bar that is no longer needed shrinks into its middle
    d.op += (0 - d.op) * k(0.2)
    d.x += d.w * 0.5 * k(0.2)
    d.w -= d.w * k(0.2)
    if (d.op < 0.02) delete B.bars[id]
  }
  for (const id of Object.keys(B.parens)) {
    if (seenParens.has(id)) continue
    // brackets that are no longer needed fade where they are
    const d = B.parens[id]
    d.op += (0 - d.op) * k(0.2)
    if (d.op < 0.02) delete B.parens[id]
  }
  B.snap = false
}

/** The middle of a piece on screen, if it is on the board. */
export function eqCentre(B: EqBoard, id: string): Vec | null {
  const d = B.atoms[id]
  if (!d) return null
  return [d.x + d.w / 2, d.y - d.base + d.h / 2]
}

/** The piece under a screen point, among `ids` if given. */
export function eqHit(B: EqBoard, p: Vec, ids?: string[], pad = 10): string | null {
  let best: string | null = null, bd = Infinity
  for (const [id, d] of Object.entries(B.atoms)) {
    if (ids && !ids.includes(id)) continue
    if (d.op < 0.5) continue
    const top = d.y - d.base
    if (p[0] < d.x - pad || p[0] > d.x + d.w + pad || p[1] < top - pad || p[1] > top + d.h + pad) continue
    const c: Vec = [d.x + d.w / 2, top + d.h / 2]
    const dd = Math.hypot(p[0] - c[0], p[1] - c[1])
    if (dd < bd) { bd = dd; best = id }
  }
  return best
}

/** The x of the equals sign on screen (the balance turns about it). */
export function eqPivot(B: EqBoard): number {
  const c = eqCentre(B, "eq")
  return c ? c[0] : B.cx
}

// ── algebra ──────────────────────────────────────────────────────────────

/**
 * One factor. `key` says which factors are the same thing (a 10 on top
 * cancels a 10 underneath); `v` is its value, so the board knows when the
 * two sides are equal. A factor drawn as two pieces ("sin" and "30°") lists
 * them in `parts`, so each can be animated on its own.
 */
export interface Fac {
  id: string
  tex: string
  col?: string
  key: string
  v: number
  parts?: { id: string; tex: string; col?: string }[]
}

/** A side: the product of `num` over the product of `den`. */
export interface Side { num: Fac[]; den: Fac[] }
export interface Eqn { L: Side; R: Side }

export const facVal = (fs: Fac[]) => fs.reduce((p, f) => p * f.v, 1)
export const sideVal = (s: Side) => facVal(s.num) / facVal(s.den)

/** What to do to pieces while drawing an equation. */
export interface EqnLook {
  strike?: Record<string, number>
  pulse?: Set<string>
  grab?: Set<string>
  from?: Record<string, Vec>
  /** pieces after the right-hand side ("=", the answer box ...) */
  tail?: ENode[]
  /** seconds a piece flying in `from` a point takes */
  fly?: number
}

function facNode(f: Fac, look: EqnLook): ENode {
  const more = (id: string): Partial<EAtom> => ({
    strike: look.strike?.[f.id] ?? look.strike?.[id],
    pulse: look.pulse?.has(f.id) || look.pulse?.has(id),
    grab: look.grab?.has(f.id) || look.grab?.has(id),
    from: look.from?.[id] ?? look.from?.[f.id],
    fly: look.fly,
  })
  if (f.parts) return row(f.parts.map(p => atom(p.id, p.tex, { col: p.col ?? f.col, ...more(p.id) })), 0.17)
  return atom(f.id, f.tex, { col: f.col, ...more(f.id) })
}

function product(fs: Fac[], look: EqnLook, tag: string): ENode {
  if (!fs.length) return atom(`one-${tag}`, "1")
  const items: ENode[] = []
  fs.forEach((f, i) => {
    if (i > 0) items.push(op(`times-${f.id}`, "\\times"))
    items.push(facNode(f, look))
  })
  return items.length === 1 ? items[0] : row(items)
}

/** A side as a tree: a product, or a fraction when something divides it. */
export function sideNode(s: Side, look: EqnLook = {}, tag = "s"): ENode {
  const top = product(s.num, look, `${tag}n`)
  if (!s.den.length) return top
  // one bar per side, so it stays put while what is under it changes
  return frac(`bar-${tag}`, top, product(s.den, look, `${tag}d`))
}

/** The whole equation as a tree, the equals sign's id is "eq". */
export function eqnNode(e: Eqn, look: EqnLook = {}): ENode {
  return row([sideNode(e.L, look, "L"), op("eq", "="), sideNode(e.R, look, "R"), ...(look.tail ?? [])])
}

/** A copy of a factor with new ids, for the other side or a new move. */
export function clone(f: Fac, tag: string): Fac {
  return { ...f, id: `${tag}.${f.id}`, parts: f.parts?.map(p => ({ ...p, id: `${tag}.${p.id}` })) }
}

/** Multiply both sides by `f` (it goes in front). */
export function mulBoth(e: Eqn, f: Fac, tag: string): Eqn {
  return {
    L: { num: [clone(f, `${tag}L`), ...e.L.num], den: [...e.L.den] },
    R: { num: [clone(f, `${tag}R`), ...e.R.num], den: [...e.R.den] },
  }
}

/** Multiply one side only (the balance tips). */
export function mulOne(e: Eqn, f: Fac, tag: string, side: "L" | "R"): Eqn {
  const s = e[side]
  const n = { num: [clone(f, `${tag}${side}`), ...s.num], den: [...s.den] }
  return side === "L" ? { L: n, R: e.R } : { L: e.L, R: n }
}

/** Divide both sides by `f` (it goes underneath). */
export function divBoth(e: Eqn, f: Fac, tag: string): Eqn {
  return {
    L: { num: [...e.L.num], den: [...e.L.den, clone(f, `${tag}L`)] },
    R: { num: [...e.R.num], den: [...e.R.den, clone(f, `${tag}R`)] },
  }
}

/** Factors on top and underneath that are the same thing, in pairs. */
export function cancelPairs(s: Side): [Fac, Fac][] {
  const out: [Fac, Fac][] = []
  const used = new Set<string>()
  for (const n of s.num) {
    const d = s.den.find(q => q.key === n.key && !used.has(q.id))
    if (d) { out.push([n, d]); used.add(d.id) }
  }
  return out
}

/** Every pair that cancels, on either side, as a list of factor ids. */
export function allCancels(e: Eqn): string[] {
  return [...cancelPairs(e.L), ...cancelPairs(e.R)].flat().map(f => f.id)
}

export function removeFacs(e: Eqn, ids: Set<string>): Eqn {
  const f = (s: Side): Side => ({ num: s.num.filter(x => !ids.has(x.id)), den: s.den.filter(x => !ids.has(x.id)) })
  return { L: f(e.L), R: f(e.R) }
}

export const swapSides = (e: Eqn): Eqn => ({ L: e.R, R: e.L })

/** The ids of every piece a factor draws (itself, or its parts). */
export function pieceIds(f: Fac): string[] {
  return f.parts ? f.parts.map(p => p.id) : [f.id]
}

/** Find a factor anywhere in the equation by id. */
export function findFac(e: Eqn, id: string): { f: Fac; side: "L" | "R"; where: "num" | "den" } | null {
  for (const side of ["L", "R"] as const) for (const where of ["num", "den"] as const) {
    const f = e[side][where].find(x => x.id === id || x.parts?.some(p => p.id === id))
    if (f) return { f, side, where }
  }
  return null
}
