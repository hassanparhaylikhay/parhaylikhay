/**
 * Scatter diagrams (Unit 9): the student puts the crosses on, draws a line of
 * best fit by its two ends, and reads from the line they drew.
 *
 * A dot being placed has dashed lines down to the bottom axis and across to
 * the side, so its place can be seen under a finger. The line is kept
 * (S.saved) for the questions after it: an estimate is right when it is read
 * from the student's own line, as on the paper.
 */

import type { Vec } from "../geometry"
import { type ENode, atom, op, row } from "../equation"
import { type Scene, BLUE, PINK, YELLOW, isCompact, later, layout, drawnBox, say, clamp } from "./scene"
import { type GLine, type GPt, type GraphSpec, graph, graphGeom } from "./graph"
import { type Beat, type Walk, ask, look } from "./kit"
import { dtable, keys, pic, slipper, speak, tapOn } from "./stat-kit"

export interface Plot {
  id: string
  /** the ends of each axis, its numbered steps and its small squares */
  x: Vec; y: Vec; xs: number; ys: number; xm: number; ym: number
  /** the names on the axes, and (when they are longer there) in the table */
  xName: string; yName: string
  heads?: [string, string]
  pts: Vec[]
  /** how many are on it already */
  given?: number
  /** the finest a dot is placed, along and up */
  step: Vec
  /** the line drawn on another picture of the same data */
  key?: string
  /** written with a unit in a sentence ("$2$ km") */
  xSay?: (t: string) => string
  ySay?: (t: string) => string
}

const deci = (s: number) => (Number.isInteger(s) ? 0 : String(s).split(".")[1].length)
const fix = (v: number, s: number) => v.toFixed(deci(s))
export const xTex = (P: Plot, v: number) => fix(v, P.step[0])
export const yTex = (P: Plot, v: number) => fix(v, P.step[1])
/** A number with its unit, for a phrase. */
export const xIs = (P: Plot, v: number) => (P.xSay ?? (t => t))(`$${xTex(P, v)}$`)
export const yIs = (P: Plot, v: number) => (P.ySay ?? (t => t))(`$${yTex(P, v)}$`)
/** The same for a place slid to or read from: a whole number is written as one ("$4$ km"). */
const xAt = (P: Plot, v: number) => (P.xSay ?? (t => t))(`$${Number(xTex(P, v))}$`)
const yAt = (P: Plot, v: number) => (P.ySay ?? (t => t))(`$${Number(yTex(P, v))}$`)
const to = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6))

// ── the line ─────────────────────────────────────────────────────────────

export interface Fit { m: number; c: number; /** how far the crosses are from it */ s: number }
/** The line that fits the crosses best. */
export function fitOf(P: Plot): Fit {
  const n = P.pts.length, mx = P.pts.reduce((t, p) => t + p[0], 0) / n, my = P.pts.reduce((t, p) => t + p[1], 0) / n
  const m = P.pts.reduce((t, p) => t + (p[0] - mx) * (p[1] - my), 0) / P.pts.reduce((t, p) => t + (p[0] - mx) ** 2, 0), c = my - m * mx
  return { m, c, s: Math.sqrt(P.pts.reduce((t, p) => t + (p[1] - m * p[0] - c) ** 2, 0) / n) }
}
const span = (P: Plot): Vec => [Math.min(...P.pts.map(p => p[0])), Math.max(...P.pts.map(p => p[0]))]
const saveKey = (P: Plot) => `fit-${P.key ?? P.id}`
const through = ([a, b]: [Vec, Vec]) => { const m = (b[1] - a[1]) / (b[0] - a[0]); return { m, c: a[1] - m * a[0] } }
/** The line the student drew on this data (or, on a page opened on its own, the best one): two points of it. */
export function mine(S: Scene, P: Plot): [Vec, Vec] {
  const kept = S.saved[saveKey(P)] as [Vec, Vec] | undefined
  if (kept) return kept
  const f = fitOf(P), [a, b] = span(P)
  return [[a, f.m * a + f.c], [b, f.m * b + f.c]]
}
/** What the student's line gives: up from x, or back from y. */
export function reads(S: Scene, P: Plot) {
  const { m, c } = through(mine(S, P))
  return { y: (x: number) => m * x + c, x: (y: number) => (y - c) / m }
}
/** What is wrong with a line through a and b, or true: it follows the crosses closely enough at both ends of them. */
export function judge(P: Plot, a: Vec, b: Vec): true | string {
  const f = fitOf(P), L = through([a, b]), [xa, xb] = span(P), tol = Math.max(1.3 * f.s, 0.055 * (P.y[1] - P.y[0]))
  const l = L.m * xa + L.c - (f.m * xa + f.c), r = L.m * xb + L.c - (f.m * xb + f.c)
  if (Math.abs(l) <= tol && Math.abs(r) <= tol) return true
  if (Math.sign(L.m) !== Math.sign(f.m) && Math.abs(L.m) > Math.abs(f.m) * 0.3) return f.m > 0 ? "The crosses go up from left to right, so the line goes up too." : "The crosses go down from left to right, so the line goes down too."
  if (l > tol && r > tol) return "Most of the crosses are below your line. Move the whole line down."
  if (l < -tol && r < -tol) return "Most of the crosses are above your line. Move the whole line up."
  if (l > tol && r < -tol) return "The left end is too high, and the right end is too low."
  if (l < -tol && r > tol) return "The left end is too low, and the right end is too high."
  return Math.abs(l) > tol ? `The left end is a bit too ${l > 0 ? "high" : "low"}.` : `The right end is a bit too ${r > 0 ? "high" : "low"}.`
}

// ── the picture ──────────────────────────────────────────────────────────

export interface PlotO {
  /** how many crosses are up (all of them unless it says) */
  n?: number
  /** the student's line, settled */
  fit?: boolean
  /** a line being drawn: where its two ends are */
  ends?: [Vec, Vec]
  gaps?: boolean
  /** a dot on the student's line, with its place on both axes */
  reader?: { at: Vec; drag?: "x" | "y" }
  pts?: GraphSpec["pts"]; lines?: GraphSpec["lines"]; reads?: GraphSpec["reads"]
  tap?: GraphSpec["tap"]; want?: string[]; dragWant?: Record<string, string>
  ring?: number
  /** nothing to look closer at */
  still?: boolean
  /** crosses are being put on: on a phone it needs more of the height than one that is only read */
  busy?: boolean
  /** the crosses come one after another, this far apart */
  each?: number
  col?: (i: number) => string
}
/** The scatter diagram as it is now. */
export const chart = (P: Plot, o: PlotO = {}) => (S: Scene) => {
  const lines: (Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number })[] = [...(o.lines ?? [])], pts: (Omit<GPt, "t0"> & { at?: number })[] = P.pts.slice(0, o.n ?? P.pts.length).map((q, i) => ({
    id: `${P.id}c${i}`, x: q[0], y: q[1], col: o.col?.(i) ?? BLUE, cross: true, glide: true, at: 0.3 + i * (o.each ?? 0.06), ring: o.ring === i ? YELLOW : undefined,
  }))
  const fit = `${P.id}fit`
  if (o.fit) lines.push({ id: fit, pts: mine(S, P), ext: true, col: PINK, dur: 1.2 })
  if (o.ends) {
    const w = P.x[1] - P.x[0], put = (lo: number, hi: number) => (x: number, y: number): Vec => [to(clamp(x, P.x[0] + lo * w, P.x[0] + hi * w), P.step[0]), to(clamp(y, P.y[0], P.y[1]), P.step[1])]
    pts.push({ id: `${P.id}A`, x: o.ends[0][0], y: o.ends[0][1], col: YELLOW, drag: { snap: put(0, 0.42) } }, { id: `${P.id}B`, x: o.ends[1][0], y: o.ends[1][1], col: YELLOW, drag: { snap: put(0.58, 1) } })
    lines.push({ id: fit, pts: o.ends, thru: [`${P.id}A`, `${P.id}B`], ext: true, col: YELLOW, dur: 1 })
  }
  if (o.reader) {
    const L = reads(S, P), { m, c } = through(mine(S, P)), W = P.x[1] - P.x[0], H = P.y[1] - P.y[0]
    // the finger's place brought to the nearest place on the line, then to a whole small step of the axis it is read from
    const lo = Math.max(P.x[0], Math.min(L.x(P.y[0]), L.x(P.y[1]))), hi = Math.min(P.x[1], Math.max(L.x(P.y[0]), L.x(P.y[1])))
    const snap = (x: number, y: number): Vec => {
      const k = (m * W) / H, u = (x - P.x[0]) / W, v = (y - (m * P.x[0] + c)) / H, X = clamp(P.x[0] + (W * (u + k * v)) / (1 + k * k), lo, hi)
      if (o.reader?.drag === "y") { const Y = clamp(to(L.y(X), P.step[1]), P.y[0], P.y[1]); return [clamp(L.x(Y), P.x[0], P.x[1]), Y] }
      const X2 = clamp(to(X, P.step[0]), lo, hi)
      return [X2, L.y(X2)]
    }
    pts.push({ id: `${P.id}rd`, x: o.reader.at[0], y: o.reader.at[1], col: YELLOW, glide: true, on: L.y, guide: YELLOW, at: o.fit && !o.reader.drag ? 0.1 : 0.9, ...(o.reader.drag ? { drag: { snap } } : {}) })
  }
  pts.push(...(o.pts ?? []))
  return graph(S, {
    x0: P.x[0], x1: P.x[1], y0: P.y[0], y1: P.y[1], xs: P.xs, ys: P.ys, xm: P.xm, ym: P.ym, xName: P.xName, yName: P.yName, big: true,
    pts, lines, reads: o.reads, tap: o.tap, want: o.want, dragWant: o.dragWant, snap: P.step, noLens: !!o.still,
    need: isCompact(S) ? (o.busy ? 320 : 250) : 340,
    gaps: o.gaps && o.ends ? { ends: [`${P.id}A`, `${P.id}B`], up: fitOf(P).m > 0 } : undefined,
  })
}
/** Its table: beside the diagram on a wide screen; on a phone over it, with the ones still to be plotted. By itself (`all`) it is as printed. */
export const pairs = (P: Plot, o: { lit?: number; all?: boolean } = {}) => (S: Scene) => {
  const from = isCompact(S) && !o.all ? P.given ?? 0 : 0
  dtable(S, {
    across: !S.beside || isCompact(S), heads: [{ id: "k", head: P.heads?.[0] ?? P.xName }, { id: "f", head: P.heads?.[1] ?? P.yName }], lit: o.lit === undefined ? [] : [`r${o.lit}`],
    rows: P.pts.map((q, i) => ({ id: `r${i}`, cells: [{ tex: xTex(P, q[0]) }, { tex: yTex(P, q[1]) }] })).slice(from),
  })
}

// ── putting the crosses on ───────────────────────────────────────────────

/** How close counts as there, on this screen: most of a small square, or what a finger can do. */
function reach(S: Scene, P: Plot): Vec {
  const g = graphGeom(S, S.graph!, drawnBox(S, layout(S), "graph")), px = S.touch ? 11 : 8
  return [Math.max(P.step[0] * 0.6, px / g.ux), Math.max(P.step[1] * 0.6, px / g.uy)]
}
/** The student puts the crosses that are left on the diagram, one after another. */
export function plotCrosses(id: string, text: string, P: Plot, o: {
  /** how many are on when it starts, and when it ends */
  from?: number; upTo?: number
  /** said for each one after the first */
  next?: (x: string, y: string) => string
  /** said when they are all on */
  last?: string
  wait?: number
}): Beat {
  const from = o.from ?? P.given ?? 0, upTo = o.upTo ?? P.pts.length, up0 = fitOf(P).m > 0
  const W = P.x[1] - P.x[0], H = P.y[1] - P.y[0], start: Vec = [to(up0 ? P.x[1] - W * 0.12 : P.x[0] + W * 0.12, P.step[0]), to(P.y[0] + H * 0.12, P.step[1])]
  const walk: Walk = [
    { say: `Each small square along the bottom is $${P.xm || P.xs}$.` },
    { say: `Each small square up the side is $${P.ym || P.ys}$.` },
    { say: "Go along the bottom first, then straight up." },
  ]
  return {
    id, say: text,
    enter: S => {
      pic(S); S.beside = 0.27
      const slip = slipper(walk)
      let i = from
      const put = (S2: Scene, at: Vec | null) => {
        pairs(P, { lit: at ? i : undefined })(S2)
        chart(P, { n: i, still: true, busy: true, ...(at ? { pts: [{ id: `${P.id}d${i}`, x: at[0], y: at[1], col: YELLOW, cross: true, guide: YELLOW, drag: { any: true, snap: (x, y) => [to(clamp(x, P.x[0], P.x[1]), P.step[0]), to(clamp(y, P.y[0], P.y[1]), P.step[1])] }, at: i === from ? 0.9 : 0.3 }], dragWant: { [`${P.id}d${i}`]: P.pts[i].join(",") } } : {}) })(S2)
      }
      S.onPtDrag = (S2, _pt, x, y, done) => {
        if (!done || S2.got.has("dragged")) return
        const [wx, wy] = P.pts[i], [tx, ty] = reach(S2, P), okX = Math.abs(x - wx) <= tx, okY = Math.abs(y - wy) <= ty
        if (okX && okY) {
          S2.note = null; S2.flashGood = 1; S2.touched = "graph"
          i++
          if (i < upTo) { put(S2, start); if (o.next) speak(S2, o.next(xIs(P, P.pts[i][0]), yIs(P, P.pts[i][1]))); return }
          S2.got.add("dragged")
          put(S2, null)
          if (o.last) speak(S2, o.last)
          return
        }
        // along is right and up has not been touched yet: on the way
        if (okX && Math.abs(y - start[1]) <= ty * 2) { say(S2, `That is over ${xIs(P, wx)}. Now take it up to ${yIs(P, wy)}.`, "calm", 6); return }
        if (okY && Math.abs(x - start[0]) <= tx * 2) { say(S2, `That is level with ${yIs(P, wy)}. Now take it along to ${xIs(P, wx)}.`, "calm", 6); return }
        if (Math.abs(x - wy) <= tx && Math.abs(y - wx) <= ty) { slip(S2, `Go along to ${xIs(P, wx)}, then up to ${yIs(P, wy)}.`); return }
        slip(S2, !okX && !okY ? `Go along the bottom to ${xIs(P, wx)}, then up to ${yIs(P, wy)}.` : !okX ? `Look at the bottom axis. It should be over ${xIs(P, wx)}.` : `It is over ${xIs(P, wx)}. Look at the side. It should be level with ${yIs(P, wy)}.`)
      }
      put(S, start)
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 2600,
  }
}
/** The student taps one of the crosses. */
export const tapCross = (id: string, text: string, P: Plot, o: { want: number; why: string | ((i: number) => string); then: string; wait?: number }): Beat => tapOn(id, text, S => { pic(S); chart(P, { tap: "grid", want: [P.pts[o.want].join(",")], still: true })(S) }, {
  check: (S, key) => {
    const [x, y] = key.split(",").map(Number), g = graphGeom(S, S.graph!, drawnBox(S, layout(S), "graph"))
    const near = P.pts.map((q, i) => ({ i, d: Math.hypot((q[0] - x) * g.ux, (q[1] - y) * g.uy) })).sort((a, b) => a.d - b.d)[0]
    return near.d > 34 ? "Tap one of the crosses." : near.i === o.want || (typeof o.why === "string" ? o.why : o.why(near.i))
  },
  then: S => { chart(P, { ring: o.want, reads: [{ id: "tr", x: P.pts[o.want][0], y: P.pts[o.want][1], col: YELLOW, from: "x", at: 0.2 }], still: true })(S); speak(S, o.then) }, wait: o.wait ?? 5000,
})

// ── the line of best fit ─────────────────────────────────────────────────

/** The student moves the two ends of a line until it is a line of best fit. */
export function bestFit(id: string, text: string, P: Plot, o: { gaps?: boolean; then?: string; wait?: number; table?: boolean } = {}): Beat {
  const f = fitOf(P), w = P.x[1] - P.x[0], h = P.y[1] - P.y[0]
  const xa = P.x[0] + w * 0.08, xb = P.x[1] - w * 0.08
  // (an end of the best line that would be off the diagram stands where the line leaves it)
  const on = (x: number): Vec => { const y = f.m * x + f.c, Y = clamp(y, P.y[0] + h * 0.03, P.y[1] - h * 0.03); return [to((Y - f.c) / f.m, P.step[0]), to(Y, P.step[1])] }
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const kept = S.saved[saveKey(P)] as [Vec, Vec] | undefined, mid = to(P.y[0] + h * 0.5, P.step[1])
      const at: [Vec, Vec] = kept ? [[...kept[0]], [...kept[1]]] : [[to(xa, P.step[0]), mid], [to(xb, P.step[0]), mid]], moved = new Set<string>()
      const A = `${P.id}A`, B = `${P.id}B`
      let tries = 0, hints = 0
      chart(P, { ends: at, gaps: o.gaps, still: true, dragWant: { [A]: on(xa).join(","), [B]: on(xb).join(",") } })(S)
      S.onPtDrag = (S2, pt, x, y, done) => {
        if (S2.got.has("dragged") || !S2.graph) return
        at[pt === A ? 0 : 1] = [x, y]
        moved.add(pt)
        if (!done) return
        tries++
        const r = judge(P, at[0], at[1])
        if (r === true) {
          S2.got.add("dragged")
          S2.note = null; S2.flashGood = 1; S2.touched = "graph"
          S.saved[saveKey(P)] = [[...at[0]], [...at[1]]]
          for (const q of S2.graph.pts) if (q.drag) { delete q.drag; q.glide = true }
          // (the ends settle under the finger first, then the line is the student's own)
          later(S2, 0.5, S3 => {
            const l = S3.graph?.lines.find(z => z.id === `${P.id}fit`)
            if (l) { l.pts = [[...at[0]], [...at[1]]]; delete l.thru }
            chart(P, { fit: true, still: true })(S3)
            if (o.then) speak(S3, o.then)
          })
          return
        }
        // one end at a time: nothing is said until both have been moved
        if (moved.size < 2 && tries < 3) return
        say(S2, r, "calm", 5)
        if (++hints >= 4) S2.got.add("slipped")
      }
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? (o.then ? 4600 : 2400),
  }
}

// ── reading from it ──────────────────────────────────────────────────────

interface At { /** from this value along the bottom, or from this one up the side */ x?: number; y?: number }
const target = (S: Scene, P: Plot, o: At): Vec => { const L = reads(S, P); return o.x !== undefined ? [o.x, L.y(o.x)] : [L.x(o.y!), o.y!] }
/** Where the reading dot waits: at the low end of the crosses. */
const waits = (S: Scene, P: Plot): Vec => { const x = to(span(P)[0], P.step[0]); return [x, reads(S, P).y(x)] }

/** The student slides the dot along their line to a value on one of the axes. */
export function slideTo(id: string, text: string, P: Plot, o: At & { then?: (S: Scene) => void; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const T = target(S, P, o), by = o.x !== undefined ? 0 : 1
      chart(P, { fit: true, reader: { at: waits(S, P), drag: by ? "y" : "x" }, dragWant: { [`${P.id}rd`]: T.join(",") }, still: true })(S)
      const slip = slipper([{ say: by ? "Look at the side. The dashed line shows where you are." : "Look at the bottom. The dashed line shows where you are." }])
      S.onPtDrag = (S2, _pt, x, y, done) => {
        if (!done || S2.got.has("dragged")) return
        if (Math.abs([x, y][by] - T[by]) > reach(S2, P)[by]) { slip(S2, by ? `That is level with ${yAt(P, y)}. Go to ${yAt(P, T[1])}.` : `That is over ${xAt(P, x)}. Go to ${xAt(P, T[0])}.`); return }
        S2.got.add("dragged")
        S2.note = null; S2.flashGood = 1; S2.touched = "graph"
        chart(P, { fit: true, reader: { at: T }, still: true })(S2)
        o.then?.(S2)
      }
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 1800,
  }
}
/** An estimate from the student's own line. The dot can be slid along it (or, once it has been, stands there). */
export function readLine(id: string, text: string, P: Plot, o: At & {
  form: (S: Scene, box: ENode) => ENode
  /** the dot is there already */
  there?: boolean
  /** things that are counted: said for an answer that is not a whole number */
  whole?: string
  then?: (S: Scene, v: number) => void
  wait?: number
}): Beat {
  const by = o.x !== undefined ? 1 : 0, rng = by ? P.y : P.x, tol = Math.max(1.3 * (by ? P.ym : P.xm), 0.02 * (rng[1] - rng[0]))
  const given = o.x !== undefined ? xAt(P, o.x) : yAt(P, o.y!)
  const show = (S: Scene) => { const G = S.graph, q = G?.pts.find(p => p.id === `${P.id}rd`); if (q) q.ring = YELLOW }
  return ask(id, text, S => {
    keys(S)
    chart(P, { fit: true, reader: o.there ? { at: target(S, P, o) } : { at: waits(S, P), drag: by ? "x" : "y" } })(S)
  }, {
    answer: S => { const v = target(S, P, o)[by]; return o.whole ? Math.round(v) : to(v, P.step[by]) }, dec: true, neg: P[by ? "y" : "x"][0] < 0, form: o.form,
    check: (S, v) => {
      const want = target(S, P, o)[by]
      if (Math.abs(v - want) <= Math.max(tol, o.whole ? 0.75 : 0) + 1e-9) return o.whole && !Number.isInteger(v) ? { v: "notyet", say: o.whole } : { v: "right" }
      const cross = P.pts.some(q => Math.abs(q[1 - by] - (o.x ?? o.y!)) <= P.step[1 - by] * 3 && Math.abs(q[by] - v) < 1e-9)
      return { v: "wrong", say: cross ? "That is one of the crosses. Read it from your line." : by ? `Go up from ${given} to your line, then across to the side.` : `Go across from ${given} to your line, then down to the bottom.` }
    },
    walk: o.there ? [{ say: by ? "Follow the dashed line across to the side." : "Follow the dashed line down to the bottom." }, { say: `Each small square there is $${Number((by ? P.ym : P.xm).toFixed(6))}$.` }]
      : [{ say: `Slide the yellow dot along your line until it is at ${given}.`, show }, { say: by ? "Then look across to the side." : "Then look down at the bottom." }, { say: `Each small square there is $${Number((by ? P.ym : P.xm).toFixed(6))}$.` }],
    then: S => { chart(P, { fit: true, reader: { at: target(S, P, o) } })(S); o.then?.(S, Number(S.input?.typed ?? NaN)) },
    wait: o.wait ?? 3200,
  })
}
/** "rent ≈ [box] km" */
export const about = (lead: string, before?: string, unit?: string) => (_S: Scene, box: ENode) => row([atom("ql", `\\text{${lead}}`), op("qe", "\\approx"), ...(before ? [atom("qd", before)] : []), box, ...(unit ? [atom("qu", `\\text{ ${unit}}`)] : [])])
