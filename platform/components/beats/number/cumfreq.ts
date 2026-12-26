/**
 * Cumulative frequency (Unit 9): twenty students on a line at their heights,
 * with a line to slide that counts everyone up to it; the running total in the
 * table; its crosses, put on by the student at the end of each group; and the
 * curve they join them with.
 *
 * A wrong cross is looked at the way a teacher would: is it over the middle of
 * its group, or over its start, or up at the frequency in place of the
 * cumulative frequency?
 */

import type { Vec } from "../geometry"
import { type Beat, type Walk, look } from "./kit"
import { type Scene, BLUE, YELLOW, clamp, drawnBox, isCompact, layout, say } from "./scene"
import { type GLine, type GPt, type GraphSpec, graph, graphGeom } from "./graph"
import { type PBox, type PLab, type PLine, people } from "./people"
import { type FCol, type FT, ftable, soFar } from "./freqtable"
import { dtable, fillTable, inTable, pic, slipper, speak, tapOn } from "./stat-kit"
import { joinUp } from "./sketchpad"

// ── a curve ──────────────────────────────────────────────────────────────

/** The smooth curve through these places that never goes down between two of them. */
export function smoothThrough(P: Vec[]): (x: number) => number {
  const n = P.length, h = P.slice(1).map((p, i) => p[0] - P[i][0]), d = P.slice(1).map((p, i) => (p[1] - P[i][1]) / h[i])
  const end = (h0: number, h1: number, d0: number, d1: number) => { const m = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); return m * d0 <= 0 ? 0 : d0 * d1 <= 0 && Math.abs(m) > 3 * Math.abs(d0) ? 3 * d0 : m }
  const m = P.map((_, i) => {
    if (n < 3) return d[0]
    if (i === 0) return end(h[0], h[1], d[0], d[1])
    if (i === n - 1) return end(h[n - 2], h[n - 3], d[n - 2], d[n - 3])
    if (d[i - 1] * d[i] <= 0) return 0
    const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]
    return (a + b) / (a / d[i - 1] + b / d[i])
  })
  return x => {
    if (x <= P[0][0]) return P[0][1]
    if (x >= P[n - 1][0]) return P[n - 1][1]
    const i = Math.max(0, P.findIndex(p => p[0] > x) - 1), t = (x - P[i][0]) / h[i], t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h[i] * m[i + 1]
  }
}
/** Where that curve reaches a height. */
export function backFrom(f: (x: number) => number, [a, b]: Vec, y: number): number {
  let lo = a, hi = b
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) < y) lo = m; else hi = m }
  return (lo + hi) / 2
}

// ── the numbers ──────────────────────────────────────────────────────────

/** A cumulative frequency diagram, and the table it comes from. */
export interface CF {
  id: string
  /** where the curve starts, then the end of each group with how many there are up to it */
  pts: Vec[]
  x: Vec; y: Vec; xs: number; ys: number; xm: number; ym: number
  /** the finest a cross is placed, along and up */
  step: Vec
  xName: string
  /** written with its unit in a sentence ("$150$ cm") */
  unit: (t: string) => string
  /** what is counted ("students") */
  who: string
  T?: FT
  /** its table as printed, when that has the running total already: "h ≤ 2" */
  printed?: { head: string; rows: string[] }
}
type Axes = Pick<CF, "x" | "y" | "xs" | "ys" | "xm" | "ym" | "step" | "xName" | "unit">
export const cfOf = (T: FT, o: Axes): CF => ({ ...o, id: T.id, who: T.who, T, pts: [[T.ends![0][0], 0], ...soFar(T).map((c, i): Vec => [T.ends![i][1], c])] })
export const curveOf = (C: CF) => smoothThrough(C.pts)
const all = (C: CF) => C.pts.map((_, i) => i)
const at = (C: CF, v: number) => C.unit(`$${v}$`)

// ── the table ────────────────────────────────────────────────────────────

export const cumCol = (T: FT, filled: (i: number) => boolean = () => true, head = "Cumulative\nfrequency"): FCol => ({ id: "c", head, cells: soFar(T).map((p, i) => (filled(i) ? p : null)) })
/** The table beside the diagram: standing up, and on a phone without the frequencies. `lit`: the group being put on; `gone`: the ones that are on; `one`: on a phone only this group, so the diagram has the room. */
export const sideTable = (C: CF, o: { lit?: number; gone?: number[]; f?: boolean; one?: number } = {}) => (S: Scene) => {
  const T = C.T, n = C.pts.length - 1, f = T && (o.f ?? !isCompact(S))
  dtable(S, {
    heads: [{ id: `k-${C.id}`, head: C.printed?.head ?? T!.v }, ...(f ? [{ id: "f", head: T.f }] : []), { id: "c", head: "Cumulative\nfrequency" }], lit: o.lit ? [`r${o.lit - 1}`] : [],
    rows: Array.from({ length: n }, (_, i) => ({ id: `r${i}`, dim: o.gone?.includes(i + 1), cells: [{ tex: C.printed?.rows[i] ?? T!.show![i] }, ...(f ? [{ tex: String(T.fs[i]) }] : []), { tex: String(C.pts[i + 1][1]) }] })).filter((_, i) => !o.one || !isCompact(S) || i === o.one - 1),
  })
}
/** The printed table that has the running total already, across the page. */
export const printedTable = (C: CF) => (S: Scene) => {
  dtable(S, { across: true, heads: [{ id: `k-${C.id}`, head: C.printed!.head }, { id: "c", head: "Cumulative\nfrequency" }], rows: C.printed!.rows.map((t, i) => ({ id: `r${i}`, cells: [{ tex: t }, { tex: String(C.pts[i + 1][1]) }] })) })
}
/** The student keeps adding: the running total, typed into the table. */
export function fillCum(id: string, text: string, T: FT, o: { given?: number[]; board?: (S: Scene) => void; head?: string; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const c = soFar(T), f = T.fs.map(Number), todo = c.flatMap((_, i) => (o.given?.includes(i) ? [] : [i])), n = c[c.length - 1]
  return fillTable(id, text, S => { inTable(S); o.board?.(S); ftable(T, { cols: [cumCol(T, i => !!o.given?.includes(i), o.head)] })(S) }, {
    at: todo.map(i => `r${i}:c`), want: todo.map(i => c[i]),
    why: (_S, vals, k) => {
      const i = todo[k], v = vals[k]
      return i === 0 ? `The first one is just the $${f[0]}$.` : v === f[i] ? `That is only this group. Add it to the $${c[i - 1]}$ before.` : `Add this group's $${f[i]}$ to the $${c[i - 1]}$ before.`
    },
    walk: [...(todo[0] === 0 ? [{ say: `The first one is $${f[0]}$, the same as the first frequency.` }] : []), { say: `Then add the next group. $${c[0]} + ${f[1]} = ${c[1]}$.` }, { say: `Keep adding the next frequency. The last one should be $${n}$.` }],
    then: o.then, wait: o.wait,
  })
}

// ── the diagram ──────────────────────────────────────────────────────────

export interface CO {
  /** the crosses that are up (all of them unless it says) */
  on?: number[]
  /** the curve, settled; `slow`: drawn now, like a pen */
  curve?: boolean | "slow"
  /** the part of it that is lit: from here along to there */
  lit?: Vec
  lines?: GraphSpec["lines"]; pts?: GraphSpec["pts"]; reads?: GraphSpec["reads"]; areas?: GraphSpec["areas"]; spans?: GraphSpec["spans"]
  tap?: GraphSpec["tap"]; want?: string[]; dragWant?: Record<string, string>
  still?: boolean
  /** crosses are being put on: on a phone it needs more of the height */
  busy?: boolean
  each?: number
}
const PARTS = 120
/** The curve as a line of the graph: its place `k` parts of the way along. */
const along = (C: CF, k: number) => C.pts[0][0] + ((C.pts[C.pts.length - 1][0] - C.pts[0][0]) * k) / PARTS
export const partOf = (C: CF, x: number) => clamp(Math.floor(((x - C.pts[0][0]) / (C.pts[C.pts.length - 1][0] - C.pts[0][0])) * PARTS), 0, PARTS - 1)
export const diagram = (C: CF, o: CO = {}) => (S: Scene) => {
  const f = curveOf(C), lines: (Omit<GLine, "t0" | "dur"> & { at?: number; dur?: number })[] = []
  if (o.curve) lines.push({ id: `${C.id}cv`, pts: Array.from({ length: PARTS + 1 }, (_, k): Vec => [along(C, k), f(along(C, k))]), col: BLUE, ...(o.curve === "slow" ? { dur: 1.8, at: 0.4 } : { dur: 0.01, at: 0 }), ...(o.lit ? { lit: Array.from({ length: PARTS }, (_, k) => k).filter(k => along(C, k) >= o.lit![0] - 1e-9 && along(C, k + 1) <= o.lit![1] + 1e-9) } : {}) })
  const pts: (Omit<GPt, "t0"> & { at?: number })[] = (o.on ?? all(C)).map((i, k) => ({ id: `${C.id}p${i}`, x: C.pts[i][0], y: C.pts[i][1], col: BLUE, cross: true, at: 0.3 + k * (o.each ?? 0.08) }))
  graph(S, {
    x0: C.x[0], x1: C.x[1], y0: C.y[0], y1: C.y[1], xs: C.xs, ys: C.ys, xm: C.xm, ym: C.ym, xName: C.xName, yName: "Cumulative frequency", big: true,
    lines: [...lines, ...(o.lines ?? [])], pts: [...pts, ...(o.pts ?? [])], reads: o.reads, areas: o.areas, spans: o.spans, tap: o.tap, want: o.want, dragWant: o.dragWant, snap: C.step, noLens: !!o.still,
    need: isCompact(S) ? (o.busy ? 300 : 250) : 340,
  })
}
/** How close counts as there, on this screen: most of a small square, or what a finger can do. */
export function reach(S: Scene, step: Vec): Vec {
  const g = graphGeom(S, S.graph!, drawnBox(S, layout(S), "graph")), px = S.touch ? 11 : 8
  return [Math.max(step[0] * 0.6, px / g.ux), Math.max(step[1] * 0.6, px / g.uy)]
}
export const toStep = (v: number, s: number) => Number((Math.round(v / s) * s).toFixed(6))

/** The student puts the crosses on. Led, they go in order, each with its own sentence; else in any order they like, and the start of the curve can come last. */
export function plotCum(id: string, text: string, C: CF, o: {
  /** the ones that are on already */
  on?: number[]
  /** the ones to put on, in the order they are asked for (left out: each group, then the start) */
  todo?: number[]
  /** what is said when each one's turn comes, after the first (a gap leaves the phrase as it is) */
  next?: Record<number, string>
  /** in the order they are asked for */
  led?: boolean
  last?: string
  wait?: number
  table?: boolean
} = {}): Beat {
  const n = C.pts.length - 1, todo0 = o.todo ?? [...Array.from({ length: n }, (_, i) => i + 1), 0], on0 = o.on ?? []
  const [W, H] = [C.x[1] - C.x[0], C.y[1] - C.y[0]], start: Vec = [toStep(C.x[1] - W * 0.12, C.step[0]), toStep(C.y[0] + H * 0.12, C.step[1])]
  const lo = (i: number) => C.pts[i - 1][0], hi = (i: number) => C.pts[i][0], c = (i: number) => C.pts[i][1], fr = (i: number) => c(i) - c(i - 1)
  const first = todo0.find(i => i > 0) ?? 1
  const walk: Walk = [
    { say: `Take the $${c(first)}$. It counts everything up to the end of its group, ${at(C, hi(first))}.` },
    { say: `Go along to $${hi(first)}$, then up to $${c(first)}$.` },
    { say: `Each small square is $${C.xm || C.xs}$ along the bottom, and $${C.ym || C.ys}$ up the side.` },
  ]
  return {
    id, say: text,
    enter: S => {
      pic(S); S.beside = 0.36
      const slip = slipper(walk), left = [...todo0], on = [...on0]
      let k = 0, last = 1
      const put = (S2: Scene, place: Vec | null) => {
        if (o.table !== false) sideTable(C, { lit: o.led && place ? left[0] : undefined, one: o.led ? (place ? left[0] || 1 : last) : undefined, gone: o.led || !place ? undefined : on.filter(i => i > 0) })(S2)
        diagram(C, {
          on: [...on], still: true, busy: true,
          ...(place ? { pts: [{ id: `${C.id}d${k}`, x: place[0], y: place[1], col: YELLOW, cross: true, guide: YELLOW, drag: { any: true, snap: (x, y) => [toStep(clamp(x, C.x[0], C.x[1]), C.step[0]), toStep(clamp(y, C.y[0], C.y[1]), C.step[1])] }, at: k ? 0.3 : 0.9 }], dragWant: { [`${C.id}d${k}`]: C.pts[left[0]].join(",") } } : {}),
        })(S2)
      }
      /** what is wrong with a cross here */
      const why = (x: number, y: number, [tx, ty]: Vec): string => {
        const X = (v: number) => Math.abs(x - v) <= tx, Y = (v: number) => Math.abs(y - v) <= ty, want = left.filter(i => i > 0)
        if (o.led && left[0] === 0) return Y(0) ? `The first group starts at ${at(C, C.pts[0][0])}. That is where the curve starts.` : "Nothing is counted yet at the start. So the count there is $0$."
        const of = o.led ? [left[0]] : want
        for (const i of of) {
          if (Y(c(i)) && X((lo(i) + hi(i)) / 2)) return `That is the middle of the group. The $${c(i)}$ counts everything up to its end, ${at(C, hi(i))}.`
          if (Y(c(i)) && X(lo(i))) return `That is the start of the group. The $${c(i)}$ counts everything up to its end, ${at(C, hi(i))}.`
          if (X(hi(i)) && i > 1 && Y(fr(i))) return `$${fr(i)}$ is the frequency. Go up to the cumulative frequency, $${c(i)}$.`
        }
        const j = of.find(i => X(hi(i)))
        if (j !== undefined) return `That is over $${hi(j)}$. It should be level with $${c(j)}$.`
        const l = of.find(i => Y(c(i)))
        if (l !== undefined) return `The $${c(l)}$ goes with the end of its group. That is ${at(C, hi(l))}.`
        if (on.some(i => X(C.pts[i][0]) && Y(C.pts[i][1]))) return "There is a cross there already. Now put on another one."
        if (!want.length) return Y(0) ? `The first group starts at ${at(C, C.pts[0][0])}. That is where the curve starts.` : "Nothing is counted yet at the start. So the count there is $0$."
        return o.led ? `Go along to the end of the group, ${at(C, hi(left[0]))}. Then go up to $${c(left[0])}$.` : "Go along to the end of a group, then up to its cumulative frequency."
      }
      S.onPtDrag = (S2, _pt, x, y, done) => {
        if (!done || S2.got.has("dragged")) return
        const [tx, ty] = reach(S2, C.step), hit = left.find((i, q) => (!o.led || q === 0) && Math.abs(x - C.pts[i][0]) <= tx && Math.abs(y - C.pts[i][1]) <= ty)
        if (hit !== undefined) {
          S2.note = null; S2.flashGood = 1; S2.touched = "graph"
          left.splice(left.indexOf(hit), 1); on.push(hit); k++; last = hit || 1
          if (left.length) {
            put(S2, start)
            const s = o.next?.[left[0]]
            if (s && (o.led || (left.length === 1 && left[0] === 0))) speak(S2, s)
            return
          }
          S2.got.add("dragged")
          put(S2, null)
          if (o.last) speak(S2, o.last)
          return
        }
        // moved one way only so far: on the way there
        const i = o.led ? left[0] : left.find(q => Math.abs(x - C.pts[q][0]) <= tx || Math.abs(y - C.pts[q][1]) <= ty)
        if (i) {
          if (Math.abs(x - C.pts[i][0]) <= tx && Math.abs(y - start[1]) <= ty * 1.5) { say(S2, "Now take it up.", "calm", 6); return }
          if (Math.abs(y - C.pts[i][1]) <= ty && Math.abs(x - start[0]) <= tx * 1.5) { say(S2, "Now take it along.", "calm", 6); return }
        }
        slip(S2, why(x, y, [tx, ty]))
      }
      put(S, start)
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? (o.last ? 4200 : 2200),
  }
}
/** The student joins the crosses with one smooth curve. */
export const joinCum = (id: string, text: string, C: CF, o: { yes?: string; wait?: number } = {}): Beat =>
  joinUp(id, text, S => { pic(S); diagram(C, { still: true, busy: true })(S) }, { f: curveOf(C), win: [C.x[0], C.x[1], C.y[0], C.y[1]], xs: C.pts.map(p => p[0]), yes: o.yes, wait: o.wait, at: x => at(C, x) })
/** The student taps a place on the diagram: one of its crosses to be, or the start of the curve. */
export const tapPlace = (id: string, text: string, C: CF, o: { want: number; on: number[]; why: (x: number, y: number) => string; then: string; wait?: number }): Beat => tapOn(id, text, S => { pic(S); diagram(C, { on: o.on, tap: "grid", want: [C.pts[o.want].join(",")], still: true })(S) }, {
  check: (S, key) => { const [x, y] = key.split(",").map(Number), [tx, ty] = reach(S, C.step), [a, b] = C.pts[o.want]; return (Math.abs(x - a) <= tx * 1.6 && Math.abs(y - b) <= ty * 1.6) || o.why(x, y) },
  then: S => { diagram(C, { on: [...o.on, o.want], still: true })(S); speak(S, o.then) }, wait: o.wait ?? 5000,
})
/** The student taps the group in which the curve climbs fastest. */
export const tapSteep = (id: string, text: string, C: CF, o: { why: string; then: string; wait?: number }): Beat => {
  const g = C.pts.slice(1).map((p, i) => p[1] - C.pts[i][1]), m = g.indexOf(Math.max(...g)), a = C.pts[m][0], b = C.pts[m + 1][0]
  return tapOn(id, text, S => { pic(S); diagram(C, { curve: true, tap: "line", want: [`${C.id}cv:${partOf(C, (a + b) / 2)}`], still: true })(S) }, {
    check: (_S, key) => { const x = along(C, Number(key.split(":")[1]) + 0.5), w = b - a; return (x > a - w * 0.25 && x < b + w * 0.25) || o.why },
    then: S => { diagram(C, { curve: true, lit: [a, b], still: true })(S); speak(S, o.then) }, wait: o.wait ?? 5400,
  })
}

// ── twenty students on a line ────────────────────────────────────────────

/** Their heights in cm: none of them stands exactly at the end of a group. */
export const HEIGHTS = [142, 144, 146, 148, 148, 149, 151, 152, 152, 153, 154, 154, 156, 157, 157, 158, 159, 161, 163, 167]
const LOW = 140, HIGH = 170
export const upTo = (h: number) => HEIGHTS.filter(v => v <= h).length
/** The twenty at their heights. `gate`: a line at this height, with everyone up to it counted; `grip`: the student slides it. */
export const onLine = (o: { gate?: number; grip?: boolean; count?: boolean; bands?: boolean; snap?: number } = {}) => (S: Scene) => {
  const X = (h: number) => h - LOW, seen: Record<number, number> = {}, G = o.gate
  people(S, {
    view: [-1.8, 31.8, -3, G === undefined ? 4 : 6.4], r: 0.46,
    dots: HEIGHTS.map((h, i) => { const k = (seen[h] = (seen[h] ?? 0) + 1); return { id: `h${i}`, at: [X(h), 0.62 + (k - 1) * 1.02] as Vec, col: BLUE, op: G === undefined || h <= G ? 1 : 0.32 } }),
    boxes: [
      ...(o.bands ? [0, 1, 2, 3, 4, 5].map((g): PBox => ({ id: `g${g}`, x0: g * 5 + 0.1, x1: g * 5 + 4.9, y0: 0, y1: 3, fill: 0.06, edge: false, col: BLUE })) : []),
      ...(G === undefined ? [] : [
        { id: "pass", x0: -1.2, x1: X(G), y0: 0, y1: 4.2, fill: 0.1, edge: false, col: YELLOW, dur: 0.12, ...(o.count ? { tex: String(upTo(G)), texCol: YELLOW } : {}) } as PBox,
        { id: "gate", x0: X(G) - 0.07, x1: X(G) + 0.07, y0: -0.3, y1: 4.2, fill: 0.95, edge: false, col: YELLOW, dur: 0.12 } as PBox,
      ]),
    ],
    lines: [{ id: "ax", a: [-1.2, 0], b: [31.2, 0] }, ...[0, 1, 2, 3, 4, 5, 6].map((k): PLine => ({ id: `t${k}`, a: [k * 5, 0], b: [k * 5, -0.28], w: 1.8 }))],
    labs: [...[0, 1, 2, 3, 4, 5, 6].map((k): PLab => ({ id: `t${k}`, at: [k * 5, -1.1], tex: String(LOW + k * 5), size: 0.8, col: "#b9b6ad" })), { id: "nm", at: [15, -2.4], tex: "Height (cm)", phrase: true, size: 0.85, col: "#b9b6ad" }],
    ...(o.grip && G !== undefined ? { grip: { at: [X(G), 4.2] as Vec, axis: "x" as const, lo: 0, hi: HIGH - LOW, snap: o.snap ?? 1 } } : {}),
  })
}
/** The student slides the line to a height, and the count goes up as it passes each student. */
export function gateTo(id: string, text: string, o: { from: number; to: number; then: string; wait?: number }): Beat {
  return {
    id, say: text,
    enter: S => {
      pic(S)
      const slip = slipper([{ say: `Look at the numbers under the line. Stop at $${o.to}$.` }])
      const put = (S2: Scene, h: number, open = true) => {
        onLine({ gate: h, grip: open, count: true })(S2)
        if (!open || !S2.people) return
        S2.people.want = `grip:${o.to - LOW}`
        S2.people.onGrip = (S3, v, done) => {
          if (S3.got.has("dragged")) return
          const now = LOW + v
          put(S3, now)
          if (!done) return
          if (now !== o.to) { slip(S3, `That is $${now}$ cm. Go ${now < o.to ? "on" : "back"} to $${o.to}$ cm.`); return }
          S3.got.add("dragged")
          S3.note = null; S3.flashGood = 1; S3.touched = "graph"
          put(S3, now, false)
          speak(S3, o.then)
        }
      }
      put(S, o.from)
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? 4600,
  }
}
