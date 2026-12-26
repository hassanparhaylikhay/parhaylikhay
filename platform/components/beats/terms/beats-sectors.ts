/**
 * Arcs and sectors (5.3, lesson 2 of 2), one small idea per beat, on the
 * terms board. Rebuilt 9 Dec 2026 after review: each step lights one thing
 * and says one thing, working is written line by line, there is no bar, and
 * no number changes under a drag.
 *
 * The student turns a radius to make a sector, makes a quarter (90 out of
 * 360) and a sixth (60°); the arc is that fraction of the circumference (six
 * copies of the arc go round) and the sector that fraction of the area (six
 * copies of the sector fill the circle); the rest is the major sector. Then
 * three past-paper questions in small typed steps: 4024/13/M/J/25 Q20 (the
 * band between two 60° sectors), 4024/11/O/N/24 Q15 (a sector from its arc:
 * the circumference, then r by moving 2π across) and 4024/12/M/J/25 Q23 (an
 * angle from its arc, then a major sector's area).
 *
 * Colours: the sector blue, the arc yellow, the angle pink, the major sector
 * orange (a fourth colour, only once three are in use), an unknown radius
 * orange, lengths and the way round the circle chalk.
 */

import type { Vec } from "../geometry"
import { applyParts } from "../chapter"
import { atom, row, op, frac } from "../equation"
import { type Scene, type ArcEl, type Shade, type FreeLab, type Seg, BLUE, ORANGE, PINK, YELLOW, CHALK, RAD, DEG, later, say, startCross, crossDone } from "./scene"
import { type Beat, look, watch, board, ask, glide, over } from "./kit"

const SEC = BLUE, ARC = YELLOW, ANG = PINK, MAJ = ORANGE
const at = (r: number, deg: number, o: Vec = [0, 0]): Vec => [o[0] + r * Math.cos(deg * RAD), o[1] + r * Math.sin(deg * RAD)]
const TH = "\\theta"
/** θ/360 as a fraction, θ (or the angle) in the angle's colour. */
const over360 = (id: string, top = TH) => frac(id, atom(`${id}t`, top, { col: ANG }), atom(`${id}n`, "360"))
const fr = (id: string, a: string, b: string, col?: string) => frac(id, atom(`${id}t`, a, col ? { col } : {}), atom(`${id}n`, b))
/** A piece of the working, pulsing while the board says it. */
const lit = (S: Scene, k: number) => (S.vals.k ?? 0) === k

// ── the circle and its sector ────────────────────────────────────────────

const SR = 3

/** What a sector board shows: which parts, their words, what pulses. */
interface Look {
  ang?: string
  /** the angle mark drawn so far (0 to 1) */
  angE?: number
  arc?: boolean
  arcE?: number
  major?: boolean
  majAng?: string
  /** a word written in the sector (or in the major sector) */
  word?: string
  majWord?: string
  /** the way round the circle traced so far (0 to 1), and its label */
  round?: number
  roundLab?: string
  /** the whole circle shaded faintly, its area written in it */
  disc?: number
  discLab?: string
  rLab?: boolean
  /** what pulses or glows: "sec", "ang", "arc", "maj", "mang", "round", "r", "disc" */
  lit?: string[]
  /** more drawn over it (copies going round, a turn swept, quarters) */
  more?: (S: Scene, t: number) => void
}

/** The sector's angle as drawn now (B is turned by a finger or glides round). */
const angOf = (S: Scene) => {
  const B = S.pts.B?.D
  if (!B) return 60
  const t = ((Math.atan2(B[1], B[0]) * DEG) % 360 + 360) % 360
  return t < 0.5 ? 0.5 : t
}

/** Draws the circle, the radii OA and OB, and the parts a beat asks for, for a sector of angle t. */
function paint(S: Scene, t: number, o: Look) {
  const L = new Set(o.lit ?? [])
  const shades: Shade[] = []
  if (o.disc) shades.push({ id: "disc", kind: "ring", c: "O", r1: 0, r2: SR, a1: 0, a2: 360, col: SEC, op: 0.12 * o.disc, pulse: L.has("disc") })
  shades.push({ id: "sec", kind: "ring", c: "O", r1: 0, r2: SR, a1: 0, a2: t, col: SEC, op: 0.26, pulse: L.has("sec") })
  // orange fills go brown on the dark board: a faint one, its edge carries the colour
  if (o.major) shades.push({ id: "maj", kind: "ring", c: "O", r1: 0, r2: SR, a1: t, a2: 360, col: MAJ, op: 0.035, pulse: L.has("maj") })
  S.shades = shades
  const arcs: ArcEl[] = [{ id: "rim", c: "O", r: SR, a1: 0, a2: 360, col: CHALK, w: 2.4 }]
  if (o.round) arcs.push({ id: "round", c: "O", r: SR, a1: t, a2: t + Math.max(0.5, (360 - t) * o.round), col: CHALK, w: 4.2, glow: L.has("round") })
  if (o.major) arcs.push({ id: "marc", c: "O", r: SR, a1: t, a2: 360, col: MAJ, w: 3.6, glow: L.has("maj") })
  if (o.arc) arcs.push({ id: "arc", c: "O", r: SR, a1: 0, a2: Math.max(0.5, t * (o.arcE ?? 1)), col: ARC, w: 4.6, glow: L.has("arc") })
  if (o.ang !== undefined) arcs.push({ id: "ang", c: "O", r: 0.62, a1: 0, a2: Math.max(0.5, t * (o.angE ?? 1)), col: ANG, w: 2.4, glow: L.has("ang") })
  if (o.majAng !== undefined) arcs.push({ id: "mang", c: "O", r: 0.9, a1: t, a2: 360, col: ANG, w: 2, dash: true, glow: L.has("mang") })
  S.arcs = arcs
  S.segs = [{ id: "oa", a: "O", b: "A", col: CHALK, w: L.has("r") ? 3.4 : 2.4, glow: L.has("r") }, { id: "ob", a: "O", b: "B", col: CHALK }]
  const labs: FreeLab[] = []
  if (o.ang !== undefined && (o.angE ?? 1) >= 1) labs.push({ key: "ang", at: at(1.12, t / 2), tex: o.ang, col: ANG, pulse: L.has("ang") })
  if (o.majAng !== undefined) labs.push({ key: "mang", at: at(1.45, t + (360 - t) / 2), tex: o.majAng, col: ANG, pulse: L.has("mang") })
  if (o.word) labs.push({ key: "word", at: at(SR * 0.66, t / 2), tex: o.word, col: CHALK, size: 18 })
  if (o.majWord) labs.push({ key: "mword", at: at(SR * 0.6, t + (360 - t) / 2), tex: o.majWord, col: CHALK, size: 18 })
  if (o.arc && (o.arcE ?? 1) >= 1 && o.word === undefined) labs.push({ key: "arcw", at: at(SR, t / 2), tex: "\\text{arc}", col: ARC, dx: 30 * Math.cos((t / 2) * RAD), dy: -24 * Math.sin((t / 2) * RAD), pulse: L.has("arc") })
  if (o.roundLab) labs.push({ key: "round", at: at(SR, 235), tex: o.roundLab, col: CHALK, dx: -30, dy: 26, pulse: L.has("round") })
  if (o.discLab) labs.push({ key: "disc", at: at(1.7, 235), tex: o.discLab, col: SEC, pulse: L.has("disc") })
  if (o.rLab) labs.push({ key: "r", at: at(SR * 0.55, 0), tex: "r", col: CHALK, dy: 16, pulse: L.has("r") })
  S.freeLabs = labs
  o.more?.(S, t)
}

/** A board round the circle, with O, A and B. */
function circleBoard(S: Scene) {
  board(S, [-SR - 1.5, -SR - 1.2, SR + 1.5, SR + 1.2])
  if (!S.pts.O) S.pts.O = { p: [0, 0], D: [0, 0] }
  S.pts.O.p = [0, 0]
  S.pts.A = { p: [SR, 0], D: [SR, 0] }
  S.names = { O: "O", A: "A", B: "B" }
  S.nameFrom = { O: at(1, 45), A: [0, 0], B: [0, 0] }
  S.dots = [{ pt: "O", r: 4 }]
}

/**
 * A sector of angle `th` with what `o` asks for. B goes round the circle to
 * `th` from wherever it was (never straight across), and everything is drawn
 * from where B is drawn, so the slice follows it.
 */
export function sectorBoard(S: Scene, th: number, o: Look | ((S: Scene) => Look) = {}) {
  circleBoard(S)
  const was = S.pts.B ? angOf(S) : th
  if (!S.pts.B) S.pts.B = { p: at(SR, th), D: at(SR, th) }
  if (Math.abs(was - th) > 0.5) glide(S, 1.0, e => ({ B: at(SR, was + (th - was) * e) }), 0)
  else S.pts.B = { p: at(SR, th), D: at(SR, th) }
  S.tick = S2 => paint(S2, angOf(S2), typeof o === "function" ? o(S2) : o)
  paint(S, angOf(S), typeof o === "function" ? o(S) : o)
}

/** Lines out from O, drawn dashed (the circle cut into quarters or sixths), each growing in turn from `t0`. */
function cuts(S: Scene, angles: number[], t0: number, per = 0.45) {
  for (const [i, a] of angles.entries()) {
    const e = Math.min(1, Math.max(0, (S.time - t0 - i * per) / 0.5))
    if (e <= 0) continue
    S.pts[`cut${i}`] = { p: at(SR * e, a), D: at(SR * e, a) }
    S.segs.push({ id: `cut${i}`, a: "O", b: `cut${i}`, col: CHALK, w: 1.4, dash: true })
  }
}

/**
 * Copies of the arc (or of the sector) turning round from it one at a time,
 * each counted, until `n` go all the way round. From `t0`; the original is
 * counted 1 first. Drawn over a board by its `more`.
 */
export function goRound(S: Scene, kind: "arc" | "sec", a0: number, th: number, n: number, t0: number, r = SR, per = 0.85) {
  const count = (k: number, a: number): FreeLab => {
    const m = a + th / 2
    // (an arc's number goes just inside it: outside is where the arc's own name or length is written)
    return kind === "arc"
      ? { key: `xn${k}`, at: at(r, m), tex: String(k + 1), col: ARC, dx: -24 * Math.cos(m * RAD), dy: 24 * Math.sin(m * RAD), size: 20 }
      : { key: `xn${k}`, at: at(r * 0.62, m), tex: String(k + 1), col: CHALK, size: 20 }
  }
  const labs: FreeLab[] = []
  if (S.time >= t0) labs.push(count(0, a0))
  for (let k = 1; k < n; k++) {
    const u = (S.time - t0 - 0.6 - (k - 1) * per) / (per * 0.8)
    if (u <= 0) break
    const e = Math.min(1, u), ee = e * e * (3 - 2 * e)
    const a = a0 + th * (k - 1) + th * ee
    if (kind === "arc") S.arcs.push({ id: `cp${k}`, c: "O", r, a1: a, a2: a + th, col: ARC, w: 4.6 })
    else {
      S.shades.push({ id: `cp${k}`, kind: "ring", c: "O", r1: 0, r2: r, a1: a, a2: a + th, col: SEC, op: k % 2 ? 0.16 : 0.24 })
      S.pts[`cpe${k}`] = { p: at(r, a + th), D: at(r, a + th) }
      S.segs.push({ id: `cpe${k}`, a: "O", b: `cpe${k}`, col: CHALK, w: 1.2 })
    }
    if (e >= 1) labs.push(count(k, a0 + th * k))
  }
  S.freeLabs = [...S.freeLabs.filter(f => !f.key.startsWith("xn")), ...labs]
}

// ── 4024/13/M/J/25 Q20: two 60° sectors, radii 6 and 9 ────────────────────

const Q20 = { a1: 110, a2: 170 }
interface Q20Look {
  lit?: string[]
  ab?: boolean
  cd?: boolean
  ac?: boolean
  bd?: boolean
  /** the whole circle the arc is part of, dashed (radius 6 or 9), drawn round so far */
  whole?: 6 | 9
  wholeE?: number
  wholeLab?: string
  big?: number
  small?: number
  band?: number
  radii?: number
}
/** The figure's points and letters, once, as a beat opens. */
function q20Frame(S: Scene) {
  board(S, [-10.4, -1.6, 2.4, 10])
  S.pts.O = { p: [0, 0], D: [0, 0] }
  for (const [n, r, a] of [["A", 6, Q20.a2], ["B", 6, Q20.a1], ["C", 9, Q20.a2], ["D", 9, Q20.a1]] as const) S.pts[n] = { p: at(r, a), D: at(r, a) }
  S.names = { O: "O", A: "A", B: "B", C: "C", D: "D" }
  // (A and B beside their lines, on the outside, not on them)
  S.nameFrom = { A: at(1, Q20.a2 - 90, at(6, Q20.a2)), B: at(1, Q20.a1 + 90, at(6, Q20.a1)), C: [0, 0], D: [0, 0], O: at(3, 140) }
}
/** What the figure shows (it only draws: safe every frame, and in a Show me how step). */
function q20Paint(S: Scene, o: Q20Look = {}) {
  const L = new Set(o.lit ?? [])
  const room = o.whole ?? 0
  // the view grows to hold a whole circle when one is drawn
  S.frame = { x0: Math.min(-10.4, -room - 1.4), y0: Math.min(-1.6, -room - 1.4), x1: Math.max(2.4, room + 1.4), y1: Math.max(10, room + 1.4) }
  S.shades = [{ id: "band", kind: "ring", c: "O", r1: 6, r2: 9, a1: Q20.a1, a2: Q20.a2, col: CHALK, op: 0.14 * (o.band ?? 1) }]
  if (o.big) S.shades.push({ id: "big", kind: "ring", c: "O", r1: 0, r2: 9, a1: Q20.a1, a2: Q20.a2, col: SEC, op: 0.24 * o.big, pulse: L.has("big") })
  if (o.small) S.shades.push({ id: "small", kind: "ring", c: "O", r1: 0, r2: 6, a1: Q20.a1, a2: Q20.a2, col: PINK, op: 0.2 * o.small, pulse: L.has("small") })
  const rad = (id: string, b: string): Seg => ({ id, a: "O", b, col: CHALK, w: L.has(id) ? 3.6 : 2.4, glow: L.has(id) })
  S.segs = [rad("oc", "C"), rad("od", "D")]
  if (L.has("ob")) S.segs.push({ id: "ob", a: "O", b: "B", col: CHALK, w: 3.6, glow: true })
  if (L.has("oa")) S.segs.push({ id: "oa", a: "O", b: "A", col: CHALK, w: 3.6, glow: true })
  for (const [id, a, b] of [["ac", "A", "C"], ["bd", "B", "D"]] as const) if (L.has(id)) S.segs.push({ id, a, b, col: SEC, w: 4.2, glow: true })
  const edge = (id: string, r: number): ArcEl => ({ id, c: "O", r, a1: Q20.a1, a2: Q20.a2, col: L.has(id) ? ARC : CHALK, w: L.has(id) ? 4.6 : 2.4, glow: L.has(id) })
  S.arcs = [edge("ab", 6), edge("cd", 9), { id: "ang", c: "O", r: 1.4, a1: Q20.a1, a2: Q20.a2, col: ANG, w: 2.2, glow: L.has("ang") }]
  if (o.whole) S.arcs.unshift({ id: "whole", c: "O", r: o.whole, a1: Q20.a2, a2: Q20.a2 + Math.max(0.5, 300 * (o.wholeE ?? 1)), col: CHALK, w: 2, dash: true })
  const r = o.radii ?? 2
  S.freeLabs = [{ key: "ang", at: at(2.1, 140), tex: "60^\\circ", col: ANG, pulse: L.has("ang") }]
  if (r >= 1) S.freeLabs.push({ key: "ob", at: at(3, Q20.a1), tex: "6", col: CHALK, dx: 14, dy: 4, pulse: L.has("ob") || L.has("oa") })
  if (r >= 2) S.freeLabs.push({ key: "oc", at: at(4.5, Q20.a2), tex: "9", col: CHALK, dy: 18, pulse: L.has("oc") })
  if (o.ac) S.freeLabs.push({ key: "ac", at: at(7.5, Q20.a2), tex: "3", col: SEC, dy: 18, pulse: L.has("ac") })
  if (o.bd) S.freeLabs.push({ key: "bd", at: at(7.5, Q20.a1), tex: "3", col: SEC, dx: 16, pulse: L.has("bd") })
  if (o.ab) S.freeLabs.push({ key: "abl", at: at(6, 140), tex: "2\\pi", col: ARC, dx: 18, dy: 12, pulse: L.has("ab") })
  if (o.cd) S.freeLabs.push({ key: "cdl", at: at(9, 140), tex: "3\\pi", col: ARC, dx: -22, dy: -14, pulse: L.has("cd") })
  if (o.whole && o.wholeLab) S.freeLabs.push({ key: "whole", at: at(o.whole, 300), tex: o.wholeLab, col: CHALK, dx: 26, dy: 20 })
}
export const q20Board = (S: Scene, o: Q20Look = {}) => { q20Frame(S); q20Paint(S, o) }
/** The figure redrawn every frame from what `o` says now (animations, steps). */
const q20Live = (S: Scene, o: (S: Scene) => Q20Look) => { S.tick = S2 => q20Paint(S2, o(S2)); q20Paint(S, o(S)) }
/** A Show me how step's look (draws only). */
const q20Show = (o: Q20Look) => (S: Scene) => { S.tick = S2 => q20Paint(S2, o); q20Paint(S, o) }

// ── 4024/11/O/N/24 Q15: a 60° sector with an arc of 4π ─────────────────────

interface W24Look { r?: string; round?: number; roundLab?: string; lit?: string[]; more?: (S: Scene) => void }
function w24Frame(S: Scene) {
  board(S, [-5.8, -5.6, 5.8, 5.6])
  S.pts.O = { p: [0, 0], D: [0, 0] }
  S.pts.A = { p: at(4, 60), D: at(4, 60) }
  S.pts.B = { p: at(4, 120), D: at(4, 120) }
  S.dots = [{ pt: "O", r: 4 }]
  S.names = { O: "O" }
  S.nameFrom = { O: [0, 2] }
}
/** What the figure shows, redrawn every frame (it only draws: safe in a Show me how step). */
function w24Look(S: Scene, o: W24Look = {}) {
  const L = new Set(o.lit ?? [])
  S.tick = S2 => {
    S2.shades = [{ id: "sec", kind: "ring", c: "O", r1: 0, r2: 4, a1: 60, a2: 120, col: SEC, op: 0.26, pulse: L.has("sec") }]
    S2.segs = [{ id: "oa", a: "O", b: "A", col: o.r ? MAJ : CHALK, w: o.r ? 3.2 : 2.4, glow: L.has("r") }, { id: "ob", a: "O", b: "B", col: CHALK }]
    S2.arcs = [{ id: "rim", c: "O", r: 4, a1: 120, a2: 420, col: CHALK, w: 1.4, dash: true }]
    if (o.round) S2.arcs.push({ id: "round", c: "O", r: 4, a1: 120, a2: 120 + Math.max(0.5, 300 * o.round), col: CHALK, w: 3.6, glow: L.has("round") })
    S2.arcs.push({ id: "arc", c: "O", r: 4, a1: 60, a2: 120, col: ARC, w: 4.6, glow: L.has("arc") }, { id: "ang", c: "O", r: 0.9, a1: 60, a2: 120, col: ANG, w: 2.2, glow: L.has("ang") })
    const labs: FreeLab[] = [{ key: "arc", at: at(4, 90), tex: "4\\pi\\text{ cm}", col: ARC, dy: -20, pulse: L.has("arc") }, { key: "ang", at: at(1.5, 90), tex: "60^\\circ", col: ANG, pulse: L.has("ang") }]
    if (o.r) labs.push({ key: "r", at: at(2, 60), tex: o.r, col: MAJ, dx: 16, pulse: L.has("r") })
    if (o.roundLab) labs.push({ key: "C", at: at(4, 270), tex: o.roundLab, col: CHALK, dy: 20, pulse: L.has("round") })
    S2.freeLabs = labs
    o.more?.(S2)
  }
  S.tick(S)
}
export const w24Board = (S: Scene, o: W24Look = {}) => { w24Frame(S); w24Look(S, o) }

// ── 4024/12/M/J/25 Q23: minor sector OAB (radius 9), major sector OCD (radius 6) ──

const Q23 = { b: -45, a: 55 }
interface Q23Look { lit?: string[]; ang?: string; major?: string; full?: boolean | string; fullE?: number; minor?: number; majorFill?: number }
function q23Frame(S: Scene) {
  board(S, [-7.6, -8.4, 11, 9.2])
  S.pts.O = { p: [0, 0], D: [0, 0] }
  for (const [n, r, a] of [["A", 9, Q23.a], ["B", 9, Q23.b], ["C", 6, Q23.a], ["D", 6, Q23.b]] as const) S.pts[n] = { p: at(r, a), D: at(r, a) }
  S.names = { O: "O", A: "A", B: "B", C: "C", D: "D" }
  S.nameFrom = { A: [0, 0], B: [0, 0], C: at(8, 5), D: at(8, 5), O: [0, 3] }
}
/** What the figure shows (it only draws: safe every frame, and in a Show me how step). */
function q23Paint(S: Scene, o: Q23Look = {}) {
  const L = new Set(o.lit ?? [])
  S.frame = o.full ? { x0: -10.6, y0: -10.4, x1: 11.2, y1: 10.4 } : { x0: -7.6, y0: -8.4, x1: 11, y1: 9.2 }
  S.shades = [
    { id: "min", kind: "ring", c: "O", r1: 0, r2: 9, a1: Q23.b, a2: Q23.a, col: SEC, op: 0.14 * (o.minor ?? 1), pulse: L.has("min") },
    { id: "maj", kind: "ring", c: "O", r1: 0, r2: 6, a1: Q23.a, a2: Q23.b + 360, col: MAJ, op: 0.035 * (o.majorFill ?? 1), pulse: L.has("maj") },
  ]
  S.segs = [{ id: "oa", a: "O", b: "A", col: CHALK, w: L.has("oa") ? 3.6 : 2.4, glow: L.has("oa") }, { id: "ob", a: "O", b: "B", col: CHALK }]
  if (L.has("oc")) S.segs.push({ id: "oc", a: "O", b: "C", col: CHALK, w: 3.6, glow: true })
  S.arcs = [
    { id: "ab", c: "O", r: 9, a1: Q23.b, a2: Q23.a, col: L.has("ab") ? ARC : CHALK, w: L.has("ab") ? 4.6 : 2.4, glow: L.has("ab") },
    { id: "cd", c: "O", r: 6, a1: Q23.a, a2: Q23.b + 360, col: L.has("maj") ? MAJ : CHALK, w: L.has("maj") ? 4 : 2.4, glow: L.has("maj") },
  ]
  S.freeLabs = [
    { key: "oc", at: at(3, Q23.a), tex: "6", col: CHALK, dx: -14, dy: -6, pulse: L.has("oc") },
    // OA's 9 on the side away from C's letter
    { key: "oa", at: at(7.5, Q23.a), tex: "9", col: CHALK, dx: 16, dy: 8, pulse: L.has("oa") },
  ]
  if (L.has("ab") || o.ang || o.full) S.freeLabs.push({ key: "ab", at: at(9, 5), tex: "5\\pi", col: ARC, dx: 26, pulse: L.has("ab") })
  if (o.ang) { S.arcs.push({ id: "ang", c: "O", r: 1.3, a1: Q23.b, a2: Q23.a, col: ANG, w: 2.2, glow: L.has("ang") }); S.freeLabs.push({ key: "ang", at: at(2.2, 5), tex: o.ang, col: ANG, pulse: L.has("ang") }) }
  if (o.major) { S.arcs.push({ id: "mang", c: "O", r: 1.1, a1: Q23.a, a2: Q23.b + 360, col: ANG, w: 2, dash: true, glow: L.has("mang") }); S.freeLabs.push({ key: "mang", at: at(2.5, 200), tex: o.major, col: ANG, pulse: L.has("mang") }) }
  // the rest of the radius-9 circle, dashed: arc AB is part of all the way round
  if (o.full) S.arcs.push({ id: "full", c: "O", r: 9, a1: Q23.a, a2: Q23.a + Math.max(0.5, 260 * (o.fullE ?? 1)), col: CHALK, w: 2, dash: true, glow: L.has("full") })
  if (typeof o.full === "string") S.freeLabs.push({ key: "full", at: at(9, 200), tex: o.full, col: CHALK, dx: -30, pulse: L.has("full") })
}
const q23Board = (S: Scene, o: Q23Look = {}) => { q23Frame(S); q23Paint(S, o) }
const q23Show = (o: Q23Look) => (S: Scene) => { S.tick = S2 => q23Paint(S2, o); q23Paint(S, o) }

/** A board's parts over time: `fn(e)` with e from 0 to 1 (eased), after a pause. */
const grow = (S: Scene, dur: number, fn: (S: Scene, e: number) => void, wait = 0.4) => over(S, dur, fn, wait)
/** Steps of a watching beat, at these seconds: S.vals.k becomes 1, 2, 3 ... */
const steps = (S: Scene, ...secs: number[]) => secs.forEach((t, i) => later(S, t, S2 => { S2.vals.k = i + 1 }))

// ── the lesson ───────────────────────────────────────────────────────────

const PART_1: Beat[] = [
  {
    id: "circle",
    say: "This circle has centre $O$.",
    enter: S => {
      circleBoard(S)
      S.dots = []
      S.names = {}
      delete S.pts.B
      grow(S, 1.6, (S2, e) => { S2.arcs = [{ id: "rim", c: "O", r: SR, a1: 90, a2: 90 + Math.max(0.5, 360 * e), col: CHALK, w: 2.4 }] }, 0.3)
      later(S, 2.1, S2 => { S2.dots = [{ pt: "O", r: 4 }]; S2.names = { O: "O" } })
      look(S)
    },
    cta: "", ctaAfter: 3.0,
  },
  {
    id: "radius",
    say: "$OA$ is a radius.",
    enter: S => {
      circleBoard(S)
      delete S.pts.B
      S.names = { O: "O" }
      S.arcs = [{ id: "rim", c: "O", r: SR, a1: 0, a2: 360, col: CHALK, w: 2.4 }]
      S.pts.A = { p: [0, 0], D: [0, 0] }
      S.segs = [{ id: "oa", a: "O", b: "A", col: CHALK, w: 2.4 }]
      glide(S, 1.2, e => ({ A: [SR * e, 0] }), 0.4, S2 => { S2.names = { O: "O", A: "A" } })
      look(S)
    },
    cta: "", ctaAfter: 2.6,
  },
  {
    id: "turn",
    say: "Here is a second radius, $OB$. Drag $B$ round the circle.",
    enter: S => {
      circleBoard(S)
      if (!S.pts.B) S.pts.B = { p: at(SR, 40), D: at(SR, 40) }
      S.handles = [{ id: "B", kind: "turn", pivot: "O", pts: ["B"], grab: "B" }]
      // the slice between the radii follows B; nothing else changes while it moves
      S.tick = S2 => paint(S2, angOf(S2), {})
      paint(S, angOf(S), {})
      look(S)
    },
    done: S => S.moved > 40, free: true, minPlay: 3,
  },
  watch("sector", "The slice between two radii is a *sector*.", S => { sectorBoard(S, 60, { word: "\\text{sector}", lit: ["sec"] }); look(S) }, 2.8),
  {
    id: "theta",
    say: "The angle at $O$ is the sector's angle, $\\theta$.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ ang: TH, angE: S2.vals.angE ?? 0 }))
      grow(S, 1.0, (S2, e) => { S2.vals.angE = e }, 0.5)
      look(S)
    },
    cta: "", ctaAfter: 2.8,
  },
]

const PART_2: Beat[] = [
  {
    id: "quarter",
    say: "Drag $B$ until the sector is a quarter of the circle.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({
        ang: S2.locked.has("B") ? "90^\\circ" : undefined,
        more: S3 => { if (S3.vals.qT !== undefined) cuts(S3, [180, 270], S3.vals.qT) },
      }))
      S.handles = [{ id: "B", kind: "turn", pivot: "O", pts: ["B"], grab: "B", snaps: [90], lock: true }]
      const base = S.tick!
      S.tick = S2 => {
        // it clicks in at 90°: the circle splits into four
        if (S2.locked.has("B") && S2.vals.qT === undefined) { S2.vals.qT = S2.time + 0.3; S2.note = null }
        // let go somewhere else: a calm word on what a quarter looks like
        if (S2.drag) S2.vals.held = 1
        else if (S2.vals.held && !S2.locked.has("B")) { S2.vals.held = 0; say(S2, "A quarter has a square corner at $O$.", "calm", 3.2) }
        base(S2)
      }
      look(S)
    },
    done: S => S.locked.has("B"), advanceAfter: 2800,
  },
  {
    id: "turn360",
    say: "A whole turn round $O$ is $360^\\circ$.",
    enter: S => {
      sectorBoard(S, 90, () => ({
        ang: "90^\\circ",
        more: S3 => {
          cuts(S3, [180, 270], -9)
          const e = S3.vals.sweep ?? 0
          if (e > 0) S3.arcs.push({ id: "sweep", c: "O", r: 1.55, a1: 0, a2: Math.max(0.5, 360 * e), col: ANG, w: 2, dash: true })
          if (e >= 1) S3.freeLabs.push({ key: "s360", at: at(2.1, 225), tex: "360^\\circ", col: ANG })
        },
      }))
      grow(S, 2.2, (S2, e) => { S2.vals.sweep = e }, 0.5)
      look(S)
    },
    cta: "", ctaAfter: 3.6,
  },
  watch("is90", "This sector's angle is $90^\\circ$.", S => {
    sectorBoard(S, 90, { ang: "90^\\circ", lit: ["ang"], more: S2 => cuts(S2, [180, 270], -9) })
    look(S)
  }, 2.4),
  watch("frac90", "$90$ out of $360$ is $\\tfrac{90}{360}$.", S => {
    sectorBoard(S, 90, { ang: "90^\\circ", more: S2 => cuts(S2, [180, 270], -9) })
    S.eqFn = () => over360("f", "90")
    look(S, ["eq"])
  }, 2.6),
  {
    id: "quarter-is",
    say: "$\\tfrac{90}{360} = \\tfrac{1}{4}$. A quarter, as we made.",
    enter: S => {
      sectorBoard(S, 90, { ang: "90^\\circ", more: S2 => {
        cuts(S2, [180, 270], -9)
        // the four quarters light one at a time
        const k = Math.floor((S2.time - S2.beatStart - 1.6) / 0.75)
        if (k >= 0 && k < 4) S2.shades.push({ id: "qlit", kind: "ring", c: "O", r1: 0, r2: SR, a1: 90 * k, a2: 90 * k + 90, col: CHALK, op: 0.16 })
        if (k >= 0) for (let j = 0; j < Math.min(4, k + 1); j++) S2.freeLabs.push({ key: `xq${j}`, at: at(SR * 0.6, 90 * j + 45), tex: String(j + 1), col: CHALK, size: 18 })
      } })
      steps(S, 0.6)
      S.eqFn = S2 => row([over360("f", "90"), ...(lit(S2, 1) ? [op("e", "="), fr("q", "1", "4")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.0,
  },
  ask("sixth", "A sixth of a whole turn. What angle is that?", S => {
    sectorBoard(S, 90, S2 => ({
      ang: S2.vals.sixT !== undefined ? "60^\\circ" : S2.vals.gl ? undefined : "90^\\circ",
      more: S3 => {
        if (S3.vals.sixT === undefined) { S3.arcs.push({ id: "sweep", c: "O", r: 1.55, a1: 0, a2: 360, col: ANG, w: 2, dash: true, glow: !!S3.vals.l360 }); S3.freeLabs.push({ key: "s360", at: at(2.1, 225), tex: "360^\\circ", col: ANG, pulse: !!S3.vals.l360 }) }
        else cuts(S3, [120, 180, 240, 300], S3.vals.sixT, 0.4)
      },
    }))
  }, {
    lead: "\\text{angle}", leadCol: ANG, unit: "deg", answer: 60,
    slips: [{ v: 6, say: "That's how many parts. Share the $360^\\circ$ into $6$." }, { v: 90, say: "That's a quarter. A sixth is smaller." }],
    walk: [
      { say: "A whole turn is $360^\\circ$.", show: S => { S.vals.l360 = 1 } },
      { say: "Share it into $6$ equal parts.", tex: "360 \\div 6", show: S => { S.vals.l360 = 1 } },
    ],
    // B turns back to 60°, then the circle is cut into six, one cut at a time
    then: S => { S.vals.gl = 1; glide(S, 1.1, e => ({ B: at(SR, 90 - 30 * e) }), 0.3, S2 => { S2.vals.gl = 0; S2.vals.sixT = S2.time + 0.2 }) },
    wait: 5200,
  }),
  {
    id: "rule",
    say: "So a sector with angle $\\theta$ is $\\tfrac{\\theta}{360}$ of the circle.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ ang: TH, lit: lit(S2, 0) ? ["ang"] : [] }))
      steps(S, 1.4)
      S.eqFn = S2 => (lit(S2, 1) ? row([atom("s", "\\text{Sector}", { col: SEC }), op("e", "="), over360("f"), atom("w", "\\text{ of the circle}")]) : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.6,
  },
]

const ARC_RULE = (S: Scene) => row([atom("a", "\\text{Arc}", { col: ARC, pulse: lit(S, 3) }), op("e", "="), frac("f", atom("ft", TH, { col: ANG, pulse: lit(S, 1) }), atom("fn", "360")), op("x", "\\times"), atom("c", "2\\pi r", { pulse: lit(S, 2) })])

const PART_3: Beat[] = [
  {
    id: "arc",
    say: "The curved edge of a sector is an *arc*.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ arc: true, arcE: S2.vals.arcE ?? 0 }))
      grow(S, 1.1, (S2, e) => { S2.vals.arcE = e }, 0.5)
      look(S)
    },
    cta: "", ctaAfter: 2.8,
  },
  {
    id: "circum",
    say: "All the way round the circle is the circumference.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ arc: true, round: S2.vals.rnd ?? 0 }))
      grow(S, 1.8, (S2, e) => { S2.vals.rnd = e }, 0.5)
      look(S)
    },
    cta: "", ctaAfter: 3.0,
  },
  watch("c-2pir", "The circumference is $2\\pi r$.", S => { sectorBoard(S, 60, { arc: true, round: 1, roundLab: "2\\pi r", rLab: true, lit: ["round", "r"] }); look(S) }, 2.6),
  {
    id: "six-arcs",
    say: "Six arcs like this go all the way round.",
    enter: S => {
      sectorBoard(S, 60, { arc: true, round: 1, roundLab: "2\\pi r", more: S2 => goRound(S2, "arc", 0, 60, 6, S2.beatStart + 0.8) })
      look(S)
    },
    cta: "", ctaAfter: 6.4,
  },
  {
    id: "arc-sixth",
    say: "So this arc is $\\tfrac{1}{6}$ of $2\\pi r$.",
    enter: S => {
      sectorBoard(S, 60, { arc: true, round: 1, roundLab: "2\\pi r", lit: ["arc"] })
      S.eqFn = () => row([atom("a", "\\text{Arc}", { col: ARC }), op("e", "="), fr("f", "1", "6"), op("x", "\\times"), atom("c", "2\\pi r")])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 2.8,
  },
  {
    id: "arc-rule",
    say: "For any angle, the arc is $\\tfrac{\\theta}{360}$ of $2\\pi r$.",
    enter: S => {
      // each part of the rule lights with its part on the circle: the angle, the way round, the arc
      sectorBoard(S, 60, S2 => ({ arc: true, ang: TH, round: 1, roundLab: "2\\pi r", lit: lit(S2, 1) ? ["ang"] : lit(S2, 2) ? ["round"] : lit(S2, 3) ? ["arc"] : [] }))
      steps(S, 1.0, 2.4, 3.8, 5.2)
      S.eqFn = ARC_RULE
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 5.4,
  },
]

const AREA_RULE = (S: Scene, upto = 3) => row([
  atom("aa", "\\text{Area}", { col: SEC }), op("ae", "="),
  ...(upto >= 2 ? [over360("af")] : []),
  ...(upto >= 3 ? [op("ax", "\\times"), atom("ac", "\\pi r^2", { pulse: lit(S, 9) })] : []),
])

const PART_4: Beat[] = [
  {
    id: "area-circle",
    say: "The whole circle's area is $\\pi r^2$.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ disc: S2.vals.dE ?? 0, discLab: (S2.vals.dE ?? 0) >= 1 ? "\\pi r^2" : undefined, rLab: true }))
      grow(S, 1.2, (S2, e) => { S2.vals.dE = e }, 0.5)
      look(S)
    },
    cta: "", ctaAfter: 2.8,
  },
  {
    id: "six-sectors",
    say: "Six sectors like ours fill the circle.",
    enter: S => {
      sectorBoard(S, 60, { more: S2 => goRound(S2, "sec", 0, 60, 6, S2.beatStart + 0.8) })
      look(S)
    },
    cta: "", ctaAfter: 6.4,
  },
  {
    id: "area-rule",
    say: "So sector area $= \\tfrac{\\theta}{360} \\times \\pi r^2$.",
    enter: S => {
      sectorBoard(S, 60, { ang: TH, disc: 1, discLab: "\\pi r^2" })
      steps(S, 0.3, 1.3, 2.3)
      S.eqFn = S2 => ((S2.vals.k ?? 0) >= 1 ? AREA_RULE(S2, S2.vals.k) : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.4,
  },
  {
    id: "same-frac",
    say: "Same fraction. The arc uses $2\\pi r$, the area uses $\\pi r^2$.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ arc: true, ang: TH, round: 1, roundLab: "2\\pi r", disc: 1, discLab: "\\pi r^2", lit: lit(S2, 1) ? ["round"] : lit(S2, 2) ? ["disc"] : [] }))
      steps(S, 1.0, 2.6)
      S.eqFn = S2 => frac("stk",
        row([atom("a", "\\text{Arc}", { col: ARC }), op("e", "="), over360("f"), op("x", "\\times"), atom("c", "2\\pi r", { pulse: lit(S2, 1) })]),
        row([atom("aa", "\\text{Area}", { col: SEC }), op("ae", "="), over360("af"), op("ax", "\\times"), atom("ac", "\\pi r^2", { pulse: lit(S2, 2) })]),
        "rgba(0,0,0,0)")
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.0,
  },
]

const PART_5: Beat[] = [
  watch("minor", "Our sector is the *minor sector*, the smaller slice.", S => { sectorBoard(S, 60, { ang: "60^\\circ", word: "\\text{minor}", lit: ["sec"] }); look(S) }, 2.8),
  {
    id: "major",
    say: "The rest of the circle is the *major sector*.",
    enter: S => {
      sectorBoard(S, 60, S2 => ({ ang: "60^\\circ", word: "\\text{minor}", major: (S2.vals.k ?? 0) >= 1, majWord: (S2.vals.k ?? 0) >= 1 ? "\\text{major}" : undefined, lit: ["maj"] }))
      steps(S, 0.6)
      look(S)
    },
    cta: "", ctaAfter: 3.0,
  },
  {
    id: "two-angles",
    say: "The two angles at $O$ make $360^\\circ$.",
    enter: S => {
      sectorBoard(S, 60, { ang: "60^\\circ", major: true, majAng: "?", lit: ["ang", "mang"] })
      S.eqFn = () => row([atom("a", "60^\\circ", { col: ANG }), op("p", "+"), atom("q", "?", { col: ANG }), op("e", "="), atom("t", "360^\\circ")])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 2.8,
  },
  ask("major-angle", "What is the major sector's angle?", S => sectorBoard(S, 60, S2 => ({ ang: "60^\\circ", major: true, majAng: "?", lit: S2.vals.lw === 1 ? ["ang", "mang"] : S2.vals.lw === 2 ? ["ang"] : [] })), {
    lead: "\\text{angle}", leadCol: ANG, unit: "deg", answer: 300,
    slips: [{ v: 120, say: "That's $180 - 60$. A whole turn is $360^\\circ$." }, { v: 60, say: "That's the minor sector. The major one is the rest of the turn." }],
    walk: [
      { say: "The two angles make a whole turn, $360^\\circ$.", show: S => { S.vals.lw = 1 } },
      { say: "Take away the $60^\\circ$.", tex: "360 - 60", show: S => { S.vals.lw = 2 } },
    ],
    then: S => { const t = S.tick!; S.tick = S2 => { t(S2); S2.freeLabs = S2.freeLabs.map(f => (f.key === "mang" ? { ...f, tex: "300^\\circ" } : f)) } },
  }),
]

// 4024/13/M/J/25 Q20
const PART_6: Beat[] = [
  watch("q20", "$OAB$ and $OCD$ are sectors with angle $60^\\circ$.", S => { q20Board(S, { radii: 0, lit: ["ang"] }); look(S) }, 2.8),
  {
    id: "q20-r",
    say: "$OB = 6$ cm and $OC = 9$ cm.",
    enter: S => {
      steps(S, 0.5, 1.7)
      q20Frame(S)
      q20Live(S, S2 => ({ radii: Math.min(2, S2.vals.k ?? 0), lit: lit(S2, 1) ? ["ob"] : lit(S2, 2) ? ["oc"] : [] }))
      look(S)
    },
    cta: "", ctaAfter: 3.0,
  },
  {
    id: "q20-round",
    say: "Arc $AB$ is on the circle with radius $6$.",
    enter: S => {
      q20Frame(S)
      q20Live(S, S2 => ({ lit: ["ab", "ob"], whole: 6, wholeE: S2.vals.wE ?? 0 }))
      grow(S, 1.6, (S2, e) => { S2.vals.wE = e }, 0.6)
      look(S)
    },
    cta: "", ctaAfter: 3.0,
  },
  ask("q20-c6", "All the way round that circle is $2\\pi \\times 6$. What is that?", S => q20Board(S, { lit: ["ob"], whole: 6 }), {
    lead: "C", unit: "cm", answer: 12 * Math.PI, shown: "12\\pi", typed: "12p", piForm: true,
    slips: [{ v: 6 * Math.PI, say: "That's $\\pi \\times 6$. The circumference is $2 \\times \\pi \\times 6$." }, { v: 36 * Math.PI, say: "That's $\\pi r^2$, an area. All the way round is $2\\pi r$." }],
    walk: [
      { say: "All the way round is $2\\pi r$.", show: q20Show({ lit: [], whole: 6 }) },
      { say: "Here $r$ is $6$.", tex: "2 \\times \\pi \\times 6", show: q20Show({ lit: ["ob"], whole: 6 }) },
    ],
  }),
  watch("q20-frac", "The angle is $60^\\circ$, so the arc is $\\tfrac{60}{360}$ of it.", S => {
    q20Board(S, { lit: ["ang"], whole: 6, wholeLab: "12\\pi" })
    S.eqFn = () => over360("f", "60")
    look(S, ["eq"])
  }, 2.8),
  {
    id: "q20-sixth",
    say: "$\\tfrac{60}{360}$ simplifies to $\\tfrac{1}{6}$.",
    enter: S => {
      q20Board(S, { whole: 6, wholeLab: "12\\pi" })
      steps(S, 1.0)
      S.eqFn = S2 => row([over360("f", "60"), ...(lit(S2, 1) ? [op("e", "="), fr("s", "1", "6")] : [])])
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 2.8,
  },
  ask("q20-ab", "So arc $AB = \\tfrac{1}{6} \\times 12\\pi$. What is it?", S => q20Board(S, { lit: ["ab"], whole: 6, wholeLab: "12\\pi" }), {
    lead: "AB", leadCol: ARC, unit: "cm", answer: 2 * Math.PI, shown: "2\\pi", typed: "2p", piForm: true,
    above: () => row([fr("s", "1", "6"), op("x", "\\times"), atom("t", "12\\pi")]),
    slips: [{ v: 12 * Math.PI, say: "That's all the way round. The arc is one sixth of it." }, { v: 72 * Math.PI, say: "That's six times as much. Share $12\\pi$ into $6$." }],
    walk: [{ say: "Share $12\\pi$ into $6$ equal parts.", tex: "12\\pi \\div 6" }],
  }),
  ask("q20-cd", "Now find arc $CD$. Its radius is $9$.", S => q20Board(S, { lit: ["cd"], ab: true }), {
    lead: "CD", leadCol: ARC, unit: "cm", answer: 3 * Math.PI, shown: "3\\pi", typed: "3p", piForm: true,
    slips: [{ v: 18 * Math.PI, say: "That's the whole circumference. Take $\\tfrac{60}{360}$ of it." }, { v: 2 * Math.PI, say: "That's arc $AB$. $CD$ has radius $9$." }],
    walk: [
      { say: "Arc $CD$ is on the circle with radius $OC = 9$.", show: q20Show({ lit: ["cd", "oc"], ab: true, whole: 9 }) },
      { say: "All the way round that circle is $2\\pi \\times 9$.", tex: "2\\pi \\times 9 = 18\\pi", show: q20Show({ lit: [], ab: true, whole: 9, wholeLab: "18\\pi" }) },
      { say: "The angle is still $60^\\circ$, so the arc is $\\tfrac{1}{6}$ of it.", tex: "\\tfrac{1}{6} \\times 18\\pi", show: q20Show({ lit: ["ang"], ab: true, whole: 9, wholeLab: "18\\pi" }) },
      { say: "Share $18\\pi$ into $6$ equal parts.", tex: "18\\pi \\div 6", show: q20Show({ lit: ["cd"], ab: true, whole: 9, wholeLab: "18\\pi" }) },
    ],
  }),
  ask("q20-ac", "How long is $AC$?", S => q20Board(S, { lit: ["ac"], ab: true, cd: true }), {
    lead: "AC", leadCol: SEC, unit: "cm", answer: 3,
    slips: [{ v: 9, say: "That's $OC$. $AC$ is what is left after $OA$." }, { v: 15, say: "Take $OA$ away from $OC$." }],
    walk: [
      { say: "$OC$ is $9$.", show: q20Show({ lit: ["oc"], ab: true, cd: true }) },
      { say: "$OA$ is $6$, the same as $OB$.", show: q20Show({ lit: ["oa"], ab: true, cd: true }) },
      { say: "$AC$ is the part left over.", tex: "9 - 6", show: q20Show({ lit: ["ac"], ab: true, cd: true }) },
    ],
  }),
  {
    id: "q20-perim",
    say: "The perimeter of the shaded shape is $a\\pi + b$.",
    enter: S => {
      // its four edges, lit one at a time
      steps(S, 0.6, 1.5, 2.4, 3.3, 4.4)
      const order = ["ab", "ac", "cd", "bd"]
      q20Frame(S)
      q20Live(S, S2 => { const k = S2.vals.k ?? 0; return { ab: true, cd: true, ac: true, bd: k >= 4, lit: k >= 1 && k <= 4 ? [order[k - 1]] : k >= 5 ? order : [] } })
      look(S)
    },
    cta: "", ctaAfter: 4.8,
  },
  ask("q20-a", "The two arcs make the $a\\pi$. What is $a$?", S => q20Board(S, { lit: ["ab", "cd"], ab: true, cd: true, ac: true, bd: true }), {
    lead: "a", answer: 5,
    slips: [{ v: 6, say: "That's $2 \\times 3$. Add the arcs: $2\\pi + 3\\pi$." }, { v: 2, say: "That's one arc. Add both." }],
    walk: [
      { say: "Arc $AB$ is $2\\pi$.", show: q20Show({ lit: ["ab"], ab: true, cd: true, ac: true, bd: true }) },
      { say: "Arc $CD$ is $3\\pi$.", show: q20Show({ lit: ["cd"], ab: true, cd: true, ac: true, bd: true }) },
      { say: "Together they make $2\\pi + 3\\pi$. How many lots of $\\pi$ is that?", tex: "2\\pi + 3\\pi", show: q20Show({ lit: ["ab", "cd"], ab: true, cd: true, ac: true, bd: true }) },
    ],
  }),
  ask("q20-b", "The straight sides make the $b$. What is $b$?", S => q20Board(S, { lit: ["ac", "bd"], ab: true, cd: true, ac: true, bd: true }), {
    lead: "b", answer: 6,
    slips: [{ v: 3, say: "There are two straight sides, $AC$ and $BD$." }],
    walk: [
      { say: "$AC$ is $3$.", show: q20Show({ lit: ["ac"], ab: true, cd: true, ac: true, bd: true }) },
      { say: "$BD$ is $3$ too. Add them.", tex: "3 + 3", show: q20Show({ lit: ["bd"], ab: true, cd: true, ac: true, bd: true }) },
    ],
  }),
  {
    id: "q20-big",
    say: "The shaded area starts as the big sector.",
    enter: S => {
      q20Frame(S)
      q20Live(S, S2 => ({ big: S2.vals.bE ?? 0, band: 1 - (S2.vals.bE ?? 0), lit: ["big"] }))
      grow(S, 1.0, (S2, e) => { S2.vals.bE = e }, 0.5)
      look(S)
    },
    cta: "", ctaAfter: 2.8,
  },
  {
    id: "q20-take",
    say: "Take away the small sector.",
    enter: S => {
      // the small one shows, then goes: the band is what is left
      q20Frame(S)
      S.tick = S2 => {
        const s = S2.vals.sE ?? 0, g = S2.vals.gE ?? 0
        q20Paint(S2, { big: 1 - g, small: s * (1 - g), band: g })
        if (g > 0 && g < 1) S2.shades.push({ id: "bandin", kind: "ring", c: "O", r1: 6, r2: 9, a1: Q20.a1, a2: Q20.a2, col: SEC, op: 0.24 * (1 - g) })
      }
      S.tick(S)
      grow(S, 0.8, (S2, e) => { S2.vals.sE = e }, 0.5)
      later(S, 2.2, S2 => grow(S2, 1.4, (S3, e) => { S3.vals.gE = e }, 0))
      look(S)
    },
    cta: "", ctaAfter: 4.4,
  },
  ask("q20-bigA", "What is the area of the big sector, radius $9$?", S => q20Board(S, { big: 1, band: 0, lit: ["oc"] }), {
    lead: "\\text{Area}", leadCol: SEC, unit: "cm2", answer: 13.5 * Math.PI, shown: "13.5\\pi", typed: "13.5p", piForm: true,
    above: () => row([over360("w", "60"), op("x1", "\\times"), atom("p", "\\pi"), op("x2", "\\times"), atom("r", "9^2")]),
    slips: [{ v: 81 * Math.PI, say: "That's the whole circle. Take $\\tfrac{1}{6}$ of it." }, { v: 3 * Math.PI, say: "That's the arc, $\\tfrac{1}{6} \\times 2\\pi \\times 9$. The area uses $\\pi r^2$." }],
    walk: [
      { say: "The whole circle is $\\pi \\times 9^2 = 81\\pi$.", tex: "\\pi \\times 81 = 81\\pi", show: q20Show({ big: 1, band: 0, lit: ["oc"], whole: 9, wholeLab: "81\\pi" }) },
      { say: "The sector is $\\tfrac{60}{360} = \\tfrac{1}{6}$ of it.", tex: "\\tfrac{1}{6} \\times 81\\pi", show: q20Show({ big: 1, band: 0, lit: ["big", "ang"], whole: 9 }) },
    ],
  }),
  ask("q20-smallA", "What is the area of the small sector, radius $6$?", S => q20Board(S, { small: 1, band: 0.6, lit: ["ob"] }), {
    lead: "\\text{Area}", leadCol: PINK, unit: "cm2", answer: 6 * Math.PI, shown: "6\\pi", typed: "6p", piForm: true,
    above: () => row([over360("w", "60"), op("x1", "\\times"), atom("p", "\\pi"), op("x2", "\\times"), atom("r", "6^2")]),
    slips: [{ v: 36 * Math.PI, say: "That's the whole circle. Take $\\tfrac{1}{6}$ of it." }, { v: 2 * Math.PI, say: "That's the arc. The area uses $\\pi r^2$." }],
    walk: [
      { say: "The whole circle is $\\pi \\times 6^2 = 36\\pi$.", tex: "\\pi \\times 36 = 36\\pi", show: q20Show({ small: 1, band: 0.6, lit: ["ob"], whole: 6, wholeLab: "36\\pi" }) },
      { say: "The sector is $\\tfrac{1}{6}$ of it.", tex: "\\tfrac{1}{6} \\times 36\\pi", show: q20Show({ small: 1, band: 0.6, lit: ["small", "ang"], whole: 6 }) },
    ],
  }),
  ask("q20-area", "So the shaded area is $13.5\\pi - 6\\pi$. What is it?", S => q20Board(S, { band: 1.6 }), {
    lead: "\\text{Area}", unit: "cm2", answer: 7.5 * Math.PI, shown: "7.5\\pi", typed: "7.5p", piForm: true,
    slips: [{ v: 19.5 * Math.PI, say: "That adds them. Take the small one away." }],
    walk: [{ say: "Take $6$ lots of $\\pi$ from $13.5$ lots of $\\pi$.", tex: "13.5 - 6" }],
  }),
]

// 4024/11/O/N/24 Q15
const W24_EQ = () => row([atom("t2", "2"), atom("pi", "\\pi"), atom("r", "r", { col: MAJ }), op("eq", "="), atom("n24", "24\\pi")])
const PART_7: Beat[] = [
  watch("w24", "A sector has angle $60^\\circ$ and arc $4\\pi$ cm. We want its area.", S => { w24Board(S); look(S) }, 3.0),
  {
    id: "w24-six",
    say: "We need the radius first. Six arcs like this go all the way round.",
    enter: S => {
      w24Board(S, { more: S2 => {
        // copies of the 4π arc going round a circle of radius 4, counted
        goRound(S2, "arc", 60, 60, 6, S2.beatStart + 1.0, 4)
      } })
      look(S)
    },
    cta: "", ctaAfter: 6.6,
  },
  ask("w24-c", "So the circumference is $6 \\times 4\\pi$. What is it?", S => w24Board(S, { round: 1 }), {
    lead: "C", unit: "cm", answer: 24 * Math.PI, shown: "24\\pi", typed: "24p", piForm: true,
    slips: [{ v: (4 * Math.PI) / 6, say: "The arc is one sixth. The whole circle is six times as long." }, { v: 10 * Math.PI, say: "That's $6 + 4$. Six lots of $4\\pi$." }],
    walk: [
      { say: "This arc is $4\\pi$.", show: S => w24Look(S, { round: 1, lit: ["arc"] }) },
      { say: "Six lots of $4\\pi$ go all the way round.", tex: "6 \\times 4\\pi", show: S => w24Look(S, { round: 1, lit: ["round"] }) },
    ],
  }),
  {
    id: "w24-eq",
    say: "The circumference is $2\\pi r$, so $2\\pi r = 24\\pi$.",
    enter: S => {
      w24Board(S, { r: "r", round: 1, roundLab: "24\\pi\\text{ cm}", lit: ["round"] })
      steps(S, 0.4)
      S.eqFn = S2 => (lit(S2, 1) ? W24_EQ() : null)
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 2.8,
  },
  {
    id: "w24-cross",
    say: "Move the $2\\pi$ across. What does it become?",
    enter: S => {
      w24Board(S, { r: "r", round: 1, roundLab: "24\\pi\\text{ cm}" })
      startCross(S, {
        ids: ["t2", "pi"], label: "2\\pi", from: "left",
        options: ["$\\div\\,2\\pi$", "$-\\,2\\pi$", "$\\times\\,2\\pi$"], answer: 0,
        notes: { 1: "$2\\pi$ multiplies $r$. Moving across, it does the opposite: it divides.", 2: "Moving across does the opposite. $2\\pi$ was multiplying." },
        before: st => row([atom("t2", "2", { grab: st.grab.has("t2"), pulse: st.pulse.has("t2") }), atom("pi", "\\pi", { grab: st.grab.has("pi"), pulse: st.pulse.has("pi") }), atom("r", "r", { col: MAJ }), op("eq", "="), atom("n24", "24\\pi")]),
        after: () => row([atom("r", "r", { col: MAJ }), op("eq", "="), frac("f", atom("n24", "24\\pi"), row([atom("t2", "2"), atom("pi", "\\pi")]))]),
      })
      look(S, ["eq", "chips"])
    },
    done: S => crossDone(S),
    advanceAfter: 1400,
  },
  {
    id: "w24-cancel",
    say: "The $\\pi$s cancel.",
    enter: S => {
      w24Board(S, { r: "r", round: 1, roundLab: "24\\pi\\text{ cm}" })
      // the two πs are struck out, then they go: r = 24 ÷ 2
      steps(S, 0.8, 2.4)
      S.eqFn = S2 => {
        const k = S2.vals.k ?? 0
        const strike = k >= 1 ? S2.beatStart + 0.8 : undefined
        return k < 2
          ? row([atom("r", "r", { col: MAJ }), op("eq", "="), frac("f", row([atom("n24", "24"), atom("pn", "\\pi", { strike })]), row([atom("t2", "2"), atom("pi", "\\pi", { strike })]))])
          : row([atom("r", "r", { col: MAJ }), op("eq", "="), frac("f", atom("n24", "24"), atom("t2", "2"))])
      }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 3.6,
  },
  ask("w24-r", "What is $r$?", S => w24Board(S, { r: "r", round: 1, roundLab: "24\\pi\\text{ cm}" }), {
    lead: "r", leadCol: MAJ, unit: "cm", answer: 12,
    above: () => row([atom("r0", "r", { col: MAJ }), op("e0", "="), frac("f0", atom("n0", "24"), atom("d0", "2"))]),
    slips: [{ v: 24, say: "That's $2r$. Divide by the $2$." }, { v: 48, say: "Divide by $2$, don't multiply." }],
    walk: [{ say: "$24$ shared into $2$.", tex: "24 \\div 2" }],
    then: S => { const t = S.tick!; S.tick = S2 => { t(S2); S2.freeLabs = S2.freeLabs.map(f => (f.key === "r" ? { ...f, tex: "12" } : f)) } },
  }),
  ask("w24-area", "Now find the area of the sector.", S => w24Board(S, { r: "12", lit: ["sec"] }), {
    lead: "\\text{Area}", leadCol: SEC, unit: "cm2", answer: 24 * Math.PI, shown: "24\\pi", typed: "24p", piForm: true,
    above: () => row([fr("s", "1", "6"), op("x1", "\\times"), atom("p", "\\pi"), op("x2", "\\times"), atom("r", "12^2", { col: MAJ })]),
    slips: [
      { v: 144 * Math.PI, say: "That's the whole circle. Take $\\tfrac{1}{6}$ of it." },
      { v: 4 * Math.PI, say: "That's the arc. The area is $\\tfrac{60}{360} \\times \\pi r^2$." },
    ],
    walk: [
      { say: "The radius is the $12$ you found.", show: S => w24Look(S, { r: "12", lit: ["r"] }) },
      { say: "The whole circle is $\\pi \\times 12^2 = 144\\pi$.", tex: "\\pi \\times 144 = 144\\pi", show: S => w24Look(S, { r: "12", round: 1, roundLab: "144\\pi" }) },
      { say: "The sector is $\\tfrac{1}{6}$ of it.", tex: "\\tfrac{1}{6} \\times 144\\pi", show: S => w24Look(S, { r: "12", lit: ["sec", "ang"] }) },
    ],
  }),
]

// 4024/12/M/J/25 Q23
const PART_8: Beat[] = [
  watch("q23-a", "$OAB$ is a minor sector with $OA = 9$ cm.", S => { q23Board(S, { lit: ["min", "oa"], majorFill: 0.4 }); look(S) }, 2.8),
  watch("q23-b", "$OCD$ is a major sector with $OC = 6$ cm.", S => { q23Board(S, { lit: ["maj", "oc"], minor: 0.5 }); look(S) }, 2.8),
  watch("q23-arc", "Arc $AB$ is $5\\pi$. It tells us the angle at $O$.", S => { q23Board(S, { lit: ["ab"], ang: "?" }); look(S) }, 3.0),
  ask("q23-full", "What is the whole circumference, radius $9$?", S => q23Board(S, { lit: ["ab"], ang: "?", full: true }), {
    lead: "C", unit: "cm", answer: 18 * Math.PI, shown: "18\\pi", typed: "18p", piForm: true,
    slips: [{ v: 9 * Math.PI, say: "That's $\\pi r$. The circumference is $2\\pi r$." }, { v: 81 * Math.PI, say: "That's the area. The circumference is $2\\pi r$." }],
    walk: [
      { say: "All the way round is $2\\pi r$.", show: q23Show({ lit: ["full"], ang: "?", full: true }) },
      { say: "Here $r$ is $OA = 9$.", tex: "2 \\times \\pi \\times 9", show: q23Show({ lit: ["oa"], ang: "?", full: true }) },
    ],
  }),
  {
    id: "q23-frac",
    say: "$5\\pi$ out of $18\\pi$ is $\\tfrac{5}{18}$ of the way round.",
    enter: S => {
      q23Board(S, { lit: ["ab"], ang: "?", full: "18\\pi" })
      steps(S, 1.4, 3.0)
      S.eqFn = S2 => {
        const k = S2.vals.k ?? 0
        const strike = k >= 1 ? S2.beatStart + 1.4 : undefined
        return k < 2
          ? frac("f", row([atom("n5", "5", { col: ARC }), atom("pn", "\\pi", { col: ARC, strike })]), row([atom("n18", "18"), atom("pd", "\\pi", { strike })]))
          : frac("f", atom("n5", "5", { col: ARC }), atom("n18", "18"))
      }
      look(S, ["eq"])
    },
    cta: "", ctaAfter: 4.2,
  },
  ask("q23-angle", "So angle $AOB$ is $\\tfrac{5}{18}$ of $360^\\circ$. What is it?", S => q23Board(S, { lit: ["ang"], ang: "?", full: "18\\pi" }), {
    lead: "\\angle AOB", leadCol: ANG, unit: "deg", answer: 100,
    above: () => row([fr("s", "5", "18"), op("x", "\\times"), atom("t", "360")]),
    slips: [{ v: 260, say: "That's the angle the other way round. $AOB$ is the small one." }, { v: 50, say: "It's $\\tfrac{5}{18}$ of the full turn, $360^\\circ$." }],
    walk: [
      { say: "One eighteenth of $360^\\circ$ is $20^\\circ$.", tex: "360 \\div 18 = 20" },
      { say: "Five of them make the angle.", tex: "5 \\times 20" },
    ],
    then: S => q23Show({ lit: ["ang"], ang: "100^\\circ", full: "18\\pi" })(S),
  }),
  ask("q23-major", "What is the angle of the major sector $OCD$?", S => q23Board(S, { lit: ["maj"], ang: "100^\\circ", major: "?" }), {
    lead: "\\text{angle}", leadCol: ANG, unit: "deg", answer: 260,
    slips: [{ v: 100, say: "That's the minor angle. The major sector is the rest of the turn." }, { v: 80, say: "A full turn is $360^\\circ$, not $180^\\circ$." }],
    walk: [
      { say: "The two angles at $O$ make a full turn, $360^\\circ$.", show: q23Show({ lit: ["ang", "mang"], ang: "100^\\circ", major: "?" }) },
      { say: "Take the $100^\\circ$ away from $360^\\circ$.", tex: "360 - 100", show: q23Show({ lit: ["ang"], ang: "100^\\circ", major: "?" }) },
    ],
  }),
  ask("q23-area", "Work out the area of the major sector $OCD$, in terms of $\\pi$.", S => q23Board(S, { lit: ["maj"], ang: "100^\\circ", major: "260^\\circ" }), {
    lead: "\\text{Area}", leadCol: MAJ, unit: "cm2", answer: 26 * Math.PI, shown: "26\\pi", typed: "26p", piForm: true,
    slips: [
      { v: 36 * Math.PI, say: "That's the whole circle. Take $\\tfrac{260}{360}$ of it." },
      { v: 10 * Math.PI, say: "That's the minor sector. $OCD$ is the major one, $260^\\circ$." },
      { v: 58.5 * Math.PI, say: "That used radius $9$. $OCD$ has radius $6$." },
    ],
    walk: [
      { say: "Its radius is $OC = 6$.", show: q23Show({ lit: ["oc"], ang: "100^\\circ", major: "260^\\circ" }) },
      { say: "The whole circle is $\\pi \\times 6^2 = 36\\pi$.", tex: "\\pi \\times 36 = 36\\pi", show: q23Show({ lit: ["maj"], ang: "100^\\circ", major: "260^\\circ" }) },
      { say: "The major sector is $\\tfrac{260}{360}$ of it.", tex: "\\tfrac{260}{360} \\times 36\\pi", show: q23Show({ lit: ["mang"], ang: "100^\\circ", major: "260^\\circ" }) },
      { say: "$36\\pi \\div 360 = 0.1\\pi$, and $260$ of those make the area.", tex: "260 \\times 0.1\\pi", show: q23Show({ lit: ["maj"], ang: "100^\\circ", major: "260^\\circ" }) },
    ],
  }),
  {
    id: "end",
    say: "Arc $= \\tfrac{\\theta}{360} \\times 2\\pi r$. Sector area $= \\tfrac{\\theta}{360} \\times \\pi r^2$.",
    enter: S => {
      sectorBoard(S, 60, { arc: true, ang: TH })
      S.eqFn = () => frac("stk",
        row([atom("a", "\\text{Arc}", { col: ARC }), op("e", "="), over360("f"), op("x", "\\times"), atom("c", "2\\pi r")]),
        row([atom("aa", "\\text{Area}", { col: SEC }), op("ae", "="), over360("af"), op("ax", "\\times"), atom("ac", "\\pi r^2")]),
        "rgba(0,0,0,0)")
      look(S, ["eq"])
    },
    cta: "Finish", ctaAfter: 3, close: true,
  },
]

export const BEATS: Beat[] = [...PART_1, ...PART_2, ...PART_3, ...PART_4, ...PART_5, ...PART_6, ...PART_7, ...PART_8]

applyParts(BEATS, [
  ["circle", "Sectors"],
  ["quarter", "What fraction of the circle"],
  ["arc", "Arc length"],
  ["area-circle", "Sector area"],
  ["minor", "Minor and major"],
  ["q20", "Two sectors"],
  ["w24", "Working backwards"],
  ["q23-a", "Finding the angle"],
])
