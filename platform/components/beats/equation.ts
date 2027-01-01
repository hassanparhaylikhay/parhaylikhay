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
import { along, clearWay, lineOf, lineShifts, passBehind } from "./eqways"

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
  /** the flight in from `from` goes straight there, not curving round */
  straight?: boolean
  /** part of a line being typed: it is drawn where it belongs at once, and rides on the line's outline (id "box") when that moves */
  live?: boolean
  /** its line was sent back at this time: it sways once with its outline */
  sway?: number
  /** a teacher's tick, drawn by pen from this time (the tex only keeps its room) */
  tick?: number
  /** fainter than it is, by this much (a part of a line that the next key takes the place of) */
  dim?: number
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
  /** a wrong line that stays to be mended: it dims less, so its cursor is easy to see */
  keep?: boolean
  /** smaller, and raised by this much of the line's size: a box in an index's place */
  scale?: number
  raise?: number
  /** only an outline, round a whole line being written: the line's own pieces are drawn over it */
  frame?: boolean
}

export interface ERow { k: "row"; items: ENode[]; /** em between plain pieces (default 0.17) */ gap?: number; /** at least this wide, in em: what follows a number that changes under a finger keeps its place */ least?: number }
export interface EFrac { k: "frac"; id: string; num: ENode; den: ENode; col?: string; /** the two lines start at the same place (lines of working in columns), not centred */ left?: boolean }
/** Brackets round a piece, drawn to fit it: as tall as what is inside, with it in their middle. */
export interface EParen { k: "paren"; id: string; child: ENode; col?: string }
/** One line of working: what is left of its equals sign, the sign, what is right of it; an outline while it is being written, a tick once it is right. */
export interface ELine {
  l: ENode | null; eq: ENode; r: ENode | null; frame?: EBox; tick?: ENode
  /** only a letter is on its left: with no room for it in the column, it starts at the block's left edge */
  loose?: boolean
}
/** Lines of working one under another with their equals signs in one column, as on paper. The first line is where the block hangs from, so a new line never moves the ones over it. */
export interface ELines { k: "lines"; rows: ELine[]; /** the least room either side of the equals signs, in em */ half: number; /** the most width the block may take: past it the equals signs leave the middle */ maxW: number; /** nothing is left of the equals signs: each line goes on from the one above */ lead?: boolean }
export type ENode = EAtom | EBox | ERow | EFrac | EParen | ELines

export const atom = (id: string, tex: string, more: Partial<EAtom> = {}): EAtom => ({ k: "a", id, tex, ...more })
export const op = (id: string, tex: string, more: Partial<EAtom> = {}): EAtom => ({ k: "a", id, tex, op: true, ...more })
export const row = (items: ENode[], gap?: number, least?: number): ERow => ({ k: "row", items, gap, least })
export const frac = (id: string, num: ENode, den: ENode, col?: string, left?: boolean): EFrac => ({ k: "frac", id, num, den, col, left })
export const paren = (id: string, child: ENode, col?: string): EParen => ({ k: "paren", id, child, col })
export const lines = (rows: ELine[], half: number, maxW: number, lead?: boolean): ELines => ({ k: "lines", rows, half, maxW, lead })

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
.pl-cl,.pl-cr{position:relative}
.pl-cl::before,.pl-cr::after{content:"";position:absolute;top:.03em;bottom:.03em;width:2px;border-radius:1px;background:#ff4670;animation:plCaret 1s steps(1) infinite}
.pl-eq-atom .sizing .pl-cl::before,.pl-eq-atom .sizing .pl-cr::after{top:.1em;bottom:.06em}
.pl-cl::before{left:-2px}
.pl-cr::after{right:-3px}
.pl-in{position:relative;border-radius:2px;background:rgba(255,70,112,.16)}
.pl-in::after{content:"";position:absolute;left:50%;margin-left:-1px;top:.16em;bottom:.16em;width:2px;border-radius:1px;background:#ff4670;animation:plCaret 1s steps(1) infinite}
.pl-gap{border-radius:3px;background:rgba(255,70,112,.34);animation:plGap 1.4s ease-in-out infinite}
@keyframes plGap{50%{background:rgba(255,70,112,.14)}}
@keyframes plCaret{50%{opacity:0}}
[data-typing="0"] .pl-cl::before,[data-typing="0"] .pl-cr::after,[data-typing="0"] .pl-in::after{display:none}
[data-typing="0"] .pl-in{background:none}
@media (prefers-reduced-motion:reduce){.pl-eq-bloom,.pl-eq-ring{animation-duration:1ms}}
`
  document.head.appendChild(s)
}

interface Metric { w: number; base: number; h: number; /** its ink: how far it reaches over its baseline, and under it */ up: number; down: number }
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
  if (typeof document === "undefined") return { w: tex.length * size * 0.5, base: size * 0.8, h: size, up: size * 0.7, down: 0 }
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
  // (KaTeX writes how high each part of the line stands, and how far it hangs under, in em, on a strut beside it)
  let up = 0, down = 0
  for (const s of el.querySelectorAll<HTMLElement>(".strut")) {
    const tall = parseFloat(s.style.height) || 0, under = -(parseFloat(s.style.verticalAlign) || 0)
    up = Math.max(up, (tall - under) * size)
    down = Math.max(down, under * size)
  }
  const m = { w, base: mark.getBoundingClientRect().top - r.top, h: r.height, up, down }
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
export interface Placed extends Metric { id: string; x: number; y: number; node: EAtom | EBox }
export interface PBar { id: string; x: number; y: number; w: number; col: string; /** the pieces over and under it */ holds: string[] }
/** A pair of brackets: `x` the left edge, `w` the whole width, `top`/`bot` from the baseline, `bw` one bracket's width. */
export interface PParen { id: string; x: number; w: number; top: number; bot: number; bw: number; col: string; /** the pieces inside it */ holds: string[] }
export interface Laid { w: number; asc: number; desc: number; atoms: Placed[]; bars: PBar[]; parens: PParen[] }

const BOX_H = 1.55

/** Just the measurements of a piece. */
const inked = ({ w, base, h, up, down }: Metric): Metric => ({ w, base, h, up, down })

function boxMetric(b: EBox, size: number): Metric & { asc: number } {
  const inner = b.tex ? measure(b.tex, size) : null
  const w = Math.max(2.6 * size, (inner?.w ?? 0) + 0.7 * size)
  // (a fraction stands taller than a line: the box grows round it)
  const h = Math.max(BOX_H * size, inner ? inner.up + inner.down + 0.7 * size : 0)
  // the box sits on the maths axis, a quarter em above the baseline
  const asc = 0.25 * size + h / 2
  return { w, base: asc, h, up: asc, down: h - asc, asc }
}

function lay(n: ENode, size: number): Laid {
  if (n.k === "a") {
    const s = size * (n.scale ?? 1)
    const m = measure(n.tex, s)
    const r = (n.raise ?? 0) * size
    return { w: m.w, asc: m.base + r, desc: Math.max(0, m.h - m.base - r), atoms: [{ id: n.id, x: 0, y: -r, ...inked(m), node: n }], bars: [], parens: [] }
  }
  if (n.k === "box") {
    const m = boxMetric(n, size * (n.scale ?? 1))
    const r = (n.raise ?? 0) * size
    return { w: m.w, asc: m.asc + r, desc: Math.max(0, m.h - m.asc - r), atoms: [{ id: n.id, x: 0, y: -r, ...inked(m), node: n }], bars: [], parens: [] }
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
    const out: Laid = { w, asc: C.asc + ext, desc: C.desc + ext, atoms: [], bars: [], parens: [{ id: n.id, x: outer, w: w - 2 * outer, top: -(C.asc + ext), bot: C.desc + ext, bw, col: n.col ?? "#e8e6e0", holds: C.atoms.map(a => a.id) }] }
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
    out.w = Math.max(x, (n.least ?? 0) * size)
    return out
  }
  if (n.k === "lines") return layLines(n, size)
  const N = lay(n.num, size), D = lay(n.den, size)
  const w = Math.max(N.w, D.w) + 0.3 * size
  const axis = -0.25 * size
  const nBase = axis - 0.17 * size - N.desc
  const dBase = axis + 0.2 * size + D.asc
  const out: Laid = { w, asc: N.asc - nBase, desc: dBase + D.desc, atoms: [], bars: [{ id: n.id, x: 0, y: axis, w, col: n.col ?? "#e8e6e0", holds: [...N.atoms, ...D.atoms].map(a => a.id) }], parens: [] }
  const nx = n.left ? 0.15 * size : (w - N.w) / 2, dx = n.left ? 0.15 * size : (w - D.w) / 2
  for (const a of N.atoms) out.atoms.push({ ...a, x: a.x + nx, y: a.y + nBase })
  for (const r of N.bars) out.bars.push({ ...r, x: r.x + nx, y: r.y + nBase })
  for (const q of N.parens) out.parens.push({ ...q, x: q.x + nx, top: q.top + nBase, bot: q.bot + nBase })
  for (const a of D.atoms) out.atoms.push({ ...a, x: a.x + dx, y: a.y + dBase })
  for (const r of D.bars) out.bars.push({ ...r, x: r.x + dx, y: r.y + dBase })
  for (const q of D.parens) out.parens.push({ ...q, x: q.x + dx, top: q.top + dBase, bot: q.bot + dBase })
  return out
}

/** From one line of working to the next, in em (more when a fraction needs it). */
const PITCH = 1.8
/** The outline round a line being written reaches this far over and under its baseline, in em. */
const FRAME_UP = 1.02, FRAME_DOWN = 0.53

function layLines(n: ELines, size: number): Laid {
  const out: Laid = { w: 0, asc: 0, desc: 0, atoms: [], bars: [], parens: [] }
  const none: Laid = { w: 0, asc: 0.9 * size, desc: 0.25 * size, atoms: [], bars: [], parens: [] }
  const ls = n.rows.map(q => ({ q, l: q.l ? lay(q.l, size) : none, e: lay(q.eq, size), r: q.r ? lay(q.r, size) : none, t: q.tick ? lay(q.tick, size) : null }))
  // (a line's name stands after its tick)
  const eqW = Math.max(...ls.map(x => x.e.w)), gap = 0.3 * size, pad = 0.5 * size, tickW = Math.max(0.95 * size, ...ls.map(x => (x.t ? x.t.w + 0.18 * size : 0)))
  // (with nothing on the left, the room is all on the right: both halves of it)
  const least = n.half * size * (n.lead ? 2 : 1)
  const mid = eqW + 2 * gap
  let lw = Math.max(n.lead ? 0 : least, ...ls.map(x => x.l.w)), rw = Math.max(least, ...ls.map(x => x.r.w))
  // a side with more in it than its room takes some from the other side's empty room, before everything is made smaller
  const lc = Math.max(0, ...ls.map(x => x.l.w)), rc = Math.max(0, ...ls.map(x => x.r.w)), all = n.maxW - mid - 2 * pad - tickW
  if (lw + rw > all && lc > least) rw = Math.max(1.4 * size, rc, all - lw)
  else if (!n.lead && lw + rw > all && rc > least) lw = Math.max(1.4 * size, lc, all - rw)
  // too wide with every = in one column (a formula under a long left side): a line that starts with its letter alone starts at the left edge
  const out0 = !n.lead && lw + rw + mid + 2 * pad + tickW > n.maxW && ls.some(x => x.q.loose)
  if (out0) {
    const rest = ls.filter(x => !x.q.loose)
    lw = Math.max(least, ...rest.map(x => x.l.w))
    rw = Math.max(least, ...rest.map(x => x.r.w), ...ls.filter(x => x.q.loose).map(x => x.l.w + x.r.w - lw))
  }
  // the equals signs stand in the middle of the block (and the board), until one side needs more than half of it
  let before = tickW + pad + Math.max(lw, rw), w = 2 * before + mid
  if (n.lead) { before = tickW * 0.5 + pad + lw; w = before + mid + rw + pad + tickW } else if (w > n.maxW) {
    w = Math.max(n.maxW, lw + rw + mid + 2 * pad + tickW)
    before = Math.min(Math.max((w - mid) / 2, lw + pad), w - mid - rw - pad - tickW)
  }
  const ex = before + gap
  const put = (P: Laid, x: number, y: number) => {
    for (const a of P.atoms) out.atoms.push({ ...a, x: a.x + x, y: a.y + y })
    for (const r of P.bars) out.bars.push({ ...r, x: r.x + x, y: r.y + y })
    for (const q of P.parens) out.parens.push({ ...q, x: q.x + x, top: q.top + y, bot: q.bot + y })
  }
  let base = 0, under = 0
  ls.forEach((x, i) => {
    const asc = Math.max(x.l.asc, x.e.asc, x.r.asc), desc = Math.max(x.l.desc, x.e.desc, x.r.desc)
    if (i > 0) base += Math.max(PITCH * size * (x.e.asc / Math.max(1, none.asc) < 0.95 ? 0.86 : 1), under + 0.42 * size + asc)
    under = desc
    const up = Math.max(FRAME_UP * size, asc + 0.14 * size), down = Math.max(FRAME_DOWN * size, desc + 0.14 * size)
    if (x.q.frame) out.atoms.push({ id: x.q.frame.id, x: ex - gap - lw - pad, y: base, w: lw + rw + mid + 2 * pad, base: up, h: up + down, up, down, node: x.q.frame })
    const at = out0 && x.q.loose ? ex - lw + x.l.w : ex
    put(x.l, at - gap - x.l.w, base)
    put(x.e, at + (eqW - x.e.w) / 2, base)
    put(x.r, at + eqW + gap, base)
    if (x.t) put(x.t, ex + eqW + gap + rw + pad + 0.18 * size, base)
    if (i === 0) out.asc = x.q.frame ? up : asc
    out.desc = base + (x.q.frame ? down : desc)
  })
  out.w = w
  return out
}

/** How much room a tree takes: width, and height above and below the maths axis. */
export function extent(n: ENode, size: number): { w: number; up: number; down: number } {
  const L = lay(n, size)
  return { w: L.w, up: L.asc - 0.25 * size, down: L.desc + 0.25 * size }
}

// ── the board ────────────────────────────────────────────────────────────

/** A piece as drawn: eased toward where it belongs, or on a timed flight there. */
export interface Drawn extends Metric {
  x: number; y: number; op: number; node: EAtom | EBox
  /** a timed flight: in from a point (curving in over the line), or a slow glide to a new place */
  flight?: { from: Vec; t0: number; dur: number; glide?: boolean; straight?: boolean; hop?: boolean }
  /** where it belonged last frame, to notice it being given a new place */
  tx?: number
  ty?: number
  /** when it bloomed in: a right answer taking the place of its box */
  bloom?: number
  /** new, and waiting since this time for what is passing over its place to go by (eqways.ts) */
  wait?: number
  /** dimmed by this much while it passes behind another */
  veil?: number
}
export interface DBar { x: number; y: number; w: number; op: number; col: string; /** where it belonged last frame */ to?: number[]; /** a timed glide there (x, y, width) */ flight?: Glide; veil?: number }
/** A pair of brackets as drawn (screen): eased toward where they belong. */
export interface DParen { x: number; w: number; top: number; bot: number; bw: number; op: number; col: string; /** where it belonged last frame */ to?: number[]; /** a timed glide there (x, width, top, bottom, thickness) */ flight?: Glide; veil?: number }
/** A slow, timed glide of a bar or a bracket: the numbers it started from. */
interface Glide { from: number[]; t0: number; dur: number }

export interface EqBoard {
  node: ENode | null
  /** the size asked for */
  size: number
  /** the size it is written at now: it grows or shrinks to the one asked for */
  drawn: number
  /** where the middle of the line's maths axis sits on screen */
  cx: number
  cy: number
  /** where that middle was last frame */
  was: Vec | null
  /** it could be seen last frame */
  shown: boolean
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
  /** a name that two pieces of one line share, so that only one of them is drawn: a mistake in the lesson (the tests look for it) */
  twice?: string
  /** until when every move is a slow, timed glide (an algebra step the student should watch) */
  slow: { until: number; dur: number; straight?: boolean; hop?: string[] } | null
}

/**
 * The next changes are slow: every piece given a new place travels there on
 * a timed, eased path, a little to one side so pieces swapping places pass
 * round each other (a fraction turning over). A line that shifts as one goes
 * straight, and its bars and brackets travel with it, on the same clock.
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
  return { node: null, size: 28, drawn: 28, cx: 0, cy: 0, was: null, shown: false, atoms: {}, bars: {}, parens: {}, gone: [], goneTo: {}, goneFade: {}, time: 0, tilt: { v: 0, t: 0 }, stand: { v: 0, t: 0 }, snap: false, slow: null }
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

/** The same line written `f` times as big. */
function zoom(L: Laid, f: number): Laid {
  if (f === 1) return L
  return {
    w: L.w * f, asc: L.asc * f, desc: L.desc * f,
    atoms: L.atoms.map(a => ({ ...a, x: a.x * f, y: a.y * f, w: a.w * f, base: a.base * f, h: a.h * f, up: a.up * f, down: a.down * f })),
    bars: L.bars.map(r => ({ ...r, x: r.x * f, y: r.y * f, w: r.w * f })),
    parens: L.parens.map(q => ({ ...q, x: q.x * f, w: q.w * f, top: q.top * f, bot: q.bot * f, bw: q.bw * f })),
  }
}

/** Everything drawn grows (or shrinks) `f` times about a point, and so do the places it is on its way between. */
function resize(B: EqBoard, [cx, cy]: Vec, f: number) {
  const X = (x: number) => cx + (x - cx) * f, Y = (y: number) => cy + (y - cy) * f
  for (const d of [...Object.values(B.atoms), ...B.gone.map(g => g.d)]) {
    d.x = X(d.x); d.y = Y(d.y); d.w *= f; d.base *= f; d.h *= f; d.up *= f; d.down *= f
    if (d.tx !== undefined) d.tx = X(d.tx)
    if (d.ty !== undefined) d.ty = Y(d.ty)
    // (a piece flying in from the picture still comes from where it was)
    if (d.flight?.glide) d.flight.from = [X(d.flight.from[0]), Y(d.flight.from[1])]
  }
  const bar = ([x, y, w]: number[]) => [X(x), Y(y), w * f]
  for (const d of Object.values(B.bars)) {
    ;[d.x, d.y, d.w] = bar([d.x, d.y, d.w])
    if (d.to) d.to = bar(d.to)
    if (d.flight) d.flight.from = bar(d.flight.from)
  }
  const paren = ([x, w, top, bot, bw]: number[]) => [X(x), w * f, Y(top), Y(bot), bw * f]
  for (const d of Object.values(B.parens)) {
    ;[d.x, d.w, d.top, d.bot, d.bw] = paren([d.x, d.w, d.top, d.bot, d.bw])
    if (d.to) d.to = paren(d.to)
    if (d.flight) d.flight.from = paren(d.flight.from)
  }
}

/**
 * Lay out the current equation and ease every piece toward its place. A
 * line that cannot be `seen` takes a new size at once; one on show grows or
 * shrinks to it, all of it together, so no piece is given a new place by it.
 */
export function eqStep(B: EqBoard, dt: number, seen = true) {
  const k = (f: number) => 1 - Math.pow(1 - f, dt * 60)
  B.time += dt
  // a line that was not on show has nothing on its way: it comes in where it belongs, at its own size
  if (!(seen && B.shown) && !B.snap) { B.atoms = {}; B.bars = {}; B.parens = {}; B.gone = [] }
  B.shown = seen
  const last = B.drawn
  B.drawn = B.snap || !Object.keys(B.atoms).length || Math.abs(B.size - last) < 0.1 ? B.size : last + (B.size - last) * k(0.12)
  if (B.was && B.drawn !== last) resize(B, B.was, B.drawn / last)
  B.was = [B.cx, B.cy]
  const size = B.drawn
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
  const here = new Set<string>()
  // green pieces new this frame: if the answer box leaves as they come, they are its right answer
  const bornGreen: string[] = []
  const seenBars = new Set<string>()
  const seenParens = new Set<string>()
  if (B.node) {
    // (laid out at the size asked for, whose letters are measured once, then written at the size it has now)
    const L = zoom(lay(B.node, B.size), size / B.size)
    const x0 = B.cx - L.w / 2
    const y0 = B.cy + 0.25 * size
    const slow = B.slow && B.time < B.slow.until ? B.slow : null
    if (B.slow && !slow) B.slow = null
    const fp = k(slow ? 0.05 : 0.17)
    // the pieces that go up or down together (a line making room for the next) go straight, as one, with their bars
    const rises = slow ? L.atoms.flatMap(a => { const d = B.atoms[a.id]; const dy = d && d.ty !== undefined ? y0 + a.y - d.ty : 0; return Math.abs(dy) > 1.5 ? [dy] : [] }) : []
    const barRises = slow ? L.bars.flatMap(r => { const to = B.bars[r.id]?.to; const dy = to ? y0 + r.y - to[1] : 0; return Math.abs(dy) > 1.5 ? [dy] : [] }) : []
    const oneWay = rises.every(v => v > 0) || rises.every(v => v < 0)
    // (about the same: a line written smaller or bigger as it goes brings its tops and bottoms a little nearer or further)
    const near = (v: number, dy: number) => Math.abs(v - dy) < 0.3 * size
    const together = (dy: number) => barRises.some(v => near(v, dy)) || (oneWay && rises.length > 1 && rises.filter(v => near(v, dy)).length * 2 >= rises.length)
    // a fraction's bar (or a bracket) travels with something it held before; when all it holds is new, so is the bar
    const had = new Set(Object.keys(B.atoms))
    const came = (ids: string[]) => ids.some(id => had.has(id))
    // (and what is new in a line that goes somewhere as one goes with it)
    const line = lineOf(B.node)
    const carried = slow && !B.snap ? lineShifts(B, L, [x0, y0], line, slow.dur) : null
    /** How far the fraction a new piece belongs to still is from its place: the piece comes in on it. */
    const riding = (id: string): Vec => {
      const r = B.snap ? undefined : L.bars.filter(q => q.col !== "rgba(0,0,0,0)" && q.holds.includes(id) && B.bars[q.id] && came(q.holds)).pop()
      const d = r && B.bars[r.id]
      return r && d ? [d.x + d.w / 2 - (x0 + r.x + r.w / 2), d.y - (y0 + r.y)] : [0, 0]
    }
    /** A bar's or a bracket's numbers, on their way to `to`: timed while moves are slow, else a spring. */
    const glide = (d: DBar | DParen, now: number[], to: number[]): number[] => {
      if (slow && !d.flight && d.to && to.some((v, i) => Math.abs(v - d.to![i]) > 1.5)) d.flight = { from: now, t0: B.time, dur: slow.dur }
      d.to = to
      if (!d.flight) return now.map((v, i) => v + (to[i] - v) * fp)
      const { from, t0, dur } = d.flight, u = Math.min(1, (B.time - t0) / dur), e = u * u * (3 - 2 * u)
      if (u >= 1) d.flight = undefined
      return from.map((v, i) => v + (to[i] - v) * e)
    }
    // how far the outline of the line being typed still is from its place: what is typed in it rides along
    const ride = () => { const f = B.atoms.box; return f?.node.k === "box" && f.node.frame && f.ty !== undefined ? f.y - f.ty : 0 }
    for (const a of L.atoms) {
      if (here.has(a.id)) B.twice = a.id
      here.add(a.id)
      const tx = x0 + a.x, ty = y0 + a.y
      const d = B.atoms[a.id]
      if (a.node.k === "a" && a.node.live) {
        B.atoms[a.id] = { x: tx, y: ty + ride(), ...inked(a), op: 1, node: a.node, tx, ty }
        continue
      }
      if (!d) {
        const from = a.node.k === "a" ? a.node.from : undefined
        const fly = a.node.k === "a" ? a.node.fly : undefined
        if (from && !B.snap) {
          B.atoms[a.id] = { x: from[0] - a.w / 2, y: from[1] - a.h / 2 + a.base, ...inked(a), op: fly ? 1 : 0.35, node: a.node }
          if (fly) B.atoms[a.id].flight = { from: [from[0] - a.w / 2, from[1] - a.h / 2 + a.base], t0: B.time, dur: fly, ...(a.node.k === "a" && a.node.straight ? { glide: true, straight: true } : {}) }
        } else {
          const [ox, oy] = riding(a.id), on = Math.hypot(ox, oy) > 2
          // (while moves are slow, it waits until its place is clear: see clearWay)
          const waits = !!slow && !on && !B.snap
          B.atoms[a.id] = { x: tx + ox, y: ty + (on ? oy : B.snap || waits ? 0 : 0.35 * size), ...inked(a), op: B.snap ? 1 : 0, node: a.node, tx, ty, ...(waits ? { wait: B.time } : {}) }
          if (on && slow) B.atoms[a.id].flight = { from: [tx + ox, ty + oy], t0: B.time, dur: slow.dur, glide: true, straight: true }
        }
        if (!B.snap && a.node.k === "a" && (a.node.col ?? "").toLowerCase() === "#0fee89") bornGreen.push(a.id)
        continue
      }
      if (d.wait !== undefined) {
        Object.assign(d, { node: a.node, x: tx, y: ty, ...inked(a), op: 0, tx, ty })
        continue
      }
      // written differently (4 becomes 4x), a piece keeps its middle where it was: the top of a fraction stays over its bar
      if (a.node.k === "a" && Math.abs(d.w - a.w) > 0.5) {
        const by = (d.w - a.w) / 2
        d.x += by
        if (d.flight) d.flight.from = [d.flight.from[0] + by, d.flight.from[1]]
      }
      // an answer box widens (and grows round a fraction) with what is typed in it, in step with the pieces it pushes along
      const grows = a.node.k === "box" && !a.node.frame && d.node.k === "box" && !B.snap
      const ease = (from: number, to: number) => (grows && Math.abs(to - from) > 0.3 ? from + (to - from) * k(0.17) : to)
      Object.assign(d, { node: a.node, ...inked(a), w: ease(d.w, a.w), h: ease(d.h, a.h), base: ease(d.base, a.base) })
      // the outline of a line being typed widens with it at once; only its way down to the next line is a glide
      if (a.node.k === "box" && a.node.frame) d.x = tx
      // given a new place while moves are slow: a timed glide there
      if (slow && !d.flight && d.tx !== undefined && d.ty !== undefined && Math.hypot(tx - d.tx, ty - d.ty) > 1.5) {
        d.flight = { from: [d.x, d.y], t0: B.time, dur: slow.dur, glide: true, straight: slow.straight || together(ty - d.ty), hop: !!slow.hop?.includes(a.id) }
        if (carried?.(a.id)) d.flight.straight = true
      }
      d.tx = tx; d.ty = ty
      if (d.flight) {
        const u = Math.min(1, (B.time - d.flight.t0) / d.flight.dur)
        ;[d.x, d.y] = along(B, d.flight, [tx, ty], a, u)
        d.op = d.flight.glide ? d.op + (1 - d.op) * k(0.14) : 1
        if (u >= 1) delete d.flight
        continue
      }
      d.x += (tx - d.x) * fp
      d.y += (ty - d.y) * fp
      d.op += (1 - d.op) * k(0.14)
      if (Math.abs(tx - d.x) < 0.05) d.x = tx
      if (Math.abs(ty - d.y) < 0.05) d.y = ty
    }
    if (slow || L.atoms.some(a => B.atoms[a.id].wait !== undefined)) clearWay(B, L, [x0, y0], line, carried)
    passBehind(B, L, [x0, y0], line, k)
    for (const r of L.bars) {
      if (seenBars.has(r.id)) B.twice = r.id
      seenBars.add(r.id)
      const tx = x0 + r.x, ty = y0 + r.y
      let d: DBar | undefined = B.bars[r.id]
      if (d?.to && !came(r.holds) && Math.hypot(tx + r.w / 2 - d.to[0] - d.to[2] / 2, ty - d.to[1]) > 0.6 * size) { B.bars[`${r.id} was ${B.time}`] = d; d = undefined }
      if (!d && r.holds.some(id => B.atoms[id]?.wait !== undefined)) continue
      if (!d) {
        const c = r.holds.length ? carried?.(r.holds[0]) : undefined
        // new in a line that is on its way, it goes along with it; else it grows from its middle
        if (c) B.bars[r.id] = { x: tx + c.v[0], y: ty + c.v[1], w: r.w, op: 0, col: r.col, to: [tx, ty, r.w], flight: { from: [tx + c.out[0], ty + c.out[1], r.w], t0: c.t0, dur: c.dur } }
        else B.bars[r.id] = { x: B.snap ? tx : tx + r.w / 2, y: ty, w: B.snap ? r.w : 0, op: B.snap ? 1 : 0, col: r.col, to: [tx, ty, r.w] }
        continue
      }
      ;[d.x, d.y, d.w] = glide(d, [d.x, d.y, d.w], [tx, ty, r.w])
      d.op += (1 - d.op) * k(0.14)
      d.col = r.col
    }
    for (const q of L.parens) {
      if (seenParens.has(q.id)) B.twice = q.id
      seenParens.add(q.id)
      const tx = x0 + q.x, top = y0 + q.top, bot = y0 + q.bot
      let d: DParen | undefined = B.parens[q.id]
      if (d?.to && !came(q.holds) && Math.hypot(tx + q.w / 2 - d.to[0] - d.to[1] / 2, top - d.to[2]) > 0.6 * size) { B.parens[`${q.id} was ${B.time}`] = d; d = undefined }
      if (!d && q.holds.some(id => B.atoms[id]?.wait !== undefined)) continue
      if (!d) {
        const c = q.holds.length ? carried?.(q.holds[0]) : undefined, [ox, oy] = c?.v ?? [0, 0]
        B.parens[q.id] = { x: tx + ox, w: q.w, top: top + oy, bot: bot + oy, bw: q.bw, op: B.snap ? 1 : 0, col: q.col, to: [tx, q.w, top, bot, q.bw] }
        if (c) B.parens[q.id].flight = { from: [tx + c.out[0], q.w, top + c.out[1], bot + c.out[1], q.bw], t0: c.t0, dur: c.dur }
        continue
      }
      ;[d.x, d.w, d.top, d.bot, d.bw] = glide(d, [d.x, d.w, d.top, d.bot, d.bw], [tx, q.w, top, bot, q.bw])
      d.op += (1 - d.op) * k(0.14)
      d.col = q.col
    }
  }
  const leaving = Object.keys(B.atoms).filter(id => !here.has(id))
  const boxLeft = leaving.some(id => B.atoms[id].node.k === "box")
  for (const id of leaving) {
    // a key pressed in a line being typed changes it at once: nothing of what it was fades under it (nor a second cursor)
    const n = B.atoms[id].node
    if (n.k === "a" && n.live && here.has("box")) { delete B.atoms[id]; continue }
    // a box giving way to its answer goes at once, with what stood beside it (its unit): nothing fades over the answer
    B.gone.push({ d: B.atoms[id], to: B.goneTo[id] ?? null, life: boxLeft && bornGreen.length ? 0.25 : 1 })
    delete B.atoms[id]
  }
  // the right answer takes the box's place: it blooms in where it belongs, with a small pop and a ring
  if (boxLeft) for (const id of bornGreen) { const d = B.atoms[id]; if (d && !d.flight) { d.bloom = B.time; d.y = d.ty ?? d.y; d.op = 0.6; delete d.wait } }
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

/** How much of a piece can be seen: it is coming in, or passing behind another. */
export const eqSeen = (d: Drawn | undefined) => (d ? d.op * (d.veil ?? 1) : 0)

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

/**
 * Where a tap in the answer box puts the cursor: the place in what was typed
 * nearest to it (0 is before the first character). A tap on a sign goes after
 * the sign, so the next key changes it. Null when nothing typed is under it.
 */
export function caretAt(p: Vec): number | null {
  if (typeof document === "undefined") return null
  let best: number | null = null, bd = Infinity
  document.querySelectorAll<HTMLElement>(`.${ATOM_CLASS} [data-c]`).forEach(el => {
    const i = Number(el.dataset.c), r = el.getBoundingClientRect()
    if (!r.width) return
    const dy = p[1] < r.top ? r.top - p[1] : p[1] > r.bottom ? p[1] - r.bottom : 0
    const sign = /^[+\u2212=\u00d7\u00f7]$/.test(el.textContent ?? "")
    for (const [x, at] of [[r.left, i], [r.right, i + 1]] as const) {
      const inside = sign && p[0] >= r.left - 3 && p[0] <= r.right + 3
      const d = Math.hypot(inside ? (at === i ? 60 : 0) : p[0] - x, dy * 1.5)
      if (d < bd) { bd = d; best = at }
    }
  })
  // an empty box: into it
  document.querySelectorAll<HTMLElement>(`.${ATOM_CLASS} [data-h]`).forEach(el => {
    const r = el.getBoundingClientRect(), dx = Math.max(r.left - p[0], 0, p[0] - r.right), dy = Math.max(r.top - p[1], 0, p[1] - r.bottom)
    const d = Math.hypot(dx, dy * 1.5)
    if (r.width && d < bd) { bd = d; best = Number(el.dataset.h) }
  })
  // beside a whole fraction, power or root: before or after all of it (close to its edge, what is at that height comes first)
  document.querySelectorAll<HTMLElement>(`.${ATOM_CLASS} [data-b],.${ATOM_CLASS} [data-e]`).forEach(el => {
    const r = el.getBoundingClientRect(), before = el.dataset.b !== undefined
    if (!r.width) return
    const out = before ? r.left - p[0] : p[0] - r.right, dy = Math.max(r.top - p[1], 0, p[1] - r.bottom)
    if (out < -2) return
    const d = out > 10 ? out * 0.6 : Math.hypot(out, dy * 1.5)
    if (d < bd) { bd = d; best = before ? Number(el.dataset.b) : Number(el.dataset.e) + 1 }
  })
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
