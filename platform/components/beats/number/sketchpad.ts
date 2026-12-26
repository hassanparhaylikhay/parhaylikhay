/**
 * The student draws a curve with a finger, and the board reads it.
 *
 * `drawCurve` is a beat on a sketch (graph.ts): the student draws the whole
 * curve in one stroke (a curve in two pieces, like 1/x, in two). `readStroke`
 * says what a teacher would look at: does it turn as often as it should and
 * the right way up, do its ends go the right way, does it go through the
 * marked places (or, on empty axes, cross each axis on the right side of O),
 * does it bend the right way, does it keep to its asymptote. A wrong curve
 * fades and gets a sentence; a right one is neatened into the true curve.
 *
 * Nothing is measured to scale, as in the exam: only the shape and which side
 * of O things are on.
 */

import { type Vec, clamp } from "../geometry"
import { type Beat, look } from "./kit"
import { type GPen, curveLines } from "./graph"
import { type Scene, YELLOW, say } from "./scene"
import { speak } from "./openboard"

export type Fault = "short" | "back" | "straight" | "bent" | "flip" | "many" | "few" | "thru" | "roots" | "side" | "yint" | "turn" | "cross" | "far" | "half"
export interface Drawn {
  f: (x: number) => number
  /** the sketch's window */
  win: [number, number, number, number]
  /** marked places it has to go through, with how each is said ("$-3$") */
  thru?: { p: Vec; say: string }[]
  /** the axes are empty: each axis has to be crossed on the right side of O */
  blank?: boolean
  /** a straight line */
  line?: boolean
  /** its flat asymptote y = b */
  asy?: number
  /** said for a fault, in place of the usual words */
  notes?: Partial<Record<Fault, string>>
}

const NOTE: Record<Fault, string> = {
  short: "Draw the whole curve in one go, right across the axes.",
  back: "A curve like this never goes back on itself. Keep moving across.",
  straight: "This one is a straight line, so it doesn't bend.",
  bent: "This one is a curve, not a straight line.",
  flip: "That's upside down. Look at the sign of the highest power.",
  many: "That turns too many times.",
  few: "It has to turn. Look at the highest power of $x$.",
  thru: "It has to go through # too.",
  roots: "Count again how many times it crosses the $x$-axis.",
  side: "Check which side of $O$ it crosses the $x$-axis.",
  yint: "Put $x = 0$. Is that above or below $O$?",
  turn: "Check which side of the $y$-axis it turns.",
  cross: "It never crosses the dashed line.",
  far: "It gets closer and closer to the dashed line.",
  half: "That piece is there already. Now draw the other one.",
}

/** Which way a curve goes, turn by turn: down then up is [-1, 1]. Wobbles smaller than `eps` don't count. */
export function waysOf(ys: number[], eps: number): number[] {
  const out: number[] = []
  // the lowest and the highest since it last turned
  let lo = ys[0], hi = ys[0], d = 0
  for (const y of ys) {
    lo = Math.min(lo, y); hi = Math.max(hi, y)
    if (d !== 1 && y - lo > eps) { d = 1; out.push(1); hi = y }
    else if (d !== -1 && hi - y > eps) { d = -1; out.push(-1); lo = y }
  }
  return out
}

/** The pieces of the true curve inside the window, left to right. */
export const piecesOf = (f: (x: number) => number, [x0, x1, y0, y1]: Drawn["win"]): Vec[][] => curveLines("p", f, { x0, x1, y0, y1, col: "" }).map(l => l.pts)

/** A stroke as a height for every x (left to right), its wobbles smoothed. */
function heights(st: Vec[], n = 100): { x: number; y: number }[] {
  const a = st[0][0], b = st[st.length - 1][0], out: { x: number; y: number }[] = []
  let k = 0
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n
    while (k < st.length - 2 && st[k + 1][0] < x) k++
    const [p, q] = [st[k], st[k + 1]], w = q[0] - p[0]
    out.push({ x, y: w > 1e-9 ? p[1] + (q[1] - p[1]) * clamp((x - p[0]) / w, 0, 1) : q[1] })
  }
  return out.map((p, i) => { const near = out.slice(Math.max(0, i - 2), i + 3); return i < 2 || i > n - 2 ? p : { x: p.x, y: near.reduce((s, q) => s + q.y, 0) / near.length } })
}
const crossings = (h: { x: number; y: number }[], W: number, H: number) => {
  const out: number[] = []
  let sign = 0
  for (const p of h) {
    const s = Math.abs(p.y) < 0.012 * H ? 0 : Math.sign(p.y)
    if (s && sign && s !== sign) out.push(p.x)
    if (s) sign = s
  }
  return out.map(x => (Math.abs(x) < 0.045 * W ? 0 : Math.sign(x)))
}
const heightAt = (h: { x: number; y: number }[], x: number) => (x < h[0].x || x > h[h.length - 1].x ? null : h.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).y)
/** How far it bows from the straight line between its ends, a quarter, a half and three quarters of the way. */
const bows = (h: { x: number; y: number }[], H: number) => [0.25, 0.5, 0.75].map(u => { const p = h[Math.round(u * (h.length - 1))]; return (p.y - (h[0].y + (h[h.length - 1].y - h[0].y) * u)) / H })

/**
 * What is wrong with a stroke (world points, in the order drawn), or null.
 * `had`: the pieces drawn already. `px`: the size of a unit on the screen.
 */
export function readStroke(D: Drawn, st0: Vec[], had: number[], px: Vec): { fault: Fault; what?: string; i?: number } | { piece: number; fault: null } {
  const [x0, x1, y0, y1] = D.win, W = x1 - x0, H = y1 - y0, all = piecesOf(D.f, D.win)
  if (st0.length < 4) return { fault: "short" }
  // drawn from right to left is the same curve
  const st = st0[0][0] <= st0[st0.length - 1][0] ? st0 : [...st0].reverse()
  let far = st[0][0], back = 0
  const on: Vec[] = []
  for (const p of st) { back = Math.max(back, far - p[0]); if (p[0] >= far) { far = p[0]; on.push(p) } }
  if (on.length < 3 || on[on.length - 1][0] - on[0][0] < 0.08 * W) return { fault: all.length > 1 && Math.abs(st[0][1] - st[st.length - 1][1]) < 0.3 * H ? "short" : st.length > 8 && back > 0.05 * W ? "back" : "short" }
  if (back > 0.05 * W) return { fault: "back" }
  const mine = heights(on), mid = on.reduce((s, p) => s + p[0], 0) / on.length
  let piece = 0
  if (all.length > 1) {
    // a curve in two pieces, one each side of the y-axis: a stroke across it isn't a piece
    if (on[0][0] < -0.02 * W && on[on.length - 1][0] > 0.02 * W) return { fault: "cross" }
    piece = mid < 0 ? 0 : 1
    if (had.includes(piece)) return { fault: "half" }
  }
  const T = heights(all[piece]), eps = 0.07 * H
  const mw = waysOf(mine.map(p => p.y), eps), tw = waysOf(T.map(p => p.y), eps)
  if (!mw.length) return { fault: D.line || all.length > 1 ? "short" : tw.length > 1 ? "few" : "short" }
  if (D.line) {
    const len = Math.hypot((on[on.length - 1][0] - on[0][0]) * px[0], (on[on.length - 1][1] - on[0][1]) * px[1])
    const off = Math.max(...on.map(p => Math.abs((p[0] - on[0][0]) * px[0] * (on[on.length - 1][1] - on[0][1]) * px[1] - (p[1] - on[0][1]) * px[1] * (on[on.length - 1][0] - on[0][0]) * px[0]) / Math.max(1, len)))
    if (off > Math.max(14, 0.07 * len)) return { fault: "straight" }
  }
  if (mw.length === tw.length && mw[0] !== tw[0]) return { fault: "flip" }
  if (mw.length > tw.length) return { fault: "many" }
  if (mw.length < tw.length) return { fault: mw[0] !== tw[0] && mw[0] !== tw[tw.length - 1] ? "flip" : "few" }
  if (all.length > 1) {
    const tall = (h: { x: number; y: number }[]) => Math.max(...h.map(p => p.y)) - Math.min(...h.map(p => p.y))
    if (tall(mine) < 0.3 * tall(T) || mine[100].x - mine[0].x < 0.35 * (T[100].x - T[0].x)) return { fault: "short" }
  }
  // its flat asymptote: never crossed, and it comes close to it
  if (D.asy !== undefined) {
    const up = Math.sign(T[50].y - D.asy)
    if (mine.some(p => (p.y - D.asy!) * up < -0.025 * H)) return { fault: "cross" }
    if (Math.min(...mine.map(p => Math.abs(p.y - D.asy!))) > 0.1 * H) return { fault: "far" }
  }
  // it bends the way the curve does (a straight stroke for x³, or 3ˣ bending down)
  if (!D.line && tw.length === 1) {
    // (the same stretch of the true curve: a stroke that stops a little early isn't as bent as the whole of it)
    const same = all[piece].filter(p => p[0] >= mine[0].x - 1e-9 && p[0] <= mine[mine.length - 1].x + 1e-9)
    const b = bows(mine, H), t = bows(same.length > 8 ? heights(same) : T, H)
    // (a curve that bends one way and then the other, like x³, is only looked at each side of its middle)
    const ess = t[0] * t[2] < 0
    if (t.some((v, i) => !(ess && i === 1) && Math.abs(v) > 0.07 && b[i] * Math.sign(v) < 0.2 * Math.abs(v))) return { fault: "bent" }
  }
  for (const [i, q] of (D.thru ?? []).entries()) {
    const d = Math.min(...on.slice(1).map((p, k) => {
      const a = on[k], ax = (a[0] - q.p[0]) * px[0], ay = (a[1] - q.p[1]) * px[1], dx = (p[0] - a[0]) * px[0], dy = (p[1] - a[1]) * px[1]
      const u = clamp(-(ax * dx + ay * dy) / (dx * dx + dy * dy || 1), 0, 1)
      return Math.hypot(ax + dx * u, ay + dy * u)
    }))
    if (d > 22) return { fault: "thru", what: q.say, i }
  }
  if (D.blank) {
    const my = heightAt(mine, 0), ty = D.f(0)
    if (all.length === 1 && D.asy !== 0 && Number.isFinite(ty)) {
      if (my === null) return { fault: "short" }
      const s = Math.abs(my) < 0.035 * H ? 0 : Math.sign(my), want = Math.abs(ty) < 1e-9 ? 0 : Math.sign(ty)
      if (s !== want && !(want === 0 && Math.abs(my) < 0.06 * H)) return { fault: "yint" }
    }
    const mr = crossings(mine, W, H), tr = crossings(T, W, H)
    // (a piece of 1/x + 2 crosses close to O, so only how often is looked at)
    if (D.asy !== 0 && mr.length !== tr.length) return { fault: "roots" }
    if (all.length === 1 && D.asy !== 0 && mr.some((s, i) => s !== tr[i] && tr[i] !== 0)) return { fault: "side" }
    if (all.length === 1 && D.asy !== 0 && tr.some((s, i) => s === 0 && mr[i] !== 0)) return { fault: "side" }
    if (tw.length === 2) {
      const low = (h: { x: number; y: number }[]) => h.reduce((a, b) => ((b.y - a.y) * tw[0] > 0 ? b : a)).x
      const a = low(mine), b = low(T)
      if (Math.abs(b) > 0.06 * W && a * Math.sign(b) < 0.01 * W) return { fault: "turn" }
    }
  }
  return { piece, fault: null }
}

/** The pen on the graph that is up: what is drawn stays while the board is redrawn. */
const penOn = (S: Scene, P: GPen) => { if (S.graph) S.graph.pen = P }

export interface DrawBeat extends Drawn {
  /** said when it is right */
  yes?: string
  /** one at a time when the student is stuck; after the last one the curve is shown faintly and goes again */
  hints: string[]
  then?: (S: Scene) => void
  wait?: number
  /** its own reader in place of `readStroke`: what is wrong and where, or null */
  read?: (st: Vec[], px: Vec) => { say: string; at?: Vec } | null
}
/** The student draws the curve. */
export function drawCurve(id: string, text: string, board0: (S: Scene) => void, o: DrawBeat): Beat {
  let P: GPen, touched = 0, asked = 0, wrong = 0
  return {
    id, say: text,
    enter: S => {
      board0(S)
      touched = S.time; asked = 0; wrong = 0
      P = { runs: piecesOf(o.f, o.win), got: [], live: null, bad: null, ghost: null, open: true, px: [1, 1] }
      penOn(S, P)
      S.onGraphDrag = (S2, what, _v, done) => {
        if (what !== "pen" || !P.open) return
        touched = S2.time
        if (!done || !P.live) { S2.note = null; return }
        const st = P.live
        P.live = null
        const mine = o.read?.(st, P.px), r = o.read ? (mine ? { fault: "thru" as Fault, what: undefined, i: undefined } : { fault: null, piece: 0 }) : readStroke(o, st, P.got.map(g => g.piece), P.px)
        if (r.fault !== null) {
          P.bad = { pts: st, t: S2.time }
          wrong++
          S2.got.add("slipped")
          const at = mine?.at ?? (r.i !== undefined ? o.thru![r.i].p : null)
          for (const q of S2.graph?.pts ?? []) q.ring = at && Math.abs(q.x - at[0]) < 1e-6 && Math.abs(q.y - at[1]) < 1e-6 ? YELLOW : undefined
          say(S2, mine?.say ?? (o.notes?.[r.fault] ?? NOTE[r.fault]).replace("#", r.what ?? "that point"), "wrong", 6)
          return
        }
        P.got.push({ raw: st, piece: r.piece, t: S2.time })
        P.ghost = null
        S2.note = null
        for (const q of S2.graph?.pts ?? []) q.ring = undefined
        if (P.got.length < P.runs.length) { say(S2, "Good. Now draw the other piece.", "calm", 8); return }
        P.open = false
        S2.got.add("dragged")
        S2.flashGood = 1
        S2.touched = "graph"
        if (o.yes) speak(S2, o.yes)
        if (o.then) { o.then(S2); penOn(S2, P) }
      }
      look(S, S.eqFn ? ["eq"] : [])
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? (o.yes ? 4200 : 2800),
    help: {
      label: "Show me how",
      when: S => !S.got.has("dragged") && !P?.live && S.time - touched >= (wrong > asked ? 4 : 14),
      act: S => {
        touched = S.time
        S.got.add("slipped")
        if (asked < o.hints.length) say(S, o.hints[asked], "calm", 600)
        else { P.ghost = S.time; say(S, "Watch it, then draw it yourself.", "calm", 600) }
        asked++
        wrong = Math.min(wrong, asked)
      },
    },
  }
}

const nearTo = (p: Vec, line: Vec[], px: Vec) => Math.min(...line.slice(1).map((b, k) => {
  const a = line[k], ax = (a[0] - p[0]) * px[0], ay = (a[1] - p[1]) * px[1], dx = (b[0] - a[0]) * px[0], dy = (b[1] - a[1]) * px[1]
  const u = clamp(-(ax * dx + ay * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(ax + dx * u, ay + dy * u)
}))
/** What is wrong with a curve drawn through plotted crosses (at `xs`), or null: every cross on it, smooth between them, and never point to point with a ruler. */
export function readJoin(f: (x: number) => number, win: Drawn["win"], xs: number[], st0: Vec[], px: Vec, at: (x: number) => string = x => `$x = ${x}$`): { say: string; at?: Vec } | null {
  const a = xs[0], z = xs[xs.length - 1], W = z - a, all = "Draw it in one go, from the first cross to the last."
  if (st0.length < 4) return { say: all }
  const st = st0[0][0] <= st0[st0.length - 1][0] ? st0 : [...st0].reverse()
  let far = st[0][0], back = 0
  const on: Vec[] = []
  for (const p of st) { back = Math.max(back, far - p[0]); if (p[0] >= far) { far = p[0]; on.push(p) } }
  if (back > 0.05 * W) return { say: NOTE.back }
  if (on.length < 4 || on[on.length - 1][0] - on[0][0] < 0.6 * W) return { say: all }
  const miss = xs.find(x => nearTo([x, f(x)], on, px) > 19)
  if (miss !== undefined) return miss === a || miss === z ? { say: "Go all the way, from the first cross to the last.", at: [miss, f(miss)] } : { say: `Your curve misses the cross at ${at(miss)}.`, at: [miss, f(miss)] }
  const true1 = curveLines("j", f, { x0: a, x1: z, y0: win[2], y1: win[3], col: "" }).flatMap(l => l.pts)
  let bends = 0, ruled = 0
  for (let i = 0; i + 1 < xs.length; i++) {
    const p: Vec = [xs[i], f(xs[i])], q: Vec = [xs[i + 1], f(xs[i + 1])]
    for (const u of [0.35, 0.5, 0.65]) {
      const x = p[0] + (q[0] - p[0]) * u, k = on.findIndex(w => w[0] >= x)
      if (k < 1) continue
      const y = on[k - 1][1] + ((on[k][1] - on[k - 1][1]) * (x - on[k - 1][0])) / Math.max(1e-9, on[k][0] - on[k - 1][0])
      const bow = nearTo([x, p[1] + (q[1] - p[1]) * u], true1, px), off = nearTo([x, y], true1, px)
      if (off > 30 + bow * 0.5) return { say: "Between the crosses, go smoothly from one to the next." }
      if (u === 0.5 && bow > 9) { bends++; if (nearTo([x, y], [p, q], px) < 0.3 * bow && off > 0.65 * bow) ruled++ }
    }
  }
  return bends && ruled >= Math.max(1, Math.ceil(0.6 * bends)) ? { say: "Those are straight lines. A curve bends smoothly all the way." } : null
}
/** The student joins plotted crosses with one smooth curve. */
export const joinUp = (id: string, text: string, board0: (S: Scene) => void, o: { f: (x: number) => number; win: Drawn["win"]; xs: number[]; yes?: string; wait?: number; /** how a cross's place is said */ at?: (x: number) => string }): Beat =>
  drawCurve(id, text, board0, { f: o.f, win: [o.xs[0], o.xs[o.xs.length - 1], o.win[2], o.win[3]], yes: o.yes, wait: o.wait, hints: ["Start at the first cross on the left.", "Go through every cross without lifting off, bending all the way."], read: (st, px) => readJoin(o.f, o.win, o.xs, st, px, o.at) })
