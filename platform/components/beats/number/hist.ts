/**
 * Histograms (Unit 9). One dot is one person here too: the same eight people
 * spread over a wider group make a lower bar, so a bar's height is how many
 * there are for each 1 along the bottom (the frequency density), and its area
 * is how many there are in all.
 *
 * The student fills in the densities, pulls each bar out by its corner (its
 * base and its height in one go, as on paper), and reads a bar back.
 *
 * A wrong bar is looked at the way a teacher would: does it stop at the end of
 * its group, and is it up at the frequency in place of the frequency density?
 */

import type { Vec } from "../geometry"
import { type ENode, atom, op, row } from "../equation"
import { type Beat, type Walk, askBoxes, look, multiBox } from "./kit"
import { type Scene, BLUE, YELLOW, clamp, isCompact, say } from "./scene"
import { type GraphSpec, graph } from "./graph"
import { box4 } from "./barchart"
import type { FCol, FT } from "./freqtable"
import { ftable } from "./freqtable"
import { reach, toStep } from "./cumfreq"
import { dtable, fillTable, inTable, keys, pic, slipper, speak } from "./stat-kit"

const words = (t: string) => `\\text{${t}}`
const tidy = (v: number) => Number(v.toFixed(6))
const near = (a: number, b: number, t = 1e-6) => Math.abs(a - b) <= t + 1e-9

/** A histogram and the table it comes from. */
export interface Hist {
  T: FT
  x: Vec; y: Vec; xs: number; ys: number; xm: number; ym: number
  /** the finest a corner is put, along and up */
  step: Vec
  xName: string
  /** a value written with its unit ("$20$ minutes") */
  unit: (t: string) => string
  /** numbers written along the bottom in place of every step */
  ticks?: number[]
}
export const ends = (H: Hist, i: number): Vec => H.T.ends![i]
export const wide = (T: FT, i: number) => tidy(T.ends![i][1] - T.ends![i][0])
export const dens = (T: FT, i: number) => tidy(Number(T.fs[i]) / wide(T, i))
const all = (T: FT) => T.ends!.map((_, i) => i)

// ── people in a bar ──────────────────────────────────────────────────────

/** How much of the bottom one person stands on. */
const SEAT = 2.5
/** `n` people filling a bar from a to b (so high that everyone has the same room). They glide when the bar changes. */
export function crowd(id: string, a: number, b: number, n: number, o: { h?: number; from?: number; col?: string; at?: number; each?: number } = {}): NonNullable<GraphSpec["pts"]> {
  const w = b - a, cols = Math.max(1, Math.round(w / SEAT)), h = o.h ?? n / w, rows = Math.ceil(n / cols - 1e-9)
  return Array.from({ length: n }, (_, k) => ({ id: `${id}${k + (o.from ?? 0)}`, x: a + ((k % cols) + 0.5) * (w / cols), y: ((Math.floor(k / cols) + 0.5) * h) / rows, room: [w / cols, h / rows] as Vec, col: o.col ?? BLUE, glide: true, at: (o.at ?? 0.3) + k * (o.each ?? 0) }))
}

// ── the histogram ────────────────────────────────────────────────────────

export interface HO {
  /** the bars that are up (all of them unless it says) */
  on?: number[]
  lit?: number[]
  /** everyone stands in the bars */
  who?: boolean
  /** the bar being pulled out, up to here */
  pull?: { i: number; to: Vec; live: boolean }
  /** a part of a bar that is lit: from, to, how high */
  part?: [number, number, number][]
  /** no scale up the side yet: the bars are only people */
  bare?: boolean
  lines?: GraphSpec["lines"]; pts?: GraphSpec["pts"]; reads?: GraphSpec["reads"]; areas?: GraphSpec["areas"]
  tap?: GraphSpec["tap"]; want?: string[]
  still?: boolean; busy?: boolean
}
export const histo = (H: Hist, o: HO = {}) => (S: Scene) => {
  const T = H.T, on = o.on ?? all(T), id = (i: number) => `${T.id}b${i}`
  const areas: NonNullable<GraphSpec["areas"]> = on.map((i, k) => { const [a, b] = ends(H, i), lit = o.lit?.includes(i); return { id: id(i), pts: box4(a, b, H.y[0], dens(T, i)), col: lit ? YELLOW : BLUE, op: lit ? 0.4 : o.who ? 0.16 : 0.3, rise: true, glide: true, at: 0.2 + k * 0.15 } })
  if (o.pull) { const { i, to } = o.pull, a = ends(H, i)[0]; areas.push({ id: id(i), pts: box4(a, Math.max(to[0], a), H.y[0], to[1]), col: YELLOW, op: 0.26, glide: true, at: 0.2 }) }
  // (the board's own colour under a lit part, so it is yellow and not yellow over blue)
  for (const [a, b, h] of o.part ?? []) areas.push({ id: `pb${a}`, pts: box4(a, b, H.y[0], h), col: "#0d1216", op: 1, edge: false, at: 0.5, rise: true }, { id: `pt${a}`, pts: box4(a, b, H.y[0], h), col: YELLOW, op: 0.42, at: 0.5, rise: true })
  graph(S, {
    x0: H.x[0], x1: H.x[1], y0: H.y[0], y1: H.y[1], xs: H.xs, ys: H.ys, xm: H.xm, ym: H.ym, xName: H.xName, yName: o.bare ? "" : "Frequency density", big: true,
    ...(o.bare ? { yTicks: [] } : {}), ...(H.ticks ? { xTicks: H.ticks.map(v => ({ v, tex: String(v) })) } : {}),
    areas: [...areas, ...(o.areas ?? [])], lines: o.lines, reads: o.reads,
    pts: [...(o.who ? on.flatMap(i => { const [a, b] = ends(H, i); return crowd(`${T.id}w${i}-`, a, b, Number(T.fs[i]), { at: 0.4, each: 0.05 }) }) : []), ...(o.pull?.live ? [{ id: `${T.id}c${o.pull.i}`, x: o.pull.to[0], y: o.pull.to[1], col: YELLOW, at: 0.5, drag: { any: true, snap: (x: number, y: number): Vec => [toStep(clamp(x, H.x[0], H.x[1]), H.step[0]), toStep(clamp(y, H.y[0], H.y[1]), H.step[1])] } }] : []), ...(o.pts ?? [])],
    ...(o.pull?.live ? { dragWant: { [`${T.id}c${o.pull.i}`]: [ends(H, o.pull.i)[1], dens(T, o.pull.i)].join(",") } } : {}),
    tap: o.tap, want: o.want, snap: H.step, noLens: !!o.still, need: isCompact(S) ? (o.busy ? 300 : 240) : 340,
  })
}

// ── its table ────────────────────────────────────────────────────────────

export const widthCol = (T: FT, filled: (i: number) => boolean = () => true): FCol => ({ id: "w", head: "Width", cells: all(T).map(i => (filled(i) ? wide(T, i) : null)) })
export const densCol = (T: FT, filled: (i: number) => boolean = () => true): FCol => ({ id: "d", head: "Frequency\ndensity", cells: all(T).map(i => (filled(i) ? dens(T, i) : null)) })
/** The table standing by the histogram: each group and its density. `lit`: the one being drawn; on a phone only that one, so the bars have the room. */
export const besideTable = (T: FT, o: { lit?: number; gone?: number[]; one?: number; f?: boolean } = {}) => (S: Scene) => {
  const f = o.f ?? !isCompact(S)
  dtable(S, {
    heads: [{ id: `k-${T.id}`, head: T.v }, ...(f ? [{ id: "f", head: T.f }] : []), { id: "d", head: "Frequency\ndensity" }], lit: o.lit === undefined ? [] : [`r${o.lit}`],
    rows: all(T).map(i => ({ id: `r${i}`, dim: o.gone?.includes(i), cells: [{ tex: T.show![i] }, ...(f ? [{ tex: String(T.fs[i]) }] : []), { tex: String(dens(T, i)) }] })).filter((_, i) => o.one === undefined || !isCompact(S) || i === o.one),
  })
}
/** The student writes how wide each group is. */
export function fillWidths(id: string, text: string, T: FT, o: { given?: number[]; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const todo = all(T).filter(i => !o.given?.includes(i)), [a, b] = T.ends![todo[0]]
  return fillTable(id, text, S => { inTable(S); ftable({ ...T, across: false }, { cols: [widthCol(T, i => !!o.given?.includes(i))] })(S) }, {
    at: todo.map(i => `r${i}:w`), want: todo.map(i => wide(T, i)),
    why: (_S, _v, k) => { const [p, q] = T.ends![todo[k]]; return `This group goes from $${p}$ to $${q}$. Take $${p}$ away from $${q}$.` },
    walk: [{ say: `The first one goes from $${a}$ to $${b}$.` }, { say: `$${b} - ${a} = ${tidy(b - a)}$. Do the others in the same way.` }], then: o.then, wait: o.wait,
  })
}
/** The student works out the densities, and writes them in the table. `widths`: they are in the table already. */
export function fillDens(id: string, text: string, T: FT, o: { given?: number[]; widths?: boolean; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const todo = all(T).filter(i => !o.given?.includes(i)), i0 = todo[0]
  return fillTable(id, text, S => { inTable(S); ftable({ ...T, across: false }, { cols: [...(o.widths ? [widthCol(T)] : []), densCol(T, i => !!o.given?.includes(i))] })(S) }, {
    at: todo.map(i => `r${i}:d`), want: todo.map(i => dens(T, i)),
    why: (_S, vals, k) => {
      const i = todo[k], v = vals[k], f = Number(T.fs[i]), w = wide(T, i), [a, b] = T.ends![i]
      if (near(v, f)) return `That is the frequency. Divide it by the width of the group, $${w}$.`
      if (near(v, w)) return `That is the width. Divide the frequency by it. $${f} \\div ${w}$.`
      if (near(v, w / f, 0.006)) return `That is the wrong way round. Divide the frequency by the width. $${f} \\div ${w}$.`
      if (near(v, f * w)) return `That is $${f} \\times ${w}$. Divide this time.`
      if (near(v, f / b, 0.006)) return `$${b}$ is where the group ends. Its width is $${b} - ${a} = ${w}$.`
      const other = all(T).find(j => wide(T, j) !== w && near(v, f / wide(T, j), 0.006))
      return other !== undefined ? `This group is $${w}$ wide, not $${wide(T, other)}$. Divide by $${w}$.` : `This group is $${w}$ wide. Work out $${f} \\div ${w}$.`
    },
    walk: [{ say: `Take the group from $${T.ends![i0][0]}$ to $${T.ends![i0][1]}$. It is $${wide(T, i0)}$ wide.` }, { say: `Its frequency is $${T.fs[i0]}$. So work out $${T.fs[i0]} \\div ${wide(T, i0)}$.` }, { say: "Do the others in the same way." }],
    then: o.then, wait: o.wait,
  })
}

// ── pulling the bars out ─────────────────────────────────────────────────

/** The student draws the bars, one after another: the corner is pulled along to the end of the group and up to its density. */
export function drawBars(id: string, text: string, H: Hist, o: {
  /** the bars that are printed already */
  on?: number[]
  /** what is said when each one's turn comes, after the first */
  next?: Record<number, string>
  last?: string
  /** (instead of `last`) when they are all up */
  then?: (S: Scene) => void
  wait?: number
} = {}): Beat {
  const T = H.T, todo0 = all(T).filter(i => !o.on?.includes(i)), i0 = todo0[0], W = H.x[1] - H.x[0], Y = H.y[1] - H.y[0]
  // (a corner never starts at the place it is going to)
  const off = (d: number, want: number, all: number, k: number) => (Math.abs(d - want) < all * 0.05 ? d + all * k : d)
  const start = (i: number): Vec => { const [a, b] = ends(H, i); return [toStep(a + off(W * 0.07, b - a, W, -0.035), H.step[0]), toStep(H.y[0] + off(Y * 0.12, dens(T, i), Y, 0.14), H.step[1])] }
  const walk: Walk = [
    { say: `This group ends at $${ends(H, i0)[1]}$. So pull the corner along to $${ends(H, i0)[1]}$.` }, { say: `Then take it up to the frequency density, $${dens(T, i0)}$.` },
    { say: `Each small square is $${H.ym || H.ys}$ up the side.` },
  ]
  return {
    id, say: text,
    enter: S => {
      pic(S); S.beside = 0.4
      const slip = slipper(walk), left = [...todo0], on = [...(o.on ?? [])]
      let last = i0
      const put = (S2: Scene, to: Vec | null) => {
        const i = left[0]
        besideTable(T, { lit: to ? i : undefined, one: to ? i : last, gone: to ? on : [] })(S2)
        histo(H, { on: [...on], still: true, busy: true, ...(to ? { pull: { i, to, live: true } } : {}) })(S2)
      }
      S.onPtDrag = (S2, _pt, x, y, done) => {
        if (S2.got.has("dragged")) return
        const i = left[0], [a, b] = ends(H, i), d = dens(T, i), f = Number(T.fs[i]), [tx, ty] = reach(S2, H.step)
        // the bar follows its corner
        const A = S2.graph?.areas.find(q => q.id === `${T.id}b${i}`)
        if (A) A.pts = box4(a, Math.max(x, a), H.y[0], y)
        if (!done) return
        const X = near(x, b, tx), Yd = near(y, d, ty), s = start(i)
        if (X && Yd) {
          S2.note = null; S2.flashGood = 1; S2.touched = "graph"
          left.shift(); on.push(i); last = i
          if (left.length) { put(S2, start(left[0])); if (o.next?.[left[0]]) speak(S2, o.next[left[0]]); return }
          S2.got.add("dragged")
          put(S2, null)
          if (o.then) o.then(S2)
          else if (o.last) speak(S2, o.last)
          return
        }
        // moved one way only so far: on the way there
        if (X && near(y, s[1], ty * 1.5)) { say(S2, "Now take it up.", "calm", 6); return }
        if (Yd && near(x, s[0], tx * 1.5)) { say(S2, "Now take it along.", "calm", 6); return }
        slip(S2, !X ? (x < b ? `The group ends at ${H.unit(`$${b}$`)}. Take the bar all the way there.` : `The group ends at ${H.unit(`$${b}$`)}. The bar stops there.`)
          : near(y, f, ty) ? `$${f}$ is the frequency. Go up to the frequency density, $${d}$.` : `That is about $${tidy(toStep(y, H.step[1]))}$. Go to $${d}$.`)
      }
      put(S, start(i0))
      look(S)
    },
    done: S => S.got.has("dragged"),
    advanceAfter: o.wait ?? (o.last || o.then ? 4600 : 2400),
  }
}

// ── reading a bar back ───────────────────────────────────────────────────

/** How many are in a bar, or in the part of it from `a` to `b`: its height times its width. The student reads both. */
export function askArea(id: string, text: string, H: Hist, i: number, o: { a?: number; b?: number; keep?: string; board?: (S: Scene) => void; hist?: HO; walk?: Walk; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const T = H.T, [p, q] = ends(H, i), a = o.a ?? p, b = o.b ?? q, h = dens(T, i), w = tidy(b - a), part = a !== p || b !== q, n = tidy(h * w), tol = Math.max(0.6 * H.ym, 0.012 * (H.y[1] - H.y[0]))
  return askBoxes(id, text, S => { keys(S); o.board?.(S); histo(H, { ...(part ? { part: [[a, b, h]] } : { lit: [i] }), ...o.hist })(S) }, {
    n: 3, shape: "split", typed: [h, w, n].join("\n"), answer: n, boxDec: [true, true, true],
    form: S => row([multiBox(S, 0), op("ax", "\\times"), multiBox(S, 1), op("ae", "="), multiBox(S, 2)]),
    check: (S, vals) => {
      let [x, y] = vals
      const z = vals[2]
      // (either way round)
      if (near(y, h, tol) && near(x, w) && !(near(x, h, tol) && near(y, w))) [x, y] = [y, x]
      const X = near(x, h, tol), Y = near(y, w)
      if (X && Y) {
        if (near(z, x * y)) { if (o.keep) S.saved[o.keep] = z; return { v: "right" } }
        return { v: "wrong", say: `Work out $${vals[0]} \\times ${vals[1]}$ again.` }
      }
      if (!X) return { v: "wrong", say: "Look across from the top of the bar to the side. That is its height." }
      return { v: "wrong", say: near(y, q - p) && part ? `The whole bar is $${tidy(q - p)}$ wide. We only want the part from $${a}$ to $${b}$.` : near(y, b) || near(y, a) ? `That is where it ${near(y, b) ? "ends" : "starts"}. How wide is it from $${a}$ to $${b}$?` : `It goes from $${a}$ to $${b}$. How wide is that?` }
    },
    walk: o.walk ?? [{ say: "Look across from the top of the bar to the side. That is the height." }, { say: `${part ? "The part we want" : "The bar"} goes from $${a}$ to $${b}$. How wide is that?` }, { say: "Multiply the two." }],
    then: S => o.then?.(S), wait: o.wait,
  })
}
/** The frequencies, filled in from the bars. */
export function fillFreqs(id: string, text: string, H: Hist, o: { given?: number[]; then?: (S: Scene) => void; wait?: number } = {}): Beat {
  const T = H.T, todo = all(T).filter(i => !o.given?.includes(i)), k0 = todo[0]
  return fillTable(id, text, S => {
    inTable(S); S.beside = 0.36
    const rows = all(T).map(i => ({ id: `r${i}`, cells: [{ tex: T.show![i] }, o.given?.includes(i) ? { tex: String(T.fs[i]) } : null] }))
    dtable(S, { heads: [{ id: `k-${T.id}`, head: T.v }, { id: "f", head: T.f }], rows: isCompact(S) ? rows.slice(Math.max(0, k0 - 1)) : rows })
    histo(H)(S)
  }, {
    at: todo.map(i => `r${i}:f`), want: todo.map(i => Number(T.fs[i])),
    why: (_S, vals, k) => {
      const i = todo[k], w = wide(T, i), d = dens(T, i)
      return near(vals[k], d, 0.6 * H.ym) ? `That is the height. Multiply it by the width of the bar, $${w}$.` : `Look at the bar from $${ends(H, i)[0]}$ to $${ends(H, i)[1]}$. It is $${w}$ wide. Multiply its height by $${w}$.`
    },
    walk: [{ say: `Take the bar from $${ends(H, k0)[0]}$ to $${ends(H, k0)[1]}$. Read its height.` }, { say: `It goes up to $${dens(T, k0)}$, and it is $${wide(T, k0)}$ wide. Multiply them.` }, { say: "Do the others in the same way." }],
    then: o.then, wait: o.wait,
  })
}

/** "frequency density = [box]" */
export const eqBox = (lead: string, unit?: string, tex?: boolean) => (_S: Scene, box: ENode) => row([atom("ql", tex ? lead : words(lead)), op("qe", "="), box, ...(unit ? [atom("qu", unit === "%" ? "\\%" : words(` ${unit}`))] : [])])
